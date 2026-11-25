import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, PropsWithChildren, ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui';
import { useResponsive } from '@/hooks/useResponsive';
import { HIT_TARGET, fonts, useAppTheme } from '@/theme';

interface QuizLayoutProps extends PropsWithChildren {
  title: string;
  subtitle: string;
  icon: ComponentProps<typeof Ionicons>['name'];
  step: number;
  totalSteps: number;
  onBack?: () => void;
  footer: ReactNode;
}

/**
 * Step-by-step onboarding layout: big bold question + illustration on the left
 * (top on phones), answers on the right, progress dots, back arrow and Next.
 */
export function QuizLayout({
  title,
  subtitle,
  icon,
  step,
  totalSteps,
  onBack,
  footer,
  children,
}: QuizLayoutProps) {
  const { colors, spacing, radius } = useAppTheme();
  const { isTablet } = useResponsive();

  const hero = (
    <View style={{ gap: spacing.md }}>
      <AppText
        style={[
          styles.heroTitle,
          { color: colors.primary, fontFamily: fonts.display },
          isTablet ? { fontSize: 48, lineHeight: 54 } : { fontSize: 30, lineHeight: 36 },
        ]}
      >
        {title}
      </AppText>
      <AppText
        color={colors.primaryPressed}
        style={{ fontSize: isTablet ? 20 : 16, lineHeight: isTablet ? 28 : 22 }}
      >
        {subtitle}
      </AppText>
      {isTablet ? (
        <View
          style={[
            styles.illustration,
            { backgroundColor: colors.surface, borderColor: colors.primary },
          ]}
        >
          <Ionicons name={icon} size={64} color={colors.primary} />
        </View>
      ) : null}
    </View>
  );

  const nav = (
    <View style={styles.navRow}>
      {onBack ? (
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel="Back"
          style={styles.back}
          hitSlop={8}
        >
          <Ionicons name="arrow-back" size={28} color={colors.primary} />
        </Pressable>
      ) : (
        <View style={styles.back} />
      )}
      <View
        style={[styles.dots, { gap: spacing.sm }]}
        accessibilityLabel={`Step ${step} of ${totalSteps}`}
      >
        {Array.from({ length: totalSteps }, (_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              { backgroundColor: i < step ? colors.primary : colors.primarySoft },
              i === step - 1 && { width: 22 },
            ]}
          />
        ))}
      </View>
    </View>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={[styles.brandBar, { backgroundColor: colors.primary }]}>
        <AppText variant="overline" color={colors.onPrimary}>
          Mittyverse Makerspace
        </AppText>
      </View>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={{ flex: 1, flexDirection: isTablet ? 'row' : 'column' }}>
          {isTablet ? (
            <View
              style={[styles.left, { backgroundColor: colors.primarySoft, padding: spacing.xxl }]}
            >
              {hero}
            </View>
          ) : null}
          <View style={{ flex: 1 }}>
            <ScrollView
              contentContainerStyle={{
                padding: spacing.lg,
                gap: spacing.lg,
                maxWidth: 640,
                width: '100%',
                alignSelf: 'center',
              }}
              keyboardShouldPersistTaps="handled"
            >
              {nav}
              {!isTablet ? hero : null}
              {children}
            </ScrollView>
            <View
              style={[
                styles.footer,
                {
                  borderTopColor: colors.border,
                  padding: spacing.md,
                  gap: spacing.sm,
                  borderRadius: radius.sm,
                },
              ]}
            >
              {footer}
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  brandBar: { paddingHorizontal: 24, paddingVertical: 14 },
  left: { flex: 1, justifyContent: 'center' },
  heroTitle: { fontWeight: '900' },
  illustration: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  navRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  back: { width: HIT_TARGET, height: HIT_TARGET, justifyContent: 'center' },
  dots: { flexDirection: 'row', alignItems: 'center' },
  dot: { width: 10, height: 10, borderRadius: 5 },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
});
