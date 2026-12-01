import type { PropsWithChildren, ReactElement } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewProps,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { MAX_CONTENT_WIDTH, useAppTheme } from '@/theme';

interface ScreenProps extends PropsWithChildren {
  scroll?: boolean;
  centered?: boolean;
  style?: ViewStyle;
  edges?: Edge[];
  /** Pull-to-refresh handler (scroll screens only). */
  onRefresh?: () => void;
  refreshing?: boolean;
  /** Sticky element rendered below the content (e.g. a Save bar). */
  footer?: ReactElement | null;
  /** Sticky bar above the content (the app bar on tab screens). */
  header?: ReactElement | null;
  scrollProps?: ScrollViewProps;
}

/**
 * Base layout for every screen: safe areas, white background and a max content
 * width so layouts look right on phones, tablets and the web.
 */
export function Screen({
  children,
  scroll = false,
  centered = false,
  style,
  edges = ['top', 'left', 'right'],
  onRefresh,
  refreshing = false,
  footer,
  header,
  scrollProps,
}: ScreenProps) {
  const { colors, spacing } = useAppTheme();
  const content = (
    <View
      style={[
        styles.content,
        { paddingHorizontal: spacing.md, paddingVertical: spacing.md },
        centered && styles.centered,
        style,
      ]}
    >
      {children}
    </View>
  );

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]} edges={edges}>
      {header ?? null}
      {scroll ? (
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={colors.primary}
                colors={[colors.primary]}
              />
            ) : undefined
          }
          {...scrollProps}
        >
          {content}
        </ScrollView>
      ) : (
        content
      )}
      {footer ? (
        <View
          style={[
            styles.footer,
            { borderTopColor: colors.border, padding: spacing.md, backgroundColor: colors.surface },
          ]}
        >
          <View style={styles.footerInner}>{footer}</View>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { flexGrow: 1 },
  content: { flex: 1, width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' },
  centered: { justifyContent: 'center' },
  footer: { borderTopWidth: StyleSheet.hairlineWidth },
  footerInner: { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' },
});
