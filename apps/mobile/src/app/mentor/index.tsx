import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { AppText, Avatar, Fab, Screen, StatTile } from '@/components/ui';
import { useDailyAttendance } from '@/features/attendance/attendance.api';
import { useAuthStore } from '@/features/auth';
import { LessonFeed } from '@/features/lessons/LessonFeed';
import { colors, useAppTheme } from '@/theme';
import { firstName, greeting, toIsoDate } from '@/utils/format';

function MentorPanel() {
  const { spacing } = useAppTheme();
  const user = useAuthStore((s) => s.user);
  const today = useDailyAttendance(toIsoDate(new Date()));
  const total = today.data?.length ?? 0;
  const marked = today.data?.filter((r) => r.status).length ?? 0;
  const present =
    today.data?.filter((r) => r.status === 'PRESENT' || r.status === 'LATE').length ?? 0;

  return (
    <View style={{ gap: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <View style={{ flex: 1 }}>
          <AppText muted>{greeting()},</AppText>
          <AppText variant="title">{firstName(user?.name)} 👋</AppText>
        </View>
        <Avatar name={user?.name} uri={user?.avatarUrl} size={48} />
      </View>
      {/* One-tap shortcuts to the two daily jobs. */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        <StatTile
          label="Attendance"
          value={
            marked === total && total > 0 ? `${present}/${total} ✓` : `${marked}/${total} marked`
          }
          icon="checkbox"
          tone={marked === total && total > 0 ? colors.success : colors.warning}
          onPress={() => router.push('/mentor/attendance')}
        />
        <StatTile
          label="Students"
          value={String(total)}
          icon="people"
          onPress={() => router.push('/mentor/students')}
        />
      </View>
    </View>
  );
}

export default function MentorHome() {
  const qc = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = async () => {
    setRefreshing(true);
    await qc.invalidateQueries();
    setRefreshing(false);
  };
  const addLesson = () => router.push('/lessons/new');

  return (
    <View style={{ flex: 1 }}>
      <Screen scroll onRefresh={onRefresh} refreshing={refreshing} style={{ paddingBottom: 96 }}>
        <LessonFeed
          header={<MentorPanel />}
          emptyAction={{ label: "Add today's work", onPress: addLesson }}
        />
      </Screen>
      <Fab icon="add" label="Today's work" onPress={addLesson} />
    </View>
  );
}
