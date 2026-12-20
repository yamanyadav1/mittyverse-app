import { useMutation } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { AppText, Button, TextField } from '@/components/ui';
import { ApiError, api } from '@/services/api/client';
import { useAppTheme } from '@/theme';

export type VerifiedSignupEmail = {
  email: string;
  emailVerificationToken: string;
  expiresAt: number;
};

export function useSignupEmailProof() {
  const [proof, setProof] = useState<VerifiedSignupEmail>();
  useEffect(() => {
    if (!proof) return;
    const timer = setTimeout(() => setProof(undefined), Math.max(0, proof.expiresAt - Date.now()));
    return () => clearTimeout(timer);
  }, [proof]);
  return { proof, setProof };
}

export const invalidSignupProof = (error: unknown) =>
  error instanceof ApiError &&
  ['EMAIL_OTP_INVALID', 'EMAIL_OTP_REQUIRED'].includes(error.code ?? '');

/** OTP is checked here before profile/onboarding; it never creates an account. */
export function SignupEmailGate({
  email,
  validationError,
  proof,
  onVerified,
}: {
  email: string;
  validationError?: string;
  proof?: VerifiedSignupEmail;
  onVerified: (proof: VerifiedSignupEmail) => void;
}) {
  const { colors, spacing } = useAppTheme();
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  const [code, setCode] = useState('');
  const [showValidationError, setShowValidationError] = useState(false);
  const validateAccount = () => {
    setShowValidationError(true);
    return !validationError;
  };
  const [sent, setSent] = useState(false);
  const [resendAt, setResendAt] = useState(0);
  const [expiresAt, setExpiresAt] = useState(0);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const send = useMutation({
    mutationFn: async () => {
      const policy = await api.get<{ available: boolean; method?: string }>(
        '/auth/email-verification',
        { auth: false },
      );
      if (!policy.available || policy.method === 'firebase_link')
        throw new Error('Email OTP is being enabled. Please try again shortly.');
      return api.post<{ resendAfterSeconds: number; expiresAfterSeconds: number }>(
        '/auth/email-otp',
        { email },
        { auth: false },
      );
    },
    onSuccess: (result) => {
      setSent(true);
      setCode('');
      setResendAt(Date.now() + result.resendAfterSeconds * 1000);
      setExpiresAt(Date.now() + result.expiresAfterSeconds * 1000);
    },
    onError: (error) => {
      if (error instanceof ApiError && error.code === 'EMAIL_OTP_COOLDOWN')
        setResendAt(Date.now() + 60_000);
    },
  });
  const verify = useMutation({
    mutationFn: () =>
      api.post<{ emailVerificationToken: string; expiresAfterSeconds: number }>(
        '/auth/email-otp/verify',
        { email, code },
        { auth: false },
      ),
    onSuccess: (result) => {
      if (active.current)
        onVerified({
          email,
          emailVerificationToken: result.emailVerificationToken,
          expiresAt: Date.now() + result.expiresAfterSeconds * 1000,
        });
    },
  });
  const verified = proof?.email === email && proof.expiresAt > now;
  const cooldown = Math.max(0, Math.ceil((resendAt - now) / 1000));
  const remaining = Math.max(0, Math.ceil((expiresAt - now) / 1000));
  if (verified)
    return (
      <AppText color={colors.success} accessibilityLiveRegion="polite">
        ✓ Email verified
      </AppText>
    );
  return (
    <View style={{ gap: spacing.sm }}>
      {sent ? (
        <>
          <AppText muted>
            A 6-digit code was sent to {email}. Check your inbox or spam folder.
          </AppText>
          <TextField
            label="Email verification code"
            placeholder="6-digit code"
            inputMode="numeric"
            keyboardType="number-pad"
            autoComplete="one-time-code"
            textContentType="oneTimeCode"
            maxLength={6}
            value={code}
            editable={!verify.isPending && !send.isPending}
            onChangeText={(value) => setCode(value.replace(/\D/g, '').slice(0, 6))}
          />
          <AppText variant="caption" muted>
            {remaining > 0
              ? `Code valid for ${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`
              : 'Code expired. Request a new code.'}
          </AppText>
          <Button
            title="Verify & continue"
            disabled={code.length !== 6 || remaining === 0 || send.isPending}
            loading={verify.isPending}
            onPress={() => {
              if (validateAccount()) verify.mutate();
            }}
          />
        </>
      ) : null}
      <Button
        title={sent ? (cooldown ? `Resend in ${cooldown}s` : 'Resend code') : 'Verify email'}
        variant={sent ? 'outline' : 'primary'}
        disabled={cooldown > 0 || verify.isPending}
        loading={send.isPending}
        onPress={() => {
          if (!validateAccount()) return;
          verify.reset();
          send.mutate();
        }}
      />
      {(showValidationError && validationError) || send.error || verify.error ? (
        <AppText color={colors.danger} accessibilityLiveRegion="polite">
          {(showValidationError && validationError) || verify.error?.message || send.error?.message}
        </AppText>
      ) : null}
    </View>
  );
}
