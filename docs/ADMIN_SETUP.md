# VoidForge Admin setup

The admin panel is at `/admin.html` (it forwards to `/admin-v2.html`).

## 1. Deploy Firestore rules

Publish the repository's `firestore.rules` file to the Firestore database for project `voidforgest`:

1. Open Firebase Console → Firestore Database → Rules.
2. Replace the rules with the contents of `firestore.rules`.
3. Click **Publish**.

Do not add a broad `allow read, write: if true` rule. The new collections are restricted to administrator custom claims.

## 2. Create an administrator account

In Firebase Console → Authentication → Users, create or select the email/password account that will be used to sign in to the admin panel. Copy its Firebase Auth UID.

## 3. Grant the admin custom claim (trusted environment only)

Run this once from a private, trusted Node.js environment with Firebase Admin SDK credentials for the project. Never put a service-account JSON file or Admin SDK code in this public repository or browser code.

```js
import { initializeApp, applicationDefault } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

initializeApp({ credential: applicationDefault() });

const uid = "PASTE_THE_ADMIN_ACCOUNT_UID_HERE";
const user = await getAuth().getUser(uid);
await getAuth().setCustomUserClaims(uid, {
  ...(user.customClaims || {}),
  admin: true
});
console.log("Admin claim granted. Sign out and sign in again.");
```

Install the SDK in that private environment with `npm install firebase-admin`. Configure Application Default Credentials using a service account that has permission to manage Firebase Authentication.

After granting the claim, sign out and back in at `/admin.html`. The panel refreshes the ID token and verifies `admin: true`.

## 4. Data collections used

- `playerRewards/{uid}`: coin balance and granted title IDs. A player can read their own record; only admins can write.
- `customTitles/{titleId}`: shared custom title catalogue.
- `events/{eventId}`: published community events.
- `siteConfig/announcement`: global announcement.
- `adminActivity/{activityId}`: admin audit trail.
- `rooms/global/messages`: existing global chat and special chat events.

Player discovery currently uses account UIDs and display names from recent global chat messages. The panel does not expose private chat membership.


## 5. One-time startup reward links

The Admin dashboard → **Players & rewards** tab now includes a one-time reward link generator. Choose a coin amount and an optional title, then generate and share the link privately.

A link looks like:

```text
https://voidforgestudios272.github.io/?rewards=100c&title=Admin&rewardCode=<one-time-code>
```

The `rewardCode` is required. The visible `rewards` and `title` parameters must match the administrator-issued code; changing them does not change the reward. A code can be redeemed only once, and the Firestore transaction applies the claim to the signed-in player's existing `playerRewards/{uid}` record.

Publish the updated `firestore.rules` file in Firebase Console → Firestore Database → Rules before using generated links. The launcher will show a message if the rules have not been published.
