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

const { EventEmitter } = require("node:events");
const {
  MAX_DIAGNOSTIC_LENGTH,
  POLICY_GUIDANCE,
  appendDiagnostic,
  formatWakeFailure,
  isPolicyBlocked,
  watchWakeProcess,
} = require("../app/wake");

function fakeChild() {
  const child = new EventEmitter();
  child.stderr = new EventEmitter();
  return child;
}

test("wake diagnostic reports stderr when stderr arrives before exit and close", () => {
  const child = fakeChild();
  const seen = [];
  watchWakeProcess(child, {
    isCurrent: () => true,
    onFail: (msg) => seen.push(msg),
  });
  child.stderr.emit("data", Buffer.from("Audio device unavailable\nmore info"));
  child.emit("exit", 1);
  assert.deepEqual(seen, []);
  child.emit("close", 1);
  assert.deepEqual(seen, ["Wake listener failed: Audio device unavailable"]);
});

test("wake diagnostic waits for stderr to drain when exit fires before stderr and close", () => {
  const child = fakeChild();
  const seen = [];
  watchWakeProcess(child, {
    isCurrent: () => true,
    onFail: (msg) => seen.push(msg),
  });
  child.emit("exit", 1);
  assert.deepEqual(seen, []);
  child.stderr.emit("data", Buffer.from("Windows speech recognizer missing\n"));
  child.emit("close", 1);
  assert.deepEqual(seen, [
    "Wake listener failed: Windows speech recognizer missing",
  ]);
});

test("wake diagnostic keeps spawn error handler", () => {
  const child = fakeChild();
  const seen = [];
  watchWakeProcess(child, {
    isCurrent: () => true,
    onFail: (msg) => seen.push(msg),
  });
  child.emit("error", new Error("spawn powershell.exe ENOENT"));
  child.emit("close", 1);
  assert.deepEqual(seen, ["Wake listener failed: spawn powershell.exe ENOENT"]);
});

test("wake diagnostic ignores intentional cancellation", () => {
  const child = fakeChild();
  let active = true;
  const seen = [];
  watchWakeProcess(child, {
    isCurrent: () => active,
    onFail: (msg) => seen.push(msg),
  });
  active = false;
  child.emit("exit", null);
  child.stderr.emit("data", Buffer.from("terminated"));
  child.emit("close", null);
  assert.deepEqual(seen, []);
});

test("wake diagnostic caps retained stderr while appending a large chunk", () => {
  const huge = "x".repeat(MAX_DIAGNOSTIC_LENGTH * 4);
  const capped = appendDiagnostic("", huge);
  assert.equal(capped.length, MAX_DIAGNOSTIC_LENGTH);
  assert.equal(appendDiagnostic(capped, "more").length, MAX_DIAGNOSTIC_LENGTH);
});

test("wake diagnostic gives actionable guidance when PowerShell blocks scripts", () => {
  const stderr =
    "File wake.ps1 cannot be loaded because running scripts is disabled on this system. For more information, see about_Execution_Policies. PSSecurityException";
  assert.equal(isPolicyBlocked(stderr), true);
  assert.equal(formatWakeFailure(stderr), POLICY_GUIDANCE);
});

test(
  "Windows PowerShell blocked-script case returns actionable guidance",
  { skip: process.platform !== "win32" },
  async () => {
    const fs = require("node:fs");
    const os = require("node:os");
    const path = require("node:path");
    const { spawn } = require("node:child_process");
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "jiwa-policy-"));
    const ps1 = path.join(dir, "blocked.ps1");
    fs.writeFileSync(ps1, "Write-Output 'READY'\n");
    try {
      const child = spawn(
        path.join(
          process.env.SystemRoot,
          "System32/WindowsPowerShell/v1.0/powershell.exe",
        ),
        [
          "-NoProfile",
          "-NonInteractive",
          "-ExecutionPolicy",
          "Restricted",
          "-File",
          ps1,
        ],
        { stdio: ["ignore", "pipe", "pipe"] },
      );
      const result = await new Promise((resolve) => {
        watchWakeProcess(child, {
          isCurrent: () => true,
          onFail: (message, meta) => resolve({ message, meta }),
        });
      });
      assert.equal(result.meta.blocked, true);
      assert.equal(result.message, POLICY_GUIDANCE);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  },
);
