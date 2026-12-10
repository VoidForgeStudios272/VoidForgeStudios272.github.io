# VoidForge Studios

A GitHub Pages gaming launcher with browser games, shared launcher assets and optional backend services.

## Repository layout

The root contains the live GitHub Pages entry points and legacy game URLs. These paths are intentionally kept stable: moving them without updating every launcher link, service-worker entry, bookmark and deployment setting can break the live site.

```text
/
├── index.html                 # GitHub Pages launcher entry point
├── games.json                 # Arcade/game registry
├── manifest.webmanifest       # PWA manifest
├── sw.js                      # Service worker
├── assets/                    # Shared launcher assets
│   ├── api/
│   ├── config/
│   ├── css/
│   ├── icons/
│   ├── js/
│   └── lang/                  # YAML translations
├── docs/                      # Technical documentation
├── tests/                     # Automated tests
├── .github/                   # Actions, issue templates and automation
├── among-us/                  # Larger game project with frontend/backend
├── minecraft/                 # Game project and resources
├── fortnite/                  # Game project and resources
├── [game-id]/                 # Other games; root URLs are kept compatible
├── Apps/ and apps/            # Existing app areas (case-sensitive paths)
├── package.json               # Root development scripts
├── package-lock.json
└── server.js                  # Optional local/backend server
```

Many individual game directories intentionally remain at the repository root because their public URLs are already used by the launcher and players. Keep game-specific assets inside their game directory. Put shared launcher code in `assets/`.

## Documentation

- [Repository structure and safe maintenance](docs/REPOSITORY_STRUCTURE.md)
- [Admin setup](docs/ADMIN_SETUP.md)
- [Security policy](docs/SECURITY.md)

## Where files belong

- `assets/css/`: shared launcher styles and themes.
- `assets/js/`: shared launcher/runtime scripts.
- `assets/icons/`: favicons, app icons and brand marks.
- `assets/api/`: reusable browser APIs and developer tools.
- `assets/config/`: public client configuration only; never store secrets here.
- `assets/lang/`: translations in the existing YAML format.
- `docs/`: human-readable technical documentation.
- `tests/`: automated tests using the existing `.test.cjs` / `.test.mjs` naming conventions.
- `.github/workflows/`: GitHub Actions workflows.

Do not create a new top-level folder for a game unless its URL and launcher registry entry are designed for that path. Avoid duplicating shared launcher code inside games.

## Adding a game

The launcher reads games from `games.json`. Add an object with a unique `id` and an `entry` path that contains the game's `index.html`. Before committing, verify the entry path and test the game on desktop and mobile.

## Development

```sh
npm install
npm test
npm start
```

The root package scripts are for local development and tests. The published website must continue to contain its entry point at the configured GitHub Pages publishing root. Do not move the site into `src/` or `public/` without deliberately changing the deployment workflow.

## Offline support

The service worker is `sw.js`. When changing cached shell assets, update its cache version and keep precache paths synchronized with real files. External CDN and backend-dependent features still require a connection.

## Change checklist

- Preserve existing public URLs and game IDs unless a migration is intentional.
- Update `games.json`, HTML/CSS/JS references and `sw.js` when paths change.
- Keep secrets, service-account files and private credentials out of Git.
- Run `npm test` before merging structural or runtime changes.
- Check GitHub Actions after pushing.
