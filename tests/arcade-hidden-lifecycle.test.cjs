const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

for (const game of ["orbit-dodge", "asteroids"]) {
  test(game + " pauses its animation loop and clears controls while hidden", () => {
    const source = fs.readFileSync(
      path.join(__dirname, "../games", game, "index.html"),
      "utf8"
    );
    assert.match(source, /document\.addEventListener\("visibilitychange",\(\)=>\{clearInputs\(\);last=0;if\(document\.hidden\)\{/);
    assert.match(source, /cancelAnimationFrame\(raf\);raf=0;/);
    assert.match(source, /else if\(running&&!raf\)\{raf=requestAnimationFrame\(loop\);\}/);
    assert.match(source, /window\.addEventListener\("blur",clearInputs\)/);
  });
}
