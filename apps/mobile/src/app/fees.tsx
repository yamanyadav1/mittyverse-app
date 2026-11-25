import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

import {
  AppText,
  EmptyState,
  ErrorView,
  LoadingView,
  Screen,
  ScreenHeader,
  SectionHeader,
} from '@/components/ui';
import { FeeList } from '@/features/fees/FeeList';
import { useMyFees } from '@/features/fees/fees.api';
import { fonts, useAppTheme } from '@/theme';
import { formatMoney } from '@/utils/format';

/** Student fees: what is due, what is paid, and every fee item. */
export default function FeesScreen() {
  const { colors, spacing, radius } = useAppTheme();
  const q = useMyFees();

  return (
    <Screen
      scroll
      style={{ gap: spacing.lg }}
      onRefresh={() => void q.refetch()}
      refreshing={q.isRefetching}
    >
      <ScreenHeader back title="Fees & Payments" />
      {q.isPending ? (
        <LoadingView />
      ) : q.isError ? (
        <ErrorView error={q.error} onRetry={() => void q.refetch()} />
      ) : (
        <>
          <View style={[styles.hero, { borderRadius: radius.lg + 4 }]}>
            <LinearGradient
              colors={[colors.primaryDark, colors.primary]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <AppText variant="overline" color="rgba(255,255,255,0.8)">
              Amount due
            </AppText>
            <AppText
              color="#fff"
              style={{ fontFamily: fonts.display, fontWeight: '700', fontSize: 36, lineHeight: 42 }}
            >
              {formatMoney(q.data.summary.due, q.data.summary.currency)}
            </AppText>
            <View style={{ flexDirection: 'row', gap: spacing.lg }}>
              <View>
                <AppText variant="caption" color="rgba(255,255,255,0.75)">
                  Paid
                </AppText>
                <AppText variant="label" color="#fff">
                  {formatMoney(q.data.summary.paid, q.data.summary.currency)}
                </AppText>
              </View>
              <View>
                <AppText variant="caption" color="rgba(255,255,255,0.75)">
                  Total
                </AppText>
                <AppText variant="label" color="#fff">
                  {formatMoney(q.data.summary.total, q.data.summary.currency)}
                </AppText>
              </View>
            </View>
            <AppText variant="caption" color="rgba(255,255,255,0.8)">
              To pay, contact the Mittyverse office. Payments show here once recorded.
            </AppText>
          </View>
          <SectionHeader title="All fees" />
          {q.data.items.length ? (
            <FeeList items={q.data.items} />
          ) : (
            <EmptyState
              icon="wallet-outline"
              title="No fees yet"
              message="Fee records will appear here."
            />
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { overflow: 'hidden', padding: 20, gap: 10 },
});
