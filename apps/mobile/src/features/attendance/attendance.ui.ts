import type Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';

import type { ChipTone } from '@/components/ui';
import type { AttendanceStatus } from '@/types/models';

type Meta = { label: string; tone: ChipTone; icon: ComponentProps<typeof Ionicons>['name'] };

export const ATTENDANCE_META: Record<AttendanceStatus, Meta> = {
  PRESENT: { label: 'Present', tone: 'success', icon: 'checkmark-circle' },
  LATE: { label: 'Late', tone: 'warning', icon: 'time' },
  ABSENT: { label: 'Absent', tone: 'danger', icon: 'close-circle' },
  EXCUSED: { label: 'Excused', tone: 'info', icon: 'information-circle' },
};

/** Order used when a mentor taps a student row to cycle the status. */
export const STATUS_CYCLE: AttendanceStatus[] = ['PRESENT', 'ABSENT', 'LATE', 'EXCUSED'];

export function attendanceChip(status: AttendanceStatus | null) {
  return status ? ATTENDANCE_META[status] : null;
}
