import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui';
import { fonts, useAppTheme } from '@/theme';
import type { Fee, FeeStatus } from '@/types/models';
import { formatDate, formatMoney } from '@/utils/format';

import { feePeriod } from './fees.api';

type IconName = ComponentProps<typeof Ionicons>['name'];

const STATUS: Record<FeeStatus, { label: string; icon: IconName; bg: string; fg: string }> = {
  PAID: { label: 'Paid', icon: 'checkmark-circle', bg: '#E8E8E8', fg: '#3B1179' },
  PENDING: { label: 'Due', icon: 'time', bg: '#FEF3C7', fg: '#92400E' },
  OVERDUE: { label: 'Overdue', icon: 'alert-circle', bg: '#FFDAD6', fg: '#93000A' },
  WAIVED: { label: 'Waived', icon: 'information-circle', bg: '#DBEAFE', fg: '#1D4ED8' },
};

/** Fee cards (Stitch design): title, period and status, then the amount. */
export function FeeList({
  items,
  onPressItem,
}: {
  items: Fee[];
  onPressItem?: (fee: Fee) => void;
}) {
  const { colors, spacing, radius, shadow } = useAppTheme();
  return (
    <View style={{ gap: spacing.sm + 4 }}>
      {items.map((fee) => {
        const st = STATUS[fee.status];
        const period = feePeriod(fee);
        return (
          <Pressable
            key={fee.id}
            disabled={!onPressItem}
            onPress={() => onPressItem?.(fee)}
            accessibilityRole={onPressItem ? 'button' : undefined}
            style={({ pressed }) => [
              styles.card,
              {
                borderRadius: radius.lg,
                padding: spacing.md,
                backgroundColor: pressed ? colors.surfaceAlt : colors.surface,
              },
              shadow.card,
            ]}
          >
            <View style={[styles.row, { alignItems: 'flex-start', gap: 8 }]}>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="label" numberOfLines={2} style={{ fontSize: 16 }}>
                  {fee.title}
                </AppText>
                {period ? (
                  <AppText variant="caption" muted>
                    {period}
                  </AppText>
                ) : null}
              </View>
              <View style={[styles.row, styles.pill, { backgroundColor: st.bg }]}>
                <Ionicons name={st.icon} size={14} color={st.fg} />
                <AppText
                  variant="caption"
                  color={st.fg}
                  style={{ fontWeight: '600', fontSize: 11 }}
                >
                  {st.label}
                </AppText>
              </View>
            </View>
            <View style={[styles.row, { justifyContent: 'space-between', alignItems: 'flex-end' }]}>
              <View>
                <AppText variant="caption" muted style={{ fontSize: 11 }}>
                  Amount
                </AppText>
                <AppText
                  color="#3B1179"
                  style={{ fontFamily: fonts.display, fontSize: 18, lineHeight: 26 }}
                >
                  {formatMoney(fee.amount, fee.currency)}
                </AppText>
              </View>
              <AppText variant="caption" muted>
                {fee.status === 'PAID' && fee.paidAt
                  ? `Paid on ${formatDate(fee.paidAt)}`
                  : `Due ${formatDate(fee.dueDate)}`}
              </AppText>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  card: { gap: 12 },
  pill: { gap: 4, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
});
