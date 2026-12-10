const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(ROOT, file), "utf8");

test("Memory uses explicit DOM references and has a clean restart", () => {
  const html = read("memory/index.html");
  assert.match(html, /const grid=document\.getElementById\("g"\)/);
  assert.match(html, /restart\.addEventListener\("click",reset\)/);
  assert.match(html, /matched===cards\.length/);
  assert.doesNotMatch(html, /g\.innerHTML/);
});

test("Orbit Dodge cancels old animation loops and handles blocked storage", () => {
  const html = read("orbit-dodge/index.html");
  assert.match(html, /cancelAnimationFrame\(raf\)/);
  assert.match(html, /try\{localStorage\.setItem\("orbitBest"/);
  assert.match(html, /if\(!running\)return/);
});

for (const game of ["asteroids", "invaders"]) {
  test(game + " has score, lives, restart and a bounded animation lifecycle", () => {
    const html = read(game + "/index.html");
    assert.match(html, /id="score"/);
    assert.match(html, /id="lives"/);
    assert.match(html, /id="restart"/);
    assert.match(html, /function reset\(\)/);
    assert.match(html, /cancelAnimationFrame\(raf\)/);
    assert.match(html, /visibilitychange/);
  });
}
