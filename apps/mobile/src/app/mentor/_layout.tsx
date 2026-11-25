import { Tabs } from 'expo-router/js-tabs';

import { tabIcon, tabScreenOptions } from '@/components/navigation/tabOptions';
import { useResponsive } from '@/hooks/useResponsive';

export default function MentorTabs() {
  const { isTablet } = useResponsive();
  return (
    <Tabs screenOptions={tabScreenOptions(isTablet)}>
      <Tabs.Screen name="index" options={{ title: 'Classes', tabBarIcon: tabIcon('book') }} />
      <Tabs.Screen
        name="attendance"
        options={{ title: 'Attendance', tabBarIcon: tabIcon('checkbox') }}
      />
      <Tabs.Screen name="students" options={{ title: 'Students', tabBarIcon: tabIcon('people') }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: tabIcon('person') }} />
    </Tabs>
  );
}
