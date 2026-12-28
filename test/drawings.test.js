const test = require("node:test");
const assert = require("node:assert/strict");
const { Drawings, hidesFromScreenshots } = require("../app/drawings");

function window() {
  const log = [];
  return {
    log,
    visible: false,
    gone: false,
    isVisible() {
      return this.visible;
    },
    isDestroyed() {
      return this.gone;
    },
    setBounds: (b) => log.push(["bounds", b]),
    showInactive() {
      if (!this.visible) log.push(["show"]);
      this.visible = true;
    },
    hide() {
      if (this.visible) log.push(["hide"]);
      this.visible = false;
    },
    webContents: { send: (...message) => log.push(message) },
  };
}
const area = { x: 0, y: 0, width: 1600, height: 1000 };
function setup(t, { ring = true, ...options } = {}) {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let at = 0;
  const drawings = new Drawings({
    bounds: () => area,
    stays: true,
    now: () => at,
    ...options,
  });
  const sheet = window(),
    small = window();
  drawings.attach(sheet, ring ? small : null);
  return {
    drawings,
    sheet,
    ring: small,
    pass(ms) {
      at += ms;
      t.mock.timers.tick(ms);
    },
  };
}
const circle = { action: "circle", x: 1, y: 1, w: 9, h: 9 };

test("the sheet opens with the request, waits empty and goes away again", (t) => {
  const { drawings, sheet, pass } = setup(t);
  drawings.prepare();
  assert.deepEqual(sheet.log, [["bounds", area], ["show"]]);
  pass(6000);
  drawings.prepare();
  pass(9999);
  assert(sheet.visible);
  pass(1);
  assert(!sheet.visible);
});

test("a drawing keeps the sheet open and leaves by itself", (t) => {
  const { drawings, sheet, pass } = setup(t);
  drawings.prepare();
  pass(9000);
  drawings.mark(circle);
  pass(1500);
  assert(sheet.visible, "It must not close under a drawing");
  assert(drawings.marked);
  pass(5500);
  assert(!drawings.marked);
  assert.deepEqual(sheet.log.at(-1), ["clear"]);
  pass(10000);
  assert(!sheet.visible);
});

test("numbers stay until they are cleared", (t) => {
  const { drawings, pass } = setup(t);
  drawings.mark({ action: "numbers", points: [] });
  pass(60000);
  assert(drawings.marked);
  assert.equal(drawings.drawing, 0);
  drawings.clear();
  assert(!drawings.marked);
});

test("where a sheet can't stay open it hides at once, as before", (t) => {
  const { drawings, sheet } = setup(t, { stays: false });
  drawings.prepare();
  assert.deepEqual(sheet.log, []);
  drawings.mark(circle);
  drawings.clear();
  assert(!sheet.visible);
});

test("a screenshot counts as showing a drawing only once it can", (t) => {
  const { drawings, pass } = setup(t);
  assert.equal(drawings.shown(), 0);
  drawings.mark(circle);
  assert.equal(drawings.shown(), 0);
  pass(200);
  assert.equal(drawings.shown(), 1);
  drawings.mark(circle);
  assert.equal(drawings.shown(), 0);
  pass(200);
  assert.equal(drawings.shown(), 2);
  drawings.clear();
  assert.equal(drawings.shown(), 0);
  // A click ring is not a drawing.
  drawings.mark({ action: "pulse", x: 1, y: 1 });
  assert.equal(drawings.drawing, 0);
});

test("the click ring uses its own window, around the point", (t) => {
  const { drawings, sheet, ring, pass } = setup(t);
  assert.equal(drawings.click({ x: 100, y: 200 }), true);
  assert.deepEqual(ring.log[0], [
    "bounds",
    { x: 70, y: 170, width: 60, height: 60 },
  ]);
  assert.equal(ring.log.at(-1)[1].action, "pulse");
  assert.deepEqual(sheet.log, []);
  pass(200);
  drawings.click({ x: 300, y: 200 });
  pass(200);
  assert(ring.visible, "The second ring gets its full time");
  pass(200);
  assert(!ring.visible);
});

test("without a protected ring the caller is told to wait", (t) => {
  const { drawings, ring } = setup(t, { ring: false });
  assert.equal(drawings.click({ x: 1, y: 1 }), false);
  assert.deepEqual(ring.log, []);
  const other = setup.call(null, { mock: { timers: { enable() {}, tick() {} } } });
  other.ring.gone = true;
  assert.equal(other.drawings.click({ x: 1, y: 1 }), false);
});

test("closed windows are left alone", (t) => {
  const { drawings, sheet } = setup(t);
  sheet.gone = true;
  drawings.prepare();
  drawings.mark(circle);
  drawings.clear();
  assert.deepEqual(sheet.log, []);
  drawings.close();
});

test("only a Windows that can hide a window from screenshots gets the ring", () => {
  for (const [platform, version, expected] of [
    ["win32", "10.0.22631", true],
    ["win32", "10.0.19041", true],
    ["win32", "10.0.18363", false],
    ["win32", "", false],
    ["darwin", "26.1.0", false],
    ["linux", "6.8.0", false],
  ])
    assert.equal(hidesFromScreenshots(platform, version), expected, version);
});
