const test = require("node:test");
const assert = require("node:assert/strict");
const { matchLabel } = require("../app/pointing");

// Note: tests matching supplied Devanagari/Unicode OCR words (not end-to-end Hindi OCR).
test("matchLabel supports supplied Unicode and Hindi (Devanagari) labels", () => {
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

test("matchLabel disambiguates duplicate labels only on a unique nearest match", () => {
  const left = {
    text: "Open",
    confidence: 0.95,
    flags: 3,
    rect: { left: 10, right: 30, top: 90, bottom: 110 }, // center (200, 500)
  };
  const right = {
    text: "Open",
    confidence: 0.95,
    flags: 3,
    rect: { left: 70, right: 90, top: 90, bottom: 110 }, // center (800, 500)
  };
  const words = [left, right];
  assert.equal(matchLabel(words, "Open", 100, 200), null);
  assert.deepEqual(
    matchLabel(words, "Open", 100, 200, { near: { x: 780, y: 500 } }),
    { x: 800, y: 500 },
  );
  assert.deepEqual(
    matchLabel([right, left], "Open", 100, 200, { near: { x: 780, y: 500 } }),
    { x: 800, y: 500 },
  );
});

test("matchLabel returns null when closest matches are tied regardless of input order", () => {
  const left = {
    text: "Open",
    confidence: 0.95,
    flags: 3,
    rect: { left: 10, right: 30, top: 90, bottom: 110 }, // center (200, 500)
  };
  const right = {
    text: "Open",
    confidence: 0.95,
    flags: 3,
    rect: { left: 70, right: 90, top: 90, bottom: 110 }, // center (800, 500)
  };
  assert.equal(
    matchLabel([left, right], "Open", 100, 200, { near: { x: 500, y: 500 } }),
    null,
  );
  assert.equal(
    matchLabel([right, left], "Open", 100, 200, { near: { x: 500, y: 500 } }),
    null,
  );
});

test("matchLabel returns null for out-of-range or non-finite near hints", () => {
  const left = {
    text: "Open",
    confidence: 0.95,
    flags: 3,
    rect: { left: 10, right: 30, top: 90, bottom: 110 },
  };
  const right = {
    text: "Open",
    confidence: 0.95,
    flags: 3,
    rect: { left: 70, right: 90, top: 90, bottom: 110 },
  };
  for (const near of [
    { x: -100, y: 500 },
    { x: 1001, y: 500 },
    { x: 500, y: -1 },
    { x: 500, y: 1200 },
    { x: NaN, y: 500 },
    { x: 500, y: Infinity },
  ]) {
    assert.equal(matchLabel([left, right], "Open", 100, 200, { near }), null);
  }
});
