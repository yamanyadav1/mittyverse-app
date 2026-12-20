import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { Link, router } from 'expo-router';
import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  AppText,
  Button,
  DatePickerModal,
  ErrorView,
  LoadingView,
  SegmentedControl,
  TextField,
} from '@/components/ui';
import {
  ADULT_AGE,
  registerSchema,
  useAuthStore,
  useRegister,
  type OnboardingAnswers,
  type RegisterInput,
} from '@/features/auth';
import {
  SignupEmailGate,
  useSignupEmailProof,
  invalidSignupProof,
} from '@/features/auth/SignupEmailGate';
import { useCreateChild } from '@/features/parents/parents.api';
import { QuizFooter, QuizLayout } from './QuizLayout';
import {
  FORMATS,
  GRADES,
  INTERESTS,
  NEEDS,
  ageFrom,
  indiaToday,
  signupTimeSlotOptions,
  toAvailability,
  type LearningFormat,
  type Slot,
} from './onboarding.data';
import { useSignupTimeSlots } from './signupTimeSlots.api';
import { HIT_TARGET, fonts, useAppTheme } from '@/theme';
import { validate, type FieldErrors } from '@/utils/form';
import { dmyToIso, isoToDmy, maskDate } from '@/utils/maskInput';

const TOTAL = 5;
const HERO = require('../../../assets/brand/innovator.jpg');
type StudentSignupInput = RegisterInput & {
  onboarding: OnboardingAnswers & { dateOfBirth: string };
  emailVerificationToken: string;
};

const toggle = <T,>(list: T[], item: T) =>
  list.includes(item) ? list.filter((x) => x !== item) : [...list, item];

/** Small rounded-square chip used for interests (selected = filled purple). */
function Tag({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  const { colors, radius } = useAppTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on }}
      style={[
        styles.tag,
        {
          borderRadius: radius.sm,
          borderColor: on ? colors.primary : colors.border,
          backgroundColor: on ? colors.primary : colors.surface,
        },
      ]}
    >
      <AppText variant="label" color={on ? colors.onPrimary : colors.text} style={{ fontSize: 14 }}>
        {label}
      </AppText>
    </Pressable>
  );
}

interface ForChild {
  /** Profile created: the parent goes back to their app. */
  onDone: (child: { name: string; email: string }) => void;
  /** Leave the steps (back on the first step). */
  onCancel: () => void;
}

/**
 * Student sign-up: intro + 4 short questions. Mentors use /mentor-register.
 * With `forChild`, a parent fills the same steps for a child under 18.
 */
