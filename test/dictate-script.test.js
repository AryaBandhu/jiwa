const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

test("dictate.ps1 falls back across installed recognizers and reports mic/recognizer errors", () => {
  const src = fs.readFileSync(path.join(__dirname, "..", "app", "dictate.ps1"), "utf8");
  assert.match(src, /InstalledRecognizers\(\)/);
  assert.match(src, /Culture\.Name -eq 'en-US'/);
  assert.match(src, /Culture\.Name -like 'en-\*'/);
  assert.match(src, /ERROR no_recognizer/);
  assert.match(src, /ERROR no_microphone/);
});
