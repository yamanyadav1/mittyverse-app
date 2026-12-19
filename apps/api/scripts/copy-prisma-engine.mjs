import fs from 'node:fs';
import { URL } from 'node:url';
const source = new URL('../src/generated/prisma/', import.meta.url);
const target = new URL('../dist/generated/prisma/', import.meta.url);
fs.mkdirSync(target, { recursive: true });
for (const name of fs.readdirSync(source)) {
  if (name.endsWith('.node')) fs.copyFileSync(new URL(name, source), new URL(name, target));
}
