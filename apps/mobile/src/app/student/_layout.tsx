import { Tabs } from 'expo-router/js-tabs';

import { tabIcon, tabScreenOptions } from '@/components/navigation/tabOptions';
import { useResponsive } from '@/hooks/useResponsive';

export default function StudentTabs() {
  const { isTablet } = useResponsive();
  return (
    <Tabs screenOptions={tabScreenOptions(isTablet)}>
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: tabIcon('home') }} />
      <Tabs.Screen
        name="attendance"
        options={{ title: 'Attendance', tabBarIcon: tabIcon('calendar') }}
      />
      <Tabs.Screen name="gallery" options={{ title: 'Gallery', tabBarIcon: tabIcon('images') }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: tabIcon('person') }} />
    </Tabs>
  );
}
