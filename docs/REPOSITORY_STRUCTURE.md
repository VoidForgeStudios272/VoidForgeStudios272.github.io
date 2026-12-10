# Repository structure and maintenance

## Core principles

1. **Keep the website deployable from the repository root.** The root `index.html`
   is the GitHub Pages entry point.
2. **Keep all game projects together.** Game folders belong under `games/`.
3. **Separate shared code from game code.** Shared launcher code belongs in
   `assets/`; game-specific code stays in its own `games/[game-id]/` folder.
4. **Keep configuration public-safe.** Browser configuration is visible to every
   visitor. Never place server secrets in frontend files.
5. **Preserve game IDs.** Saved progress and launcher references may depend on them.
6. **Keep the root clean.** Legacy game routes are handled by the root `404.html` fallback.

## Current layout

| Location | Responsibility |
|---|---|
| `index.html`, `games.json` | Launcher entry point and game registry |
| `games/` | All game projects, including their assets and optional backends |
| `manifest.webmanifest`, `sw.js` | PWA metadata and offline caching |
| `assets/api/` | Reusable browser APIs and tools |
| `assets/config/` | Public client configuration |
| `assets/css/` | Shared stylesheets |
| `assets/icons/` | Icons and brand assets |
| `assets/js/` | Shared launcher JavaScript |
| `assets/lang/` | YAML translations |
| `docs/` | Project documentation and setup guides |
| `tests/` | Automated tests |
| `.github/workflows/` | CI and deployment |
| `Apps/`, `apps/` | Existing non-game app areas; paths are case-sensitive |
| `server.js`, `package.json` | Optional local/backend server and root scripts |

## Adding a game

1. Create `games/[game-id]/`.
2. Put its entry page at `games/[game-id]/index.html`.
3. Keep game-specific assets in that folder.
4. Add a registry entry to `games.json` with `"entry": "games/[game-id]"`.
5. Add or update tests that validate the entry path.

## Safe file-move procedure

Before moving or renaming a game:

- Update `games.json`, HTML links and launcher shortcuts.
- Check relative references to shared files in `assets/`.
- Update service-worker entries, CI workflows, backend deployment roots and Firebase config paths.
- Update tests and documentation.
- Run `npm test` and verify the affected game URLs after deployment.

## Naming conventions

- Use lowercase kebab-case for new game IDs and folder names.
- Keep existing IDs stable even when a game's display name changes.
- Use descriptive filenames; avoid ambiguous names such as `new.js`, `final2.css`
  or `temp.html`.
- Do not merge `Apps/` and `apps/`; GitHub Pages paths are case-sensitive.

## Maintenance commands

```sh
npm test
npm start
```
