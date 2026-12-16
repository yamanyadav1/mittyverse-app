# Child pickup

Parents open **Pickup card** from Home or More, select the child and add the child and parent photos. **My ID** is the parent’s reusable ID. Tap **Add family card** to create additional IDs for this child. Enter the name as shown on photo ID, relationship and a clear face photo with permission. The cardholder needs no app account. **Share family ID** sends the name, relationship and ID number privately, without photos or the child’s details. Select a card and use **Revoke card** to withdraw access.

For a planned one-off collection, use **One-time visitor pass**. The share message contains the collector’s name, date, instructions and an eight-digit code. An active one-time pass or visitor request reserves that child’s pickup for the day in India. Cancel it before changing collectors. Unlinking removes that link’s cards and passes.

## Staff handover

1. Open **Verify pickup** from Home or More and search by child name. Check the batch and student identifier when names match. Enter the presented family ID for this child, or use **Enter one-time code** for a planned pass.
2. For a walk-in, choose **Visitor without a card**. With permission, take a face photo and enter their full name and relationship. Select the parent listed in the centre’s records and send the request. Only that linked parent can approve from Home, the bell or **Pickup card**. Wait for **Parent approved**. Rejection, withdrawal or expiry prevents that visitor handover. Refresh if needed. In-app notices work without Firebase. Android background alerts require a Firebase-enabled build and delivery credentials.
3. Compare the child, collector and original photo ID against the card. Independently verify the guardian against the centre’s enrollment records. App accounts are linked by a student code and photos are supplied by parents. Stop on any mismatch and contact the guardian using the centre’s records.
4. Confirm the checks, then tap **Confirm pickup**. Wait for **Pickup confirmed** before releasing the child. In case of an error or loss of connectivity, stop and check with the centre. A screenshot cannot establish that a pass is still active.

## Data and checks

- The API stores small re-encoded JPEGs in PostgreSQL outside the public gallery. Family card photos persist until revocation or unlink. A one-time guest’s name, relationship, portrait and code are cleared on cancellation or collection. Expired passes are rejected immediately and scrubbed on the next daily worker run or server start. Remaining pass metadata is removed after 30 days, or earlier on unlink.
- Run migrations against a disposable local PostgreSQL database. Set `PICKUP_TEST_DB=1` with `DATABASE_URL` pointing to that instance on `127.0.0.1` and run `npm --prefix apps/api test` for the integration suite. Never point the integration tests at live data.
