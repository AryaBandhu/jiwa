const spec = require("./wake.json");
class Listener {
  until = 0;
  hear(raw, now = Date.now(), requirePrefix = false) {
    let s = raw
      .trim()
      .toLowerCase()
      .replace(/[,.!?]+/g, "")
      .replace(/\s+/g, " ");
    const prefix = spec.wake.find((p) => s === p || s.startsWith(p + " "));
    if (prefix) s = s.slice(prefix.length).trim();
    const command = Object.keys(spec.commands).find((k) =>
      spec.commands[k].includes(s),
    );
    if (command === "stop") return "stop";
    if (!prefix && (requirePrefix || now >= this.until)) return;
    if (command === "sleep") {
      this.until = 0;
      return command;
    }
    if (!command && (!prefix || s)) return;
    this.until = now + 30000;
    return command || "wake";
  }
  // A phrase heard without enough confidence never runs. Stop still stops.
  // A command said with the wake words is named back, so the person can say
  // it again. Anything else, such as noise near the wake words, is ignored.
  doubt(raw) {
    const s = raw
      .trim()
      .toLowerCase()
      .replace(/[,.!?]+/g, "")
      .replace(/\s+/g, " ");
    const prefix = spec.wake.find((p) => s.startsWith(p + " "));
    const rest = prefix ? s.slice(prefix.length).trim() : s;
    const command = Object.keys(spec.commands).find((k) =>
      spec.commands[k].includes(rest),
    );
    if (command === "stop") return "stop";
    if (prefix && command) return command;
  }
}
const MAX_DIAGNOSTIC_LENGTH = 512;
const POLICY_BLOCKED_RE =
  /running scripts is disabled|PSSecurityException|execution policy|cannot be loaded because/i;
const POLICY_GUIDANCE =
  "Windows PowerShell execution policy blocked Jiwa's speech script. Check Get-ExecutionPolicy -List or ask your IT administrator to allow packaged scripts.";

function appendDiagnostic(current, chunk, limit = MAX_DIAGNOSTIC_LENGTH) {
  if (current.length >= limit) return current;
  return current + String(chunk).slice(0, limit - current.length);
}

function isPolicyBlocked(stderr = "") {
  return POLICY_BLOCKED_RE.test(stderr);
}

function formatWakeFailure(stderr = "", err) {
  if (isPolicyBlocked(stderr)) return POLICY_GUIDANCE;
  const detail = (
    stderr.trim().split(/\r?\n/)[0] ||
    err?.message ||
    ""
  ).slice(0, 160);
  return detail
    ? `Wake listener failed: ${detail}`
    : "Check microphone permission and Windows English (US) speech.";
}

function watchWakeProcess(child, { isCurrent, onFail }) {
  let stderr = "";
  let done = false;
  child.stderr?.on("data", (chunk) => {
    stderr = appendDiagnostic(stderr, chunk);
  });
  const finish = (err) => {
    if (done || !isCurrent()) return;
    done = true;
    onFail(formatWakeFailure(stderr, err), {
      blocked: isPolicyBlocked(stderr),
      stderr,
      err,
    });
  };
  child.on("error", finish);
  // Wait for close so buffered stderr has drained even if exit fires first.
  child.on("close", () => finish());
}

module.exports = {
  Listener,
  MAX_DIAGNOSTIC_LENGTH,
  POLICY_GUIDANCE,
  appendDiagnostic,
  isPolicyBlocked,
  formatWakeFailure,
  watchWakeProcess,
};
