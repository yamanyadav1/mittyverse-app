import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as SecureStore from 'expo-secure-store';
import { useCallback } from 'react';
import { Platform } from 'react-native';

import { useLessons } from '@/features/lessons/lessons.api';
import { useVideos } from '@/features/videos/videos.api';
import type { Lesson, Video } from '@/types/models';

const KEY = 'mittyverse.notificationsSeenAt';

async function readSeenAt() {
  const raw =
    Platform.OS === 'web'
      ? globalThis.localStorage?.getItem(KEY)
      : await SecureStore.getItemAsync(KEY);
  return raw ? Number(raw) : 0;
}

async function writeSeenAt(ms: number) {
  if (Platform.OS === 'web') globalThis.localStorage?.setItem(KEY, String(ms));
  else await SecureStore.setItemAsync(KEY, String(ms));
}

export type ActivityItem =
  | { kind: 'lesson'; id: string; at: number; lesson: Lesson }
  | { kind: 'video'; id: string; at: number; video: Video };

/** New sessions and videos from mentors, newest first. */
export function useActivity() {
  const lessons = useLessons();
  const videos = useVideos(20);
  const items: ActivityItem[] = [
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
  return { items, isPending: lessons.isPending || videos.isPending };
}

/** When the student last opened the notifications screen. */
export function useSeenAt() {
  return useQuery({ queryKey: ['notifications', 'seenAt'], queryFn: readSeenAt });
}

export function useMarkSeen() {
  const qc = useQueryClient();
  return useCallback(async () => {
    const now = Date.now();
    await writeSeenAt(now);
    qc.setQueryData(['notifications', 'seenAt'], now);
  }, [qc]);
}

/** Dot on the bell: something was posted after the last visit. */
export function useHasNewActivity() {
  const { items } = useActivity();
  const seenAt = useSeenAt();
  if (seenAt.data === undefined) return false;
  return items.some((i) => i.at > seenAt.data);
}
