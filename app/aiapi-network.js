const { WhisperGateway } = require("./vercel");
const { validModel, hasCapability } = require("./providers");

const base = "https://api.aiapi.network/v1";

// The list needs the key. Keep text models that see the screen and call tools.
async function aiapiNetworkModels(key, request = fetch) {
  if (!key) return [];
  const response = await request(base + "/models", {
    headers: { Authorization: "Bearer " + key },
    signal: AbortSignal.timeout(8000),
    redirect: "error",
  });
  if (!response.ok)
    throw Error("AI API (aiapi.network) model list unavailable.");
  const data = (await response.json())?.data;
  if (!Array.isArray(data))
    throw Error("AI API (aiapi.network) model list unavailable.");
  return data
    .filter(
      (model) =>
        model?.type === "text" &&
        validModel("aiapinetwork", model.id) &&
        hasCapability(model.features, "vision") &&
        hasCapability(model.features, "tools"),
    )
    .map(({ id }) => ({ id }))
    .sort((a, b) => a.id.localeCompare(b.id));
}

class AIAPINetwork extends WhisperGateway {
  static stream = true;
  static label = "AI API (aiapi.network)";
  static endpoint = base + "/chat/completions";
}

module.exports = { AIAPINetwork, aiapiNetworkModels };
