"use client";

import Link from "next/link";

type Citation = { title?: string; url?: string };
type Run = {
  id: string;
  brandName: string;
  scores: { overall: number; coverage?: number; trust?: number; sentiment?: number };
  response: { measuredAt: string; citations: Citation[]; provider?: string; model?: string };
  evidence?: { isLive: boolean; mentioned: boolean; mentionCount: number };
};

function domainFromUrl(value?: string) {
  if (!value) return null;
  try {
    return new URL(value).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

export function ReferenceOverview({ runs }: { runs: Run[] }) {
  const validRuns = runs.filter((run) => Number.isFinite(run.scores.overall));
  const visibility = validRuns.length
    ? validRuns.reduce((sum, run) => sum + run.scores.overall, 0) / validRuns.length
    : null;
  const citations = runs.flatMap((run) => run.response.citations ?? []);
  const sourceUrls = new Set(citations.map((citation) => citation.url).filter(Boolean));
  const domains = new Map<string, number>();
  citations.forEach((citation) => {
    const domain = domainFromUrl(citation.url);
    if (domain) domains.set(domain, (domains.get(domain) ?? 0) + 1);
  });
  const topDomains = [...domains.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const citationTotal = [...domains.values()].reduce((sum, count) => sum + count, 0);
  const liveRuns = runs.filter((run) => run.evidence?.isLive).length;
  const lastMeasured = runs
    .map((run) => Date.parse(run.response.measuredAt))
    .filter(Number.isFinite)
    .sort((a, b) => b - a)[0];

  const recommendations = runs.length === 0
    ? [{ title: "Run your first visibility measurement", detail: "Collect tenant-specific evidence before evaluating performance.", href: "/onboarding", action: "Start measurement" }]
    : [
        ...(sourceUrls.size === 0 ? [{ title: "Build citation coverage", detail: "Your current measurements do not contain source URLs.", href: "/mission/evidence", action: "Review evidence" }] : []),
        ...(domains.size < 3 ? [{ title: "Broaden authoritative sources", detail: "Increase the number of distinct domains cited for your brand.", href: "/mission/evidence", action: "Explore sources" }] : []),
        ...(liveRuns === 0 ? [{ title: "Connect a live measurement provider", detail: "Current evidence has not been marked as live-provider output.", href: "/mission/settings", action: "Check providers" }] : []),
      ].slice(0, 3);

  return (
    <section className="referenceOverview" aria-labelledby="reference-overview-title">
      <div className="referenceOverviewHead">
        <div>
          <p className="referenceEyebrow">AI visibility intelligence</p>
          <h1 id="reference-overview-title">Your AI Visibility at a Glance</h1>
          <p>Real measurements. Traceable citations. Competitive intelligence.</p>
        </div>
        <div className={liveRuns > 0 ? "referenceLive isLive" : "referenceLive"}>
          <span />
          {liveRuns > 0 ? "Live evidence" : "Evidence status"}
          <small>{lastMeasured ? `Updated ${new Date(lastMeasured).toLocaleString()}` : "Awaiting first measurement"}</small>
        </div>
      </div>

      <div className="referenceMetricGrid">
        <article className="referenceMetricCard referenceMetricPrimary">
          <span className="referenceMetricIcon">◉</span>
          <span className="referenceMetricLabel">Visibility score</span>
          <strong>{visibility === null ? "—" : `${visibility.toFixed(1)}%`}</strong>
          <small>{validRuns.length} measured runs · tenant evidence</small>
        </article>
        <article className="referenceMetricCard">
          <span className="referenceMetricIcon">♜</span>
          <span className="referenceMetricLabel">Average AI rank</span>
          <strong>—</strong>
          <small>Rank history not available in this evidence set</small>
        </article>
        <article className="referenceMetricCard">
          <span className="referenceMetricIcon">◌</span>
          <span className="referenceMetricLabel">Share of voice</span>
          <strong>—</strong>
          <small>Requires comparable competitor measurements</small>
        </article>
        <article className="referenceMetricCard">
          <span className="referenceMetricIcon">▤</span>
          <span className="referenceMetricLabel">Cited sources</span>
          <strong>{sourceUrls.size}</strong>
          <small>{citations.length} citation records across {domains.size} domains</small>
        </article>
      </div>

      <div className="referenceInsightGrid">
        <article className="referenceInsightCard">
          <div className="referenceCardHead">
            <div><h2>Top citation domains</h2><p>Calculated from collected citation URLs</p></div>
            <Link href="/mission/evidence">View all →</Link>
          </div>
          {topDomains.length ? (
            <div className="referenceDomainList">
              {topDomains.map(([domain, count]) => (
                <div className="referenceDomainRow" key={domain}>
                  <span className="referenceDomainGlyph">{domain.slice(0, 1).toUpperCase()}</span>
                  <span className="referenceDomainName">{domain}</span>
                  <span className="referenceDomainBar"><i style={{ width: `${Math.round((count / (topDomains[0]?.[1] ?? 1)) * 100)}%` }} /></span>
                  <strong>{citationTotal ? `${((count / citationTotal) * 100).toFixed(1)}%` : "—"}</strong>
                </div>
              ))}
            </div>
          ) : (
            <div className="referenceEmpty"><strong>No citation domains yet</strong><span>Run a measurement that returns source URLs to populate this intelligence panel.</span></div>
          )}
        </article>

        <article className="referenceInsightCard">
          <div className="referenceCardHead">
            <div><h2>Competitor share of voice</h2><p>Comparable prompt and provider measurements</p></div>
            <Link href="/mission/insights">Competitor intel →</Link>
          </div>
          <div className="referenceEmpty referenceCompetitorEmpty">
            <span className="referenceEmptyIcon">◎</span>
            <strong>Competitor comparison not measured</strong>
            <span>Kyzen will show share of voice when competitor brands have comparable measurements for the same prompts and AI providers. No placeholder percentages are displayed.</span>
            <Link href="/mission/insights">Configure competitor tracking</Link>
          </div>
        </article>
      </div>

      <article className="referenceInsightCard referenceRecommendations">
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
    </section>
  );
}
