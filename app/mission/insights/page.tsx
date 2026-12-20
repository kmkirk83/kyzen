"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { MissionShell } from "../components/MissionShell";

type Run = {
  id: string; brandName: string; prompt: string; surface: string;
  scores: { overall: number }; response: { provider?: string; measuredAt: string };
  evidence?: { mentioned?: boolean; mentionCount?: number; isLive?: boolean };
};

export default function CompetitorIntelPage() {
  const [runs, setRuns] = useState<Run[]>([]);
  const [primaryBrandName, setPrimaryBrandName] = useState<string | null>(null);
  const [brandName, setBrandName] = useState("");
  const [prompt, setPrompt] = useState("");
  const [surface, setSurface] = useState("answer_engines");
  const [loading, setLoading] = useState(true);
  const [measuring, setMeasuring] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/visibility/measure");
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Unable to load competitor evidence.");
      setRuns(Array.isArray(data.runs) ? data.runs : []);
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to load competitor evidence."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => {
    void refresh();
    fetch("/api/dashboard/search-index").then((response) => response.ok ? response.json() : null).then((data) => {
      if (typeof data?.primaryBrandName === "string") setPrimaryBrandName(data.primaryBrandName);
    }).catch(() => {});
  }, [refresh]);

  const comparison = useMemo(() => {
    const brands = [...new Set(runs.map((run) => run.brandName))];
    const primary = primaryBrandName ?? (brands.length === 1 ? brands[0] : null);
    const keys = new Map<string, Set<string>>();
    const mentions = new Map<string, Map<string, number>>();
    runs.forEach((run) => {
      const key = [run.prompt, run.response.provider ?? "unknown", run.surface].join("|");
      if (!keys.has(run.brandName)) keys.set(run.brandName, new Set());
      if (!mentions.has(run.brandName)) mentions.set(run.brandName, new Map());
      keys.get(run.brandName)?.add(key);
      mentions.get(run.brandName)?.set(key, run.evidence?.mentionCount ?? (run.evidence?.mentioned ? 1 : 0));
    });
    const comparable = brands.length > 1 ? [...(keys.get(brands[0]) ?? new Set<string>())].filter((key) => brands.every((brand) => keys.get(brand)?.has(key))) : [];
    const totals = brands.map((brand) => ({ brand, mentions: comparable.reduce((sum, key) => sum + (mentions.get(brand)?.get(key) ?? 0), 0), runs: runs.filter((run) => run.brandName === brand) }));
    const total = totals.reduce((sum, item) => sum + item.mentions, 0);
    return { primary, comparable, totals: totals.map((item) => ({ ...item, share: total ? item.mentions / total * 100 : null, average: item.runs.reduce((sum, run) => sum + run.scores.overall, 0) / (item.runs.length || 1) })).sort((a,b) => (b.share ?? -1) - (a.share ?? -1)) };
  }, [runs, primaryBrandName]);

  async function measureCompetitor(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setMeasuring(true); setError(null); setNotice(null);
    try {
      const response = await fetch("/api/visibility/measure", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ brandName: brandName.trim(), prompt: prompt.trim(), surface, trackGeoRanks: true }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Competitor measurement failed.");
      setNotice("Measurement saved. Share of voice updates when the same prompt and provider have been measured for at least two brands.");
      setBrandName(""); await refresh();
    } catch (err) { setError(err instanceof Error ? err.message : "Competitor measurement failed."); }
    finally { setMeasuring(false); }
  }

  return (
    <MissionShell bodyClassName="competitorIntelLayout">
      <section className="mCard">
        <div className="mCardHead"><div><h2>Competitor Intelligence</h2><p>Compare AI visibility using matched prompts, providers, and answer surfaces. No estimated competitor scores.</p></div><button type="button" className="filterSelect" onClick={() => { setLoading(true); void refresh(); }}>Refresh data</button></div>
        <div className="competitorSummary">
          <div><span>Tracked brands</span><strong>{comparison.totals.length}</strong></div>
          <div><span>Comparable prompt/provider pairs</span><strong>{comparison.comparable.length}</strong></div>
          <div><span>Primary brand</span><strong>{comparison.primary ?? "—"}</strong></div>
        </div>
        {error && <p className="promptMessage isError" role="alert">{error}</p>}
        {notice && <p className="promptMessage" role="status">{notice}</p>}
      </section>

      <section className="mCard">
        <div className="mCardHead"><div><h2>Share of Voice</h2><p>Calculated from recorded mention counts on matched prompt/provider/surface combinations.</p></div></div>
        {loading ? <p className="promptHint">Loading tenant measurements…</p> : comparison.totals.length > 1 && comparison.comparable.length > 0 && comparison.totals.some((item) => item.mentions > 0) ? (
          <div className="competitorRows">{comparison.totals.map((item) => <div className="competitorRow" key={item.brand}><div><strong>{item.brand}</strong><small>{item.runs.length} measurements · avg score {item.average.toFixed(1)}</small></div><div className="competitorBar"><i style={{ width: (item.share ?? 0) + "%" }} /></div><b>{item.share === null ? "—" : item.share.toFixed(1) + "%"}</b></div>)}</div>
        ) : <div className="promptEmpty"><strong>Comparable competitor data is not available yet</strong><span>Measure at least two brands with the same prompt, provider, and surface. Share of voice will then be calculated from recorded mentions.</span></div>}
      </section>

      <section className="mCard">
        <div className="mCardHead"><div><h2>Measure a competitor</h2><p>Run the same question for another brand to build a valid comparison.</p></div></div>
        <form className="promptForm" onSubmit={measureCompetitor}>
          <label>Competitor or brand name<input value={brandName} onChange={(event) => setBrandName(event.target.value)} required placeholder="Competitor brand" /></label>
          <label>Prompt to measure<textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} required rows={3} maxLength={2000} placeholder="Use the same prompt measured for your own brand." /></label>
          <label>Answer surface<select value={surface} onChange={(event) => setSurface(event.target.value)}><option value="answer_engines">Answer engines</option><option value="assistants">AI assistants</option><option value="search_overviews">Search overviews</option></select></label>
          <button type="submit" disabled={measuring || !brandName.trim() || !prompt.trim()}>{measuring ? "Measuring…" : "Run competitor measurement"}</button>
        </form>
      </section>
    </MissionShell>
  );
}
