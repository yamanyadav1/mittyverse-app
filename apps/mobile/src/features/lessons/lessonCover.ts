import { videoThumbnail } from '@/features/videos/videos.api';
import type { Lesson } from '@/types/models';

import { lessonSubjects, matchSubject, pickedSubject } from './subjects';

/** For classes on a subject we have no photo for: a varied maker photo, fixed per class. */
const GENERIC = [
  require('../../../assets/topics/explorer.jpg'),
  require('../../../assets/brand/innovator.jpg'),
  require('../../../assets/brand/robotics-pro.jpg'),
];

type CoverLesson = Pick<Lesson, 'id' | 'videos'> &
  Partial<Pick<Lesson, 'title' | 'topics' | 'summary' | 'subject' | 'subjects'>>;

/**
 * The subject photo for a class: the class type the mentor picked, else the first subject
 * found in their typed class type, title, topics, then summary. Null when nothing matches.
 */
export function subjectImage(lesson: CoverLesson) {
  const subjects = lessonSubjects(lesson);
  const picked = pickedSubject(subjects);
  if (picked) return picked.image;
  // Typed-in class types first, then the title, topics and summary.
  const texts = [...subjects, lesson.title, (lesson.topics ?? []).join(' '), lesson.summary];
  for (const text of texts) {
    const hit = matchSubject(text);
    if (hit) return hit.image;
  }
  return null;
}

/** Image for a class card: its subject photo, else its first video's thumbnail, else a maker photo. */
export function lessonCover(lesson: CoverLesson) {
  const subject = subjectImage(lesson);
  if (subject) return subject;
  const first = lesson.videos?.[0];
  const thumb = first ? videoThumbnail(first) : null;
  if (thumb) return { uri: thumb };
  let hash = 0;
  for (const ch of lesson.id) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return GENERIC[hash % GENERIC.length];
}
