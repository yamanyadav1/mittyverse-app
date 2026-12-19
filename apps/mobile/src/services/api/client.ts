import { File } from 'expo-file-system';
import { Platform } from 'react-native';

import { activeChildId } from '@/features/parents/childStore';
import { serverUrl } from '@/services/storage/serverUrl';
import { tokenStorage } from '@/services/storage/tokenStorage';

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

const OFFLINE_MESSAGE =
  "Can't reach the Mittyverse server. Check your internet connection and try again.";

/** fetch() that turns low-level network failures into one clear message. */
async function send(path: string, init: RequestInit) {
  try {
    return await fetch(`${await serverUrl.get()}${path}`, init);
  } catch {
    throw new ApiError(OFFLINE_MESSAGE, 0, 'NETWORK');
  }
}

type ErrorPayload = {
  error?: {
    message?: string;
    code?: string;
    details?: { fieldErrors?: Record<string, string[] | undefined> };
  };
} | null;

/** Readable message for a failed response: the first field error, else a status-based one. */
function errorMessage(status: number, payload: ErrorPayload, fallback: string) {
  const fields = payload?.error?.details?.fieldErrors;
  const firstField = fields && Object.values(fields).find((v) => v?.length)?.[0];
  if (firstField) return firstField;
  if (status === 503 && payload?.error?.code === 'EMAIL_OTP_UNAVAILABLE')
    return 'Email verification is unavailable right now. Please try again later.';
  if (status >= 500) return 'Something went wrong on our side. Please try again in a moment.';
  if (status === 413) return 'This file is too large to upload.';
  return payload?.error?.message ?? fallback;
}

/** The parent's own endpoints; everything else they read is their child's. */
const PARENT_OWN_PATHS = ['/auth', '/parents', '/users/me', '/pickups'];

/** Parents view a linked child's data by naming the child (read-only, checked by the API). */
function childHeader(path: string, method = 'GET'): Record<string, string> {
  const childId = activeChildId();
  if (!childId || method !== 'GET' || PARENT_OWN_PATHS.some((p) => path.startsWith(p))) return {};
  return { 'X-Child-Id': childId };
}

type RequestOptions = Omit<RequestInit, 'body'> & {
  body?: unknown;
  auth?: boolean;
};

/** Thin typed wrapper over fetch: base URL, JSON, auth header, unified errors. */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, auth = true, headers, ...rest } = options;
  const token = auth ? await tokenStorage.getAccessToken() : null;

  const response = await send(path, {
    ...rest,
    headers: {
      Accept: 'application/json',
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(token ? childHeader(path, rest.method) : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const payload = response.status === 204 ? null : await response.json().catch(() => null);

  if (!response.ok) {
    const message = errorMessage(response.status, payload, 'Request failed. Please try again.');
    throw new ApiError(message, response.status, payload?.error?.code);
  }
  return (payload?.data ?? payload) as T;
}

export const api = {
  get: <T>(path: string, opts?: RequestOptions) => apiRequest<T>(path, { ...opts, method: 'GET' }),
  post: <T>(path: string, body?: unknown, opts?: RequestOptions) =>
    apiRequest<T>(path, { ...opts, method: 'POST', body }),
  put: <T>(path: string, body?: unknown, opts?: RequestOptions) =>
    apiRequest<T>(path, { ...opts, method: 'PUT', body }),
  patch: <T>(path: string, body?: unknown, opts?: RequestOptions) =>
    apiRequest<T>(path, { ...opts, method: 'PATCH', body }),
  delete: <T>(path: string, opts?: RequestOptions) =>
    apiRequest<T>(path, { ...opts, method: 'DELETE' }),
};

export interface UploadFile {
  uri: string;
  name: string;
  type: string;
}

/** Multipart upload (images / videos). Field name for the file is always "file". */
export async function apiUpload<T>(
  path: string,
  file: UploadFile | null,
  fields: Record<string, string | undefined> = {},
  additionalFiles: Record<string, UploadFile> = {},
): Promise<T> {
  const form = new FormData();
  for (const [field, uploadFile] of Object.entries({
    ...(file ? { file } : {}),
    ...additionalFiles,
  })) {
    if (Platform.OS === 'web') {
      // Web: the picker gives a blob/data URL, convert it to a real Blob.
      const blob = await (await fetch(uploadFile.uri)).blob();
      form.append(field, blob, uploadFile.name);
    } else {
      // Native: Expo's fetch can't send React Native's { uri } parts, so give it the
      // file's bytes (read lazily from disk) with the name and type the server expects.
      const local = new File(uploadFile.uri);
      form.append(field, {
        name: uploadFile.name,
        type: uploadFile.type,
        bytes: () => local.bytes(),
      } as unknown as Blob);
    }
  }
  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined && value !== '') form.append(key, value);
  }

  const token = await tokenStorage.getAccessToken();
  const response = await send(path, {
    method: 'POST',
    headers: { Accept: 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: form,
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(
      errorMessage(response.status, payload, 'Upload failed. Please try again.'),
      response.status,
      payload?.error?.code,
    );
  }
  return payload.data as T;
}
