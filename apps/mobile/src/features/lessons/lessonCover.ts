import { videoThumbnail } from '@/features/videos/videos.api';
import type { Lesson } from '@/types/models';

/** Fallback class photos from mittyverse.com, picked by lesson id so a class keeps its photo. */
const FALLBACKS = [
  require('../../../assets/brand/robotics-pro.jpg'),
  require('../../../assets/brand/innovator.jpg'),
  require('../../../assets/brand/ai-ml.jpg'),
];

/** Image for a class card: its first video's thumbnail, else a brand photo. */
export function lessonCover(lesson: Pick<Lesson, 'id' | 'videos'>) {
  const first = lesson.videos?.[0];
  const thumb = first ? videoThumbnail(first) : null;
  if (thumb) return { uri: thumb };
  let hash = 0;
  for (const ch of lesson.id) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return FALLBACKS[hash % FALLBACKS.length];
}
