const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const script = fs.readFileSync(path.join(ROOT, "assets/js/wallpaper-studio.js"), "utf8");
const styles = fs.readFileSync(path.join(ROOT, "assets/css/wallpaper-studio.css"), "utf8");

test("saved wallpaper preferences are normalized before use", () => {
  assert.ok(script.includes("const normalizeState="));
  assert.ok(script.includes("data:image"));
  assert.ok(script.includes("png|jpeg|webp"));
  assert.ok(script.includes('["cover","contain","100% 100%"]'));
  assert.ok(script.includes("clampNumber(saved.dim,0,75"));
  assert.ok(script.includes("clampNumber(saved.blur,0,12"));
  assert.ok(script.includes("saved.animated===true"));
});

test("wallpaper preview reflects image, fit, position, dim and blur", () => {
  for (const property of ["image", "fit", "position", "dim", "blur"]) {
    assert.ok(script.includes('"--vf-preview-' + property + '"'), "Missing preview binding for " + property);
  }
  assert.ok(styles.includes(".vf-wallpaper-preview::before"));
  assert.ok(styles.includes(".vf-wallpaper-preview::after"));
  assert.ok(styles.includes("background-size:var(--vf-preview-fit,cover)"));
  assert.ok(styles.includes("filter:blur(var(--vf-wallpaper-blur,0px))"));
});

test("PNG export uses the selected preset or uploaded image and current controls", () => {
  assert.ok(script.includes("async function downloadPng()"));
  assert.ok(script.includes("function drawPresetBackground("));
  assert.ok(script.includes("if(state.image)"));
  assert.ok(script.includes("drawImageToCanvas(ctx,image,canvas.width,canvas.height)"));
  for (const property of ["fit", "position", "dim", "blur", "accent"]) {
    assert.ok(script.includes("state." + property), "Export does not use state." + property);
  }
  assert.ok(!script.includes("voidforge-nebula-wallpaper.png"));
});

test("custom wallpaper uploads validate image type and enforce the 2 MB limit", () => {
  assert.ok(script.includes("file.type"));
  assert.ok(script.includes("png|jpeg|webp"));
  assert.ok(script.includes("file.size>2*1024*1024"));
  assert.ok(script.includes("image.length<=2800000"));
});


test("Milky Way Galaxy is a selectable built-in wallpaper with motion and PNG rendering", () => {
  assert.ok(script.includes('galaxy:"radial-gradient'));
  assert.ok(script.includes('["galaxy","Milky Way Galaxy"]'));
  assert.ok(script.includes('state.preset==="galaxy"'));
  assert.ok(script.includes('if(state.preset==="galaxy")'));
  assert.ok(styles.includes(".vf-wallpaper-thumb[data-preset=galaxy]"));
  assert.ok(styles.includes("vfGalaxyWallpaperDrift"));
});
