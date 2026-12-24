/**
 * Provider abstraction for Kyzen multi-engine measurement.
 * Additive design — existing single-provider callers remain valid.
 */

export type ProviderId =
  | "mock"
  | "openai"
  | "anthropic"
  | "google"
  | "xai"
  | "perplexity"
  | "groq";

export type ProviderCapabilities = {
  supportsChatCompletion: boolean;
  supportsCitations: boolean;
  /** True only when the provider can observe a real search/answer surface */
  supportsSearchSurface: boolean;
  maxTokensDefault: number;
};

export type VisibilityPromptInput = {
  brandName: string;
  prompt: string;
  surface?: "answer_engines" | "assistants" | "search_overviews";
  organizationId?: string;
  maxTokens?: number;
};

export type ProviderCitation = {
  url: string;
  title: string;
  snippet: string;
};

export type ProviderExecutionResult = {
  provider: ProviderId;
  model: string;
  rawText: string;
  citations: ProviderCitation[];
  measuredAt: string;
  latencyMs: number;
  usage?: {
    inputTokens?: number;
    outputTokens?: number;
  };
  /** Set when this engine failed; rawText may be empty */
  error?: string;
};

export interface AIVisibilityProvider {
  id: ProviderId;
  capabilities: ProviderCapabilities;
  isConfigured(): boolean;
  executePrompt(input: VisibilityPromptInput): Promise<ProviderExecutionResult>;
}

export type ProviderReadinessStatus =
  | "configured"
  | "not_configured"
  | "unsupported"
  | "unknown";

export type ProviderReadiness = {
  id: ProviderId;
  label: string;
  status: ProviderReadinessStatus;
  model?: string;
  capabilities: ProviderCapabilities;
};
