import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';

import { colors } from '@/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

/** Filled icon when active, outline when not: clear state at a glance. */
export function tabIcon(name: string) {
  function TabIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
    return (
      <Ionicons
        name={(focused ? name : `${name}-outline`) as IconName}
        color={color as string}
        size={24}
      />
    );
  }
  return TabIcon;
}

/**
 * Shared tab bar look. The height is always set explicitly (bar + the phone's
 * bottom gesture/nav area) so the tabs never slide under the system bar.
 */
export function tabScreenOptions(isTablet: boolean, bottomInset: number) {
  const bottom = Math.max(bottomInset, 8);
  return {
    headerShown: false,
    tabBarActiveTintColor: colors.primary,
    tabBarInactiveTintColor: colors.textMuted,
    tabBarStyle: {
      backgroundColor: colors.surface,
      borderTopColor: colors.border,
      height: (isTablet ? 64 : 58) + bottom,
      paddingTop: 6,
      paddingBottom: bottom,
    },
    tabBarLabelStyle: { fontWeight: '600' as const, fontSize: 12 },
    // Active tab sits on a soft purple pill.
    tabBarActiveBackgroundColor: colors.primarySoft,
    tabBarItemStyle: { borderRadius: 14, marginHorizontal: 6, marginVertical: 2 },
    tabBarLabelPosition: isTablet ? ('beside-icon' as const) : ('below-icon' as const),
    sceneStyle: { backgroundColor: colors.background },
  };
}
