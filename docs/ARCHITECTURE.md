# Architecture

This document explains how the Mittyverse app is put together so a new developer can find their way around in an hour.

## Big picture

```
┌──────────────────────────┐        HTTPS / JSON         ┌────────────────────────────┐
│  apps/mobile (Expo)      │  ─────────────────────────▶ │  apps/api (Express 5)      │
│  Android · iOS · tablet  │   Authorization: Bearer JWT │  routes → controller →     │
│  · web                   │ ◀─────────────────────────  │  service → Prisma          │
└──────────────────────────┘     { data } / { error }    └─────────────┬──────────────┘
                                                                        │
                                                         ┌──────────────▼──────────────┐
                                                         │ PostgreSQL     uploads/ (disk│
                                                         │ (Prisma 7)     → S3 in prod) │
                                                         └─────────────────────────────┘
```

Two independent apps in one repository. They share no code at build time; the contract between them is the REST API documented in the root README. TypeScript types for API responses live in `apps/mobile/src/types/models.ts` and must be updated when a response shape changes.

## Domain model

| Model | What it is |
|---|---|
| `User` | Student, mentor or admin. Holds the LinkedIn-style profile fields and the student onboarding answers. `learningNeeds`, `dateOfBirth`, `learningFormat`, `availability` are **private** (only the user and mentors see them). |
| `Batch` | A cohort / class group. Students belong to one batch; new students join the latest batch automatically and mentors can move them. |
| `Lesson` | "Today's work": what a class did on a given day, posted by a mentor. Has many `Video`s. |
| `Video` | Class recording or reference: uploaded file or external link (YouTube, Drive). |
| `Attendance` | One row per student per day (`@@unique([studentId, date])`), so re-submitting updates instead of duplicating. |
| `Holiday` | Makerspace closed days shown on the attendance calendar. |
| `Fee` | A fee item for a student. Amount in **paise**. `OVERDUE` is derived on read from `dueDate`. |
| `Project` | Portfolio project on the student profile. `visibility` = `PUBLIC`, `MENTORS` (student + mentors) or `PRIVATE` (student only). |
| `GalleryItem` | Photo or video (`mediaType`) a student uploaded, optionally linked to a project. |

Schema: `apps/api/prisma/schema.prisma`. Every change needs a migration (`npm run db:migrate -- --name what_changed`).

## Roles and permissions

| Rule | Where it is enforced |
|---|---|
| Only logged-in users reach the API (except `/auth/*`, `/health`) | `authenticate` middleware on each router |
| Mentor-only actions (attendance upload, lessons, videos, fees, holidays, batches) | `authorize('MENTOR', 'ADMIN')` in the module's routes file |
| Login tab must match the account role | `authService.login` |
| Mentor sign-up needs `MENTOR_INVITE_CODE` | `authService.register` |
| Project visibility | `projectVisibilityFilter()` in `projects.service.ts`, used by the projects list and profile |
| Private onboarding answers | `privateUserSelect` only added for self or mentors in `usersService.getProfile` |
| Students only see their batch's lessons | `visibilityFilter()` in `lessons.service.ts` |

The mobile app mirrors these rules for UX only (route guards with `Stack.Protected` in `src/app/_layout.tsx`); **the API is the source of truth**.

## API conventions (`apps/api`)

