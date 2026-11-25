import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { useAppTheme } from '@/theme';

import { AppText } from './AppText';

interface AvatarProps {
  name?: string | null;
  uri?: string | null;
  size?: number;
}

export function Avatar({ name, uri, size = 44 }: AvatarProps) {
  const { colors } = useAppTheme();
  const initials =
    name
      ?.split(' ')
      .map((p) => p[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() ?? '?';
  const box = { width: size, height: size, borderRadius: size / 2 };

  if (uri) {
    return (
      <Image source={{ uri }} style={box} contentFit="cover" accessibilityLabel={name ?? ''} />
    );
  }
  return (
    <View style={[styles.fallback, box, { backgroundColor: colors.primary }]}>
      <AppText color={colors.onPrimary} style={{ fontSize: size * 0.38, fontWeight: '700' }}>
        {initials}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: { alignItems: 'center', justifyContent: 'center' },
});
