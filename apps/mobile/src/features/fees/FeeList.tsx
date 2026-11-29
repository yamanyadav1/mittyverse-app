import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Card, Chip } from '@/components/ui';
import { useAppTheme } from '@/theme';
import type { Fee } from '@/types/models';
import { formatDate, formatMoney } from '@/utils/format';

import { FEE_TONE, feePeriod } from './fees.api';

export function FeeList({
  items,
  onPressItem,
}: {
  items: Fee[];
  onPressItem?: (fee: Fee) => void;
}) {
  const { spacing } = useAppTheme();
  return (
    <View style={{ gap: spacing.sm }}>
      {items.map((fee) => (
        <Pressable
          key={fee.id}
          disabled={!onPressItem}
          onPress={() => onPressItem?.(fee)}
          accessibilityRole={onPressItem ? 'button' : undefined}
        >
          <Card style={styles.row}>
            <View style={{ flex: 1, gap: 4 }}>
              <AppText variant="label">{fee.title}</AppText>
              {feePeriod(fee) ? <AppText variant="caption">For {feePeriod(fee)}</AppText> : null}
              <AppText variant="caption" muted>
                {fee.status === 'PAID' && fee.paidAt
                  ? `Paid on ${formatDate(fee.paidAt)}`
                  : `Due ${formatDate(fee.dueDate)}`}
              </AppText>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 6 }}>
              <AppText variant="heading">{formatMoney(fee.amount, fee.currency)}</AppText>
              <Chip label={fee.status} tone={FEE_TONE[fee.status]} />
            </View>
          </Card>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: 12 } });
