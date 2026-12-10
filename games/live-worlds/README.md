# Live Worlds beta setup

Live Worlds is a two-player 3D sandbox. Firebase is used for anonymous sign-in and WebRTC room signaling; player movement and chat are sent directly over the WebRTC data channel.

## Separate Firebase project

This game uses the dedicated Firebase project `liveworlds-73cf6`. The main VoidForge `firestore.rules` file belongs to a different project and does **not** configure Live Worlds.

1. In Firebase Console, open project `liveworlds-73cf6`.
2. Enable **Authentication → Sign-in method → Anonymous**.
3. Create a **Cloud Firestore** database.
4. Deploy this game's rules from the repository root:

   ```bash
   npx firebase-tools deploy --only firestore:rules --project liveworlds-73cf6 --config firebase.live-worlds.json
   ```

5. Confirm `assets/config/live-worlds-firebase-config.js` contains the Web App's public client configuration. Never put service-account credentials in this repository.
6. In VoidForge, enable **Beta Lab → Live Worlds multiplayer sandbox**, open Live Worlds, and create an eight-character room code.

## Security model

- Anonymous Firebase Auth is required for signaling.
- Room codes use eight characters from an alphabet that avoids easily confused characters.
- A room has one host and at most one guest.
- Guests can read a room only when they know its code; listing rooms is disabled.
- Only the host can create host ICE candidates; only the guest can create guest ICE candidates. Candidate reads are limited to the two participants.
- The host can delete the room. Firestore does not automatically delete subcollection documents when a parent room is deleted, so orphaned ICE candidate documents may need periodic cleanup.

Room codes are still bearer invitations. Do not post them publicly. Add Firebase App Check, abuse monitoring, and scheduled cleanup before opening the feature to a large public audience. Firestore rules do not provide request-rate limiting.

## Troubleshooting

- **Solo mode only:** check that Anonymous Authentication is enabled and the public Firebase config matches project `liveworlds-73cf6`.
- **Permission denied:** deploy `live-worlds/firestore.rules` to the dedicated project using the command above.
- **Room code not found:** confirm the host is still waiting and that the code was copied exactly.
- **Peer connection fails:** WebRTC connectivity depends on the network and STUN reachability; restrictive networks may require a TURN service.
