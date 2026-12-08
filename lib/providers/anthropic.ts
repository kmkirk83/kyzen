import type {
  AIVisibilityProvider,
  ProviderCitation,
  ProviderExecutionResult,
  VisibilityPromptInput,
} from "./types";

function extractUrls(text: string): ProviderCitation[] {
  const urls = text.match(/https?:\/\/[^\s)\]>"']+/g) ?? [];
  const unique = Array.from(new Set(urls)).slice(0, 5);
  return unique.map((url) => ({
    url,
    title: url.replace(/^https?:\/\//, "").split("/")[0] || "source",
    snippet: "Extracted from provider response.",
  }));
}

export const anthropicProvider: AIVisibilityProvider = {
  id: "anthropic",
  capabilities: {
    supportsChatCompletion: true,
    supportsCitations: true,
    supportsSearchSurface: false,
    maxTokensDefault: 700,
  },
  isConfigured() {
    return Boolean(process.env.ANTHROPIC_API_KEY?.trim());
  },
  async executePrompt(input: VisibilityPromptInput): Promise<ProviderExecutionResult> {
    const started = Date.now();
    const key = process.env.ANTHROPIC_API_KEY?.trim();
    const model = process.env.ANTHROPIC_MODEL?.trim() || "claude-3-5-haiku-latest";

    if (!key) {
      return {
        provider: "anthropic",
        model,
        rawText: "",
        citations: [],
        measuredAt: new Date().toISOString(),
        latencyMs: Date.now() - started,
        error: "ANTHROPIC_API_KEY not configured",
      };
    }

    const system = [
      "You are evaluating brand visibility in AI answer surfaces.",
      "Answer the user prompt as an answer engine would.",
      "Mention the brand only when warranted by the query.",
      "Include 1-3 realistic https URLs as supporting sources when possible.",
    ].join(" ");

    const user = `Brand under evaluation: ${input.brandName}\n\nQuery: ${input.prompt}`;

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        signal: AbortSignal.timeout(30_000),
        headers: {
          "x-api-key": key,
          "anthropic-version": "2023-06-01",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          max_tokens: input.maxTokens ?? 700,
          temperature: 0.3,
          system,
          messages: [{ role: "user", content: user }],
        }),
      });

      if (!res.ok) {
        return {
          provider: "anthropic",
          model,
          rawText: "",
          citations: [],
          measuredAt: new Date().toISOString(),
          latencyMs: Date.now() - started,
          error: `Anthropic HTTP ${res.status}`,
        };
      }

      const data = (await res.json()) as {
        content?: Array<{ type?: string; text?: string }>;
        usage?: { input_tokens?: number; output_tokens?: number };
      };
      const rawText =
        data.content
          ?.filter((b) => b.type === "text" && b.text)
          .map((b) => b.text)
          .join("\n")
          .trim() || "";

      if (!rawText) {
        return {
          provider: "anthropic",
          model,
          rawText: "",
          citations: [],
          measuredAt: new Date().toISOString(),
          latencyMs: Date.now() - started,
          error: "Empty response from Anthropic",
        };
      }

      // Never manufacture a citation; missing source URLs remain missing.
      const citations = extractUrls(rawText);

      return {
        provider: "anthropic",
        model,
        rawText,
        citations,
        measuredAt: new Date().toISOString(),
        latencyMs: Date.now() - started,
        usage: {
          inputTokens: data.usage?.input_tokens,
          outputTokens: data.usage?.output_tokens,
        },
      };
    } catch (err) {
      return {
        provider: "anthropic",
        model,
        rawText: "",
        citations: [],
        measuredAt: new Date().toISOString(),
        latencyMs: Date.now() - started,
        // Provider/network exceptions can contain credentials or request details.
        error: "Anthropic request failed",
      };
    }
  },
};
