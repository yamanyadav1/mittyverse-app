import Ionicons from '@expo/vector-icons/Ionicons';
import Constants from 'expo-constants';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Screen, ScreenHeader } from '@/components/ui';
import { useIsAdmin } from '@/features/admin/admin.api';
import { useRole, useSignOut } from '@/features/auth';
import { surfaceCard, useAppTheme } from '@/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

interface Row {
  icon: IconName;
  label: string;
  onPress: () => void;
  external?: boolean;
}

function Group({ title, rows }: { title: string; rows: Row[] }) {
  const { colors, spacing, radius } = useAppTheme();
  return (
    <View style={{ gap: spacing.sm }}>
      <AppText variant="overline" muted>
        {title}
      </AppText>
      <View
        style={[
          styles.card,
          { ...surfaceCard, borderRadius: radius.lg, paddingHorizontal: spacing.md },
        ]}
      >
        {rows.map((r, i) => (
          <Pressable
            key={r.label}
            onPress={r.onPress}
            accessibilityRole={r.external ? 'link' : 'button'}
            style={({ pressed }) => [
              styles.row,
              { gap: spacing.md, opacity: pressed ? 0.6 : 1 },
              i > 0 && { borderTopWidth: 1, borderTopColor: colors.border },
            ]}
          >
            <Ionicons name={r.icon} size={20} color={colors.primary} />
            <AppText variant="label" style={{ flex: 1 }}>
              {r.label}
            </AppText>
            <Ionicons
              name={r.external ? 'open-outline' : 'chevron-forward'}
              size={18}
              color={colors.textMuted}
            />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

/** Account and app settings. */
export default function SettingsScreen() {
  const { spacing } = useAppTheme();
  const signOut = useSignOut();
  const isAdmin = useIsAdmin();
  const canEditSignup = useRole() === 'MENTOR';
  const version = Constants.expoConfig?.version ?? '1.0.0';

  return (
    <Screen scroll style={{ gap: spacing.lg }}>
      <ScreenHeader back title="Settings" />
      <Group
        title="Account"
        rows={[
          // The admin account has no profile to edit.
          ...(isAdmin
            ? []
            : [
                {
                  icon: 'person-circle-outline' as const,
                  label: 'Edit Profile',
                  onPress: () => router.push('/profile/edit'),
                },
              ]),
          {
            icon: 'notifications-outline',
            label: 'Notifications',
            onPress: () => router.push('/notifications'),
          },
        ]}
      />
      {canEditSignup ? (
        <Group
          title="Student signup"
          rows={[
            {
              icon: 'time-outline',
              label: 'Preferred Time Slots',
              onPress: () => router.push('/signup-time-slots'),
            },
          ]}
        />
      ) : null}
      <Group
        title="Mittyverse"
        rows={[
          {
            icon: 'globe-outline',
            label: 'Visit mittyverse.com',
            external: true,
            onPress: () => void Linking.openURL('https://www.mittyverse.com/'),
          },
          {
            icon: 'help-circle-outline',
            label: 'Help & Support',
            external: true,
            onPress: () => void Linking.openURL('https://www.mittyverse.com/contact-us/'),
          },
        ]}
      />
      <Group
        title="Session"
        rows={[{ icon: 'log-out-outline', label: 'Logout', onPress: () => void signOut() }]}
      />
      <AppText variant="caption" muted style={{ textAlign: 'center' }}>
        Mittyverse Makerspace · Version {version}
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 56 },
});
