import { View } from 'react-native';

import { AppText, Card, Chip, ProgressBar, StatTile } from '@/components/ui';
import { colors, useAppTheme } from '@/theme';
import type { AttendanceReport } from '@/types/models';
import { formatDate } from '@/utils/format';

import { ATTENDANCE_META } from './attendance.ui';

export function AttendanceReportView({ report }: { report: AttendanceReport }) {
  const { spacing } = useAppTheme();
  const { summary, records } = report;
  return (
    <View style={{ gap: spacing.lg }}>
      <Card style={{ gap: spacing.sm }}>
        <AppText variant="display" color={colors.primary}>
          {summary.percentage}%
        </AppText>
        <AppText muted>Overall attendance · {summary.total} classes</AppText>
        <ProgressBar value={summary.percentage} />
      </Card>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        <StatTile
          label="Present"
          value={String(summary.present)}
          icon="checkmark-circle"
          tone={colors.success}
        />
        <StatTile label="Late" value={String(summary.late)} icon="time" tone={colors.warning} />
        <StatTile
          label="Absent"
          value={String(summary.absent)}
          icon="close-circle"
          tone={colors.danger}
        />
      </View>
      <View style={{ gap: spacing.sm }}>
        {records.map((r) => (
          <Card
            key={r.id}
            style={{ flexDirection: 'row', alignItems: 'center', padding: spacing.md }}
          >
            <AppText variant="label" style={{ flex: 1 }}>
              {formatDate(r.date, { weekday: 'short' })}
            </AppText>
            <Chip {...ATTENDANCE_META[r.status]} />
          </Card>
        ))}
      </View>
    </View>
  );
}
