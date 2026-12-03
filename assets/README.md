# VoidForge shared assets

| Folder | Purpose |
| --- | --- |
| `css/` | Launcher styles, Hxcks styles, and shared game themes |
| `js/` | Launcher runtime, arcade bundle, and game-settings bridge |
| `icons/` | VoidForge logos, favicons, and fake-site logos |
| `config/` | Firebase browser configuration and example template |
| `api/` | Reusable browser APIs, including LuaToJS |

## Editing safely

- Edit shared launcher appearance in `css/launcher.css`.
- Edit launcher behavior in `js/launcher.js`.
- Edit the game settings bridge in `js/game-settings.js`.
- Replace branding files in `icons/` while keeping the same filenames, or update every reference when renaming them.
- Keep Firebase client config in `config/`. Never put service-account keys, private API secrets, or admin credentials in browser files.
- Game-specific art, scripts, and styles should remain inside the matching game folder.

## LuaToJS

The converter is available at `api/luatojs.js`. See `api/README.md` for import instructions, methods, supported syntax, and limitations.
