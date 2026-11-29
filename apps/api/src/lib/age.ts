/** Age that students sign up on their own; younger ones join through a parent. */
export const ADULT_AGE = 18;

/** Full years since a YYYY-MM-DD birthday (today in UTC). */
export function ageOn(dateOfBirth: string, today = new Date()) {
  const [y, m, d] = dateOfBirth.split('-').map(Number) as [number, number, number];
  let age = today.getUTCFullYear() - y;
  const beforeBirthday =
    today.getUTCMonth() + 1 < m || (today.getUTCMonth() + 1 === m && today.getUTCDate() < d);
  if (beforeBirthday) age -= 1;
  return age;
}
