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
    tabBarLabelStyle: { fontWeight: '600' as const, fontSize: 11 },
    // Active tab sits on a soft purple pill.
    tabBarActiveBackgroundColor: colors.primarySoft,
    tabBarItemStyle: { borderRadius: 14, marginHorizontal: 2, marginVertical: 2 },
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
    width: 58,
    height: 58,
    borderRadius: 29,
    marginTop: -24,
    borderWidth: 4,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#2E1065',
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  label: { fontSize: 11, fontWeight: '600', marginTop: 2 },
});
