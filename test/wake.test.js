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
  assert.deepEqual(
    decideWakeRestore(readWakePreference("live"), {
      direct: true,
      provider: "gemini",
    }),
    { action: "confirm", mode: "live", needsConfirm: true },
  );
});

// Simulated restart harness for app/jiwa.js with mocked electron and child_process.
function createJiwaHarness({ userData, providerState }) {
  const { EventEmitter } = require("node:events");
  const { Readable } = require("node:stream");
  const Module = require("node:module");
  const path = require("node:path");
  const childProcess = require("node:child_process");
  const jiwaPath = require.resolve("../app/jiwa");
  const savedJiwa = require.cache[jiwaPath];
  const origLoad = Module._load;
  const origSpawn = childProcess.spawn;
  const origPlatform = Object.getOwnPropertyDescriptor(process, "platform");
  const handlers = {};
  const spawned = [];
  const events = [];
  let win;

  class FakeWindow extends EventEmitter {
    constructor() {
      super();
      this.webContents = {
        mainFrame: {},
        setWindowOpenHandler() {},
        on() {},
        send(ch, payload) {
          if (ch === "jiwa:event") events.push(payload);
        },
      };
      if (!win) win = this;
    }
    removeMenu() {}
    loadFile() {}
    setIgnoreMouseEvents() {}
    setContentProtection() {}
    isDestroyed() {
      return false;
    }
    isFocused() {
      return true;
    }
    restore() {}
    show() {}
    focus() {}
    minimize() {}
    hide() {}
  }

  const fakeElectron = {
    BrowserWindow: FakeWindow,
    ipcMain: {
      handle(name, fn) {
        handlers[name] = fn;
      },
    },
    app: {
      getPath: () => userData,
      quit() {},
    },
    shell: { openExternal: async () => {} },
    nativeTheme: { themeSource: "system" },
    screen: {
      getPrimaryDisplay: () => ({
        workArea: { x: 0, y: 0, width: 1280, height: 720 },
      }),
    },
  };

  Object.defineProperty(process, "platform", { value: "win32" });
  childProcess.spawn = () => {
    const child = new EventEmitter();
    child.stdout = new Readable({ read() {} });
    child.kill = () => {};
    spawned.push(child);
    return child;
  };
  Module._load = function (request, parent, isMain) {
    if (request === "electron") return fakeElectron;
    return origLoad.call(this, request, parent, isMain);
  };
  delete require.cache[jiwaPath];
  let handle;
  try {
    const jiwa = require("../app/jiwa");
    handle = jiwa.start({
      hidden: true,
      state: () => ({ active: false, voice: false, ...providerState }),
      stop() {},
      dispatch: async () => {},
      panel: async () => {},
    });
  } finally {
    Module._load = origLoad;
    childProcess.spawn = origSpawn;
    if (origPlatform) Object.defineProperty(process, "platform", origPlatform);
    if (savedJiwa) require.cache[jiwaPath] = savedJiwa;
    else delete require.cache[jiwaPath];
  }

  const ready = () => {
    childProcess.spawn = () => {
      const child = new EventEmitter();
      child.stdout = new Readable({ read() {} });
      child.kill = () => {};
      spawned.push(child);
      return child;
    };
    try {
      win.emit("ready-to-show");
    } finally {
      childProcess.spawn = origSpawn;
    }
  };
  const action = (op, data) => {
    childProcess.spawn = () => {
      const child = new EventEmitter();
      child.stdout = new Readable({ read() {} });
      child.kill = () => {};
      spawned.push(child);
      return child;
    };
    try {
      return handlers["jiwa:action"](
        { sender: win.webContents, senderFrame: win.webContents.mainFrame },
        op,
        data,
      );
    } finally {
      childProcess.spawn = origSpawn;
    }
  };
  const emitLine = (child, line) => {
    child.stdout.push(line + "\n");
  };
  const wakeFile = path.join(userData, "jiwa-wake.txt");
  return { handle, win, spawned, events, ready, action, emitLine, wakeFile };
}

