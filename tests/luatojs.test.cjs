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
  assert.equal(LuaToJS.version, "1.2.0");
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
