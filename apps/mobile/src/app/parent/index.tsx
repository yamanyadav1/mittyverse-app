import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';

import { Button, Screen } from '@/components/ui';
import { ClassFeed } from '@/features/home/ClassFeed';
import { AppBar } from '@/features/home/HomeParts';
import { ChildOverview, FeesDueBanner } from '@/features/parents/ChildOverview';
import { ChildSwitcher } from '@/features/parents/ChildSwitcher';
import { useActiveChild } from '@/features/parents/parents.api';
import { useAppTheme } from '@/theme';

/** Parent home: pick a child, see how they are doing, then their classes like on their app. */
export default function ParentHome() {
  const { spacing } = useAppTheme();
  const qc = useQueryClient();
  const child = useActiveChild();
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
      header={<AppBar title="Parent Home" />}
    >
      <ChildSwitcher />
      {child ? (
        <>
          <ChildOverview child={child} />
          <Button
            icon="id-card-outline"
            title="Pickup card"
            iconRight="arrow-forward"
            onPress={() => router.push('/pickup-card')}
          />
          <FeesDueBanner child={child} />
        </>
      ) : null}
      <ClassFeed />
    </Screen>
  );
}
