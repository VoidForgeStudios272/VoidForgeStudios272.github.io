# Blockcraft translations

The language packs used by Blockcraft live in this folder:

- `en.yml` — English (fallback and reference language)
- `de.yml` — German
- `fr.yml` — French
- `es.yml` — Spanish

## Coverage

The dictionaries cover the launcher menus inside Blockcraft, account forms, world selection and generation, settings, shader controls, PC and touch help, multiplayer, chat, loading and error messages, survival status text, and item names.

## Adding or editing translations

1. Keep the same keys in all four files.
2. Keep each entry as a single quoted YAML string: `key: "Translated text"`.
3. Use the existing snake_case key names. Do not translate keys.
4. Escape embedded double quotes using YAML/JSON double-quote escaping.
5. For a new locale, add its YAML file, add its language code to the selector and language loader in `minecraft/index.html`, and add it to the service-worker shell cache in `sw.js`.
6. After editing a language pack, update the service-worker cache version so installed clients refresh the cached dictionaries.

The in-game language selector saves the player's choice in local settings and applies translations immediately.
