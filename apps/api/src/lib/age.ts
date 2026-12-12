/** Minimum age for student self-signup. Younger students join through a parent. */
export const ADULT_AGE = 18;
export const MAX_STUDENT_AGE = 119;

/** India calendar date as YYYY-MM-DD, independent of the server time zone. */
export function indiaCalendarDate(date: Date) {
  return new Date(date.getTime() + 330 * 60_000).toISOString().slice(0, 10);
}

/** Full years since a validated YYYY-MM-DD birthday. */
export function ageOn(dateOfBirth: string, today = new Date()) {
  const currentDate = indiaCalendarDate(today);
  return (
    Number(currentDate.slice(0, 4)) -
    Number(dateOfBirth.slice(0, 4)) -
    Number(currentDate.slice(5) < dateOfBirth.slice(5))
  );
}
