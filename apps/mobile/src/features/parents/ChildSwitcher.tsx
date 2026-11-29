import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText, Avatar } from '@/components/ui';
import { useAppTheme } from '@/theme';
import { firstName } from '@/utils/format';

import { useChildStore } from './childStore';
import { useChildren, useSwitchChild } from './parents.api';

/**
 * Parent app: one pill per child (tap to switch) and "Add child".
 * Renders nothing for students and mentors, so shared screens can include it freely.
 */
export function ChildSwitcher() {
  const { colors, spacing } = useAppTheme();
  const children = useChildren();
  const childId = useChildStore((s) => s.childId);
  const switchChild = useSwitchChild();
  if (!children.data?.length) return null;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      // ScrollView grows to fill spare height by default, which stretched the pills on
      // short screens (e.g. Fees with few items): keep it to its content.
      style={{ flexGrow: 0 }}
      contentContainerStyle={{ gap: spacing.sm, paddingVertical: 2, alignItems: 'center' }}
      accessibilityRole="tablist"
    >
      {children.data.map((child) => {
        const active = child.id === childId;
        return (
          <Pressable
            key={child.id}
            onPress={() => switchChild(child.id)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={`Show ${child.name}`}
            style={[
              styles.pill,
              {
                backgroundColor: active ? colors.primary : colors.surface,
                borderColor: active ? colors.primary : colors.border,
              },
            ]}
          >
            <Avatar name={child.name} uri={child.avatarUrl} size={30} />
            <AppText variant="label" color={active ? colors.onPrimary : colors.text}>
              {firstName(child.name)}
            </AppText>
          </Pressable>
        );
      })}
      <Pressable
        onPress={() => router.push('/add-child')}
        accessibilityRole="button"
        accessibilityLabel="Add a child"
        style={[styles.pill, styles.add, { borderColor: colors.primary }]}
      >
        <View style={[styles.plus, { backgroundColor: colors.primarySoft }]}>
          <Ionicons name="add" size={18} color={colors.primary} />
        </View>
        <AppText variant="label" color={colors.primary}>
          Add child
        </AppText>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1.5,
    borderRadius: 999,
    paddingLeft: 5,
    paddingRight: 16,
    minHeight: 44,
  },
  add: { borderStyle: 'dashed' },
  plus: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
});
