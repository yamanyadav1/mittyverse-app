import { Link } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, View } from 'react-native';

import { AppText, Button, Logo, Screen, TextField } from '@/components/ui';
import { registerSchema, useRegister, type RegisterInput } from '@/features/auth';
import {
  SignupEmailGate,
  useSignupEmailProof,
  invalidSignupProof,
} from '@/features/auth/SignupEmailGate';
import { strongPassword } from '@/utils/password-policy';
import { useAppTheme } from '@/theme';
import { validate, type FieldErrors } from '@/utils/form';

/** Parents sign up with their own details; children are added right after. */
export default function ParentRegisterScreen() {
  const { spacing, colors } = useAppTheme();
  const register = useRegister();
  const { proof: emailProof, setProof: setEmailProof } = useSignupEmailProof();
  const [values, setValues] = useState<RegisterInput>({
    name: '',
    email: '',
    password: '',
    role: 'PARENT',
  });
  const [errors, setErrors] = useState<FieldErrors<RegisterInput>>({});

  const emailValidation = registerSchema.shape.email.safeParse(values.email.trim().toLowerCase());
  const passwordValidation = strongPassword.safeParse(values.password);
  const emailVerificationError = !emailValidation.success
    ? emailValidation.error.issues[0]?.message
    : !passwordValidation.success
      ? passwordValidation.error.issues[0]?.message
      : undefined;

  const update = (key: keyof RegisterInput) => (text: string) =>
    setValues((v) => ({ ...v, [key]: text }));

  const onSubmit = () => {
    const result = validate(registerSchema, values);
    if (result.errors) return setErrors(result.errors);
    setErrors({});
    if (
      !emailProof ||
      emailProof.email !== values.email.trim().toLowerCase() ||
      emailProof.expiresAt <= Date.now()
    )
      return setErrors({ email: 'Verify your email first.' });
    register.mutate(
      { ...result.data, emailVerificationToken: emailProof.emailVerificationToken },
      {
        onError: (error) => {
          if (invalidSignupProof(error)) setEmailProof(undefined);
        },
      },
    );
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
          <SignupEmailGate
            key={
              values.email.trim().toLowerCase() +
              (emailProof?.email === values.email.trim().toLowerCase() ? ':verified' : ':pending')
            }
            email={values.email.trim().toLowerCase()}
            validationError={emailVerificationError}
            proof={emailProof}
            onVerified={setEmailProof}
          />
        </View>

        <AppText variant="caption" muted style={{ textAlign: 'center' }}>
          After signing up you add your child: create their profile if they are under 18, or enter
          the code from their app if they are 18 or older.
        </AppText>

        {register.error ? <AppText color={colors.danger}>{register.error.message}</AppText> : null}

        <Button
          title="Create Account"
          iconRight="arrow-forward"
          size="lg"
          onPress={onSubmit}
          disabled={!emailProof || emailProof.email !== values.email.trim().toLowerCase()}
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
