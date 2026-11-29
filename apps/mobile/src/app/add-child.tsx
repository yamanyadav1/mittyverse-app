import { router } from 'expo-router';
import { Alert, KeyboardAvoidingView } from 'react-native';

import { Screen, ScreenHeader } from '@/components/ui';
import { LinkChildForm } from '@/features/parents/LinkChildForm';
import { useAppTheme } from '@/theme';

/** Parents: link another child with the code from that child's app. */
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
        <LinkChildForm
          onLinked={(name) => {
            router.back();
            Alert.alert('Child linked', `You can now follow ${name} in the app.`);
          }}
        />
      </Screen>
    </KeyboardAvoidingView>
  );
}
