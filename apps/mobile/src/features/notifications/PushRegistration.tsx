import { useEffect } from 'react';
import { AppState } from 'react-native';

import { useAuthStore } from '@/features/auth';

import { registerPushDevice } from './pushDevice';

export function PushRegistration() {
  const user = useAuthStore((state) => state.user);
  useEffect(() => {
    if (user?.role !== 'STUDENT' && user?.role !== 'PARENT') return;
    const isCurrent = () => useAuthStore.getState().user?.id === user.id;
    registerPushDevice(isCurrent, true);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') registerPushDevice(isCurrent, false);
    });
    return () => subscription.remove();
  }, [user?.id, user?.role]);
  return null;
}
