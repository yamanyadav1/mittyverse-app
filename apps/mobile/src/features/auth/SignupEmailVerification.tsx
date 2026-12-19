import { useMutation } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, ScrollView, StyleSheet, View } from 'react-native';

import { AppText, Button, TextField } from '@/components/ui';
import { ApiError, api } from '@/services/api/client';
import { useAppTheme } from '@/theme';

const endpoint = '/auth/email-otp';

/** Keep signup answers on the current screen while the student checks their inbox. */
export function useSignupEmailVerification<T extends { email: string }>(
  createAccount: (input: T, emailOtp?: string) => Promise<unknown>,
) {
  const [pending, setPending] = useState<T | null>(null);
  const [resendAt, setResendAt] = useState(0);
  const [expiresAt, setExpiresAt] = useState(0);
  const send = useMutation({
    mutationFn: (email: string) =>
      api.post<{ resendAfterSeconds: number; expiresAfterSeconds: number }>(
        endpoint,
        { email },
        { auth: false },
      ),
    onMutate: () => setExpiresAt(0),
    onSuccess: ({ resendAfterSeconds, expiresAfterSeconds }) => {
      setResendAt(Date.now() + resendAfterSeconds * 1000);
      setExpiresAt(Date.now() + expiresAfterSeconds * 1000);
    },
    onError: (error) => {
      if (error instanceof ApiError && error.code === 'EMAIL_OTP_COOLDOWN') {
        setResendAt(Date.now() + 60_000);
      }
    },
  });
  const verify = useMutation({
    mutationFn: ({ input, code }: { input: T; code: string }) => createAccount(input, code),
    onSuccess: () => setPending(null),
  });
  const start = useMutation({
    mutationFn: async (input: T) => {
      const policy = await api.get<{ required: boolean; available?: boolean }>(
        '/auth/email-verification',
        {
          auth: false,
        },
      );
      if (policy.required && policy.available === false)
        throw new Error('Email verification is being set up. Please try again later.');
      if (!policy.required) return createAccount(input);
      send.reset();
      verify.reset();
      setResendAt(0);
      setPending(input);
      send.mutate(input.email);
    },
  });

  return {
    start: start.mutate,
    starting: start.isPending,
    error: start.error,
    dialog: pending ? (
      <VerificationDialog
        email={pending.email}
        resendAt={resendAt}
        expiresAt={expiresAt}
        sending={send.isPending}
        verifying={verify.isPending}
        error={verify.error?.message ?? send.error?.message}
        onVerify={(code) => verify.mutate({ input: pending, code })}
        onResend={() => {
          verify.reset();
          send.mutate(pending.email);
        }}
        onClose={() => setPending(null)}
      />
    ) : null,
  };
}

function VerificationDialog({
  email,
  resendAt,
  expiresAt,
  sending,
  verifying,
  error,
  onVerify,
  onResend,
  onClose,
}: {
  email: string;
  resendAt: number;
  expiresAt: number;
  sending: boolean;
  verifying: boolean;
  error?: string;
  onVerify: (code: string) => void;
  onResend: () => void;
  onClose: () => void;
}) {
  const { colors, radius, spacing } = useAppTheme();
  const [code, setCode] = useState('');
  const [now, setNow] = useState(Date.now);
  const remaining = Math.max(0, Math.ceil((resendAt - now) / 1000));
  const codeRemaining = Math.max(0, Math.ceil((expiresAt - now) / 1000));
  const ready = code.length === 6 && codeRemaining > 0 && !sending && !verifying;
  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(tick);
  }, []);

  return (
    <Modal
      transparent
      visible
      animationType="fade"
      onRequestClose={() => {
        if (!verifying && !sending) onClose();
      }}
    >
      <KeyboardAvoidingView behavior="padding" style={styles.backdrop}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          <View
            accessibilityViewIsModal
            style={{
              ...styles.panel,
              backgroundColor: colors.surface,
              borderRadius: radius.lg,
              padding: spacing.lg,
              gap: spacing.md,
            }}
          >
            <AppText variant="title" accessibilityRole="header">
              Verify your email
            </AppText>
            <AppText muted>
              {sending
                ? `Sending a code to ${email}…`
                : expiresAt === 0
                  ? `Request a code for ${email}.`
                  : codeRemaining > 0
                    ? `Enter the 6-digit code sent to ${email}. Valid for ${Math.floor(codeRemaining / 60)}:${String(codeRemaining % 60).padStart(2, '0')}.`
                    : 'Your code has expired. Request a new code below.'}
            </AppText>
            <TextField
              label="Verification code"
              placeholder="6-digit code"
              inputMode="numeric"
              keyboardType="number-pad"
              autoComplete="one-time-code"
              textContentType="oneTimeCode"
              maxLength={6}
              value={code}
              editable={!verifying}
              onChangeText={(value) => setCode(value.replace(/\D/g, '').slice(0, 6))}
              onSubmitEditing={() => ready && onVerify(code)}
            />
            {error ? (
              <AppText accessibilityLiveRegion="polite" color={colors.danger}>
                {error}
              </AppText>
            ) : null}
            <Button
              title="Verify & create account"
              disabled={!ready}
              loading={verifying}
              onPress={() => onVerify(code)}
            />
            <Button
              title={remaining ? `Resend in ${remaining}s` : 'Resend code'}
              variant="outline"
              disabled={remaining > 0 || verifying}
              loading={sending}
              onPress={() => {
                setCode('');
                onResend();
              }}
            />
            <Button
              title="Back to signup"
              variant="ghost"
              disabled={verifying || sending}
              onPress={onClose}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(18, 12, 27, 0.48)' },
  content: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 16 },
  panel: { width: '100%', maxWidth: 420 },
});
