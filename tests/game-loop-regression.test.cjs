const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(ROOT, file), "utf8");

test("shared arcade games pause in the background and clean up their timers", () => {
  const source = read("assets/js/arcade-pack.js");
  assert.match(source, /function clearGameTimers\(\)/);
  assert.match(source, /visibilitychange/);
  assert.match(source, /Paused while this game was in the background/);
  assert.match(source, /pagehide/);
});

for (const game of ["neon-racer", "forge-defense", "skybound", "last-light", "arena-clash"]) {
  test(game + " cancels duplicate loops and disposes run resources", () => {
    const html = read("games/" + game + "/index.html");
    assert.match(html, /rafId=0/);
    assert.match(html, /cancelAnimationFrame\(rafId\)/);
    assert.match(html, /rafId=requestAnimationFrame\(loop\)/);
    assert.match(html, /document\.hidden/);
    assert.match(html, /function clear\(list\).*item\?\.mesh/s);
    assert.match(html, /postFX\.dispose/);
  });
}

test("VoidForge animation bridge returns cancellable IDs and pauses hidden tabs", () => {
  const bridge = read("assets/js/game-settings.js");
  assert.match(bridge, /const gameFrames = new Map\(\)/);
  assert.match(bridge, /return id;/);
  assert.match(bridge, /callback\.call\(window, timestamp\)/);
  assert.match(bridge, /window\.cancelAnimationFrame = id =>/);
  assert.match(bridge, /document\.hidden \|\| \(current\.pauseOnBlur/);
  assert.match(bridge, /nativeCancelRAF\(gameFrames\.get\(id\)\)/);
});

for (const game of ["squid-game", "crystal-caverns", "skyline-sprint"]) {
  test(game + " pauses gameplay updates while the tab is hidden", () => {
    const html = read("games/" + game + "/index.html");
    assert.match(html, /if\(document\.hidden\)\{/);
    assert.match(html, /raf=requestAnimationFrame\(loop\);return;/);
  });
}

test("Among Us 3D freeplay pauses rendering and simulation while hidden", () => {
  const html = read("games/among-us/js/game3d.js");
  assert.match(html, /if\(document\.hidden\)\{clock\.getDelta\(\);return;\}/);
});
test("SkyForge Multiplayer pauses local simulation and state sends while hidden", () => {
  const html = read("games/keyboardescape/index.html");
  assert.match(html, /if\(document\.hidden\)\{clock\.getDelta\(\);return;\}/);
});
test("multiplayer Snake skips canvas rendering while hidden", () => {
  const html = read("games/multiplayer-snake/index.html");
  assert.match(html, /if \(!document\.hidden\) render\(\)/);
  assert.match(html, /!state\.id \|\| document\.hidden/);
});

test("Breakout skips drawing while the tab is hidden", () => {
  const html = read("games/breakout/index.html");
  assert.match(html, /if\(document\.hidden\)\{last=t;return\}/);
});
