import { subjectById } from '@/features/lessons/subjects';

/** Reuse the class catalogue's bundled photos, including offline. */
export function topicImage(id: string) {
  const subjectId =
    id === 'arduino' ? 'electronics' : id === 'ftc' || id === 'microbit' ? 'robotics' : id;
  return subjectById(subjectId)?.image;
}
