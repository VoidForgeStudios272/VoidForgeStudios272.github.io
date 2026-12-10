# Live Worlds Firebase setup

The original starter rules in this file have been retired because they were too permissive for room signaling.

Use the maintained setup guide instead:

- [Live Worlds setup and troubleshooting](README.md)
- [Dedicated Live Worlds Firestore rules](firestore.rules)
- [Firebase CLI configuration](../firebase.live-worlds.json)

Deploy the dedicated rules from the repository root with:

```bash
npx firebase-tools deploy --only firestore:rules --project liveworlds-73cf6 --config firebase.live-worlds.json
```

These rules belong to the separate `liveworlds-73cf6` Firebase project. Do not deploy them to VoidForge's main Firebase project.
