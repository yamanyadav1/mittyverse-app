import { z } from 'zod';

/** User-supplied links must not launch device/file/script protocols or embed credentials. */
export const webUrl = z.url().refine((value) => {
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password;
  } catch {
    return false;
  }
}, 'Use an HTTP or HTTPS web link without embedded credentials');
