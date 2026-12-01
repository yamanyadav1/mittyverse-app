import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type ColorValue,
  type GestureResponderEvent,
} from 'react-native';

import { colors, shadow } from '@/theme';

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
      borderTopWidth: 0,
      height: (isTablet ? 68 : 64) + bottom,
      paddingTop: 8,
      paddingBottom: bottom,
      ...shadow.raised,
    },
    tabBarLabelStyle: { fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 11 },
    tabBarItemStyle: { marginHorizontal: 2 },
    tabBarLabelPosition: isTablet ? ('beside-icon' as const) : ('below-icon' as const),
    sceneStyle: { backgroundColor: colors.background },
  };
}

/**
 * The centre "Profile" tab: a raised purple circle instead of a plain icon.
 * Used as `tabBarButton` so it keeps the tab's press and selected state.
 */
export function CenterTabButton(props: {
  onPress?: (e: GestureResponderEvent) => void;
  onLongPress?: ((e: GestureResponderEvent) => void) | null;
  accessibilityState?: { selected?: boolean };
  'aria-selected'?: boolean;
  /** Text under the circle (the parent app's centre tab is "Child"). */
  label?: string;
}) {
  const label = props.label ?? 'Profile';
  const selected = props.accessibilityState?.selected ?? props['aria-selected'] ?? false;
  return (
    <Pressable
      onPress={props.onPress}
      onLongPress={props.onLongPress ?? undefined}
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      style={centerStyles.wrap}
    >
      <View
        style={[
          centerStyles.circle,
          { backgroundColor: selected ? colors.primaryPressed : colors.primary },
          shadow.raised,
        ]}
      >
        <Ionicons name={selected ? 'person' : 'person-outline'} size={26} color="#fff" />
      </View>
      <Text style={[centerStyles.label, { color: selected ? colors.primary : colors.textMuted }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const centerStyles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'flex-start' },
  circle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    marginTop: -24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontSize: 11, fontFamily: 'PlusJakartaSans_600SemiBold', marginTop: 4 },
});
