const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const shop = fs.readFileSync(path.join(ROOT, "shop.html"), "utf8");
const start = shop.indexOf("function downloadWallpaper(item){");
const end = shop.indexOf("\ndocument.querySelectorAll", start);
const downloadFunction = start >= 0 && end > start ? shop.slice(start, end) : "";

test("marketplace wallpapers export as PNG files", () => {
  assert.ok(downloadFunction, "Expected the marketplace wallpaper download function");
  assert.ok(downloadFunction.includes("canvas.toBlob"));
  assert.ok(downloadFunction.includes('"image/png"'));
  assert.ok(downloadFunction.includes('a.download="voidforge-"+item.id+".png"'));
  assert.ok(!downloadFunction.includes("image/svg+xml"));
  assert.ok(shop.includes('btn.textContent="↓ Download PNG wallpaper";'));
});

test("marketplace wallpaper object URLs remain alive while the download starts", () => {
  assert.ok(downloadFunction);
  assert.ok(downloadFunction.includes("window.setTimeout(()=>URL.revokeObjectURL(url),1500)"));
  assert.ok(!downloadFunction.includes("URL.revokeObjectURL(url);"));
});

test("marketplace wallpaper export uses each item's palette", () => {
  assert.ok(downloadFunction);
  assert.ok(downloadFunction.includes("const [c1,c2,c3]=item.colors"));
  assert.ok(downloadFunction.includes("gradient.addColorStop(0,c1)"));
  assert.ok(downloadFunction.includes("gradient.addColorStop(.52,c2)"));
  assert.ok(downloadFunction.includes("gradient.addColorStop(1,c3)"));
});
