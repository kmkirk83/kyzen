/**
 * Engine actuals — figures computed ONLY from a real provider response.
 *
 * Nothing here invents a rank or score: rank is parsed from an actual
 * ranked/bulleted list in the response (null when the response has no
 * list containing the brand), visibility derives from mention presence,
 * position and frequency, and the security/trust score derives from the
 * citations actually present. Source-quality weighting is the one
 * judgment component and is labelled an estimate wherever surfaced.
 * See docs/SCORING.md for the full formula.
 */

export type EngineActual = {
  engine: string;
  model: string;
  status: "measured" | "failed" | "not_configured";
  /** 0-100, from mention presence/position/frequency in the response. */
  visibilityScore: number | null;
  /** 0-100, from citation signals actually present (see formula). */
  securityScore: number | null;
  /** 1-based position in a ranked list in the response; null = not ranked. */
  rank: number | null;
  /** Number of items in that list; null when no list was parsed. */
  rankListSize: number | null;
  mentioned: boolean;
  mentionCount: number;
  citationCount: number;
  citationDomains: string[];
  error?: string;
  measuredAt?: string;
};

export type RankRange = {
  /** Best (lowest) rank across measured engines; null when none ranked. */
  min: number | null;
  max: number | null;
  median: number | null;
  rankedEngines: number;
  measuredEngines: number;
};

export type EngineActualsAggregate = {
  engines: EngineActual[];
  rankRange: RankRange;
  visibility: { min: number | null; max: number | null; median: number | null };
  security: { min: number | null; max: number | null; median: number | null };
  configuredEngines: number;
  measuredEngines: number;
  failedEngines: number;
  notConfiguredEngines: number;
  /** Always "actual" — sample/mock figures never enter this aggregate. */
  basis: "actual";
};

const LIST_ITEM = /^\s*(?:\d{1,2}[.)]|[-*•])\s+(.+)$/;

export function parseBrandRank(
  rawText: string,
  brandName: string,
): { rank: number | null; listSize: number | null } {
  const brand = brandName.trim().toLowerCase();
  if (!brand || !rawText) return { rank: null, listSize: null };
  const items = rawText
    .split(/\r?\n/)
    .map((line) => line.match(LIST_ITEM)?.[1]?.trim())
    .filter((item): item is string => Boolean(item && item.length > 1));
  if (items.length < 2) return { rank: null, listSize: null };
  const idx = items.findIndex((item) => item.toLowerCase().includes(brand));
  return {
    rank: idx >= 0 ? idx + 1 : null,
    listSize: items.length,
  };
}

function domainOf(url: string): string | null {
  try {
    return new URL(url).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return null;
  }
}

/** Judgment component (estimate): relative authority of a cited domain. */
export function citationDomainQuality(domain: string): number {
  if (/\.(gov|edu|mil)$/.test(domain)) return 1;
  if (/\.(org|int)$/.test(domain)) return 0.8;
  if (/(wikipedia|reuters|apnews|bbc|nytimes|wsj|ft\.com|bloomberg)/.test(domain)) return 0.9;
  if (/(example\.|localhost|test$|invalid$)/.test(domain)) return 0;
  return 0.55;
}

export function scoreEngineResponse(input: {
  engine: string;
  model: string;
  brandName: string;
  rawText: string;
  citations: Array<{ url: string }>;
  measuredAt?: string;
}): EngineActual {
  const text = input.rawText || "";
  const brand = input.brandName.trim().toLowerCase();
  const lower = text.toLowerCase();
  const mentionCount = brand ? Math.max(0, lower.split(brand).length - 1) : 0;
  const mentioned = mentionCount > 0;
  const firstIdx = brand ? lower.indexOf(brand) : -1;
  const { rank, listSize } = parseBrandRank(text, input.brandName);

  // Visibility (actual): 0 when absent. Ranked: 100 at #1 decaying by
  // position in the parsed list. Unranked mention: presence + early
  // position + frequency, capped below a #1 rank.
  let visibilityScore: number;
  if (!mentioned) {
    visibilityScore = 0;
  } else if (rank !== null && listSize) {
    visibilityScore = Math.round(100 - ((rank - 1) / Math.max(listSize, 2)) * 60);
  } else {
    const positionBonus = firstIdx >= 0 && text.length > 0
      ? Math.max(0, 25 - Math.floor((firstIdx / text.length) * 25))
      : 0;
    visibilityScore = Math.min(85, 35 + positionBonus + Math.min(mentionCount, 5) * 5);
  }

  // Security/trust (actual signals + labelled quality estimate):
  //  citation presence 0-40 (10 per citation, cap 4)
  //  distinct domains 0-20 (7 per domain, cap 3)
  //  https ratio 0-15
  //  mean domain quality (estimate) 0-25
  // No citations => 0. A response with no sources earns no trust points.
  const urls = input.citations.map((c) => c.url).filter(Boolean);
  const domains = Array.from(
    new Set(urls.map(domainOf).filter((d): d is string => Boolean(d))),
  );
  let securityScore = 0;
  if (urls.length > 0) {
    const httpsRatio = urls.filter((u) => u.startsWith("https://")).length / urls.length;
    const quality = domains.length
      ? domains.reduce((t, d) => t + citationDomainQuality(d), 0) / domains.length
      : 0;
    securityScore = Math.round(
      Math.min(urls.length, 4) * 10 +
        Math.min(domains.length, 3) * 7 +
        httpsRatio * 15 +
        quality * 25,
    );
    securityScore = Math.min(100, securityScore);
  }

  return {
    engine: input.engine,
    model: input.model,
    status: "measured",
    visibilityScore,
    securityScore,
    rank,
    rankListSize: listSize,
    mentioned,
    mentionCount,
    citationCount: urls.length,
    citationDomains: domains,
    measuredAt: input.measuredAt,
  };
}

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? sorted[mid]
    : Math.round(((sorted[mid - 1] + sorted[mid]) / 2) * 10) / 10;
}

function rangeOf(values: number[]) {
  return {
    min: values.length ? Math.min(...values) : null,
    max: values.length ? Math.max(...values) : null,
    median: median(values),
  };
}

export function aggregateEngineActuals(engines: EngineActual[]): EngineActualsAggregate {
  const measured = engines.filter((e) => e.status === "measured");
  const ranks = measured
    .map((e) => e.rank)
    .filter((r): r is number => r !== null);
  return {
    engines,
    rankRange: {
      ...rangeOf(ranks),
      rankedEngines: ranks.length,
      measuredEngines: measured.length,
    },
    visibility: rangeOf(
      measured.map((e) => e.visibilityScore).filter((v): v is number => v !== null),
    ),
    security: rangeOf(
      measured.map((e) => e.securityScore).filter((v): v is number => v !== null),
    ),
    configuredEngines: engines.filter((e) => e.status !== "not_configured").length,
    measuredEngines: measured.length,
    failedEngines: engines.filter((e) => e.status === "failed").length,
    notConfiguredEngines: engines.filter((e) => e.status === "not_configured").length,
    basis: "actual",
  };
}
