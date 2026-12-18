const test = require("node:test");
const assert = require("node:assert/strict");
const { matchLabel } = require("../app/pointing");

test("matchLabel supports Unicode and Hindi (Devanagari) labels", () => {
  const words = [
    {
      text: "भेजें",
      confidence: 0.94,
      flags: 3,
      rect: { left: 20, right: 60, top: 40, bottom: 80 },
    },
  ];
  assert.deepEqual(matchLabel(words, "भेजें", 100, 200), { x: 400, y: 300 });
});

test("matchLabel disambiguates duplicate labels when near is provided", () => {
  const words = [
    {
      text: "Open",
      confidence: 0.95,
      flags: 3,
      rect: { left: 10, right: 30, top: 20, bottom: 40 },
    },
    {
      text: "Open",
      confidence: 0.95,
      flags: 3,
      rect: { left: 70, right: 90, top: 140, bottom: 160 },
    },
  ];
  assert.equal(matchLabel(words, "Open", 100, 200), null);
  assert.deepEqual(
    matchLabel(words, "Open", 100, 200, { near: { x: 780, y: 760 } }),
    { x: 800, y: 750 },
  );
});
