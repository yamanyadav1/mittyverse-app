import Ionicons from '@expo/vector-icons/Ionicons';
import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Button, ChoiceChip, TextField } from '@/components/ui';
import { registerSchema, useRegister, type RegisterInput } from '@/features/auth';
import { QuizLayout } from '@/features/onboarding/QuizLayout';
import {
  DAYS,
  DAY_LABEL,
  FORMATS,
  GRADES,
  INTERESTS,
  NEEDS,
  PRESETS,
  SLOTS,
  type Day,
  type Preset,
  type Slot,
} from '@/features/onboarding/onboarding.data';
import { useAppTheme } from '@/theme';
import { validate, type FieldErrors } from '@/utils/form';

const TOTAL = 5;
const toggle = <T,>(list: T[], item: T) =>
  list.includes(item) ? list.filter((x) => x !== item) : [...list, item];

/** "DD/MM/YYYY" while typing -> "YYYY-MM-DD" (or undefined if incomplete/invalid). */
function parseDob(text: string) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
  if (!m) return undefined;
  const iso = `${m[3]}-${m[2]}-${m[1]}`;
  return Number.isNaN(Date.parse(iso)) ? undefined : iso;
}
const formatDobInput = (raw: string) => {
  const d = raw.replace(/\D/g, '').slice(0, 8);
  return [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join('/');
};

/** Step-by-step student sign-up quiz. Mentors use /mentor-register. */
export default function StudentRegisterScreen() {
  const { colors, spacing, radius } = useAppTheme();
  const register = useRegister();
  const [step, setStep] = useState(1);

  // Step 1: account
  const [account, setAccount] = useState<RegisterInput>({
    name: '',
    email: '',
    password: '',
    role: 'STUDENT',
  });
  const [errors, setErrors] = useState<FieldErrors<RegisterInput>>({});
  // Step 2: about you
  const [dob, setDob] = useState('');
  const [grade, setGrade] = useState<string>();
  const [school, setSchool] = useState('');
  const [city, setCity] = useState('');
  // Step 3: interests
  const [interests, setInterests] = useState<string[]>([]);
  const [topInterest, setTopInterest] = useState<string>();
  const [format, setFormat] = useState<(typeof FORMATS)[number]['value']>();
  // Step 4: learning needs (private)
  const [needs, setNeeds] = useState<string[]>([]);
  // Step 5: timing
  const [preset, setPreset] = useState<Preset>('WEEKDAYS');
  const [days, setDays] = useState<Partial<Record<Day, Slot[]>>>(PRESETS[1]!.days);

  const next = () => {
    if (step === 1) {
      const result = validate(registerSchema, account);
      if (result.errors) return setErrors(result.errors);
      setErrors({});
    }
    if (step < TOTAL) return setStep(step + 1);
    register.mutate({
      ...account,
      onboarding: {
        dateOfBirth: parseDob(dob),
        grade,
        school: school.trim() || undefined,
        location: city.trim() || undefined,
        interests,
        topInterest,
        learningFormat: format,
        learningNeeds: needs,
        availability: { preset, days },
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

  const choosePreset = (p: (typeof PRESETS)[number]) => {
    setPreset(p.value);
    setDays(p.days);
  };
  const toggleSlot = (d: Day, s: Slot) => {
    setPreset('CUSTOM');
    setDays((cur) => {
      const slots = toggle(cur[d] ?? [], s);
      return { ...cur, [d]: slots };
    });
  };

  const footer = (
    <>
      {step >= 3 ? (
        <Button
          title="Skip"
          variant="ghost"
          onPress={() => (step < TOTAL ? setStep(step + 1) : next())}
        />
      ) : null}
      <Button
        title={step === TOTAL ? 'Create account' : 'Next'}
        icon={step === TOTAL ? 'checkmark' : undefined}
        size="lg"
        loading={register.isPending}
        onPress={next}
        style={{ minWidth: 160 }}
      />
    </>
  );

  const common = {
    step,
    totalSteps: TOTAL,
    footer,
    onBack: step > 1 ? () => setStep(step - 1) : undefined,
  };

  if (step === 1)
    return (
      <QuizLayout
        {...common}
        icon="rocket-outline"
        title="Let's get you started!"
        subtitle="Create your Mittyverse student account. Takes about a minute."
      >
        <TextField
          label="Full name"
          autoComplete="name"
          value={account.name}
          onChangeText={(name) => setAccount((a) => ({ ...a, name }))}
          error={errors.name}
        />
        <TextField
          label="Email"
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
          value={account.email}
          onChangeText={(email) => setAccount((a) => ({ ...a, email }))}
          error={errors.email}
        />
        <TextField
          label="Password"
          secureTextEntry
          autoComplete="new-password"
          hint="Kam se kam 8 characters"
          value={account.password}
          onChangeText={(password) => setAccount((a) => ({ ...a, password }))}
          error={errors.password}
        />
        <View style={{ gap: spacing.sm, alignItems: 'center' }}>
          <Link href="/login">
            <AppText muted>
              Pehle se account hai?{' '}
              <AppText variant="label" color={colors.primary}>
                Login
              </AppText>
            </AppText>
          </Link>
          <Link href="/mentor-register">
            <AppText muted>
              Mentor ho?{' '}
              <AppText variant="label" color={colors.primary}>
                Mentor sign up
              </AppText>
            </AppText>
          </Link>
        </View>
        {register.error ? <AppText color={colors.danger}>{register.error.message}</AppText> : null}
      </QuizLayout>
    );

  if (step === 2)
    return (
      <QuizLayout
        {...common}
        icon="person-outline"
        title="Tell us about you"
        subtitle="This helps mentors put you in the right batch."
      >
        <TextField
          label="Birthday"
          placeholder="DD/MM/YYYY"
          keyboardType="number-pad"
          value={dob}
          onChangeText={(t) => setDob(formatDobInput(t))}
          error={dob.length === 10 && !parseDob(dob) ? 'Date sahi nahi hai' : undefined}
        />
        <View style={{ gap: spacing.sm }}>
          <AppText variant="label">Class / Grade</AppText>
          <View style={styles.wrap}>
            {GRADES.map((g) => (
              <ChoiceChip
                key={g}
                label={g}
                selected={grade === g}
                onPress={() => setGrade(grade === g ? undefined : g)}
              />
            ))}
          </View>
        </View>
        <TextField label="School (optional)" value={school} onChangeText={setSchool} />
        <TextField
          label="City (optional)"
          placeholder="Gurugram"
          value={city}
          onChangeText={setCity}
        />
      </QuizLayout>
    );

  if (step === 3)
    return (
      <QuizLayout
        {...common}
        icon="bulb-outline"
        title="What do you love to build?"
        subtitle="Pick any topics you'd like to try. You can change these later."
      >
        <AppText variant="label">Select all that apply</AppText>
        <View style={styles.wrap}>
          {INTERESTS.map((i) => (
            <ChoiceChip
              key={i.label}
              label={i.label}
              icon={i.icon}
              selected={interests.includes(i.label)}
              onPress={() => {
                const nextList = toggle(interests, i.label);
                setInterests(nextList);
                if (topInterest && !nextList.includes(topInterest)) setTopInterest(undefined);
              }}
            />
          ))}
        </View>
        {interests.length > 1 ? (
          <>
            <AppText variant="label">Which one is top of mind?</AppText>
            <View style={styles.wrap}>
              {interests.map((i) => (
                <ChoiceChip
                  key={i}
                  label={i}
                  selected={topInterest === i}
                  onPress={() => setTopInterest(i)}
                />
              ))}
            </View>
          </>
        ) : null}
        <AppText variant="label">How do you want to learn?</AppText>
        <View style={{ gap: spacing.sm }}>
          {FORMATS.map((f) => {
            const on = format === f.value;
            return (
              <Pressable
                key={f.value}
                onPress={() => setFormat(f.value)}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                style={[
                  styles.option,
                  {
                    borderColor: on ? colors.primary : colors.border,
                    borderRadius: radius.md,
                    backgroundColor: on ? colors.primarySoft : colors.surface,
                  },
                ]}
              >
                <Ionicons
                  name={on ? 'checkbox' : 'square-outline'}
                  size={24}
                  color={colors.primary}
                />
                <View style={{ flex: 1 }}>
                  <AppText variant="label">{f.label}</AppText>
                  <AppText variant="caption" muted>
                    {f.hint}
                  </AppText>
                </View>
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
        icon="heart-outline"
        title="Anything mentors should know?"
        subtitle="So we can make every class work for you."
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
            <ChoiceChip
              key={n}
              label={n}
              selected={needs.includes(n)}
              onPress={() => onPickNeed(n)}
            />
          ))}
        </View>
      </QuizLayout>
    );

  return (
    <QuizLayout
      {...common}
      icon="time-outline"
      title="When can you join classes?"
      subtitle="Pick a preset or tap specific days and times. You can update this anytime."
    >
      <View style={styles.wrap}>
        {PRESETS.map((p) => {
          const on = preset === p.value;
          return (
            <Pressable
              key={p.value}
              onPress={() => choosePreset(p)}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              style={[
                styles.preset,
                {
                  borderColor: on ? colors.primary : colors.border,
                  borderRadius: radius.md,
                  backgroundColor: on ? colors.primarySoft : colors.surface,
                },
              ]}
            >
              <Ionicons name={p.icon} size={24} color={colors.primary} />
              <AppText variant="label" color={on ? colors.primary : colors.text}>
                {p.label}
              </AppText>
              <AppText variant="caption" muted>
                {p.hint}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      <View style={{ gap: spacing.md }}>
        {DAYS.map((d) => (
          <View key={d} style={[styles.dayRow, { gap: spacing.sm }]}>
            <AppText variant="label" style={{ width: 96 }}>
              {DAY_LABEL[d]}
            </AppText>
            <View style={[styles.wrap, { flex: 1 }]}>
              {SLOTS.map((s) => (
                <ChoiceChip
                  key={s.value}
                  label={s.label}
                  selected={(days[d] ?? []).includes(s.value)}
                  onPress={() => toggleSlot(d, s.value)}
                />
              ))}
            </View>
          </View>
        ))}
      </View>
      {register.error ? <AppText color={colors.danger}>{register.error.message}</AppText> : null}
    </QuizLayout>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderWidth: 1.5 },
  privacy: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12 },
  preset: {
    flexGrow: 1,
    minWidth: 140,
    alignItems: 'center',
    gap: 4,
    padding: 14,
    borderWidth: 1.5,
  },
  dayRow: { flexDirection: 'row', alignItems: 'center' },
});
