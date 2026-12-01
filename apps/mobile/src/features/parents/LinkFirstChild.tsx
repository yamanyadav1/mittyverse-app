import { useState } from 'react';
import { Alert, KeyboardAvoidingView, View } from 'react-native';

import { AppText, Button, Logo, Screen } from '@/components/ui';
import { useAuthStore, useSignOut } from '@/features/auth';
import { StudentSignup } from '@/features/onboarding/StudentSignup';
import { fonts, useAppTheme } from '@/theme';
import { firstName } from '@/utils/format';

import { AddChildOptions } from './AddChildOptions';

/** A new parent with no child yet: add one before anything else. */
export function LinkFirstChild() {
  const { spacing, colors } = useAppTheme();
  const name = useAuthStore((s) => s.user?.name);
  const signOut = useSignOut();
  const [creating, setCreating] = useState(false);

  if (creating)
    return (
      <StudentSignup
        forChild={{
          onCancel: () => setCreating(false),
          onDone: (child) => {
            setCreating(false);
            Alert.alert(
              'Profile created',
              `${child.name} can now log in on the Student tab with ${child.email} and the password you set for them.`,
            );
          },
        }}
      />
    );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <Screen scroll centered style={{ gap: spacing.lg, maxWidth: 480 }}>
        <View style={{ alignItems: 'center', gap: spacing.md }}>
          <Logo width={160} />
          <AppText
            style={{
              fontFamily: fonts.display,
              fontWeight: '700',
              fontSize: 28,
              lineHeight: 34,
              textAlign: 'center',
              color: colors.text,
            }}
          >
            Welcome, {firstName(name)}!
          </AppText>
          <AppText muted style={{ textAlign: 'center' }}>
            Add your child to follow their classes, attendance, work and fees.
          </AppText>
        </View>
        <AddChildOptions onStartCreate={() => setCreating(true)} />
        <Button title="Logout" variant="ghost" onPress={() => void signOut()} />
      </Screen>
    </KeyboardAvoidingView>
  );
}
