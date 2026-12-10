# LuaToJS API

LuaToJS is a dependency-free browser ES module that transpiles a practical Lua subset to JavaScript. It is not a Lua virtual machine and does not execute generated code.

## Browser playground

Open [playground.html](./playground.html) on the deployed site to edit Lua, convert it, inspect errors, load examples, and copy the generated JavaScript.

## Import

```js
import { LuaToJS } from "./luatojs.js";

const result = LuaToJS.convert('local score = 10\nprint(score)');
console.log(result.code, result.warnings);
```

## API

- `LuaToJS.convert(source, options?)` returns `{ code, warnings, features }`.
- `LuaToJS.transpile(source, options?)` returns generated JavaScript.
- `LuaToJS.tokenize(source)` returns source tokens with line and column positions.
- `LuaToJS.version` exposes the converter version (`1.2.0`).
- Pass `{ runtime: false }` to omit the compatibility prelude.

## Supported subset

Local and global assignments, functions and method definitions/calls, tables and indexing, if/elseif/else, while, repeat/until, numeric and generic for loops, do/end, return, break, comments, strings, numbers, booleans, nil, and common arithmetic/comparison/logical operators.

The compatibility prelude includes basic helpers for Lua truthiness, tables, pairs/ipairs, print, type, tostring, tonumber, assert, error, and small math/string/table surfaces.

The compatibility prelude also includes improved negative-index handling for `string.sub`, stricter `tonumber` parsing, Lua-style positive integer table indexing, sequence-aware table length, `table.pack`/`table.unpack`, `pcall`, `xpcall`, `select`, `next`, `rawget`, `rawset`, and additional string helpers. This remains a practical subset rather than a full Lua runtime.\n\n## Limitations and safety

This is not a complete Lua implementation. Coroutines, metatables, the complete Lua standard library, full multiple-return semantics, and exact Lua table/metamethod behavior are not implemented. Review generated JavaScript before using it. Never execute untrusted generated code with elevated privileges.

## Tests

Run the regression suite from the repository root with:

```sh
npm test
```
