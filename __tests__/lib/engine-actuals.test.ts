import {
  aggregateEngineActuals,
  parseBrandRank,
  scoreEngineResponse,
} from "@/lib/engine-actuals";
import { legacyOpenAiSlotOwner, resolveEngineCredential, engineConfig } from "@/lib/providers/engines";

describe("engine actuals", () => {
  it("parses rank from a real ranked list", () => {
    const text = "Best options:\n1. Profound — enterprise\n2. Kyzen — agency reporting\n3. Peec — tracker";
    expect(parseBrandRank(text, "Kyzen")).toEqual({ rank: 2, listSize: 3 });
  });
  it("returns unranked when no list contains the brand", () => {
    expect(parseBrandRank("Kyzen is a tool.", "Kyzen").rank).toBeNull();
    expect(parseBrandRank("1. A\n2. B", "Kyzen").rank).toBeNull();
  });
  it("scores visibility/security from actual signals only", () => {
    const a = scoreEngineResponse({
      engine: "google", model: "m", brandName: "Kyzen",
      rawText: "1. Kyzen leads.\n2. Other. Sources https://example.gov/report https://kyzen.example/x",
      citations: [{ url: "https://example.gov/report" }, { url: "https://kyzen.example/x" }],
    });
    expect(a.rank).toBe(1);
    expect(a.visibilityScore).toBe(100);
    expect(a.securityScore).toBeGreaterThan(40);
    const absent = scoreEngineResponse({
      engine: "openai", model: "m", brandName: "Kyzen",
      rawText: "No mention here.", citations: [],
    });
    expect(absent.visibilityScore).toBe(0);
    expect(absent.securityScore).toBe(0);
  });
  it("aggregates rank range across measured engines only", () => {
    const mk = (engine: string, rank: number | null) => ({
      engine, model: "m", status: "measured" as const,
      visibilityScore: 50, securityScore: 40, rank, rankListSize: 5,
      mentioned: true, mentionCount: 1, citationCount: 1, citationDomains: [],
    });
    const agg = aggregateEngineActuals([
      mk("google", 1), mk("openai", 3), mk("anthropic", null),
      { ...mk("xai", null), status: "not_configured" as const, visibilityScore: null, securityScore: null },
    ]);
    expect(agg.rankRange).toMatchObject({ min: 1, max: 3, median: 2, rankedEngines: 2, measuredEngines: 3 });
    expect(agg.notConfiguredEngines).toBe(1);
    expect(agg.basis).toBe("actual");
  });
  it("attributes legacy OPENAI slot to Gemini by base URL, not OpenAI", () => {
    const saved = { ...process.env };
    process.env.OPENAI_API_KEY = "test-key";
    process.env.OPENAI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/openai";
    process.env.OPENAI_MODEL = "gemini-3.5-flash-lite";
    delete process.env.GEMINI_API_KEY; delete process.env.GOOGLE_API_KEY;
    expect(legacyOpenAiSlotOwner()).toBe("google");
    expect(resolveEngineCredential(engineConfig("google")!)?.model).toBe("gemini-3.5-flash-lite");
    expect(resolveEngineCredential(engineConfig("openai")!)).toBeNull();
    process.env = saved;
  });
});
