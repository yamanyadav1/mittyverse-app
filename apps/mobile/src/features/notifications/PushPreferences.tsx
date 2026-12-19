import { Linking, Platform } from 'react-native';
import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { api } from '@/services/api/client';
import { AppText, Button, Card } from '@/components/ui';
import { useAuthStore } from '@/features/auth';
import { registerPushDevice, usePushStatus } from './pushDevice';

export function PushPreferences() {
  const status = usePushStatus((s) => s.status);
  const userId = useAuthStore((s) => s.user?.id);
  const [testSent, setTestSent] = useState(false);
  const test = useMutation({
    mutationFn: () => api.post('/push/test', {}),
    onSuccess: () => setTestSent(true),
    onMutate: () => setTestSent(false),
  });
  if (Platform.OS !== 'android')
    return (
      <Card>
        <AppText muted>
          Phone push notifications are currently available in the Android app.
        </AppText>
      </Card>
    );
  const message = {
    idle: 'Enable phone notifications for classes and pickup updates.',
    registering: 'Checking phone notifications…',
    enabled:
      'This phone is registered for notifications. Delivery follows your phone’s notification settings.',
    permission: 'Notifications are disabled. Allow them in your phone settings.',
    setup:
      'Phone notifications need a newer app with notification support. In-app updates still work.',
    failed: 'Could not register this phone. Check your internet connection and try again.',
  }[status];
  return (
    <Card style={{ gap: 12 }}>
      <AppText variant="label">Phone notifications</AppText>
      <AppText muted accessibilityLiveRegion="polite">
        {message}
      </AppText>
      <Button
        title={
          status === 'enabled' || status === 'permission'
            ? 'Open notification settings'
            : 'Enable / retry'
        }
        variant="outline"
        loading={status === 'registering'}
        onPress={() => {
          if (status === 'enabled' || status === 'permission') void Linking.openSettings();
          else void registerPushDevice(() => useAuthStore.getState().user?.id === userId, true);
        }}
      />
      {status === 'enabled' ? (
        <Button
          title="Send test notification"
          variant="outline"
          loading={test.isPending}
          onPress={() => test.mutate()}
        />
      ) : null}
      {testSent ? (
        <AppText muted>Test accepted for delivery. Check your phone notifications.</AppText>
      ) : null}
      {test.error ? <AppText accessibilityLiveRegion="polite">{test.error.message}</AppText> : null}
    </Card>
  );
}
