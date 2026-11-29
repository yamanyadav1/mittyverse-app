/**
 * Demo data for showing the app: one batch, 2 mentors, 8 students, ~3 weeks of
 * sessions (topics, tasks, YouTube videos, class times), attendance, fees,
 * projects, gallery uploads and a full profile for the main demo student.
 *
 * Safe to re-run: it first removes everything it created before (all users with
 * an @mitty.in email and the demo batch), then recreates it with
 * dates relative to today, so "today's class" is always today.
 *
 * Run: DATABASE_URL=... npx tsx prisma/demo-data.ts
 * Logins (password Demo@1234): yaman@mitty.in (student), mentor@mitty.in (mentor),
 *                               parent@mitty.in (parent of Yaman and Ananya)
 */
import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcryptjs';
import 'dotenv/config';

import { PrismaClient } from '../src/generated/prisma/client.ts';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

const DOMAIN = '@mitty.in';
/** Older demo runs used this domain; still cleaned up. */
const OLD_DOMAIN = '@demo.mittyverse.com';
const PASSWORD = 'Demo@1234';
const BATCH = 'Innovators - Robotics B1';
const IMG = (name: string) => `https://www.mittyverse.com/images/program/${name}.jpg`;
const YT = (id: string) => `https://www.youtube.com/watch?v=${id}`;

// ---- Dates in India time -------------------------------------------------
const IST_MS = 5.5 * 60 * 60 * 1000;
const nowIst = new Date(Date.now() + IST_MS);
/** Calendar day `offset` days ago (IST), as a UTC-midnight Date for @db.Date. */
const day = (offset: number) =>
  new Date(Date.UTC(nowIst.getUTCFullYear(), nowIst.getUTCMonth(), nowIst.getUTCDate() - offset));
/** A clock time (IST) on that day, as a real instant. */
const at = (offset: number, hour: number, minute = 0) =>
  new Date(day(offset).getTime() + (hour * 60 + minute) * 60000 - IST_MS);
/** Deterministic pseudo-random 0..1 from a string, so re-runs look the same. */
const rand = (s: string) => {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return ((h >>> 0) % 1000) / 1000;
};

// ---- People ----------------------------------------------------------------
const MENTORS = [
  {
    key: 'mentor',
    name: 'Yaman Yadav',
    headline: 'Robotics & AI Mentor @ Mittyverse',
    bio: 'Engineer turned educator. I help young makers build robots, drones and smart devices from scratch, one sensor at a time.',
    skills: ['Robotics', 'Arduino', 'Embedded C', 'Drones', 'PCB Design'],
  },
  {
    key: 'priya',
    name: 'Priya Nair',
    headline: 'AI & Coding Mentor @ Mittyverse',
    bio: 'I teach Python, AI and IoT through projects students actually want to build: games, chatbots and smart gadgets.',
    skills: ['Python', 'Machine Learning', 'IoT', 'ESP32', 'Teaching'],
  },
];

const STUDENTS = [
  { key: 'yaman', name: 'Yaman Yadav', grade: 'Class 10' },
  { key: 'ananya', name: 'Ananya Yadav', grade: 'Class 8' },
  { key: 'kabir', name: 'Kabir Singh', grade: 'Class 11' },
  { key: 'ishita', name: 'Ishita Verma', grade: 'Class 8' },
  { key: 'rohan', name: 'Rohan Das', grade: 'Class 10' },
  { key: 'meera', name: 'Meera Iyer', grade: 'Class 9' },
  { key: 'vihaan', name: 'Vihaan Kapoor', grade: 'Class 12' },
  { key: 'saanvi', name: 'Saanvi Reddy', grade: 'Class 7' },
];

// ---- Sessions (newest first; `ago` = days before today) --------------------
type Session = {
  ago: number;
  mentor: 'mentor' | 'priya';
  title: string;
  summary: string;
  content: string;
  topics: string[];
  tasks: string[];
  videos: { title: string; id: string; topic: string }[];
};

