import { Link, Stack } from 'expo-router';

import { AppText, Screen } from '@/components/ui';

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Not found', headerShown: true }} />
      <Screen centered style={{ alignItems: 'center', gap: 16 }}>
        <AppText variant="heading">Yeh page nahi mila</AppText>
        <Link href="/">
          <AppText style={{ textDecorationLine: 'underline' }}>Home pe jao</AppText>
        </Link>
      </Screen>
    </>
  );
}
