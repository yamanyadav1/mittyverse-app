# Mittyverse Makerspace App

A learning management app for **Mittyverse Makerspace**. Students see what they did in class every day, watch class videos, track attendance and fees, and build a LinkedIn-style portfolio of their projects and work photos. Mentors post the day's work, upload videos and take attendance in a few taps.

One codebase runs on **Android, iOS, tablets and the web**.

```
mittyverse/
├── apps/
│   ├── mobile/          # React Native app (Expo + TypeScript + Expo Router)
│   └── api/             # REST API (Node + Express 5 + TypeScript + Prisma + MongoDB)
├── docker-compose.yml   # Local MongoDB replica set
└── .github/workflows/   # CI: lint, type check, tests, build
```

## Features

| | Student | Mentor |
|---|---|---|
| **Sign up** | 5-step quiz: account, about you (birthday, class, school), interests, anything mentors should know (private), preferred timings | Simple form with an invite code |
| **Home** | Today's work on top, earlier classes below, attendance % and fees due at a glance | Same feed plus a one-tap "Today's work" button and today's attendance status |
| **Class details** | What we did, topics, class videos (play in-app or open YouTube) | Add videos (upload a file or paste a link) |
| **Attendance** | Month calendar: present, absent, late and holidays, plus monthly stats | "Mark all present", tap a student to cycle Present → Absent → Late → Excused, one Save. Mark a day as holiday |
| **Gallery** | Upload photos **and videos** of your work in one tap, filter mine / everyone, photos / videos | |
| **Profile** | LinkedIn-style: cover photo, photo, verified badge, headline, stats, about, skills, projects (with photo and Public / My mentors / Only me visibility), recent classes, my mentors, gallery, **fees** (private). **Download as PDF** | View any student with batch, attendance and fees; move a student to another batch |

Bottom tabs: Student = Home · Attendance · Gallery · Profile. Mentor = Classes · Attendance · Students · Profile.

Login has a **Student / Mentor** switch. Mentors sign up with an invite code (`MENTOR_INVITE_CODE` on the API), so students can't make themselves mentors.

On tablets the home screen becomes two columns (progress and class overview on the left, class cards on the right).

## Quick start

Needs **Node 20.19+** (22 recommended) and a MongoDB Atlas cluster or a local MongoDB replica set.

```bash
# 1. Install everything
npm run install:all

# 2. Start MongoDB
npm run db:up

# 3. API: env, database tables, demo data
cd apps/api
cp .env.example .env            # then set JWT_SECRET to a long random string
npm run db:migrate              # generates the client and creates collections/indexes
npm run db:seed                 # demo users, classes, attendance, fees
npm run dev                     # http://localhost:4000/api/v1/health

# 4. App (new terminal)
cd apps/mobile
cp .env.example .env            # set EXPO_PUBLIC_API_URL (see below)
npm start                       # scan the QR with Expo Go, or press a / i / w
```

**Demo logins** (password `password123`): `student1@mittyverse.com` … `student4@mittyverse.com` (Student tab), `mentor@mittyverse.com` (Mentor tab).

### Pointing the app at the API

`EXPO_PUBLIC_API_URL` in `apps/mobile/.env`:

| Where the app runs | Value |
|---|---|
| Web / iOS simulator | `http://localhost:4000/api/v1` |
| Android emulator | `http://10.0.2.2:4000/api/v1` |
| Real phone (same Wi-Fi) | `http://<your-computer-LAN-IP>:4000/api/v1` |

Also set `PUBLIC_BASE_URL` in `apps/api/.env` to the same host so uploaded photos and videos load on the phone.

## Mobile app (`apps/mobile`)

- **Expo SDK 58**, React Native 0.88, React 19, TypeScript strict mode
- **Expo Router** file-based navigation with role guards (`Stack.Protected`): students can only reach `/student/*`, mentors `/mentor/*`
- **TanStack Query** for server data (caching, pull-to-refresh, pagination), **Zustand** for the auth session
- Token stored in **Keychain / Keystore** via `expo-secure-store`
- **Zod** validation on forms and env config
- Responsive layout helpers (`useResponsive`) for phone / tablet / web

```
src/
├── app/                 # Screens (routes). Each file = one screen
│   ├── (auth)/          # login, student sign-up quiz, mentor sign-up
│   ├── student/         # student tabs: home, attendance, gallery, profile
│   ├── mentor/          # mentor tabs: classes, attendance, students, profile
│   ├── lessons/         # class details, new class (mentor)
│   ├── videos/new.tsx   # add video (mentor)
│   ├── users/[id].tsx   # anyone's profile
│   └── profile/, projects/
├── components/ui/       # Design system: Button, Card, Chip, TextField, Screen...
├── features/            # One folder per domain: API hooks + feature components
│   ├── auth/ onboarding/ lessons/ attendance/ fees/ gallery/ projects/ videos/ users/
├── services/            # API client, query keys, secure token storage
├── theme/               # Colours (purple + white), typography, spacing
├── hooks/  utils/  types/  config/
```

Scripts: `npm start`, `npm run android|ios|web`, `npm run lint`, `npm run typecheck`, `npm run format`.

### Android APK

APKs are built in the cloud with **EAS Build** (free Expo account, no Android Studio needed):

```bash
cd apps/mobile
npx eas-cli@latest login                                        # one time
npx eas-cli@latest build --platform android --profile preview   # ~15 min, gives a download link + QR
```