const SESSIONS: Session[] = [
  {
    ago: 0,
    mentor: 'mentor',
    title: 'Robotics - Line Following Robot',
    summary: 'Assembled the chassis, wired IR sensors and tested the first line-following code.',
    content:
      'Today we built a line follower from scratch.\n\n1. Assembled the chassis with two geared motors and the L298N motor driver.\n2. Wired two IR sensors and calibrated them on black tape.\n3. Uploaded the first sketch and ran laps on the practice track.\n\nHomework: tune the speed so the robot does not overshoot sharp turns.',
    topics: ['Chassis & Motors', 'IR Sensors', 'PID Tuning'],
    tasks: [
      'Assembled robot chassis',
      'Connected IR sensors',
      'Uploaded & tested code',
      'Track test and tuning',
    ],
    videos: [
      {
        title: 'Build a Line Follower Robot Car with Arduino UNO',
        id: '88nKA6nWmqw',
        topic: 'Chassis & Motors',
      },
      { title: 'Super Fast Line Follower using PID', id: 'QoNkpnpvEqc', topic: 'PID Tuning' },
    ],
  },
  {
    ago: 1,
    mentor: 'mentor',
    title: 'Ultrasonic Sensors & Obstacle Detection',
    summary: 'Measured distance with the HC-SR04 and made an LED alarm for close objects.',
    content:
      'We learnt how ultrasonic sensors measure distance using sound echoes, wired the HC-SR04 to an Arduino and printed live distances on the Serial Monitor. Finally we added a buzzer that beeps when something comes closer than 10 cm.',
    topics: ['HC-SR04 Sensor', 'Distance Maths'],
    tasks: ['Wire the HC-SR04 sensor', 'Print distance on Serial Monitor', 'Add the buzzer alarm'],
    videos: [
      { title: 'Arduino with HC-SR04: Full Tutorial', id: 'SIc6zj06bhQ', topic: 'HC-SR04 Sensor' },
      { title: 'Using the HC-SR04 with Arduino', id: 'vTjJDeDJmsA', topic: 'Distance Maths' },
    ],
  },
  {
    ago: 2,
    mentor: 'mentor',
    title: 'Drones - Basics & Flight Control',
    summary: 'How drones create lift and use pitch, roll and yaw to move.',
    content:
      'We took apart a training quadcopter, looked at motors, ESCs and the flight controller, and practised hovering in the simulator before a short supervised flight in the net.',
    topics: ['Lift & Thrust', 'Pitch, Roll & Yaw'],
    tasks: ['Label the parts of a quadcopter', 'Hover for 30 seconds in the simulator'],
    videos: [
      { title: 'How Do Drones Really Fly?', id: 'fB5o6JaVlAk', topic: 'Lift & Thrust' },
      { title: 'How do Quadcopters Fly?', id: '6KC-a97joew', topic: 'Pitch, Roll & Yaw' },
    ],
  },
  {
    ago: 4,
    mentor: 'priya',
    title: '3D Printing - Design to Print',
    summary: 'Designed a name keychain in Tinkercad and sliced it for printing.',
    content:
      'Students designed a personalised keychain in Tinkercad, exported the STL, sliced it with the right supports and started the print queue on the makerspace printers.',
    topics: ['Tinkercad', 'Slicing & Printing'],
    tasks: ['Design your keychain', 'Export the STL file', 'Check the slicer preview'],
    videos: [{ title: 'Tinkercad Tutorial for Beginners', id: 'PQ9Kuk8bQus', topic: 'Tinkercad' }],
  },
  {
    ago: 6,
    mentor: 'priya',
    title: 'IoT with ESP32',
    summary: 'Controlled an LED over Wi-Fi from a phone using the ESP32.',
    content:
      'We set up the ESP32 in the Arduino IDE, connected it to Wi-Fi and built a tiny web page to switch an LED on and off from a phone. Bonus: the same project with the Blynk app.',
    topics: ['ESP32 Setup', 'Wi-Fi Control', 'Blynk App'],
    tasks: ['Flash your first ESP32 sketch', 'Control the LED from your phone'],
    videos: [
      {
        title: 'Build Your First IoT Project with ESP32',
        id: 'mHcbUg6r3Fs',
        topic: 'Wi-Fi Control',
      },
      { title: 'Control Anything with ESP32 & Blynk', id: 'rb3fULFFCLU', topic: 'Blynk App' },
    ],
  },
  {
    ago: 7,
    mentor: 'priya',
    title: 'AI Basics - How Machines Learn',
    summary: 'What machine learning is, with a hands-on image classifier.',
    content:
      'We discussed how computers learn from examples, then trained a simple rock-paper-scissors image classifier with our webcams and tested how more training data improves accuracy.',
    topics: ['Machine Learning', 'Training Data'],
    tasks: ['Train the image classifier', 'Write 3 ideas for an AI project'],
    videos: [
      { title: 'What Is Machine Learning?', id: 'R44aOvXeKaU', topic: 'Machine Learning' },
      { title: 'AI & Machine Learning for Kids', id: '_jY3RGb46yY', topic: 'Training Data' },
    ],
  },
  {
    ago: 9,
    mentor: 'mentor',
    title: 'Intro to Arduino',
    summary: 'Blinked our first LEDs and learnt how a breadboard works.',
    content:
      'First day with microcontrollers: installing the Arduino IDE, understanding pins, and building a traffic-light circuit with three LEDs on a breadboard.',
    topics: ['Arduino IDE', 'Breadboard', 'LEDs'],
    tasks: ['Install the Arduino IDE', 'Build the traffic-light circuit'],
    videos: [
      { title: 'You can learn Arduino in 15 minutes', id: 'nL34zDTPkcs', topic: 'Arduino IDE' },
    ],
  },
  {
    ago: 11,
    mentor: 'mentor',
    title: 'Electronics - Sensors & Circuits',
    summary: 'Voltage, current and resistance, measured with a multimeter.',
    content:
      'We built simple series and parallel circuits, measured voltage and current with a multimeter and read sensor values from a light-dependent resistor.',
    topics: ['Circuits', 'Multimeter'],
    tasks: ['Measure voltage across a resistor', 'Build the night-light circuit'],
    videos: [],
  },
  {
    ago: 13,
    mentor: 'priya',
    title: 'Python for Makers (Intro)',
    summary: 'Variables, loops and our first number-guessing game.',
    content:
      'An introduction to Python for makers: variables, conditions and loops, ending with a number-guessing game that each student customised.',
    topics: ['Variables', 'Loops'],
    tasks: ['Finish the number-guessing game'],
    videos: [],
  },
];

