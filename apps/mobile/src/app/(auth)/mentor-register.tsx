import { Link } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';

import { AppText, Button, Screen, TextField } from '@/components/ui';
import { registerSchema, useRegister, type RegisterInput } from '@/features/auth';
import { useAppTheme } from '@/theme';
import { validate, type FieldErrors } from '@/utils/form';

import { BrandMark } from '@/features/auth/BrandMark';

/** Mentors sign up with an invite code. Students use the step-by-step quiz (register.tsx). */
export default function MentorRegisterScreen() {
  const { spacing, colors } = useAppTheme();
  const register = useRegister();
  const [values, setValues] = useState<RegisterInput>({
    name: '',
    email: '',
    password: '',
    role: 'MENTOR',
    inviteCode: '',
  });
  const [errors, setErrors] = useState<FieldErrors<RegisterInput>>({});

  const update = (key: keyof RegisterInput) => (text: string) =>
    setValues((v) => ({ ...v, [key]: text }));

  const onSubmit = () => {
    const result = validate(registerSchema, values);
    if (result.errors) return setErrors(result.errors);
    setErrors({});
    register.mutate(result.data);
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Screen scroll centered style={{ gap: spacing.lg, maxWidth: 480 }}>
        <BrandMark />
        <AppText variant="heading">Mentor sign up</AppText>

        <View style={{ gap: spacing.md }}>
          <TextField
            label="Full name"
            autoComplete="name"
            value={values.name}
            onChangeText={update('name')}
            error={errors.name}
          />
          <TextField
            label="Email"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            value={values.email}
            onChangeText={update('email')}
            error={errors.email}
          />
          <TextField
            label="Password"
            secureTextEntry
            autoComplete="new-password"
            value={values.password}
            onChangeText={update('password')}
            error={errors.password}
            hint="Kam se kam 8 characters"
          />
          <TextField
            label="Mentor invite code"
            autoCapitalize="characters"
            value={values.inviteCode}
            onChangeText={update('inviteCode')}
            error={errors.inviteCode}
            hint="Mittyverse admin se milega"
          />
        </View>

        {register.error ? <AppText color={colors.danger}>{register.error.message}</AppText> : null}

        <Button title="Create account" size="lg" onPress={onSubmit} loading={register.isPending} />

        <Link href="/login" style={{ alignSelf: 'center', padding: spacing.sm }}>
          <AppText muted>
            Pehle se account hai?{' '}
            <AppText color={colors.primary} variant="label">
              Login
            </AppText>
          </AppText>
        </Link>
      </Screen>
    </KeyboardAvoidingView>
  );
}
