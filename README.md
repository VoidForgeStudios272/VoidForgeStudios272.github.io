# VoidForge Studios Web Launcher

A static, GitHub Pages-compatible launcher for VoidForge Studios browser games.

## Asset organization

- `assets/css/` — launcher, game themes, and redesign styles
- `assets/js/` — launcher runtime, game settings, and shared arcade scripts
- `assets/icons/` — brand marks, favicons, and fake-site logos
- `assets/config/` — browser-side service configuration
- `assets/api/` — reusable browser APIs such as LuaToJS
- `assets/lang/` — English, German, French, and Spanish translations

Keep game-specific assets inside each game's own folder.

## Adding a game

The launcher reads every available game from `games.json`. Add an object with a
unique `id` and an `entry` directory containing an `index.html` file; it will
automatically appear in Library and Discover and launch in the shared game
player. Game files are fetched normally by the service worker, so this works
for every registered game rather than applying special handling to Minecraft.

```json
{
  "id": "my-game",
  "name": "My Game",
  "entry": "my-game",
  "status": "Available"
}
```

## Offline support

The service worker pre-caches the launcher shell, game registry, translations,
manifest, and core icons. It also stores successfully visited HTML pages and
same-origin static game assets (scripts, styles, images, fonts, and data files)
for offline reuse. External CDN and backend-dependent features still require a
connection, and a first visit to a game still requires the network.

The cache version is advanced when shell assets change. If an update appears
stuck, close old VoidForge tabs and reopen the site so the new worker can take
control.

## Automated checks

Run `npm test` to validate repository JSON/JSONC files, the PWA shell and
manifest paths, inline JavaScript in HTML pages, the LuaToJS transpiler, and the
GPU shader helpers. GitHub Actions also syntax-checks tracked `.js`, `.mjs`,
and `.cjs` files.

## Project links

[Open VoidForge Studios](https://voidforgestudios272.github.io/)

[GitHub repository](https://github.com/VoidForgeStudios272/VoidForgeStudios272.github.io)

[GitHub Actions](https://github.com/VoidForgeStudios272/VoidForgeStudios272.github.io/actions)

## Online chat (Firebase)

VoidForge's Global Lobby uses Firebase Authentication (anonymous sign-in) and
Cloud Firestore realtime listeners. The browser Firebase web config is public
client configuration, not a server secret. Keep all access control in Firestore
Security Rules; never put service-account credentials in this repository.

1. Create a Firebase project and register a Web App.
2. Enable **Authentication → Sign-in method → Anonymous**.
3. Create a **Cloud Firestore** database.
4. Copy the Web App config into `assets/config/firebase-config.js` (start from
   `assets/config/firebase-config.example.js`).
5. Publish the rules from `firestore.rules` in the Firebase Console under
   Firestore → Rules.
6. Reload the deployed site and open **Online Chat**.

The initial implementation provides one public Global Lobby, live message
updates, profile display names, a 75-message recent history, and 500-character
message limits. Anonymous accounts are browser/device identities, not verified
accounts. The public lobby is visible to all authenticated chat visitors; do
not use it for private or sensitive information. Add App Check and stronger
abuse controls before opening it to a large public audience.

### Private chats

The Online Chat page also includes invite-only private conversations. Create a
room to generate an 8-character invite code, then share it with one person.
The first valid join fills the second participant slot; each room supports at
most two Firebase anonymous-authenticated users. Private messages are stored
under `rooms/{roomId}/messages` and Firestore rules restrict reads and writes
to the room's two members. The room list and invite code are saved locally in
that browser, so clearing browser storage removes the shortcut to the room.
Keep the invite code private: anyone who obtains it before the room is full can
attempt to join. Firebase anonymous identities are browser/device identities,
not verified accounts, and are not automatically recoverable on another device.


## Live Worlds beta

Live Worlds is an optional two-player 3D sandbox. Firestore is used only for room signaling; movement and chat travel over a WebRTC data channel. It uses a separate Firebase project and rules file from the main VoidForge chat backend. See [Live Worlds setup and Firestore rules](live-worlds/README.md) before enabling multiplayer.
