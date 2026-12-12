const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

test("FIFA 26 clears held controls when the page is hidden", () => {
  const source = fs.readFileSync(
    path.join(__dirname, "../games/fifa-26/index.html"),
    "utf8"
  );
  assert.match(
    source,
    /document\.addEventListener\("visibilitychange",\(\)=>\{if\(document\.hidden\)\{keys=\{\};touch=\{\};joyPointer=null;/
  );
  assert.match(source, /joyKnob\)joyKnob\.style\.transform="translate\(0px,0px\)"/);
});
