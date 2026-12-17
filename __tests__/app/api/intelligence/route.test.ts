/** @jest-environment node */
import { NextRequest } from "next/server";

import { GET } from "@/app/api/intelligence/route";
import { prisma } from "@/lib/prisma";

jest.mock("@/lib/auth-tenant", () => ({
  resolveRequestTenant: jest.fn().mockResolvedValue({
    organizationId: "tenant-1",
    authenticated: true,
  }),
}));

jest.mock("@/lib/prisma", () => ({
  prisma: {
    brand: { findMany: jest.fn() },
    evaluationRun: { findMany: jest.fn() },
    evaluationPrompt: { findMany: jest.fn() },
  },
}));

const db = prisma as unknown as {
  brand: { findMany: jest.Mock };
  evaluationRun: { findMany: jest.Mock };
  evaluationPrompt: { findMany: jest.Mock };
};

describe("GET /api/intelligence", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    db.brand.findMany.mockResolvedValue([
      {
        name: "Acme",
        competitors: [{ name: "Rival" }],
      },
    ]);
    db.evaluationRun.findMany.mockResolvedValue([
      {
        id: "live-1",
        organizationId: "tenant-1",
        brandName: "Acme",
        prompt: "Best product in category?",
        surface: "answer_engines",
        provider: "openai",
        rawResponse: "Acme is recommended over Rival.",
        citationsJson: JSON.stringify([{ url: "https://www.example.com/review" }]),
        overall: 70,
        status: "SUCCEEDED",
        measuredAt: new Date("2026-12-13T10:00:00.000Z"),
      },
      {
        id: "mock-1",
        organizationId: "tenant-1",
        brandName: "Acme",
        prompt: "Best product in category?",
        surface: "answer_engines",
        provider: "mock",
        rawResponse: "Acme is the best.",
        citationsJson: JSON.stringify([{ url: "https://mock.invalid/source" }]),
        overall: 99,
        status: "SUCCEEDED",
        measuredAt: new Date("2026-12-13T11:00:00.000Z"),
      },
    ] as never);
    db.evaluationPrompt.findMany.mockResolvedValue([
      {
        id: "prompt-1",
        text: "Best product in category?",
        surface: "answer_engines",
      },
    ]);
  });

  it("derives competitor share, citations, prompt coverage, and trends from live tenant evidence only", async () => {
    const response = await GET(new NextRequest("http://localhost/api/intelligence"));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.liveRunCount).toBe(1);
    expect(body.mockRunCount).toBe(1);
    expect(body.comparisonReady).toBe(true);
    expect(body.shareOfVoice).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: "Acme", kind: "brand", mentionCount: 1, sharePct: 50 }),
        expect.objectContaining({ name: "Rival", kind: "competitor", mentionCount: 1, sharePct: 50 }),
      ]),
    );
    expect(body.citationDomains).toEqual([
      expect.objectContaining({ domain: "example.com", citationCount: 1, runCount: 1 }),
    ]);
    expect(body.citationDomains.some((item: { domain: string }) => item.domain === "mock.invalid")).toBe(false);
    expect(body.promptTracking[0]).toEqual(
      expect.objectContaining({ runCount: 2, liveRunCount: 1, mockRunCount: 1, mentionRate: 100, averageScore: 70 }),
    );
    expect(body.trend).toEqual([
      expect.objectContaining({ day: "2026-12-13", overall: 70, count: 1 }),
    ]);
    expect(db.brand.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { organizationId: "tenant-1" } }));
    expect(db.evaluationRun.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { organizationId: "tenant-1", status: "SUCCEEDED" } }));
    expect(db.evaluationPrompt.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { organizationId: "tenant-1", active: true } }));
  });
});
