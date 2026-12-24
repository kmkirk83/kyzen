"use client";

import { useEffect, useMemo, useState } from "react";

type EngineActual = {
  engine: string; model: string;
  status: "measured" | "failed" | "not_configured";
  visibilityScore: number | null; securityScore: number | null;
  rank: number | null; rankListSize: number | null;
  mentioned: boolean; mentionCount: number; citationCount: number;
  citationDomains: string[]; error?: string; measuredAt?: string;
};
type Payload = {
  actuals: {
    engines: EngineActual[];
    rankRange: { min: number | null; max: number | null; median: number | null; rankedEngines: number; measuredEngines: number };
    visibility: { min: number | null; max: number | null; median: number | null };
    security: { min: number | null; max: number | null; median: number | null };
    measuredEngines: number; failedEngines: number; notConfiguredEngines: number;
  };
  readiness: Array<{ id: string; label: string; status: string; model?: string }>;
  prompts: string[];
  matrix: Array<{ engine: string; label: string; cells: Array<{ prompt: string; visibilityScore: number | null; securityScore: number | null; rank: number | null }> }>;
  trend: Array<{ measuredAt: string; engine: string; visibilityScore: number | null; securityScore: number | null; rank: number | null; citationCount: number; mentionCount: number }>;
  liveRunCount: number;
  citationBreakdown?: Array<{ domain: string; citationCount: number; engines: string[]; sharePct: number }>;
  recommendations?: Array<{ priority: string; title: string; detail: string }>;
  alerts?: { evaluations: Array<{ metric: string; threshold: number; actual: number | null; breached: boolean }>; delivery: string };
};

const STYLES = [
  { key: "score", label: "Score" },
  { key: "rank", label: "Rank" },
  { key: "sov", label: "Share of voice" },
  { key: "citations", label: "Citations" },
  { key: "security", label: "Security" },
] as const;
const CHARTS = [
  { key: "bar", label: "Bars" },
  { key: "line", label: "Trend" },
  { key: "radar", label: "Radar" },
  { key: "donut", label: "Donut" },
  { key: "band", label: "Rank band" },
  { key: "heatmap", label: "Heatmap" },
  { key: "table", label: "Table" },
] as const;
type StyleKey = (typeof STYLES)[number]["key"];
type ChartKey = (typeof CHARTS)[number]["key"];
const COLORS = ["#38bdf8", "#a78bfa", "#34d399", "#fbbf24", "#f472b6", "#94a3b8"];
const PREF_KEY = "kyzen-engine-actuals-view";

