import Ionicons from '@expo/vector-icons/Ionicons';
import { router, type Href } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Avatar, Screen, ScreenHeader } from '@/components/ui';
import { useAuthStore, useSignOut } from '@/features/auth';
import { useChildren } from '@/features/parents/parents.api';
import { useAppTheme } from '@/theme';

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
  const isParent = user?.role === 'PARENT';
  const isAdmin = user?.role === 'ADMIN';
  const children = useChildren();
  const childCount = children.data?.length ?? 0;

  const family: Item[] = [
    {
      icon: 'people-circle-outline',
      label: 'My Children',
      hint: `${childCount} linked · switch or remove`,
      href: '/children',
    },
    {
      icon: 'person-add-outline',
      label: 'Add a Child',
      hint: "Use the code from your child's app",
      href: '/add-child',
    },
  ];

  const tasksItem: Item = {
    icon: 'clipboard-outline',
    label: isStudent ? 'My Tasks' : 'Tasks',
    hint: isStudent
      ? 'Homework to do and send proof'
      : isParent
        ? "Your child's homework and proof"
        : 'Add homework and check proof',
    href: '/tasks/all',
  };

  const learning: Item[] = isParent
    ? [
        tasksItem,
        {
          icon: 'time-outline',
          label: 'Recent Classes',
          hint: 'Every session, with tasks and videos',
          href: '/sessions',
        },
        {
          icon: 'people-outline',
          label: 'Mentors',
          hint: 'Who teaches your child',
          href: '/mentors',
        },
        { icon: 'videocam-outline', label: 'Mentor Videos', href: '/videos/all' },
      ]
    : isStudent
      ? [
          tasksItem,
          {
            icon: 'shield-checkmark-outline',
            label: 'Parent Access',
            hint: 'Your code for linking a parent',
            href: '/parent-code',
          },
          {
            icon: 'people-outline',
            label: 'My Mentors',
            hint: 'Who teaches you',
            href: '/mentors',
          },
          {
            icon: 'time-outline',
            label: 'Recent Classes',
            hint: 'Every session, with tasks and videos',
            href: '/sessions',
          },
          { icon: 'videocam-outline', label: 'Mentor Videos', href: '/videos/all' },
        ]
      : [
          ...(isAdmin
            ? [
                {
                  icon: 'people-circle-outline',
                  label: 'People',
                  hint: 'Every student, mentor and parent',
                  href: '/admin/people',
                } as Item,
              ]
            : []),
          tasksItem,
          {
            icon: 'layers-outline',
            label: 'Batches',
            hint: 'Create batches and add students',
            href: '/batches',
          },
          {
            icon: 'wallet-outline',
            label: 'Fees',
            hint: 'Who has paid, for which period, and dues',
            href: '/fees/overview',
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
        // The admin account has no profile to edit.
        disabled={isAdmin}
        onPress={() =>
          router.push(
            isParent ? '/profile/edit' : isStudent ? '/student/profile' : '/mentor/profile',
          )
        }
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
            {isParent
              ? `Parent · ${childCount} ${childCount === 1 ? 'child' : 'children'}`
              : isStudent
                ? `Student · ${user?.batch?.name ?? 'Mittyverse Makerspace'}`
                : isAdmin
                  ? 'Admin · full access'
                  : 'Mentor'}
          </AppText>
        </View>
        {isAdmin ? null : (
          <AppText variant="label" color={colors.primary}>
            {isParent ? 'Edit' : 'View profile'}
          </AppText>
        )}
      </Pressable>

      {isParent ? <Group title="Family" items={family} /> : null}
      <Group
        title={isStudent || isParent ? 'Learning' : isAdmin ? 'Manage' : 'Teaching'}
        items={learning}
      />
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
