import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Alert, Platform, Pressable, StyleSheet, View } from 'react-native';

import { AppText, Avatar, Button, Screen, ScreenHeader } from '@/components/ui';
import { useChildStore } from '@/features/parents/childStore';
import { useChildren, useSwitchChild, useUnlinkChild } from '@/features/parents/parents.api';
import { useAppTheme } from '@/theme';
import { formatMoney } from '@/utils/format';

/** Parents: every linked child, to switch to, add or remove. */
export default function ChildrenScreen() {
  const { colors, spacing, radius } = useAppTheme();
  const children = useChildren();
  const childId = useChildStore((s) => s.childId);
  const switchChild = useSwitchChild();
  const unlink = useUnlinkChild();

  const confirmRemove = (id: string, name: string) => {
    const remove = () => unlink.mutate(id);
    const message = `You will stop seeing ${name}'s classes, attendance and fees. You can link again with their code.`;
    if (Platform.OS === 'web') {
      if (globalThis.confirm?.(message)) remove();
      return;
    }
    Alert.alert(`Remove ${name}?`, message, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: remove },
    ]);
  };

  return (
    <Screen
      scroll
      style={{ gap: spacing.lg }}
      onRefresh={() => void children.refetch()}
      refreshing={children.isRefetching}
    >
      <ScreenHeader back title="My Children" subtitle="Tap a child to see their dashboard." />
      <View style={{ gap: spacing.sm }}>
        {(children.data ?? []).map((child) => {
          const active = child.id === childId;
          return (
            <View
              key={child.id}
              style={[
                styles.card,
                {
                  borderColor: active ? colors.primary : colors.border,
                  borderRadius: radius.lg,
                  gap: spacing.md,
                  backgroundColor: active ? colors.primarySoft : colors.surface,
                },
              ]}
            >
              <Pressable
                onPress={() => {
                  switchChild(child.id);
                  router.navigate('/parent');
                }}
                accessibilityRole="button"
                accessibilityLabel={`Show ${child.name}`}
                style={[styles.main, { gap: spacing.md }]}
              >
                <Avatar name={child.name} uri={child.avatarUrl} size={52} />
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText variant="label" style={{ fontSize: 16 }}>
                    {child.name}
                  </AppText>
                  <AppText variant="caption" muted>
                    {[child.grade, child.batch?.name].filter(Boolean).join(' · ') ||
                      'Mittyverse Makerspace'}
                  </AppText>
                  <AppText
                    variant="caption"
                    color={child.feesDue > 0 ? colors.warning : colors.success}
                  >
                    {child.feesDue > 0 ? `${formatMoney(child.feesDue)} fees due` : 'Fees paid'}
                    {child.attendanceRate !== null
                      ? `  ·  ${child.attendanceRate}% attendance`
                      : ''}
                  </AppText>
                </View>
              </Pressable>
              <Pressable
                onPress={() => confirmRemove(child.id, child.name)}
                accessibilityRole="button"
                accessibilityLabel={`Remove ${child.name}`}
                hitSlop={8}
                style={styles.remove}
              >
                <Ionicons name="trash-outline" size={20} color={colors.danger} />
              </Pressable>
            </View>
          );
        })}
      </View>
      <Button
        title="Add a Child"
        variant="outline"
        size="lg"
        onPress={() => router.push('/add-child')}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, padding: 14 },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  remove: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
});