export function StudentSignup({ forChild }: { forChild?: ForChild }) {
  const { colors, spacing, radius } = useAppTheme();
  const register = useRegister();
  const createChild = useCreateChild();
  const emailVerification = useMutation({
    mutationFn: async (input: StudentSignupInput) => {
      if (!forChild) return register.mutateAsync(input);
      const { dateOfBirth, ...onboarding } = input.onboarding;
      const { name, email, password } = input;
      const created = await createChild.mutateAsync({
        name,
        email,
        password,
        emailVerificationToken: input.emailVerificationToken,
        dateOfBirth,
        grade: onboarding.grade,
        onboarding,
      });
      forChild.onDone({ name: created.name, email });
    },
    onError: (error) => {
      if (invalidSignupProof(error)) {
        setEmailProof(undefined);
        setStep(2);
      }
    },
  });
  const { proof: emailProof, setProof: setEmailProof } = useSignupEmailProof();
  const parentEmail = useAuthStore((s) => s.user?.email) ?? '';
  const [emailMode, setEmailMode] = useState<'mine' | 'other'>('mine');
  const [step, setStep] = useState(1);
  const signupTimings = useSignupTimeSlots(step === TOTAL);
  const child = !!forChild;

  // Step 2: about you + account
  const [account, setAccount] = useState<RegisterInput>({
    name: '',
    email: '',
    password: '',
    role: 'STUDENT',
  });
  const [errors, setErrors] = useState<FieldErrors<RegisterInput>>({});
  const [dob, setDob] = useState('');
  const [dobTouched, setDobTouched] = useState(false);
  const [dobPickerOpen, setDobPickerOpen] = useState(false);
  const [grade, setGrade] = useState<string>();
  const [gradeOpen, setGradeOpen] = useState(false);
  // Step 3: interests + class format
  const [interests, setInterests] = useState<string[]>([]);
  const [format, setFormat] = useState<LearningFormat>();
  // Step 4: private notes for mentors
  const [needs, setNeeds] = useState<string[]>([]);
  // Step 5: time slots
  const [slots, setSlots] = useState<(Slot | 'WEEKEND')[]>(['EVENING']);

  const today = indiaToday();
  const isoDob = dmyToIso(dob);
  const age = ageFrom(isoDob, today);
  const dobProblem = !dob
    ? 'Enter a date of birth'
    : age === undefined
      ? 'Enter a valid date of birth'
      : child && age >= ADULT_AGE
        ? `Students ${ADULT_AGE} or older sign up themselves and can share their parent code.`
        : !child && age < ADULT_AGE
          ? `Under ${ADULT_AGE}? Ask your parent to create your student profile.`
          : undefined;
  const credentialsEnabled = child || !dobProblem;
  const back = () =>
    step > 1 ? setStep(step - 1) : forChild ? forChild.onCancel() : router.back();
  const loginEmail = child && emailMode === 'mine' ? parentEmail : account.email;
  const normalizedEmail = loginEmail.trim().toLowerCase();
  const emailVerified = emailProof?.email === normalizedEmail;
  const accountValidation = registerSchema.safeParse({ ...account, email: normalizedEmail });
  const emailVerificationError =
    dobProblem ??
    (!accountValidation.success ? accountValidation.error.issues[0]?.message : undefined);

  const next = () => {
    if (step === 2) {
      setDobTouched(true);
      if (dobProblem) return setErrors({});
      const result = validate(registerSchema, { ...account, email: loginEmail });
      if (result.errors) return setErrors(result.errors);
      if (!emailVerified || !emailProof)
        return setErrors({ email: 'Verify your email to continue.' });
      setErrors({});
    }
    if (step < TOTAL) return setStep(step + 1);
    if (!isoDob || dobProblem) return setStep(2);
    if (!emailVerified || !emailProof) return setStep(2);
    if (!signupTimings.data) return;
    const answers = {
      grade,
      interests,
      learningFormat: format,
      learningNeeds: needs,
      availability: { ...toAvailability(slots), timeSlots: signupTimings.data },
    };
    emailVerification.mutate({
      ...account,
      name: account.name.trim(),
      email: loginEmail.trim().toLowerCase(),
      emailVerificationToken: emailProof.emailVerificationToken,
      onboarding: { dateOfBirth: isoDob, ...answers },
    });
  };

  const onPickNeed = (n: string) => {
    // "None" and "Prefer not to say" are exclusive answers.
    const exclusive = ['None', 'Prefer not to say'];
    if (exclusive.includes(n)) return setNeeds(needs.includes(n) ? [] : [n]);
    setNeeds(
      toggle(
        needs.filter((x) => !exclusive.includes(x)),
        n,
      ),
    );
  };

  const common = {
    step,
    totalSteps: TOTAL,
    onBack: back,
    footer: (
      <QuizFooter
        onBack={step > 1 ? back : undefined}
        onNext={next}
        nextLabel={step === TOTAL ? 'Finish' : 'Next'}
        nextIcon={step === TOTAL ? 'checkmark' : 'arrow-forward'}
        loading={emailVerification.isPending}
        disabled={(step === 2 && !emailVerified) || (step === TOTAL && !signupTimings.data)}
      />
    ),
  };

  if (step === 1)
    return (
      <QuizLayout
        {...common}
        footer={
          <Button
            title="Start"
            iconRight="arrow-forward"
            size="lg"
            onPress={next}
            style={{ flex: 1 }}
          />
        }
      >
        <View style={styles.heroWrap}>
          <View style={[styles.heroBlob, { backgroundColor: colors.primarySoft }]} />
          <Image source={HERO} style={styles.hero} contentFit="cover" />
        </View>
        <View style={{ gap: spacing.sm, alignItems: 'center' }}>
          <AppText
            style={{
              fontFamily: fonts.display,
              fontWeight: '700',
              fontSize: 34,
              lineHeight: 40,
              textAlign: 'center',
            }}
          >
            {child ? "Let's Get to\nKnow Your Child" : "Let's Get to\nKnow You"}
          </AppText>
          <AppText muted style={{ textAlign: 'center', maxWidth: 320 }}>
            {child
              ? "A quick setup to create your child's profile and personalize their learning at Mittyverse Makerspace."
              : `Students ${ADULT_AGE} or older can create their own account. If you’re under ${ADULT_AGE}, ask a parent to sign up and create your student profile.`}
          </AppText>
        </View>
        {child ? null : (
          <View style={{ alignItems: 'center', gap: spacing.sm }}>
            <Link href="/login">
              <AppText muted>
                Already have an account?{' '}
                <AppText variant="label" color={colors.primary}>
                  Login
                </AppText>
              </AppText>
            </Link>
          </View>
        )}
      </QuizLayout>
    );

  if (step === 2)
    return (
      <QuizLayout
        {...common}
        title={child ? 'Tell Us About Your Child' : 'Tell Us About You'}
        subtitle={child ? 'Help us know your child better.' : 'Help us know you better.'}
      >
        <TextField
          icon="person-outline"
          placeholder={child ? "Child's full name" : 'Full Name'}
          autoComplete="name"
          value={account.name}
          onChangeText={(name) => setAccount((a) => ({ ...a, name }))}
          error={errors.name}
        />
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <View style={{ flex: 1 }}>
            <TextField
              label="Date of birth"
              placeholder="DD/MM/YYYY"
              keyboardType="number-pad"
              value={dob}
              onChangeText={(t) => setDob((prev) => maskDate(t, prev))}
              onBlur={() => setDobTouched(true)}
              error={dobTouched || dob.length === 10 ? dobProblem : undefined}
            />
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Choose date of birth"
            onPress={() => setDobPickerOpen(true)}
            style={{
              width: HIT_TARGET + 4,
              height: HIT_TARGET + 4,
              marginTop: 24,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: radius.md,
              backgroundColor: colors.primarySoft,
            }}
          >
            <Ionicons name="calendar-outline" size={22} color={colors.primary} />
          </Pressable>
        </View>
        <DatePickerModal
          visible={dobPickerOpen}
          title="Date of birth"
          value={
            age !== undefined && isoDob
              ? isoDob
              : child
                ? today
                : `${Number(today.slice(0, 4)) - ADULT_AGE}-01-01`
          }
          max={today}
          onClose={() => setDobPickerOpen(false)}
          onSelect={(date) => {
            setDob(isoToDmy(date));
            setDobTouched(true);
          }}
        />
        <TextField
          icon="keypad-outline"
          placeholder="Age"
          value={age !== undefined ? `${age} years` : ''}
          editable={false}
          hint={
            age === undefined
              ? child
                ? 'Calculated from their date of birth'
                : 'Calculated from your date of birth'
              : undefined
          }
        />
        <View style={{ gap: spacing.sm }}>
          <Pressable
            onPress={() => setGradeOpen((o) => !o)}
            accessibilityRole="button"
            accessibilityLabel="Grade / Year of Study"
            style={[
              styles.select,
              {
                borderRadius: radius.md,
                borderColor: gradeOpen ? colors.primary : colors.border,
              },
            ]}
          >
            <Ionicons name="school-outline" size={20} color={colors.textMuted} />
            <AppText style={{ flex: 1 }} muted={!grade}>
              {grade ?? 'Grade / Year of Study'}
            </AppText>
            <Ionicons
              name={gradeOpen ? 'chevron-up' : 'chevron-down'}
              size={20}
              color={colors.text}
            />
          </Pressable>
          {gradeOpen ? (
            <View style={styles.wrap}>
              {GRADES.map((g) => (
                <Tag
                  key={g}
                  label={g}
                  on={grade === g}
                  onPress={() => {
                    setGrade(g);
                    setGradeOpen(false);
                  }}
                />
              ))}
            </View>
          ) : null}
        </View>

        <View style={{ gap: spacing.md, marginTop: spacing.sm }}>
          <AppText variant="label">{child ? "Your child's login" : 'Your login'}</AppText>
          {!credentialsEnabled ? (
            <AppText variant="caption" muted>
              Enter a valid date of birth for age {ADULT_AGE} or older to unlock your login fields.
            </AppText>
          ) : null}
          {child ? (
            <SegmentedControl
              options={[
                { value: 'mine', label: 'Use my email' },
                { value: 'other', label: 'Different email' },
              ]}
              value={emailMode}
              onChange={setEmailMode}
            />
          ) : null}
          {child && emailMode === 'mine' ? (
            <TextField
              icon="mail-outline"
              value={parentEmail}
              editable={false}
              error={errors.email}
              hint="Your child logs in on the Student tab with this email and their own password."
            />
          ) : (
            <TextField
              icon="mail-outline"
              placeholder={child ? "Child's email address" : 'Email address'}
              autoCapitalize="none"
              keyboardType="email-address"
              autoComplete={child || !credentialsEnabled ? 'off' : 'email'}
              editable={credentialsEnabled}
              accessibilityState={{ disabled: !credentialsEnabled }}
              value={credentialsEnabled ? account.email : ''}
              onChangeText={
                credentialsEnabled ? (email) => setAccount((a) => ({ ...a, email })) : undefined
              }
              error={errors.email}
            />
          )}
          <TextField
            icon="lock-closed-outline"
            placeholder={child ? 'Password for your child' : 'Create password'}
            secureTextEntry
            autoComplete={credentialsEnabled ? 'new-password' : 'off'}
            editable={credentialsEnabled}
            accessibilityState={{ disabled: !credentialsEnabled }}
            hint={
              child && emailMode === 'mine'
                ? 'Keep it different from your own password.'
                : credentialsEnabled
                  ? 'Use a unique password you do not use elsewhere.'
                  : undefined
            }
            value={credentialsEnabled ? account.password : ''}
            onChangeText={
              credentialsEnabled ? (password) => setAccount((a) => ({ ...a, password })) : undefined
            }
            error={errors.password}
          />
          <SignupEmailGate
            key={
              normalizedEmail + (emailProof?.email === normalizedEmail ? ':verified' : ':pending')
            }
            email={normalizedEmail}
            validationError={emailVerificationError}
            proof={emailProof}
            onVerified={(proof) => {
              setEmailProof(proof);
              setErrors({});
              setStep(3);
            }}
          />
        </View>
      </QuizLayout>
    );

  if (step === 3)
    return (
      <QuizLayout
        {...common}
        title="Your Interests"
        subtitle="Choose the areas you're most excited about."
      >
        <View style={styles.wrap}>
          {INTERESTS.map((i) => (
            <Tag
              key={i}
              label={i}
              on={interests.includes(i)}
              onPress={() => setInterests(toggle(interests, i))}
            />
          ))}
        </View>
        <AppText variant="heading">Preferred Class Format</AppText>
        <View style={[styles.row, { gap: spacing.sm }]}>
          {FORMATS.map((f) => {
            const on = format === f.value;
            const fg = on ? colors.onPrimary : colors.text;
            return (
              <Pressable
                key={f.value}
                onPress={() => setFormat(on ? undefined : f.value)}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                style={[
                  styles.format,
                  {
                    borderRadius: radius.md,
                    borderColor: on ? colors.primary : colors.border,
                    backgroundColor: on ? colors.primary : colors.surface,
                  },
                ]}
              >
                <Ionicons name={f.icon} size={26} color={fg} />
                <AppText variant="label" color={fg} style={{ textAlign: 'center' }}>
                  {f.label}
                </AppText>
                <AppText
                  variant="caption"
                  color={on ? 'rgba(255,255,255,0.85)' : colors.textMuted}
                  style={{ textAlign: 'center' }}
                >
                  ({f.hint})
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </QuizLayout>
    );

  if (step === 4)
    return (
      <QuizLayout
        {...common}
        title="Notes for Your Mentors"
        subtitle="Anything that helps us make every class work for you."
      >
        <View
          style={[styles.privacy, { backgroundColor: colors.primarySoft, borderRadius: radius.md }]}
        >
          <Ionicons name="lock-closed" size={18} color={colors.primary} />
          <AppText variant="caption" style={{ flex: 1 }}>
            Private: only you and your mentors can see this. Never shown on your public profile.
          </AppText>
        </View>
        <View style={styles.wrap}>
          {NEEDS.map((n) => (
            <Tag key={n} label={n} on={needs.includes(n)} onPress={() => onPickNeed(n)} />
          ))}
        </View>
      </QuizLayout>
    );

  return (
    <QuizLayout
      {...common}
      title="Preferred Time Slots"
      subtitle="When are you usually available for classes?"
    >
      {signupTimings.isPending ? <LoadingView /> : null}
      {!signupTimings.data && signupTimings.isError ? (
        <ErrorView error={signupTimings.error} onRetry={() => void signupTimings.refetch()} />
      ) : null}
      {signupTimings.data ? (
        <View style={{ gap: spacing.sm }}>
          {signupTimeSlotOptions(signupTimings.data).map((s) => {
            const on = slots.includes(s.value);
            return (
              <Pressable
                key={s.value}
                onPress={() => setSlots(toggle(slots, s.value))}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                style={[
                  styles.slot,
                  {
                    borderRadius: radius.md,
                    borderColor: on ? colors.primary : colors.border,
                    backgroundColor: on ? colors.primarySoft : colors.surface,
                  },
                ]}
              >
                <Ionicons
                  name={on ? 'checkbox' : 'square-outline'}
                  size={24}
                  color={on ? colors.primary : colors.textMuted}
                />
                <AppText style={{ flex: 1 }}>
                  <AppText variant="label">{s.label}</AppText>
                  <AppText muted> ({s.hint})</AppText>
                </AppText>
              </Pressable>
            );
          })}
        </View>
      ) : null}
      {emailVerification.error ? (
        <AppText color={colors.danger}>{emailVerification.error.message}</AppText>
      ) : null}
    </QuizLayout>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  row: { flexDirection: 'row' },
  tag: { paddingHorizontal: 14, paddingVertical: 10, borderWidth: 1 },
  select: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 52,
    paddingHorizontal: 16,
    borderWidth: 1,
  },
  format: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 14, borderWidth: 1 },
  privacy: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12 },
  slot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 54,
    paddingHorizontal: 14,
    borderWidth: 1,
  },
  heroWrap: { alignItems: 'center', justifyContent: 'center', height: 280, marginTop: 8 },
  heroBlob: { position: 'absolute', width: 280, height: 280, borderRadius: 140 },
  hero: { width: 240, height: 240, borderRadius: 120 },
});
