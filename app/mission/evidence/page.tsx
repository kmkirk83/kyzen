"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { MissionShell } from "../components/MissionShell";

type Run = { id: string; brandName: string; prompt: string; response: { provider?: string; measuredAt: string; citations?: Array<{ title?: string; url?: string }> } };

export default function EvidencePage() {
  const [runs, setRuns] = useState<Run[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/visibility/measure").then(async (response) => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Unable to load citation evidence.");
      setRuns(Array.isArray(data.runs) ? data.runs : []);
    }).catch((err) => setError(err instanceof Error ? err.message : "Unable to load citation evidence.")).finally(() => setLoading(false));
  }, []);

  const citations = useMemo(() => runs.flatMap((run) => (run.response.citations ?? []).map((citation, index) => {
    let domain = "Unknown source";
    try { if (citation.url) domain = new URL(citation.url).hostname.replace(/^www\./, ""); } catch { /* retain unknown source label */ }
    return { id: run.id + "-" + index, brand: run.brandName, prompt: run.prompt, provider: run.response.provider ?? "Unknown provider", measuredAt: run.response.measuredAt, title: citation.title || domain, url: citation.url, domain };
  })).filter((citation) => {
    const term = query.trim().toLowerCase();
    return !term || [citation.brand, citation.prompt, citation.provider, citation.title, citation.domain, citation.url].join(" ").toLowerCase().includes(term);
  }), [runs, query]);

  const domains = new Set(citations.map((citation) => citation.domain));

  return (
    <MissionShell bodyClassName="citationEvidenceLayout">
      <section className="mCard">
        <div className="mCardHead"><div><h2>Citations &amp; Sources</h2><p>Every source below is taken from a recorded workspace measurement.</p></div><Link href="/mission/prompts" className="filterSelect" style={{ textDecoration: "none" }}>Track prompts →</Link></div>
        <div className="competitorSummary"><div><span>Cited sources</span><strong>{new Set(citations.map((citation) => citation.url).filter(Boolean)).size}</strong></div><div><span>Source domains</span><strong>{domains.size}</strong></div><div><span>Citation records</span><strong>{runs.reduce((sum, run) => sum + (run.response.citations?.length ?? 0), 0)}</strong></div></div>
        <label className="citationSearch">Search citations, domains, prompts, or brands<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search evidence…" /></label>
        {error && <p className="promptMessage isError" role="alert">{error}</p>}
      </section>
      <section className="mCard">
        <div className="mCardHead"><div><h2>Source evidence</h2><p>Filter and inspect citation URLs from measurement responses.</p></div></div>
        {loading ? <p className="promptHint">Loading citation evidence…</p> : citations.length ? (
          <div className="citationEvidenceList">{citations.map((citation) => <article key={citation.id} className="citationEvidenceItem"><div><span className="promptSurface">{citation.domain}</span><strong>{citation.title}</strong><p>{citation.prompt}</p><small>{citation.brand} · {citation.provider} · {new Date(citation.measuredAt).toLocaleString()}</small></div>{citation.url ? <a href={citation.url} target="_blank" rel="noopener noreferrer">Open source ↗</a> : <span className="promptHint">URL unavailable</span>}</article>)}</div>
        ) : <div className="promptEmpty"><strong>{query ? "No matching citations" : "No citation evidence yet"}</strong><span>Run a prompt measurement that returns source URLs. Kyzen will list only citations that were actually recorded.</span><Link href="/mission/prompts">Open Prompt Tracking →</Link></div>}
      </section>
    </MissionShell>
  );
}
