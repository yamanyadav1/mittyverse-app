/**
 * Class types offered at Mittyverse (programs, levels and add-ons from mittyverse.com).
 * A mentor picks one when posting a class, or types their own. Each has a photo and the
 * words that identify it, so a class's thumbnail follows its subject automatically.
 *
 * Order matters for matching: the first subject whose words appear wins, so specific
 * ones (competitions, drones) come before broad ones (robotics, electronics).
 * To add a subject: put a photo in assets/topics and add an entry here.
 */
export interface Subject {
  id: string;
  label: string;
  group: 'Programs' | 'Levels' | 'Add-ons' | 'Events';
  image: number;
  keywords: RegExp;
}

export const SUBJECTS: Subject[] = [
  // Add-ons
  {
    id: 'competitions',
    label: 'Competitions',
    group: 'Add-ons',
    image: require('../../../assets/topics/compitation.jpg'),
    keywords: /\b(competitions?|hackathons?|olympiads?|contests?|championships?)\b/,
  },
  {
    id: 'meetups',
    label: 'Meetups & Events',
    group: 'Add-ons',
    image: require('../../../assets/topics/events.jpg'),
    keywords: /\b(meetups?|events?|conferences?|tech talks?|expos?|exhibitions?|showcase)\b/,
  },
  {
    id: 'community',
    label: 'Community & Volunteering',
    group: 'Add-ons',
    image: require('../../../assets/topics/volunteering.jpg'),
    keywords: /\b(community|volunteer(ing)?|ngos?|outreach|social impact|underprivileged)\b/,
  },
  {
    id: 'branding',
    label: 'LinkedIn & Personal Branding',
    group: 'Add-ons',
    image: require('../../../assets/topics/personal.jpg'),
    keywords: /\b(linkedin|personal branding|branding|portfolio|resume|cv|github profile)\b/,
  },

  // Programs
  {
    id: 'drones',
    label: 'Drone Technology',
    group: 'Programs',
    image: require('../../../assets/topics/dron.jpg'),
    keywords:
      /\b(drones?|quadcopters?|uavs?|flight|flight controllers?|escs?|propellers?|codrone|ardupilot|swarms?|fly(ing)?|aerial)\b/,
  },
  {
    id: 'ar-vr',
    label: 'AR / VR',
    group: 'Programs',
    image: require('../../../assets/topics/steam-vr.jpg'),
    keywords:
      /\b(ar|vr|ar\/vr|xr|augmented reality|virtual reality|mixed reality|webxr|a-frame|three\.?js|metaverse|headsets?|spatial computing|immersive)\b/,
  },
  {
    id: 'gaming',
    label: 'Game Development',
    group: 'Programs',
    image: require('../../../assets/topics/game-devlopment1.jpg'),
    keywords:
      /\b(games?|gaming|game dev(elopment)?|godot|unity|unreal|game physics|simulations?)\b/,
  },
  {
    id: 'cad-3d',
    label: 'CAD & 3D Printing',
    group: 'Programs',
    image: require('../../../assets/topics/3d-printing.jpg'),
    keywords:
      /\b(3d|cad|tinkercad|fusion ?360|blender|stl|glb|slic(er|ing)|bambu|3d print(ing|er)?|printing|printers?|modell?ing|digital fabrication|product design)\b/,
  },
  {
    id: 'iot',
    label: 'IoT & Automation',
    group: 'Programs',
    image: require('../../../assets/topics/iot.jpg'),
    keywords:
      /\b(iot|internet of things|esp32|esp8266|nodemcu|arduino nano|mqtt|node-red|arduino cloud|blynk|home assistant|alexa|google home|matter|smart (home|devices?|ecosystems?)|home automation|automation|relays?|pir|dht ?(11|22)|wi-?fi|bluetooth|connected systems)\b/,
  },
  {
    id: 'cyber',
    label: 'Cybersecurity',
    group: 'Programs',
    image: require('../../../assets/topics/cyber-security.jpg'),
    keywords:
      /\b(cyber ?security|cyber|ethical hacking|hacking|pentest(ing)?|penetration testing|kali|linux|nmap|wireshark|metasploit|owasp|encryption|cryptography|authentication|forensics|osint|packet analysis|vulnerabilit(y|ies)|phishing)\b/,
  },
  {
    id: 'ai-ml',
    label: 'AI & Machine Learning',
    group: 'Programs',
    image: require('../../../assets/brand/ai-ml.jpg'),
    keywords:
      /\b(ai|a\.i\.|artificial intelligence|machine learning|ml|deep learning|neural( networks?)?|chatgpt|gpt|llms?|gen(erative)? ?ai|prompt(s|ing)?|langchain|llamaindex|rag|vector databases?|agentic|ai agents?|mcp|tool calling|stable diffusion|dall-?e|whisper|text-to-image|scikit(-learn)?|pandas|numpy|datasets?|classification|regression|nlp|computer vision|image recognition|chatbots?|teachable machine|models?|training data)\b/,
  },
  {
    id: 'web-app',
    label: 'Web & App Development',
    group: 'Programs',
    image: require('../../../assets/topics/web-app.jpg'),
    keywords:
      /\b(web|websites?|web dev(elopment)?|html|css|javascript|typescript|react|next\.?js|tailwind|app inventor|kodular|flutter|android studio|firebase|mobile apps?|app dev(elopment)?|apps?)\b/,
  },
  {
    id: 'coding',
    label: 'Coding',
    group: 'Programs',
    image: require('../../../assets/topics/coding.jpg'),
    keywords:
      /\b(python|coding|code|programming|scratch|java|c\+\+|vs ?code|jupyter|algorithms?|loops?|functions?|variables?|computational thinking)\b/,
  },
  {
    id: 'design-thinking',
    label: 'Design Thinking',
    group: 'Programs',
    image: require('../../../assets/topics/design-thinking.jpg'),
    keywords:
      /\b(design thinking|empathy|user research|personas?|journey map(ping)?|ideas?|ideation|brainstorm(ing)?|mind map(ping)?|scamper|prototyp(e|es|ing)|wireframes?|figma|mockups?|mvp|innovation|problem solving|entrepreneur(ship)?|startups?|pitch(ing)?|value proposition)\b/,
  },
  {
    id: 'robotics',
    label: 'Robotics',
    group: 'Programs',
    image: require('../../../assets/brand/robotics-pro.jpg'),
    keywords:
      /\b(robots?|robotics|ftc|lego|spike prime|micro:?bit|dobot|robotic arms?|pick-and-place|conveyors?|line follow(er|ers|ing)|maze( solvers?)?|obstacle|servos?|motors?|motor drivers?|rovers?|chassis|pid|animatronics|mechatronics|ros|raspberry pi|wheels?|bots?)\b/,
  },
  {
    id: 'electronics',
    label: 'Electronics & Arduino',
    group: 'Programs',
    image: require('../../../assets/topics/creator1.jpg'),
    keywords:
      /\b(arduino|electronics?|circuits?|sensors?|ultrasonic|hc-sr04|ir|leds?|breadboards?|solder(ing)?|resistors?|capacitors?|microcontrollers?|multimeter|batter(y|ies))\b/,
  },

  // Levels
  {
    id: 'explorer',
    label: 'Explorer Program',
    group: 'Levels',
    image: require('../../../assets/topics/explorer.jpg'),
    keywords: /\b(explorer|explorations?|steam basics|curiosity)\b/,
  },
  {
    id: 'creator',
    label: 'Creator Program',
    group: 'Levels',
    image: require('../../../assets/topics/creator1.jpg'),
    keywords: /\b(creator)\b/,
  },
  {
    id: 'innovator',
    label: 'Innovator Program',
    group: 'Levels',
    image: require('../../../assets/brand/innovator.jpg'),
    keywords: /\b(innovator)\b/,
  },

  // Events
  {
    id: 'workshop',
    label: 'Workshop',
    group: 'Events',
    image: require('../../../assets/topics/workshop.jpg'),
    keywords: /\b(workshops?)\b/,
  },
  {
    id: 'summer-camp',
    label: 'Summer Camp',
    group: 'Events',
    image: require('../../../assets/topics/workshop.jpg'),
    keywords: /\b(summer camp|camps?|bootcamp)\b/,
  },
  {
    id: 'demo',
    label: 'Free Demo Class',
    group: 'Events',
    image: require('../../../assets/topics/explorer.jpg'),
    keywords: /\b(demo|trial|orientation)\b/,
  },
];

