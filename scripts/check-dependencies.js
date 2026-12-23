// npm's automatic peer installation also pulls in Squirrel.Windows. We ship
// NSIS, so .npmrc leaves peer installation to us. Check every other peer.
const { spawnSync } = require("node:child_process");
const { checkProject } = require("./check-lockfile");

checkProject();

const args = ["ls", "--all", "--json"];
const result = process.env.npm_execpath
  ? spawnSync(process.execPath, [process.env.npm_execpath, ...args], {
      encoding: "utf8",
    })
  : spawnSync(process.platform === "win32" ? "npm.cmd" : "npm", args, {
      encoding: "utf8",
      shell: process.platform === "win32",
    });
if (result.error) throw result.error;
const stdout = (result.stdout || "").trim();
if (!stdout)
  throw Error(
    result.stderr?.trim() ||
      `npm could not inspect the dependency tree (exit ${result.status}).`,
  );
let tree;
try {
  tree = JSON.parse(stdout);
} catch {
  throw Error(
    result.stderr?.trim() ||
      `npm returned invalid JSON while inspecting dependencies (exit ${result.status}).`,
  );
}
const problems = tree.problems || [];
const unexpected = problems.filter(
  (p) =>
    !/^missing: electron-builder-squirrel-windows@[^,]+, required by app-builder-lib@\S+$/.test(
      p,
    ),
);
if (unexpected.length) throw Error(unexpected.join("\n"));
if (
  result.status !== 0 &&
  !(tree.error?.code === "ELSPROBLEMS" && problems.length)
)
  throw Error(result.stderr || "npm could not inspect the dependency tree.");
console.log("Checked lockfile integrity metadata and installed dependencies.");
