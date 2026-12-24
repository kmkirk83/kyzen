/**
 * Evidence-backed visibility measurement workflow.
 * Provider resolution via lib/providers registry.
 * Multi-engine: runMultiEngineMeasurement with partial success.
 */

import { compositeScore } from "@/lib/visibility-summary";
import type { EngineRank } from "@/lib/geo-rank";
import {
  aggregateEngineActuals,
  scoreEngineResponse,
  type EngineActual,
  type EngineActualsAggregate,
} from "@/lib/engine-actuals";
import {
  resolveSingleProvider,
  executeAllEngines,
  getProviderReadiness,
  type ProviderExecutionResult,
  type ProviderId,
} from "@/lib/providers";

export const SCORING_VERSION = "v2.0.0-actuals";

export type Citation = {
  url: string;
  title: string;
  snippet: string;
};

export type ProviderResponse = {
  provider: string;
  model: string;
  rawText: string;
  citations: Citation[];
  measuredAt: string;
  latencyMs?: number;
  error?: string;
};

export type MeasurementRun = {
  id: string;
  organizationId: string;
  brandId: string;
  brandName: string;
  prompt: string;
  surface: "answer_engines" | "assistants" | "search_overviews";
  response: ProviderResponse;
  scores: {
    coverage: number;
    trust: number;
    sentiment: number;
    overall: number;
  };
  evidence?: {
    mentioned: boolean;
    mentionCount: number;
    firstMentionOffset: number | null;
    isLive: boolean;
    rank?: number | null;
    rankListSize?: number | null;
    visibilityScore?: number | null;
    securityScore?: number | null;
  };
  engineActuals?: EngineActualsAggregate;
  scoringVersion: string;
  createdAt: string;
  status?: "succeeded" | "failed";
  engineRanks?: EngineRank[];
  trackGeoRanks?: boolean;
};

const memoryStore: MeasurementRun[] = [];

