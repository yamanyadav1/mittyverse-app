import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, Button, ChoiceChip, TextField } from '@/components/ui';
import { ADULT_AGE } from '@/features/auth';
import { GRADES, ageFrom } from '@/features/onboarding/onboarding.data';
import { useAppTheme } from '@/theme';
import { dmyToIso, maskDate } from '@/utils/maskInput';

import { useCreateChild } from './parents.api';

type Errors = Partial<Record<'name' | 'email' | 'password' | 'dob', string>>;

/**
 * Parents make the profile for a child under 18. The child then logs in on the
 * Student tab with the email and password set here.
 */
export function CreateChildForm({
  onCreated,
}: {
  onCreated?: (child: { name: string; email: string }) => void;
}) {
  const { colors, spacing } = useAppTheme();
  const create = useCreateChild();
  const [name, setName] = useState('');
  const [dob, setDob] = useState('');
  const [grade, setGrade] = useState<string>();
  const [school, setSchool] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Errors>({});

  const isoDob = dob.length === 10 ? dmyToIso(dob) : null;
  const age = ageFrom(isoDob ?? undefined);

  const submit = () => {
    const next: Errors = {};
    if (name.trim().length < 2) next.name = 'Enter your child’s full name';
    if (!isoDob || age === undefined) next.dob = 'Enter their date of birth as DD/MM/YYYY';
    else if (age >= ADULT_AGE)
      next.dob = `${ADULT_AGE} or older? They sign up as a Student and share their code with you.`;
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = 'Enter an email for their login';
    if (password.length < 8) next.password = 'At least 8 characters';
    setErrors(next);
    if (Object.keys(next).length) return;
    const login = email.trim().toLowerCase();
    create.mutate(
      {
        name: name.trim(),
        email: login,
        password,
        dateOfBirth: isoDob!,
        grade,
        school: school.trim() || undefined,
      },
      { onSuccess: (child) => onCreated?.({ name: child.name, email: login }) },
    );
  };

  return (
    <View style={{ gap: spacing.md }}>
      <TextField
        label="Child’s full name"
        icon="person-outline"
        autoComplete="off"
        value={name}
        onChangeText={setName}
        error={errors.name}
      />
      <TextField
        label="Date of birth"
        icon="calendar-outline"
        placeholder="DD/MM/YYYY"
        keyboardType="number-pad"
        inputMode="numeric"
        maxLength={10}
        value={dob}
        onChangeText={(t) => setDob((prev) => maskDate(t, prev))}
        error={errors.dob}
        hint={age !== undefined && !errors.dob ? `${age} years old` : undefined}
      />
      <View style={{ gap: spacing.sm }}>
        <AppText variant="label">Class (optional)</AppText>
        <View style={styles.wrap}>
          {GRADES.slice(0, 12).map((g) => (
            <ChoiceChip
              key={g}
              label={g}
              selected={grade === g}
              onPress={() => setGrade(grade === g ? undefined : g)}
            />
          ))}
        </View>
      </View>
      <TextField
        label="School (optional)"
        icon="business-outline"
        value={school}
        onChangeText={setSchool}
      />

      <View style={[styles.note, { backgroundColor: colors.primarySoft, gap: spacing.sm }]}>
        <Ionicons name="key-outline" size={18} color={colors.primary} />
        <AppText variant="caption" style={{ flex: 1 }}>
          Set up your child’s login. They use it on the Student tab of the app.
        </AppText>
      </View>
      <TextField
        label="Login email for your child"
        icon="mail-outline"
        autoCapitalize="none"
        autoComplete="off"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
        error={errors.email}
        hint="Their own email, or one you manage for them"
      />
      <TextField
        label="Password for your child"
        icon="lock-closed-outline"
        secureTextEntry
        autoComplete="new-password"
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        hint="At least 8 characters"
      />

      {create.error ? <AppText color={colors.danger}>{create.error.message}</AppText> : null}

      <Button
        title="Create Profile"
        size="lg"
        iconRight="arrow-forward"
        onPress={submit}
        loading={create.isPending}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  note: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12 },
});
