import Ionicons from '@expo/vector-icons/Ionicons';
import { router, type Href } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Avatar, Screen, ScreenHeader } from '@/components/ui';
import { useAuthStore, useSignOut } from '@/features/auth';
import { useMyFees } from '@/features/fees/fees.api';
import { useAppTheme } from '@/theme';
import { formatMoney } from '@/utils/format';

type IconName = ComponentProps<typeof Ionicons>['name'];

interface Item {
  icon: IconName;
  label: string;
  hint?: string;
  href: Href;
  badge?: string;
}

function Row({ item, last }: { item: Item; last: boolean }) {
  const { colors, spacing, radius } = useAppTheme();
  return (
    <Pressable
      onPress={() => router.push(item.href)}
      accessibilityRole="button"
      accessibilityLabel={item.label}
      style={({ pressed }) => [
        styles.row,
        { gap: spacing.md, backgroundColor: pressed ? colors.surfaceAlt : 'transparent' },
        !last && { borderBottomWidth: 1, borderBottomColor: colors.border },
      ]}
    >
      <View style={[styles.icon, { backgroundColor: colors.primarySoft, borderRadius: radius.md }]}>
        <Ionicons name={item.icon} size={20} color={colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <AppText variant="label" style={{ fontSize: 16 }}>
          {item.label}
        </AppText>
        {item.hint ? (
          <AppText variant="caption" muted>
            {item.hint}
          </AppText>
        ) : null}
      </View>
      {item.badge ? (
        <View style={[styles.badge, { backgroundColor: colors.warningSoft }]}>
          <AppText variant="caption" color={colors.warning} style={{ fontWeight: '700' }}>
            {item.badge}
          </AppText>
        </View>
      ) : null}
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

function Group({ title, items }: { title: string; items: Item[] }) {
  const { colors, spacing, radius } = useAppTheme();
  return (
    <View style={{ gap: spacing.sm }}>
      <AppText variant="overline" muted>
        {title}
      </AppText>
      <View
        style={[
          styles.card,
          { borderColor: colors.border, borderRadius: radius.lg, paddingHorizontal: spacing.md },
        ]}
      >
        {items.map((it, i) => (
          <Row key={it.label} item={it} last={i === items.length - 1} />
        ))}
      </View>
    </View>
  );
}

/** The "More" tab: everything that is not a main tab, plus Logout. */
export function MoreScreen() {
  const { colors, spacing, radius } = useAppTheme();
  const user = useAuthStore((s) => s.user);
  const signOut = useSignOut();
  const isStudent = user?.role === 'STUDENT';
  const fees = useMyFees(isStudent);
  const due = fees.data?.summary.due ?? 0;

  const learning: Item[] = isStudent
    ? [
        {
          icon: 'wallet-outline',
          label: 'Fees & Payments',
          hint: 'Dues, receipts and payment history',
          href: '/fees',
          badge: due > 0 ? `${formatMoney(due)} due` : undefined,
        },
        { icon: 'people-outline', label: 'My Mentors', hint: 'Who teaches you', href: '/mentors' },
        {
          icon: 'time-outline',
          label: 'Recent Classes',
          hint: 'Every session, with tasks and videos',
          href: '/sessions',
        },
        { icon: 'videocam-outline', label: 'Mentor Videos', href: '/videos/all' },
      ]
    : [
        {
          icon: 'layers-outline',
          label: 'Batches',
          hint: 'Create batches and see student counts',
          href: '/batches',
        },
        {
          icon: 'time-outline',
          label: 'All Sessions',
          hint: 'Sessions you have posted',
          href: '/sessions',
        },
        { icon: 'videocam-outline', label: 'Videos', href: '/videos/all' },
      ];

  return (
    <Screen scroll style={{ gap: spacing.lg }}>
      <ScreenHeader title="More" />

      <Pressable
        onPress={() => router.push(isStudent ? '/student/profile' : '/mentor/profile')}
        accessibilityRole="button"
        style={[
          styles.me,
          { borderColor: colors.border, borderRadius: radius.lg, gap: spacing.md },
        ]}
      >
        <Avatar name={user?.name} uri={user?.avatarUrl} size={56} />
        <View style={{ flex: 1 }}>
          <AppText variant="heading">{user?.name}</AppText>
          <AppText variant="caption" muted>
            {isStudent ? `Student · ${user?.batch?.name ?? 'Mittyverse Makerspace'}` : 'Mentor'}
          </AppText>
        </View>
        <AppText variant="label" color={colors.primary}>
          View profile
        </AppText>
      </Pressable>

      <Group title={isStudent ? 'Learning' : 'Teaching'} items={learning} />
      <Group
        title="Account"
        items={[
          {
            icon: 'settings-outline',
            label: 'Settings',
            hint: 'Profile, app and support',
            href: '/settings',
          },
          { icon: 'notifications-outline', label: 'Notifications', href: '/notifications' },
        ]}
      />

      <Pressable
        onPress={() => void signOut()}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.logout,
          {
            borderColor: colors.dangerSoft,
            borderRadius: radius.lg,
            backgroundColor: pressed ? colors.dangerSoft : colors.surface,
          },
        ]}
      >
        <Ionicons name="log-out-outline" size={20} color={colors.danger} />
        <AppText variant="label" color={colors.danger} style={{ fontSize: 16 }}>
          Logout
        </AppText>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 64, paddingVertical: 10 },
  icon: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  badge: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  me: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, padding: 14 },
  logout: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1.5,
    minHeight: 52,
  },
});