test("simulated restart: listener failure before READY does not persist or relaunch", async () => {
  const fs = require("node:fs");
  const os = require("node:os");
  const path = require("node:path");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "jiwa-wake-"));
  try {
    const first = createJiwaHarness({
      userData: dir,
      providerState: { direct: true, provider: "gemini" },
    });
    first.ready();
    await first.action("wake", "live");
    assert.equal(first.spawned.length, 1);
    // Simulate exit before READY.
    first.spawned[0].emit("exit", 1);
    assert.equal(fs.existsSync(first.wakeFile), false);

    const second = createJiwaHarness({
      userData: dir,
      providerState: { direct: true, provider: "gemini" },
    });
    second.ready();
    assert.equal(second.spawned.length, 0);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("simulated restart: READY persists live wake, provider change requires confirm, non-direct pauses, explicit off clears", async () => {
  const fs = require("node:fs");
  const os = require("node:os");
  const path = require("node:path");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "jiwa-wake-"));
  try {
    // 1. Enable live wake on Gemini and emit READY.
    const s1 = createJiwaHarness({
      userData: dir,
      providerState: { direct: true, provider: "gemini" },
    });
    s1.ready();
    await s1.action("wake", "live");
    assert.equal(s1.spawned.length, 1);
    s1.emitLine(s1.spawned[0], "READY");
    await new Promise((r) => setImmediate(r));
    assert.deepEqual(readWakePreference(fs.readFileSync(s1.wakeFile, "utf8")), {
      mode: "live",
      provider: "gemini",
    });

    // Temporary voice session pause does not clear saved preference.
    s1.handle.notify("voice", "Listening");
    assert.deepEqual(readWakePreference(fs.readFileSync(s1.wakeFile, "utf8")), {
      mode: "live",
      provider: "gemini",
    });

    // 2. Restart on same provider -> auto-launches.
    const s2 = createJiwaHarness({
      userData: dir,
      providerState: { direct: true, provider: "gemini" },
    });
    s2.ready();
    assert.equal(s2.spawned.length, 1);

    // 3. Restart on different direct provider -> requires confirmation, does NOT auto-launch.
    const s3 = createJiwaHarness({
      userData: dir,
      providerState: { direct: true, provider: "openai" },
    });
    s3.ready();
    assert.equal(s3.spawned.length, 0);
    const st3 = await s3.action("state");
    assert.equal(st3.savedWake, "live");
    assert.equal(st3.wakeProvider, "gemini");
    assert.equal(st3.wakeNeedsConfirm, true);

    // 4. Restart on non-direct provider -> stays saved/paused, does NOT auto-launch.
    const s4 = createJiwaHarness({
      userData: dir,
      providerState: { direct: false, provider: "local" },
    });
    s4.ready();
    assert.equal(s4.spawned.length, 0);
    const st4 = await s4.action("state");
    assert.equal(st4.savedWake, "live");
    assert.equal(st4.wakeNeedsConfirm, false);

    // 5. Explicit off clears preference even with no listener running.
    await s4.action("wake", "off");
    assert.equal(fs.readFileSync(s4.wakeFile, "utf8"), "off");
    const s5 = createJiwaHarness({
      userData: dir,
      providerState: { direct: true, provider: "gemini" },
    });
    s5.ready();
    assert.equal(s5.spawned.length, 0);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("simulated restart: provider switch before READY does not persist the wrong provider", async () => {
  const fs = require("node:fs");
  const os = require("node:os");
  const path = require("node:path");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "jiwa-wake-"));
  try {
    const providerState = { direct: true, provider: "gemini" };
    const s = createJiwaHarness({ userData: dir, providerState });
    s.ready();
    await s.action("wake", "live");
    assert.equal(s.spawned.length, 1);
    // Switch provider before listener reports READY.
    providerState.provider = "openai";
    s.emitLine(s.spawned[0], "READY");
    await new Promise((r) => setImmediate(r));
    assert.equal(fs.existsSync(s.wakeFile), false);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("simulated restart: local wake persists across temporary stop and restarts automatically", async () => {
  const fs = require("node:fs");
  const os = require("node:os");
  const path = require("node:path");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "jiwa-wake-"));
  try {
    const s1 = createJiwaHarness({
      userData: dir,
      providerState: { direct: false, provider: "local" },
    });
    s1.ready();
    await s1.action("wake", "local");
    s1.emitLine(s1.spawned[0], "READY");
    await new Promise((r) => setImmediate(r));
    assert.deepEqual(readWakePreference(fs.readFileSync(s1.wakeFile, "utf8")), {
      mode: "local",
      provider: null,
    });
    // Temporary session stop does not wipe saved local wake.
    await s1.action("stop");
    assert.deepEqual(readWakePreference(fs.readFileSync(s1.wakeFile, "utf8")), {
      mode: "local",
      provider: null,
    });

    const s2 = createJiwaHarness({
      userData: dir,
      providerState: { direct: false, provider: "local" },
    });
    s2.ready();
    assert.equal(s2.spawned.length, 1);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
