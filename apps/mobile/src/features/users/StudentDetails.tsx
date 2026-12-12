import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui';
import {
  FORMATS,
  ageFrom,
  signupTimeSlotOptions,
  type SignupTimeSlots,
} from '@/features/onboarding/onboarding.data';
import { useAppTheme } from '@/theme';
import type { Profile } from '@/types/models';
import { formatDate } from '@/utils/format';

type IconName = ComponentProps<typeof Ionicons>['name'];

/** Sign-up answers (only sent to the student, their mentors and the admin). */
interface Answers {
  dateOfBirth?: string | null;
  grade?: string | null;
  school?: string | null;
  interests?: string[];
  topInterest?: string | null;
  learningFormat?: string | null;
  learningNeeds?: string[];
  availability?: {
    preset?: string;
    days?: Partial<Record<string, string[]>>;
    timeSlots?: Partial<SignupTimeSlots>;
  } | null;
}

const DAY_ORDER = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
const DAY_LABEL: Record<string, string> = {
  MON: 'Mon',
  TUE: 'Tue',
  WED: 'Wed',
  THU: 'Thu',
  FRI: 'Fri',
  SAT: 'Sat',
  SUN: 'Sun',
};

/** "Evening · Mon – Fri", "Morning · Sat, Sun" ... one line per time slot. */
function slotLines(availability: Answers['availability']) {
  const days = availability?.days ?? {};
  const bySlot = new Map<string, string[]>();
  for (const day of DAY_ORDER) {
    for (const slot of days[day] ?? []) bySlot.set(slot, [...(bySlot.get(slot) ?? []), day]);
  }
  return signupTimeSlotOptions(availability?.timeSlots)
    .filter((t) => bySlot.has(t.value))
    .map((t) => {
      const list = bySlot.get(t.value)!;
      const weekdays = ['MON', 'TUE', 'WED', 'THU', 'FRI'].every((d) => list.includes(d));
      const rest = list.filter((d) => !weekdays || ['SAT', 'SUN'].includes(d));
      const when = [weekdays ? 'Mon – Fri' : null, ...rest.map((d) => DAY_LABEL[d])]
        .filter(Boolean)
        .join(', ');
      return `${t.label} (${t.hint}) · ${when}`;
    });
}

function Row({ icon, label, children }: { icon: IconName; label: string; children: ReactNode }) {
  const { colors, spacing } = useAppTheme();
  return (
    <View style={[styles.row, { gap: spacing.md }]}>
      <View style={[styles.icon, { backgroundColor: '#EBDCFF' }]}>
        <Ionicons name={icon} size={18} color={colors.primary} />
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <AppText variant="caption" muted style={{ fontWeight: '600' }}>
          {label}
        </AppText>
        {children}
      </View>
    </View>
  );
}

function Chips({ items }: { items: string[] }) {
  return (
    <View style={styles.chips}>
      {items.map((i) => (
        <View key={i} style={[styles.chip, { backgroundColor: '#EADDFF' }]}>
          <AppText variant="caption" color="#230C4B" style={{ fontWeight: '600' }}>
            {i}
          </AppText>
        </View>
      ))}
    </View>
  );
}

/**
 * "Student details": what the student (or their parent) answered when the account
 * was created. Shown to mentors and the admin at the bottom of a student's page.
 */
export function StudentDetails({ profile }: { profile: Profile }) {
  const { colors, spacing, radius, shadow } = useAppTheme();
  const a = profile as Profile & Answers;
  const dob = a.dateOfBirth ? a.dateOfBirth.slice(0, 10) : null;
  const age = ageFrom(dob ?? undefined);
  const format = FORMATS.find((f) => f.value === a.learningFormat);
  const slots = slotLines(a.availability);
  const needs = (a.learningNeeds ?? []).filter((n) => n !== 'None');
  const empty = !dob && !a.grade && !a.school && !a.interests?.length && !format && !slots.length;

  return (
    <View
      style={[
        {
          backgroundColor: colors.surface,
          borderRadius: radius.lg,
          padding: spacing.md,
          gap: spacing.md,
        },
        shadow.card,
      ]}
    >
      <View style={[styles.row, { gap: 8 }]}>
        <AppText variant="heading" style={{ flex: 1 }}>
          Student details
        </AppText>
        <View style={[styles.row, styles.private, { backgroundColor: colors.surfaceAlt }]}>
          <Ionicons name="lock-closed" size={12} color={colors.textMuted} />
          <AppText variant="caption" muted style={{ fontSize: 11 }}>
            Mentors & admin only
          </AppText>
        </View>
      </View>
      {empty ? (
        <AppText muted>No sign-up answers for this student.</AppText>
      ) : (
        <View style={{ gap: spacing.md }}>
          {dob ? (
            <Row icon="calendar-outline" label="Date of birth">
              <AppText variant="label">
                {formatDate(`${dob}T00:00:00Z`)}
                {age !== undefined ? ` · ${age} years` : ''}
              </AppText>
            </Row>
          ) : null}
          {a.grade || a.school ? (
            <Row icon="school-outline" label="Class & school">
              <AppText variant="label">{[a.grade, a.school].filter(Boolean).join(' · ')}</AppText>
            </Row>
          ) : null}
          {a.interests?.length ? (
            <Row icon="sparkles-outline" label="Interests">
              <Chips items={a.interests} />
            </Row>
          ) : null}
          {format ? (
            <Row icon={format.icon} label="Preferred class format">
              <AppText variant="label">
                {format.label} <AppText muted>({format.hint})</AppText>
              </AppText>
            </Row>
          ) : null}
          <Row icon="heart-outline" label="Notes for mentors">
            {needs.length ? (
              <Chips items={needs} />
            ) : (
              <AppText variant="label">None shared</AppText>
            )}
          </Row>
          {slots.length ? (
            <Row icon="time-outline" label="Preferred time slots">
              {slots.map((l) => (
                <AppText key={l} variant="label" style={{ fontSize: 14 }}>
                  {l}
                </AppText>
              ))}
            </Row>
          ) : null}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  icon: {
    width: 36,
    height: 36,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  private: { gap: 4, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
});
