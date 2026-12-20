"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { MissionShell } from "./components/MissionShell";

type Run = {
  id: string;
  brandName: string;
  prompt: string;
  scores: { overall: number };
  response: { provider?: string; measuredAt: string; citations?: Array<{ url?: string }> };
  evidence?: { isLive?: boolean };
};

type Prompt = { id: string; text: string; surface: string; createdAt: string };

export default function MissionOverviewPage() {
  const [runs, setRuns] = useState<Run[]>([]);
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [primaryBrand, setPrimaryBrand] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/visibility/measure").then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? "Unable to load workspace measurements.");
        return data;
      }),
      fetch("/api/visibility/prompts").then(async (response) => {
        if (response.status === 401) return { prompts: [] };
        const data = await response.json();
        if (!response.ok && response.status !== 503) throw new Error(data.error ?? "Unable to load tracked prompts.");
        return data;
      }),
      fetch("/api/dashboard/search-index").then((response) => response.ok ? response.json() : null),
    ]).then(([measurementData, promptData, searchData]) => {
      if (!active) return;
      setRuns(Array.isArray(measurementData.runs) ? measurementData.runs : []);
      setPrompts(Array.isArray(promptData.prompts) ? promptData.prompts : []);
      setPrimaryBrand(typeof searchData?.primaryBrandName === "string" ? searchData.primaryBrandName : null);
    }).catch((err) => {
      if (active) setError(err instanceof Error ? err.message : "Unable to load Mission Control.");
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  const metrics = useMemo(() => {
    const ownRuns = primaryBrand ? runs.filter((run) => run.brandName === primaryBrand) : [];
    const scores = ownRuns.map((run) => run.scores.overall).filter((score) => Number.isFinite(score));
    const citations = new Set(ownRuns.flatMap((run) => (run.response.citations ?? []).map((citation) => citation.url).filter((url): url is string => Boolean(url))));
    const providers = new Set(ownRuns.map((run) => run.response.provider).filter((provider): provider is string => Boolean(provider)));
    return {
      runs: ownRuns.length,
      average: scores.length ? scores.reduce((sum, score) => sum + score, 0) / scores.length : null,
      citations: citations.size,
      providers: providers.size,
      liveRuns: ownRuns.filter((run) => run.evidence?.isLive).length,
      latest: [...ownRuns].sort((a, b) => Date.parse(b.response.measuredAt) - Date.parse(a.response.measuredAt)).slice(0, 5),
    };
  }, [runs, primaryBrand]);

  return (
    <MissionShell bodyClassName="missionControlLayout">
      <section className="mCard">
        <div className="mCardHead">
          <div><h2>Mission Control</h2><p>Operate Kyzen's AI visibility intelligence from one workspace. Every metric below comes from this tenant's saved measurements.</p></div>
          <Link href="/dashboard" className="filterSelect" style={{ textDecoration: "none" }}>Open dashboard →</Link>
        </div>
        <div className="competitorSummary">
          <div><span>Workspace brand</span><strong>{primaryBrand ?? "Not configured"}</strong></div>
          <div><span>Tracked prompts</span><strong>{prompts.length}</strong></div>
          <div><span>Live measurements</span><strong>{metrics.liveRuns}</strong></div>
        </div>
        {error && <p className="promptMessage isError" role="alert">{error}</p>}
      </section>

      <section className="mCard">
        <div className="mCardHead"><div><h2>Visibility operations</h2><p>Current measurement coverage for the workspace's primary brand.</p></div></div>
        {loading ? <p className="promptHint">Loading workspace intelligence…</p> : (
          <div className="competitorSummary">
            <div><span>Visibility score</span><strong>{metrics.average === null ? "—" : metrics.average.toFixed(1) + " / 100"}</strong></div>
            <div><span>Measurements</span><strong>{metrics.runs}</strong></div>
            <div><span>Cited source URLs</span><strong>{metrics.citations}</strong></div>
            <div><span>Providers observed</span><strong>{metrics.providers}</strong></div>
          </div>
        )}
        {!loading && !primaryBrand && <p className="promptHint">Create or select a workspace brand during onboarding before Mission Control can isolate primary-brand performance.</p>}
      </section>

      <section className="mCard">
        <div className="mCardHead"><div><h2>Execution shortcuts</h2><p>Open the working tools for the next visibility operation.</p></div></div>
        <div className="missionActionGrid">
          <Link href="/mission/prompts"><strong>Prompt Tracking</strong><span>Save, organize, and run recurring visibility prompts.</span><b>Open prompts →</b></Link>
          <Link href="/mission/insights"><strong>Competitor Intelligence</strong><span>Measure competitors and compare matched share of voice.</span><b>Compare brands →</b></Link>
          <Link href="/mission/evidence"><strong>Citations &amp; Sources</strong><span>Inspect source URLs and citation-domain intelligence.</span><b>Review evidence →</b></Link>
          <Link href="/mission/settings"><strong>Settings &amp; Providers</strong><span>Manage workspace configuration and measurement connections.</span><b>Manage settings →</b></Link>
        </div>
      </section>

      <section className="mCard">
        <div className="mCardHead"><div><h2>Recent measurements</h2><p>Latest recorded runs for the primary workspace brand.</p></div><Link href="/mission/measurements" className="filterSelect" style={{ textDecoration: "none" }}>All measurements →</Link></div>
        {loading ? <p className="promptHint">Loading recent measurements…</p> : metrics.latest.length ? (
          <div className="citationEvidenceList">{metrics.latest.map((run) => <article className="citationEvidenceItem" key={run.id}><div><strong>{run.prompt}</strong><p>{run.brandName} · {run.response.provider ?? "Provider unavailable"}</p><small>{new Date(run.response.measuredAt).toLocaleString()} · {run.scores.overall.toFixed(1)} / 100</small></div><span className="promptSurface">{run.evidence?.isLive ? "LIVE" : "RECORDED"}</span></article>)}</div>
        ) : <div className="promptEmpty"><strong>No primary-brand measurements yet</strong><span>Start with Prompt Tracking or run a measurement from onboarding to populate this workspace.</span><Link href="/mission/prompts">Start prompt tracking →</Link></div>}
      </section>
    </MissionShell>
  );
}
