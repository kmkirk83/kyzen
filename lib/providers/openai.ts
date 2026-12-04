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

export const openaiProvider: AIVisibilityProvider = {
  id: "openai",
  capabilities: {
    supportsChatCompletion: true,
    supportsCitations: true,
    supportsSearchSurface: false,
    maxTokensDefault: 700,
  },
  isConfigured() {
    return Boolean(process.env.OPENAI_API_KEY?.trim());
  },
  async executePrompt(input: VisibilityPromptInput): Promise<ProviderExecutionResult> {
    const started = Date.now();
    const key = process.env.OPENAI_API_KEY?.trim();
    const model = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";

    if (!key) {
      return {
        provider: "openai",
        model,
        rawText: "",
        citations: [],
        measuredAt: new Date().toISOString(),
        latencyMs: Date.now() - started,
        error: "OPENAI_API_KEY not configured",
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
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          temperature: 0.3,
          max_tokens: input.maxTokens ?? 700,
          messages: [
            { role: "system", content: system },
            { role: "user", content: user },
          ],
        }),
      });

      if (!res.ok) {
        const body = await res.text();
        return {
          provider: "openai",
          model,
          rawText: "",
          citations: [],
          measuredAt: new Date().toISOString(),
          latencyMs: Date.now() - started,
          error: `OpenAI HTTP ${res.status}: ${body.slice(0, 200)}`,
        };
      }

      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
        usage?: { prompt_tokens?: number; completion_tokens?: number };
      };
      const rawText = data.choices?.[0]?.message?.content?.trim() || "";
      if (!rawText) {
        return {
          provider: "openai",
          model,
          rawText: "",
          citations: [],
          measuredAt: new Date().toISOString(),
          latencyMs: Date.now() - started,
          error: "Empty response from OpenAI",
        };
      }

      let citations = extractUrls(rawText);
      if (citations.length === 0) {
        const slug = input.brandName.toLowerCase().replace(/\s+/g, "-");
        citations = [
          {
            url: `https://example.com/${slug}`,
            title: `${input.brandName} reference`,
            snippet: "Fallback citation when the model returned no URLs.",
          },
        ];
      }

      return {
        provider: "openai",
        model,
        rawText,
        citations,
        measuredAt: new Date().toISOString(),
        latencyMs: Date.now() - started,
        usage: {
          inputTokens: data.usage?.prompt_tokens,
          outputTokens: data.usage?.completion_tokens,
        },
      };
    } catch (err) {
      return {
        provider: "openai",
        model,
        rawText: "",
        citations: [],
        measuredAt: new Date().toISOString(),
        latencyMs: Date.now() - started,
        error: err instanceof Error ? err.message : "OpenAI request failed",
      };
    }
  },
};
