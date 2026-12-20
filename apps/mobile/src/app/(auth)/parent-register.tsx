import { Link } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, View } from 'react-native';

import { AppText, Button, Logo, Screen, TextField } from '@/components/ui';
import { registerSchema, useRegister, type RegisterInput } from '@/features/auth';
import { useSignupEmailVerification } from '@/features/auth/SignupEmailVerification';
import { useAppTheme } from '@/theme';
import { validate, type FieldErrors } from '@/utils/form';

/** Parents sign up with their own details; children are added right after. */
export default function ParentRegisterScreen() {
  const { spacing, colors } = useAppTheme();
  const register = useRegister();
  const emailVerification = useSignupEmailVerification((input: RegisterInput, proof) =>
    register.mutateAsync({ ...input, ...proof }),
  );
  const [values, setValues] = useState<RegisterInput>({
    name: '',
    email: '',
    password: '',
    role: 'PARENT',
  });
  const [errors, setErrors] = useState<FieldErrors<RegisterInput>>({});

  const update = (key: keyof RegisterInput) => (text: string) =>
    setValues((v) => ({ ...v, [key]: text }));

  const onSubmit = () => {
    const result = validate(registerSchema, values);
    if (result.errors) return setErrors(result.errors);
    setErrors({});
    emailVerification.start(result.data);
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
            hint="Use a unique password you do not use elsewhere."
          />
        </View>

        <AppText variant="caption" muted style={{ textAlign: 'center' }}>
          After signing up you add your child: create their profile if they are under 18, or enter
          the code from their app if they are 18 or older.
        </AppText>

        {emailVerification.error ? (
          <AppText color={colors.danger}>{emailVerification.error.message}</AppText>
        ) : null}

        <Button
          title="Create Account"
          iconRight="arrow-forward"
          size="lg"
          onPress={onSubmit}
          loading={emailVerification.starting}
        />

        <Link href="/login" style={{ alignSelf: 'center', padding: spacing.sm }}>
          <AppText muted>
            Already have an account?{' '}
            <AppText color={colors.primary} variant="label">
              Login
            </AppText>
          </AppText>
        </Link>
        {emailVerification.dialog}
      </Screen>
    </KeyboardAvoidingView>
  );
}
