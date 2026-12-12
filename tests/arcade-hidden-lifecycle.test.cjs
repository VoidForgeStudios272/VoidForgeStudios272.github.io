const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const cases = [
  ["orbit-dodge", /else if\(running&&!raf\)\{raf=requestAnimationFrame\(loop\);\}/],
  ["asteroids", /else if\(mode==="playing"&&!raf\)\{raf=requestAnimationFrame\(loop\);\}/],
  ["invaders", /else if\(mode==="playing"&&!raf\)\{raf=requestAnimationFrame\(loop\);\}/],
  ["pong", /else if\(!raf\)\{last=0;raf=requestAnimationFrame\(frame\);\}/]
];

for (const [game, resumePattern] of cases) {
  test(game + " suspends animation and clears controls when hidden", () => {
    const source = fs.readFileSync(
      path.join(__dirname, "../games", game, "index.html"),
      "utf8"
    );
    assert.match(source, /document\.addEventListener\("visibilitychange",\(\)=>\{clearInputs\(\);/);
    assert.match(source, /cancelAnimationFrame\(raf\);raf=0;/);
    assert.match(source, resumePattern);
    assert.match(source, /window\.addEventListener\("blur",clearInputs\)/);
  });
}
