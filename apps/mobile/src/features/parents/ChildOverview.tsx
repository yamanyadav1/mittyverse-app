import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Avatar, StatTile } from '@/components/ui';
import { useProfile } from '@/features/users/users.api';
import { useAppTheme } from '@/theme';
import { formatMoney } from '@/utils/format';

import type { ChildSummary } from './parents.api';

/** The selected child at a glance: who, which batch, attendance, fees and projects. */
export function ChildOverview({ child }: { child: ChildSummary }) {
  const { colors, spacing, radius } = useAppTheme();
  const profile = useProfile(child.id);
  const projects = profile.data?._count.projects;
  const details = [child.grade, child.batch?.name ?? child.school].filter(Boolean).join(' · ');

  return (
    <View
      style={[
        styles.card,
        { borderColor: colors.border, borderRadius: radius.lg + 4, gap: spacing.md },
      ]}
    >
      <Pressable
        onPress={() => router.push('/parent/child')}
        accessibilityRole="button"
        accessibilityLabel={`Open ${child.name}'s profile`}
        style={[styles.row, { gap: spacing.md }]}
      >
        <Avatar name={child.name} uri={child.avatarUrl} size={56} />
        <View style={{ flex: 1 }}>
          <AppText variant="heading">{child.name}</AppText>
          <AppText variant="caption" muted>
            {details || 'Mittyverse Makerspace'}
          </AppText>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
      </Pressable>

      <View style={[styles.row, { gap: spacing.sm }]}>
        <View style={{ flex: 1 }}>
          <StatTile
            icon="calendar-outline"
            label="Attendance"
            value={child.attendanceRate === null ? '–' : `${child.attendanceRate}%`}
            tone={colors.success}
            onPress={() => router.push('/parent/attendance')}
          />
        </View>
        <View style={{ flex: 1 }}>
          <StatTile
            icon="wallet-outline"
            label={child.feesDue > 0 ? 'Fees due' : 'Fees'}
            value={child.feesDue > 0 ? formatMoney(child.feesDue) : 'Paid'}
            tone={child.feesDue > 0 ? colors.warning : colors.success}
            onPress={() => router.push('/parent/fees')}
          />
        </View>
        <View style={{ flex: 1 }}>
          <StatTile
            icon="construct-outline"
            label="Projects"
            value={projects === undefined ? '–' : String(projects)}
            onPress={() => router.push('/parent/child')}
          />
        </View>
      </View>
    </View>
  );
}

/** "Term fee due" banner that opens the Fees tab. */
export function FeesDueBanner({ child }: { child: ChildSummary }) {
  const { colors, spacing, radius } = useAppTheme();
  if (child.feesDue <= 0) return null;
  return (
    <Pressable
      onPress={() => router.push('/parent/fees')}
      accessibilityRole="button"
      style={[
        styles.row,
        {
          gap: spacing.sm,
          padding: spacing.md,
          borderRadius: radius.md,
          backgroundColor: colors.warningSoft,
        },
      ]}
    >
      <Ionicons name="wallet-outline" size={20} color={colors.warning} />
      <AppText variant="label" color={colors.warning} style={{ flex: 1 }}>
        Fee payment due: {formatMoney(child.feesDue)}
      </AppText>
      <Ionicons name="chevron-forward" size={18} color={colors.warning} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, padding: 16 },
  row: { flexDirection: 'row', alignItems: 'center' },
});
