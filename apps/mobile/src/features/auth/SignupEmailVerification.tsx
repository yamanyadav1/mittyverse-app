import { useMutation } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, ScrollView, StyleSheet, View } from 'react-native';

import { AppText, Button, TextField } from '@/components/ui';
import { ApiError, api } from '@/services/api/client';
import { useAppTheme } from '@/theme';

export type SignupEmailProof = { emailOtp?: string; firebaseEmailToken?: string };

/** Keep signup answers on the current screen while the student checks their inbox. */
export function useSignupEmailVerification<T extends { email: string }>(
  createAccount: (input: T, proof?: SignupEmailProof) => Promise<unknown>,
) {
  const [pending, setPending] = useState<T | null>(null);
  const [resendAt, setResendAt] = useState(0);
  const [expiresAt, setExpiresAt] = useState(0);
  const [linkMode, setLinkMode] = useState(false);
  const [verificationToken, setVerificationToken] = useState<string>();
  const send = useMutation({
    mutationFn: ({ email, link }: { email: string; link: boolean }) =>
      api.post<{
        resendAfterSeconds: number;
        expiresAfterSeconds: number;
        verificationToken?: string;
      }>(link ? '/auth/email-link' : '/auth/email-otp', { email }, { auth: false }),
    onMutate: () => {
      setExpiresAt(0);
      setVerificationToken(undefined);
    },
    onSuccess: ({ resendAfterSeconds, expiresAfterSeconds, verificationToken }) => {
      setVerificationToken(verificationToken);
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
    mutationFn: ({ input, code }: { input: T; code: string }) =>
      createAccount(
        input,
        linkMode ? { firebaseEmailToken: verificationToken } : { emailOtp: code },
      ),
    onSuccess: () => {
      setPending(null);
      setVerificationToken(undefined);
    },
  });
  const start = useMutation({
    mutationFn: async (input: T) => {
      const policy = await api.get<{ required: boolean; available?: boolean; method?: string }>(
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
      const link = policy.method === 'firebase_link';
      setLinkMode(link);
      setPending(input);
      send.mutate({ email: input.email, link });
    },
  });

  return {
    start: start.mutate,
    starting: start.isPending,
    error: start.error,
    dialog: pending ? (
      <VerificationDialog
        email={pending.email}
        linkMode={linkMode}
        hasVerificationToken={!!verificationToken}
        resendAt={resendAt}
        expiresAt={expiresAt}
        sending={send.isPending}
        verifying={verify.isPending}
        error={verify.error?.message ?? send.error?.message}
        onVerify={(code) => verify.mutate({ input: pending, code })}
        onResend={() => {
          verify.reset();
          send.mutate({ email: pending.email, link: linkMode });
        }}
        onClose={() => {
          setPending(null);
          setVerificationToken(undefined);
        }}
      />
    ) : null,
  };
}

function VerificationDialog({
  email,
  linkMode,
  hasVerificationToken,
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
  linkMode: boolean;
  hasVerificationToken: boolean;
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
  const ready =
    (linkMode ? hasVerificationToken : code.length === 6) &&
    codeRemaining > 0 &&
    !sending &&
    !verifying;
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
              {linkMode
                ? sending
                  ? `Sending a verification link to ${email}…`
                  : expiresAt === 0
                    ? `Request a verification link for ${email}.`
                    : codeRemaining > 0
                      ? `Open the latest email sent to ${email} (check spam too), confirm your email in the browser, then return here. Finish within ${Math.ceil(codeRemaining / 60)} minutes. Keep this signup screen open.`
                      : 'This verification session has expired. Request a new link below.'
                : sending
                  ? `Sending a code to ${email}…`
                  : expiresAt === 0
                    ? `Request a code for ${email}.`
                    : codeRemaining > 0
                      ? `Enter the 6-digit code sent to ${email}. Valid for ${Math.floor(codeRemaining / 60)}:${String(codeRemaining % 60).padStart(2, '0')}.`
                      : 'Your code has expired. Request a new code below.'}
            </AppText>
            {!linkMode ? (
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
            ) : null}
            {error ? (
              <AppText accessibilityLiveRegion="polite" color={colors.danger}>
                {error}
              </AppText>
            ) : null}
            <Button
              title={linkMode ? 'I’ve verified — create account' : 'Verify & create account'}
              disabled={!ready}
              loading={verifying}
              onPress={() => onVerify(code)}
            />
            <Button
              title={
                remaining
                  ? `Resend in ${remaining}s`
                  : linkMode
                    ? 'Resend verification link'
                    : 'Resend code'
              }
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
