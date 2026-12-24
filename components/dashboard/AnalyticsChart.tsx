"use client";

import { useMemo, useState } from "react";

type Run = {
  id: string;
  brandName: string;
  prompt: string;
  surface?: string;
  status?: string;
  evidence?: { isLive: boolean };
  scores: { overall: number; coverage?: number; trust?: number; sentiment?: number };
  response: { measuredAt: string; provider?: string };
};

type Metric = "overall" | "coverage" | "trust" | "sentiment";
type View = "line" | "area" | "bar";
export type ChartRange = "7d" | "30d" | "90d" | "all";

const metrics: { key: Metric; label: string }[] = [
  { key: "overall", label: "Visibility" },
  { key: "coverage", label: "Coverage" },
  { key: "trust", label: "Trust" },
  { key: "sentiment", label: "Sentiment" },
];

export function AnalyticsChart({ runs, range, onRangeChange, primaryBrand }: { runs: Run[]; range: ChartRange; onRangeChange: (range: ChartRange) => void; primaryBrand: string | null }) {
  const [metric, setMetric] = useState<Metric>("overall");
  const [view, setView] = useState<View>("line");
  const [now] = useState(() => Date.now());

  const primaryRuns = useMemo(() => runs.filter((run) => primaryBrand !== null && run.brandName === primaryBrand && run.status !== "failed"), [runs, primaryBrand]);
  const competitorPoints = useMemo(() => {
    const comparableKeys = new Set(primaryRuns.map((run) => [run.prompt, run.response.provider ?? "unknown", (run.surface ?? "unknown")].join("|")));
    const others = runs.filter((run) => primaryBrand && run.evidence?.isLive && run.status !== "failed" && run.brandName !== primaryBrand && comparableKeys.has([run.prompt, run.response.provider ?? "unknown", (run.surface ?? "unknown")].join("|")) && typeof run.scores[metric] === "number" && Number.isFinite(Date.parse(run.response.measuredAt)));
    const byDay = new Map<string, { date: Date; values: number[] }>();
    others.forEach((run) => { const date = new Date(run.response.measuredAt); const key = date.toISOString().slice(0, 10); const current = byDay.get(key) ?? { date, values: [] }; current.values.push(run.scores[metric] as number); byDay.set(key, current); });
    return [...byDay.values()].map((item) => ({ date: item.date, value: item.values.reduce((sum, value) => sum + value, 0) / item.values.length })).sort((a, b) => a.date.getTime() - b.date.getTime());
  }, [runs, primaryRuns, primaryBrand, metric]);

  const points = useMemo(() => {
    const valid = primaryRuns
      .filter((run) => typeof run.scores[metric] === "number" && Number.isFinite(Date.parse(run.response.measuredAt)))
      .map((run) => ({ id: run.id, date: new Date(run.response.measuredAt), value: run.scores[metric] as number }))
      .sort((a, b) => a.date.getTime() - b.date.getTime());
    if (range === "all" || valid.length === 0) return valid;
    const days = Number.parseInt(range, 10);
    const cutoff = now - days * 24 * 60 * 60 * 1000;
    return valid.filter((point) => point.date.getTime() >= cutoff);
  }, [primaryRuns, metric, range, now]);

  const width = 760;
  const height = 250;
  const left = 42;
  const right = 14;
  const top = 14;
  const bottom = 34;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const firstTime = points[0]?.date.getTime() ?? 0;
  const lastTime = points[points.length - 1]?.date.getTime() ?? firstTime;
  const x = (date: Date) => lastTime === firstTime ? left + plotWidth / 2 : left + ((date.getTime() - firstTime) / (lastTime - firstTime)) * plotWidth;
  const y = (value: number) => top + (100 - Math.max(0, Math.min(100, value))) / 100 * plotHeight;
  const linePath = points.map((point, index) => `${index === 0 ? "M" : "L"} ${x(point.date)} ${y(point.value)}`).join(" ");
  const areaPath = points.length ? `${linePath} L ${x(points[points.length - 1].date)} ${top + plotHeight} L ${x(points[0].date)} ${top + plotHeight} Z` : "";
  const benchmarkPath = competitorPoints.filter((point) => point.date.getTime() >= firstTime && point.date.getTime() <= lastTime).map((point, index) => `${index === 0 ? "M" : "L"} ${x(point.date)} ${y(point.value)}`).join(" ");
  const latest = points[points.length - 1];
  const first = points[0];
  const delta = latest && first && points.length > 1 ? latest.value - first.value : null;

  return (
    <section className="analyticsPanel" aria-labelledby="analytics-heading">
      <div className="analyticsHead">
        <div>
          <p className="analyticsEyebrow">Performance intelligence</p>
          <h2 id="analytics-heading">Visibility Trend <span className="analyticsInfo" title="Trend history is calculated from recorded tenant measurements. Competitor and industry averages appear only when comparable datasets are available.">ⓘ</span></h2>
          <p className="analyticsSub">Explore measured performance by metric, time window, and chart style.</p>
          <div className="analyticsLegend"><span><i className="legendKyzen" />{primaryBrand ?? "Workspace"}</span><span><i className="legendCompetitor" />Competitor Avg {competitorPoints.length ? "" : "· unavailable"}</span><span><i className="legendIndustry" />Industry Avg · not connected</span></div>
        </div>
        <div className="analyticsLatest">
          <strong>{latest ? `${latest.value.toFixed(1)}%` : "—"}</strong>
          <span>{delta === null ? "Change unavailable" : `${delta >= 0 ? "+" : ""}${delta.toFixed(1)} pts in range`}</span>
        </div>
      </div>

      <div className="analyticsToolbar">
        <div className="analyticsTabs" role="group" aria-label="Chart metric">
          {metrics.map((item) => (
            <button key={item.key} type="button" className={metric === item.key ? "active" : ""} aria-pressed={metric === item.key} onClick={() => setMetric(item.key)}>{item.label}</button>
          ))}
        </div>
        <div className="analyticsTabs analyticsRange" role="group" aria-label="Date range">
          {(["7d", "30d", "90d", "all"] as ChartRange[]).map((item) => (
            <button key={item} type="button" className={range === item ? "active" : ""} aria-pressed={range === item} onClick={() => onRangeChange(item)}>{item === "all" ? "All" : item.toUpperCase()}</button>
          ))}
        </div>
      </div>

      <div className="analyticsChartWrap">
        <div className="analyticsViewSwitch" role="group" aria-label="Chart type">
          <button type="button" className={view === "line" ? "active" : ""} aria-label="Line chart" aria-pressed={view === "line"} onClick={() => setView("line")}>↗ Line</button>
          <button type="button" className={view === "area" ? "active" : ""} aria-label="Area chart" aria-pressed={view === "area"} onClick={() => setView("area")}>▰ Area</button>
          <button type="button" className={view === "bar" ? "active" : ""} aria-label="Bar chart" aria-pressed={view === "bar"} onClick={() => setView("bar")}>▥ Bars</button>
        </div>
        {points.length === 0 ? (
          <div className="analyticsEmpty">
            <strong>No historical measurements in this range</strong>
            <span>Run additional live measurements to populate this chart. Kyzen will not invent trend data.</span>
          </div>
        ) : (
          <svg className="analyticsSvg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${metric} score history, ${points.length} measurements, ${view} chart`}>
            {[0, 25, 50, 75, 100].map((tick) => (
              <g key={tick}>
                <line x1={left} x2={width - right} y1={y(tick)} y2={y(tick)} className="analyticsGridLine" />
                <text x={left - 10} y={y(tick) + 4} textAnchor="end" className="analyticsAxisText">{tick}</text>
              </g>
            ))}
            {view === "bar" ? points.map((point) => {
              const slot = plotWidth / points.length;
              const barWidth = Math.max(3, Math.min(24, slot * 0.62));
              return <rect key={point.id} x={x(point.date) - barWidth / 2} y={y(point.value)} width={barWidth} height={top + plotHeight - y(point.value)} rx="3" className="analyticsBar"><title>{point.date.toLocaleString()}: {point.value}%</title></rect>;
            }) : (
              <>
                {view === "area" && <path d={areaPath} className="analyticsArea" />}
                {benchmarkPath && <path d={benchmarkPath} className="analyticsBenchmark" />}\n                <path d={linePath} className="analyticsLine" />
                {points.map((point) => <circle key={point.id} cx={x(point.date)} cy={y(point.value)} r={points.length > 36 ? 2.5 : 4} className="analyticsPoint"><title>{point.date.toLocaleString()}: {point.value}%</title></circle>)}
              </>
            )}
            <text x={left} y={height - 8} className="analyticsAxisText">{first?.date.toLocaleDateString()}</text>
            <text x={width - right} y={height - 8} textAnchor="end" className="analyticsAxisText">{latest?.date.toLocaleDateString()}</text>
          </svg>
        )}
      </div>
      <div className="analyticsFoot">
        <span>{points.length} recorded measurement{points.length === 1 ? "" : "s"}</span>
        <span>Scale: 0–100</span>
        <span>Source: workspace evidence</span>
      </div>
    </section>
  );
}
