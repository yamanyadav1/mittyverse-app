import { Tabs } from 'expo-router/js-tabs';
import { useEffect } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ErrorView, LoadingView } from '@/components/ui';
import { CenterTabButton, tabIcon, tabScreenOptions } from '@/components/navigation/tabOptions';
import { useChildStore } from '@/features/parents/childStore';
import { useChildren } from '@/features/parents/parents.api';
import { LinkFirstChild } from '@/features/parents/LinkFirstChild';
import { useResponsive } from '@/hooks/useResponsive';

export default function ParentTabs() {
  const { isTablet } = useResponsive();
  const insets = useSafeAreaInsets();
  const children = useChildren();
  const childId = useChildStore((s) => s.childId);
  const setChildId = useChildStore((s) => s.setChildId);
  const list = children.data;
  const selected = list?.some((c) => c.id === childId) ?? false;

  // Show the first child until the parent picks another (or after one is removed).
  useEffect(() => {
    if (list && !selected) setChildId(list[0]?.id ?? null);
  }, [list, selected, setChildId]);

  if (children.isPending) return <LoadingView />;
  if (children.isError)
    return <ErrorView error={children.error} onRetry={() => void children.refetch()} />;
  if (!children.data.length) return <LinkFirstChild />;
  // Child screens read the selected child from the store: wait until it is set.
  if (!selected) return <LoadingView />;

  return (
    <Tabs screenOptions={tabScreenOptions(isTablet, insets.bottom)}>
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: tabIcon('home') }} />
      <Tabs.Screen
        name="attendance"
        options={{ title: 'Attendance', tabBarIcon: tabIcon('calendar') }}
      />
      <Tabs.Screen
        name="child"
        options={{
          title: 'Child',
          tabBarButton: (props) => <CenterTabButton {...props} label="Child" />,
        }}
      />
      <Tabs.Screen name="fees" options={{ title: 'Fees', tabBarIcon: tabIcon('wallet') }} />
      <Tabs.Screen name="more" options={{ title: 'More', tabBarIcon: tabIcon('grid') }} />
    </Tabs>
  );
}
