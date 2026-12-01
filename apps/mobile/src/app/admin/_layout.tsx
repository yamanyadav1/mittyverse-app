import { Tabs } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { tabIcon, tabScreenOptions } from '@/components/navigation/tabOptions';
import { useResponsive } from '@/hooks/useResponsive';

/** Admin tabs. Every staff screen (sessions, fees, tasks, batches) is reachable from here too. */
export default function AdminTabs() {
  const { isTablet } = useResponsive();
  const insets = useSafeAreaInsets();
  return (
    <Tabs screenOptions={tabScreenOptions(isTablet, insets.bottom)}>
      <Tabs.Screen
        name="index"
        options={{ title: 'Dashboard', tabBarIcon: tabIcon('speedometer') }}
      />
      <Tabs.Screen name="people" options={{ title: 'People', tabBarIcon: tabIcon('people') }} />
      <Tabs.Screen
        name="attendance"
        options={{ title: 'Attendance', tabBarIcon: tabIcon('calendar') }}
      />
      <Tabs.Screen name="fees" options={{ title: 'Fees', tabBarIcon: tabIcon('wallet') }} />
      <Tabs.Screen name="more" options={{ title: 'More', tabBarIcon: tabIcon('grid') }} />
    </Tabs>
  );
}
