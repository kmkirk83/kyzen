import { anthropicProvider } from "./anthropic";
import {
  createCompatProvider,
  ENGINE_CONFIGS,
  engineConfig,
  resolveEngineCredential,
} from "./engines";
import { mockProvider } from "./mock";
import type {
  AIVisibilityProvider,
  ProviderId,
  ProviderReadiness,
  ProviderExecutionResult,
  VisibilityPromptInput,
} from "./types";

const compatProviders = ENGINE_CONFIGS.filter((c) => c.id !== "anthropic").map(
  (c) => createCompatProvider(c),
);

export const LIVE_ENGINES: AIVisibilityProvider[] = [
  ...compatProviders.filter((p) => p.id === "google" || p.id === "openai"),
  anthropicProvider,
  ...compatProviders.filter((p) => p.id !== "google" && p.id !== "openai"),
];

const ALL_PROVIDERS: AIVisibilityProvider[] = [mockProvider, ...LIVE_ENGINES];
const byId = new Map<ProviderId, AIVisibilityProvider>(
  ALL_PROVIDERS.map((p) => [p.id, p]),
);

export function listProviders(): AIVisibilityProvider[] {
  return [...ALL_PROVIDERS];
}
export function getProvider(id: ProviderId): AIVisibilityProvider | undefined {
  return byId.get(id);
}
export function getConfiguredProviders(): AIVisibilityProvider[] {
  return ALL_PROVIDERS.filter((p) => p.isConfigured());
}
export function getConfiguredLiveProviders(): AIVisibilityProvider[] {
  return LIVE_ENGINES.filter((p) => p.isConfigured());
}
export function mockMeasurementAllowed(): boolean {
  return process.env.KYZEN_ALLOW_MOCK_MEASUREMENT === "1";
}

export function getProviderReadiness(): ProviderReadiness[] {
  return ALL_PROVIDERS.map((p) => {
    if (p.id === "mock") {
      return {
        id: p.id,
        label: "Mock (demo only)",
        status: mockMeasurementAllowed()
          ? ("configured" as const)
          : ("unsupported" as const),
        model: "kyzen-mock-v1",
        capabilities: p.capabilities,
      };
    }
    const config = engineConfig(p.id);
    const cred = config ? resolveEngineCredential(config) : null;
    return {
      id: p.id,
      label: config?.label ?? p.id,
      status: cred ? ("configured" as const) : ("not_configured" as const),
      model: cred?.model || config?.defaultModel,
      capabilities: p.capabilities,
    };
  });
}

export type EngineExecution = {
  engine: ProviderId;
  label: string;
  status: "measured" | "failed" | "not_configured";
  result?: ProviderExecutionResult;
  error?: string;
};

export async function executeAllEngines(
  input: VisibilityPromptInput,
  options?: { engines?: ProviderId[] },
): Promise<EngineExecution[]> {
  const wanted = options?.engines?.length ? new Set(options.engines) : null;
  const targets = LIVE_ENGINES.filter((p) => !wanted || wanted.has(p.id));
  return Promise.all(
    targets.map(async (p): Promise<EngineExecution> => {
      const label = engineConfig(p.id)?.label ?? p.id;
      if (!p.isConfigured()) return { engine: p.id, label, status: "not_configured" };
      try {
        const result = await p.executePrompt(input);
        if (result.error || !result.rawText) {
          return { engine: p.id, label, status: "failed", result, error: result.error || "Empty response" };
        }
        return { engine: p.id, label, status: "measured", result };
      } catch {
        return { engine: p.id, label, status: "failed", error: "Provider execution failed" };
      }
    }),
  );
}

export async function executeAllConfigured(
  input: VisibilityPromptInput,
  options?: { includeMockIfNoLive?: boolean; engines?: ProviderId[] },
): Promise<ProviderExecutionResult[]> {
  const executions = await executeAllEngines(input, { engines: options?.engines });
  const results = executions.filter((e) => e.result).map((e) => e.result as ProviderExecutionResult);
  if (results.length === 0 && options?.includeMockIfNoLive && mockMeasurementAllowed()) {
    return [await mockProvider.executePrompt(input)];
  }
  return results;
}

export async function resolveSingleProvider(
  brandName: string,
  prompt: string,
): Promise<ProviderExecutionResult> {
  const configured = getConfiguredLiveProviders();
  let lastFailure: ProviderExecutionResult | null = null;
  for (const p of configured) {
    const result = await p.executePrompt({ brandName, prompt });
    if (!result.error && result.rawText) return result;
    lastFailure = result;
  }
  if (lastFailure) return lastFailure;
  if (mockMeasurementAllowed()) return mockProvider.executePrompt({ brandName, prompt });
  return {
    provider: "google",
    model: engineConfig("google")?.defaultModel ?? "unknown",
    rawText: "",
    citations: [],
    measuredAt: new Date().toISOString(),
    latencyMs: 0,
    error:
      "No live AI engine configured. Set GEMINI_API_KEY, OPENAI_API_KEY, ANTHROPIC_API_KEY, PERPLEXITY_API_KEY, XAI_API_KEY or GROQ_API_KEY.",
  };
}
