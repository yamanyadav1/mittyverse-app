# Deploying the Mittyverse API (free tier)

The API runs on **Render** (free web service), the database on **Neon** (free Postgres),
photos and videos on **Cloudinary** (free, 25 GB), and **cron-job.org** pings the API every
10 minutes so Render's free server never goes to sleep.

| Service       | What it does                         | Cost |
| ------------- | ------------------------------------ | ---- |
| Render        | Runs `apps/api` from this repo       | Free |
| Neon          | PostgreSQL database                  | Free |
| Cloudinary    | Stores uploaded photos and videos    | Free |
| cron-job.org  | Keeps the API awake (ping /health)   | Free |

## 1. Neon (database)

1. Sign up at https://neon.tech and create a project (region: Singapore).
2. On the dashboard, open **Connect**, turn **Connection pooling off**, and copy the
   connection string. It looks like
   `postgresql://user:password@ep-xxx.ap-southeast-1.aws.neon.tech/neondb?sslmode=require`.

## 2. Cloudinary (photos and videos)

1. Sign up at https://cloudinary.com.
2. Dashboard → **API Keys** → copy the **API environment variable**
   (`cloudinary://<key>:<secret>@<cloud_name>`).

## 3. Render (API server)

1. Sign up at https://render.com with GitHub and allow access to `mittyverse-app`.
2. **New → Blueprint**, pick the repo. Render reads `render.yaml`.
3. Fill in the four values it asks for:
   - `DATABASE_URL`: the Neon string from step 1
   - `CLOUDINARY_URL`: the Cloudinary variable from step 2
   - `MENTOR_INVITE_CODE`: any code mentors will use to sign up
   - `PUBLIC_BASE_URL`: `https://mittyverse-api.onrender.com` (your service URL)
4. Deploy. Database tables are created automatically on start (`prisma migrate deploy`).
5. Check `https://<your-service>.onrender.com/api/v1/health` returns `"status":"ok"`.

## 4. Always-running production hosting

Use a paid always-running Render instance for reliable session reminders. The free service
sleeps after inactivity; scheduled alerts can be delayed or expire.

## 5. Point the app at the server

Build the APK with the server address baked in:

```bash
cd apps/mobile
EXPO_PUBLIC_API_URL=https://<your-service>.onrender.com/api/v1 npx expo run:android --variant release
```

Production apps use the configured HTTPS API; server settings are not exposed.

## Notes

- Free Render services have usage limits and sleep after inactivity.
- Every push to `main` redeploys automatically.
- Move to a paid plan (Render Starter, Neon Launch) when you need more capacity; no code
  changes are needed.

## Signup email verification

Verify an owned sending domain in Resend. Add `RESEND_API_KEY` and `OTP_FROM_EMAIL` to the Render
API service environment. Use a sender address at that verified domain, such as `accounts@mitty.in`
if `mitty.in` is verified. Keep the key in Render, outside the repository and the Expo environment.

Deploy the database migration and the Android update before adding both values. The API enforces
verification for all new production accounts. Missing provider credentials block signup. `GET /api/v1/auth/email-verification` reports
whether it is active. Existing logins continue to work. Test signup with an inbox you control.

## Shipping app changes (OTA updates)

### Android push notifications

1. In Firebase, register Android package `com.mittyverse.app`. Add its
   `google-services.json` to the EAS production environment as a **file** named
   `GOOGLE_SERVICES_JSON`. For a local build, set `GOOGLE_SERVICES_JSON` to the file's path.
2. Upload the Firebase FCM v1 service account key to the Mittyverse project's Android
   credentials in Expo. Keep that private key out of Git and out of the app bundle.
   See the [Expo FCM setup guide](https://docs.expo.dev/push-notifications/fcm-credentials/).
3. Build and install a new Android APK using the signing key for the installed app.
   The push module requires runtime **1.1.0**. An OTA update cannot add it to the
   older runtime. For EAS, the `preview` profile produces an APK.
4. Open the new app as a student or parent and allow notifications. Test with a class
   and a video, then with a timed class and its linked parent while the app is closed.
   The Android system controls whether the parent channel can vibrate.

The Render API processes due alerts every 30 seconds while it is awake. For dependable
session reminders, keep the API running continuously. If the API is sleeping at an alert
time, alerts are delayed or expire. If Expo enhanced push security is enabled, add its
access token to Render as `EXPO_PUSH_ACCESS_TOKEN`.

### JavaScript updates

The app uses **EAS Update** (`expo-updates`). Installed apps download new JavaScript/design
changes on launch and apply them the next time they open, with no reinstall.

```bash
cd apps/mobile
npx eas-cli@latest update --channel production --environment production --platform android --message "What changed"
```

- The server address comes from the EAS `production` environment (`EXPO_PUBLIC_API_URL`).
- OTA works only for JavaScript, screens, styles and images. Adding a native library or
  changing `app.json` native settings needs a new APK: bump `version` in `app.json`
  (the runtime version follows it) and build again.
- Backend changes deploy on their own: push to `main` and Render redeploys.
