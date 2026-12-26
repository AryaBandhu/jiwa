const { WhisperGateway } = require("./vercel");
const { routerModels } = require("./providers");

const base = "https://api.martllm.com/v1";

// The chat catalogue is public. Keep models that see the screen and call tools.
async function martllmModels(request = fetch) {
  const response = await request(base + "/models", {
    signal: AbortSignal.timeout(8000),
    redirect: "error",
  });
  if (!response.ok) throw Error("MartLLM model list unavailable.");
  const data = (await response.json())?.data;
  if (!Array.isArray(data)) throw Error("MartLLM model list unavailable.");
  const eligible = data.filter(
    (model) =>
      model?.type === "chat" &&
      model.available !== false &&
      typeof model.id === "string" &&
      Array.isArray(model.architecture?.input_modalities) &&
      Array.isArray(model.architecture?.output_modalities) &&
      model.architecture.output_modalities.includes("text") &&
      Array.isArray(model.supported_parameters),
  );
  const ids = new Set(routerModels(eligible).map(({ id }) => id));
  return [...ids].sort((a, b) => a.localeCompare(b)).map((id) => ({ id }));
}

class MartLLM extends WhisperGateway {
  static stream = true;
  static label = "MartLLM";
  static endpoint = base + "/chat/completions";
}

module.exports = { MartLLM, martllmModels };
