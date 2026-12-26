"use client";
import { useEffect, useState } from "react";

/** Peec-style white-label client report: print/PDF view of engine actuals.
 *  Brand name via ?brand= ; figures come from /api/visibility/engines. */
export default function ReportPage() {
  type ReportData = {
    liveRunCount: number;
    actuals: {
      measuredEngines: number;
      rankRange: { min: number | null; max: number | null; median: number | null };
      visibility: { median: number | null };
      security: { median: number | null };
      engines: Array<{ engine: string; status: string; visibilityScore: number | null; securityScore: number | null; rank: number | null; mentionCount: number; citationCount: number }>;
    };
    citationBreakdown?: Array<{ domain: string; citationCount: number; sharePct: number }>;
    recommendations?: Array<{ title: string; detail: string }>;
  };
  const [data, setData] = useState<ReportData | null>(null);
  const [brand, setBrand] = useState("Client");
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [shareError, setShareError] = useState<string | null>(null);
  async function createShareLink() {
    setShareError(null);
    const r = await fetch("/api/report/share", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ brand, expiresInDays: 30 }),
    });
    const body = await r.json().catch(() => ({}));
    if (!r.ok) { setShareError(body.error || "Log in to create a share link."); return; }
    setShareUrl(body.shareUrl);
  }
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    queueMicrotask(() => setBrand(params.get("brand") || "Client"));
    fetch("/api/visibility/engines").then((r) => r.json()).then(setData).catch(() => setData(null));
  }, []);
  if (!data) return <main style={{ padding: 32, fontFamily: "system-ui" }}>Loading report…</main>;
  const a = data.actuals;
  return (
    <main style={{ padding: 32, fontFamily: "system-ui", maxWidth: 860, margin: "0 auto", color: "#111", background: "#fff" }}>
      <h1>{brand} — AI Visibility Report</h1>
      <p>Measured {new Date().toISOString().slice(0, 10)} · {a.measuredEngines} engine(s) measured · {data.liveRunCount} live run(s) · actual figures only</p>
      <p><strong>Rank range:</strong> {a.rankRange.min === null ? "not ranked yet" : `#${a.rankRange.min}–#${a.rankRange.max} (median #${a.rankRange.median})`} ·
      <strong> Visibility median:</strong> {a.visibility.median ?? "—"}/100 ·
      <strong> Security median:</strong> {a.security.median ?? "—"}/100</p>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead><tr>{["Engine", "Status", "Visibility", "Security", "Rank", "Mentions", "Citations"].map((h) => <th key={h} style={{ textAlign: "left", borderBottom: "2px solid #111", padding: 6 }}>{h}</th>)}</tr></thead>
        <tbody>
          {a.engines.map((e) => (
            <tr key={e.engine} style={{ opacity: e.status === "measured" ? 1 : 0.5 }}>
              <td style={{ padding: 6 }}>{e.engine}</td><td style={{ padding: 6 }}>{e.status}</td>
              <td style={{ padding: 6 }}>{e.visibilityScore ?? "—"}</td><td style={{ padding: 6 }}>{e.securityScore ?? "—"}</td>
              <td style={{ padding: 6 }}>{e.rank === null ? "unranked" : `#${e.rank}`}</td>
              <td style={{ padding: 6 }}>{e.mentionCount}</td><td style={{ padding: 6 }}>{e.citationCount}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2>Citation sources</h2>
      <ul>{(data.citationBreakdown ?? []).map((c) => <li key={c.domain}>{c.domain} — {c.citationCount} citation(s), {c.sharePct}%</li>)}</ul>
      <h2>Recommended actions</h2>
      <ul>{(data.recommendations ?? []).map((r) => <li key={r.title}><strong>{r.title}:</strong> {r.detail}</li>)}</ul>
      <div style={{ marginTop: 16, display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button onClick={() => window.print()} style={{ padding: "10px 18px" }}>Print / save PDF</button>
        <button onClick={createShareLink} style={{ padding: "10px 18px" }}>Create public share link (30 days)</button>
      </div>
      {shareUrl && <p style={{ wordBreak: "break-all" }}>Share link (shown once): <a href={shareUrl}>{shareUrl}</a></p>}
      {shareError && <p style={{ color: "#b91c1c" }}>{shareError}</p>}
      <p style={{ fontSize: 12, opacity: 0.7 }}>Methodology: docs/SCORING.md — rank parsed from real ranked lists; security from citations actually present (domain quality is an estimate).</p>
    </main>
  );
}