async function wipe() {
  const demo = { OR: [{ email: { endsWith: DOMAIN } }, { email: { endsWith: OLD_DOMAIN } }] };
  // Students first: their attendance rows reference demo mentors (markedBy).
  await prisma.user.deleteMany({ where: { ...demo, role: 'STUDENT' } });
  await prisma.user.deleteMany({ where: demo });
  await prisma.batch.deleteMany({ where: { name: BATCH } });
}

async function main() {
  await wipe();
  const passwordHash = await bcrypt.hash(PASSWORD, 12);
  const batch = await prisma.batch.create({
    data: { name: BATCH, startDate: day(60) },
  });

  const mentors: Record<string, string> = {};
  for (const m of MENTORS) {
    const user = await prisma.user.create({
      data: {
        name: m.name,
        email: `${m.key}${DOMAIN}`,
        passwordHash,
        role: 'MENTOR',
        headline: m.headline,
        bio: m.bio,
        skills: m.skills,
        location: 'Gurugram, Haryana, India',
        experiences: {
          create: {
            title: m.key === 'mentor' ? 'Robotics Mentor' : 'AI & Coding Mentor',
            company: 'Mittyverse',
            employmentType: 'Full-time',
            location: 'Gurugram, Haryana, India',
            workMode: 'On-site',
            startDate: day(400),
            description: 'Leads weekly makerspace sessions and mentors student projects.',
          },
        },
      },
    });
    mentors[m.key] = user.id;
  }

  const students: Record<string, string> = {};
  for (const s of STUDENTS) {
    const user = await prisma.user.create({
      data: {
        name: s.name,
        email: `${s.key}${DOMAIN}`,
        passwordHash,
        role: 'STUDENT',
        batchId: batch.id,
        grade: s.grade,
        headline: 'Young Maker @ Mittyverse Makerspace',
        bio: 'I love building things that move, light up and think.',
        skills: ['Arduino', 'Robotics', 'Python'],
        interests: ['Robotics', 'AI / ML', 'IoT'],
        learningFormat: 'IN_PERSON',
        location: 'Gurugram, Haryana, India',
        createdAt: day(60),
      },
    });
    students[s.key] = user.id;
  }

  // Main demo student: a full, polished profile.
  await prisma.user.update({
    where: { id: students.yaman },
    data: {
      headline: 'Young Maker | Robotics & AI Enthusiast @ Mittyverse',
      bio: 'Class 10 student who loves turning ideas into working robots. At Mittyverse I build line followers, drones and IoT gadgets, and I am learning how AI can make them smarter. Currently working on a self-balancing robot and a smart plant-watering system.',
      skills: [
        'Arduino',
        'Robotics',
        'Internet of Things (IoT)',
        'Python',
        'Artificial Intelligence',
        '3D Modeling',
        'Electronics',
        'Tinkercad',
      ],
      experiences: {
        create: [
          {
            title: 'Robotics Team Member',
            company: 'Mittyverse Makerspace',
            employmentType: 'Volunteer',
            location: 'Gurugram, Haryana, India',
            workMode: 'On-site',
            startDate: day(220),
            description:
              'Builds and tests competition robots with the makerspace team and helps juniors with wiring and code.',
          },
          {
            title: 'Summer Intern - STEAM Lab',
            company: 'Mittyverse',
            employmentType: 'Internship',
            location: 'Gurugram, Haryana, India',
            workMode: 'Hybrid',
            startDate: day(170),
            endDate: day(115),
            description:
              'Assisted mentors in summer camp sessions on drones and 3D printing, and documented student projects.',
          },
        ],
      },
      educations: {
        create: {
          school: 'Delhi Public School, Gurugram',
          degree: 'Secondary School',
          field: 'Science & Computer Applications',
          startYear: 2016,
          endYear: 2027,
          activities: 'Robotics Club, Science Olympiad, Coding Club',
        },
      },
      achievements: {
        create: [
          {
            title: 'Robotics Challenge - 2nd Place',
            issuer: 'Mittyverse Makerspace',
            date: day(40),
          },
          { title: 'FTC Decode - Volunteer Coordinator', issuer: 'Mittyverse', date: day(300) },
          {
            title: 'Arduino Fundamentals Certificate',
            issuer: 'Arduino Education',
            date: day(110),
          },
        ],
      },
      projects: {
        create: [
          {
            title: 'Line Following Robot',
            createdAt: at(30, 19),
            description:
              'An autonomous robot that follows a black line using IR sensors, an Arduino Uno and an L298N motor driver, tuned with PID.',
            techStack: ['Robotics', 'Arduino', 'IoT'],
            coverUrl: IMG('robotics-pro'),
            visibility: 'PUBLIC',
          },
          {
            title: 'Smart Plant Watering',
            createdAt: at(21, 19),
            description:
              'Soil-moisture sensor + ESP32 that waters plants automatically and sends updates to my phone.',
            techStack: ['ESP32', 'Sensors', 'IoT'],
            coverUrl: IMG('iot'),
            visibility: 'PUBLIC',
          },
          {
            title: 'Mini Quadcopter',
            createdAt: at(12, 19),
            description: 'A small drone built from a kit, with tuned PID and a 3D-printed frame.',
            techStack: ['Drones', '3D Printing'],
            coverUrl: IMG('dron'),
            visibility: 'MENTORS',
          },
          {
            title: 'AI Rock-Paper-Scissors',
            createdAt: at(4, 19),
            description:
              'A webcam game where a trained model recognises my hand gesture in real time.',
            techStack: ['Python', 'Machine Learning'],
            coverUrl: IMG('ai-ml'),
            visibility: 'PUBLIC',
          },
        ],
      },
    },
  });

  // A project each for the other students.
  const otherProjects = [
    [
      'ananya',
      'Smart Night Lamp',
      'A lamp that turns on in the dark using an LDR sensor.',
      'explorer',
    ],
    [
      'kabir',
      'Obstacle Avoiding Car',
      'Ultrasonic-sensor car that steers around obstacles.',
      'innovator',
    ],
    [
      'ishita',
      '3D Printed Desk Organiser',
      'Designed in Tinkercad and printed in PLA.',
      '3d-printing',
    ],
    ['rohan', 'Weather Station', 'ESP32 station that logs temperature and humidity online.', 'iot'],
    ['meera', 'Quiz Game in Python', 'A science quiz with scores and a timer.', 'coding'],
    [
      'vihaan',
      'Gesture Controlled Car',
      'Car driven by tilting a phone over Bluetooth.',
      'creator1',
    ],
    ['saanvi', 'Pixel Art Game', 'A tiny platformer made with Python.', 'game-devlopment1'],
  ] as const;
  for (const [i, [key, title, description, img]] of otherProjects.entries()) {
    await prisma.project.create({
      data: {
        createdAt: at(5 + i * 3, 19),
        userId: students[key]!,
        title,
        description,
        techStack: ['Arduino', 'Maker'],
        coverUrl: IMG(img),
        visibility: 'PUBLIC',
      },
    });
  }

  // Sessions with tasks, videos and class times (4:00-7:00 PM IST).
  const lessonIds: { id: string; ago: number; tasks: string[] }[] = [];
  for (const s of SESSIONS) {
    const mentorId = mentors[s.mentor]!;
    const lesson = await prisma.lesson.create({
      data: {
        date: day(s.ago),
        title: s.title,
        summary: s.summary,
        content: s.content,
        topics: s.topics,
        mentorId,
        batchId: batch.id,
        startsAt: at(s.ago, 16),
        endsAt: at(s.ago, 19),
        createdAt: at(s.ago, 19, 15),
        tasks: { create: s.tasks.map((title, position) => ({ title, position })) },
        videos: {
          create: s.videos.map((v) => ({
            title: v.title,
            url: YT(v.id),
            topic: v.topic,
            mentorId,
            batchId: batch.id,
            createdAt: at(s.ago, 19, 30),
          })),
        },
      },
      include: { tasks: true },
    });
    lessonIds.push({ id: lesson.id, ago: s.ago, tasks: lesson.tasks.map((t) => t.id) });
  }

  // Attendance for past classes (today is left for the mentor to mark).
  for (const l of lessonIds.filter((x) => x.ago > 0)) {
    const s = SESSIONS.find((x) => x.ago === l.ago)!;
    for (const st of STUDENTS) {
      const r = rand(`${st.key}-${l.ago}`);
      const status =
        st.key === 'yaman'
          ? l.ago === 11
            ? 'LATE'
            : 'PRESENT'
          : r < 0.1
            ? 'ABSENT'
            : r < 0.18
              ? 'LATE'
              : 'PRESENT';
      await prisma.attendance.create({
        data: {
          studentId: students[st.key]!,
          date: day(l.ago),
          status,
          markedById: mentors[s.mentor]!,
        },
      });
    }
  }

  // Task ticks: everyone finished older tasks; Yaman has 3/4 done today.
  for (const l of lessonIds) {
    for (const st of STUDENTS) {
      const taskIds =
        l.ago === 0
          ? st.key === 'yaman'
            ? l.tasks.slice(0, 3)
            : l.tasks.slice(0, Math.floor(rand(`${st.key}-today`) * 3))
          : l.tasks.filter((_, i) => rand(`${st.key}-${l.ago}-${i}`) < 0.85 || st.key === 'yaman');
      if (taskIds.length)
        await prisma.taskCompletion.createMany({
          data: taskIds.map((taskId) => ({ taskId, studentId: students[st.key]! })),
        });
    }
  }

  // Fees: Term 1 paid, Term 2 due in two weeks.
  for (const st of STUDENTS) {
    await prisma.fee.createMany({
      data: [
        {
          studentId: students[st.key]!,
          title: 'Term 1 Fee',
          amount: 1500000,
          periodStart: day(120),
          periodEnd: day(31),
          dueDate: day(80),
          status: 'PAID',
          paidAt: day(82),
          reference: `MV-${st.key.toUpperCase()}-T1`,
        },
        {
          studentId: students[st.key]!,
          title: 'Term 2 Fee',
          amount: 1500000,
          periodStart: day(30),
          periodEnd: day(-60),
          dueDate: day(-14),
          status: 'PENDING',
        },
      ],
    });
  }

  // Gallery: Yaman's work, plus a few uploads today for the mentor dashboard.
  const gallery = [
    ['yaman', 'robotics-pro', 'My line follower on the practice track', 0],
    ['yaman', 'dron', 'First hover of the mini quadcopter', 2],
    ['yaman', '3d-printing', 'Keychain fresh off the printer', 4],
    ['yaman', 'iot', 'Plant watering prototype', 6],
    ['yaman', 'ai-ml', 'Training my rock-paper-scissors model', 7],
    ['yaman', 'explorer', 'Traffic-light circuit', 9],
    ['kabir', 'innovator', 'Chassis assembled!', 0],
    ['ananya', 'design-thinking', 'IR sensors calibrated', 0],
    ['vihaan', 'creator1', 'Final build of the line follower', 0],
    ['meera', 'coding', 'Quiz game finished', 13],
    ['rohan', 'events', 'Weather station on the roof', 6],
  ] as const;
  for (const [key, img, caption, ago] of gallery) {
    await prisma.galleryItem.create({
      data: {
        userId: students[key]!,
        url: IMG(img),
        caption,
        mediaType: 'IMAGE',
        // Today's uploads land a little before now, never in the future (new uploads go on top).
        createdAt:
          ago === 0
            ? new Date(Date.now() - (30 + Math.floor(rand(caption) * 90)) * 60000)
            : at(ago, 19, 40),
      },
    });
  }

  // Parent: follows Yaman and Ananya. Yaman's code is fixed so it is easy to demo linking.
  await prisma.user.update({ where: { id: students.yaman }, data: { parentCode: 'MV7K2P' } });
  await prisma.user.create({
    data: {
      name: 'Rakesh Yadav',
      email: `parent${DOMAIN}`,
      passwordHash,
      role: 'PARENT',
      location: 'Gurugram, Haryana, India',
      children: { create: [{ childId: students.yaman! }, { childId: students.ananya! }] },
    },
  });
  // Ananya has cleared Term 2 already, so the two children look different.
  await prisma.fee.updateMany({
    where: { studentId: students.ananya!, title: 'Term 2 Fee' },
    data: { status: 'PAID', paidAt: day(3), reference: 'MV-ANANYA-T2' },
  });

  console.log(
    `Demo data ready: ${STUDENTS.length} students, ${MENTORS.length} mentors, ${SESSIONS.length} sessions in "${BATCH}".`,
  );
  console.log(
    `Logins: yaman${DOMAIN} (student) · mentor${DOMAIN} (mentor) · parent${DOMAIN} (parent) · Password: ${PASSWORD}`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => void prisma.$disconnect());
