import { env } from '../config/env.ts';

const prefix = `${env.PUBLIC_BASE_URL.replace(/\/$/, '')}/api/v1/media/`;
export const mediaUrl = (id: string) => prefix + id;
export function mediaId(value: string): string | undefined {
  if (!value.startsWith(prefix)) return;
  const id = value.slice(prefix.length).split('?')[0]!;
  return /^[a-f0-9]{24}$/.test(id) ? id : undefined;
}
