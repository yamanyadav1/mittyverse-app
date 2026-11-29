/**
 * Creates (or resets) the admin account. The login is never stored in the code:
 *
 *   ADMIN_EMAIL=... ADMIN_PASSWORD=... npx tsx prisma/create-admin.ts
 *
 * Admins log in from any tab of the app's login screen and get the admin dashboard.
 */
import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcryptjs';
import 'dotenv/config';

import { PrismaClient } from '../src/generated/prisma/client.ts';

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;
if (!email || !password || password.length < 8) {
  console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD (at least 8 characters).');
  process.exit(1);
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

const passwordHash = await bcrypt.hash(password, 12);
const admin = await prisma.user.upsert({
  where: { email_role: { email, role: 'ADMIN' } },
  create: { email, name: 'Mittyverse Admin', role: 'ADMIN', passwordHash },
  update: { role: 'ADMIN', passwordHash },
  select: { id: true, email: true, role: true },
});
console.log(`Admin ready: ${admin.email}`);
await prisma.$disconnect();
