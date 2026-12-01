import Ionicons from '@expo/vector-icons/Ionicons';
import { useQuery } from '@tanstack/react-query';
import { Share, StyleSheet, View } from 'react-native';

import { AppText, Button, ErrorView, LoadingView, Screen, ScreenHeader } from '@/components/ui';
import { api } from '@/services/api/client';
import { fonts, useAppTheme } from '@/theme';

const STEPS = [
  'Send this code to the new mentor',
  'They open the app → Mentor tab → Create Account',
  'They enter their name, email, password and this code',
];

/** Admin: the code new mentors type when they sign up. */
export default function InviteCodeScreen() {
  const { colors, spacing, radius, shadow } = useAppTheme();
  const q = useQuery({
    queryKey: ['admin', 'invite-code'],
    queryFn: () => api.get<{ code: string }>('/admin/invite-code'),
  });

  const share = () => {
    if (!q.data) return;
    void Share.share({
      message: `Join Mittyverse as a mentor: open the Mittyverse app, go to the Mentor tab, tap Create Account and enter this invite code: ${q.data.code}`,
    });
  };

  return (
    <Screen scroll style={{ gap: spacing.lg }}>
      <ScreenHeader
        back
        title="Mentor invite code"
        subtitle="New mentors need this code to create their account."
      />
      {q.isPending ? (
        <LoadingView />
      ) : q.isError ? (
        <ErrorView error={q.error} onRetry={() => void q.refetch()} />
      ) : (
        <>
          <View
            style={[
              styles.codeCard,
              { backgroundColor: colors.surface, borderRadius: radius.lg, gap: spacing.sm },
              shadow.card,
            ]}
          >
            <AppText variant="overline" muted>
              Current code
            </AppText>
            <AppText
              selectable
              color={colors.primary}
              style={{ fontFamily: fonts.display, fontSize: 26, lineHeight: 34, letterSpacing: 1 }}
            >
              {q.data.code}
            </AppText>
            <AppText variant="caption" muted>
              Press and hold the code to copy it.
            </AppText>
          </View>

          <Button
            title="Share with a mentor"
            icon="share-social-outline"
            size="lg"
            onPress={share}
          />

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

          <View style={[styles.row, { gap: spacing.sm, alignItems: 'flex-start' }]}>
            <Ionicons name="shield-checkmark-outline" size={18} color={colors.textMuted} />
            <AppText variant="caption" muted style={{ flex: 1 }}>
              Anyone with this code can sign up as a mentor and see students. To change it, update
              MENTOR_INVITE_CODE in the server settings on Render. Existing mentors are not
              affected.
            </AppText>
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  codeCard: { padding: 20, alignItems: 'center' },
  steps: { padding: 16 },
  num: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
