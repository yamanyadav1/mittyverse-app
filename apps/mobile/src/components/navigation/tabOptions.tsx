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

export function tabScreenOptions(isTablet: boolean) {
  return {
    headerShown: false,
    tabBarActiveTintColor: colors.primary,
    tabBarInactiveTintColor: colors.textMuted,
    tabBarStyle: {
      backgroundColor: colors.surface,
      borderTopColor: colors.border,
      height: isTablet ? 64 : undefined,
    },
    tabBarLabelStyle: { fontWeight: '600' as const, fontSize: 12 },
    tabBarLabelPosition: isTablet ? ('beside-icon' as const) : ('below-icon' as const),
    sceneStyle: { backgroundColor: colors.background },
  };
}
