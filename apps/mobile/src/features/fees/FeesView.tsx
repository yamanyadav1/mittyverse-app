import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, EmptyState, ErrorView, LoadingView, Screen } from '@/components/ui';
import { AppBar } from '@/features/home/HomeParts';
import { ChildSwitcher } from '@/features/parents/ChildSwitcher';
import { fonts, useAppTheme } from '@/theme';
import type { Fee } from '@/types/models';
import { formatDate, formatMoney } from '@/utils/format';

import { FeeList } from './FeeList';
import { useMyFees } from './fees.api';

type Filter = 'ALL' | 'PAID' | 'DUE';

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'ALL', label: 'All' },
  { value: 'PAID', label: 'Paid' },
  { value: 'DUE', label: 'Due' },
];

const isDue = (f: Fee) => f.status === 'PENDING' || f.status === 'OVERDUE';

/** Latest end date of a paid period ("Paid till ..."). */
function paidTill(items: Fee[]) {
  return items
    .filter((f) => f.status === 'PAID' && f.periodEnd)
    .map((f) => f.periodEnd as string)
    .sort()
    .pop();
}

/** Parent app Fees tab (Stitch design): the selected child's dues, payments and fee items. */
export function FeesView() {
  const { colors, spacing, radius, shadow } = useAppTheme();
  const q = useMyFees();
  const [filter, setFilter] = useState<Filter>('ALL');

  const items = q.data?.items ?? [];
  const shown =
    filter === 'ALL'
      ? items
      : items.filter((f) => (filter === 'PAID' ? f.status === 'PAID' : isDue(f)));
  const s = q.data?.summary;
  const till = paidTill(items);
  const overdue = items.filter((f) => f.status === 'OVERDUE').length;

  return (
    <Screen
      scroll
      style={{ gap: spacing.md }}
      onRefresh={() => void q.refetch()}
      refreshing={q.isRefetching}
      header={<AppBar title="Fees" />}
    >
      <View style={{ gap: 4 }}>
        <AppText variant="heading" color="#3B1179">
          Fees &amp; Payments
        </AppText>
        <AppText muted>Tuition, lab kits and term payments</AppText>
      </View>
      <ChildSwitcher />
      {q.isPending ? (
        <LoadingView />
      ) : q.isError ? (
        <ErrorView error={q.error} onRetry={() => void q.refetch()} />
      ) : s ? (
        <>
          <View
            style={[
              styles.summary,
              { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg },
              shadow.card,
            ]}
          >
            <View style={[styles.blob, { backgroundColor: '#EBDCFF' }]} />
            <View style={[styles.row, { alignItems: 'flex-start' }]}>
              <View style={{ flex: 1, gap: 4 }}>
                <AppText variant="overline" muted>
                  Total outstanding
                </AppText>
                <View style={[styles.row, { gap: 8, flexWrap: 'wrap' }]}>
                  <AppText
                    color="#3B1179"
                    style={{ fontFamily: fonts.display, fontSize: 24, lineHeight: 32 }}
                  >
                    {formatMoney(s.due, s.currency)} Due
                  </AppText>
                  <View
                    style={[
                      styles.row,
                      styles.pill,
                      { backgroundColor: s.due ? '#FFDAD6' : '#EADDFF' },
                    ]}
                  >
                    <Ionicons
                      name={s.due ? 'alert-circle' : 'checkmark-circle'}
                      size={14}
                      color={s.due ? '#93000A' : '#230C4B'}
                    />
                    <AppText
                      variant="caption"
                      color={s.due ? '#93000A' : '#230C4B'}
                      style={{ fontWeight: '600', fontSize: 11 }}
                    >
                      {s.due ? (overdue ? `${overdue} overdue` : 'Payment due') : 'All settled'}
                    </AppText>
                  </View>
                </View>
              </View>
              <View
                style={[
                  styles.iconBox,
                  { backgroundColor: colors.surfaceAlt, borderRadius: radius.lg },
                ]}
              >
                <Ionicons name="shield-checkmark-outline" size={22} color={colors.primary} />
              </View>
            </View>

            <View
              style={[
                styles.row,
                styles.coverage,
                { backgroundColor: colors.surfaceAlt, borderRadius: radius.md },
              ]}
            >
              <Ionicons name="calendar-outline" size={18} color="#685393" />
              <AppText variant="caption" style={{ fontSize: 13, flex: 1 }}>
                {till ? (
                  <>
                    Coverage active ·{' '}
                    <AppText
                      variant="caption"
                      color={colors.primary}
                      style={{ fontSize: 13, fontWeight: '700' }}
                    >
                      Paid till {formatDate(till)}
                    </AppText>
                  </>
                ) : (
                  'No paid period yet'
                )}
              </AppText>
            </View>

            <View style={[styles.row, { gap: 12 }]}>
              {[
                { label: 'Total paid', value: formatMoney(s.paid, s.currency) },
                { label: 'Total fees', value: formatMoney(s.total, s.currency) },
              ].map((b) => (
                <View
                  key={b.label}
                  style={[
                    styles.box,
                    { backgroundColor: colors.surfaceAlt, borderRadius: radius.md },
                  ]}
                >
                  <AppText variant="caption" muted style={{ fontSize: 11 }}>
                    {b.label}
                  </AppText>
                  <AppText variant="label" style={{ fontSize: 16 }}>
                    {b.value}
                  </AppText>
                </View>
              ))}
            </View>
            <AppText variant="caption" muted>
              To pay, contact the Mittyverse office. Payments show here once recorded.
            </AppText>
          </View>

          <View style={[styles.row, { justifyContent: 'space-between', marginTop: spacing.sm }]}>
            <AppText variant="heading" color="#3B1179">
              All fees
            </AppText>
            <AppText variant="caption" muted>
              {items.length} record{items.length === 1 ? '' : 's'}
            </AppText>
          </View>
          <View style={[styles.row, { gap: 8 }]}>
            {FILTERS.map((f) => {
              const on = f.value === filter;
              return (
                <Pressable
                  key={f.value}
                  onPress={() => setFilter(f.value)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  style={[styles.chip, { backgroundColor: on ? colors.primary : '#EEEEEE' }]}
                >
                  <AppText
                    variant="caption"
                    color={on ? '#fff' : colors.textMuted}
                    style={{ fontWeight: '600', fontSize: 12 }}
                  >
                    {f.label}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
          {shown.length ? (
            <FeeList items={shown} />
          ) : (
            <EmptyState
              icon="wallet-outline"
              title={items.length ? 'Nothing here' : 'No fees yet'}
              message={
                items.length ? 'No fees match this filter.' : 'Fee records will appear here.'
              }
            />
          )}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  summary: { overflow: 'hidden', gap: 14 },
  blob: {
    position: 'absolute',
    right: -40,
    top: -40,
    width: 144,
    height: 144,
    borderRadius: 72,
    opacity: 0.5,
  },
  pill: { gap: 4, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  iconBox: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  coverage: { gap: 8, paddingHorizontal: 12, paddingVertical: 8 },
  box: { flex: 1, padding: 10, gap: 2 },
  chip: { borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7 },
});
