import { lessonSubjects, matchSubject, subjectById } from '@/features/lessons/subjects';
import type { Lesson } from '@/types/models';

import { learningTopicById } from './topics';

/** Reuse the class catalogue's bundled photos, including offline. */
export function topicImage(id: string) {
  const subjectId =
    id === 'arduino' ? 'electronics' : id === 'ftc' || id === 'microbit' ? 'robotics' : id;
  return subjectById(subjectId)?.image;
}

type LessonTopics = Pick<Lesson, 'title' | 'topics' | 'subject' | 'subjects'>;

/** Selected subjects are authoritative; titles/topics also identify specific platforms. */
export function topicsForLesson(lesson: LessonTopics) {
  const ids = new Set<string>();
  const add = (id: string) => {
    if (learningTopicById(id)) ids.add(id);
  };
  const text = [lesson.title, ...lesson.topics, ...lessonSubjects(lesson)].join(' ').toLowerCase();
  if (/\barduino\b/.test(text)) add('arduino');
  if (/\b(ftc|first tech challenge)\b/.test(text)) add('ftc');
  if (/\bmicro:?bit\b/.test(text)) add('microbit');
  const selected = lessonSubjects(lesson);
  selected.forEach(add);
  // Infer older/custom class types from title and topic names, never from prose notes.
  if (!selected.some((id) => learningTopicById(id))) {
    [lesson.title, ...lesson.topics, ...selected].forEach((name) => {
      const subject = matchSubject(name);
      if (subject) add(subject.id);
    });
  }
  return [...ids].flatMap((id) => {
    const topic = learningTopicById(id);
    return topic ? [topic] : [];
  });
}