export const SUBJECT_GROUPS = ['Programs', 'Levels', 'Add-ons', 'Events'] as const;

const byId = new Map(SUBJECTS.map((s) => [s.id, s]));

/** A catalogue subject by id (what the mentor picked), else null for a typed-in one. */
export const subjectById = (id?: string | null) => (id ? (byId.get(id) ?? null) : null);

/** The first subject whose words appear in the text. */
export function matchSubject(text?: string | null) {
  const t = (text ?? '').toLowerCase();
  if (!t.trim()) return null;
  return SUBJECTS.find((s) => s.keywords.test(t)) ?? null;
}

/** Display name for a lesson's subject: the catalogue label, or the mentor's own words. */
export const subjectLabel = (subject?: string | null) =>
  subjectById(subject)?.label ?? (subject?.trim() || null);

/** "Robotics · Explorer Program": every class type picked, or null when none. */
export const subjectsLabel = (subjects?: string[] | null) => {
  const labels = (subjects ?? []).map(subjectLabel).filter(Boolean);
  return labels.length ? labels.join(' · ') : null;
};

/** A lesson's class types, also for lessons saved by older app versions (one `subject`). */
export const lessonSubjects = (l: { subjects?: string[] | null; subject?: string | null }) =>
  l.subjects?.length ? l.subjects : l.subject ? [l.subject] : [];

/** The photo to use for several picked types: a program first, then any other picked type. */
export function pickedSubject(subjects: string[]) {
  const picked = subjects.map(subjectById).filter((s): s is Subject => !!s);
  return picked.find((s) => s.group === 'Programs') ?? picked[0] ?? null;
}
