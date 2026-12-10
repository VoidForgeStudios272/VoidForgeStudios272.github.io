# VoidForge Studios

A static, GitHub Pages-compatible gaming launcher for VoidForge Studios browser games.

## Project layout

The repository keeps the GitHub Pages entry points at the root. This is intentional:
GitHub Pages must be able to find the root `index.html`, and existing game URLs,
service-worker entries, bookmarks, and launcher links must remain stable.

```text
/
├── index.html                 # Main launcher (GitHub Pages entry point)
├── games.json                 # Arcade/game registry
├── manifest.webmanifest       # PWA manifest
├── service-worker.js          # Offline shell and asset caching
├── assets/
│   ├── api/                   # Reusable browser APIs and tools (e.g. LuaToJS)
│   ├── config/                # Public browser configuration (never secrets)
│   ├── css/                   # Launcher styles and shared themes
│   ├── icons/                 # Favicons, app icons and brand marks
│   ├── js/                    # Launcher runtime and shared JavaScript
│   └── lang/                  # YAML translations
├── games/                     # Shared game resources, when applicable
├── tests/                     # Automated Node.js tests
├── docs/                      # Architecture, conventions and maintenance notes
├── .github/                   # GitHub workflows and repository templates
├── package.json               # Local scripts and dependencies
└── README.md
```

Individual game folders may also live at the repository root when their existing
URLs or launcher registry entries depend on those paths. Do not move a game folder
until every reference in `games.json`, HTML, JavaScript, CSS, the service worker,
workflows and saved links has been updated and tested.

## Where files belong

- `assets/css/`: shared launcher stylesheets only.
- `assets/js/`: shared launcher/runtime scripts only.
- `assets/icons/`: app icons, favicons and brand marks.
- `assets/api/`: reusable browser APIs and developer tools.
- `assets/config/`: public client configuration. Never commit private keys,
  service-account files, passwords, or other secrets.
- `assets/lang/`: translation files; keep the existing YAML format.
- `tests/`: automated tests. Keep test filenames descriptive and use the
  existing `.test.cjs` / `.test.mjs` conventions.
- `docs/`: human-readable technical documentation and maintenance guides.
- `.github/workflows/`: GitHub Actions automation.

Keep game-specific images, sounds, data and scripts beside the game that uses them.
Avoid duplicating shared launcher code inside individual games.

## Adding a game

The launcher reads available games from `games.json`. Add an object with a unique
`id` and an `entry` directory containing an `index.html` file:

```json
{
  "id": "my-game",
  "name": "My Game",
  "entry": "my-game",
  "status": "Available"
}
```

Before committing, verify that the entry path exists and that the game works on
desktop and mobile.

## Development

Install dependencies and run the test suite:

```sh
npm install
npm test
```

For local development:

```sh
npm start
```

The launcher is designed for static GitHub Pages hosting. Keep the deployable
website files at the configured publishing root; do not move the site into
`src/` or `public/` unless the deployment workflow is deliberately changed.

## Offline support

The service worker pre-caches the launcher shell, game registry, translations,
manifest and core icons. When changing shell assets, update the cache version and
keep the precache paths synchronized with the real file paths. External CDN and
backend-dependent features still require a connection.

## Change checklist

- Preserve existing URLs and game IDs unless a migration is intentional.
- Update service-worker precache lists when shell files are added, removed or moved.
- Update HTML/CSS/JS references when paths change.
- Keep secrets out of the repository.
- Run `npm test` before merging structural or runtime changes.
- Check GitHub Actions after pushing.
