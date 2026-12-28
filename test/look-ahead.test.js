const test = require("node:test");
const assert = require("node:assert/strict");
const { EventEmitter } = require("node:events");
const { Guard } = require("../app/controls/guard");
const { Access } = require("../app/controls/platform");
const { identify } = require("../app/visual-target");
const { Gemini } = require("../app/gemini");
const { defaults } = require("../app/providers");
const { scope } = require("../app/intent");

const bounds = { x: 0, y: 0, width: 1000, height: 1000 };
const noop = async () => {};
const button = (name, x = 100, id = "a") => ({
  name,
  id,
  role: "button",
  x,
  y: 200,
  width: 100,
  height: 40,
});
// A desktop whose buttons can change while Jiwa is looking at them.
function desktop(...controls) {
  const log = [];
  const state = { controls, window: 7, gate: null, closed: 0, log };
  state.asked = 0;
  const adapter = {
    snapshot: async ({ signal }) => {
      log.push("snapshot");
      const seen = { window: "w" + state.window, controls: state.controls };
      if (state.gate) await state.gate;
      return signal.aborted ? null : seen;
    },
    matches: async ({ control }) => {
      log.push("matches");
      return state.controls.some(
        (c) => c.id === control.id && c.name === control.name && c.x === control.x,
      );
    },
    secure: async () => {
      log.push("secure");
      return !!state.password;
    },
    close: () => state.closed++,
  };
  const guard = new Guard({
    bounds: () => bounds,
    access: new Access(adapter, 2000),
    read: async () => {
      log.push("picture");
      return "picture";
    },
    patchMatches: () => true,
    approve: async () => (state.asked++, false),
    scope: () => (state.request ? scope(state.request) : null),
    showLabel() {},
    delay: noop,
    activeWindow: () => state.window,
    reviewMode: () => "never",
  });
  state.closed = 0;
  state.guard = guard;
  state.find = (label, check = noop, extra = {}) =>
    identify(
      guard,
      { kind: "target", label, gesture: "click", ...extra },
      { action: "click", target: label },
      check,
      true,
      noop,
      state.window,
    );
  return state;
}
const count = (log, name) => log.filter((entry) => entry === name).length;

