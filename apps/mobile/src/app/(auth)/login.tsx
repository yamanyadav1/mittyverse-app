import Ionicons from '@expo/vector-icons/Ionicons';
import { Link } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Pressable, View } from 'react-native';

import { AppText, Button, Logo, Screen, SegmentedControl, TextField } from '@/components/ui';
import { loginSchema, useLogin, type LoginInput } from '@/features/auth';
import { ROLE_OPTIONS } from '@/features/auth/BrandMark';
import { useAppTheme } from '@/theme';
import { validate, type FieldErrors } from '@/utils/form';

export default function LoginScreen() {
  const { spacing, colors } = useAppTheme();
  const login = useLogin();
  const [values, setValues] = useState<LoginInput>({ email: '', password: '', role: 'STUDENT' });
  const [errors, setErrors] = useState<FieldErrors<LoginInput>>({});

  const onSubmit = () => {
    const result = validate(loginSchema, values);
    if (result.errors) return setErrors(result.errors);
    setErrors({});
    login.mutate(result.data);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <Screen scroll centered style={{ gap: spacing.lg, maxWidth: 460 }}>
        <View style={{ alignItems: 'center', gap: spacing.md, marginBottom: spacing.sm }}>
          <Logo width={170} />
          <AppText variant="title">LMS Login</AppText>
        </View>

        <SegmentedControl
          options={ROLE_OPTIONS}
          value={values.role}
          onChange={(role) => setValues((v) => ({ ...v, role }))}
        />

        <View style={{ gap: spacing.md }}>
          <TextField
            icon="mail-outline"
            placeholder="Email address"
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
            icon="lock-closed-outline"
            placeholder="Password"
            secureTextEntry
            autoComplete="password"
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={onSubmit}
            value={values.password}
            onChangeText={(password) => setValues((v) => ({ ...v, password }))}
            error={errors.password}
          />
          <Pressable
            style={{ alignSelf: 'flex-end' }}
            hitSlop={10}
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

        {login.error ? <AppText color={colors.danger}>{login.error.message}</AppText> : null}

        <Button title="Login" size="lg" onPress={onSubmit} loading={login.isPending} />

        <View style={{ alignItems: 'center', gap: spacing.sm }}>
          <Link
            href={
              values.role === 'MENTOR'
                ? '/mentor-register'
                : values.role === 'PARENT'
                  ? '/parent-register'
                  : '/register'
            }
          >
            <AppText muted>
              New to Mittyverse?{' '}
              <AppText color={colors.primary} variant="label">
                Create Account
              </AppText>
            </AppText>
          </Link>
          <Link href="/server" style={{ padding: spacing.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Ionicons name="settings-outline" size={14} color={colors.textMuted} />
              <AppText variant="caption" muted>
                Server settings
              </AppText>
            </View>
          </Link>
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}
