const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(ROOT, file), "utf8");

for (const file of ["games/minecraft/index.html", "games/minecraft/iframe.html"]) {
  test(file + " retries autosaves when edits arrive during an active save", () => {
    const source = read(file);
    assert.ok(source.includes("savePending = false"));
    assert.ok(source.includes("if (saveInProgress) { savePending = true; return false; }"));
    assert.ok(source.includes("if (savePending && !generationInProgress) { savePending = false; queueWorldSave(); }"));
  });

  test(file + " flushes the debounced world save when the page becomes hidden", () => {
    const source = read(file);
    assert.ok(source.includes("clearTimeout(saveTimer); if (world.size && !generationInProgress) saveWorldNow();"));
    assert.ok(source.includes('beforeunload", () => { clearTimeout(saveTimer);'));
  });

  test(file + " keeps multiplayer host world synchronization one-time per connection", () => {
    const source = read(file);
    assert.ok(source.includes("if (!mp.isHost && !mp.worldSyncReceived)"));
    assert.ok(source.includes("mp.worldSyncReceived = true"));
    assert.ok(source.includes("mp.worldSyncReceived = false"));
  });
}
