// Electron and the update engine use a three-part SemVer. GitHub, the
// dashboard and native builds can additionally identify a hotfix revision.
const { version, jiwaRevision, build } = require("../package.json");
if (build && build.buildNumber !== jiwaRevision)
  throw Error("The native build number must match the Jiwa revision.");
module.exports = jiwaRevision ? version + "." + jiwaRevision : version;
