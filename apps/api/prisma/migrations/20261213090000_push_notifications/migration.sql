CREATE TYPE "PushKind" AS ENUM ('CLASS_POSTED', 'VIDEO_POSTED', 'SESSION_ENDING', 'SESSION_ENDED');

CREATE TABLE "PushDevice" (
    "token" TEXT PRIMARY KEY,
    "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE INDEX "PushDevice_userId_idx" ON "PushDevice"("userId");

CREATE TABLE "PushJob" (
    "id" TEXT PRIMARY KEY,
    "kind" "PushKind" NOT NULL,
    "lessonId" TEXT REFERENCES "Lesson"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "videoId" TEXT REFERENCES "Video"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "dueAt" TIMESTAMP(3) NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "retryAt" TIMESTAMP(3) NOT NULL,
    "claimedUntil" TIMESTAMP(3),
    "finishedAt" TIMESTAMP(3),
    "sentTokens" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[]
);
CREATE INDEX "PushJob_finishedAt_retryAt_idx" ON "PushJob"("finishedAt", "retryAt");

CREATE TABLE "PushReceipt" (
    "id" TEXT PRIMARY KEY,
    "token" TEXT NOT NULL,
    "deviceUpdatedAt" TIMESTAMP(3) NOT NULL,
    "checkAt" TIMESTAMP(3) NOT NULL
);
CREATE INDEX "PushReceipt_checkAt_idx" ON "PushReceipt"("checkAt");

-- Schedule reminders for sessions already on the calendar.
INSERT INTO "PushJob" ("id", "kind", "lessonId", "dueAt", "expiresAt", "retryAt")
SELECT lesson.id || ':' || event.kind, event.kind::"PushKind", lesson.id,
       event.due, event.expires, event.due
FROM "Lesson" lesson
CROSS JOIN LATERAL (VALUES
  ('SESSION_ENDING', GREATEST(lesson."startsAt", lesson."endsAt" - INTERVAL '15 minutes'), lesson."endsAt"),
  ('SESSION_ENDED', lesson."endsAt", lesson."endsAt" + INTERVAL '15 minutes')
) event(kind, due, expires)
WHERE lesson."startsAt" < lesson."endsAt"
  AND lesson."endsAt" > CURRENT_TIMESTAMP AT TIME ZONE 'UTC';
