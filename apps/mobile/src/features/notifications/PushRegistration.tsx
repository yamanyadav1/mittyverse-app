import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import { router } from 'expo-router';
import {
  addNotificationResponseReceivedListener,
  getLastNotificationResponseAsync,
} from 'expo-notifications';

import { useAuthStore } from '@/features/auth';

import { registerPushDevice } from './pushDevice';
const opened = new Set<string>();

export function PushRegistration() {
  const userId = useAuthStore((state) => state.user?.id);
  useEffect(() => {
    if (!userId) return;
    const isCurrent = () => useAuthStore.getState().user?.id === userId;
    registerPushDevice(isCurrent, true);
    const openNotification = (
      response: Awaited<ReturnType<typeof getLastNotificationResponseAsync>>,
    ) => {
      if (!response || !isCurrent()) return;
      const id = response.notification.request.identifier;
      if (opened.has(id)) return;
      opened.add(id);
      router.push('/notifications');
    };
    const tap =
      Platform.OS === 'android'
        ? addNotificationResponseReceivedListener(openNotification)
        : undefined;
    if (Platform.OS === 'android')
      void getLastNotificationResponseAsync()
        .then(openNotification)
        .catch(() => undefined);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') registerPushDevice(isCurrent, false);
    });
    return () => {
      subscription.remove();
      tap?.remove();
    };
  }, [userId]);
  return null;
}
