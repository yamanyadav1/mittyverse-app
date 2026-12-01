import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, Screen } from '@/components/ui';
import { AttendanceCalendar } from '@/features/attendance/AttendanceCalendar';
import { useAuthStore } from '@/features/auth';
import { AppBar } from '@/features/home/HomeParts';
import { ChildSwitcher } from '@/features/parents/ChildSwitcher';
import { useActiveChild } from '@/features/parents/parents.api';
import { useAppTheme } from '@/theme';

/** Attendance tab for students (and parents, for the selected child). Stitch design. */
export default function StudentAttendance() {
  const { colors, spacing, radius } = useAppTheme();
  const qc = useQueryClient();
  const me = useAuthStore((s) => s.user);
  const child = useActiveChild();
  const batch = (child ?? me)?.batch?.name;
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
    <Screen
      scroll
      onRefresh={onRefresh}
      refreshing={refreshing}
      style={{ gap: spacing.lg }}
      header={<AppBar title="Attendance" />}
    >
      <View style={[styles.titleRow, { gap: spacing.sm }]}>
        <AppText variant="display" style={{ flexShrink: 1 }}>
          Attendance
        </AppText>
        {batch ? (
          <View style={[styles.pill, { backgroundColor: '#EBDCFF', borderRadius: radius.pill }]}>
            <AppText
              variant="caption"
              color="#260059"
              numberOfLines={1}
              style={{ fontWeight: '600' }}
            >
              {batch}
            </AppText>
          </View>
        ) : null}
      </View>
      <ChildSwitcher />
      <AttendanceCalendar />
      <View style={{ height: spacing.sm, backgroundColor: colors.background }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pill: { paddingHorizontal: 14, paddingVertical: 5, maxWidth: '55%' },
});
