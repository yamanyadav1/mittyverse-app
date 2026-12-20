import { strongPassword } from '@/utils/password-policy';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useState, type ComponentProps, type ReactNode } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, StyleSheet, View } from 'react-native';

import {
  AppText,
  Avatar,
  Button,
  ErrorView,
  LoadingView,
  Screen,
  ScreenHeader,
  StatTile,
  TextField,
} from '@/components/ui';
import {
  ROLE_LABEL,
  useAdminPerson,
  useDeletePerson,
  useSetPassword,
  type PersonRole,
} from '@/features/admin/admin.api';
import { StudentDetails } from '@/features/users/StudentDetails';
import { useProfile } from '@/features/users/users.api';
import { surfaceCard, useAppTheme } from '@/theme';
import { formatDate, formatDateTime, formatMoney } from '@/utils/format';

type IconName = ComponentProps<typeof Ionicons>['name'];

function Section({ title, children }: { title: string; children: ReactNode }) {
  const { spacing } = useAppTheme();
  return (
    <View style={{ gap: spacing.sm }}>
      <AppText variant="overline" muted>
        {title}
      </AppText>
      {children}
    </View>
  );
}

/** Tappable list row (a parent, a child, a session). */
function LinkRow({
  title,
  subtitle,
  href,
  avatar,
  icon,
  last,
}: {
  title: string;
  subtitle?: string;
  href: Href;
  avatar?: { name: string; uri: string | null };
  icon?: IconName;
  last?: boolean;
}) {
  const { colors, spacing } = useAppTheme();
  return (
    <Pressable
      onPress={() => router.push(href)}
      accessibilityRole="button"
      style={[
        styles.item,
        { gap: spacing.md },
        !last && { borderBottomWidth: 1, borderBottomColor: colors.border },
      ]}
    >
      {avatar ? (
        <Avatar name={avatar.name} uri={avatar.uri} size={36} />
      ) : (
        <View style={[styles.icon, { backgroundColor: colors.primarySoft }]}>
          <Ionicons name={icon ?? 'easel-outline'} size={17} color={colors.primary} />
        </View>
      )}
      <View style={{ flex: 1 }}>
        <AppText variant="label" numberOfLines={1}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" muted numberOfLines={1}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

/** The student's sign-up answers (date of birth, interests, notes, time slots). */
function AdminStudentDetails({ id }: { id: string }) {
  const profile = useProfile(id);
  return profile.data ? <StudentDetails profile={profile.data} /> : null;
}

/** Admin sets a new password for someone who forgot theirs. */
function ResetPassword({ id, name }: { id: string; name: string }) {
  const { spacing } = useAppTheme();
  const set = useSetPassword(id);
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  if (!open)
    return (
      <Button
        title="Set a new password"
        icon="key-outline"
        variant="outline"
        onPress={() => setOpen(true)}
      />
    );
  return (
    <View style={{ gap: spacing.sm }}>
      <TextField
        label={`New password for ${name}`}
        icon="lock-closed-outline"
        secureTextEntry
        autoCapitalize="none"
        value={password}
        onChangeText={setPassword}
        autoComplete="new-password"
        hint="Share the new password with them privately."
      />
      <View style={[styles.row, { gap: spacing.sm }]}>
        <View style={{ flex: 1 }}>
          <Button title="Cancel" variant="outline" onPress={() => setOpen(false)} />
        </View>
        <View style={{ flex: 1 }}>
          <Button
            title="Save password"
            disabled={!strongPassword.safeParse(password).success}
            loading={set.isPending}
            onPress={() =>
              set.mutate(password, {
                onSuccess: () => {
                  setPassword('');
                  setOpen(false);
                  Alert.alert('Password changed', `${name} can now log in with the new password.`);
                },
                onError: (e) => Alert.alert('Could not change password', e.message),
              })
            }
          />
        </View>
      </View>
    </View>
  );
}

/** Admin: everything about one student, mentor or parent, and account actions. */
export default function PersonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, spacing, radius } = useAppTheme();
  const q = useAdminPerson(id);
  const remove = useDeletePerson();

  if (q.isPending)
    return (
      <Screen>
        <LoadingView />
      </Screen>
    );
  if (q.isError)
    return (
      <Screen>
        <ScreenHeader back title="Person" />
        <ErrorView error={q.error} onRetry={() => void q.refetch()} />
      </Screen>
    );

  const { user, student, mentor, parent } = q.data;
  const role = user.role as PersonRole;
  const card = [
    styles.card,
    { ...surfaceCard, borderRadius: radius.lg, paddingHorizontal: spacing.md },
  ];

  const confirmDelete = () => {
    const message = `${user.name}'s account and all their data will be deleted. This cannot be undone.`;
    const run = () =>
      remove.mutate(user.id, {
        onSuccess: () => router.back(),
        onError: (e) => Alert.alert('Could not delete', e.message),
      });
    if (Platform.OS === 'web') {
      if (globalThis.confirm?.(message)) run();
      return;
    }
    Alert.alert(`Delete ${user.name}?`, message, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: run },
    ]);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <Screen
        scroll
        style={{ gap: spacing.lg }}
        onRefresh={() => void q.refetch()}
        refreshing={q.isRefetching}
      >
        <ScreenHeader back title={ROLE_LABEL[role]} />

        <View style={[styles.row, { gap: spacing.md }]}>
          <Avatar name={user.name} uri={user.avatarUrl} size={64} />
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="heading">{user.name}</AppText>
            <AppText variant="caption" muted selectable>
              {user.email}
            </AppText>
            <AppText variant="caption" muted>
              {[user.batch?.name, user.grade, user.school].filter(Boolean).join(' · ') ||
                ROLE_LABEL[role]}
            </AppText>
            <AppText variant="caption" muted>
              Joined {formatDateTime(user.createdAt)}
            </AppText>
          </View>
        </View>

        {role !== 'PARENT' ? (
          <Button
            title="Open full profile"
            icon="person-circle-outline"
            variant="outline"
            onPress={() => router.push({ pathname: '/users/[id]', params: { id: user.id } })}
          />
        ) : null}

        {student ? (
          <>
            <View style={[styles.grid, { gap: spacing.sm }]}>
              <View style={styles.half}>
                <StatTile
                  icon="calendar-outline"
                  label="Attendance"
                  value={student.attendance.rate === null ? '–' : `${student.attendance.rate}%`}
                  tone={colors.success}
                />
              </View>
              <View style={styles.half}>
                <StatTile
                  icon="trending-up-outline"
                  label="Last 30 days"
                  value={
                    student.attendance.rate30Days === null
                      ? '–'
                      : `${student.attendance.rate30Days}%`
                  }
                />
              </View>
              <View style={styles.half}>
                <StatTile
                  icon="wallet-outline"
                  label={student.fees.due ? 'Fees due' : 'Fees'}
                  value={student.fees.due ? formatMoney(student.fees.due) : 'Paid'}
                  tone={student.fees.due ? colors.warning : colors.success}
                  onPress={() =>
                    router.push({ pathname: '/fees/[studentId]', params: { studentId: user.id } })
                  }
                />
              </View>
              <View style={styles.half}>
                <StatTile
                  icon="clipboard-outline"
                  label="Tasks handed in"
                  value={`${student.tasks.submitted}/${student.tasks.total}`}
                />
              </View>
            </View>
            <AppText variant="caption" muted>
              {student.attendance.classes} classes marked · {student.attendance.absent} absent ·{' '}
              {student.fees.paidUntil
                ? `fees paid till ${formatDate(student.fees.paidUntil)}`
                : 'no paid period yet'}{' '}
              · {student.projects} projects · {student.gallery} gallery posts
            </AppText>
            <Button
              title="Manage fees"
              icon="wallet-outline"
              variant="outline"
              onPress={() =>
                router.push({ pathname: '/fees/[studentId]', params: { studentId: user.id } })
              }
            />
            <Section title={`Parents (${student.parents.length})`}>
              {student.parents.length ? (
                <View style={card}>
                  {student.parents.map((p, i) => (
                    <LinkRow
                      key={p.id}
                      title={p.name}
                      subtitle={p.email}
                      avatar={{ name: p.name, uri: p.avatarUrl }}
                      href={{ pathname: '/people/[id]', params: { id: p.id } }}
                      last={i === student.parents.length - 1}
                    />
                  ))}
                </View>
              ) : (
                <AppText muted>No parent linked.</AppText>
              )}
              {user.parentCode ? (
                <AppText variant="caption" muted>
                  Parent code: {user.parentCode}
                </AppText>
              ) : null}
            </Section>
          </>
        ) : null}

        {mentor ? (
          <>
            <View style={[styles.grid, { gap: spacing.sm }]}>
              <View style={styles.third}>
                <StatTile icon="easel-outline" label="Sessions" value={String(mentor.sessions)} />
              </View>
              <View style={styles.third}>
                <StatTile icon="videocam-outline" label="Videos" value={String(mentor.videos)} />
              </View>
              <View style={styles.third}>
                <StatTile
                  icon="checkbox-outline"
                  label="Attendance marks"
                  value={String(mentor.attendanceMarked)}
                />
              </View>
            </View>
            <Section title="Recent sessions">
              {mentor.recentSessions.length ? (
                <View style={card}>
                  {mentor.recentSessions.map((s, i) => (
                    <LinkRow
                      key={s.id}
                      title={s.title}
                      subtitle={`${formatDate(s.date)}${s.batch ? ` · ${s.batch.name}` : ''}`}
                      href={{ pathname: '/lessons/[id]', params: { id: s.id } }}
                      last={i === mentor.recentSessions.length - 1}
                    />
                  ))}
                </View>
              ) : (
                <AppText muted>No sessions yet.</AppText>
              )}
            </Section>
          </>
        ) : null}

        {parent ? (
          <Section title={`Children (${parent.children.length})`}>
            {parent.children.length ? (
              <View style={card}>
                {parent.children.map((c, i) => (
                  <LinkRow
                    key={c.id}
                    title={c.name}
                    subtitle={c.batch?.name ?? 'No batch'}
                    avatar={{ name: c.name, uri: c.avatarUrl }}
                    href={{ pathname: '/people/[id]', params: { id: c.id } }}
                    last={i === parent.children.length - 1}
                  />
                ))}
              </View>
            ) : (
              <AppText muted>No child linked yet.</AppText>
            )}
          </Section>
        ) : null}

        {role === 'STUDENT' ? <AdminStudentDetails id={user.id} /> : null}

        <Section title="Account">
          <ResetPassword id={user.id} name={user.name} />
          {role !== 'MENTOR' ? (
            <Button
              title="Delete account"
              icon="trash-outline"
              variant="danger"
              loading={remove.isPending}
              onPress={confirmDelete}
            />
          ) : null}
        </Section>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  half: { width: '48.5%' },
  third: { width: '32%' },
  card: { borderWidth: 1 },
  item: { flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingVertical: 8 },
  icon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
});
