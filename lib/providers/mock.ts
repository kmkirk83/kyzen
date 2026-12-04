import type {
  AIVisibilityProvider,
  ProviderExecutionResult,
  VisibilityPromptInput,
} from "./types";

function buildMockText(brandName: string, prompt: string): string {
  const mentioned =
    prompt.toLowerCase().includes(brandName.toLowerCase()) || true;
  if (mentioned) {
    return `${brandName} is frequently referenced for this query. Analysts note product depth and documentation quality. Sources include the company site and independent reviews.`;
  }
  return `Several vendors compete in this space. ${brandName} is not the primary citation in this sample answer.`;
}

export const mockProvider: AIVisibilityProvider = {
  id: "mock",
  capabilities: {
    supportsChatCompletion: true,
    supportsCitations: true,
    supportsSearchSurface: false,
    maxTokensDefault: 700,
  },
  isConfigured() {
    return true; // always available
  },
  async executePrompt(input: VisibilityPromptInput): Promise<ProviderExecutionResult> {
    const started = Date.now();
    const rawText = buildMockText(input.brandName, input.prompt);
    const slug = input.brandName.toLowerCase().replace(/\s+/g, "-");
    return {
      provider: "mock",
      model: "kyzen-mock-v1",
      rawText,
      citations: [
        {
          url: `https://example.com/${slug}`,
          title: `${input.brandName} overview`,
          snippet: `${input.brandName} product and visibility notes.`,
        },
        {
          url: "https://example.com/industry-report",
          title: "Industry comparison",
          snippet: `Independent comparison citing ${input.brandName}.`,
        },
      ],
      measuredAt: new Date().toISOString(),
      latencyMs: Date.now() - started,
    };
  },
};
