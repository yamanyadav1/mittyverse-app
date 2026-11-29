import { Tabs } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CenterTabButton, tabIcon, tabScreenOptions } from '@/components/navigation/tabOptions';
import { useResponsive } from '@/hooks/useResponsive';

/** Parent tabs. A child is always selected here (see ParentGate in the root layout). */
export default function ParentTabs() {
  const { isTablet } = useResponsive();
  const insets = useSafeAreaInsets();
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
