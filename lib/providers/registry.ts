import { anthropicProvider } from "./anthropic";
import { mockProvider } from "./mock";
import { openaiProvider } from "./openai";
import type {
  AIVisibilityProvider,
  ProviderId,
  ProviderReadiness,
  ProviderExecutionResult,
  VisibilityPromptInput,
} from "./types";

const ALL_PROVIDERS: AIVisibilityProvider[] = [
  mockProvider,
  openaiProvider,
  anthropicProvider,
  // Future: googleProvider, xaiProvider, perplexityProvider
];

const byId = new Map<ProviderId, AIVisibilityProvider>(
  ALL_PROVIDERS.map((p) => [p.id, p]),
);

export function listProviders(): AIVisibilityProvider[] {
  return [...ALL_PROVIDERS];
}

export function getProvider(id: ProviderId): AIVisibilityProvider | undefined {
  return byId.get(id);
}

/** Providers that report themselves as configured (mock is always included). */
export function getConfiguredProviders(): AIVisibilityProvider[] {
  return ALL_PROVIDERS.filter((p) => p.isConfigured());
}

/** Live (non-mock) providers that are configured. */
export function getConfiguredLiveProviders(): AIVisibilityProvider[] {
  return ALL_PROVIDERS.filter((p) => p.id !== "mock" && p.isConfigured());
}

export function getProviderReadiness(): ProviderReadiness[] {
  return ALL_PROVIDERS.map((p) => {
    if (p.id === "mock") {
      return {
        id: p.id,
        status: "configured" as const,
        model: "kyzen-mock-v1",
        capabilities: p.capabilities,
      };
    }
    const configured = p.isConfigured();
    return {
      id: p.id,
      status: configured ? ("configured" as const) : ("not_configured" as const),
      model:
        p.id === "openai"
          ? process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini"
          : p.id === "anthropic"
            ? process.env.ANTHROPIC_MODEL?.trim() || "claude-3-5-haiku-latest"
            : undefined,
      capabilities: p.capabilities,
    };
  });
}

/**
 * Execute all configured providers independently.
 * Partial success is preserved — failures are returned with an error field.
 */
export async function executeAllConfigured(
  input: VisibilityPromptInput,
  options?: { includeMockIfNoLive?: boolean; engines?: ProviderId[] },
): Promise<ProviderExecutionResult[]> {
  let targets = getConfiguredProviders();

  if (options?.engines?.length) {
    const wanted = new Set(options.engines);
    targets = targets.filter((p) => wanted.has(p.id));
  }

  // Prefer live engines; include mock only when no live engines are configured
  // or when explicitly requested.
  const live = targets.filter((p) => p.id !== "mock");
  if (live.length > 0 && options?.includeMockIfNoLive !== true) {
    targets = live;
  }

  if (targets.length === 0) {
    targets = [mockProvider];
  }

  const settled = await Promise.allSettled(
    targets.map((p) => p.executePrompt(input)),
  );

  return settled.map((result, idx) => {
    const provider = targets[idx];
    if (result.status === "fulfilled") {
      return result.value;
    }
    return {
      provider: provider.id,
      model: "unknown",
      rawText: "",
      citations: [],
      measuredAt: new Date().toISOString(),
      latencyMs: 0,
      error:
        result.reason instanceof Error
          ? result.reason.message
          : "Provider execution rejected",
    };
  });
}

/** Compatibility helper used by the existing single-provider path. */
export async function resolveSingleProvider(
  brandName: string,
  prompt: string,
): Promise<ProviderExecutionResult> {
  // Preserve historic preference order: OpenAI → Anthropic → mock
  for (const id of ["openai", "anthropic", "mock"] as ProviderId[]) {
    const p = getProvider(id);
    if (!p || !p.isConfigured()) continue;
    const result = await p.executePrompt({ brandName, prompt });
    if (!result.error) return result;
  }
  // Absolute fallback
  return mockProvider.executePrompt({ brandName, prompt });
}
