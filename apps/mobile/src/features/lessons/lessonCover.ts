import { videoThumbnail } from '@/features/videos/videos.api';
import type { Lesson } from '@/types/models';

/**
 * Class photos from mittyverse.com, one per subject. A class gets the photo whose keywords
 * appear in its title, topics or summary, so new classes pick the right photo automatically.
 * Order matters: more specific subjects come first ("drone" before "robot").
 * To add a subject: put a photo in assets/topics and add a line here.
 */
const SUBJECTS: { image: number; keywords: RegExp }[] = [
  {
    image: require('../../../assets/topics/dron.jpg'),
    keywords: /\b(drones?|quadcopters?|uav|flight|propellers?|fly(ing)?)\b/,
  },
  {
    image: require('../../../assets/topics/3d-printing.jpg'),
    keywords: /\b(3d|tinkercad|fusion ?360|cad|printing|printer|slicer|modell?ing)\b/,
  },
  {
    image: require('../../../assets/topics/iot.jpg'),
    keywords:
      /\b(iot|internet of things|esp32|esp8266|nodemcu|wi-?fi|blynk|smart home|home automation|cloud|bluetooth)\b/,
  },
  {
    image: require('../../../assets/brand/ai-ml.jpg'),
    keywords:
      /\b(ai|a\.i\.|artificial intelligence|machine learning|ml|deep learning|neural|chatgpt|gen ?ai|computer vision|teachable machine|models?|training data)\b/,
  },
  {
    image: require('../../../assets/topics/coding.jpg'),
    keywords:
      /\b(python|coding|code|programming|scratch|javascript|java|c\+\+|html|css|web|apps?|algorithms?|game dev(elopment)?)\b/,
  },
  {
    image: require('../../../assets/topics/design-thinking.jpg'),
    keywords:
      /\b(design thinking|ideas?|ideation|innovation|brainstorm(ing)?|entrepreneur(ship)?|problem solving|startup|pitch)\b/,
  },
  {
    image: require('../../../assets/brand/robotics-pro.jpg'),
    keywords:
      /\b(robots?|robotics|line follow(er|ing)|servos?|motors?|rovers?|chassis|pid|obstacle|wheels?)\b/,
  },
  {
    image: require('../../../assets/topics/creator1.jpg'),
    keywords:
      /\b(arduino|electronics?|circuits?|sensors?|ultrasonic|hc-sr04|leds?|breadboard|soldering|resistors?|microcontrollers?)\b/,
  },
];

/** For classes on a subject not listed above: a varied maker photo, fixed per class. */
const GENERIC = [
  require('../../../assets/topics/explorer.jpg'),
  require('../../../assets/brand/innovator.jpg'),
  require('../../../assets/brand/robotics-pro.jpg'),
];

type CoverLesson = Pick<Lesson, 'id' | 'videos'> &
  Partial<Pick<Lesson, 'title' | 'topics' | 'summary'>>;

/** The subject photo for a class, or null when nothing in its text matches. */
export function subjectImage(lesson: CoverLesson) {
  // The title decides first, then the topics, then the summary.
  const texts = [lesson.title, (lesson.topics ?? []).join(' '), lesson.summary];
  for (const text of texts.map((t) => (t ?? '').toLowerCase())) {
    const hit = SUBJECTS.find((s) => s.keywords.test(text));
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
