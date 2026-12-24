/**
 * Product attributes adopted from the top-5 GEO competitors
 * (see kyzen-side-by-side-pros-cons-2026-12-23.md):
 * - Profound: share-of-voice + citation source breakdown (analytics depth)
 * - AthenaHQ: action recommendations derived from measured gaps
 * - Otterly: alert thresholds evaluated against actuals (delivery stub:
 *   evaluation is real, notification transport is not wired yet)
 * - Scrunch: llms.txt / schema GEO asset audit (see audit route)
 * - Peec: white-label client report export (see /report print view)
 * Everything computes from persisted live runs only.
 */
import type { EngineActualsAggregate } from "./engine-actuals";

export type CitationBreakdownEntry = {
  domain: string;
  citationCount: number;
  engines: string[];
  sharePct: number;
};

export function citationBreakdown(
  runs: Array<{ engine: string; citations: Array<{ url: string }> }>,
): CitationBreakdownEntry[] {
  const byDomain = new Map<string, { count: number; engines: Set<string> }>();
  let total = 0;
  for (const run of runs) {
    for (const c of run.citations) {
      let domain: string;
      try { domain = new URL(c.url).hostname.replace(/^www\./, ""); } catch { continue; }
      total += 1;
      const entry = byDomain.get(domain) ?? { count: 0, engines: new Set<string>() };
      entry.count += 1;
      entry.engines.add(run.engine);
      byDomain.set(domain, entry);
    }
  }
  return [...byDomain.entries()]
    .map(([domain, v]) => ({
      domain,
      citationCount: v.count,
      engines: [...v.engines],
      sharePct: total ? Math.round((v.count / total) * 100) : 0,
    }))
    .sort((a, b) => b.citationCount - a.citationCount);
}

export type Recommendation = { priority: "high" | "medium"; title: string; detail: string };

export function recommendationsFromActuals(
  actuals: EngineActualsAggregate,
  breakdown: CitationBreakdownEntry[],
): Recommendation[] {
  const recs: Recommendation[] = [];
  const measured = actuals.engines.filter((e) => e.status === "measured");
  if (measured.length === 0) {
    return [{ priority: "high", title: "Configure a live engine", detail: "No measured engine yet — set an engine API key and run a batch measure." }];
  }
  const unmentioned = measured.filter((e) => !e.mentioned);
  if (unmentioned.length) {
    recs.push({
      priority: "high",
      title: `Brand absent on ${unmentioned.map((e) => e.engine).join(", ")}`,
      detail: "Publish authoritative, citable content answering the tracked prompts (comparison pages, llms.txt, schema) so engines can surface the brand.",
    });
  }
  const unranked = measured.filter((e) => e.mentioned && e.rank === null);
  if (unranked.length) {
    recs.push({
      priority: "medium",
      title: "Mentioned but not ranked",
      detail: `On ${unranked.map((e) => e.engine).join(", ")} the brand is mentioned outside ranked lists. Target "best/alternatives" prompts with structured comparison content.`,
    });
  }
  if ((actuals.security.median ?? 0) < 50) {
    recs.push({
      priority: "high",
      title: "Weak citation security score",
      detail: "Engines cite few or low-authority sources. Earn citations on authoritative domains and add structured data so sources resolve cleanly.",
    });
  }
  if (breakdown.length > 0 && breakdown[0].sharePct >= 60) {
    recs.push({
      priority: "medium",
      title: "Citation concentration risk",
      detail: `${breakdown[0].domain} supplies ${breakdown[0].sharePct}% of citations. Diversify cited sources so one domain change cannot erase visibility.`,
    });
  }
  if (actuals.notConfiguredEngines > 0) {
    recs.push({
      priority: "medium",
      title: "Engines not configured",
      detail: `${actuals.notConfiguredEngines} engine(s) have no key — rank range is partial until they are measured.`,
    });
  }
  if (recs.length === 0) {
    recs.push({ priority: "medium", title: "Maintain and monitor", detail: "Measured visibility, rank and citation security are healthy. Keep monitoring for drift." });
  }
  return recs;
}

export type AlertThresholds = {
  minVisibility?: number;
  minSecurity?: number;
  maxRank?: number;
};
export type AlertEvaluation = { metric: string; threshold: number; actual: number | null; breached: boolean };

/** Otterly-style threshold evaluation. Honest stub: evaluation is real;
 *  notification delivery (email/Slack) is not wired yet. */
export function evaluateAlerts(
  actuals: EngineActualsAggregate,
  thresholds: AlertThresholds,
): { evaluations: AlertEvaluation[]; delivery: "not_wired" } {
  const evaluations: AlertEvaluation[] = [];
  if (thresholds.minVisibility !== undefined) {
    const actual = actuals.visibility.median;
    evaluations.push({ metric: "visibility_median", threshold: thresholds.minVisibility, actual, breached: actual !== null && actual < thresholds.minVisibility });
  }
  if (thresholds.minSecurity !== undefined) {
    const actual = actuals.security.median;
    evaluations.push({ metric: "security_median", threshold: thresholds.minSecurity, actual, breached: actual !== null && actual < thresholds.minSecurity });
  }
  if (thresholds.maxRank !== undefined) {
    const actual = actuals.rankRange.max;
    evaluations.push({ metric: "rank_worst", threshold: thresholds.maxRank, actual, breached: actual !== null && actual > thresholds.maxRank });
  }
  return { evaluations, delivery: "not_wired" };
}
