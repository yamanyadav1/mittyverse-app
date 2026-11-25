import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { HIT_TARGET, useAppTheme } from '@/theme';

import { AppText } from './AppText';

interface TextFieldProps extends TextInputProps {
  label: string;
  error?: string;
  hint?: string;
}

export function TextField({ label, error, hint, style, multiline, ...rest }: TextFieldProps) {
  const { colors, radius, spacing } = useAppTheme();
  return (
    <View style={{ gap: spacing.xs }}>
      <AppText variant="label">{label}</AppText>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.textMuted}
        multiline={multiline}
        style={[
          styles.input,
          {
            borderRadius: radius.md,
            borderColor: error ? colors.danger : colors.border,
            backgroundColor: colors.surfaceAlt,
            color: colors.text,
            paddingHorizontal: spacing.md,
            paddingVertical: multiline ? spacing.sm + 4 : 0,
            minHeight: multiline ? 110 : HIT_TARGET + 4,
            textAlignVertical: multiline ? 'top' : 'center',
          },
          style,
        ]}
        {...rest}
      />
      {error ? (
        <AppText variant="caption" color={colors.danger}>
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="caption" muted>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  input: { borderWidth: 1, fontSize: 16 },
});
