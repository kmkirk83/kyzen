"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

/* BrandVision-style board (equivalent layout, Kyzen actual data only).
   Every figure comes from /api/visibility/engines; unconfigured engines and
   empty series render honest empty states — nothing is simulated. */

type Engine = { engine: string; model: string; status: string; visibilityScore: number | null;
  securityScore: number | null; rank: number | null; mentionCount: number; citationCount: number; measuredAt?: string };
type Payload = {
  actuals: { engines: Engine[]; measuredEngines: number; notConfiguredEngines: number;
    rankRange: { min: number | null; max: number | null; median: number | null };
    security: { median: number | null }; visibility: { median: number | null } };
  readiness: Array<{ id: string; label: string }>;
  prompts: string[];
  matrix: Array<{ engine: string; label: string; cells: Array<{ prompt: string; visibilityScore: number | null }> }>;
  trend: Array<{ measuredAt: string; engine: string; visibilityScore: number | null; securityScore: number | null; mentionCount: number; citationCount: number }>;
  liveRunCount: number;
  alerts?: { evaluations: Array<{ metric: string; actual: number | null; threshold: number; breached: boolean }> };
};
const TABS = ["Overview", "Competitors", "Brand Mentions", "Alerts", "Reports"] as const;
const COLORS = ["#10d98a", "#2f7bff", "#ff8a1e", "#94a3b8", "#a78bfa", "#f472b6"];
const RAIL = ["▦", "▥", "◎", "🔔", "⚙"];

function area(points: (number | null)[], w = 640, h = 220) {
  const vals = points.filter((v): v is number => v !== null);
  if (vals.length < 2) return null;
  const max = Math.max(100, ...vals), step = w / (points.length - 1);
  const xy = points.map((v, i) => v === null ? null : [i * step, h - (v / max) * (h - 24) - 8] as const).filter(Boolean) as (readonly [number, number])[];
  const line = xy.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
  return { line, fill: `${line} L${w},${h} L0,${h} Z`, xy };
}

