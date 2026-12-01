import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, Button, SegmentedControl } from '@/components/ui';
import { ADULT_AGE } from '@/features/auth';
import { useAppTheme } from '@/theme';

import { LinkChildForm } from './LinkChildForm';

type Mode = 'create' | 'code';

const STEPS = [
  'About your child and their login',
  'Their interests and class format',
  'Notes for mentors and time slots',
];

/**
 * How a parent adds a child: under 18 the parent fills the same sign-up steps a
 * student sees; 18 or older the student has their own account and shares a code.
 */
export function AddChildOptions({
  onStartCreate,
  onLinked,
}: {
  /** Open the sign-up steps (the container swaps the whole screen for them). */
  onStartCreate: () => void;
  onLinked?: (name: string) => void;
}) {
  const { colors, spacing, radius } = useAppTheme();
  const [mode, setMode] = useState<Mode>('create');
  return (
    <View style={{ gap: spacing.lg }}>
      <SegmentedControl
        options={[
          { value: 'create', label: `Under ${ADULT_AGE}` },
          { value: 'code', label: `${ADULT_AGE} or older` },
        ]}
        value={mode}
        onChange={setMode}
      />
      <AppText muted>
        {mode === 'create'
          ? 'Create your child’s profile with the same quick steps students fill in. You set up their login, and they can use the app with it.'
          : 'Your child already has their own Mittyverse account. Enter the code from their app.'}
      </AppText>
      {mode === 'create' ? (
        <View style={{ gap: spacing.lg }}>
          <View
            style={[
              styles.steps,
              { backgroundColor: colors.primarySoft, borderRadius: radius.lg, gap: spacing.sm },
            ]}
          >
            {STEPS.map((step, i) => (
              <View key={step} style={[styles.row, { gap: spacing.sm }]}>
                <View style={[styles.num, { backgroundColor: colors.primary }]}>
                  <AppText variant="caption" color={colors.onPrimary} style={{ fontWeight: '700' }}>
                    {i + 1}
                  </AppText>
                </View>
                <AppText style={{ flex: 1 }}>{step}</AppText>
              </View>
            ))}
          </View>
          <Button
            title="Create Profile"
            size="lg"
            iconRight="arrow-forward"
            onPress={onStartCreate}
          />
          <View style={[styles.row, { gap: spacing.sm }]}>
            <Ionicons name="time-outline" size={18} color={colors.textMuted} />
            <AppText variant="caption" muted style={{ flex: 1 }}>
              Takes about a minute.
            </AppText>
          </View>
        </View>
      ) : (
        <LinkChildForm onLinked={onLinked} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  steps: { padding: 16 },
  row: { flexDirection: 'row', alignItems: 'center' },
  num: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
