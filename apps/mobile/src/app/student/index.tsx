import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { Screen } from '@/components/ui';
import { ClassFeed } from '@/features/home/ClassFeed';
import { AppBar } from '@/features/home/HomeParts';
import { StudentStarter } from '@/features/home/StudentStarter';
import { LearningLibrary } from '@/features/learn/LearningLibrary';
import { useAppTheme } from '@/theme';

export default function StudentHome() {
  const { spacing } = useAppTheme();
  const qc = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await qc.invalidateQueries();
    setRefreshing(false);
  };

  return (
    <Screen
      scroll
      onRefresh={onRefresh}
      refreshing={refreshing}
      style={{ gap: spacing.lg }}
      header={<AppBar title="Student Home" profileHref="/student/profile" />}
    >
      <ClassFeed emptyContent={<StudentStarter />} showTodaysWork={false} />
      <LearningLibrary />
    </Screen>
  );
}
