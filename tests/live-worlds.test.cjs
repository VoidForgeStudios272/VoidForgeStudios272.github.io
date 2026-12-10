const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(ROOT, file), "utf8");

test("Live Worlds points to a dedicated Firebase rules file and project", () => {
  const config = JSON.parse(read("firebase.live-worlds.json"));
  assert.equal(config.firestore.rules, "games/live-worlds/firestore.rules");
  assert.match(read("assets/config/live-worlds-firebase-config.js"), /projectId:\s*"liveworlds-73cf6"/);
});

test("Live Worlds signaling rules require authenticated room participants", () => {
  const rules = read("games/live-worlds/firestore.rules");
  assert.match(rules, /match \/liveWorldRooms\/\{roomId\}/);
  assert.match(rules, /allow list: if false/);
  assert.match(rules, /allow create: if isHost\(roomId\) && validCandidate\(\)/);
  assert.match(rules, /allow create: if isGuest\(roomId\) && validCandidate\(\)/);
  assert.match(rules, /request\.resource\.data\.guestUid == request\.auth\.uid/);
});

test("Live Worlds uses stronger room codes and buffers ICE candidates until signaling docs exist", () => {
  const game = read("games/live-worlds/live-worlds.js");
  const page = read("games/live-worlds/index.html");
  assert.match(game, /crypto\.getRandomValues/);
  assert.match(game, /roomId=createRoomCode\(\)/);
  assert.match(game, /roomReady/);
  assert.match(game, /pendingCandidates/);
  assert.match(game, /await flushCandidates\(\)/);
  assert.match(game, /A-HJ-NP-Z2-9/);
  assert.match(page, /maxlength="8"/);
  assert.doesNotMatch(page, /maximum-scale=1|user-scalable=no/);
});


test("Live Worlds rejects malformed remote player state and bounds chat history", () => {
  const game = read("games/live-worlds/live-worlds.js");
  assert.match(game, /Number\.isFinite\(p\.x\)/);
  assert.match(game, /Math\.abs\(p\.x\)<=42/);
  assert.match(game, /while\(ui\.feed\.children\.length>100\)/);
  assert.match(game, /Date\.now\(\)-lastChatAt<700/);
});

test("Live Worlds prevents duplicate room actions and cleans up failed connections", () => {
  const game = read("games/live-worlds/live-worlds.js");
  assert.match(game, /if\(connectionBusy\)return/);
  assert.match(game, /await leaveGame\(\)/);
  assert.match(game, /const oldPeer=peer,oldRoom=roomRef/);
  assert.match(game, /if\(document\.hidden\)/);
});
