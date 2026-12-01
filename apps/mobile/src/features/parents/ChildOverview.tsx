import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Avatar } from '@/components/ui';
import { useProfile } from '@/features/users/users.api';
import { fonts, useAppTheme } from '@/theme';
import { formatMoney } from '@/utils/format';

import type { ChildSummary } from './parents.api';

/** One column of the stats strip: label, big value, short note. */
function Stat({
  label,
  value,
  note,
  color,
  noteColor,
  onPress,
}: {
  label: string;
  value: string;
  note: string;
  color: string;
  noteColor: string;
  onPress: () => void;
}) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}`}
      style={({ pressed }) => [styles.stat, { opacity: pressed ? 0.6 : 1 }]}
    >
      <AppText variant="caption" muted style={{ fontSize: 11 }}>
        {label}
      </AppText>
      <AppText
        color={color}
        numberOfLines={1}
        adjustsFontSizeToFit
        style={{ fontFamily: fonts.display, fontSize: 20, lineHeight: 26 }}
      >
        {value}
      </AppText>
      <AppText
        variant="caption"
        color={noteColor ?? colors.textMuted}
        style={{ fontSize: 11, fontWeight: '600' }}
      >
        {note}
      </AppText>
    </Pressable>
  );
}

/** The selected child at a glance: who, which batch, attendance, fees and projects. */
export function ChildOverview({ child }: { child: ChildSummary }) {
  const { colors, spacing, radius, shadow } = useAppTheme();
  const profile = useProfile(child.id);
  const projects = profile.data?._count.projects;
  const details = [child.grade, child.batch?.name ?? child.school].filter(Boolean).join(' · ');
  const rate = child.attendanceRate;

  return (
    <View
      style={[
        {
          backgroundColor: colors.surface,
          borderRadius: radius.lg,
          padding: spacing.md,
          gap: spacing.md,
        },
        shadow.card,
      ]}
    >
      <Pressable
        onPress={() => router.push('/parent/child')}
        accessibilityRole="button"
        accessibilityLabel={`Open ${child.name}'s profile`}
        style={[styles.row, { gap: spacing.md }]}
      >
        <View>
          <Avatar name={child.name} uri={child.avatarUrl} size={56} />
          <View
            style={[
              styles.online,
              { backgroundColor: colors.primary, borderColor: colors.surface },
            ]}
          />
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <AppText variant="label" numberOfLines={1} style={{ fontSize: 18, lineHeight: 26 }}>
            {child.name}
          </AppText>
          <View style={[styles.classPill, { backgroundColor: '#EADDFF' }]}>
            <AppText
              variant="caption"
              color="#230C4B"
              numberOfLines={1}
              style={{ fontSize: 11, fontWeight: '500' }}
            >
              {details || 'Mittyverse Makerspace'}
            </AppText>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
      </Pressable>

      <View
        style={[
          styles.row,
          styles.strip,
          { backgroundColor: colors.surfaceAlt, borderRadius: radius.md },
        ]}
      >
        <Stat
          label="Attendance"
          value={rate === null ? '–' : `${rate}%`}
          note={rate === null ? 'No classes yet' : rate >= 75 ? 'On track' : 'Needs attention'}
          color={colors.primary}
          noteColor={rate !== null && rate < 75 ? colors.danger : '#685393'}
          onPress={() => router.push('/parent/attendance')}
        />
        <Stat
          label="Fees"
          value={child.feesDue > 0 ? formatMoney(child.feesDue) : 'Paid'}
          note={child.feesDue > 0 ? 'Due' : 'Up to date'}
          color={child.feesDue > 0 ? colors.danger : colors.text}
          noteColor={child.feesDue > 0 ? colors.danger : colors.primary}
          onPress={() => router.push('/parent/fees')}
        />
        <Stat
          label="Projects"
          value={projects === undefined ? '–' : String(projects)}
          note="Shared"
          color={colors.text}
          noteColor={colors.textMuted}
          onPress={() => router.push('/parent/child')}
        />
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
  row: { flexDirection: 'row', alignItems: 'center' },
  online: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
  },
  classPill: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  strip: { padding: 12 },
  stat: { flex: 1, alignItems: 'center', gap: 2 },
});
