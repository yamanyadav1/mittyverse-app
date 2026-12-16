import Constants from 'expo-constants';
import {
  AndroidImportance,
  dismissAllNotificationsAsync,
  getDevicePushTokenAsync,
  getExpoPushTokenAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
} from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { api } from '@/services/api/client';

const key = 'mittyverse.pushToken';
const isAndroid = Platform.OS === 'android';
let registration: Promise<void> | undefined;
let pendingRegistrationWrite: Promise<unknown> | undefined;

export function registerPushDevice(isCurrent: () => boolean, requestPermission: boolean) {
  if (!isAndroid || registration) return;
  registration = register(isCurrent, requestPermission)
    .catch((error: unknown) => {
      if (__DEV__) console.warn('Mittyverse push registration failed', error);
    })
    .finally(() => {
      registration = undefined;
    });
}

async function register(isCurrent: () => boolean, requestPermission: boolean) {
  const projectId = Constants.easConfig?.projectId ?? Constants.expoConfig?.extra?.eas?.projectId;
  if (typeof projectId !== 'string') return;
  setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  await setNotificationChannelAsync('student-activity', {
    name: 'New classes and videos',
    importance: AndroidImportance.DEFAULT,
  });
  await setNotificationChannelAsync('staff-pickups', {
    name: 'Pickup authorizations',
    importance: AndroidImportance.HIGH,
    sound: 'default',
  });
  await setNotificationChannelAsync('parent-session-alerts', {
    name: 'Parent session ending alerts',
    importance: AndroidImportance.HIGH,
    enableVibrate: true,
    vibrationPattern: [0, 500, 200, 500, 200, 750],
    sound: 'default',
  });
  if (!isCurrent()) return;
  // A build without Firebase cannot obtain a native token. Avoid prompting in it.
  const devicePushToken = await getDevicePushTokenAsync();
  if (!isCurrent()) return;
  const permission = await getPermissionsAsync();
  const granted =
    permission.granted ||
    (requestPermission &&
      permission.canAskAgain &&
      (await requestPermissionsAsync()).granted);
  if (!granted || !isCurrent()) return;

  const { data: token } = await getExpoPushTokenAsync({ projectId, devicePushToken });
  if (!isCurrent()) return;
  await SecureStore.setItemAsync(key, token);
  if (!isCurrent()) return;
  pendingRegistrationWrite = withTimeout((signal) =>
    api.put('/push/device', { token }, { signal }),
  );
  try {
    await pendingRegistrationWrite;
  } finally {
    pendingRegistrationWrite = undefined;
  }
}

export async function unregisterPushDevice() {
  if (!isAndroid) return;
  // Allow an in-flight PUT to settle before unregistering the same device.
  await pendingRegistrationWrite?.catch(() => undefined);
  const token = await SecureStore.getItemAsync(key);
  if (token) {
    await withTimeout((signal) => api.delete('/push/device', { body: { token }, signal }));
    await SecureStore.deleteItemAsync(key);
  }
  await dismissAllNotificationsAsync();
}

async function withTimeout<T>(request: (signal: AbortSignal) => Promise<T>) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    return await request(controller.signal);
  } finally {
    clearTimeout(timeout);
  }
}
