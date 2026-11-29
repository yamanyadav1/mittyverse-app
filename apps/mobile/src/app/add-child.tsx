import { router } from 'expo-router';
import { Alert, KeyboardAvoidingView } from 'react-native';

import { Screen, ScreenHeader } from '@/components/ui';
import { AddChildOptions } from '@/features/parents/AddChildOptions';
import { useAppTheme } from '@/theme';

/** Parents: add another child, by creating their profile or with their code. */
export default function AddChildScreen() {
  const { spacing } = useAppTheme();
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <Screen scroll style={{ gap: spacing.lg, maxWidth: 520 }}>
        <ScreenHeader
          back
          title="Add a Child"
          subtitle="Follow more than one child from the same account."
        />
        <AddChildOptions
          onCreated={(child) => {
            router.back();
            Alert.alert(
              'Profile created',
              `${child.name} can now log in on the Student tab with ${child.email} and the password you set for them.`,
            );
          }}
          onLinked={(name) => {
            router.back();
            Alert.alert('Child linked', `You can now follow ${name} in the app.`);
          }}
        />
      </Screen>
    </KeyboardAvoidingView>
  );
}
