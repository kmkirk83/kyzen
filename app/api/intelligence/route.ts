import { NextRequest, NextResponse } from "next/server";

import { resolveRequestTenant } from "@/lib/auth-tenant";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function countMentions(text: string, name: string): number {
  const escaped = name.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (!escaped) return 0;
  const expression = new RegExp("(^|[^\\p{L}\\p{N}])" + escaped + "(?=$|[^\\p{L}\\p{N}])", "giu");
  return [...text.matchAll(expression)].length;
}

function readCitations(value: string): Array<{ url?: string }> {
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is { url?: string } =>
      Boolean(item) && typeof item === "object" &&
      (!("url" in item) || typeof item.url === "string")
    );
  } catch {
    return [];
  }
}

export async function GET(request: NextRequest) {
  try {
    const tenant = await resolveRequestTenant(request);
    const organizationId = tenant.organizationId;
    const [brands, runs, prompts] = await Promise.all([
      prisma.brand.findMany({
        where: { organizationId },
        include: { competitors: true },
        orderBy: { createdAt: "asc" },
      }),
      prisma.evaluationRun.findMany({
        where: { organizationId, status: "SUCCEEDED" },
        orderBy: { measuredAt: "desc" },
        take: 500,
      }),
      prisma.evaluationPrompt.findMany({
        where: { organizationId, active: true },
        orderBy: { createdAt: "desc" },
        take: 200,
      }),
    ]);

    const liveRuns = runs.filter((run) => run.provider.toLowerCase() !== "mock");
    const mockRunCount = runs.length - liveRuns.length;
    const entities = new Map<string, { name: string; kind: "brand" | "competitor" }>();
    for (const brand of brands) {
      entities.set(brand.name.toLowerCase(), { name: brand.name, kind: "brand" });
      for (const competitor of brand.competitors) {
        const key = competitor.name.toLowerCase();
        if (!entities.has(key)) entities.set(key, { name: competitor.name, kind: "competitor" });
      }
    }
    for (const run of runs) {
      const key = run.brandName.toLowerCase();
      if (!entities.has(key)) entities.set(key, { name: run.brandName, kind: "brand" });
    }

    const mentionCounts = [...entities.values()].map((entity) => ({
      ...entity,
      mentionCount: liveRuns.reduce((sum, run) => sum + countMentions(run.rawResponse, entity.name), 0),
    }));
    const totalMentions = mentionCounts.reduce((sum, entity) => sum + entity.mentionCount, 0);
    const shareOfVoice = mentionCounts
      .filter((entity) => entity.mentionCount > 0)
      .map((entity) => ({
        ...entity,
        sharePct: totalMentions > 0 ? Math.round((entity.mentionCount / totalMentions) * 1000) / 10 : null,
      }))
      .sort((a, b) => b.mentionCount - a.mentionCount);

    const domainMap = new Map<string, { citationCount: number; runIds: Set<string> }>();
    for (const run of liveRuns) {
      for (const citation of readCitations(run.citationsJson)) {
        if (!citation.url) continue;
        try {
          const domain = new URL(citation.url).hostname.replace(/^www\./i, "").toLowerCase();
          const entry = domainMap.get(domain) ?? { citationCount: 0, runIds: new Set<string>() };
          entry.citationCount += 1;
          entry.runIds.add(run.id);
          domainMap.set(domain, entry);
        } catch {
          // Ignore malformed citation URLs; never invent a source domain.
        }
      }
    }
    const citationDomains = [...domainMap.entries()]
      .map(([domain, value]) => ({ domain, citationCount: value.citationCount, runCount: value.runIds.size }))
      .sort((a, b) => b.citationCount - a.citationCount)
      .slice(0, 20);

    const promptTracking = prompts.map((prompt) => {
      const matches = runs.filter((run) => run.prompt.trim() === prompt.text.trim());
      const liveMatches = matches.filter((run) => run.provider.toLowerCase() !== "mock");
      const mentionedRuns = liveMatches.filter((run) => countMentions(run.rawResponse, run.brandName) > 0).length;
      const averageScore = liveMatches.length
        ? Math.round(liveMatches.reduce((sum, run) => sum + run.overall, 0) / liveMatches.length)
        : null;
      return {
        id: prompt.id,
        text: prompt.text,
        surface: prompt.surface,
        runCount: matches.length,
        liveRunCount: liveMatches.length,
        mockRunCount: matches.length - liveMatches.length,
        mentionRate: liveMatches.length ? Math.round((mentionedRuns / liveMatches.length) * 100) : null,
        averageScore,
        lastMeasuredAt: liveMatches[0]?.measuredAt.toISOString() ?? null,
      };
    });

    const dayMap = new Map<string, { total: number; count: number }>();
    const since = Date.now() - 30 * 24 * 60 * 60 * 1000;
    for (const run of liveRuns) {
      const measured = run.measuredAt.getTime();
      if (measured < since) continue;
      const day = run.measuredAt.toISOString().slice(0, 10);
      const entry = dayMap.get(day) ?? { total: 0, count: 0 };
      entry.total += run.overall;
      entry.count += 1;
      dayMap.set(day, entry);
    }
    const trend = [...dayMap.entries()]
      .map(([day, value]) => ({ day, overall: Math.round(value.total / value.count), count: value.count }))
      .sort((a, b) => a.day.localeCompare(b.day));

    const recommendations: Array<{ id: string; priority: "high" | "medium"; title: string; detail: string; href: string; action: string }> = [];
    if (liveRuns.length === 0) {
      recommendations.push({
        id: "connect-live-provider",
        priority: "high",
        title: "Connect a live answer provider",
        detail: "Competitor comparisons, citation domains, and trend history require real provider responses. Mock runs are intentionally excluded.",
        href: "/onboarding",
        action: "Configure provider",
      });
    } else {
      if (brands.some((brand) => brand.competitors.length === 0)) {
        recommendations.push({
          id: "configure-competitors",
          priority: "medium",
          title: "Complete the competitor set",
          detail: "Add the competitors you want included in measured answer comparisons.",
          href: "/onboarding",
          action: "Manage competitors",
        });
      }
      const lowPrompts = promptTracking.filter((prompt) => prompt.liveRunCount > 0 && prompt.mentionRate !== null && prompt.mentionRate < 50);
      if (lowPrompts.length > 0) {
        recommendations.push({
          id: "improve-low-mention-prompts",
          priority: "high",
          title: "Improve low-visibility prompts",
          detail: lowPrompts.length + " tracked prompt(s) mention the brand in fewer than half of measured live answers.",
          href: "#prompt-tracking",
          action: "Review prompts",
        });
      }
      if (citationDomains.length === 0) {
        recommendations.push({
          id: "build-citation-footprint",
          priority: "medium",
          title: "Build a citation footprint",
          detail: "Live provider runs have not returned a usable citation URL yet. Review source coverage and rerun measurements.",
          href: "#citation-intelligence",
          action: "Review citations",
        });
      }
      if (trend.length < 2) {
        recommendations.push({
          id: "collect-trend-history",
          priority: "medium",
          title: "Collect trend history",
          detail: "Run measurements on multiple days to establish a reliable visibility trend.",
          href: "#trend-history",
          action: "View trend history",
        });
      }
    }

    return NextResponse.json({
      organizationId,
      authenticated: tenant.authenticated,
      generatedAt: new Date().toISOString(),
      liveRunCount: liveRuns.length,
      mockRunCount,
      comparisonReady: liveRuns.length > 0 && [...entities.values()].filter((entity) => entity.kind === "competitor").length > 0,
      shareOfVoice,
      citationDomains,
      promptTracking,
      trend,
      recommendations,
    });
  } catch (error) {
    console.error("[api/intelligence] GET failed:", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ error: "Tenant intelligence is temporarily unavailable.", code: "INTELLIGENCE_UNAVAILABLE" }, { status: 503 });
  }
}
