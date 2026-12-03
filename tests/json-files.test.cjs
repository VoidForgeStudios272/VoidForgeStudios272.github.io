const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const IGNORED_DIRECTORIES = new Set([".git", "node_modules", "dist", "site", "coverage"]);

function collectJsonFiles(directory, files = []) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!IGNORED_DIRECTORIES.has(entry.name)) {
        collectJsonFiles(path.join(directory, entry.name), files);
      }
      continue;
    }

    if (entry.isFile() && /\.(?:json|webmanifest)$/i.test(entry.name)) {
      files.push(path.join(directory, entry.name));
    }
  }

  return files;
}

function stripJsonComments(source) {
  let output = "";
  let inString = false;
  let escaped = false;

  for (let index = 0; index < source.length; index += 1) {
    const character = source[index];
    const next = source[index + 1];

    if (inString) {
      output += character;
      if (escaped) {
        escaped = false;
      } else if (character === "\\") {
        escaped = true;
      } else if (character === '"') {
        inString = false;
      }
      continue;
    }

    if (character === '"') {
      inString = true;
      output += character;
      continue;
    }

    if (character === "/" && next === "/") {
      while (index + 1 < source.length && source[index + 1] !== "\n") {
        index += 1;
      }
      output += "\n";
      continue;
    }

    if (character === "/" && next === "*") {
      index += 2;
      while (index < source.length && !(source[index] === "*" && source[index + 1] === "/")) {
        if (source[index] === "\n") output += "\n";
        index += 1;
      }
      index += 1;
      continue;
    }

    output += character;
  }

  return output;
}

function stripTrailingCommas(source) {
  let output = "";
  let inString = false;
  let escaped = false;

  for (let index = 0; index < source.length; index += 1) {
    const character = source[index];

    if (inString) {
      output += character;
      if (escaped) {
        escaped = false;
      } else if (character === "\\") {
        escaped = true;
      } else if (character === '"') {
        inString = false;
      }
      continue;
    }

    if (character === '"') {
      inString = true;
      output += character;
      continue;
    }

    if (character === ",") {
      let lookahead = index + 1;
      while (lookahead < source.length && /\s/.test(source[lookahead])) {
        lookahead += 1;
      }
      if (source[lookahead] === "}" || source[lookahead] === "]") {
        continue;
      }
    }

    output += character;
  }

  return output;
}

test("all JSON, JSONC and web-manifest files parse", () => {
  const files = collectJsonFiles(ROOT);
  const failures = [];

  assert.ok(files.length > 0, "Expected to find repository JSON files");

  for (const file of files) {
    try {
      const source = fs.readFileSync(file, "utf8");
      JSON.parse(stripTrailingCommas(stripJsonComments(source)));
    } catch (error) {
      failures.push(`${path.relative(ROOT, file)}: ${error.message}`);
    }
  }

  assert.equal(failures.length, 0, failures.join("\n"));
});
