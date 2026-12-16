import { useEffect } from 'react';
import { AppState } from 'react-native';

import { useAuthStore } from '@/features/auth';

import { registerPushDevice } from './pushDevice';

export function PushRegistration() {
  const userId = useAuthStore((state) => state.user?.id);
  useEffect(() => {
    if (!userId) return;
    const isCurrent = () => useAuthStore.getState().user?.id === userId;
    registerPushDevice(isCurrent, true);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') registerPushDevice(isCurrent, false);
    });
    return () => subscription.remove();
  }, [userId]);
  return null;
}
