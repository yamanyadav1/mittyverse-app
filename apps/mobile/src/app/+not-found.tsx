import { Link, Stack } from 'expo-router';

import { AppText, Screen } from '@/components/ui';

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Not found', headerShown: true }} />
      <Screen centered style={{ alignItems: 'center', gap: 16 }}>
        <AppText variant="heading">Page not found</AppText>
        <Link href="/">
          <AppText style={{ textDecorationLine: 'underline' }}>Go to Home</AppText>
        </Link>
      </Screen>
    </>
  );
}
