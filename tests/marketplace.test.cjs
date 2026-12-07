const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const shop = fs.readFileSync(path.join(ROOT, "shop.html"), "utf8");
const match = shop.match(/function downloadWallpaper\(item\)\{([\s\S]*?)\n\}/);

test("marketplace wallpapers export as PNG files", () => {
  assert.ok(match, "Expected the marketplace wallpaper download function");
  assert.ok(match[1].includes('canvas.toBlob'));
  assert.ok(match[1].includes('"image/png"'));
  assert.ok(match[1].includes('a.download="voidforge-"+item.id+".png"'));
  assert.ok(!match[1].includes("image/svg+xml"));
  assert.ok(shop.includes('btn.textContent="↓ Download PNG wallpaper";'));
});

test("marketplace wallpaper object URLs remain alive while the download starts", () => {
  assert.ok(match);
  assert.ok(match[1].includes("window.setTimeout(()=>URL.revokeObjectURL(url),1500)"));
  assert.ok(!match[1].includes("URL.revokeObjectURL(url);$("));
});

test("marketplace wallpaper export uses each item's palette", () => {
  assert.ok(match);
  assert.ok(match[1].includes("const [c1,c2,c3]=item.colors"));
  assert.ok(match[1].includes("gradient.addColorStop(0,c1)"));
  assert.ok(match[1].includes("gradient.addColorStop(.52,c2)"));
  assert.ok(match[1].includes("gradient.addColorStop(1,c3)"));
});
