import Ionicons from '@expo/vector-icons/Ionicons';
import { Link } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Pressable, StyleSheet, View } from 'react-native';

import { AppText, Button, Logo, Screen, SegmentedControl, TextField } from '@/components/ui';
import { loginSchema, useLogin, type LoginInput } from '@/features/auth';
import { ROLE_OPTIONS } from '@/features/auth/BrandMark';
import { savedLogin } from '@/services/storage/savedLogin';
import { HIT_TARGET, useAppTheme } from '@/theme';
import { validate, type FieldErrors } from '@/utils/form';

export default function LoginScreen() {
  const { spacing, colors, radius } = useAppTheme();
  const login = useLogin();
  const [values, setValues] = useState<LoginInput>({ email: '', password: '', role: 'STUDENT' });
  const [errors, setErrors] = useState<FieldErrors<LoginInput>>({});
  const [remember, setRemember] = useState(true);

  // Fill in the login saved last time ("Remember me").
  useEffect(() => {
    let active = true;
    void savedLogin.get().then((saved) => {
      if (!active || !saved) return;
      setValues((v) => (v.email || v.password ? v : saved));
    });
    return () => {
      active = false;
    };
  }, []);

  const onSubmit = () => {
    const result = validate(loginSchema, values);
    if (result.errors) return setErrors(result.errors);
    setErrors({});
    const data = result.data;
    // mutateAsync: the screen closes as soon as login succeeds, so a per-call
    // onSuccess would never run. The error is shown from `login.error`.
    login
      .mutateAsync(data)
      .then(() =>
        remember
          ? savedLogin.set({ email: data.email, password: data.password, role: data.role })
          : savedLogin.clear(),
      )
      .catch(() => undefined);
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior="padding">
      <Screen scroll edges={['top', 'bottom', 'left', 'right']} style={styles.page}>
        <View
          style={[
            styles.brandHeader,
            {
              backgroundColor: colors.primarySoft,
              borderRadius: radius.lg,
              paddingVertical: spacing.lg,
              marginBottom: spacing.xl,
            },
          ]}
        >
          <Logo width={176} />
        </View>

        <View style={{ gap: spacing.md }}>
          <AppText variant="display" accessibilityRole="header">
            LMS Login
          </AppText>
          <SegmentedControl
            options={ROLE_OPTIONS}
            value={values.role}
            onChange={(role) => setValues((v) => ({ ...v, role }))}
          />

          <TextField
            label="Email address"
            icon="mail-outline"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
            returnKeyType="next"
            value={values.email}
            onChangeText={(email) => setValues((v) => ({ ...v, email }))}
            error={errors.email}
          />
          <TextField
            label="Password"
            icon="lock-closed-outline"
            secureTextEntry
            autoComplete="password"
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={onSubmit}
            value={values.password}
            onChangeText={(password) => setValues((v) => ({ ...v, password }))}
            error={errors.password}
          />
          <View style={[styles.accountOptions, { columnGap: spacing.md }]}>
            <Pressable
              onPress={() => setRemember((r) => !r)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: remember }}
              style={[styles.option, { gap: spacing.sm }]}
            >
              <Ionicons
                name={remember ? 'checkbox' : 'square-outline'}
                size={22}
                color={remember ? colors.primary : colors.textMuted}
              />
              <AppText variant="label">Remember me</AppText>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              style={styles.option}
              onPress={() =>
                Alert.alert(
                  'Forgot password?',
                  'Please contact your mentor or the Mittyverse office to reset your password.',
                )
              }
            >
              <AppText variant="label" color={colors.primary}>
                Forgot Password?
              </AppText>
            </Pressable>
          </View>

          {login.error ? (
            <AppText accessibilityLiveRegion="polite" color={colors.danger}>
              {login.error.message}
            </AppText>
          ) : null}

          <Button title="Login" size="lg" onPress={onSubmit} loading={login.isPending} />
        </View>

        <View
          style={[
            styles.links,
            { borderTopColor: colors.border, marginTop: spacing.lg, paddingTop: spacing.md },
          ]}
        >
          <Link
            href={
              values.role === 'MENTOR'
                ? '/mentor-register'
                : values.role === 'PARENT'
                  ? '/parent-register'
                  : '/register'
            }
          >
            <AppText muted style={styles.linkText}>
              New to Mittyverse?{' '}
              <AppText color={colors.primary} variant="label">
                Create Account
              </AppText>
            </AppText>
          </Link>
          <Link href="/server" asChild>
            <Pressable style={{ ...styles.option, gap: spacing.xs, paddingHorizontal: spacing.sm }}>
              <Ionicons name="settings-outline" size={16} color={colors.textMuted} />
              <AppText variant="caption" muted>
                Server settings
              </AppText>
            </Pressable>
          </Link>
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  page: { flexBasis: 'auto', flexShrink: 0, maxWidth: 460 },
  brandHeader: { alignItems: 'center' },
  accountOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  option: { minHeight: HIT_TARGET, flexDirection: 'row', alignItems: 'center' },
  links: { alignItems: 'center', borderTopWidth: StyleSheet.hairlineWidth },
  linkText: { textAlign: 'center' },
});
