const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const source = fs.readFileSync(
  path.resolve(__dirname, "../games/multiplayer-snake/server.js"),
  "utf8"
);

test("multiplayer Snake runs on a bounded fixed-rate server loop", () => {
  assert.match(source, /1000 \/ CONFIG\.TICK_RATE/);
  assert.match(source, /let gameLoopTimer = null/);
  assert.match(source, /clearTimeout\(gameLoopTimer\)/);
  assert.match(source, /process\.on\("SIGTERM"/);
  assert.doesNotMatch(source, /setImmediate\(gameLoop\)/);
});

test("multiplayer Snake limits incoming input traffic and payload size", () => {
  assert.match(source, /maxHttpBufferSize: 16 \* 1024/);
  assert.match(source, /now - snake\.lastInputAt < 30/);
  assert.match(source, /snake\.queueDirection\(payload\.direction\)/);
});

test("multiplayer Snake server does not expose its project directory as static files", () => {
  assert.doesNotMatch(source, /express\.static\(__dirname\)/);
  assert.match(source, /VoidForge Snake Arena server is online/);
});

test("multiplayer Snake loads Socket.IO separately from its settings listener", () => {
  const html = fs.readFileSync(
    path.resolve(__dirname, "../games/multiplayer-snake/index.html"),
    "utf8"
  );
  assert.match(html, /<script src="https:\/\/cdn\.socket\.io\/4\.8\.1\/socket\.io\.min\.js"><\/script>/);
  assert.match(html, /window\.addEventListener\("voidforge:game-settings-change"/);
  assert.match(html, /settings\.cameraZoom/);
  assert.match(html, /settings\.interpolationMs/);
  assert.doesNotMatch(html, /<script src="[^"]+">window\.addEventListener/);
});

test("multiplayer Snake creates its configured bots before the game loop starts", () => {
  const startup = source.indexOf("const game = new SnakeGame();");
  const createBots = source.indexOf("game.createBots();", startup);
  const loop = source.indexOf("gameLoop();", startup);
  assert.ok(startup >= 0);
  assert.ok(createBots > startup && createBots < loop);
});

test("multiplayer Snake allows the Pages origin for Socket.IO polling fallback", () => {
  assert.match(source, /process\.env\.CORS_ORIGINS \|\| "https:\/\/voidforgestudios272\.github\.io"/);
  assert.match(source, /cors: \{/);
  assert.match(source, /origin: allowedOrigins/);
  assert.match(source, /methods: \["GET", "POST"\]/);
});
