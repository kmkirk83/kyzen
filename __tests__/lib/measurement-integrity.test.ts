import {
  __resetMeasurementStore,
  aggregateOrgScores,
  getMeasurement,
  listMeasurements,
  runMeasurement,
  runMultiEngineMeasurement,
} from "@/lib/measurement";
import {
  executeAllConfigured,
  resolveSingleProvider,
} from "@/lib/providers";
import { mockProvider } from "@/lib/providers/mock";
import { prisma } from "@/lib/prisma";

jest.mock("@/lib/providers", () => ({
  executeAllConfigured: jest.fn(),
  executeAllEngines: jest.fn(async (...args: unknown[]) => {
    const results = await (jest.requireMock("@/lib/providers") as { executeAllConfigured: jest.Mock }).executeAllConfigured(...args);
    return (results as Array<Record<string, unknown>>).map((result) => ({
      engine: result.provider,
      label: String(result.provider),
      status: result.error ? "failed" : "measured",
      result,
      error: result.error,
    }));
  }),
  resolveSingleProvider: jest.fn(),
  getProviderReadiness: jest.fn(() => []),
}));

jest.mock("@/lib/prisma", () => ({
  prisma: {
    organization: { upsert: jest.fn() },
    evaluationRun: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
    },
  },
}));

const executeAllConfiguredMock = executeAllConfigured as jest.Mock;
const resolveSingleProviderMock = resolveSingleProvider as jest.Mock;
const prismaMock = prisma as unknown as {
  organization: { upsert: jest.Mock };
  evaluationRun: {
    create: jest.Mock;
    findMany: jest.Mock;
    findFirst: jest.Mock;
  };
};

const originalDatabaseUrl = process.env.DATABASE_URL;

function providerResult(overrides: Record<string, unknown> = {}) {
  return {
    provider: "openai",
    model: "gpt-test",
    rawText: "Acme is a strong product. Source: https://acme.example/source",
    citations: [
      {
        url: "https://acme.example/source",
        title: "acme.example",
        snippet: "Extracted from provider response.",
      },
    ],
    measuredAt: "2026-12-08T00:00:00.000Z",
    latencyMs: 12,
    ...overrides,
  };
}

function persistedRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "eval_123",
    organizationId: "org_acme",
    brandId: "brand_acme",
    brandName: "Acme",
    prompt: "What is Acme?",
    surface: "answer_engines",
    provider: "openai",
    model: "gpt-test",
    rawResponse: "Acme is a strong product.",
    citationsJson: JSON.stringify([
      {
        url: "https://acme.example/source",
        title: "acme.example",
        snippet: "Extracted from provider response.",
      },
    ]),
    coverage: 37,
    trust: 53,
    sentiment: 72,
    overall: 48,
    scoringVersion: "v1.2.1",
    measuredAt: new Date("2026-12-08T00:00:00.000Z"),
    createdAt: new Date("2026-12-08T00:00:01.000Z"),
    status: "SUCCEEDED",
    error: null,
    ...overrides,
  };
}

