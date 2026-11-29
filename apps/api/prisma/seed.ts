/* Demo data so the app has something to show right after setup. Run: npm run db:seed */
import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcryptjs';
import 'dotenv/config';

import { PrismaClient } from '../src/generated/prisma/client.ts';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

async function main() {
  const passwordHash = await bcrypt.hash('password123', 12);
  const batch = await prisma.batch.upsert({
    where: { name: 'Innovators 2026' },
    update: {},
    create: { name: 'Innovators 2026', startDate: new Date('2026-04-01') },
  });

  const mentor = await prisma.user.upsert({
    where: { email_role: { email: 'mentor@mittyverse.com', role: 'MENTOR' } },
    update: {},
    create: {
      name: 'Riya Mentor',
      email: 'mentor@mittyverse.com',
      passwordHash,
      role: 'MENTOR',
      headline: 'Robotics & AI Mentor',
    },
  });

  const names = ['Aarav Sharma', 'Ananya Gupta', 'Kabir Singh', 'Ishita Verma'];
  for (const [i, name] of names.entries()) {
    const email = `student${i + 1}@mittyverse.com`;
    const student = await prisma.user.upsert({
      where: { email_role: { email, role: 'STUDENT' } },
      update: {},
      create: {
        name,
        email,
        passwordHash,
        role: 'STUDENT',
        batchId: batch.id,
        headline: 'Young Maker @ Mittyverse Makerspace',
        bio: 'I love building robots and learning AI.',
        skills: ['Arduino', 'Python', '3D Printing'],
      },
    });

    // Last 10 days of attendance
    for (let d = 1; d <= 10; d++) {
      const date = new Date(Date.UTC(2026, 10, 25 - d));
      const status = (d + i) % 5 === 0 ? 'ABSENT' : (d + i) % 7 === 0 ? 'LATE' : 'PRESENT';
      await prisma.attendance.upsert({
        where: { studentId_date: { studentId: student.id, date } },
        update: {},
        create: { studentId: student.id, date, status, markedById: mentor.id },
      });
    }

    if ((await prisma.fee.count({ where: { studentId: student.id } })) === 0) {
      await prisma.fee.createMany({
        data: [
          {
            studentId: student.id,
            title: 'Term 1 Fee',
            amount: 1500000,
            dueDate: new Date('2026-07-10'),
            status: 'PAID',
            paidAt: new Date('2026-07-05'),
          },
          {
            studentId: student.id,
            title: 'Term 2 Fee',
            amount: 1500000,
            dueDate: new Date('2026-12-10'),
          },
        ],
      });
    }

    if ((await prisma.project.count({ where: { userId: student.id } })) === 0) {
      await prisma.project.create({
        data: {
          userId: student.id,
          title: 'Line Following Robot',
          description: 'An Arduino based robot that follows a black line using IR sensors.',
          techStack: ['Arduino', 'C++', 'IR Sensors'],
        },
      });
      await prisma.project.create({
        data: {
          userId: student.id,
          title: 'Smart Plant Watering (in progress)',
          description:
            'Soil moisture sensor that waters plants automatically. Sharing only with mentors for feedback.',
          techStack: ['ESP32', 'Sensors'],
          visibility: 'MENTORS',
        },
      });
    }
  }

  if ((await prisma.lesson.count()) === 0) {
    const today = new Date();
    const day = (offset: number) =>
      new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate() - offset));
    const lessons = [
      {
        title: 'Building a Line Following Robot',
        summary: 'Wired IR sensors to the Arduino and tuned motor speeds.',
        topics: ['Arduino', 'IR Sensors', 'Motors'],
        tasks: [
          'Watch: Line Following Robot (class recording)',
          'Calibrate both IR sensors',
          'Upload a photo of your robot to the Gallery',
          'Update your project progress',
        ],
      },
      {
        title: 'Intro to Arduino',
        summary: 'Blinked our first LED and learnt about breadboards.',
        topics: ['Arduino', 'Breadboard', 'LEDs'],
        tasks: ['Watch: Intro to Arduino', 'Blink two LEDs in turn'],
      },
      {
        title: '3D Printing Basics',
        summary: 'Designed a keychain in Tinkercad and sliced it for printing.',
        topics: ['Tinkercad', '3D Printing'],
        tasks: ['Finish your keychain design', 'Export the STL file'],
      },
    ];
    for (const [i, { tasks, ...l }] of lessons.entries()) {
      await prisma.lesson.create({
        data: {
          ...l,
          tasks: { create: tasks.map((title, position) => ({ title, position })) },
          date: day(i * 2),
          content: `${l.summary}\n\nSteps we followed in class, notes and homework go here.`,
          mentorId: mentor.id,
          batchId: batch.id,
          videos: {
            create: {
              mentorId: mentor.id,
              batchId: batch.id,
              title: `${l.title} - class recording`,
              url: 'https://www.youtube.com/watch?v=nL34zDTPkcs',
            },
          },
        },
      });
    }
  }
  console.log(
    '✅ Seed complete. Login: student1@mittyverse.com / mentor@mittyverse.com, password: password123',
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