- **One folder per module** in `src/modules/<name>/`: `*.routes.ts` (URL + middleware), `*.controller.ts` (HTTP in/out), `*.service.ts` (business logic + Prisma), `*.schema.ts` (Zod input schemas). Tiny modules (batches, holidays) keep handlers in the routes file until they grow.
- **Validation**: every input goes through `validate({ body, query, params })`; handlers read parsed data with `validated<T>(req, 'body')`, never raw `req.body`.
- **Errors**: throw `ApiError.badRequest/notFound/forbidden/...`. The central `errorHandler` turns them (and Prisma/Multer errors) into `{ error: { code, message, details? } }`.
- **Responses**: `ok(res, data)` / `created(res, data)` → `{ data }`. Lists that can grow use cursor pagination: `{ data: { items, nextCursor } }`.
- **Never return `passwordHash`**: select users through `publicUserSelect` / `userSummarySelect`.
- **Files**: `uploadImage`, `uploadVideo`, `uploadMedia` in `middlewares/upload.ts`. Field name is always `file`.
- **Imports use `.ts` extensions** (ESM + `rewriteRelativeImportExtensions`). The Prisma client is generated into `src/generated/prisma` (git-ignored) by `npm install` / `npm run db:generate`.

## Mobile conventions (`apps/mobile`)

- **Routes** (`src/app/`) are thin: they compose components and hooks. Business logic and API calls live in `src/features/<domain>/`.
- **Server state** = TanStack Query hooks in `features/<domain>/<domain>.api.ts`. Keys come from `services/api/queryKeys.ts`; invalidate by key after mutations.
- **Client state** = Zustand, only for the auth session (`features/auth/auth.store.ts`).
- **UI kit** in `src/components/ui/` (Button, Card, Chip, ChoiceChip, TextField, Screen, ScreenHeader, SectionHeader, StatTile, Fab...). Use these instead of raw styles so the purple/white look stays consistent. Colours, spacing, type scale: `src/theme/`.
- **Responsive**: `useResponsive()` gives `isTablet`, `galleryColumns`, `cardColumns`. Phone = one column; tablet = two-pane layouts (home feed, onboarding quiz, lesson details).
- **Few taps**: one-tap uploads (picker opens straight away), floating action buttons for the main action, "Mark all present" + tap-to-cycle for attendance, presets in the onboarding quiz.
- **Copy** is Hinglish for students and mentors; keep the tone friendly and short.

## Main user flows

| Flow | Screens | API |
|---|---|---|
| Student sign-up quiz (5 steps) | `(auth)/register.tsx`, `features/onboarding/` | `POST /auth/register` with `onboarding` |
| Mentor sign-up | `(auth)/mentor-register.tsx` | `POST /auth/register` (`role: MENTOR`, `inviteCode`) |
| Today's work feed | `student/index.tsx`, `mentor/index.tsx`, `features/lessons/LessonFeed.tsx` | `GET /lessons` |
| Post today's work + video | `lessons/new.tsx` → `videos/new.tsx` | `POST /lessons`, `POST /videos` |
| Take attendance / mark holiday | `mentor/attendance.tsx`, `features/attendance/HolidayToggle.tsx` | `GET/POST /attendance`, `POST/DELETE /holidays` |
| Attendance calendar | `student/attendance.tsx`, `features/attendance/AttendanceCalendar.tsx` | `GET /attendance/me?from&to`, `GET /holidays` |
| Gallery (photos + videos) | `student/gallery.tsx`, `features/gallery/` | `GET/POST /gallery` |
| LinkedIn-style profile, fees, PDF download | `student/profile.tsx`, `features/users/ProfileView.tsx`, `profilePdf.ts` | `GET /users/:id/profile`, `GET /fees/me` |

## Known gaps / next steps

- **Storage**: uploads go to local disk. Swap `middlewares/upload.ts` for S3/Cloudinary before production.
- **Admin panel**: fees and batches are created through the API (or Prisma Studio: `npm run db:studio`); there is no admin UI yet.
- **Push notifications** for new lessons and fee reminders (Expo Notifications).
- **Refresh tokens**: access tokens last `JWT_EXPIRES_IN` (7 days) and then the user logs in again.
- **Brand assets**: replace the placeholder "M" mark (`features/auth/BrandMark.tsx`), app icon and splash with the official logo and exact brand purple (`theme/colors.ts`).
- **Tests**: API has route + permission tests; add more service tests with a test database, and component tests for the mobile app.
