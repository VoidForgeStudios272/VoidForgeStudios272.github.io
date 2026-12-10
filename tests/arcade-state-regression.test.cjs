const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(ROOT, file), "utf8");

test("Memory uses explicit DOM references and has a clean restart", () => {
  const html = read("games/memory/index.html");
  assert.match(html, /const grid=document\.getElementById\("g"\)/);
  assert.match(html, /restart\.addEventListener\("click",reset\)/);
  assert.match(html, /matched===cards\.length/);
  assert.doesNotMatch(html, /g\.innerHTML/);
});

test("Orbit Dodge cancels old animation loops and handles blocked storage", () => {
  const html = read("games/orbit-dodge/index.html");
  assert.match(html, /cancelAnimationFrame\(raf\)/);
  assert.match(html, /try\{localStorage\.setItem\("orbitBest"/);
  assert.match(html, /if\(!running\)return/);
});

for (const game of ["asteroids", "invaders"]) {
  test(game + " has score, lives, restart and a bounded animation lifecycle", () => {
    const html = read("games/" + game + "/index.html");
    assert.match(html, /id="score"/);
    assert.match(html, /id="lives"/);
    assert.match(html, /id="restart"/);
    assert.match(html, /function reset\(\)/);
    assert.match(html, /cancelAnimationFrame\(raf\)/);
    assert.match(html, /visibilitychange/);
  });
}

test("Tile Shift pauses its elapsed-time clock while hidden", () => {
  const html = read("games/tile-shift/index.html");
  assert.match(html, /function startTimer\(\)/);
  assert.match(html, /visibilitychange/);
  assert.match(html, /else if\(started&&!solved\(\)\)startTimer\(\)/);
});

test("Reaction Rush cancels active countdowns when hidden", () => {
  const html = read("games/reaction-rush/index.html");
  assert.match(html, /visibilitychange/);
  assert.match(html, /clearTimeout\(timeout\)/);
  assert.match(html, /phase='idle'/);
});

test("Minesweeper protects the first revealed cell and clamps board settings", () => {
  const html = read("games/minesweeper/index.html");
  assert.match(html, /firstMove=true/);
  assert.match(html, /if\(firstMove\)/);
  assert.match(html, /mines\.delete\(i\)/);
  assert.match(html, /Math\.max\(5,Math\.min\(18/);
  assert.match(html, /Math\.floor\(gridSize\*gridSize\*\.4\)/);
});
