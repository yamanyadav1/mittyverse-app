import type { Lesson } from '@/types/models';

export type ClassState =
  | { kind: 'live'; elapsedMin: number; remainingMin: number; progress: number }
  | { kind: 'upcoming'; startsInMin: number }
  | { kind: 'ended' }
  | { kind: 'unscheduled' };

/** Where a class is right now, based on its start/end time. */
export function classState(
  lesson: Pick<Lesson, 'startsAt' | 'endsAt'>,
  now = new Date(),
): ClassState {
  if (!lesson.startsAt || !lesson.endsAt) return { kind: 'unscheduled' };
  const start = new Date(lesson.startsAt).getTime();
  const end = new Date(lesson.endsAt).getTime();
  const t = now.getTime();
  if (t < start) return { kind: 'upcoming', startsInMin: Math.ceil((start - t) / 60000) };
  if (t >= end) return { kind: 'ended' };
  const elapsedMin = Math.floor((t - start) / 60000);
  const remainingMin = Math.ceil((end - t) / 60000);
  return { kind: 'live', elapsedMin, remainingMin, progress: (t - start) / (end - start) };
}

/** 130 -> "2h 10m", 45 -> "45m". */
export function formatDuration(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h}h ${m}m` : `${m}m`;
}

const clock = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });

/** "4:00 pm – 7:00 pm", or null when the class has no times. */
export function timeRange(lesson: Pick<Lesson, 'startsAt' | 'endsAt'>) {
  if (!lesson.startsAt || !lesson.endsAt) return null;
  return `${clock(lesson.startsAt)} – ${clock(lesson.endsAt)}`;
}

export const startClock = (lesson: Pick<Lesson, 'startsAt'>) =>
  lesson.startsAt ? clock(lesson.startsAt) : null;
