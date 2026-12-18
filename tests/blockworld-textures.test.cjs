const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(ROOT, file), "utf8");

test("BlockWorld keeps its cached pixel textures and face UV mapping", () => {
  const game = read("games/minecraft/iframe.html");

  assert.match(game, /const blockTextureCache = new Map\(\)/);
  assert.match(game, /function getBlockTexture\(type, variant = "side"\)/);
  assert.match(game, /canvas\.width = canvas\.height = 16/);
  assert.match(game, /new THREE\.CanvasTexture\(canvas\)/);
  assert.match(game, /texture\.colorSpace = THREE\.SRGBColorSpace/);
  assert.match(game, /texture\.magFilter = THREE\.NearestFilter/);
  assert.match(game, /texture\.minFilter = THREE\.NearestMipmapNearestFilter/);
  assert.match(game, /blockTextureCache\.set\(key, texture\)/);
  assert.match(game, /function getBlockVariant\(type, dir\)/);
  assert.match(game, /dir\[1\] > 0 \? "top" : dir\[1\] < 0 \? "bottom" : "side"/);
  assert.match(game, /geo\.setAttribute\("uv", new THREE\.Float32BufferAttribute\(uvs, 2\)\)/);
  assert.match(game, /getBlockMaterial\(group\.type, group\.color, group\.variant\)/);
});
