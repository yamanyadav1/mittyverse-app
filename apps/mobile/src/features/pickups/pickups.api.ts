import { useQuery } from '@tanstack/react-query';

import { useAuthStore } from '@/features/auth';
import { api } from '@/services/api/client';

export interface Pass {
  id: string;
  code: string | null;
  delegated: boolean;
  guestPhoto: string | null;
  guestName: string | null;
  relationship: string | null;
  expiresAt: string;
  collectedAt: string | null;
}

export interface FamilyCard {
  child: { name: string; grade: string | null; batch: { name: string } | null };
  parent: { name: string; email: string };
  pickupChildPhoto: string | null;
  pickupParentPhoto: string | null;
  pass: Pass | null;
}
export type ParentCard = FamilyCard & { day: string; otherParent: boolean };
export type CheckedCard = FamilyCard & { pass: Pass };
export interface PickupNotice {
  id: string;
  child: string;
  batch: string | null;
  updatedAt: string;
  collectedAt: string | null;
  cancelledAt: string | null;
}

export function noticeTitle(item: PickupNotice) {
  const status = item.cancelledAt
    ? 'Pickup cancelled'
    : item.collectedAt
      ? 'Picked up'
      : 'Alternate pickup';
  return status + ' · ' + item.child + (item.batch ? ' · ' + item.batch : '');
}

export function usePickupNotices() {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['pickups', 'notices', user?.id],
    queryFn: () => api.get<PickupNotice[]>('/pickups/notices'),
    enabled: user?.role === 'ADMIN' || user?.role === 'MENTOR',
    staleTime: 5_000,
    refetchInterval: 30_000,
    retry: false,
  });
}

export function displayDay(day: string) {
  return new Date(day + 'T12:00:00Z').toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export const formatCode = (value: string) => value.slice(0, 4) + ' ' + value.slice(4);
