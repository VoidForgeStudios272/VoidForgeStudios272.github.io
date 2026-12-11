const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(ROOT, file), "utf8");

test("2048 spawns into every empty cell and persists a valid run", () => {
  const html = read("games/2048/index.html");
  assert.match(html, /function spawn\(\)/);
  assert.match(html, /if\(!v\)empty\.push\(i\)/);
  assert.match(html, /voidforge-2048-v2/);
  assert.match(html, /function canMove\(\)/);
  assert.match(html, /keepPlaying/);
});

test("Pong has bounded match flow, responsive timing and pause controls", () => {
  const html = read("games/pong/index.html");
  assert.match(html, /scoreA>=7/);
  assert.match(html, /scoreB>=7/);
  assert.match(html, /Math\.min\(\(time-last\|\|16\.67\)\/16\.67,1\.5\)/);
  assert.match(html, /visibilitychange/);
  assert.match(html, /id="pause"/);
});

test("Breakout has lives, a win condition and no forced page reload", () => {
  const html = read("games/breakout/index.html");
  assert.match(html, /let paddle=300/);
  assert.match(html, /lives<=0/);
  assert.match(html, /remaining===0/);
  assert.match(html, /Math\.min\(\(t-last\|\|16\.67\)\/16\.67,1\.5\)/);
  assert.doesNotMatch(html, /location\.reload\(|alert\(/);
});

test("Flappy has a restart state and saves the best score", () => {
  const html = read("games/flappy/index.html");
  assert.match(html, /mode==="over"/);
  assert.match(html, /voidforge-flappy-best/);
  assert.match(html, /function end\(\)/);
  assert.doesNotMatch(html, /location\.reload\(/);
});

test("Tetris uses a seven-piece bag and a real top-out state", () => {
  const html = read("games/tetris/index.html");
  assert.match(html, /shapes=\[\[\[1,1,1,1\]\]/);
  assert.match(html, /function refillBag\(\)/);
  assert.match(html, /mode="over"/);
  assert.match(html, /function hardDrop\(\)/);
  assert.match(html, /function togglePause\(\)/);
});

test("Among Us verifies the local role through the authenticated socket", () => {
  const lobby = read("games/among-us/frontend/src/game/scenes/Lobby.js");
  const events = read("games/among-us/backend/src/events/gameEvents.js");
  assert.match(lobby, /async handleStartGame/);
  assert.match(lobby, /const lobbyReady = await this.readyPromise/);
  assert.match(lobby, /!lobbyReady \|\| !this.player/);
  assert.match(lobby, /requestPlayerRole\(roomId, playerId\)/);
  assert.match(lobby, /socket\.emit\('game:role:request'/);
  assert.match(lobby, /typeof result\.isImposter !== 'boolean'/);
  assert.match(lobby, /isImposter \}\)/);
  assert.match(events, /requestedId !== playerId/);
  assert.match(events, /!room\?\.started/);
  assert.match(events, /socket\.emit\("game:role"/);
  assert.match(events, /socket\.on\("game:role:request", playerRoleRequest\)/);
  assert.doesNotMatch(lobby, /removeAllListeners\('start-game'\)/);
  assert.doesNotMatch(lobby, /data\.isImposter = fetch/);
});

test("Among Us public room APIs never disclose the impostor ID or private votes", () => {
  const api = read("games/among-us/backend/src/routes/api.js");
  assert.doesNotMatch(api, /router\.get\(["']\/isImposter/);
  assert.match(api, /function serializeRoom/);
  assert.ok(api.includes("Object.values(room.players || {})"));
  assert.doesNotMatch(api, /room\.imposter/);
  assert.doesNotMatch(api, /isImposter/);
  assert.doesNotMatch(api, /room\.currentMeeting\.votes/);
});

test("Among Us meeting timers are isolated by room and votes require living players", () => {
  const manager = read("games/among-us/backend/src/managers/rooms.manager.js");
  assert.match(manager, /const meetingTimeouts = new Map\(\)/);
  assert.match(manager, /meetingTimeouts\.set\(roomId, timeout\)/);
  assert.match(manager, /meetingTimeouts\.delete\(roomId\)/);
  assert.match(manager, /if \(!voter \|\| !voter\.isAlive\) return null/);
  assert.match(manager, /alivePlayers\.every\(player =>/);
});

test("Among Us kill events validate the imposter and server-side distance", () => {
  const events = read("games/among-us/backend/src/events/gameEvents.js");
  assert.match(events, /room\.imposter !== killerId/);
  assert.match(events, /if \(!killer\?\.isAlive \|\| !target\?\.isAlive\) return/);
  assert.match(events, /if \(distance > 60\) return/);
  assert.match(events, /x: coordinates\[2\]/);
});

test("Among Us meeting end requires the caller or host unless server-triggered", () => {
  const events = read("games/among-us/backend/src/events/gameEvents.js");
  const app = read("games/among-us/frontend/src/App.jsx");
  assert.match(events, /systemTriggered = false/);
  assert.match(events, /!systemTriggered && \(!data\.callerId/);
  assert.match(events, /meetingEnd\(\{ roomId: data\.roomId \}, true\)/);
  assert.match(app, /callerId: sessionStorage\.getItem\('playerId'\)/);
});

test("Among Us server actions are bound to the connected socket identity", () => {
  const events = read("games/among-us/backend/src/events/gameEvents.js");
  const rooms = read("games/among-us/backend/src/events/roomEvents.js");
  const mapping = read("games/among-us/backend/src/socketPlayers.js");
  assert.match(mapping, /new Map\(\)/);
  assert.match(rooms, /socketToPlayerId\.set\(socket\.id/);
  assert.match(rooms, /socketToPlayerId\.get\(socket\.id\)/);
  assert.match(events, /requestedId !== playerId/);
  assert.match(events, /socketToPlayerId\.get\(socket\.id\) !== killerId/);
  assert.match(events, /String\(data\.callerId \|\| ""\) !== socketPlayerId/);
});

test("Among Us stores the server-issued socket player ID before room actions", () => {
  const menu = read("games/among-us/frontend/src/pages/Menu.jsx");
  const rooms = read("games/among-us/backend/src/events/roomEvents.js");
  assert.match(menu, /sessionStorage\.setItem\('playerId', String\(data\.playerId\)\)/);
  assert.match(rooms, /const playerId = String\(socket\.id\)/);
  assert.match(rooms, /String\(data\.playerId\) !== registeredId/);
  assert.match(rooms, /requesterId !== room\.host\?\.id/);
});

test("Among Us voting reads the current player ID when the vote is submitted", () => {
  const tile = read("games/among-us/frontend/src/components/MeetingTile.jsx");
  assert.match(tile, /const callerId = sessionStorage\.getItem\('playerId'\)/);
  assert.match(tile, /VoteCallBack\(\{callerId, votedForId: player\.id\}\)/);
  assert.doesNotMatch(tile, /const localPlayerId = sessionStorage/);
});