function newId() {
  return `run_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function hasDatabase() {
  return Boolean(process.env.DATABASE_URL?.trim());
}

export function extractMentionEvidence(rawText: string, brandName: string) {
  const text = rawText || "";
  const brand = brandName.trim();
  if (!brand) {
    return { mentioned: false, mentionCount: 0, firstMentionOffset: null as number | null };
  }
  const lower = text.toLowerCase();
  const brandLower = brand.toLowerCase();
  const mentionCount = Math.max(0, lower.split(brandLower).length - 1);
  const firstIdx = lower.indexOf(brandLower);
  return {
    mentioned: mentionCount > 0,
    mentionCount,
    firstMentionOffset: firstIdx >= 0 ? firstIdx : null,
  };
}

function toProviderResponse(result: ProviderExecutionResult): ProviderResponse {
  return {
    provider: result.provider,
    model: result.model,
    rawText: result.rawText,
    citations: result.citations,
    measuredAt: result.measuredAt,
    latencyMs: result.latencyMs,
    error: result.error,
  };
}

export async function resolveProviderResponse(
  brandName: string,
  prompt: string,
): Promise<ProviderResponse> {
  const result = await resolveSingleProvider(brandName, prompt);
  if (result.error) {
    console.info("[measurement] provider error", result.provider, result.error);
  } else {
    console.info("[measurement] using provider=", result.provider);
  }
  return toProviderResponse(result);
}

export function getProviderCapabilities() {
  const readiness = getProviderReadiness();
  const openai = readiness.find((r) => r.id === "openai");
  const anthropic = readiness.find((r) => r.id === "anthropic");
  return {
    openaiConfigured: openai?.status === "configured",
    anthropicConfigured: anthropic?.status === "configured",
    livePreferred: readiness.some(
      (r) => r.id !== "mock" && r.status === "configured",
    ),
    openaiModel: openai?.model || "gpt-4o-mini",
    openaiBaseUrl:
      process.env.OPENAI_BASE_URL?.trim() || "https://api.openai.com/v1",
    anthropicModel: anthropic?.model || "claude-3-5-haiku-latest",
    readiness,
  };
}

export function scoreFromResponse(response: ProviderResponse, brandName: string) {
  const mention = extractMentionEvidence(response.rawText, brandName);
  const text = response.rawText.toLowerCase();
  const actual = scoreEngineResponse({
    engine: response.provider,
    model: response.model,
    brandName,
    rawText: response.rawText,
    citations: response.citations,
    measuredAt: response.measuredAt,
  });
  const coverage = actual.visibilityScore ?? 0;
  const trust = actual.securityScore ?? 0;
  const positive = (text.match(/\b(strong|leading|trusted|quality|recommended)\b/g) || []).length;
  const negative = (text.match(/\b(weak|unknown|absent|poor|missing)\b/g) || []).length;
  const sentiment = Math.max(
    0,
    Math.min(100, 50 + positive * 12 - negative * 15 + (mention.mentioned ? 10 : -10)),
  );
  const overall = compositeScore(coverage, trust, sentiment);
  return {
    coverage,
    trust,
    sentiment,
    overall,
    evidence: {
      ...mention,
      isLive: response.provider !== "mock" && !response.error,
      rank: actual.rank,
      rankListSize: actual.rankListSize,
      visibilityScore: actual.visibilityScore,
      securityScore: actual.securityScore,
    },
  };
}

type EvalRow = {
  id: string;
  organizationId: string;
  brandId: string | null;
  brandName: string;
  prompt: string;
  surface: string;
  provider: string;
  model: string;
  rawResponse: string;
  citationsJson: string;
  coverage: number;
  trust: number;
  sentiment: number;
  overall: number;
  scoringVersion: string;
  measuredAt: Date;
  createdAt: Date;
  status?: string;
  error?: string | null;
};

function toRun(row: EvalRow): MeasurementRun {
  let citations: Citation[] = [];
  try {
    citations = JSON.parse(row.citationsJson) as Citation[];
  } catch {
    citations = [];
  }
  const response: ProviderResponse = {
    provider: row.provider,
    model: row.model,
    rawText: row.rawResponse,
    citations,
    measuredAt: row.measuredAt.toISOString(),
    error: row.error ?? undefined,
  };
  const mention = extractMentionEvidence(row.rawResponse, row.brandName);
  return {
    id: row.id,
    organizationId: row.organizationId,
    brandId: row.brandId || "unknown",
    brandName: row.brandName,
    prompt: row.prompt,
    surface: (row.surface as MeasurementRun["surface"]) || "answer_engines",
    response,
    scores: {
      coverage: row.coverage,
      trust: row.trust,
      sentiment: row.sentiment,
      overall: row.overall,
    },
    evidence: (() => {
      const actual = scoreEngineResponse({
        engine: row.provider,
        model: row.model,
        brandName: row.brandName,
        rawText: row.rawResponse,
        citations: response.citations,
        measuredAt: response.measuredAt,
      });
      return {
        mentioned: mention.mentioned,
        mentionCount: mention.mentionCount,
        firstMentionOffset: mention.firstMentionOffset,
        isLive: row.provider !== "mock" && !row.error,
        rank: actual.rank,
        rankListSize: actual.rankListSize,
        visibilityScore: actual.visibilityScore,
        securityScore: actual.securityScore,
      };
    })(),
    scoringVersion: row.scoringVersion,
    createdAt: row.createdAt.toISOString(),
    status: row.status === "FAILED" ? "failed" : "succeeded",
  };
}

async function ensureOrganization(organizationId: string, brandName?: string) {
  const { prisma } = await import("@/lib/prisma");
  const slug =
    organizationId
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 48) || "demo";
  await prisma.organization.upsert({
    where: { id: organizationId },
    create: {
      id: organizationId,
      name: brandName ? `${brandName} workspace` : `Workspace ${organizationId}`,
      slug: `${slug}-${organizationId.slice(-6) || "x"}`,
    },
    update: {},
  });
}

async function persistRun(
  input: {
    organizationId: string;
    brandId: string;
    brandName: string;
    prompt: string;
    surface: string;
  },
  response: ProviderResponse,
  scores: { coverage: number; trust: number; sentiment: number; overall: number },
  evidence: MeasurementRun["evidence"],
  extras?: { engineRanks?: EngineRank[]; trackGeoRanks?: boolean },
): Promise<MeasurementRun> {
  if (hasDatabase()) {
    try {
      await ensureOrganization(input.organizationId, input.brandName);
      const { prisma } = await import("@/lib/prisma");
      const row = await prisma.evaluationRun.create({
        data: {
          organizationId: input.organizationId,
          brandId: input.brandId,
          brandName: input.brandName,
          prompt: input.prompt,
          surface: input.surface,
          provider: response.provider,
          model: response.model,
          status: response.error ? "FAILED" : "SUCCEEDED",
          error: response.error ?? null,
          rawResponse: response.rawText,
          citationsJson: JSON.stringify(response.citations),
          coverage: scores.coverage,
          trust: scores.trust,
          sentiment: scores.sentiment,
          overall: scores.overall,
          scoringVersion: SCORING_VERSION,
          measuredAt: new Date(response.measuredAt),
        },
      });
      const run = toRun(row);
      run.evidence = evidence;
      if (extras?.engineRanks) {
        run.engineRanks = extras.engineRanks;
        run.trackGeoRanks = true;
      }
      return run;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new Error(`Measurement persistence failed; database write was not confirmed. Original: ${msg}`);
    }
  }

  const run: MeasurementRun = {
    id: newId(),
    organizationId: input.organizationId,
    brandId: input.brandId,
    brandName: input.brandName,
    prompt: input.prompt,
    surface: input.surface as MeasurementRun["surface"],
    response,
    scores,
    evidence,
    status: response.error ? "failed" : "succeeded",
    scoringVersion: SCORING_VERSION,
    createdAt: new Date().toISOString(),
    trackGeoRanks: extras?.trackGeoRanks,
    engineRanks: extras?.engineRanks,
  };
  memoryStore.push(run);
  if (memoryStore.length > 200) memoryStore.length = 200;
  return run;
}

function actualFromExecution(
  exec: { engine: string; label: string; status: string; result?: ProviderExecutionResult; error?: string },
  brandName: string,
): EngineActual {
  if (exec.status === "not_configured") {
    return {
      engine: exec.engine, model: "", status: "not_configured",
      visibilityScore: null, securityScore: null, rank: null, rankListSize: null,
      mentioned: false, mentionCount: 0, citationCount: 0, citationDomains: [],
    };
  }
  if (exec.status === "failed" || !exec.result) {
    return {
      engine: exec.engine, model: exec.result?.model ?? "", status: "failed",
      visibilityScore: null, securityScore: null, rank: null, rankListSize: null,
      mentioned: false, mentionCount: 0, citationCount: 0, citationDomains: [],
      error: exec.error || exec.result?.error || "Provider execution failed",
    };
  }
  return scoreEngineResponse({
    engine: exec.engine,
    model: exec.result.model,
    brandName,
    rawText: exec.result.rawText,
    citations: exec.result.citations,
    measuredAt: exec.result.measuredAt,
  });
}

export async function runMeasurement(input: {
  organizationId: string;
  brandId: string;
  brandName: string;
  prompt: string;
  surface?: MeasurementRun["surface"];
  trackGeoRanks?: boolean;
}): Promise<MeasurementRun> {
  const surface = input.surface ?? "answer_engines";
  if (input.trackGeoRanks) {
    const multi = await runMultiEngineMeasurement({ ...input, surface });
    const primary = multi.runs.find((r) => r.status !== "failed") ?? multi.runs[0];
    if (!primary) {
      throw new Error(
        "No live AI engine configured; measurement not run (mock fallback disabled).",
      );
    }
    primary.engineActuals = multi.actuals;
    primary.trackGeoRanks = true;
    return primary;
  }
  const response = await resolveProviderResponse(input.brandName, input.prompt);
  const scored = scoreFromResponse(response, input.brandName);
  const { evidence, ...scores } = scored;
  return persistRun(
    { organizationId: input.organizationId, brandId: input.brandId, brandName: input.brandName, prompt: input.prompt, surface },
    response, scores, evidence,
  );
}

export async function runMultiEngineMeasurement(input: {
  organizationId: string;
  brandId: string;
  brandName: string;
  prompt: string;
  surface?: MeasurementRun["surface"];
  engines?: ProviderId[];
}): Promise<{
  runs: MeasurementRun[];
  results: ProviderExecutionResult[];
  actuals: EngineActualsAggregate;
  successCount: number;
  failureCount: number;
  notConfiguredCount: number;
}> {
  const surface = input.surface ?? "answer_engines";
  const executions = await executeAllEngines(
    { brandName: input.brandName, prompt: input.prompt, surface, organizationId: input.organizationId },
    { engines: input.engines },
  );
  const runs: MeasurementRun[] = [];
  let successCount = 0;
  let failureCount = 0;
  let notConfiguredCount = 0;

  for (const exec of executions) {
    if (exec.status === "not_configured") { notConfiguredCount += 1; continue; }
    const result = exec.result as ProviderExecutionResult;
    if (exec.status === "failed") {
      failureCount += 1;
      runs.push(await persistRun(
        { organizationId: input.organizationId, brandId: input.brandId, brandName: input.brandName, prompt: input.prompt, surface },
        toProviderResponse(result),
        { coverage: 0, trust: 0, sentiment: 0, overall: 0 },
        { mentioned: false, mentionCount: 0, firstMentionOffset: null, isLive: false },
      ));
      continue;
    }
    successCount += 1;
    const response = toProviderResponse(result);
    const scored = scoreFromResponse(response, input.brandName);
    const { evidence, ...scores } = scored;
    runs.push(await persistRun(
      { organizationId: input.organizationId, brandId: input.brandId, brandName: input.brandName, prompt: input.prompt, surface },
      response, scores, evidence,
    ));
  }

  const actuals = aggregateEngineActuals(
    executions.map((e) => actualFromExecution(e, input.brandName)),
  );
  return {
    runs,
    results: executions.filter((e) => e.result).map((e) => e.result as ProviderExecutionResult),
    actuals,
    successCount,
    failureCount,
    notConfiguredCount,
  };
}

/**
 * Per-engine actuals from persisted live runs only (latest run per
 * engine+prompt), plus trend points and an engine x prompt matrix for
 * charts. Mock/failed runs never enter the figures.
 */
export async function engineActualsForOrg(organizationId: string) {
  const { getProviderReadiness } = await import("@/lib/providers");
  const readiness = getProviderReadiness().filter((r) => r.id !== "mock");
  const all = await listMeasurements(organizationId);
  const live = all.filter(
    (r) => r.status !== "failed" && !r.response.error && r.response.provider !== "mock" && r.response.rawText,
  );
  const latestByEnginePrompt = new Map<string, MeasurementRun>();
  for (const run of live) {
    const key = `${run.response.provider}|${run.prompt}`;
    if (!latestByEnginePrompt.has(key)) latestByEnginePrompt.set(key, run);
  }
  const latest = [...latestByEnginePrompt.values()];

  const engines: EngineActual[] = readiness.map((r) => {
    const runs = latest.filter((run) => run.response.provider === r.id);
    if (runs.length === 0) {
      return {
        engine: r.id, model: r.model ?? "", status: r.status === "configured" ? "failed" : "not_configured",
        visibilityScore: null, securityScore: null, rank: null, rankListSize: null,
        mentioned: false, mentionCount: 0, citationCount: 0, citationDomains: [],
        error: r.status === "configured" ? "Configured, no measured run yet" : undefined,
      } as EngineActual;
    }
    const per = runs.map((run) => scoreEngineResponse({
      engine: r.id, model: run.response.model, brandName: run.brandName,
      rawText: run.response.rawText, citations: run.response.citations,
      measuredAt: run.response.measuredAt,
    }));
    const avg = (vals: Array<number | null>) => {
      const nums = vals.filter((v): v is number => v !== null);
      return nums.length ? Math.round(nums.reduce((a, b) => a + b, 0) / nums.length) : null;
    };
    const ranks = per.map((a) => a.rank).filter((v): v is number => v !== null);
    return {
      engine: r.id,
      model: runs[0].response.model,
      status: "measured",
      visibilityScore: avg(per.map((a) => a.visibilityScore)),
      securityScore: avg(per.map((a) => a.securityScore)),
      rank: ranks.length ? Math.min(...ranks) : null,
      rankListSize: per.find((a) => a.rankListSize)?.rankListSize ?? null,
      mentioned: per.some((a) => a.mentioned),
      mentionCount: per.reduce((t, a) => t + a.mentionCount, 0),
      citationCount: per.reduce((t, a) => t + a.citationCount, 0),
      citationDomains: Array.from(new Set(per.flatMap((a) => a.citationDomains))),
      measuredAt: runs[0].response.measuredAt,
    } as EngineActual;
  });

  const prompts = Array.from(new Set(latest.map((r) => r.prompt)));
  const matrix = readiness.map((r) => ({
    engine: r.id,
    label: r.label,
    cells: prompts.map((prompt) => {
      const run = latestByEnginePrompt.get(`${r.id}|${prompt}`);
      if (!run) return { prompt, visibilityScore: null, securityScore: null, rank: null };
      const a = scoreEngineResponse({
        engine: r.id, model: run.response.model, brandName: run.brandName,
        rawText: run.response.rawText, citations: run.response.citations,
      });
      return { prompt, visibilityScore: a.visibilityScore, securityScore: a.securityScore, rank: a.rank };
    }),
  }));

  const trend = [...live].reverse().map((run) => {
    const a = scoreEngineResponse({
      engine: run.response.provider, model: run.response.model, brandName: run.brandName,
      rawText: run.response.rawText, citations: run.response.citations,
    });
    return {
      measuredAt: run.response.measuredAt,
      engine: run.response.provider,
      visibilityScore: a.visibilityScore,
      securityScore: a.securityScore,
      rank: a.rank,
      citationCount: a.citationCount,
      mentionCount: a.mentionCount,
    };
  });

  const actuals = aggregateEngineActuals(engines);
  const { citationBreakdown, recommendationsFromActuals, evaluateAlerts } =
    await import("@/lib/competitor-attributes");
  const breakdown = citationBreakdown(
    latest.map((r) => ({ engine: r.response.provider, citations: r.response.citations })),
  );
  return {
    actuals,
    citationBreakdown: breakdown,
    recommendations: recommendationsFromActuals(actuals, breakdown),
    alerts: evaluateAlerts(actuals, { minVisibility: 40, minSecurity: 40, maxRank: 5 }),
    readiness,
    prompts,
    matrix,
    trend,
    liveRunCount: live.length,
  };
}

export async function listMeasurements(organizationId: string): Promise<MeasurementRun[]> {
  if (hasDatabase()) {
    try {
      const { prisma } = await import("@/lib/prisma");
      const rows = await prisma.evaluationRun.findMany({
        where: { organizationId },
        orderBy: { measuredAt: "desc" },
        take: 100,
      });
      return rows.map(toRun);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new Error(`Measurement read failed; database results were not confirmed. Original: ${msg}`);
    }
  }
  return memoryStore.filter((r) => r.organizationId === organizationId);
}

export async function getMeasurement(id: string, organizationId: string) {
  if (hasDatabase()) {
    try {
      const { prisma } = await import("@/lib/prisma");
      const row = await prisma.evaluationRun.findFirst({ where: { id, organizationId } });
      return row ? toRun(row) : null;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new Error(`Measurement read failed; database results were not confirmed. Original: ${msg}`);
    }
  }
  const run = memoryStore.find((r) => r.id === id);
  if (!run || run.organizationId !== organizationId) return null;
  return run;
}

export async function aggregateOrgScores(organizationId: string) {
  const allRuns = await listMeasurements(organizationId);
  const runs = allRuns.filter((run) => run.status !== "failed" && !run.response.error && Boolean(run.response.rawText));
  if (runs.length === 0) return null;
  const coverage = Math.round(runs.reduce((t, r) => t + r.scores.coverage, 0) / runs.length);
  const trust = Math.round(runs.reduce((t, r) => t + r.scores.trust, 0) / runs.length);
  const sentiment = Math.round(runs.reduce((t, r) => t + r.scores.sentiment, 0) / runs.length);
  const providers = Array.from(new Set(runs.map((r) => r.response.provider)));
  const liveCount = runs.filter((r) => r.response.provider !== "mock" && r.evidence?.isLive !== false).length;
  return {
    count: runs.length,
    failedCount: allRuns.length - runs.length,
    liveCount,
    coverage,
    trust,
    sentiment,
    overall: compositeScore(coverage, trust, sentiment),
    scoringVersion: SCORING_VERSION,
    latestMeasuredAt: runs[0]?.response.measuredAt,
    persisted: hasDatabase(),
    providers,
  };
}

export function __resetMeasurementStore() {
  memoryStore.length = 0;
}
