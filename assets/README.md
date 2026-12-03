# VoidForge shared assets

Shared platform assets live here. Keep game-specific art, scripts, and styles inside the matching game folder.

| Folder | Contents | Editing guidance |
| --- | --- | --- |
| `api/` | Reusable browser APIs and their documentation | Keep each API self-contained; LuaToJS also has a browser playground |
| `config/` | Firebase browser configuration and a safe example template | Browser config is public; never store service-account keys or private credentials here |
| `css/` | Launcher, Hxcks, and shared arcade styles | Edit `css/launcher.css` for the shared launcher appearance |
| `icons/` | Brand marks, favicons, and fake-site logos | Keep brand assets here; fake-site logos belong in `icons/fake-site-logos/` |
| `js/` | Launcher runtime, arcade bundle, and game-settings bridge | Edit `js/launcher.js` for launcher behavior |

## Conventions

- Use lowercase, descriptive filenames and keep related resources together.
- Prefer paths relative to the owning page or resolve them with `new URL(..., import.meta.url)` in modules.
- When renaming or moving an asset, search the entire repository for its old path and update HTML, CSS, JavaScript, manifests, and service-worker precache entries in the same change.
- Do not move game-specific resources into this shared folder.
- Keep generated output, temporary files, dependencies, and test fixtures out of production asset directories.

## Common entry points

- Shared launcher appearance: `css/launcher.css`
- Launcher behavior: `js/launcher.js`
- Game settings bridge: `js/game-settings.js`
- LuaToJS API and playground: `api/luatojs.js`, `api/playground.html`
- LuaToJS API documentation: `api/README.md`

The root-level `tests/` directory contains automated regression tests; it is intentionally outside the public asset bundle.
