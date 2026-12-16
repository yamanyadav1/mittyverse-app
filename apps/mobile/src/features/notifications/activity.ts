import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as SecureStore from 'expo-secure-store';
import { useCallback } from 'react';
import { Platform } from 'react-native';

import { useAuthStore } from '@/features/auth';
import { useLessons } from '@/features/lessons/lessons.api';
import { usePickupNotices, type PickupNotice } from '@/features/pickups/pickups.api';
import { useVideos } from '@/features/videos/videos.api';
import type { Lesson, Video } from '@/types/models';

const KEY = 'mittyverse.notificationsSeenAt';

async function readSeenAt(key: string) {
  const raw =
    Platform.OS === 'web'
      ? globalThis.localStorage?.getItem(key)
      : await SecureStore.getItemAsync(key);
  return raw ? Number(raw) : 0;
}

async function writeSeenAt(key: string, ms: number) {
  if (Platform.OS === 'web') globalThis.localStorage?.setItem(key, String(ms));
  else await SecureStore.setItemAsync(key, String(ms));
}

export type ActivityItem =
  | { kind: 'pickup'; id: string; at: number; pickup: PickupNotice }
  | { kind: 'lesson'; id: string; at: number; lesson: Lesson }
  | { kind: 'video'; id: string; at: number; video: Video };

/** Staff pickup changes, sessions and videos, newest first. */
export function useActivity() {
  const lessons = useLessons();
  const videos = useVideos(20);
  const notices = usePickupNotices();
  const items: ActivityItem[] = [
    ...(notices.data ?? []).map((pickup) => ({
      kind: 'pickup' as const,
      id: 'p-' + pickup.id,
      at: Date.parse(pickup.updatedAt),
      pickup,
    })),
    ...(lessons.data ?? []).slice(0, 20).map((lesson) => ({
      kind: 'lesson' as const,
      id: `l-${lesson.id}`,
      at: new Date(lesson.createdAt).getTime(),
      lesson,
    })),
    ...(videos.data ?? []).map((video) => ({
      kind: 'video' as const,
      id: `v-${video.id}`,
      at: new Date(video.createdAt).getTime(),
      video,
    })),
  ].sort((a, b) => b.at - a.at);
  return {
    items,
    isPending: !items.length && (lessons.isPending || videos.isPending || notices.isLoading),
  };
}

/** When the student last opened the notifications screen. */
export function useSeenAt() {
  const key = useAuthStore((s) => KEY + '.' + s.user?.id);
  return useQuery({ queryKey: ['notifications', key], queryFn: () => readSeenAt(key) });
}

export function useMarkSeen() {
  const qc = useQueryClient();
  const key = useAuthStore((s) => KEY + '.' + s.user?.id);
  return useCallback(async () => {
    const now = Date.now();
    await writeSeenAt(key, now);
    qc.setQueryData(['notifications', key], now);
  }, [qc, key]);
}

/** Dot on the bell: something was posted after the last visit. */
export function useHasNewActivity() {
  const { items } = useActivity();
  const seenAt = useSeenAt();
  if (seenAt.data === undefined) return false;
  return items.some((i) => i.at > seenAt.data);
}