export default function BrandVisionBoard() {
  const [data, setData] = useState<Payload | null>(null);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Overview");
  const [err, setErr] = useState(false);
  const router = useRouter();
  useEffect(() => {
    fetch("/api/visibility/engines").then((r) => r.ok ? r.json() : Promise.reject())
      .then(setData).catch(() => setErr(true));
  }, []);
  if (err) return <section className="bvBoard"><p>Brand board unavailable right now.</p></section>;
  if (!data) return <section className="bvBoard"><p>Loading measured brand figures…</p></section>;

  const label = (id: string) => data.readiness.find((r) => r.id === id)?.label ?? id;
  const measured = data.actuals.engines.filter((e) => e.status === "measured");
  const totalMentions = measured.reduce((t, e) => t + e.mentionCount, 0);
  const sov = measured.map((e, i) => ({ name: label(e.engine), color: COLORS[i % 6],
    pct: totalMentions ? Math.round((e.mentionCount / totalMentions) * 100) : 0 }));
  const trend = [...data.trend].sort((a, b) => a.measuredAt.localeCompare(b.measuredAt));
  const vis = area(trend.map((t) => t.visibilityScore));
  const sec = area(trend.map((t) => t.securityScore));
  const feed = [...trend].reverse().slice(0, 6);
  const topics = data.prompts.map((p) => {
    const cells = data.matrix.flatMap((m) => m.cells.filter((c) => c.prompt === p && c.visibilityScore !== null));
    return { p, avg: cells.length ? Math.round(cells.reduce((t, c) => t + (c.visibilityScore ?? 0), 0) / cells.length) : null };
  }).filter((t) => t.avg !== null).sort((a, b) => (b.avg ?? 0) - (a.avg ?? 0)).slice(0, 4);
  const rr = data.actuals.rankRange;
  const show = (t: string) => tab === "Overview" || tab === t;

  return (
    <section className="bvBoard" aria-label="Competitor analysis and brand detection">
      <nav className="bvRail" aria-label="Sections">
        {RAIL.map((g, i) => <span key={i} className={i === 1 ? "bvRailOn" : ""} aria-hidden>{g}</span>)}
      </nav>
      <div className="bvBody">
        <div className="bvTop">
          <strong className="bvLogo">KYZEN<span>VISION</span></strong>
          <div className="bvTabs" role="tablist" aria-label="Dashboard views">
            {TABS.map((t) => (
              <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? "bvTabOn" : ""}
                onClick={() => t === "Reports" ? router.push("/report") : setTab(t)}>{t}</button>
            ))}
          </div>
          <span className="bvLive">{data.liveRunCount} live run(s)</span>
        </div>
        <h2 className="bvTitle">Competitor Analysis &amp; Brand Detection over time</h2>
        <div className="bvGrid">
          {show("Competitors") && (
            <article className="bvCard">
              <h3>Competitor Share of Voice</h3><p className="bvSub">share of brand mentions, measured engines</p>
              {sov.length ? <>
                <div className="bvBars">{sov.map((s) => (
                  <div key={s.name} className="bvBarCol">
                    <strong>{s.pct}%</strong>
                    <i style={{ height: `${Math.max(4, s.pct)}%`, background: `linear-gradient(180deg, ${s.color}, ${s.color}55)` }} />
                    <span>{s.name}</span>
                  </div>))}</div>
                <p className="bvLegend">{sov.map((s) => <span key={s.name}><i style={{ background: s.color }} />{s.name}</span>)}</p>
              </> : <p className="bvEmpty">No live engine run yet — run a batch measure.</p>}
            </article>)}
          {show("Overview") && (
            <article className="bvCard bvWide">
              <h3>Brand Detection Trends</h3>
              <p className="bvLegend"><span><i style={{ background: "#10d98a" }} />Visibility</span><span><i style={{ background: "#ff8a1e" }} />Security</span></p>
              {vis ? <svg viewBox="0 0 640 220" className="bvChart" role="img" aria-label="Detection trend">
                <path d={vis.fill} fill="rgba(16,217,138,.18)" /><path d={vis.line} fill="none" stroke="#10d98a" strokeWidth="3" />
                {sec && <><path d={sec.fill} fill="rgba(255,138,30,.14)" /><path d={sec.line} fill="none" stroke="#ff8a1e" strokeWidth="3" /></>}
                {vis.xy.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r="4" fill="#10d98a" />)}
              </svg> : <p className="bvEmpty">Trend needs at least two live runs.</p>}
            </article>)}
          {show("Brand Mentions") && (
            <article className="bvCard">
              <h3>Live Brand Mentions Feed</h3><p className="bvSub">latest measured runs</p>
              {feed.length ? <table className="bvFeed"><thead><tr><th>Timestamp</th><th>Source</th><th>Score</th><th>Mentions</th></tr></thead>
                <tbody>{feed.map((f, i) => <tr key={i}>
                  <td>{new Date(f.measuredAt).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</td>
                  <td>{label(f.engine)}</td>
                  <td>{f.visibilityScore === null ? "—" : `${f.visibilityScore >= 70 ? "🟢" : f.visibilityScore >= 40 ? "🟡" : "🟠"} ${f.visibilityScore}`}</td>
                  <td>×{f.mentionCount} · {f.citationCount} cit.</td></tr>)}</tbody></table>
              : <p className="bvEmpty">No mentions measured yet.</p>}
            </article>)}
          {show("Overview") && (
            <article className="bvCard bvWide">
              <h3>Sentiment Analysis Over Time</h3>
              <p className="bvSub">security/trust score per live run (actual signal, not sampled sentiment)</p>
              {sec ? <svg viewBox="0 0 640 220" className="bvChart" role="img" aria-label="Security trend">
                <path d={sec.fill} fill="rgba(16,217,138,.15)" /><path d={sec.line} fill="none" stroke="#10d98a" strokeWidth="3" />
                {sec.xy.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r="4" fill="#e2e8f0" />)}
              </svg> : <p className="bvEmpty">Needs at least two live runs.</p>}
            </article>)}
          {show("Competitors") && (
            <article className="bvCard">
              <h3>Top Competing Topics</h3><p className="bvSub">avg visibility by prompt</p>
              {topics.length ? topics.map((t, i) => (
                <div key={t.p} className="bvTopic"><span title={t.p}>{t.p}</span>
                  <i><b style={{ width: `${t.avg}%`, background: COLORS[i % 6] }} /></i><strong>{t.avg}%</strong></div>
              )) : <p className="bvEmpty">No measured prompts yet.</p>}
            </article>)}
          {show("Alerts") && (
            <article className="bvCard">
              <h3>Competitor Key Metrics</h3>
              <div className="bvMetrics">
                <div><span>SOV (top engine)</span><strong>{sov.length ? `${Math.max(...sov.map((s) => s.pct))}%` : "—"}</strong></div>
                <div><span>Visibility median</span><strong>{data.actuals.visibility.median ?? "—"}</strong></div>
                <div><span>Security median</span><strong>{data.actuals.security.median ?? "—"}/100</strong></div>
                <div><span>Rank range</span><strong>{rr.min === null ? "unranked" : `#${rr.min}–#${rr.max}`}</strong></div>
              </div>
              {data.alerts?.evaluations?.length ? <p className="bvSub">{data.alerts.evaluations.map((e) =>
                `${e.metric} ${e.actual ?? "—"} vs ${e.threshold}${e.breached ? " ⚠" : " ok"}`).join(" · ")}</p> : null}
              <p className="bvSub">{data.actuals.measuredEngines} measured · {data.actuals.notConfiguredEngines} not configured (no figures simulated)</p>
            </article>)}
        </div>
      </div>
    </section>
  );
}