test("a button found during the last words needs no second look, and is still matched before use", async () => {
  const app = desktop(button("Connect"), button("Settings", 400, "b"));
  app.guard.lookAhead();
  await app.guard.ahead.map;
  app.log.length = 0;
  const step = await app.find("connect");
  assert.equal(step.target, "Connect");
  assert.equal(step.x, 150);
  assert.deepEqual(app.log, ["matches", "picture"]);
  // It is good for one action only.
  assert.equal(app.guard.ahead, null);
  await app.find("connect");
  assert.equal(count(app.log, "snapshot"), 1);
});
test("an early look that is still running is waited for, not started again", async () => {
  const app = desktop(button("Connect"));
  let open;
  app.gate = new Promise((resolve) => (open = resolve));
  app.guard.lookAhead();
  app.guard.lookAhead();
  const found = app.find("connect");
  open();
  assert.equal((await found).target, "Connect");
  assert.equal(count(app.log, "snapshot"), 1);
});
test("a button that moved, vanished, was replaced or got a twin is looked up again", async () => {
  const start = [button("Connect")];
  for (const [now, result] of [
    [[button("Connect", 600)], 650],
    [[button("Connect", 300, "new")], 350],
    [[button("Disconnect")], undefined],
  ]) {
    const app = desktop(...start);
    app.guard.lookAhead();
    await app.guard.ahead.map;
    app.controls = now;
    const step = await app.find("connect");
    assert.equal(step.x, result);
    assert.ok(count(app.log, "snapshot") >= 2);
  }
  // Two equal names when it looked early, one now.
  const app = desktop(button("Connect"), button("Connect", 500, "b"));
  app.guard.lookAhead();
  await app.guard.ahead.map;
  app.controls = [button("Connect", 500, "b")];
  assert.equal((await app.find("connect")).x, 550);
  // Still two: ask, exactly as without an early look.
  app.controls = [button("Connect"), button("Connect", 500, "b")];
  app.guard.lookAhead();
  await app.guard.ahead.map;
  await assert.rejects(app.find("connect"), { code: "AMBIGUOUS_CONTROL" });
});
test("an old look, another window or a new request never supplies the button", async (t) => {
  let time = 0;
  t.mock.method(performance, "now", () => time);
  for (const change of [
    (app) => (time += 1501),
    (app) => (app.window = 8),
    (app) => app.guard.reset(),
    (app) => app.guard.dropAhead(),
  ]) {
    time = 5;
    const app = desktop(button("Connect"));
    app.guard.lookAhead();
    await app.guard.ahead.map;
    change(app);
    assert.equal(app.guard.takeAhead(), null);
    app.log.length = 0;
    await app.find("connect");
    assert.equal(count(app.log, "snapshot"), 1);
  }
  // Without a known window there is nothing to compare it with.
  const app = desktop(button("Connect"));
  app.window = null;
  app.guard.lookAhead();
  assert.deepEqual(app.log, []);
});
test("taking the mouse during an early match stops the action", async () => {
  const app = desktop(button("Connect"));
  app.guard.lookAhead();
  await app.guard.ahead.map;
  app.log.length = 0;
  const stop = async () => {
    throw Error("Paused · You took control");
  };
  await assert.rejects(app.find("connect", stop), /took control/);
  assert.deepEqual(app.log, []);
});
test("a correction keeps the reader running and drops what it was reading", async () => {
  const app = desktop(button("Connect"));
  let open;
  app.gate = new Promise((resolve) => (open = resolve));
  app.guard.lookAhead();
  app.guard.reset();
  assert.equal(app.closed, 0, "Stopping the helper costs over a second");
  assert.equal(app.guard.takeAhead(), null);
  // The next look waits for its turn instead of cutting in.
  const next = app.guard.map();
  assert.equal(count(app.log, "snapshot"), 1);
  app.gate = null;
  open();
  assert.equal((await next).length, 1);
  assert.equal(count(app.log, "snapshot"), 2);
  assert.equal(app.guard.dropAhead(), undefined);
  app.guard.reset();
  assert.equal(app.closed, 1);
});
test("the first check of a model's click uses the early look, a later screen never does", async () => {
  const app = desktop(button("Connect"));
  app.guard.lookAhead();
  await app.guard.ahead.map;
  await app.guard.observe("picture");
  assert.equal((await app.guard.observation.map).length, 1);
  assert.equal(count(app.log, "snapshot"), 1);
  app.guard.lookAhead();
  await app.guard.ahead.map;
  await app.guard.observe("picture", true);
  assert.equal(count(app.log, "snapshot"), 3);
});
test("a button that appeared after the early look is still recognized before a model's click", async () => {
  // The model points at the new button. It may misname it, or not name it.
  const at = { action: "click", x: 650, y: 220 };
  for (const [name, request, outcome] of [
    ["Pay now", "continue karo", /didn’t ask to/],
    ["Send", "continue karo", /didn’t ask to/],
    ["Pay now", "pay now karo", "asked"],
  ]) {
    const app = desktop(button("Connect"));
    app.request = request;
    app.guard.lookAhead();
    await app.guard.ahead.map;
    app.controls = [button("Connect"), button(name, 600, "late")];
    await app.guard.observe("picture");
    const step = await app.guard.aim({ ...at });
    const before = app.guard.before(step, noop, { usePointer: true });
    if (outcome === "asked") {
      await assert.rejects(before, /cancelled/);
      assert.equal(app.asked, 1);
    } else await assert.rejects(before, outcome);
  }
  const app = desktop(button("Connect"));
  app.request = "continue karo";
  app.guard.lookAhead();
  await app.guard.ahead.map;
  app.controls = [button("Connect"), button("Pay now", 600, "late")];
  await app.guard.observe("picture");
  await assert.rejects(
    app.guard.aim({ ...at, target: "Continue" }),
    /not at this position/,
  );
});
test("a model's click on a button from the early look keeps its head start", async () => {
  const app = desktop(button("Connect"));
  app.request = "connect karo";
  app.guard.lookAhead();
  await app.guard.ahead.map;
  await app.guard.observe("picture");
  const step = await app.guard.aim({ action: "click", x: 150, y: 220, target: "Connect" });
  const before = await app.guard.before(step, noop, { usePointer: true });
  assert.equal(before.target.control.id, "a");
  assert.equal(count(app.log, "snapshot"), 1);
  // Named without a position, and only there since the early look.
  app.guard.lookAhead();
  await app.guard.ahead.map;
  app.controls = [button("Connect"), button("Settings", 600, "late")];
  await app.guard.observe("picture");
  const late = await app.guard.aim({ action: "click", target: "Settings" });
  assert.equal(late.x, 650);
});
test("typing waits for the answer about a password field, even while the screen is read", async () => {
  for (const early of [true, false]) {
    const app = desktop(button("Connect"));
    app.password = true;
    app.request = "type hello";
    let open;
    app.gate = new Promise((resolve) => (open = resolve));
    if (early) app.guard.lookAhead();
    await app.guard.observe("picture");
    const typed = app.guard.before({ action: "type", text: "hello" }, noop);
    setImmediate(open);
    await assert.rejects(typed, (error) => {
      assert.ok(app.log.includes("secure"), "The field was never checked");
      return true;
    });
    // An ordinary field is still typed into.
    app.password = false;
    await app.guard.before({ action: "type", text: "hello" }, noop);
  }
});

