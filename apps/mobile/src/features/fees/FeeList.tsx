import { StyleSheet, View } from 'react-native';

import { AppText, Card, Chip } from '@/components/ui';
import { useAppTheme } from '@/theme';
import type { Fee } from '@/types/models';
import { formatDate, formatMoney } from '@/utils/format';

import { FEE_TONE } from './fees.api';

export function FeeList({ items }: { items: Fee[] }) {
  const { spacing } = useAppTheme();
  return (
    <View style={{ gap: spacing.sm }}>
      {items.map((fee) => (
        <Card key={fee.id} style={styles.row}>
          <View style={{ flex: 1, gap: 4 }}>
            <AppText variant="label">{fee.title}</AppText>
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
      ))}
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: 12 } });
