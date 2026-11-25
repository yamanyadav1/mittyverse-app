import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { AppText, Avatar, Card, ProgressBar, Screen } from '@/components/ui';
import { useMyAttendance } from '@/features/attendance/attendance.api';
import { useAuthStore } from '@/features/auth';
import { useMyFees } from '@/features/fees/fees.api';
import { LessonFeed } from '@/features/lessons/LessonFeed';
import { useAppTheme } from '@/theme';
import { firstName, formatMoney, greeting } from '@/utils/format';

function ProgressPanel() {
  const { colors, spacing } = useAppTheme();
  const user = useAuthStore((s) => s.user);
  const attendance = useMyAttendance();
  const fees = useMyFees();
  const pct = attendance.data?.summary.percentage ?? 0;
  const due = fees.data?.summary.due ?? 0;

  return (
    <View style={{ gap: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <View style={{ flex: 1 }}>
          <AppText muted>{greeting()},</AppText>
          <AppText variant="title">{firstName(user?.name)} 👋</AppText>
        </View>
        <Avatar name={user?.name} uri={user?.avatarUrl} size={48} />
      </View>

      <Card onPress={() => router.push('/student/attendance')} style={{ gap: spacing.sm }}>
        <AppText variant="overline" color={colors.primary}>
          {user?.batch?.name ?? 'My progress'}
        </AppText>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <AppText variant="label">{pct}% attendance</AppText>
          <AppText variant="caption" muted>
            {attendance.data?.summary.total ?? 0} classes
          </AppText>
        </View>
        <ProgressBar value={pct} />
        {due > 0 ? (
          <AppText
            variant="caption"
            color={colors.warning}
            onPress={() => router.push('/student/profile')}
          >
            Fees due: {formatMoney(due)} · tap to view
          </AppText>
        ) : null}
      </Card>
    </View>
  );
}

export default function StudentHome() {
  const qc = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await qc.invalidateQueries();
    setRefreshing(false);
  };

  return (
    <Screen scroll onRefresh={onRefresh} refreshing={refreshing}>
      <LessonFeed header={<ProgressPanel />} showAttendance />
    </Screen>
  );
}
