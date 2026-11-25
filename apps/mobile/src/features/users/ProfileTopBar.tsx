import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState, type ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Logo } from '@/components/ui';
import { useHasNewActivity } from '@/features/notifications/activity';
import { useAppTheme } from '@/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

export interface MenuItem {
  label: string;
  icon: IconName;
  onPress: () => void;
}

function Icon({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={({ pressed }) => [styles.icon, { opacity: pressed ? 0.6 : 1 }]}
    >
      <Ionicons name={icon} size={24} color={colors.text} />
    </Pressable>
  );
}

/** Back · logo · search · notifications · ⋮ menu, as in the profile mockup. */
export function ProfileTopBar({ menu = [] }: { menu?: MenuItem[] }) {
  const { colors, radius } = useAppTheme();
  const hasNew = useHasNewActivity();
  const [open, setOpen] = useState(false);

  return (
    <View style={{ zIndex: 10 }}>
      <View style={styles.row}>
        <Icon
          icon="arrow-back"
          label="Go back"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        />
        <View style={{ flex: 1, alignItems: 'flex-start', marginLeft: 4 }}>
          <Logo width={120} />
        </View>
        <Icon icon="search-outline" label="Search" onPress={() => router.push('/search')} />
        <View>
          <Icon
            icon="notifications-outline"
            label="Notifications"
            onPress={() => router.push('/notifications')}
          />
          {hasNew ? <View style={[styles.dot, { backgroundColor: colors.primary }]} /> : null}
        </View>
        {menu.length ? (
          <Icon icon="ellipsis-vertical" label="More options" onPress={() => setOpen((o) => !o)} />
        ) : null}
      </View>
      {open ? (
        <View
          style={[
            styles.menu,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radius.md,
            },
          ]}
        >
          {menu.map((m) => (
            <Pressable
              key={m.label}
              onPress={() => {
                setOpen(false);
                m.onPress();
              }}
              accessibilityRole="menuitem"
              style={({ pressed }) => [
                styles.menuItem,
                { backgroundColor: pressed ? colors.surfaceAlt : 'transparent' },
              ]}
            >
              <Ionicons name={m.icon} size={18} color={colors.text} />
              <AppText variant="label">{m.label}</AppText>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  icon: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  dot: {
    position: 'absolute',
    top: 7,
    right: 8,
    width: 9,
    height: 9,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: '#fff',
  },
  menu: {
    position: 'absolute',
    right: 0,
    top: 44,
    minWidth: 200,
    borderWidth: 1,
    paddingVertical: 6,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
});
