const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(ROOT, file), "utf8");

test("Among Us Pages build forwards the configured backend origin to REST and Socket.IO", () => {
  const workflow = read(".github/workflows/pages.yml");
  assert.match(workflow, /VITE_BACKEND_URL: \$\{\{ vars\.AMONG_US_BACKEND_URL \}\}/);
  assert.match(workflow, /VITE_SOCKET_URL: \$\{\{ vars\.AMONG_US_BACKEND_URL \}\}/);
  assert.match(workflow, /run: npm run build --prefix games\/among-us\/frontend/);
});

test("Among Us deployment instructions do not imply an unconfigured backend is live", () => {
  const status = read("games/among-us/INTEGRATION-STATUS.md");
  assert.match(status, /must be deployed separately/);
  assert.match(status, /AMONG_US_BACKEND_URL/);
  assert.match(status, /No live production backend URL is assumed or hard-coded/);
});

test("repository checks build the Among Us frontend with the configured backend origin", () => {
  const workflow = read(".github/workflows/voidforge-checks.yml");
  assert.match(workflow, /npm ci --prefix games\/among-us\/frontend/);
  assert.match(workflow, /npm run build --prefix games\/among-us\/frontend/);
  assert.match(workflow, /VITE_BACKEND_URL: \$\{\{ vars\.AMONG_US_BACKEND_URL \}\}/);
});
