import type Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';

type Icon = ComponentProps<typeof Ionicons>['name'];

export const GRADES = [
  'Class 1',
  'Class 2',
  'Class 3',
  'Class 4',
  'Class 5',
  'Class 6',
  'Class 7',
  'Class 8',
  'Class 9',
  'Class 10',
  'Class 11',
  'Class 12',
  'College – 1st year',
  'College – 2nd year',
  'College – 3rd year',
  'College – 4th year',
  'Working professional',
];

export const INTERESTS = [
  'AI / ML',
  'Robotics',
  'IoT',
  'Web Dev',
  'App Dev',
  'Design',
  '3D Printing',
  'Electronics',
  'AR / VR',
  'Gaming',
  'Entrepreneurship',
];

export type LearningFormat = 'IN_PERSON' | 'ONLINE' | 'SELF_PACED';

export const FORMATS: { value: LearningFormat; label: string; hint: string; icon: Icon }[] = [
  { value: 'IN_PERSON', label: 'Hands-on', hint: 'Build & Do', icon: 'construct-outline' },
  { value: 'ONLINE', label: 'Live Online', hint: 'Classroom', icon: 'desktop-outline' },
  { value: 'SELF_PACED', label: 'Self-paced', hint: 'Flexible', icon: 'play-circle-outline' },
];

export const NEEDS = [
  'None',
  'ADHD',
  'Autism',
  'Dyslexia',
  'Speech or hearing',
  'Gifted & talented',
  'Anxiety',
  'Prefer not to say',
];

export const WEEKDAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI'] as const;
export const WEEKEND = ['SAT', 'SUN'] as const;
export type Day = (typeof WEEKDAYS)[number] | (typeof WEEKEND)[number];
export type Slot = 'MORNING' | 'AFTERNOON' | 'EVENING' | 'NIGHT';
export interface TimeRange {
  startTime: string;
  endTime: string;
}
export type SignupTimeSlots = Record<Slot, TimeRange>;

/** Rows on the "Preferred Time Slots" step. WEEKEND is a day choice, not a time. */
export const TIME_SLOTS: { value: Slot | 'WEEKEND'; label: string; hint: string }[] = [
  { value: 'MORNING', label: 'Morning', hint: '8:00 – 11:00 AM' },
  { value: 'AFTERNOON', label: 'Afternoon', hint: '12:00 – 3:00 PM' },
  { value: 'EVENING', label: 'Evening', hint: '3:00 – 6:00 PM' },
  { value: 'NIGHT', label: 'Night', hint: '6:00 – 9:00 PM' },
  { value: 'WEEKEND', label: 'Weekend', hint: 'Sat – Sun' },
];

function formatClock(time: string) {
  const hour = Number(time.slice(0, 2));
  return `${hour % 12 || 12}:${time.slice(3)} ${hour < 12 ? 'AM' : 'PM'}`;
}

export function signupTimeSlotOptions(timings?: Partial<SignupTimeSlots>) {
  return TIME_SLOTS.map((slot) => {
    const range = slot.value === 'WEEKEND' ? undefined : timings?.[slot.value];
    return range
      ? { ...slot, hint: `${formatClock(range.startTime)} – ${formatClock(range.endTime)}` }
      : slot;
  });
}

/**
 * Turns the ticked rows into the API's availability shape: the chosen times on
 * weekdays, plus Saturday and Sunday when "Weekend" is ticked.
 */
export function toAvailability(picked: (Slot | 'WEEKEND')[]) {
  const slots = picked.filter((p): p is Slot => p !== 'WEEKEND');
  const weekend = picked.includes('WEEKEND');
  const all: Slot[] = ['MORNING', 'AFTERNOON', 'EVENING', 'NIGHT'];
  const days: Partial<Record<Day, Slot[]>> = {};
  if (slots.length) WEEKDAYS.forEach((d) => (days[d] = slots));
  if (weekend) WEEKEND.forEach((d) => (days[d] = slots.length ? slots : all));
  const preset = weekend && !slots.length ? 'WEEKENDS' : 'CUSTOM';
  return { preset, days } as const;
}

/** Use the makerspace's calendar for age eligibility, even on phones set to another zone. */
export function indiaToday() {
  return new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10);
}

/** Age in whole years from a valid ISO date (YYYY-MM-DD). */
export function ageFrom(iso?: string | null, today = indiaToday()) {
  if (!iso) return undefined;
  const age =
    Number(today.slice(0, 4)) - Number(iso.slice(0, 4)) - Number(today.slice(5) < iso.slice(5));
  return age >= 0 && age < 120 ? age : undefined;
}
