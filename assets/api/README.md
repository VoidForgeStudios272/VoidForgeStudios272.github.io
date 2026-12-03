# LuaToJS API

Import the browser ES module:

```js
import { LuaToJS } from "./assets/api/luatojs.js";
const result = LuaToJS.convert('local score = 10\\nprint(score)');
console.log(result.code, result.warnings);
```

Methods: `convert(source, options?)` returns `{code,warnings,features}`; `transpile(source, options?)` returns JavaScript text; `tokenize(source)` exposes tokens. Use `{runtime:false}` to omit the compatibility prelude.

Supported Lua subset: locals, assignments, functions, tables, indexing, calls, if/elseif/else, while, repeat/until, numeric/generic for, do/end, return, break, comments, strings, numbers, booleans, nil, and common operators. It is not a full Lua VM. Review output before executing it and never execute untrusted output with elevated privileges.
