import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';

import { Button, Screen } from '@/components/ui';
import { ClassFeed } from '@/features/home/ClassFeed';
import { AppBar } from '@/features/home/HomeParts';
import { ChildOverview, FeesDueBanner } from '@/features/parents/ChildOverview';
import { ChildSwitcher } from '@/features/parents/ChildSwitcher';
import { useActiveChild, useSwitchChild } from '@/features/parents/parents.api';
import { usePickupNotices } from '@/features/pickups/pickups.api';
import { useAppTheme } from '@/theme';

/** Parent home: pick a child, see how they are doing, then their classes like on their app. */
export default function ParentHome() {
  const { spacing } = useAppTheme();
  const qc = useQueryClient();
  const child = useActiveChild();
  const switchChild = useSwitchChild();
  const requests = usePickupNotices();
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
      {requests.data
        ?.filter((n) => n.visitor && !n.approvedAt && !n.collectedAt && !n.cancelledAt)
        .map((n) => (
          <Button
            key={n.id}
            icon="camera-outline"
            title={'Review pickup · ' + n.child}
            onPress={() => {
              switchChild(n.childId);
              router.push('/pickup-card');
            }}
          />
        ))}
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