Install the APK on any Android phone from that link. Other profiles in `eas.json`: `production` (Play Store `.aab`) and `development`. iOS: `--platform ios` (needs an Apple Developer account).

**Which server does the APK talk to?** A phone can't reach `localhost`. Either:

1. Run the API on a laptop on the same Wi-Fi and, in the app, tap **Server settings** on the login screen and enter `http://<laptop-IP>:4000/api/v1` (find the IP with `ipconfig` / `ifconfig`). Set `PUBLIC_BASE_URL=http://<laptop-IP>:4000` in `apps/api/.env` so photos load. No rebuild needed.
2. Or deploy the API (below) and set `EXPO_PUBLIC_API_URL` for the profile in `eas.json` before building. The `production` value there is a placeholder; change it to the real domain.

The app allows plain `http://` for testing (`usesCleartextTraffic` in `app.json`). Use HTTPS for the real launch and remove that flag.

Before publishing, replace the icon / splash images in `apps/mobile/assets/` and the placeholder "M" mark in `src/features/auth/BrandMark.tsx` with the official Mittyverse logo, and check the bundle IDs (`com.mittyverse.app`) in `app.json`.

## API (`apps/api`)

- **Express 5** + TypeScript (ESM), **Prisma 6.19** ORM on **MongoDB**
- Layered modules: `routes → controller → service → Prisma`, request validation with **Zod**
- JWT auth, bcrypt password hashing, role-based access (`STUDENT`, `MENTOR`, `ADMIN`)
- Security: Helmet, CORS allow-list, rate-limited auth endpoints, upload type and size limits
- Structured logging with Pino, consistent JSON envelopes (`{ data }` / `{ error: { code, message } }`), graceful shutdown
- Vitest + Supertest tests

```
src/
├── modules/
│   ├── auth/ users/ batches/ lessons/ attendance/ holidays/ fees/ gallery/ projects/ videos/
├── middlewares/         # authenticate/authorize, validate, upload, error handler
├── lib/                 # prisma, jwt, password, logger
├── config/env.ts        # validated environment variables
├── app.ts  routes.ts  server.ts
prisma/
├── schema.prisma        # data model
├── migrations/          # SQL migrations
└── seed.ts              # demo data
```

### Endpoints (`/api/v1`)

| Method | Path | Who | What |
|---|---|---|---|
| POST | `/auth/register` | public | Sign up (mentors need `inviteCode`; students can send `onboarding` quiz answers) |
| POST | `/auth/login` | public | Log in with `email`, `password`, `role` |
| GET / PATCH | `/users/me` | any | My account / update profile |
| POST | `/users/me/avatar` | any | Upload profile photo (multipart `file`) |
| GET | `/users/:id/profile` | any | Public profile with projects and gallery |
| GET | `/users/students` | mentor | Student list (`?search=`, `?batchId=`) |
| POST | `/users/me/cover` | any | Upload cover photo |
| PATCH | `/users/:id/batch` | mentor | Move a student to a batch |
| GET / POST | `/lessons` | any / mentor | Today's work feed (paginated) / post a class |
| GET / PATCH / DELETE | `/lessons/:id` | any / mentor | Class details with videos |
| GET / POST | `/videos` | any / mentor | List / add (multipart `file` or `url`, optional `lessonId`) |
| GET | `/attendance/me` | student | My attendance + summary |
| GET / POST | `/attendance` | mentor | Day sheet (`?date=YYYY-MM-DD`) / bulk mark |
| GET | `/attendance/students/:id` | mentor | One student's attendance |
| GET | `/fees/me` | student | My fees + summary |
| GET | `/fees/students/:id` | mentor | One student's fees |
| POST / PATCH | `/fees`, `/fees/:id` | mentor | Add a fee / mark paid |
| GET / POST / DELETE | `/gallery` | any | Photo + video feed (`?type=IMAGE\|VIDEO`) / upload / delete own |
| GET / POST / PATCH / DELETE | `/projects` | any | Portfolio projects (own), with `visibility` |
| POST | `/projects/:id/cover` | owner | Upload project photo |
| GET / POST / DELETE | `/holidays` | any / mentor | Holidays (`?from&to`) |
| GET / POST | `/batches` | any / mentor | Batches (classes / cohorts) |

Money is stored in **paise** (₹1 = 100) to avoid rounding errors.

### Going to production

A `Dockerfile` is included (`apps/api/Dockerfile`). It runs `npm run db:deploy` on start, so any host that runs containers works (Render, Railway, Fly.io, a VPS):

```bash
docker build -t mittyverse-api apps/api
docker run -p 4000:4000 --env-file apps/api/.env mittyverse-api
```

- Uploads are saved to local disk (`uploads/`). On a real server switch `src/middlewares/upload.ts` to S3, Cloudinary or similar (only `publicUrl` and the storage engine change).
- Run `npm run build && npm run db:deploy && npm start`, behind HTTPS.
- Set a strong `JWT_SECRET`, a real `MENTOR_INVITE_CODE`, and `CORS_ORIGINS` for any web domain.

## For developers

- **[CONTRIBUTING.md](CONTRIBUTING.md)**: branching, commits, how to add an API or app feature.
- **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**: data model, permissions, conventions, main flows, known gaps.

## Quality checks

```bash
npm run lint        # both apps
npm run typecheck   # both apps
npm test            # API tests
```

CI runs the same checks on every push and pull request.
