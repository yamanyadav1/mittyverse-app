import Ionicons from '@expo/vector-icons/Ionicons';
import type { PropsWithChildren, ReactNode } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui';
import { useResponsive } from '@/hooks/useResponsive';
import { HIT_TARGET, fonts, useAppTheme } from '@/theme';

interface QuizLayoutProps extends PropsWithChildren {
  title?: string;
  subtitle?: string;
  step: number;
  totalSteps: number;
  onBack?: () => void;
  footer: ReactNode;
}

/**
 * One step of the sign-up quiz: back arrow + progress dots + "2/5" on top,
 * a big serif question, the answers, and Back / Next pinned to the bottom.
 */
export function QuizLayout({
  title,
  subtitle,
  step,
  totalSteps,
  onBack,
  footer,
  children,
}: QuizLayoutProps) {
  const { colors, spacing } = useAppTheme();
  const { isTablet } = useResponsive();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <View style={[styles.inner, { paddingHorizontal: spacing.lg }]}>
          <View style={styles.navRow}>
            {onBack ? (
              <Pressable
                onPress={onBack}
                accessibilityRole="button"
                accessibilityLabel="Back"
                style={styles.back}
                hitSlop={8}
              >
                <Ionicons name="arrow-back" size={26} color={colors.text} />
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
                    { backgroundColor: i < step ? colors.primary : colors.border },
                  ]}
                />
              ))}
            </View>
            <AppText variant="label" style={styles.count}>
              {step}/{totalSteps}
            </AppText>
          </View>

          <ScrollView
            contentContainerStyle={{ paddingVertical: spacing.lg, gap: spacing.lg }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {title ? (
              <View style={{ gap: spacing.sm }}>
                <AppText
                  style={{
                    fontFamily: fonts.display,
                    fontWeight: '700',
                    color: colors.text,
                    fontSize: isTablet ? 42 : 30,
                    lineHeight: isTablet ? 48 : 36,
                  }}
                >
                  {title}
                </AppText>
                {subtitle ? <AppText muted>{subtitle}</AppText> : null}
              </View>
            ) : null}
            {children}
          </ScrollView>

          <View style={[styles.footer, { paddingVertical: spacing.md }]}>{footer}</View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** Text "← Back" on the left and a purple "Next →" pill on the right. */
export function QuizFooter({
  onBack,
  onNext,
  nextLabel = 'Next',
  nextIcon = 'arrow-forward',
  loading,
  disabled,
}: {
  onBack?: () => void;
  onNext: () => void;
  nextLabel?: string;
  nextIcon?: 'arrow-forward' | 'checkmark';
  loading?: boolean;
  disabled?: boolean;
}) {
  const { colors, radius } = useAppTheme();
  return (
    <>
      {onBack ? (
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          style={styles.footerBack}
          hitSlop={8}
        >
          <Ionicons name="arrow-back" size={20} color={colors.text} />
          <AppText variant="label">Back</AppText>
        </Pressable>
      ) : (
        <View />
      )}
      <Pressable
        onPress={onNext}
        disabled={loading || disabled}
        accessibilityRole="button"
        accessibilityLabel={nextLabel}
        accessibilityState={{ disabled: !!(loading || disabled), busy: !!loading }}
        style={({ pressed }) => [
          styles.next,
          {
            borderRadius: radius.md,
            backgroundColor: pressed ? colors.primaryPressed : colors.primary,
            opacity: loading || disabled ? 0.6 : 1,
          },
        ]}
      >
        <AppText variant="label" color={colors.onPrimary} style={{ fontSize: 16 }}>
          {loading ? 'Please wait…' : nextLabel}
        </AppText>
        {!loading ? <Ionicons name={nextIcon} size={20} color={colors.onPrimary} /> : null}
      </Pressable>
    </>
  );
}

const styles = StyleSheet.create({
  inner: { flex: 1, width: '100%', maxWidth: 640, alignSelf: 'center' },
  navRow: { flexDirection: 'row', alignItems: 'center', minHeight: HIT_TARGET },
  back: { width: HIT_TARGET, height: HIT_TARGET, justifyContent: 'center' },
  dots: { flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  dot: { width: 11, height: 11, borderRadius: 6 },
  count: { width: HIT_TARGET, textAlign: 'right' },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  footerBack: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: HIT_TARGET },
  next: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 50,
    paddingHorizontal: 28,
  },
});
