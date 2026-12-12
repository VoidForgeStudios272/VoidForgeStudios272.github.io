const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const cases = [
  ["orbit-dodge", /document\.addEventListener\("visibilitychange",\(\)=>\{clearInputs\(\);last=0;if\(document\.hidden\)\{/, /else if\(running&&!raf\)\{raf=requestAnimationFrame\(loop\);\}/],
  ["asteroids", /document\.addEventListener\("visibilitychange",\(\)=>\{clearInputs\(\);last=0;if\(document\.hidden\)\{/, /else if\(mode==="playing"&&!raf\)\{raf=requestAnimationFrame\(loop\);\}/],
  ["invaders", /document\.addEventListener\("visibilitychange",\(\)=>\{clearInputs\(\);last=0;if\(document\.hidden\)\{/, /else if\(mode==="playing"&&!raf\)\{raf=requestAnimationFrame\(loop\);\}/],
  ["pong", /document\.addEventListener\("visibilitychange",\(\)=>\{clearInputs\(\);if\(document\.hidden\)\{/, /else if\(!raf\)\{last=0;raf=requestAnimationFrame\(frame\);\}/],
  ["flappy", /document\.addEventListener\("visibilitychange",\(\)=>\{if\(document\.hidden\)\{/, /else if\(!raf\)\{last=0;raf=requestAnimationFrame\(tick\);\}/],
  ["tetris", /document\.addEventListener\("visibilitychange",\(\)=>\{if\(document\.hidden\)\{/, /else if\(!raf\)\{last=0;raf=requestAnimationFrame\(tick\);\}/],
  ["breakout", /document\.addEventListener\("visibilitychange",\(\)=>\{if\(document\.hidden\)\{/, /else if\(!raf\)\{last=0;raf=requestAnimationFrame\(step\);\}/]
];

for (const [game, hiddenPattern, resumePattern] of cases) {
  test(game + " suspends animation while hidden and resumes safely", () => {
    const source = fs.readFileSync(
      path.join(__dirname, "../games", game, "index.html"),
      "utf8"
    );
    assert.match(source, hiddenPattern);
    assert.match(source, /cancelAnimationFrame\(raf\);raf=0;/);
    assert.match(source, resumePattern);
    if (["orbit-dodge", "asteroids", "invaders", "pong"].includes(game)) {
      assert.match(source, /window\.addEventListener\("blur",clearInputs\)/);
    }
  });
}
