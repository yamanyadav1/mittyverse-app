import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { Share, StyleSheet, View } from 'react-native';

import {
  AppText,
  Avatar,
  Button,
  ErrorView,
  LoadingView,
  Screen,
  ScreenHeader,
} from '@/components/ui';
import { useParentCode } from '@/features/parents/parents.api';
import { fonts, surfaceCard, useAppTheme } from '@/theme';

/** Students: the code a parent enters to follow them, and who is linked already. */
export default function ParentCodeScreen() {
  const { colors, spacing, radius } = useAppTheme();
  const q = useParentCode();

  const share = () => {
    if (!q.data) return;
    void Share.share({
      message: `Follow my classes on the Mittyverse app: sign up as a Parent and enter my code ${q.data.code}`,
    });
  };

  return (
    <Screen
      scroll
      style={{ gap: spacing.lg }}
      onRefresh={() => void q.refetch()}
      refreshing={q.isRefetching}
    >
      <ScreenHeader
        back
        title="Parent Access"
        subtitle="Your parents can follow your classes, attendance, work and fees."
      />
      {q.isPending ? (
        <LoadingView />
      ) : q.isError ? (
        <ErrorView error={q.error} onRetry={() => void q.refetch()} />
      ) : (
        <>
          <View style={[styles.hero, { borderRadius: radius.lg + 4, gap: spacing.sm }]}>
            <LinearGradient
              colors={[colors.primaryDark, colors.primary]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <AppText variant="overline" color="rgba(255,255,255,0.8)">
              Your parent code
            </AppText>
            <AppText
              color="#fff"
              selectable
              accessibilityLabel={`Parent code ${q.data.code.split('').join(' ')}`}
              style={{
                fontFamily: fonts.display,
                fontWeight: '700',
                fontSize: 40,
                lineHeight: 48,
                letterSpacing: 6,
              }}
            >
              {q.data.code}
            </AppText>
            <AppText color="rgba(255,255,255,0.85)">
              Your parent signs up as a Parent in the Mittyverse app and enters this code.
            </AppText>
          </View>

          <Button title="Share Code" iconRight="share-social-outline" size="lg" onPress={share} />

          <View style={{ gap: spacing.sm }}>
            <AppText variant="overline" muted>
              Linked parents
            </AppText>
            {q.data.parents.length ? (
              <View
                style={[
                  styles.list,
                  {
                    ...surfaceCard,
                    borderRadius: radius.lg,
                    paddingHorizontal: spacing.md,
                  },
                ]}
              >
                {q.data.parents.map((p, i) => (
                  <View
                    key={p.id}
                    style={[
                      styles.row,
                      { gap: spacing.md },
                      i > 0 && { borderTopWidth: 1, borderTopColor: colors.border },
                    ]}
                  >
                    <Avatar name={p.name} size={40} />
                    <View style={{ flex: 1 }}>
                      <AppText variant="label">{p.name}</AppText>
                      <AppText variant="caption" muted>
                        {p.email}
                      </AppText>
                    </View>
                    <Ionicons name="checkmark-circle" size={22} color={colors.success} />
                  </View>
                ))}
              </View>
            ) : (
              <AppText muted>No parent linked yet.</AppText>
            )}
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { overflow: 'hidden', padding: 20 },
  list: { borderWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 64, paddingVertical: 10 },
});
