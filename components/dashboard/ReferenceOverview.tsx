"use client";

import Link from "next/link";
import { AnalyticsChart, type ChartRange } from "@/components/dashboard/AnalyticsChart";
import { DashboardMobilePreview } from "@/components/dashboard/DashboardMobilePreview";
import { CountUp } from "@/components/CountUp";

type Citation = { title?: string; url?: string };
type Run = {
  id: string;
  brandName: string;
  prompt: string;
  surface?: string;
  status?: string;
  scores: { overall: number; coverage?: number; trust?: number; sentiment?: number };
  response: { measuredAt: string; citations: Citation[]; provider?: string; model?: string };
  evidence?: { isLive: boolean; mentioned: boolean; mentionCount: number };
  engineRanks?: Array<{ mentionRank: number | null }>;
};

function domainFromUrl(value?: string) {
  if (!value) return null;
  try {
    return new URL(value).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

export function ReferenceOverview({ runs, range, onRangeChange, primaryBrandName }: { runs: Run[]; range: ChartRange; onRangeChange: (range: ChartRange) => void; primaryBrandName: string | null }) {
  const uniqueBrands = [...new Set(runs.map((run) => run.brandName))];
  const primaryBrand = primaryBrandName ?? (uniqueBrands.length ? [...uniqueBrands].sort((a,b)=>runs.filter(r=>r.brandName===b).length-runs.filter(r=>r.brandName===a).length)[0] : null);
  const primaryRuns = primaryBrand ? runs.filter((run) => run.brandName === primaryBrand) : [];
  const validRuns = primaryRuns.filter((run) => run.status !== "failed" && Number.isFinite(run.scores.overall));
  const visibility = validRuns.length
    ? validRuns.reduce((sum, run) => sum + run.scores.overall, 0) / validRuns.length
    : null;
  const trendValues = [...validRuns]
    .filter((run) => Number.isFinite(Date.parse(run.response.measuredAt)))
    .sort((a, b) => Date.parse(a.response.measuredAt) - Date.parse(b.response.measuredAt))
    .map((run) => run.scores.overall);
  const citations = primaryRuns.flatMap((run) => run.response.citations ?? []);
  const sourceUrls = new Set(citations.map((citation) => citation.url).filter(Boolean));
  const domains = new Map<string, number>();
  citations.forEach((citation) => {
    const domain = domainFromUrl(citation.url);
    if (domain) domains.set(domain, (domains.get(domain) ?? 0) + 1);
  });
  const sortedDomains = [...domains.entries()].sort((a, b) => b[1] - a[1]);
  const topDomains = sortedDomains.slice(0, 4);
  const otherDomainCount = sortedDomains.slice(4).reduce((sum, [, count]) => sum + count, 0);
  const domainRows = [...topDomains, ...(otherDomainCount ? [["Others", otherDomainCount] as [string, number]] : [])];
  const citationTotal = [...domains.values()].reduce((sum, count) => sum + count, 0);
  const domainColors = ["#16cbb3", "#258cf0", "#8745d7", "#ef8748", "#7892ad"];
  const citationGradient = domainRows.map((item, index) => { const start = domainRows.slice(0, index).reduce((sum, row) => sum + (citationTotal ? (row[1] / citationTotal) * 100 : 0), 0); const end = start + (citationTotal ? (item[1] / citationTotal) * 100 : 0); return `${domainColors[index % domainColors.length]} ${start}% ${end}%`; }).join(", ");
  const liveRuns = primaryRuns.filter((run) => run.evidence?.isLive).length;
  const liveRanks = primaryRuns.filter((run) => run.evidence?.isLive).flatMap((run) => run.engineRanks ?? []).map((rank) => rank.mentionRank).filter((rank): rank is number => typeof rank === "number" && Number.isFinite(rank));
  const averageRank = liveRanks.length ? liveRanks.reduce((sum, rank) => sum + rank, 0) / liveRanks.length : null;
  const keysByBrand = new Map<string, Set<string>>();
  const mentionsByBrand = new Map<string, Map<string, number>>();
  [...runs].filter((run) => run.evidence?.isLive && run.status !== "failed").sort((a,b)=>Date.parse(b.response.measuredAt)-Date.parse(a.response.measuredAt)).forEach((run) => {
    const key = [run.prompt, run.response.provider ?? "unknown", run.surface ?? "unknown"].join("|");
    if (!keysByBrand.has(run.brandName)) keysByBrand.set(run.brandName, new Set());
    if (!mentionsByBrand.has(run.brandName)) mentionsByBrand.set(run.brandName, new Map());
    keysByBrand.get(run.brandName)?.add(key);
    if (!mentionsByBrand.get(run.brandName)?.has(key)) mentionsByBrand.get(run.brandName)?.set(key, run.evidence?.mentionCount ?? 0);
  });
  const trackedBrands = [...keysByBrand.keys()];
  const comparableKeys = trackedBrands.length > 1
    ? [...(keysByBrand.get(trackedBrands[0]) ?? new Set<string>())].filter((key) =>
        trackedBrands.every((brand) => keysByBrand.get(brand)?.has(key)),
      )
    : [];
  const mentionTotals = trackedBrands.map((brand) => ({
    brand,
    mentions: comparableKeys.reduce((sum, key) => sum + (mentionsByBrand.get(brand)?.get(key) ?? 0), 0),
  }));
  const totalComparableMentions = mentionTotals.reduce((sum, item) => sum + item.mentions, 0);
  const shareData = totalComparableMentions > 0
    ? mentionTotals.map((item) => ({ ...item, share: (item.mentions / totalComparableMentions) * 100 }))
        .sort((a, b) => b.share - a.share)
    : [];
  const primaryShare = shareData.find((item) => item.brand === primaryBrand)?.share;
  const shareColors = ["#16cbb3", "#258cf0", "#8745d7", "#ef8748", "#7892ad"];
  const shareGradient = shareData.map((item, index) => { const start = shareData.slice(0, index).reduce((sum, previous) => sum + previous.share, 0); const end = start + item.share; return `${shareColors[index % shareColors.length]} ${start}% ${end}%`; }).join(", ");


  const recommendations = primaryRuns.length === 0
    ? [{ title: "Run your first visibility measurement", detail: "Collect tenant-specific evidence before evaluating performance.", href: "/onboarding", action: "Start measurement" }]
    : [
        ...(sourceUrls.size === 0 ? [{ title: "Build citation coverage", detail: "Your current measurements do not contain source URLs.", href: "/mission/evidence", action: "Review evidence" }] : []),
        ...(domains.size < 3 ? [{ title: "Broaden authoritative sources", detail: "Increase the number of distinct domains cited for your brand.", href: "/mission/evidence", action: "Explore sources" }] : []),
        ...(liveRuns === 0 ? [{ title: "Connect a live measurement provider", detail: "Current evidence has not been marked as live-provider output.", href: "/mission/settings", action: "Check providers" }] : []),
      ].slice(0, 3);

  return (
    <section id="adv-overview" className="referenceOverview" aria-labelledby="reference-overview-title">

      <DashboardMobilePreview visibility={visibility} rank={averageRank} share={primaryShare ?? null} sources={sourceUrls.size} trend={trendValues} />

      <div className="referenceMetricGrid">
        <article className="referenceMetricCard referenceMetricPrimary">
          <span className="referenceMetricIcon">◉</span>
          <span className="referenceMetricLabel">Visibility score</span>
          <strong>{visibility === null ? "—" : <CountUp value={visibility} decimals={1} suffix="%" />}</strong>
          <small>{validRuns.length} measured runs · tenant evidence</small>
        </article>
        <article className="referenceMetricCard">
          <span className="referenceMetricIcon">♜</span>
          <span className="referenceMetricLabel">Average AI rank</span>
          <strong>{averageRank === null ? "—" : <CountUp value={averageRank} decimals={1} prefix="#" />}</strong>
          <small>{liveRanks.length ? `${liveRanks.length} live engine rank observations` : "Awaiting live GEO rank measurements"}</small>
        </article>
        <article className="referenceMetricCard">
          <span className="referenceMetricIcon">◌</span>
          <span className="referenceMetricLabel">Share of voice</span>
          <strong>{primaryShare === undefined ? "—" : <CountUp value={primaryShare} decimals={1} suffix="%" />}</strong>
          <small>{shareData.length ? `Comparable tracked brands · ${comparableKeys.length} prompt/provider pairs` : "Requires comparable competitor measurements"}</small>
        </article>
        <article className="referenceMetricCard">
          <span className="referenceMetricIcon">▤</span>
          <span className="referenceMetricLabel">Cited sources</span>
          <strong><CountUp value={sourceUrls.size} /></strong>
          <small>{citations.length} citation records across {domains.size} domains</small>
        </article>
      </div>

      <div className="referenceAnalyticsGrid">
        <AnalyticsChart runs={runs} range={range} onRangeChange={onRangeChange} primaryBrand={primaryBrand ?? null} />
        <article id="reference-competitors" className="referenceInsightCard referenceCompetitorCard">
          <div className="referenceCardHead"><div><h2>Competitor Share of Voice</h2><p>Comparable prompt, provider, and surface measurements</p></div><Link href="/mission/insights">View all →</Link></div>
          {shareData.length ? (
            <div className="referenceShareVisual">
              <div className="referenceDonut" style={{ background: shareGradient }}><div><strong>{primaryShare === undefined ? "—" : primaryShare.toFixed(1) + "%"}</strong><span>{primaryBrand ?? "Tracked brand"}</span></div></div>
              <div className="referenceDonutLegend">{shareData.map((item,index) => <div key={item.brand}><i style={{background:shareColors[index % shareColors.length]}}/><span>{item.brand}</span><strong>{item.share.toFixed(1)}%</strong></div>)}</div>
            </div>
          ) : (
            <div className="referenceEmpty referenceCompetitorEmpty"><span className="referenceEmptyIcon">◎</span><strong>Comparable competitor measurements needed</strong><span>Share of voice appears when at least two tracked brands have results for the same prompts, providers, and surfaces. Missing competitor data is never estimated.</span><Link href="/mission/insights">Configure competitor tracking</Link></div>
          )}
        </article>

      </div>

      <div className="referenceInsightGrid">
        <article id="reference-citations" className="referenceInsightCard">
          <div className="referenceCardHead">
            <div><h2>Top citation domains</h2><p>Calculated from collected citation URLs</p></div>
            <Link href="/mission/evidence">View all →</Link>
          </div>
          {topDomains.length ? (
            <div className="referenceCitationVisual"><div className="referenceDonut referenceCitationDonut" style={{ background: citationGradient }}><div><strong><CountUp value={sourceUrls.size} /></strong><span>Sources</span></div></div><div className="referenceDomainList">
              {domainRows.map(([domain, count]) => (
                <div className="referenceDomainRow" key={domain}>
                  <span className="referenceDomainGlyph">{domain === "google.com" ? "G" : domain === "youtube.com" ? "▶" : domain === "reddit.com" ? "r/" : domain === "wikipedia.org" ? "W" : domain === "Others" ? "◎" : domain.slice(0, 1).toUpperCase()}</span>
                  <span className="referenceDomainName">{domain === "google.com" ? "Google Search" : domain === "youtube.com" ? "YouTube" : domain === "reddit.com" ? "Reddit" : domain === "wikipedia.org" ? "Wikipedia" : domain}</span>
                  <span className="referenceDomainBar"><i style={{ width: `${Math.round((count / (topDomains[0]?.[1] ?? 1)) * 100)}%` }} /></span>
                  <strong>{citationTotal ? `${((count / citationTotal) * 100).toFixed(1)}%` : "—"}</strong>
                </div>
              ))}
            </div></div>
          ) : (
            <div className="referenceEmpty"><strong>No citation domains yet</strong><span>Run a measurement that returns source URLs to populate this intelligence panel.</span></div>
          )}
        </article>



      <article id="reference-recommendations" className="referenceInsightCard referenceRecommendations">
        <div className="referenceCardHead">
          <div><h2>Actionable recommendations</h2><p>Generated from the current evidence state</p></div>
          <Link href="/mission/insights">Open action center →</Link>
        </div>
        {recommendations.length ? (
          <div className="referenceRecommendationList">
            {recommendations.map((item) => (
              <div className="referenceRecommendation" key={item.title}>
                <span className="referenceRecommendationMark">↗</span>
                <div><strong>{item.title}</strong><span>{item.detail}</span></div>
                <Link href={item.href}>{item.action} →</Link>
              </div>
            ))}
          </div>
        ) : (
          <div className="referenceEmpty"><strong>No immediate evidence gaps detected</strong><span>Continue measuring to keep recommendations current.</span></div>
        )}
      </article>
      </div>
    </section>
  );
}
