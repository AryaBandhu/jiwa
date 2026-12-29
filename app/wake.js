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
module.exports = {
  Listener,
  readWakePreference,
  serializeWakePreference,
  decideWakeRestore,
};

function readWakePreference(raw) {
  const text = String(raw || "").trim();
  if (!text || text === "off") return { mode: "off", provider: null };
  if (text === "local" || text === "live")
    return { mode: text, provider: null };
  try {
    const parsed = JSON.parse(text);
    if (parsed && (parsed.mode === "local" || parsed.mode === "live")) {
      return {
        mode: parsed.mode,
        provider: typeof parsed.provider === "string" ? parsed.provider : null,
      };
    }
  } catch {}
  return { mode: "off", provider: null };
}

function serializeWakePreference(mode, provider = null) {
  if (mode === "local")
    return JSON.stringify({ mode: "local", provider: null });
  if (mode === "live")
    return JSON.stringify({
      mode: "live",
      provider: typeof provider === "string" ? provider : null,
    });
  return "off";
}

function decideWakeRestore(saved, { direct = false, provider = null } = {}) {
  if (!saved || saved.mode === "off")
    return { action: "none", mode: "off", needsConfirm: false };
  if (saved.mode === "local")
    return { action: "start", mode: "local", needsConfirm: false };
  if (saved.mode === "live") {
    if (!direct) return { action: "saved", mode: "live", needsConfirm: false };
    if (saved.provider && saved.provider === provider)
      return { action: "start", mode: "live", needsConfirm: false };
    return { action: "confirm", mode: "live", needsConfirm: true };
  }
  return { action: "none", mode: "off", needsConfirm: false };
}
