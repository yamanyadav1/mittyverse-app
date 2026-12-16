import Ionicons from '@expo/vector-icons/Ionicons';
import { router, type Href } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Avatar, Screen } from '@/components/ui';
import { useAuthStore, useSignOut } from '@/features/auth';
import { AppBar } from '@/features/home/HomeParts';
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

function Row({ item, last, muted }: { item: Item; last: boolean; muted?: boolean }) {
  const { colors, spacing, radius } = useAppTheme();
  return (
    <Pressable
      onPress={() => router.push(item.href)}
      accessibilityRole="button"
      accessibilityLabel={item.label}
      style={({ pressed }) => [
        styles.row,
        {
          gap: spacing.md,
          borderRadius: radius.md,
          backgroundColor: pressed ? colors.surfaceAlt : 'transparent',
        },
        !last && { marginBottom: 2 },
      ]}
    >
      <View
        style={[
          styles.icon,
          { backgroundColor: muted ? colors.surfaceAlt : '#EBDCFF', borderRadius: radius.md },
        ]}
      >
        <Ionicons name={item.icon} size={20} color={muted ? colors.text : colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <AppText variant="label" style={{ fontSize: 15 }}>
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

function Group({ title, items, muted }: { title: string; items: Item[]; muted?: boolean }) {
  const { colors, spacing, radius, shadow } = useAppTheme();
  return (
    <View style={{ gap: spacing.sm }}>
      <AppText variant="overline" muted style={{ paddingHorizontal: 4 }}>
        {title}
      </AppText>
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.xs },
          shadow.card,
        ]}
      >
        {items.map((it, i) => (
          <Row key={it.label} item={it} last={i === items.length - 1} muted={muted} />
        ))}
      </View>
    </View>
  );
}

/** The "More" tab: everything that is not a main tab, plus Logout. */
export function MoreScreen() {
  const { colors, spacing, radius, shadow } = useAppTheme();
  const user = useAuthStore((s) => s.user);
  const signOut = useSignOut();
  const isStudent = user?.role === 'STUDENT';
  const isParent = user?.role === 'PARENT';
  const isAdmin = user?.role === 'ADMIN';
  const children = useChildren();
  const childCount = children.data?.length ?? 0;

  const family: Item[] = [
    {
      icon: 'id-card-outline',
      label: 'Pickup card',
      hint: 'Create family passes and review visitor requests',
      href: '/pickup-card',
    },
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
          { ...tasksItem, icon: 'checkmark-circle-outline', hint: undefined },
          {
            icon: 'people',
            label: 'Parent Access',
            hint: 'Your code for linking a parent',
            href: '/parent-code',
          },
          { icon: 'play-circle-outline', label: 'Mentor Videos', href: '/videos/all' },
          { icon: 'easel-outline', label: 'Recent Classes', href: '/sessions' },
          { icon: 'people-outline', label: 'My Mentors', href: '/mentors' },
        ]
      : [
          {
            icon: 'id-card-outline',
            label: 'Verify pickup',
            hint: 'Find a student and confirm handover',
            href: '/verify-pickup',
          },
          ...(isAdmin
            ? [
                {
                  icon: 'people-circle-outline',
                  label: 'People',
                  hint: 'Every student, mentor and parent',
                  href: '/admin/people',
                } as Item,
                {
                  icon: 'key-outline',
                  label: 'Mentor invite code',
                  hint: 'The code new mentors sign up with',
                  href: '/invite-code',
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
    <Screen scroll style={{ gap: spacing.lg }} header={<AppBar title="More" />}>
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
          { backgroundColor: colors.surface, borderRadius: radius.lg, gap: spacing.md },
          shadow.card,
        ]}
      >
        <View style={[styles.blob, { backgroundColor: colors.primarySoft }]} />
        <Avatar name={user?.name} uri={user?.avatarUrl} size={64} />
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="heading" numberOfLines={1}>
            {user?.name}
          </AppText>
          <AppText variant="caption" muted>
            {isParent
              ? `Parent · ${childCount} ${childCount === 1 ? 'child' : 'children'}`
              : isStudent
                ? `Student · ${user?.batch?.name ?? 'Mittyverse Makerspace'}`
                : isAdmin
                  ? 'Admin · full access'
                  : 'Mentor'}
          </AppText>
          {isAdmin ? null : (
            <View style={[styles.viewPill, { backgroundColor: colors.primarySoft }]}>
              <AppText variant="caption" color={colors.primary} style={{ fontWeight: '700' }}>
                {isParent ? 'Edit' : 'View profile'}
              </AppText>
              <Ionicons name="arrow-forward" size={14} color={colors.primary} />
            </View>
          )}
        </View>
      </Pressable>

      {isParent ? <Group title="Family" items={family} /> : null}
      <Group
        title={isStudent || isParent ? 'Learning' : isAdmin ? 'Manage' : 'Teaching'}
        items={learning}
      />
      <Group
        title="Account"
        muted
        items={[
          {
            icon: 'settings-outline',
            label: 'Settings',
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
            borderRadius: radius.lg,
            backgroundColor: pressed ? '#FFC9C3' : colors.dangerSoft,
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
  card: {},
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 60,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  icon: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  badge: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  me: { flexDirection: 'row', alignItems: 'center', padding: 16, overflow: 'hidden' },
  blob: { position: 'absolute', right: -24, top: -24, width: 96, height: 96, borderRadius: 48 },
  viewPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    marginTop: 6,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  logout: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 52,
  },
});
