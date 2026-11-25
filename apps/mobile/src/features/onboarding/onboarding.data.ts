import type Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';

type Icon = ComponentProps<typeof Ionicons>['name'];

export const GRADES = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', 'College'];

export const INTERESTS: { label: string; icon: Icon }[] = [
  { label: 'Robotics', icon: 'hardware-chip-outline' },
  { label: 'Coding', icon: 'code-slash-outline' },
  { label: 'AI & ML', icon: 'sparkles-outline' },
  { label: 'Drones', icon: 'airplane-outline' },
  { label: '3D Printing', icon: 'cube-outline' },
  { label: 'Electronics & IoT', icon: 'flash-outline' },
  { label: 'AR / VR', icon: 'glasses-outline' },
  { label: 'Science', icon: 'flask-outline' },
  { label: 'Design & Art', icon: 'color-palette-outline' },
  { label: 'Game Making', icon: 'game-controller-outline' },
];

export const FORMATS = [
  {
    value: 'IN_PERSON',
    label: 'At the Makerspace',
    hint: 'Hands-on classes at the Mittyverse lab',
  },
  { value: 'ONLINE', label: 'Online live classes', hint: 'Join from home with a mentor' },
  { value: 'BOTH', label: 'Both', hint: 'Mix of lab and online sessions' },
] as const;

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

export const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'] as const;
export const DAY_LABEL: Record<(typeof DAYS)[number], string> = {
  MON: 'Monday',
  TUE: 'Tuesday',
  WED: 'Wednesday',
  THU: 'Thursday',
  FRI: 'Friday',
  SAT: 'Saturday',
  SUN: 'Sunday',
};
export const SLOTS = [
  { value: 'MORNING', label: 'Morning' },
  { value: 'AFTERNOON', label: 'Afternoon' },
  { value: 'EVENING', label: 'Evening' },
] as const;

export type Day = (typeof DAYS)[number];
export type Slot = (typeof SLOTS)[number]['value'];
export type Preset = 'ANYTIME' | 'WEEKDAYS' | 'WEEKENDS' | 'CUSTOM';

const all: Slot[] = ['MORNING', 'AFTERNOON', 'EVENING'];
export const PRESETS: {
  value: Preset;
  label: string;
  hint: string;
  icon: Icon;
  days: Partial<Record<Day, Slot[]>>;
}[] = [
  {
    value: 'ANYTIME',
    label: 'Anytime',
    hint: 'Any day',
    icon: 'partly-sunny-outline',
    days: Object.fromEntries(DAYS.map((d) => [d, all])),
  },
  {
    value: 'WEEKDAYS',
    label: 'After school',
    hint: 'Mon–Fri evenings',
    icon: 'school-outline',
    days: Object.fromEntries(DAYS.slice(0, 5).map((d) => [d, ['EVENING' as Slot]])),
  },
  {
    value: 'WEEKENDS',
    label: 'Weekends',
    hint: 'Sat & Sun',
    icon: 'calendar-outline',
    days: { SAT: all, SUN: all },
  },
];
