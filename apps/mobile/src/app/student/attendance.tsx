import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { Screen, ScreenHeader } from '@/components/ui';
import { AttendanceCalendar } from '@/features/attendance/AttendanceCalendar';
import { useAppTheme } from '@/theme';

export default function StudentAttendance() {
  const { spacing } = useAppTheme();
  const qc = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([
      qc.invalidateQueries({ queryKey: ['attendance'] }),
      qc.invalidateQueries({ queryKey: ['holidays'] }),
    ]);
    setRefreshing(false);
  };

  return (
    <Screen scroll onRefresh={onRefresh} refreshing={refreshing} style={{ gap: spacing.lg }}>
      <ScreenHeader overline="My record" title="Attendance" />
      <AttendanceCalendar />
    </Screen>
  );
}