export default function EngineActualsPanel() {
  const [data, setData] = useState<Payload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [style, setStyle] = useState<StyleKey>("score");
  const [chart, setChart] = useState<ChartKey>("bar");

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(PREF_KEY) || "{}") as { style?: StyleKey; chart?: ChartKey };
      queueMicrotask(() => {
        if (saved.style && STYLES.some((s) => s.key === saved.style)) setStyle(saved.style);
        if (saved.chart && CHARTS.some((c) => c.key === saved.chart)) setChart(saved.chart);
      });
    } catch { /* ignore */ }
    fetch("/api/visibility/engines")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("engines request failed"))))
      .then(setData)
      .catch(() => setError("Engine actuals unavailable right now."));
  }, []);

  function persist(nextStyle: StyleKey, nextChart: ChartKey) {
    setStyle(nextStyle); setChart(nextChart);
    try { localStorage.setItem(PREF_KEY, JSON.stringify({ style: nextStyle, chart: nextChart })); } catch { /* ignore */ }
  }

  const labelOf = useMemo(() => {
    const map = new Map((data?.readiness ?? []).map((r) => [r.id, r.label]));
    return (id: string) => map.get(id) ?? id;
  }, [data]);

  if (error) return <section aria-label="Engine actuals"><h2>Engine actuals</h2><p>{error}</p></section>;
  if (!data) return <section aria-label="Engine actuals"><h2>Engine actuals</h2><p>Loading measured engine figures…</p></section>;

  const engines = data.actuals.engines;
  const measured = engines.filter((e) => e.status === "measured");
  const totalMentions = measured.reduce((t, e) => t + e.mentionCount, 0);
  const valueOf = (e: EngineActual): number | null => {
    if (e.status !== "measured") return null;
    switch (style) {
      case "score": return e.visibilityScore;
      case "security": return e.securityScore;
      case "citations": return e.citationCount;
      case "rank": return e.rank;
      case "sov": return totalMentions ? Math.round((e.mentionCount / totalMentions) * 100) : 0;
    }
  };
  const maxVal = Math.max(1, ...engines.map((e) => valueOf(e) ?? 0));
  const rr = data.actuals.rankRange;

  const switcher = (items: readonly { key: string; label: string }[], active: string, onPick: (k: string) => void, aria: string) => (
    <div role="group" aria-label={aria} style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
      {items.map((i) => (
        <button key={i.key} type="button" aria-pressed={active === i.key}
          onClick={() => onPick(i.key)}
          style={{
            padding: "6px 12px", borderRadius: 999, cursor: "pointer", minHeight: 36,
            border: "1px solid var(--border, #334155)",
            background: active === i.key ? "var(--accent, #2563eb)" : "transparent",
            color: active === i.key ? "#fff" : "inherit", fontSize: 13,
          }}>{i.label}</button>
      ))}
    </div>
  );

  return (
    <section aria-label="Engine actuals" style={{ marginTop: 24 }}>
      <h2>Engine actuals — measured, not sample</h2>
      <p style={{ opacity: 0.85 }}>
        {data.actuals.measuredEngines} measured · {data.actuals.failedEngines} failed/no run ·{" "}
        {data.actuals.notConfiguredEngines} not configured · {data.liveRunCount} live run(s).
        Rank range: {rr.min === null ? "no engine ranked the brand in a list yet" : `#${rr.min}–#${rr.max} (median #${rr.median}, ${rr.rankedEngines} ranked engine(s))`}.
        Security median: {data.actuals.security.median ?? "—"}/100. Greyed engines have no key configured — no figures are simulated for them.
      </p>
      <div style={{ display: "grid", gap: 10, margin: "12px 0" }}>
        {switcher(STYLES, style, (k) => persist(k as StyleKey, chart), "Measurement style")}
        {switcher(CHARTS, chart, (k) => persist(style, k as ChartKey), "Chart type")}
      </div>

      {measured.length === 0 ? (
        <p>No live engine run yet. Configure an engine key and run a batch measure — actual figures will appear here.</p>
      ) : chart === "bar" ? (
        <div>
          {engines.map((e, i) => {
            const v = valueOf(e);
            const grey = e.status !== "measured";
            return (
              <div key={e.engine} style={{ display: "grid", gridTemplateColumns: "110px 1fr 64px", gap: 8, alignItems: "center", margin: "6px 0", opacity: grey ? 0.45 : 1 }}>
                <span>{labelOf(e.engine)}</span>
                <div style={{ height: 18, background: "rgba(148,163,184,.25)", borderRadius: 6, overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${v === null ? 0 : Math.max(2, (v / maxVal) * 100)}%`, background: grey ? "#64748b" : COLORS[i % COLORS.length] }} />
                </div>
                <span>{grey ? (e.status === "not_configured" ? "no key" : "no run") : style === "rank" ? (v === null ? "unranked" : `#${v}`) : `${v}${style === "sov" ? "%" : ""}`}</span>
              </div>
            );
          })}
        </div>
      ) : chart === "line" ? (
        <TrendChart trend={data.trend} style={style} labelOf={labelOf} />
      ) : chart === "radar" ? (
        <RadarChart engines={measured} labelOf={labelOf} />
      ) : chart === "donut" ? (
        <DonutChart engines={engines} valueOf={valueOf} labelOf={labelOf} style={style} />
      ) : chart === "band" ? (
        <RankBand engines={engines} labelOf={labelOf} />
      ) : chart === "heatmap" ? (
        <Heatmap matrix={data.matrix} prompts={data.prompts} style={style} />
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table>
            <thead><tr><th>Engine</th><th>Status</th><th>Model</th><th>Visibility</th><th>Security</th><th>Rank</th><th>Mentions</th><th>Citations</th></tr></thead>
            <tbody>
              {engines.map((e) => (
                <tr key={e.engine} style={{ opacity: e.status === "measured" ? 1 : 0.45 }}>
                  <td>{labelOf(e.engine)}</td>
                  <td>{e.status === "not_configured" ? "not configured" : e.status}</td>
                  <td>{e.model || "—"}</td>
                  <td>{e.visibilityScore ?? "—"}</td>
                  <td>{e.securityScore ?? "—"}</td>
                  <td>{e.rank === null ? "unranked" : `#${e.rank}${e.rankListSize ? ` of ${e.rankListSize}` : ""}`}</td>
                  <td>{e.status === "measured" ? e.mentionCount : "—"}</td>
                  <td>{e.status === "measured" ? e.citationCount : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {(data.citationBreakdown?.length ?? 0) > 0 && (
        <div>
          <h3>Citation source breakdown</h3>
          <ul>{data.citationBreakdown!.map((c) => (
            <li key={c.domain}>{c.domain} — {c.citationCount} citation(s) · {c.sharePct}% · {c.engines.join(", ")}</li>
          ))}</ul>
        </div>
      )}
      {(data.recommendations?.length ?? 0) > 0 && (
        <div>
          <h3>Recommended actions</h3>
          <ul>{data.recommendations!.map((r) => (
            <li key={r.title}><strong>[{r.priority}] {r.title}:</strong> {r.detail}</li>
          ))}</ul>
        </div>
      )}
      {data.alerts && (
        <p style={{ fontSize: 13 }}>
          Alert thresholds: {data.alerts.evaluations.map((e) => `${e.metric} ${e.actual ?? "—"} vs ${e.threshold}${e.breached ? " ⚠ breached" : " ok"}`).join(" · ")}
          {" "}(evaluation live; notification delivery not wired yet) ·{" "}
          <a href="/report">White-label report export</a>
        </p>
      )}
      <p style={{ fontSize: 12, opacity: 0.75 }}>
        Actuals only: rank parsed from ranked lists in real responses; security from citations actually present
        (domain-quality weighting is an estimate — see docs/SCORING.md). Share of voice = share of brand mentions across measured engines.
      </p>
    </section>
  );
}

function TrendChart({ trend, style, labelOf }: { trend: Payload["trend"]; style: StyleKey; labelOf: (id: string) => string }) {
  const engines = Array.from(new Set(trend.map((t) => t.engine)));
  const val = (t: Payload["trend"][number]) =>
    style === "security" ? t.securityScore : style === "citations" ? t.citationCount * 10 : style === "rank" ? (t.rank ? Math.max(0, 110 - t.rank * 10) : null) : t.visibilityScore;
  const W = 640, H = 220, P = 28;
  if (trend.length < 2) return <p>Trend needs at least two live runs.</p>;
  const times = trend.map((t) => new Date(t.measuredAt).getTime());
  const t0 = Math.min(...times), t1 = Math.max(...times) || t0 + 1;
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto" }} role="img" aria-label="Trend chart">
        {[0, 25, 50, 75, 100].map((y) => (
          <g key={y}><line x1={P} x2={W - P} y1={H - P - (y / 100) * (H - 2 * P)} y2={H - P - (y / 100) * (H - 2 * P)} stroke="rgba(148,163,184,.3)" /><text x={2} y={H - P - (y / 100) * (H - 2 * P) + 4} fontSize="10" fill="currentColor">{y}</text></g>
        ))}
        {engines.map((engine, ei) => {
          const pts = trend.filter((t) => t.engine === engine && val(t) !== null)
            .map((t) => `${P + ((new Date(t.measuredAt).getTime() - t0) / Math.max(1, t1 - t0)) * (W - 2 * P)},${H - P - ((val(t) as number) / 100) * (H - 2 * P)}`);
          return pts.length ? <polyline key={engine} points={pts.join(" ")} fill="none" stroke={COLORS[ei % COLORS.length]} strokeWidth="2.5" /> : null;
        })}
      </svg>
      <p>{engines.map((e, i) => <span key={e} style={{ color: COLORS[i % COLORS.length], marginRight: 12 }}>● {labelOf(e)}</span>)}</p>
    </div>
  );
}

function RadarChart({ engines, labelOf }: { engines: EngineActual[]; labelOf: (id: string) => string }) {
  const dims = ["Visibility", "Security", "Citations", "Mentions", "Rank"];
  const vals = (e: EngineActual) => [
    e.visibilityScore ?? 0, e.securityScore ?? 0,
    Math.min(100, e.citationCount * 12.5), Math.min(100, e.mentionCount * 10),
    e.rank ? Math.max(0, 110 - e.rank * 10) : 0,
  ];
  const C = 130, R = 95;
  const point = (i: number, v: number) => {
    const a = (Math.PI * 2 * i) / dims.length - Math.PI / 2;
    return `${C + Math.cos(a) * R * (v / 100)},${C + Math.sin(a) * R * (v / 100)}`;
  };
  return (
    <div>
      <svg viewBox="0 0 260 260" style={{ width: "min(340px,100%)", height: "auto" }} role="img" aria-label="Radar chart">
        {[25, 50, 75, 100].map((ring) => (
          <polygon key={ring} points={dims.map((_, i) => point(i, ring)).join(" ")} fill="none" stroke="rgba(148,163,184,.35)" />
        ))}
        {dims.map((d, i) => { const [x, y] = point(i, 118).split(","); return <text key={d} x={x} y={y} fontSize="10" textAnchor="middle" fill="currentColor">{d}</text>; })}
        {engines.map((e, ei) => (
          <polygon key={e.engine} points={vals(e).map((v, i) => point(i, v)).join(" ")}
            fill={COLORS[ei % COLORS.length]} fillOpacity="0.18" stroke={COLORS[ei % COLORS.length]} strokeWidth="2" />
        ))}
      </svg>
      <p>{engines.map((e, i) => <span key={e.engine} style={{ color: COLORS[i % COLORS.length], marginRight: 12 }}>● {labelOf(e.engine)}</span>)}</p>
    </div>
  );
}

function DonutChart({ engines, valueOf, labelOf, style }: { engines: EngineActual[]; valueOf: (e: EngineActual) => number | null; labelOf: (id: string) => string; style: StyleKey }) {
  const parts = engines.map((e, i) => ({ e, i, v: Math.max(0, valueOf(e) ?? 0) })).filter((p) => p.v > 0);
  const total = parts.reduce((t, p) => t + p.v, 0);
  if (!total) return <p>No {style} share to chart yet.</p>;
  const R = 80, C = 100, CIRC = 2 * Math.PI * R;
  const offsets = parts.map((_, idx) =>
    -parts.slice(0, idx).reduce((t, q) => t + q.v / total, 0) * CIRC,
  );
  return (
    <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "center" }}>
      <svg viewBox="0 0 200 200" style={{ width: 200, height: 200 }} role="img" aria-label="Donut chart">
        {parts.map((p, idx) => {
          const frac = p.v / total; const offset = offsets[idx];
          return <circle key={p.e.engine} cx={C} cy={C} r={R} fill="none" stroke={COLORS[p.i % COLORS.length]} strokeWidth="30"
            strokeDasharray={`${frac * CIRC} ${CIRC}`} strokeDashoffset={offset} transform={`rotate(-90 ${C} ${C})`} />;
        })}
      </svg>
      <ul>{parts.map((p) => <li key={p.e.engine} style={{ color: COLORS[p.i % COLORS.length] }}>{labelOf(p.e.engine)}: {Math.round((p.v / total) * 100)}%</li>)}</ul>
    </div>
  );
}

function RankBand({ engines, labelOf }: { engines: EngineActual[]; labelOf: (id: string) => string }) {
  const maxRank = Math.max(5, ...engines.map((e) => e.rankListSize ?? e.rank ?? 0));
  return (
    <div>
      {engines.map((e, i) => (
        <div key={e.engine} style={{ display: "grid", gridTemplateColumns: "110px 1fr 80px", gap: 8, alignItems: "center", margin: "8px 0", opacity: e.status === "measured" ? 1 : 0.45 }}>
          <span>{labelOf(e.engine)}</span>
          <div style={{ position: "relative", height: 14, background: "rgba(148,163,184,.25)", borderRadius: 7 }}>
            {e.rank !== null && (
              <span title={`Rank #${e.rank}`} style={{ position: "absolute", left: `calc(${((e.rank - 1) / maxRank) * 100}% )`, top: -3, width: 20, height: 20, borderRadius: "50%", background: COLORS[i % COLORS.length] }} />
            )}
          </div>
          <span>{e.status !== "measured" ? (e.status === "not_configured" ? "no key" : "no run") : e.rank === null ? "unranked" : `#${e.rank}`}</span>
        </div>
      ))}
      <p style={{ fontSize: 12, opacity: 0.75 }}>Left = rank #1 (best). Dots only where a real response ranked the brand.</p>
    </div>
  );
}

function Heatmap({ matrix, prompts, style }: { matrix: Payload["matrix"]; prompts: string[]; style: StyleKey }) {
  if (!prompts.length) return <p>No measured prompts yet.</p>;
  const cellVal = (c: Payload["matrix"][number]["cells"][number]) =>
    style === "security" ? c.securityScore : style === "rank" ? (c.rank ? Math.max(0, 110 - c.rank * 10) : null) : c.visibilityScore;
  return (
    <div style={{ overflowX: "auto" }}>
      <table>
        <thead><tr><th>Engine</th>{prompts.map((p) => <th key={p} title={p}>{p.length > 28 ? `${p.slice(0, 28)}…` : p}</th>)}</tr></thead>
        <tbody>
          {matrix.map((row) => (
            <tr key={row.engine}>
              <td>{row.label}</td>
              {row.cells.map((c) => {
                const v = cellVal(c);
                return (
                  <td key={c.prompt} style={{
                    textAlign: "center", minWidth: 72, padding: 8,
                    background: v === null ? "rgba(100,116,139,.25)" : `rgba(56,189,248,${0.12 + (v / 100) * 0.75})`,
                  }}>{v === null ? "—" : style === "rank" ? (c.rank ? `#${c.rank}` : "—") : v}</td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
