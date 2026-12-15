const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const ROOT = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(ROOT, file), "utf8");

function getDateKeysInTimezone(timezone, instant) {
  const helper = path.join(ROOT, "assets/js/mission-calendar.js");
  const source = `const { getDateKeys } = require(${JSON.stringify(helper)});\nprocess.stdout.write(JSON.stringify(getDateKeys(new Date(${JSON.stringify(instant)}))));`;
  const result = spawnSync(process.execPath, ["-e", source], {
    encoding: "utf8",
    env: { ...process.env, TZ: timezone }
  });

  assert.equal(result.status, 0, result.stderr || "Mission calendar subprocess failed");
  return JSON.parse(result.stdout);
}

test("mission dates use local calendar boundaries, including Berlin midnight and Monday reset", () => {
  assert.deepEqual(
    getDateKeysInTimezone("Europe/Berlin", "2026-12-07T23:30:00.000Z"),
    { dailyDate: "2026-12-08", weekDate: "2026-12-07" }
  );
  assert.deepEqual(
    getDateKeysInTimezone("Europe/Berlin", "2026-12-06T22:30:00.000Z"),
    { dailyDate: "2026-12-06", weekDate: "2026-11-30" }
  );
});

test("mission and game pages load the shared calendar helper", () => {
  assert.match(read("missions.html"), /src="assets\/js\/mission-calendar\.js"/);
  assert.match(read("games/neon-rift/index.html"), /src="\.\.\/assets\/js\/mission-calendar\.js"/);
});

test("daily and weekly claim state rolls over while the Missions page remains open", () => {
  const html = read("missions.html");
  assert.match(html, /state\.dailyDate!==dailyDate\)\{state\.dailyDate=dailyDate;state\.dailyClaimed=false;changed=true\}/);
  assert.match(html, /state\.weekDate!==weekDate\)\{state\.weekDate=weekDate;state\.weeklyClaimed=false;changed=true\}/);
});

test("Neon Rift only spawns one boss per fifth wave and reports this run's clears", () => {
  const html = read("games/neon-rift/index.html");
  assert.match(html, /function shouldSpawnBoss\(currentWave,lastBossWave\)\{return currentWave%5===0&&lastBossWave!==currentWave\}/);
  assert.match(html, /if\(shouldSpawnBoss\(wave,bossWave\)\)\{addEnemy\(true\);bossWave=wave\}/);
  assert.doesNotMatch(html, /bossSpawned/);
  assert.match(html, /runKills\+\+/);
  assert.match(html, /Drones cleared this run: '\+runKills/);
});

test("Missions page uses the shared calendar API and never calls undefined day or monday helpers", () => {
  const html = read("missions.html");
  assert.match(html, /calendar\.getDateKeys\(\)/);
  assert.doesNotMatch(html, /\b(?:day|monday)\(\)/);
  assert.match(html, /addEventListener\('click',\(\)=>claim\('daily'\)\)/);
  assert.match(html, /addEventListener\('click',\(\)=>claim\('weekly'\)\)/);
  assert.match(html, /state\.xp=number\(state\.xp\)\+amount/);
});

test("launcher records every game launch for cross-game daily and weekly missions", () => {
  const launcher = read("assets/js/launcher.js");
  const index = read("index.html");
  const missions = read("missions.html");
  assert.match(index, /src="assets\/js\/mission-calendar\.js"><\/script>/);
  assert.match(launcher, /stats\.gameLaunches = Math\.max\(0, Number\(stats\.gameLaunches\) \|\| 0\) \+ 1/);
  assert.match(launcher, /stats\.weekGameLaunches = Math\.max\(0, Number\(stats\.weekGameLaunches\) \|\| 0\) \+ 1/);
  assert.match(missions, /field:'gameLaunches',goal:2/);
  assert.match(missions, /field:'weekGameLaunches',goal:10/);
});

test("achievement engine unlocks profile-aware milestones from game launches and mission claims", () => {
  const engine = read("assets/js/achievements.js");
  const page = read("achievements.html");
  const index = read("index.html");
  const missions = read("missions.html");
  assert.match(index, /src="assets\/js\/achievements\.js"><\/script>/);
  assert.match(index, /href="achievements\.html"/);
  assert.match(engine, /root\.VoidForgeAchievements=/);
  assert.match(engine, /s\.launches\+\+/);
  assert.match(engine, /uniqueGames\.length>=5/);
  assert.match(engine, /xp>=1000/);
  assert.match(engine, /dailyClaims>=1/);
  assert.match(engine, /weeklyClaims>=1/);
  assert.match(page, /data-filter="unlocked"/);
  assert.match(page, /data-filter="locked"/);
  assert.match(missions, /voidforge:mission-claimed/);
});
