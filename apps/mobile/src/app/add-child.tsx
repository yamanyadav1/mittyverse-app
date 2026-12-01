import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView } from 'react-native';

import { Screen, ScreenHeader } from '@/components/ui';
import { StudentSignup } from '@/features/onboarding/StudentSignup';
import { AddChildOptions } from '@/features/parents/AddChildOptions';
import { useAppTheme } from '@/theme';

/** Parents: add another child, by creating their profile or with their code. */
export default function AddChildScreen() {
  const { spacing } = useAppTheme();
  const [creating, setCreating] = useState(false);

  if (creating)
    return (
      <StudentSignup
        forChild={{
          onCancel: () => setCreating(false),
          onDone: (child) => {
            router.back();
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
      <Screen scroll style={{ gap: spacing.lg, maxWidth: 520 }}>
        <ScreenHeader
          back
          title="Add a Child"
          subtitle="Follow more than one child from the same account."
        />
        <AddChildOptions
          onStartCreate={() => setCreating(true)}
          onLinked={(name) => {
            router.back();
            Alert.alert('Child linked', `You can now follow ${name} in the app.`);
          }}
        />
      </Screen>
    </KeyboardAvoidingView>
  );
}
