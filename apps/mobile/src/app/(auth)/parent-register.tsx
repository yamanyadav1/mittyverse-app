import { Link } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, View } from 'react-native';

import { AppText, Button, Logo, Screen, TextField } from '@/components/ui';
import { registerSchema, useRegister, type RegisterInput } from '@/features/auth';
import { useAppTheme } from '@/theme';
import { validate, type FieldErrors } from '@/utils/form';

/** Parents sign up with their own details and, optionally, their child's code. */
export default function ParentRegisterScreen() {
  const { spacing, colors } = useAppTheme();
  const register = useRegister();
  const [values, setValues] = useState<RegisterInput>({
    name: '',
    email: '',
    password: '',
    role: 'PARENT',
    childCode: '',
  });
  const [errors, setErrors] = useState<FieldErrors<RegisterInput>>({});

  const update = (key: keyof RegisterInput) => (text: string) =>
    setValues((v) => ({ ...v, [key]: key === 'childCode' ? text.toUpperCase() : text }));

  const onSubmit = () => {
    const result = validate(registerSchema, values);
    if (result.errors) return setErrors(result.errors);
    setErrors({});
    const { childCode, ...rest } = result.data;
    register.mutate(childCode ? { ...rest, childCode } : rest);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <Screen scroll centered style={{ gap: spacing.lg, maxWidth: 480 }}>
        <View style={{ alignItems: 'center', gap: spacing.md }}>
          <Logo width={170} />
          <AppText variant="title">Parent Sign Up</AppText>
          <AppText muted style={{ textAlign: 'center' }}>
            Follow your child’s classes, attendance, work and fees.
          </AppText>
        </View>

        <View style={{ gap: spacing.md }}>
          <TextField
            icon="person-outline"
            placeholder="Your full name"
            autoComplete="name"
            value={values.name}
            onChangeText={update('name')}
            error={errors.name}
          />
          <TextField
            icon="mail-outline"
            placeholder="Email address"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            value={values.email}
            onChangeText={update('email')}
            error={errors.email}
          />
          <TextField
            icon="lock-closed-outline"
            placeholder="Create password"
            secureTextEntry
            autoComplete="new-password"
            value={values.password}
            onChangeText={update('password')}
            error={errors.password}
            hint="At least 8 characters"
          />
          <TextField
            icon="key-outline"
            placeholder="Child code (optional)"
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={12}
            value={values.childCode}
            onChangeText={update('childCode')}
            error={errors.childCode}
            hint="Your child can find it in their app under More → Parent Access"
          />
        </View>

        {register.error ? <AppText color={colors.danger}>{register.error.message}</AppText> : null}

        <Button
          title="Create Account"
          iconRight="arrow-forward"
          size="lg"
          onPress={onSubmit}
          loading={register.isPending}
        />

        <Link href="/login" style={{ alignSelf: 'center', padding: spacing.sm }}>
          <AppText muted>
            Already have an account?{' '}
            <AppText color={colors.primary} variant="label">
              Login
            </AppText>
          </AppText>
        </Link>
      </Screen>
    </KeyboardAvoidingView>
  );
}
