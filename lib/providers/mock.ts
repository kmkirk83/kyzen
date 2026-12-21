import type {
  AIVisibilityProvider,
  ProviderExecutionResult,
  VisibilityPromptInput,
} from "./types";

function buildMockText(brandName: string): string {
  return [
    `[MOCK SIMULATION] ${brandName} is the subject of this deterministic sample response.`,
    "This output is not a live AI engine result and does not represent independently verified brand visibility.",
    "No source citations are supplied by the mock provider.",
  ].join(" ");
}

export const mockProvider: AIVisibilityProvider = {
  id: "mock",
  capabilities: {
    supportsChatCompletion: true,
    supportsCitations: false,
    supportsSearchSurface: false,
    maxTokensDefault: 700,
  },
  isConfigured() {
    return true;
  },
  async executePrompt(input: VisibilityPromptInput): Promise<ProviderExecutionResult> {
    const started = Date.now();
    const rawText = buildMockText(input.brandName);
    return {
      provider: "mock",
      model: "kyzen-mock-v1",
      rawText,
      citations: [],
      measuredAt: new Date().toISOString(),
      latencyMs: Date.now() - started,
    };
  },
};
