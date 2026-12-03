const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const ROOT = path.resolve(__dirname, "..");
const IGNORED_DIRECTORIES = new Set([".git", "node_modules", "dist", "site", "coverage"]);
const JAVASCRIPT_TYPES = new Set([
  "",
  "module",
  "text/javascript",
  "application/javascript",
  "text/ecmascript",
  "application/ecmascript"
]);

function collectHtmlFiles(directory, files = []) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!IGNORED_DIRECTORIES.has(entry.name)) {
        collectHtmlFiles(path.join(directory, entry.name), files);
      }
    } else if (entry.isFile() && /\.html?$/i.test(entry.name)) {
      files.push(path.join(directory, entry.name));
    }
  }

  return files;
}

function getAttribute(attributes, name) {
  const expression = new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i");
  const match = attributes.match(expression);
  return match ? (match[1] ?? match[2] ?? match[3] ?? "") : null;
}

test("inline JavaScript in HTML pages has valid syntax", () => {
  const htmlFiles = collectHtmlFiles(ROOT);
  const failures = [];
  let checkedScripts = 0;

  for (const file of htmlFiles) {
    const html = fs.readFileSync(file, "utf8");
    const scriptPattern = /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi;
    let match;
    let scriptNumber = 0;

    while ((match = scriptPattern.exec(html)) !== null) {
      scriptNumber += 1;
      const attributes = match[1];
      const source = match[2];

      if (getAttribute(attributes, "src") !== null || !source.trim()) {
        continue;
      }

      const rawType = (getAttribute(attributes, "type") || "").trim().toLowerCase();
      const type = rawType.split(";")[0].trim();
      if (!JAVASCRIPT_TYPES.has(type)) {
        continue;
      }

      checkedScripts += 1;
      const isModule = type === "module";
      const args = isModule
        ? ["--input-type=module", "--check"]
        : ["--check"];
      const result = spawnSync(process.execPath, args, {
        input: source,
        encoding: "utf8",
        maxBuffer: 2 * 1024 * 1024
      });

      if (result.error || result.status !== 0) {
        failures.push(
          `${path.relative(ROOT, file)} (inline script ${scriptNumber}): ${result.error?.message || result.stderr || "syntax check failed"}`
        );
      }
    }
  }

  assert.ok(htmlFiles.length > 0, "Expected to find HTML pages");
  assert.ok(checkedScripts > 0, "Expected to find inline JavaScript");
  assert.equal(failures.length, 0, failures.join("\n"));
});
