import Ionicons from '@expo/vector-icons/Ionicons';
import { useState, type ComponentProps } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { HIT_TARGET, useAppTheme } from '@/theme';
import { passwordRequirements, strongPassword } from '@/utils/password-policy';

import { AppText } from './AppText';

type IconName = ComponentProps<typeof Ionicons>['name'];

interface TextFieldProps extends TextInputProps {
  /** Visible label above the box. Leave out for the compact "icon + placeholder" style. */
  label?: string;
  /** Icon shown inside the box on the left. */
  icon?: IconName;
  error?: string;
  hint?: string;
}

/** Text input with an optional leading icon and a show/hide toggle for passwords. */
export function TextField({
  label,
  icon,
  error,
  hint,
  style,
  multiline,
  secureTextEntry,
  placeholder,
  ...rest
}: TextFieldProps) {
  const { colors, radius, spacing } = useAppTheme();
  const [hidden, setHidden] = useState(true);
  const [focused, setFocused] = useState(false);
  const isSecret = !!secureTextEntry;

  return (
    <View style={{ gap: spacing.xs }}>
      {label ? <AppText variant="label">{label}</AppText> : null}
      <View
        style={[
          styles.box,
          {
            borderRadius: radius.md,
            borderColor: error ? colors.danger : focused ? colors.primary : colors.outline,
            backgroundColor: colors.surface,
            paddingHorizontal: spacing.md,
            minHeight: multiline ? 110 : HIT_TARGET + 4,
            alignItems: multiline ? 'flex-start' : 'center',
          },
        ]}
      >
        {icon ? (
          <Ionicons
            name={icon}
            size={20}
            color={colors.textMuted}
            style={multiline ? { marginTop: 14 } : undefined}
          />
        ) : null}
        <TextInput
          {...rest}
          accessibilityLabel={label ?? placeholder}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          multiline={multiline}
          secureTextEntry={isSecret && hidden}
          onFocus={(e) => {
            setFocused(true);
            rest.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            rest.onBlur?.(e);
          }}
          style={[
            styles.input,
            {
              color: colors.text,
              paddingVertical: multiline ? spacing.sm + 4 : 0,
              minHeight: multiline ? 110 : HIT_TARGET,
              textAlignVertical: multiline ? 'top' : 'center',
            },
            style,
          ]}
        />
        {isSecret && rest.editable !== false ? (
          <Pressable
            onPress={() => setHidden((h) => !h)}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
            hitSlop={10}
          >
            <Ionicons
              name={hidden ? 'eye-outline' : 'eye-off-outline'}
              size={22}
              color={colors.text}
            />
          </Pressable>
        ) : null}
      </View>
      {isSecret && rest.autoComplete === 'new-password' && rest.editable !== false ? (
        <View style={{ gap: 4 }}>
          <AppText variant="caption" muted>
            {strongPassword.safeParse(rest.value ?? '').success
              ? 'Password requirements met'
              : 'Create a strong password'}
          </AppText>
          {passwordRequirements.map(({ label: requirement, check }) => (
            <AppText
              key={requirement}
              variant="caption"
              color={check(rest.value ?? '') ? colors.primary : colors.textMuted}
            >
              {check(rest.value ?? '') ? '✓' : '○'} {requirement}
            </AppText>
          ))}
        </View>
      ) : null}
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
  box: { flexDirection: 'row', borderWidth: 1, gap: 12 },
  input: { flex: 1, fontSize: 15, fontFamily: 'PlusJakartaSans_400Regular' },
});
