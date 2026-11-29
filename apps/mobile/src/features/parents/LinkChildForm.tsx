import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, Button, TextField } from '@/components/ui';
import { fonts, useAppTheme } from '@/theme';

import { useLinkChild } from './parents.api';

const STEPS = [
  'Open the Mittyverse app on your child’s phone',
  'Go to More → Parent Access',
  'Enter the 6-letter code shown there',
];

/** Enter the code from a child's app to follow them. */
export function LinkChildForm({ onLinked }: { onLinked?: (name: string) => void }) {
  const { colors, spacing, radius } = useAppTheme();
  const link = useLinkChild();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string>();

  const submit = () => {
    const clean = code.trim();
    if (clean.length < 4) return setError('Enter the code from your child’s app');
    setError(undefined);
    link.mutate(clean, { onSuccess: (child) => onLinked?.(child.name) });
  };

  return (
    <View style={{ gap: spacing.lg }}>
      <View
        style={[
          styles.steps,
          { backgroundColor: colors.primarySoft, borderRadius: radius.lg, gap: spacing.sm },
        ]}
      >
        {STEPS.map((step, i) => (
          <View key={step} style={[styles.step, { gap: spacing.sm }]}>
            <View style={[styles.num, { backgroundColor: colors.primary }]}>
              <AppText variant="caption" color={colors.onPrimary} style={{ fontWeight: '700' }}>
                {i + 1}
              </AppText>
            </View>
            <AppText style={{ flex: 1 }}>{step}</AppText>
          </View>
        ))}
      </View>

      <TextField
        icon="key-outline"
        placeholder="Child code, e.g. MV7K2P"
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={12}
        returnKeyType="go"
        onSubmitEditing={submit}
        value={code}
        onChangeText={(t) => setCode(t.toUpperCase())}
        error={error ?? link.error?.message}
        style={{ fontFamily: fonts.display, letterSpacing: 2 }}
      />

      <Button
        title="Link Child"
        size="lg"
        iconRight="arrow-forward"
        onPress={submit}
        loading={link.isPending}
      />

      <View style={[styles.step, { gap: spacing.sm }]}>
        <Ionicons name="shield-checkmark-outline" size={18} color={colors.textMuted} />
        <AppText variant="caption" muted style={{ flex: 1 }}>
          You can view your child’s classes, attendance, work and fees. You can’t change anything in
          their account.
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  steps: { padding: 16 },
  step: { flexDirection: 'row', alignItems: 'center' },
  num: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
