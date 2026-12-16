# Child pickup

Parents open **Pickup card** from Home or More, select the child and add a current face photo for each person. These photos belong to the parent–child link. They are independent of the public profile and gallery. Select **I’m picking up** or **Authorize someone else**. For another adult, enter the full name as shown on photo ID and relationship, then add a portrait with permission. Share the pass privately. The recipient needs no app account.

The pass is valid for a single collection that day in India. A linked parent can cancel their own pass and issue a replacement before collection. Unlinking removes that link’s cards and passes. The share message contains the collector’s name, date, instructions and one-time code. It omits the child’s identity, contact details and all photos.

## Staff handover

1. Check **Verify pickup** on Home or More. All mentors and admins see alternate pickup notices for today in their bell and on this screen. The Android push channel also requires a Firebase-enabled build and configured delivery credentials.
2. Enter the 8 digits from the visitor’s pass. Photos and parent details are available after the online check. The notice alone does not authorize release.
3. Compare the child, collector and original photo ID against the card. Independently verify the guardian against the centre’s enrollment records. App accounts are linked by a student code and photos are supplied by parents. Stop on any mismatch and contact the guardian using the centre’s records.
4. Confirm the checks, then tap **Confirm pickup**. Wait for **Pickup confirmed** before releasing the child. In case of an error or loss of connectivity, stop and check with the centre. A screenshot cannot establish that a pass is still active.

## Data and checks

- The API stores small re-encoded JPEGs in PostgreSQL. A guest’s name, relationship, portrait and code are cleared on cancellation or collection. Expired passes are rejected immediately and scrubbed on the next daily worker run or server start. Remaining pass metadata is removed after 30 days, or earlier on unlink.
- Run migrations against a disposable local PostgreSQL database. Set `PICKUP_TEST_DB=1` with `DATABASE_URL` pointing to that instance on `127.0.0.1` and run `npm --prefix apps/api test` for the integration suite. Never point the integration tests at live data.
