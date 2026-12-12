const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const games = ["skybound", "neon-racer", "last-light", "arena-clash", "forge-defense"];

for (const game of games) {
  test(game + " stops its 3D animation loop while hidden", () => {
    const source = fs.readFileSync(
      path.join(__dirname, "../games", game, "index.html"),
      "utf8"
    );
    assert.match(source, /if\(rafId\)cancelAnimationFrame\(rafId\);rafId=0;/);
    assert.match(source, /else if\(running&&!rafId\)\{last=0;rafId=requestAnimationFrame\(loop\);\}/);
    assert.match(source, /Object\.keys\(keys\)\.forEach\(k=>keys\[k\]=false\)/);
  });
}
