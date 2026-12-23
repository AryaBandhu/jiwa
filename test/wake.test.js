const test = require("node:test"),
  assert = require("node:assert/strict");
const { Listener } = require("../app/wake");
const { local } = require("../app/commands");
test("live wake accepts a named shortcut but never arms unprefixed follow-ups", () => {
  const s = new Listener();
  assert.equal(s.hear("Hey Jiwa, open Chrome", 1, true), "open chrome");
  assert.equal(s.hear("open calculator", 2, true), undefined);
  assert.equal(s.hear("Hey Jiwa", 3, true), "wake");
  assert.equal(s.hear("stop", 4, true), "stop");
});
test("standby ignores incidental commands", () => {
  const s = new Listener();
  assert.equal(s.hear("open chrome"), undefined);
  assert.equal(s.hear("hey jiwa don't open chrome"), undefined);
});
test("wake and follow-ups expire after silence", () => {
  const s = new Listener();
  assert.equal(s.hear("Hey ah roo", 0), "wake");
  assert.equal(s.hear("open calculator", 29000), "open calculator");
  assert.equal(s.hear("scroll down", 46000), "scroll down");
  assert.equal(s.hear("open chrome", 76001), undefined);
});
test("combined, capability question, sleep and stop", () => {
  const s = new Listener();
  assert.equal(s.hear("Hey Jiwa, notepad kholo"), "open notepad");
  assert.equal(s.hear("what can you do"), "help");
  assert.equal(s.hear("go to sleep"), "sleep");
  assert.equal(s.hear("open notepad"), undefined);
  assert.equal(s.hear("stop"), "stop");
});
test("only known non-destructive shortcuts accepted", () => {
  const s = new Listener();
  s.hear("hey jiwa");
  for (const x of [
    "open notepad",
    "open calculator",
    "open chrome",
    "scroll down",
    "scroll up",
  ])
    assert.ok(local(s.hear(x)));
  for (const x of ["click", "type yes", "press enter", "delete", "send"])
    assert.equal(s.hear(x), undefined);
});

test("Hi Jiwa and Hello Jiwa wake Jiwa too", () => {
  const { Listener } = require("../app/wake");
  const listener = new Listener();
  assert.equal(listener.hear("Hi Jiwa", 0), "wake");
  assert.equal(listener.hear("hello jiwa open notepad", 1), "open notepad");
});

const {
  readWakePreference,
  serializeWakePreference,
  decideWakeRestore,
} = require("../app/wake");

test("wake persistence parses legacy strings and structured JSON", () => {
  assert.deepEqual(readWakePreference("off"), { mode: "off", provider: null });
  assert.deepEqual(readWakePreference("local"), {
    mode: "local",
    provider: null,
  });
  assert.deepEqual(readWakePreference("live"), {
    mode: "live",
    provider: null,
  });
  assert.deepEqual(
    readWakePreference(serializeWakePreference("live", "gemini")),
    { mode: "live", provider: "gemini" },
  );
  assert.deepEqual(readWakePreference("invalid"), {
    mode: "off",
    provider: null,
  });
});

test("wake restore skips startup when listener failed before READY (still off)", () => {
  const saved = readWakePreference(serializeWakePreference("off"));
  assert.deepEqual(decideWakeRestore(saved, { direct: true, provider: "gemini" }), {
    action: "none",
    mode: "off",
    needsConfirm: false,
  });
});

test("wake restore handles same provider, changed provider, and non-direct provider", () => {
  const saved = readWakePreference(serializeWakePreference("live", "gemini"));
  assert.deepEqual(
    decideWakeRestore(saved, { direct: true, provider: "gemini" }),
    { action: "start", mode: "live", needsConfirm: false },
  );
  assert.deepEqual(
    decideWakeRestore(saved, { direct: true, provider: "openai" }),
    { action: "confirm", mode: "live", needsConfirm: true },
  );
  assert.deepEqual(
    decideWakeRestore(saved, { direct: false, provider: "openai" }),
    { action: "saved", mode: "live", needsConfirm: false },
  );
  // Legacy "live" without recorded provider requires confirmation.
  assert.deepEqual(
    decideWakeRestore(readWakePreference("live"), {
      direct: true,
      provider: "gemini",
    }),
    { action: "confirm", mode: "live", needsConfirm: true },
  );
});

test("wake restore keeps local mode after temporary session pause and clears on explicit off", () => {
  const paused = readWakePreference(serializeWakePreference("local"));
  assert.deepEqual(decideWakeRestore(paused, { direct: false }), {
    action: "start",
    mode: "local",
    needsConfirm: false,
  });
  const turnedOff = readWakePreference(serializeWakePreference("off"));
  assert.deepEqual(decideWakeRestore(turnedOff, { direct: true, provider: "gemini" }), {
    action: "none",
    mode: "off",
    needsConfirm: false,
  });
});
