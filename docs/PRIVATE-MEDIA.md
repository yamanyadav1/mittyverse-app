# MongoDB private media

Uploads are validated on a temporary disk file, images are re-encoded without EXIF,
and the bytes are streamed into MongoDB GridFS (`media.files` and `media.chunks`).
Temporary files are removed on success/failure; `/uploads` is no longer public.
Pickup portraits already live in MongoDB inside restricted pickup records.

## Access

- Stored references use stable `/api/v1/media/<id>` URLs without credentials.
- Authenticated API responses return file-scoped delivery tickets valid for at most
  30 minutes and never beyond the original login session. Tickets cannot authenticate
  an API request. The app refreshes foreground data periodically and on native app focus.
- Downloads accept the login Authorization header or the delivery ticket, then check
  the account/session, logout revocation, parent link, and current resource permissions.
- Standalone gallery uploads: uploader, linked parent and staff. Project media follows
  Public / My mentors / Only me visibility. Public means authenticated app members.
- Profile avatar/cover photos remain visible to authenticated profile viewers.
- Class videos require current class/batch access, or staff access. Submission files
  are restricted to their student, linked parent and staff.
- Removed references stop granting access. Downloads use private/no-store headers.
- Video seeking supports single HTTP ranges and HEAD. Streams stop on disconnect.
- Media tickets are bearer links: anyone holding one can use it until it expires or
  the session/resource permission is revoked. Do not share private delivery links.

## Existing Cloudinary files

Run from `apps/api`, using the production MongoDB connection and
`PUBLIC_BASE_URL=https://mittyverse-api.onrender.com`:

```powershell
$env:MIGRATION_CLOUD_NAME='urwcnkzp'
npx tsx scripts/migrate-media.ts
npx tsx scripts/migrate-media.ts --apply --backup=<new-private-backup-path>
```

Preview is read-only. Apply first saves the exact old records in an exclusive-create
EJSON backup. It downloads only HTTPS assets in the specified Cloudinary cloud,
rejects redirects/unsupported MIME/oversize files, stores the bytes, verifies SHA-256
against GridFS, then updates references that still contain the original URL.
Retries reuse verified copies. Do not commit backups or credentials.

Cloudinary originals are deliberately not deleted by this script. After production
downloads are verified, remove the migrated originals with CDN invalidation to retire
old public URLs; keep a verified recovery copy. Until then, those old URLs are public.
Website stock images and YouTube links are external content and are not migrated.

Cloudinary ownership checked in the dashboard: `urwcnkzp`, sole Root user
`ymnydv3@gmail.com` (personal), not the company account.

GridFS consumes Atlas storage and database bandwidth; it is not unlimited free video
storage. Include both GridFS collections in backup/restore procedures. MongoDB/Render
availability, capacity and real-device playback still require operational monitoring.

## Verified deployment — 19 December 2026

- Backend/app code: `b80c600`; Render private-file endpoint is live.
- Migrated 7 Cloudinary image files (1,051,506 bytes), all byte checksums verified.
  Existing uploaded video records were not present; future video uploads use GridFS.
- Offline recovery copies, checksums and original records:
  `E:/mitty/backups/private-media-20261219` (keep outside Git).
- All 7 stable file URLs reject anonymous access. Three existing demo-role login/read
  checks passed, including 21 authorized range reads and 16 signed full-file downloads.
- Isolated database integration suite: 52 tests passed; media tests cover stranger/parent
  permissions, changing visibility/enrollment, expiry, logout and API token separation.
- API lint/build/typechecks pass. Mobile typecheck/lint pass with 9 pre-existing warnings.
- Android production OTA: runtime 1.0.0 update `01a28dab-2413-7635-9355-c137837af6b2`;
  runtime 1.1.0 update `01a28daa-af42-7965-ab8b-45f494340244`.
- User approved deletion after backup/live verification. Exactly the 7 migrated originals
  were deleted through the Cloudinary dashboard (74 -> 67 assets). All 7 old original
  URLs subsequently returned HTTP 404; unrelated Cloudinary assets were untouched.
- Physical Android/iOS playback and gallery refresh were not manually tested on a device.
