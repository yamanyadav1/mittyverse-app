import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, Button, Logo } from '@/components/ui';
import { useResponsive } from '@/hooks/useResponsive';
import { colors, fonts } from '@/theme';

const HERO = require('../../../assets/brand/ai-ml.jpg');

/** First screen: full-bleed makerspace photo under a deep purple wash. */
export default function WelcomeScreen() {
  const { isTablet } = useResponsive();
  const size = isTablet ? 72 : 46;

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <Image source={HERO} style={StyleSheet.absoluteFill} contentFit="cover" />
      {/* Layered washes stand in for a gradient: light at the top, deep at the bottom. */}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(42,20,82,0.62)' }]} />
      {[0.7, 0.55, 0.4, 0.28].map((h) => (
        <View
          key={h}
          style={[
            styles.bottomWash,
            { height: `${h * 100}%`, backgroundColor: 'rgba(30,12,60,0.2)' },
          ]}
        />
      ))}

      <SafeAreaView style={styles.safe}>
        <View style={styles.top}>
          <Logo light width={isTablet ? 260 : 190} />
        </View>

        <View style={[styles.body, isTablet && { maxWidth: 560 }]}>
          <AppText
            color={colors.onPrimary}
            style={{
              fontFamily: fonts.display,
              fontWeight: '700',
              fontSize: size,
              lineHeight: size * 1.08,
            }}
          >
            {'Learn.\nBuild.\nInnovate.'}
          </AppText>
          <View style={[styles.swoosh, { backgroundColor: colors.star }]} />
          <AppText color="rgba(255,255,255,0.9)" style={{ fontSize: 17, lineHeight: 24 }}>
            A learning platform for builders, makers and innovators.
          </AppText>

          <Button
            title="Get Started"
            iconRight="arrow-forward"
            size="lg"
            onPress={() => router.push('/login')}
            style={{ marginTop: 28, borderRadius: 999 }}
          />
          <AppText
            color="rgba(255,255,255,0.85)"
            style={{ textAlign: 'center', marginTop: 8 }}
            onPress={() => router.push('/register')}
          >
            New here?{' '}
            <AppText variant="label" color={colors.onPrimary}>
              Create account
            </AppText>
          </AppText>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.primaryDark },
  bottomWash: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  safe: { flex: 1, paddingHorizontal: 28, paddingBottom: 24 },
  top: { alignItems: 'center', paddingTop: 36 },
  body: { flex: 1, justifyContent: 'flex-end', gap: 14, width: '100%', alignSelf: 'center' },
  swoosh: { width: 56, height: 4, borderRadius: 2, transform: [{ rotate: '-6deg' }] },
});