describe("measurement integrity", () => {
  beforeEach(() => {
    __resetMeasurementStore();
    delete process.env.DATABASE_URL;
    executeAllConfiguredMock.mockReset();
    resolveSingleProviderMock.mockReset();
    prismaMock.organization.upsert.mockReset().mockResolvedValue({});
    prismaMock.evaluationRun.create.mockReset();
    prismaMock.evaluationRun.findMany.mockReset();
    prismaMock.evaluationRun.findFirst.mockReset();
  });

  afterAll(() => {
    if (originalDatabaseUrl === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = originalDatabaseUrl;
  });

  it("labels deterministic mock output and supplies no fabricated citations", async () => {
    const result = await mockProvider.executePrompt({
      brandName: "Acme",
      prompt: "What is Acme known for?",
    });

    expect(result.provider).toBe("mock");
    expect(result.model).toBe("kyzen-mock-v1");
    expect(result.rawText).toContain("[MOCK SIMULATION]");
    expect(result.rawText).toContain("not a live AI engine result");
    expect(result.citations).toEqual([]);
    expect(mockProvider.capabilities.supportsCitations).toBe(false);
  });

  it("preserves partial multi-engine success and excludes failed engines from aggregate scores", async () => {
    executeAllConfiguredMock.mockResolvedValue([
      providerResult(),
      providerResult({
        provider: "anthropic",
        model: "claude-test",
        rawText: "",
        citations: [],
        error: "Anthropic HTTP 503",
      }),
    ]);

    const result = await runMultiEngineMeasurement({
      organizationId: "org_acme",
      brandId: "brand_acme",
      brandName: "Acme",
      prompt: "What is Acme?",
    });

    expect(result.successCount).toBe(1);
    expect(result.failureCount).toBe(1);
    expect(result.runs).toHaveLength(2);
    expect(result.runs[0].response.provider).toBe("openai");
    expect(result.runs[1].response.provider).toBe("anthropic");
    expect(result.runs[1].scores).toEqual({
      coverage: 0,
      trust: 0,
      sentiment: 0,
      overall: 0,
    });
    expect(result.runs[1].evidence).toEqual({
      mentioned: false,
      mentionCount: 0,
      firstMentionOffset: null,
      isLive: false,
    });
    expect(await listMeasurements("org_acme")).toHaveLength(2);
    expect((await listMeasurements("org_acme"))[1].status).toBe("failed");
    expect(await aggregateOrgScores("org_acme")).toMatchObject({
      count: 1,
      providers: ["openai"],
    });
  });

  it("durably stores failed engine attempts and excludes them from tenant aggregates", async () => {
    process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/kyzen_test";
    const success = persistedRow();
    const failure = persistedRow({
      id: "eval_failed",
      provider: "anthropic",
      rawResponse: "",
      citationsJson: "[]",
      coverage: 0,
      trust: 0,
      sentiment: 0,
      overall: 0,
      status: "FAILED",
      error: "Anthropic HTTP 503",
    });
    executeAllConfiguredMock.mockResolvedValue([
      providerResult(),
      providerResult({ provider: "anthropic", model: "claude-test", rawText: "", citations: [], error: "Anthropic HTTP 503" }),
    ]);
    prismaMock.evaluationRun.create
      .mockResolvedValueOnce(success)
      .mockResolvedValueOnce(failure);
    prismaMock.evaluationRun.findMany.mockResolvedValue([success, failure]);

    const result = await runMultiEngineMeasurement({
      organizationId: "org_acme",
      brandId: "brand_acme",
      brandName: "Acme",
      prompt: "What is Acme?",
    });
    const rows = await listMeasurements("org_acme");
    const aggregate = await aggregateOrgScores("org_acme");

    expect(result.successCount).toBe(1);
    expect(result.failureCount).toBe(1);
    expect(prismaMock.evaluationRun.create).toHaveBeenCalledTimes(2);
    expect(prismaMock.evaluationRun.create).toHaveBeenLastCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: "FAILED",
          error: "Anthropic HTTP 503",
        }),
      }),
    );
    expect(rows).toHaveLength(2);
    expect(rows[1]).toMatchObject({
      status: "failed",
      response: { error: "Anthropic HTTP 503" },
      evidence: { isLive: false },
    });
    expect(aggregate).toMatchObject({
      count: 1,
      failedCount: 1,
      providers: ["openai"],
    });
  });

  it("persists evidence and reads it back through organization-scoped queries", async () => {
    process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/kyzen_test";
    const row = persistedRow();
    resolveSingleProviderMock.mockResolvedValue(providerResult());
    prismaMock.evaluationRun.create.mockResolvedValue(row);
    prismaMock.evaluationRun.findMany.mockResolvedValue([row]);
    prismaMock.evaluationRun.findFirst.mockResolvedValue(row);

    const created = await runMeasurement({
      organizationId: "org_acme",
      brandId: "brand_acme",
      brandName: "Acme",
      prompt: "What is Acme?",
    });
    const listed = await listMeasurements("org_acme");
    const fetched = await getMeasurement("eval_123", "org_acme");

    expect(prismaMock.organization.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "org_acme" } }),
    );
    expect(prismaMock.evaluationRun.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          organizationId: "org_acme",
          brandId: "brand_acme",
          citationsJson: expect.stringContaining("https://acme.example/source"),
        }),
      }),
    );
    expect(created.id).toBe("eval_123");
    expect(listed[0].response.citations[0].url).toBe("https://acme.example/source");
    expect(fetched?.organizationId).toBe("org_acme");

    prismaMock.evaluationRun.findFirst.mockResolvedValue(null);
    expect(await getMeasurement("eval_123", "org_other")).toBeNull();
    expect(prismaMock.evaluationRun.findFirst).toHaveBeenLastCalledWith({
      where: { id: "eval_123", organizationId: "org_other" },
    });
  });

  it("fails closed when a configured database write fails instead of claiming memory persistence", async () => {
    process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/kyzen_test";
    resolveSingleProviderMock.mockResolvedValue(providerResult());
    prismaMock.evaluationRun.create.mockRejectedValue(new Error("database unavailable"));

    await expect(
      runMeasurement({
        organizationId: "org_acme",
        brandId: "brand_acme",
        brandName: "Acme",
        prompt: "What is Acme?",
      }),
    ).rejects.toThrow("Measurement persistence failed");

    delete process.env.DATABASE_URL;
    expect(await listMeasurements("org_acme")).toEqual([]);
  });
});
