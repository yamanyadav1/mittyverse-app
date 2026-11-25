import { Link } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';

import { AppText, Button, Screen, SegmentedControl, TextField } from '@/components/ui';
import { loginSchema, useLogin, type LoginInput } from '@/features/auth';
import { BrandMark, ROLE_OPTIONS } from '@/features/auth/BrandMark';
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
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Screen scroll centered style={{ gap: spacing.lg, maxWidth: 480 }}>
        <BrandMark />

        <SegmentedControl
          options={ROLE_OPTIONS}
          value={values.role}
          onChange={(role) => setValues((v) => ({ ...v, role }))}
        />

        <View style={{ gap: spacing.md }}>
          <TextField
            label="Email"
            placeholder="you@example.com"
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
            placeholder="••••••••"
            secureTextEntry
            autoComplete="password"
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={onSubmit}
            value={values.password}
            onChangeText={(password) => setValues((v) => ({ ...v, password }))}
            error={errors.password}
          />
        </View>

        {login.error ? <AppText color={colors.danger}>{login.error.message}</AppText> : null}

        <Button
          title={`Login as ${values.role === 'STUDENT' ? 'Student' : 'Mentor'}`}
          size="lg"
          onPress={onSubmit}
          loading={login.isPending}
        />

        <Link href="/register" style={{ alignSelf: 'center', padding: spacing.sm }}>
          <AppText muted>
            Naya account?{' '}
            <AppText color={colors.primary} variant="label">
              Sign up
            </AppText>
          </AppText>
        </Link>
        <Link href="/server" style={{ alignSelf: 'center', padding: spacing.sm }}>
          <AppText variant="caption" muted>
            ⚙ Server settings
          </AppText>
        </Link>
      </Screen>
    </KeyboardAvoidingView>
  );
}
