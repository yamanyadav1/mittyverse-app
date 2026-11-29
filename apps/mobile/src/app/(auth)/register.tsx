import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { Link, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Button, TextField } from '@/components/ui';
import { ADULT_AGE, registerSchema, useRegister, type RegisterInput } from '@/features/auth';
import { QuizFooter, QuizLayout } from '@/features/onboarding/QuizLayout';
import {
  FORMATS,
  GRADES,
  INTERESTS,
  NEEDS,
  TIME_SLOTS,
  ageFrom,
  toAvailability,
  type LearningFormat,
  type Slot,
} from '@/features/onboarding/onboarding.data';
import { fonts, useAppTheme } from '@/theme';
import { validate, type FieldErrors } from '@/utils/form';
import { maskDate } from '@/utils/maskInput';

const TOTAL = 5;
const HERO = require('../../../assets/brand/innovator.jpg');

const toggle = <T,>(list: T[], item: T) =>
  list.includes(item) ? list.filter((x) => x !== item) : [...list, item];

/** "DD/MM/YYYY" while typing -> "YYYY-MM-DD" (or undefined if incomplete/invalid). */
function parseDob(text: string) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
  if (!m) return undefined;
  const iso = `${m[3]}-${m[2]}-${m[1]}`;
  return Number.isNaN(Date.parse(iso)) ? undefined : iso;
}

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

/** Student sign-up: intro + 4 short questions. Mentors use /mentor-register. */
export default function StudentRegisterScreen() {
  const { colors, spacing, radius } = useAppTheme();
  const register = useRegister();
  const [step, setStep] = useState(1);

  // Step 2: about you + account
  const [account, setAccount] = useState<RegisterInput>({
    name: '',
    email: '',
    password: '',
    role: 'STUDENT',
  });
  const [errors, setErrors] = useState<FieldErrors<RegisterInput>>({});
  const [dob, setDob] = useState('');
  const [dobError, setDobError] = useState<string>();
  const [grade, setGrade] = useState<string>();
  const [gradeOpen, setGradeOpen] = useState(false);
  // Step 3: interests + class format
  const [interests, setInterests] = useState<string[]>([]);
  const [format, setFormat] = useState<LearningFormat>();
  // Step 4: private notes for mentors
  const [needs, setNeeds] = useState<string[]>([]);
  // Step 5: time slots
  const [slots, setSlots] = useState<(Slot | 'WEEKEND')[]>(['EVENING']);

  const isoDob = parseDob(dob);
  const age = ageFrom(isoDob);
  const back = () => (step > 1 ? setStep(step - 1) : router.back());

  const next = () => {
    if (step === 2) {
      const result = validate(registerSchema, account);
      // Students under 18 join through a parent, who creates their profile.
      const dobProblem = !isoDob
        ? 'Enter your date of birth'
        : age !== undefined && age < ADULT_AGE
          ? `Under ${ADULT_AGE}? Ask your parent to sign up as a Parent in the app and create your profile.`
          : undefined;
      setDobError(dobProblem);
      if (result.errors) return setErrors(result.errors);
      setErrors({});
      if (dobProblem) return;
    }
    if (step < TOTAL) return setStep(step + 1);
    register.mutate({
      ...account,
      onboarding: {
        dateOfBirth: isoDob,
        grade,
        interests,
        learningFormat: format,
        learningNeeds: needs,
        availability: toAvailability(slots),
      },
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
        loading={register.isPending}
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
            {"Let's Get to\nKnow You"}
          </AppText>
          <AppText muted style={{ textAlign: 'center', maxWidth: 320 }}>
            A quick setup to personalize your learning at Mittyverse Makerspace.
          </AppText>
        </View>
        <View style={{ alignItems: 'center', gap: spacing.sm }}>
          <Link href="/login">
            <AppText muted>
              Already have an account?{' '}
              <AppText variant="label" color={colors.primary}>
                Login
              </AppText>
            </AppText>
          </Link>
          <Link href="/mentor-register">
            <AppText muted>
              Are you a mentor?{' '}
              <AppText variant="label" color={colors.primary}>
                Mentor sign up
              </AppText>
            </AppText>
          </Link>
        </View>
      </QuizLayout>
    );

  if (step === 2)
    return (
      <QuizLayout {...common} title="Tell Us About You" subtitle="Help us know you better.">
        <TextField
          icon="person-outline"
          placeholder="Full Name"
          autoComplete="name"
          value={account.name}
          onChangeText={(name) => setAccount((a) => ({ ...a, name }))}
          error={errors.name}
        />
        <TextField
          icon="calendar-outline"
          placeholder="Date of Birth (DD/MM/YYYY)"
          keyboardType="number-pad"
          value={dob}
          onChangeText={(t) => setDob((prev) => maskDate(t, prev))}
          error={dob.length === 10 && !isoDob ? 'Please enter a valid date' : dobError}
        />
        <TextField
          icon="keypad-outline"
          placeholder="Age"
          value={age !== undefined ? `${age} years` : ''}
          editable={false}
          hint={age === undefined ? 'Calculated from your date of birth' : undefined}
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
          <AppText variant="label">Your login</AppText>
          <TextField
            icon="mail-outline"
            placeholder="Email address"
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
            value={account.email}
            onChangeText={(email) => setAccount((a) => ({ ...a, email }))}
            error={errors.email}
          />
          <TextField
            icon="lock-closed-outline"
            placeholder="Create password"
            secureTextEntry
            autoComplete="new-password"
            hint="At least 8 characters"
            value={account.password}
            onChangeText={(password) => setAccount((a) => ({ ...a, password }))}
            error={errors.password}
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
      <View style={{ gap: spacing.sm }}>
        {TIME_SLOTS.map((s) => {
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
      {register.error ? <AppText color={colors.danger}>{register.error.message}</AppText> : null}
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
