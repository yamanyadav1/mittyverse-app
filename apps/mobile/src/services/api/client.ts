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

type RequestOptions = Omit<RequestInit, 'body'> & {
  body?: unknown;
  auth?: boolean;
};

/** Thin typed wrapper over fetch: base URL, JSON, auth header, unified errors. */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, auth = true, headers, ...rest } = options;
  const token = auth ? await tokenStorage.getAccessToken() : null;

  const response = await fetch(`${await serverUrl.get()}${path}`, {
    ...rest,
    headers: {
      Accept: 'application/json',
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const payload = response.status === 204 ? null : await response.json().catch(() => null);

  if (!response.ok) {
    const message = payload?.error?.message ?? `Request failed (${response.status})`;
    throw new ApiError(message, response.status, payload?.error?.code);
  }
  return (payload?.data ?? payload) as T;
}

export const api = {
  get: <T>(path: string, opts?: RequestOptions) => apiRequest<T>(path, { ...opts, method: 'GET' }),
  post: <T>(path: string, body?: unknown, opts?: RequestOptions) =>
    apiRequest<T>(path, { ...opts, method: 'POST', body }),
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
  file: UploadFile,
  fields: Record<string, string | undefined> = {},
): Promise<T> {
  const form = new FormData();
  if (typeof window !== 'undefined' && file.uri.startsWith('blob:')) {
    // Web: picker gives a blob URL, convert to a real Blob.
    const blob = await (await fetch(file.uri)).blob();
    form.append('file', blob, file.name);
  } else {
    // Native: React Native's FormData accepts { uri, name, type }.
    form.append('file', file as unknown as Blob);
  }
  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined && value !== '') form.append(key, value);
  }

  const token = await tokenStorage.getAccessToken();
  const response = await fetch(`${await serverUrl.get()}${path}`, {
    method: 'POST',
    headers: { Accept: 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: form,
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(
      payload?.error?.message ?? `Upload failed (${response.status})`,
      response.status,
      payload?.error?.code,
    );
  }
  return payload.data as T;
}
