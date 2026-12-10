# VoidForge Games

All game projects live in this directory. Each game keeps its own source, assets,
configuration and optional backend/frontend subprojects together.

The launcher registry is maintained in the root `games.json`. Its `entry`
fields should point to `games/[game-id]`.

Keep shared launcher assets in the root `assets/` directory. When a game needs
to reference those files from its new nested location, account for the additional
directory level (for example, `../../assets/` from a game root page).

Do not put non-game apps or root website infrastructure here.
