# VoidForge Studios

A GitHub Pages gaming launcher with browser games, shared launcher assets and optional backend services.

## Repository layout

All standalone game projects are organized under `games/`. The root remains the website publishing root so GitHub Pages can serve the launcher and its PWA files.

```text
/
├── index.html                 # GitHub Pages launcher
├── games.json                 # Arcade registry (entries point into games/)
├── manifest.webmanifest       # PWA manifest
├── sw.js                      # Service worker
├── games/                     # All game projects
│   ├── among-us/              # Frontend + backend project
│   ├── fortnite/              # Shared BattleZone/game shader resources
│   ├── minecraft/
│   ├── live-worlds/
│   └── [other game folders]/
├── assets/                    # Shared launcher assets
│   ├── api/
│   ├── config/
│   ├── css/
│   ├── icons/
│   ├── js/
│   └── lang/                  # YAML translations
├── Apps/ and apps/            # Existing app areas (case-sensitive)
├── docs/                      # Technical documentation
├── tests/                     # Automated tests
├── .github/                   # Actions and repository templates
├── package.json
├── package-lock.json
├── server.js
└── README.md
```

The root contains only site-level pages, shared assets, configuration, tooling and documentation. Game-specific code, images, sounds, data and backend/frontend project files belong inside their game directory under `games/`.

## Documentation

- [Repository structure and maintenance](docs/REPOSITORY_STRUCTURE.md)
- [Admin setup](docs/ADMIN_SETUP.md)
- [Security policy](docs/SECURITY.md)

## Where files belong

- `games/[game-id]/`: every game project and its game-specific assets.
- `assets/css/`: shared launcher styles and themes.
- `assets/js/`: shared launcher/runtime scripts.
- `assets/icons/`: favicons, app icons and brand marks.
- `assets/api/`: reusable browser APIs and developer tools.
- `assets/config/`: public client configuration only; never store secrets here.
- `assets/lang/`: translations in the existing YAML format.
- `docs/`: human-readable technical documentation.
- `tests/`: automated tests.
- `.github/workflows/`: CI and deployment.

## Adding a game

Add a new folder under `games/` with an `index.html` entry page, then add a unique record to `games.json` with an entry such as `games/my-game`. Keep the game ID stable because saved player data may depend on it.

## Development

```sh
npm install
npm test
npm start
```

The root package scripts are the source of truth for available local commands. Keep the deployable launcher at the repository root unless the Pages workflow is deliberately redesigned.

## Offline support

The service worker is `sw.js`. It caches the launcher shell and caches successfully visited same-origin game pages and assets. Update the cache version when shell assets change.

## Legacy links

Legacy top-level game URLs are routed through the root `404.html` fallback to `/games/[game-id]/`, including deep file paths where possible. New links and registry entries should always use the `games/` path.

## Change checklist

- Put new games under `games/`.
- Update `games.json` and relevant tests when adding or renaming a game.
- Update workflows, backend config and service-worker paths when moving a project.
- Keep secrets and service-account files out of Git.
- Run `npm test` before merging structural or runtime changes.
- Check GitHub Actions after pushing.
