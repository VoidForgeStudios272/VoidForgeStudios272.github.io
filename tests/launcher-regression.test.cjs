const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(ROOT, file), "utf8");

test("every registered game has a unique ID and a real entry page", () => {
  const games = JSON.parse(read("games.json"));
  const ids = games.map(game => String(game.id));
  const entries = games.map(game => String(game.entry || "").replace(/^\.?\//, "").replace(/\/$/, ""));

  assert.ok(games.length > 0, "The game registry should not be empty");
  assert.equal(new Set(ids).size, ids.length, "Game IDs must be unique");
  assert.equal(new Set(entries).size, entries.length, "Game entry folders must be unique");

  for (const [index, game] of games.entries()) {
    assert.ok(game.id && game.name && entries[index], `Game entry ${index + 1} needs an ID, name and entry folder`);
    assert.ok(!entries[index].split("/").includes(".."), `Unsafe game entry: ${game.entry}`);
    assert.ok(
      fs.existsSync(path.join(ROOT, entries[index], "index.html")),
      `Missing game entry page for ${game.name}: ${entries[index]}/index.html`
    );

    const image = game.image || game.thumbnail || game.icon;
    if (image && !/^(?:https?:|data:|blob:|#)/i.test(String(image))) {
      const url = new URL(String(image), "https://voidforge.invalid/");
      const relativePath = decodeURIComponent(url.pathname.replace(/^\/+/, ""));
      assert.ok(
        fs.existsSync(path.join(ROOT, relativePath)),
        `Missing game image for ${game.name}: ${image}`
      );
    }
  }
});

test("the retired Crosshair setting is no longer exposed or restored", () => {
  const launcher = read("assets/js/launcher.js");
  const bridge = read("assets/js/game-settings.js");

  assert.doesNotMatch(launcher, /crosshairStyle\s*:/);
  assert.doesNotMatch(launcher, /\["crosshairStyle"/);
  assert.doesNotMatch(launcher, /Crosshair appearance/i);
  assert.match(launcher, /delete settings\.crosshairStyle/);
  assert.doesNotMatch(bridge, /vfCrosshair|crosshairStyle/);
});


test("project support link points to the canonical VoidForge repository", () => {
  const html = read("index.html");
  assert.ok(html.includes('href="https://github.com/VoidForgeStudios272/VoidForgeStudios272.github.io"'));
  assert.equal(html.includes('href="https://github.com/VoidForgeStudios/VoidForgeStudios.github.io"'), false);
});


test("Player Hub syncs admin-issued coins and titles from the protected reward record", () => {
  const player = read("player.html");
  assert.ok(player.includes('doc(db,"playerRewards",user.uid)'));
  assert.ok(player.includes("function mergeAdminRewards"));
  assert.ok(player.includes("function watchAdminRewards"));
  assert.ok(player.includes("voidforgeAdminRewardTitlesV1:"));
  assert.ok(player.includes("!previousAdminTitles.includes(id)"));
  assert.equal(player.split("await syncAdminRewardsFromCloud()").length - 1, 3);
});


test("player vault rules accept the profile badge field used by Player Hub", () => {
  const rules = read("firestore.rules");
  assert.match(rules, /'equippedBadge'/);
  assert.match(rules, /request\.resource\.data\.equippedBadge is string/);
  assert.match(rules, /request\.resource\.data\.equippedBadge\.size\(\) <= 80/);
});


test("launcher game cards do not show noisy availability badges", () => {
  const launcher = read("assets/js/launcher.js");
  assert.doesNotMatch(launcher, /"game-status"\s*,\s*status/);
  assert.doesNotMatch(launcher, /const status\s*=\s*game\.status/);
});

test("new 3D games include their expected controls and objectives", () => {
  const runner = read("games/skyline-sprint/index.html");
  const cavern = read("games/crystal-caverns/index.html");

  assert.match(runner, /data-move/);
  assert.match(runner, /function project\(/);
  assert.match(runner, /vf-skyline-best/);

  assert.match(cavern, /data-key/);
  assert.match(cavern, /collected===8/);
  assert.match(cavern, /\[\[4,1\],\[6,2\],\[3,4\],\[7,5\],\[8,8\],\[10,9\],\[1,10\],\[9,12\]\]/);
});


test("launcher appearance settings expose validated, persistent design controls", () => {
  const launcher = read("assets/js/launcher.js");
  const styles = read("assets/css/clean-design-system.css");
  assert.match(launcher, /launcherAccent:"violet"/);
  assert.match(launcher, /cardDensity:"comfortable"/);
  assert.match(launcher, /backgroundGlow:true/);
  assert.match(launcher, /cardCorners:"rounded"/);
  assert.match(launcher, /reduceLauncherMotion:false/);
  assert.match(launcher, /cardCorners:\["sharp","rounded","soft"\]/);
  assert.match(launcher, /vf-reduce-motion/);
  assert.match(launcher, /title:"Launcher Appearance"/);
  assert.match(launcher, /launcherAccent:\["violet","blue","cyan","pink","green"\]/);
  assert.match(launcher, /cardDensity:\["compact","comfortable","spacious"\]/);
  assert.match(launcher, /root\.dataset\.vfCardDensity/);
  assert.match(launcher, /vf-background-glow/);
  assert.match(styles, /data-vf-card-density="compact"/);
  assert.match(styles, /data-vf-card-density="spacious"/);
  assert.match(styles, /data-vf-card-corners="soft"/);
});


test("Studio settings can be exported and safely restored from a validated backup", () => {
  const launcher = read("assets/js/launcher.js");
  const styles = read("assets/css/clean-design-system.css");
  assert.match(launcher, /voidforge-studio-settings/);
  assert.match(launcher, /Download settings backup/);
  assert.match(launcher, /Import settings backup/);
  assert.match(launcher, /parsed\.version!==1/);
  assert.match(launcher, /parsed\.format!=="voidforge-studio-settings"/);
  assert.match(launcher, /file\.size>256\*1024/);
  assert.match(launcher, /numericBounds/);
  assert.match(launcher, /enumValues/);
  assert.match(styles, /studio-settings-backup/);
});


test("Studio Settings provides live search across setting groups", () => {
  const launcher = read("assets/js/launcher.js");
  const styles = read("assets/css/clean-design-system.css");
  assert.match(launcher, /Search settings/);
  assert.match(launcher, /Try graphics, audio, controls/);
  assert.match(launcher, /settingPanels\.forEach/);
  assert.match(launcher, /panel\.textContent\.toLocaleLowerCase\(\)\.includes\(query\)/);
  assert.match(launcher, /vf-settings-no-results/);
  assert.match(styles, /\.vf-settings-search/);
  assert.match(styles, /\.vf-settings-no-results/);
});


test("global notification center persists alerts and supports read and clear actions", () => {
  const launcher = read("assets/js/launcher.js");
  const styles = read("assets/css/clean-design-system.css");
  assert.match(launcher, /voidforgeNotificationsV1/);
  assert.match(launcher, /function setupVfNotificationCenter/);
  assert.match(launcher, /function addVfNotification/);
  assert.match(launcher, /function renderVfNotificationList/);
  assert.match(launcher, /Mark all read/);
  assert.match(launcher, /Clear all/);
  assert.match(launcher, /addVfNotification\(message\)/);
  assert.match(launcher, /setupVfNotificationCenter\(\)/);
  assert.match(styles, /\.vf-notification-button/);
  assert.match(styles, /\.vf-notification-panel/);
  assert.match(styles, /\.vf-notification-item/);
});


test("notification preferences support quiet mode and clearing only read alerts", () => {
  const launcher = read("assets/js/launcher.js");
  const styles = read("assets/css/clean-design-system.css");
  assert.match(launcher, /voidforgeNotificationPreferencesV1/);
  assert.match(launcher, /function readVfNotificationPreferences/);
  assert.match(launcher, /Quiet mode on/);
  assert.match(launcher, /Quiet mode off/);
  assert.match(launcher, /if \(vfNotificationPreferences\.quietMode\) return/);
  assert.match(launcher, /Clear read/);
  assert.match(launcher, /vfNotifications = vfNotifications\.filter\(item => !item\.read\)/);
  assert.match(launcher, /row\.addEventListener\("keydown"/);
  assert.match(styles, /\.vf-notification-hint/);
  assert.match(styles, /\.vf-notification-action\.is-active/);
});

 
test("notification center filters all and unread alerts with live counts", () => {
  const launcher = read("assets/js/launcher.js");
  const styles = read("assets/css/clean-design-system.css");
  assert.match(launcher, /let vfNotificationFilter = "all"/);
  assert.match(launcher, /Unread \(" \+ unreadCount \+ "\)/);
  assert.match(launcher, /All \(" \+ vfNotifications\.length \+ "\)/);
  assert.match(launcher, /vfNotificationFilter === "unread" \? vfNotifications\.filter\(item => !item\.read\)/);
  assert.match(launcher, /No unread notifications/);
  assert.match(launcher, /aria-pressed/);
  assert.match(styles, /\.vf-notification-filters/);
  assert.match(styles, /\.vf-notification-filter\.is-active/);
});

test("game performance overlay tracks FPS history and renders optional graph", () => {
  const launcher = read("assets/js/launcher.js");
  const styles = read("assets/css/clean-design-system.css");
  assert.match(launcher, /let gameFpsHistory = \[\]/);
  assert.match(launcher, /gameFpsHistory\.push\(latestGameFps\)/);
  assert.match(launcher, /gameFpsHistory\.length>30/);
  assert.match(launcher, /Show FPS history graph/);
  assert.match(launcher, /const graphEnabled=Boolean\(studioSettings\.showFrameGraph/);
  assert.match(launcher, /range=" · MIN "\+min\+" AVG "\+average\+" MAX "\+max/);
  assert.match(launcher, /gameStatsOverlay\.dataset\.graph/);
  assert.match(styles, /\.vf-game-stats\[data-graph="on"\]/);
});

test("FPS history resets when a new game session starts", () => {
  const launcher = read("assets/js/launcher.js");
  assert.match(launcher, /latestGameFps=null; gameFpsHistory=\[\]; latestGameSize=""; gameSessionStartedAt=Date\.now\(\)/);
  assert.match(launcher, /latestGameFps = null; gameFpsHistory = \[\]; latestGameSize = ""/);
});


test("Beta Lab Quick Launch is opt-in and provides a keyboard command palette", () => {
  const launcher = read("assets/js/launcher.js");
  const styles = read("assets/css/clean-design-system.css");
  assert.match(launcher, /quickLaunch: false/);
  assert.match(launcher, /Quick Launch command palette/);
  assert.match(launcher, /function openBetaQuickLaunch\(\)/);
  assert.match(launcher, /function installBetaQuickLaunchShortcut\(\)/);
  assert.match(launcher, /event\.key\.toLowerCase\(\) !== "k"/);
  assert.match(launcher, /launchGame\(game\.id\)/);
  assert.match(launcher, /No matching games found/);
  assert.match(styles, /\.vf-beta-quick-launch-panel/);
  assert.match(styles, /\.vf-beta-quick-launch-result/);
});

test("saved Studio settings are type checked, range limited and enum validated", () => {
  const launcher = read("assets/js/launcher.js");
  assert.match(launcher, /function sanitizeStudioSettings\(saved\)/);
  assert.match(launcher, /typeof value !== typeof base/);
  assert.match(launcher, /Number\.isFinite\(value\)/);
  assert.match(launcher, /if \(!bounds \|\| !Number\.isFinite\(value\)\) return/);
  assert.match(launcher, /enumValues\[key\]\?\.includes\(value\)/);
  assert.match(launcher, /sanitizeStudioSettings\(JSON\.parse\(localStorage\.getItem\(STUDIO_SETTINGS_KEY\)/);
  assert.match(launcher, /Retired settings such as crosshairStyle are intentionally ignored/);
});
