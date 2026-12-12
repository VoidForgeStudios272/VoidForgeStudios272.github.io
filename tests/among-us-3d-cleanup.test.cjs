const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

test("Among Us 3D exit releases post-processing and input resources", () => {
  const source = fs.readFileSync(
    path.join(__dirname, "../games/among-us/js/game3d.js"),
    "utf8"
  );
  const closeStart = source.indexOf("const close=()=>");
  const closeEnd = source.indexOf("};", closeStart);
  assert.ok(closeStart >= 0, "close handler exists");
  assert.ok(closeEnd > closeStart, "close handler is complete");
  const closeHandler = source.slice(closeStart, closeEnd + 2);
  assert.match(closeHandler, /cancelAnimationFrame\(raf\)/);
  assert.match(closeHandler, /keys\.clear\(\)/);
  assert.match(closeHandler, /touch\.clear\(\)/);
  assert.match(closeHandler, /ro\.disconnect\(\)/);
  assert.match(closeHandler, /postFX\.dispose\(\)/);
  assert.match(closeHandler, /renderer\.dispose\(\)/);
  assert.match(closeHandler, /removeEventListener\("visibilitychange",onVisibilityChange\)/);
  assert.match(source, /if\(document\.hidden\)\{cancelAnimationFrame\(raf\);raf=0;keys\.clear\(\);touch\.clear\(\);\}/);
});
