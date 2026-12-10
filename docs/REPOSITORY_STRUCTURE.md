# Repository structure and maintenance

## Core principles

1. **Keep the website deployable from the repository root.** The root `index.html`
   is the GitHub Pages entry point.
2. **Do not move files just to make the tree look tidy.** Existing paths can be
   referenced by games, bookmarks, manifests, the service worker and external links.
3. **Separate shared code from game code.** Shared launcher code belongs in
   `assets/`; game-specific code stays with its game.
4. **Keep configuration public-safe.** Browser configuration is visible to every
   visitor. Never place server secrets in frontend files.
5. **Make structural changes in small, testable batches.**

## Target layout

| Location | Responsibility |
|---|---|
| `assets/api/` | Reusable browser APIs and tools |
| `assets/config/` | Public client configuration |
| `assets/css/` | Shared stylesheets |
| `assets/icons/` | Icons and brand assets |
| `assets/js/` | Shared launcher JavaScript |
| `assets/lang/` | YAML translations |
| `docs/` | Project documentation |
| `tests/` | Automated tests |
| `.github/workflows/` | CI and deployment |
| Game directories | Game-specific source and assets |

## Safe file-move procedure

Before moving any existing file:

- Search for its path in HTML, CSS, JavaScript, JSON, YAML and workflow files.
- Check `games.json`, service-worker precache lists, manifests and import paths.
- Update every reference in the same change.
- Run `npm test`.
- Verify the GitHub Pages workflow and test the affected game URLs after deployment.

## Naming conventions

- Use lowercase kebab-case for new folder and file names where practical.
- Keep existing filenames unchanged unless all references are migrated.
- Use descriptive names; avoid ambiguous names such as `new.js`, `final2.css`
  or `temp.html`.
- Keep translation keys and game IDs stable because saved user data may depend on them.

## Maintenance commands

```sh
npm test
npm start
```

The root package scripts are the source of truth for available local commands.
