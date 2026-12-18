import { useQuery } from '@tanstack/react-query';

import { useAuthStore } from '@/features/auth';
import { api } from '@/services/api/client';

export interface Pass {
  createdAt: string;
  cancelledAt: string | null;
  requestedById: string | null;
  approvedAt: string | null;
  id: string;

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
export interface Person {
  name: string;
  relationship: string;
  photo: string;
}
export type Member = Person & { number: string; childPhoto?: string | null };
export type ParentCard = FamilyCard & {
  pickupName?: string | null;
  pickupRelationship?: string | null;
  day: string;
  otherParent: boolean;
  parentNumber: string;
  familyCards: Member[];
  history: Pass[];
};
export interface Desk {
  history: Pass[];
  day: string;
  parents: { id: string; name: string }[];
  active: {
    id: string;
    collectedAt: string | null;
    visitor:
      (Person & { parent: string; childPhoto: string | null; approvedAt: string | null }) | null;
  } | null;
}
export interface VerifiedID {
  number: string;
  revision: string;
  child: FamilyCard['child'];
  childPhoto: string;
  parentName: string;
  member: Person;
}
export interface PickupNotice {
  childId: string;
  visitor: boolean;
  approvedAt: string | null;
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
      : item.approvedAt
        ? 'Pickup approved'
        : item.visitor
          ? 'Pickup approval requested'
          : 'Alternate pickup';
  return status + ' · ' + item.child + (item.batch ? ' · ' + item.batch : '');
}

export function usePickupNotices() {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['pickups', 'notices', user?.id],
    queryFn: () =>
      api.get<PickupNotice[]>(user?.role === 'PARENT' ? '/pickups/requests' : '/pickups/notices'),
    enabled: user?.role === 'ADMIN' || user?.role === 'MENTOR' || user?.role === 'PARENT',
    staleTime: 5_000,
    refetchInterval: 15_000,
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
