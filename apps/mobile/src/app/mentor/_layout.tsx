import { Tabs } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CenterTabButton, tabIcon, tabScreenOptions } from '@/components/navigation/tabOptions';
import { useResponsive } from '@/hooks/useResponsive';

export default function MentorTabs() {
  const { isTablet } = useResponsive();
  const insets = useSafeAreaInsets();
  return (
    <Tabs screenOptions={tabScreenOptions(isTablet, insets.bottom)}>
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: tabIcon('home') }} />
      <Tabs.Screen name="students" options={{ title: 'Students', tabBarIcon: tabIcon('people') }} />
      <Tabs.Screen
        name="profile"
        options={{ title: 'Profile', tabBarButton: (props) => <CenterTabButton {...props} /> }}
      />
      <Tabs.Screen
        name="attendance"
        options={{ title: 'Attendance', tabBarIcon: tabIcon('calendar') }}
      />
      <Tabs.Screen name="more" options={{ title: 'More', tabBarIcon: tabIcon('grid') }} />
    </Tabs>
  );
}
