# Live Worlds game backend

This game is separate from VoidForge's main Firebase project.

1. Create a dedicated Firebase project for the game.
2. Register a Web App and copy its web configuration into `assets/config/live-worlds-firebase-config.js` (copy the example file first).
3. Enable **Authentication → Anonymous**.
4. Create **Cloud Firestore**.
5. Apply the starter rules below. Before a public launch, add App Check, rate limits, room expiry/cleanup and review the rules.

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function signedIn() { return request.auth != null; }
    match /liveWorldRooms/{roomId} {
      allow create: if signedIn()
        && request.resource.data.hostUid == request.auth.uid;
      allow read: if signedIn()
        && (resource.data.hostUid == request.auth.uid
          || resource.data.guestUid == request.auth.uid
          || resource.data.status == 'waiting');
      allow update: if signedIn()
        && (resource.data.hostUid == request.auth.uid
          || (resource.data.status == 'waiting'
            && !('guestUid' in resource.data)
            && request.resource.data.guestUid == request.auth.uid));
      allow delete: if signedIn() && resource.data.hostUid == request.auth.uid;
      match /{signalCollection}/{candidateId} {
        allow read, write: if signedIn()
          && signalCollection in ['hostCandidates','guestCandidates']
          && (get(/databases/$(database)/documents/liveWorldRooms/$(roomId)).data.hostUid == request.auth.uid
            || get(/databases/$(database)/documents/liveWorldRooms/$(roomId)).data.guestUid == request.auth.uid);
      }
    }
  }
}
```

WebRTC carries player position and chat directly between peers after Firestore signaling. One guest per room is supported in this first playable build. Public STUN servers are used; a TURN server is needed for reliable connectivity across restrictive NATs. A room may fail to connect on some networks without TURN.