// Gemini Live: when the early look starts, and what it never changes.
class Socket extends EventEmitter {
  readyState = 1;
  send() {}
  close() {}
}
const blue = "data:image/jpeg;base64,Ymx1ZQ==";
async function session(t) {
  const looks = [],
    tasks = [],
    actions = [],
    woken = [];
  const bot = new Gemini(
    "google-test",
    {
      provider: "gemini",
      model: defaults.gemini,
      frame: async () => blue,
      arm() {},
      cancel() {},
      status() {},
      done() {},
      error: (message) => assert.fail(message),
      act: async (steps) => (actions.push(steps), "Executed"),
      desktopRequest: (text) =>
        require("../app/task-plan").planRequest(text, "win32") ||
        require("../app/desktop-voice").desktopRequest(text, "win32"),
      performDesktop: async (task) => (tasks.push(task), "Done"),
      prepareTabs: () => woken.push(true),
      lookAhead: () => looks.push(tasks.length + actions.length),
    },
    Socket,
  );
  t.after(() => bot.close());
  const ready = bot.connect();
  bot.ws.emit("open");
  bot.ws.emit("message", JSON.stringify({ setupComplete: {} }));
  await ready;
  bot.streaming = true;
  bot.screen.previous = blue;
  return { bot, looks, tasks, actions, woken };
}
test("the reader wakes with the first word and looks as soon as a button is named", async (t) => {
  const { bot, looks, tasks, woken } = await session(t);
  await bot.receive({ started: true });
  assert.equal(woken.length, 1);
  await bot.receive({ spoken: true, transcript: "Connect wale button pe" });
  await bot.receive({ transcript: " click kar do" });
  assert.ok(looks.length >= 1);
  assert.deepEqual(tasks, []);
  await bot.receive({ spoken: true, ended: true });
  await bot.receive({ done: true });
  assert.equal(tasks.length, 1);
  assert.ok(looks.every((before) => before === 0), "Looked after acting");
});
test("talk that names nothing on the screen is never a reason to look", async (t) => {
  for (const transcript of [
    "Bharat ki rajdhani kya hai",
    "Connect pe click mat karo",
    "naye tab khol lo",
    "scroll down",
    "Open Chrome",
  ]) {
    const { bot, looks } = await session(t);
    await bot.receive({ started: true });
    await bot.receive({ spoken: true, transcript });
    await bot.receive({ spoken: true, ended: true });
    assert.deepEqual(looks, [], transcript);
  }
});
test("a click still waits for a correction, and an early look never becomes a click", async (t) => {
  for (const correction of [
    { spoken: true, transcript: " nahi, mat karo" },
    { started: true },
    { interrupted: true },
  ]) {
    const { bot, looks, tasks, actions } = await session(t);
    await bot.receive({ started: true });
    await bot.receive({ spoken: true, transcript: "click Connect" });
    const ending = bot.receive({ spoken: true, ended: true });
    await new Promise((resolve) => setTimeout(resolve, 200));
    assert.deepEqual(tasks, [], "Clicked before the person could correct it");
    await bot.receive(correction);
    await ending;
    assert.ok(looks.length);
    assert.deepEqual([...tasks, ...actions], []);
  }
});
test("asking where something is looks early for the drawing", async (t) => {
  for (const transcript of ["Where is the Save button", "Save button kahan hai"]) {
    const { bot, looks, tasks } = await session(t);
    await bot.receive({ started: true });
    await bot.receive({ spoken: true, transcript });
    await bot.receive({ spoken: true, ended: true });
    assert.equal(looks.length, 1, transcript);
    assert.deepEqual(tasks, []);
  }
});
test("a click that joins a drawing during the short wait gets the full one", async (t) => {
  const { bot, actions } = await session(t);
  const call = (id, step) => ({ id, name: "desktop", args: { steps: [step] } });
  await bot.receive({ started: true });
  await bot.receive({ spoken: true, transcript: "Ye wala button kahan hai" });
  await bot.receive({
    calls: [call("draw", { action: "circle", x: 100, y: 100, w: 50, h: 50 })],
  });
  const ending = bot.receive({ spoken: true, ended: true });
  await new Promise((resolve) => setTimeout(resolve, 60));
  await bot.receive({ calls: [call("click", { action: "click", x: 120, y: 120 })] });
  await new Promise((resolve) => setTimeout(resolve, 150));
  assert.deepEqual(actions, [], "Ran before the person could correct it");
  await bot.receive({ started: true });
  await ending;
  assert.deepEqual(actions, []);
});
