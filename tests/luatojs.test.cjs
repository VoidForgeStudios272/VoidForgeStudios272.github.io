const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");

async function loadLuaToJS() {
  const source = fs.readFileSync(path.join(__dirname, "../assets/api/luatojs.js"), "utf8");
  const moduleUrl = "data:text/javascript;base64," + Buffer.from(source).toString("base64");
  const { LuaToJS } = await import(moduleUrl);
  return LuaToJS;
}
async function run(source) {
  const LuaToJS = await loadLuaToJS();
  const logs = [];
  vm.runInNewContext(LuaToJS.transpile(source), { console: { log: (...args) => logs.push(args) } });
  return logs;
}

test("converts locals, conditions and function calls", async () => {
  assert.deepEqual(await run('local score = 10\nif score > 5 then print("Good") else print("Bad") end'), [["Good"]]);
});
test("preserves Lua truthiness for zero and empty strings", async () => {
  assert.deepEqual(await run('if 0 then print("zero") end\nif "" then print("empty") end'), [["zero"], ["empty"]]);
});
test("and/or return operands rather than forced booleans", async () => {
  assert.deepEqual(await run('print(0 or 9, false or "fallback", "ok" and 7)'), [[0, "fallback", 7]]);
});
test("supports tables, indexing and ipairs loops", async () => {
  assert.deepEqual(await run('local items = {"a", "b"}\nprint(items[1], items[2])\nfor i, v in ipairs(items) do print(i, v) end'), [["a", "b"], [1, "a"], [2, "b"]]);
});
test("supports numeric loops and repeat-until", async () => {
  assert.deepEqual(await run('local total = 0\nfor i = 1, 4 do total = total + i end\nprint(total)\nlocal n = 0\nrepeat n = n + 1 until n == 2\nprint(n)'), [[10], [2]]);
});
test("supports colon methods with implicit self", async () => {
  assert.deepEqual(await run('local box = {value = 4}\nfunction box:add(n) self.value = self.value + n end\nbox:add(3)\nprint(box.value)'), [[7]]);
});
test("decodes escaped Lua strings and tokenizes decimal ranges", async () => {
  assert.deepEqual(await run('print("line\\nnext", 1..2, .5, 1e+2)'), [["line\nnext", "12", 0.5, 100]]);
});
test("reports useful syntax locations", async () => {
  const LuaToJS = await loadLuaToJS();
  assert.throws(() => LuaToJS.convert("if true\n print(1)\nend"), error => Number.isInteger(error.line) && Number.isInteger(error.column));
});
test("exposes a stable API and runtime-free mode", async () => {
  const LuaToJS = await loadLuaToJS();
  assert.equal(LuaToJS.version, "1.2.1");
  assert.ok(LuaToJS.convert("local x = 1", { runtime: false }).code.startsWith("\nlet x = 1;"));
});

test("handles negative string.sub indexes and rejects empty tonumber input", async () => {
  assert.deepEqual(await run('print(string.sub("abcdef", -3, -1), tonumber(""), tonumber("12"))'), [["def", null, 12]]);
});
test("stops ipairs at the first nil sequence hole", async () => {
  assert.deepEqual(await run('local items = {10, nil, 30}\nfor i, v in ipairs(items) do print(i, v) end'), [[1, 10]]);
});
test("provides protected calls and table pack/unpack helpers", async () => {
  assert.deepEqual(await run('local result = pcall(function() error("expected") end)\nprint(result[1])\nlocal values = table.pack("a", "b")\nlocal unpacked = table.unpack(values, 1, 2)\nprint(values.n, unpacked[1], unpacked[2])'), [[false], [2, "a", "b"]]);
});

test("implements Lua floor division and modulo for negative values", async () => {
  assert.deepEqual(await run('print(7 // 2, -7 // 2, -7 % 2)'), [[3, -4, 1]]);
});
test("includes Lua-style math helpers and protected error handling", async () => {
  assert.deepEqual(await run('print(math.floor(2.8), math.mod(-7, 2), math.pi > 3)\nlocal ok = xpcall(function() error("bad") end, function(e) return "handled: " .. e end)\nprint(ok[1], ok[2])'), [[2, 1, true], [false, "handled: bad"]]);
});

test("evaluates numeric for bounds and step once before entering the loop", async () => {
  assert.deepEqual(await run('local i = 2\\nlocal calls = 0\\nlocal function bound() calls = calls + 1 return 4 end\\nlocal total = 0\\nfor i = i, bound(), bound() - 3 do total = total + i end\\nprint(total, calls, i)'), [[9, 2, 2]]);
});

test("preserves nil table fields, nil deletion, and empty-table sequences", async () => {
  assert.deepEqual(await run('local items = {10, nil, 30}\\nlocal keyed = {keep = 1, gone = nil}\\nkeyed.keep = nil\\nkeyed.added = 2\\nlocal empty = {}\\ntable.insert(empty, "first")\\ntable.insert(empty, 1, "zero")\\ntable.sort(empty, function(a, b) return a < b end)\\nprint(#items, items[2], tostring(items[2]), type(items[2]))\\nfor k, v in pairs(items) do print(k, v) end\\nfor k, v in pairs(keyed) do print(k, v) end\\nprint(#empty, table.remove(empty), table.concat(empty, ","))'), [[1, null, "nil", "nil"], [1, 10], [3, 30], ["added", 2], [1, "zero", "first"]]);
});

test("evaluates colon-call receivers only once and treats absent fields as nil", async () => {
  assert.deepEqual(await run('local box = {value = 0}\\nfunction box:add(n) self.value = self.value + n end\\nlocal calls = 0\\nlocal function getBox() calls = calls + 1 return box end\\ngetBox():add(3)\\nprint(box.value, calls, box.missing == nil, tostring(box.missing), type(box.missing))'), [[3, 1, true, "nil", "nil"]]);
});

test("raises a Lua-style error when indexing through a missing field", async () => {
  assert.deepEqual(await run('local box = {}\\nlocal ok, message = pcall(function() return box.missing.value end)\\nprint(ok, message)'), [[false, "attempt to index nil"]]);
});

test("tonumber rejects partially valid digits and validates explicit bases", async () => {
  assert.deepEqual(await run('print(tonumber("12x"), tonumber("0x10"), tonumber("ff", 16), tonumber("1g", 16), tonumber("42", 2), tonumber("101", 2), tonumber(" -1.5e2 "))'), [[null, 16, 255, null, null, 5, -150]]);
});
