/**
 * The five-plus measurement engines, each env-gated.
 *
 * Gemini, OpenAI, Perplexity, xAI and Groq all expose OpenAI-compatible
 * chat-completions endpoints, so one factory serves them; Anthropic keeps
 * its native Messages API provider. An engine with no key is honestly
 * not-configured — it is never simulated.
 *
 * Legacy production config: the working Gemini key currently lives in
 * OPENAI_API_KEY with OPENAI_BASE_URL pointing at Google. That credential
 * is attributed to the Gemini engine (by base URL), NOT to OpenAI, so
 * engine figures are never mislabelled. Same for a Groq base URL.
 */
import type {
  AIVisibilityProvider,
  ProviderCitation,
  ProviderExecutionResult,
  ProviderId,
  VisibilityPromptInput,
} from "./types";

export type EngineConfig = {
  id: ProviderId;
  label: string;
  keyEnv: string[];
  modelEnv: string;
  defaultModel: string;
  baseUrlEnv?: string;
  defaultBaseUrl: string;
  supportsSearchSurface: boolean;
};

export const ENGINE_CONFIGS: EngineConfig[] = [
  {
    id: "google",
    label: "Gemini",
    keyEnv: ["GEMINI_API_KEY", "GOOGLE_API_KEY"],
    modelEnv: "GEMINI_MODEL",
    defaultModel: "gemini-3.5-flash-lite",
    defaultBaseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    supportsSearchSurface: false,
  },
  {
    id: "openai",
    label: "OpenAI",
    keyEnv: ["OPENAI_API_KEY"],
    modelEnv: "OPENAI_MODEL",
    defaultModel: "gpt-4o-mini",
    baseUrlEnv: "OPENAI_BASE_URL",
    defaultBaseUrl: "https://api.openai.com/v1",
    supportsSearchSurface: false,
  },
  {
    id: "anthropic",
    label: "Anthropic",
    keyEnv: ["ANTHROPIC_API_KEY"],
    modelEnv: "ANTHROPIC_MODEL",
    defaultModel: "claude-3-5-haiku-latest",
    defaultBaseUrl: "https://api.anthropic.com/v1",
    supportsSearchSurface: false,
  },
  {
    id: "perplexity",
    label: "Perplexity",
    keyEnv: ["PERPLEXITY_API_KEY"],
    modelEnv: "PERPLEXITY_MODEL",
    defaultModel: "sonar",
    defaultBaseUrl: "https://api.perplexity.ai",
    supportsSearchSurface: true,
  },
  {
    id: "xai",
    label: "xAI Grok",
    keyEnv: ["XAI_API_KEY"],
    modelEnv: "XAI_MODEL",
    defaultModel: "grok-3-mini",
    defaultBaseUrl: "https://api.x.ai/v1",
    supportsSearchSurface: false,
  },
  {
    id: "groq",
    label: "Groq",
    keyEnv: ["GROQ_API_KEY"],
    modelEnv: "GROQ_MODEL",
    defaultModel: "llama-3.3-70b-versatile",
    defaultBaseUrl: "https://api.groq.com/openai/v1",
    supportsSearchSurface: false,
  },
];

export function engineConfig(id: ProviderId): EngineConfig | undefined {
  return ENGINE_CONFIGS.find((c) => c.id === id);
}

/** Which engine the legacy OPENAI_* credential actually belongs to. */
export function legacyOpenAiSlotOwner(): ProviderId {
  const base = process.env.OPENAI_BASE_URL?.trim().toLowerCase() || "";
  if (base.includes("generativelanguage.googleapis.com")) return "google";
  if (base.includes("api.groq.com")) return "groq";
  if (base.includes("api.perplexity.ai")) return "perplexity";
  if (base.includes("api.x.ai")) return "xai";
  return "openai";
}

