/**
 * Creates (or resets) the admin account. The login is never stored in the code:
 *
 *   ADMIN_EMAIL=... ADMIN_PASSWORD=... npx tsx prisma/create-admin.ts
 *
 * Admins log in from any tab of the app's login screen and get the admin dashboard.
 */
import bcrypt from 'bcryptjs';
import 'dotenv/config';

import { prisma } from '../src/lib/prisma.ts';
import { strongPassword } from '../src/lib/password-policy.ts';

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;
if (!email || !password || !strongPassword.safeParse(password).success) {
  console.error(
    'Set ADMIN_EMAIL and a strong ADMIN_PASSWORD: 12+ characters, uppercase, lowercase, number and symbol.',
  );
  process.exit(1);
}

const passwordHash = await bcrypt.hash(password, 12);
const admin = await prisma.user.upsert({
  where: { email_role: { email, role: 'ADMIN' } },
  create: { email, name: 'Mittyverse Admin', role: 'ADMIN', passwordHash },
  update: { role: 'ADMIN', passwordHash, sessionVersion: { increment: 1 } },
  select: { id: true, email: true, role: true },
});
console.log(`Admin ready: ${admin.email}`);
await prisma.$disconnect();
