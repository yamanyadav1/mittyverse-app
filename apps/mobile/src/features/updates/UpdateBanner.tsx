import Ionicons from '@expo/vector-icons/Ionicons';
import * as Updates from 'expo-updates';
import { useEffect, useRef } from 'react';
import { AppState, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui';
import { useAppTheme } from '@/theme';

/** Check at most this often when the app comes back to the foreground. */
const RECHECK_MS = 5 * 60 * 1000;

/**
 * Over-the-air updates: checks for a new version when the app opens and each
 * time it returns to the foreground, downloads it, then offers a one-tap restart.
 * Does nothing in development builds (expo-updates is disabled there).
 */
export function UpdateBanner() {
  const { colors, radius } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { isUpdatePending } = Updates.useUpdates();
  const lastCheck = useRef(0);

  useEffect(() => {
    if (__DEV__ || !Updates.isEnabled) return;
    const check = async () => {
      if (Date.now() - lastCheck.current < RECHECK_MS) return;
      lastCheck.current = Date.now();
      try {
        const result = await Updates.checkForUpdateAsync();
        if (result.isAvailable) await Updates.fetchUpdateAsync();
      } catch {
        // Offline or server busy: try again next time the app is opened.
      }
    };
    void check();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void check();
    });
    return () => sub.remove();
  }, []);

  if (!isUpdatePending) return null;

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: insets.bottom + 84 }]}>
      <View
        style={[styles.banner, { backgroundColor: colors.primaryDark, borderRadius: radius.lg }]}
      >
        <Ionicons name="sparkles" size={18} color="#fff" />
        <AppText variant="label" color="#fff" style={{ flex: 1 }}>
          A new version of Mittyverse is ready
        </AppText>
        <Pressable
          onPress={() => void Updates.reloadAsync()}
          accessibilityRole="button"
          style={({ pressed }) => [styles.btn, { opacity: pressed ? 0.8 : 1 }]}
        >
          <AppText variant="label" color={colors.primary}>
            Restart
          </AppText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 12, right: 12 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingLeft: 14,
    paddingRight: 6,
    paddingVertical: 6,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },
  btn: { backgroundColor: '#fff', borderRadius: 999, paddingHorizontal: 16, paddingVertical: 9 },
});