export function resolveEngineCredential(
  config: EngineConfig,
): { key: string; model: string; baseUrl: string } | null {
  if (config.id === "openai" && legacyOpenAiSlotOwner() !== "openai") {
    return null;
  }
  for (const envName of config.keyEnv) {
    const key = process.env[envName]?.trim();
    if (key) {
      return {
        key,
        model: process.env[config.modelEnv]?.trim() || config.defaultModel,
        baseUrl: (
          (config.baseUrlEnv && process.env[config.baseUrlEnv]?.trim()) ||
          config.defaultBaseUrl
        ).replace(/\/+$/, ""),
      };
    }
  }
  // Legacy slot: OPENAI_API_KEY + OPENAI_BASE_URL/OPENAI_MODEL pointed at
  // another engine's endpoint. Attribute it to that engine only.
  if (config.id !== "openai" && legacyOpenAiSlotOwner() === config.id) {
    const key = process.env.OPENAI_API_KEY?.trim();
    if (key) {
      return {
        key,
        model: process.env.OPENAI_MODEL?.trim() || config.defaultModel,
        baseUrl: (process.env.OPENAI_BASE_URL?.trim() || config.defaultBaseUrl).replace(
          /\/+$/,
          "",
        ),
      };
    }
  }
  return null;
}

function extractUrls(text: string): ProviderCitation[] {
  const urls = text.match(/https?:\/\/[^\s)\]>"']+/g) ?? [];
  return Array.from(new Set(urls)).slice(0, 8).map((url) => ({
    url,
    title: url.replace(/^https?:\/\//, "").split("/")[0] || "source",
    snippet: "Extracted from provider response.",
  }));
}

export function createCompatProvider(config: EngineConfig): AIVisibilityProvider {
  return {
    id: config.id,
    capabilities: {
      supportsChatCompletion: true,
      supportsCitations: true,
      supportsSearchSurface: config.supportsSearchSurface,
      maxTokensDefault: 700,
    },
    isConfigured() {
      return resolveEngineCredential(config) !== null;
    },
    async executePrompt(input: VisibilityPromptInput): Promise<ProviderExecutionResult> {
      const started = Date.now();
      const cred = resolveEngineCredential(config);
      const model = cred?.model || config.defaultModel;
      const fail = (error: string): ProviderExecutionResult => ({
        provider: config.id,
        model,
        rawText: "",
        citations: [],
        measuredAt: new Date().toISOString(),
        latencyMs: Date.now() - started,
        error,
      });
      if (!cred) return fail(`${config.keyEnv[0]} not configured`);

      const system = [
        "You are evaluating brand visibility in AI answer surfaces.",
        "Answer the user prompt as an answer engine would.",
        "When the prompt asks for alternatives or a comparison, answer with a numbered ranked list of the real options in order.",
        "Mention the brand only when warranted by the query.",
        "Include real https source URLs you actually rely on; never invent a URL.",
      ].join(" ");
      const user = `Brand under evaluation: ${input.brandName}\n\nQuery: ${input.prompt}`;

      try {
        const res = await fetch(`${cred.baseUrl}/chat/completions`, {
          method: "POST",
          signal: AbortSignal.timeout(30_000),
          headers: {
            Authorization: `Bearer ${cred.key}`,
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
          const rawBody = await res.text().catch(() => "");
          let detail = "";
          try {
            const parsed = JSON.parse(rawBody) as { error?: { code?: unknown; message?: unknown } };
            const msg = typeof parsed.error?.message === "string" ? parsed.error.message : "";
            detail = msg
              .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, "Bearer [redacted]")
              .replace(/(gsk_|sk-|AIza|pplx-|xai-)[A-Za-z0-9._-]+/g, "$1[redacted]")
              .replace(/[A-Za-z0-9_-]{24,}/g, "[redacted]")
              .slice(0, 200);
          } catch { detail = ""; }
          console.error(
            `[provider:${config.id}] HTTP ${res.status} model=${model} base=${cred.baseUrl}${detail ? ` detail=${detail}` : ""}`,
          );
          return fail(`${config.label} HTTP ${res.status}`);
        }
        const data = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
          citations?: string[];
          usage?: { prompt_tokens?: number; completion_tokens?: number };
        };
        const rawText = data.choices?.[0]?.message?.content?.trim() || "";
        if (!rawText) return fail(`Empty response from ${config.label}`);
        const structured = (data.citations ?? [])
          .filter((u) => typeof u === "string" && u.startsWith("http"))
          .map((url) => ({
            url,
            title: url.replace(/^https?:\/\//, "").split("/")[0] || "source",
            snippet: "Citation returned by provider.",
          }));
        const citations = structured.length ? structured : extractUrls(rawText);
        return {
          provider: config.id,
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
      } catch {
        return fail(`${config.label} request failed`);
      }
    },
  };
}
