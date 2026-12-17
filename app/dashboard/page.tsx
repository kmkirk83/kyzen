"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useState } from "react";

import {
  buildImprovements,
  buildVisibilitySummary,
  type DataMode,
  type Improvement,
  type SurfaceScore,
} from "@/lib/visibility-summary";
import type { EngineRank } from "@/packages/geo-rank-tracking/types/geo-rank";
import { GeoRankSection } from "@/packages/geo-rank-tracking/components/GeoRankSection";

const CATEGORY_INFO = {
  visibility: {
    title: "Visibility score",
    body: "A single 0–100 headline for how present and well-regarded your brand is across AI answer surfaces. Weighted: coverage 40%, trust 40%, sentiment 20%.",
  },
  coverage: {
    title: "Coverage",
    body: "How often your brand appears in AI-generated answers for relevant queries.",
  },
  trust: {
    title: "Trust",
    body: "How strongly and cleanly you are cited when you appear.",
  },
  sentiment: {
    title: "Sentiment",
    body: "The tone of mentions about your brand in AI answers.",
  },
  answer_engines: {
    title: "Answer engines",
    body: "AI systems that return direct answers (overview-style answer boxes).",
  },
  assistants: {
    title: "Assistants",
    body: "Conversational AI assistants where users ask follow-up questions.",
  },
  search_overviews: {
    title: "Search overviews",
    body: "AI-generated overviews embedded in search results.",
  },
} as const;

type InfoKey = keyof typeof CATEGORY_INFO;
type UiMode = "classic" | "advanced";

const CHECKLIST_KEY = "kyzen-improvement-checklist";
const MODE_KEY = "kyzen-data-mode";
const UI_MODE_KEY = "kyzen-ui-mode";

function scoreTone(n: number) {
  if (n >= 70) return "good";
  if (n >= 45) return "mid";
  return "low";
}

function InfoTip({ infoKey }: { infoKey: InfoKey }) {
  const tip = CATEGORY_INFO[infoKey];
  const panelId = useId();
  const [open, setOpen] = useState(false);
  return (
    <span className={`infoWrap ${open ? "open" : ""}`}>
      <button
        type="button"
        className="infoDot"
        aria-label={`About ${tip.title}`}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        onBlur={() => setOpen(false)}
      >
        i
      </button>
      <span id={panelId} role="tooltip" className="infoPanel">
        <strong>{tip.title}</strong>
        <span>{tip.body}</span>
      </span>
    </span>
  );
}

function LabelWithInfo({
  children,
  infoKey,
}: {
  children: React.ReactNode;
  infoKey: InfoKey;
}) {
  return (
    <span className="labelWithInfo">
      <span>{children}</span>
      <InfoTip infoKey={infoKey} />
    </span>
  );
}

type TenantIntelligence = {
  liveRunCount: number;
  mockRunCount: number;
  comparisonReady: boolean;
  shareOfVoice: Array<{ name: string; kind: "brand" | "competitor"; mentionCount: number; sharePct: number | null }>;
  citationDomains: Array<{ domain: string; citationCount: number; runCount: number }>;
  promptTracking: Array<{ id: string; text: string; surface: string; runCount: number; liveRunCount: number; mockRunCount: number; mentionRate: number | null; averageScore: number | null; lastMeasuredAt: string | null }>;
  trend: Array<{ day: string; overall: number; count: number }>;
  recommendations: Array<{ id: string; priority: "high" | "medium"; title: string; detail: string; href: string; action: string }>;
};

type EvidenceRun = {
  id: string;
  prompt: string;
  brandName: string;
  surface?: "answer_engines" | "assistants" | "search_overviews";
  status?: "succeeded" | "failed";
  scores: { overall: number; coverage?: number; trust?: number; sentiment?: number };
  response: {
    measuredAt: string;
    citations: Array<{ title: string; url?: string }>;
    provider?: string;
    model?: string;
    rawText?: string;
    error?: string;
  };
  evidence?: {
    mentioned: boolean;
    mentionCount: number;
    firstMentionOffset: number | null;
    isLive: boolean;
  };
  engineRanks?: EngineRank[];
};

export default function DashboardPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [mode, setMode] = useState<DataMode>("sample");
  const [uiMode, setUiMode] = useState<UiMode>("advanced");
  const [activeSection, setActiveSection] = useState<
    "overview" | "measurements" | "evidence" | "settings"
  >("overview");
  const [done, setDone] = useState<Record<string, boolean>>({});

  const [evidence, setEvidence] = useState<EvidenceRun[]>([]);
  const [liveAgg, setLiveAgg] = useState<{
    overall: number;
    count: number;
    failedCount?: number;
    coverage?: number;
    trust?: number;
    sentiment?: number;
    liveCount?: number;
    persisted?: boolean;
    providers?: string[];
  } | null>(null);
  const [evidenceLoading, setEvidenceLoading] = useState(true);
  const [intelligence, setIntelligence] = useState<TenantIntelligence | null>(null);
  const [intelligenceLoading, setIntelligenceLoading] = useState(true);

  useEffect(() => {
    try {
      const m = localStorage.getItem(MODE_KEY) as DataMode | null;
      const ui = localStorage.getItem(UI_MODE_KEY) as UiMode | null;
      const raw = localStorage.getItem(CHECKLIST_KEY);
      queueMicrotask(() => {
        if (m === "sample" || m === "seeded") setMode(m);
        if (ui === "classic" || ui === "advanced") setUiMode(ui);
        if (raw) {
          try { setDone(JSON.parse(raw) as Record<string, boolean>); } catch { /* ignore malformed preferences */ }
        }
      });
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    fetch("/api/visibility/measure")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.runs)) setEvidence(data.runs.slice(0, 12));
        if (data.aggregate) setLiveAgg(data.aggregate);
      })
      .catch(() => {})
      .finally(() => setEvidenceLoading(false));
  }, []);

  useEffect(() => {
    fetch("/api/intelligence")
      .then((response) => {
        if (!response.ok) throw new Error("Tenant intelligence request failed");
        return response.json() as Promise<TenantIntelligence>;
      })
      .then(setIntelligence)
      .catch(() => setIntelligence(null))
      .finally(() => setIntelligenceLoading(false));
  }, []);

  const summary = useMemo(
    () => buildVisibilitySummary(new Date().toISOString(), mode),
    [mode],
  );

  function setModePersist(next: DataMode) {
    setMode(next);
    try {
      localStorage.setItem(MODE_KEY, next);
    } catch {
      /* ignore */
    }
  }

  function setUiModePersist(next: UiMode) {
    setUiMode(next);
    try {
      localStorage.setItem(UI_MODE_KEY, next);
    } catch {
      /* ignore */
    }
  }

  function toggleDone(item: Improvement) {
    setDone((prev) => {
      const next = { ...prev, [item.id]: !prev[item.id] };
      try {
        localStorage.setItem(CHECKLIST_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }

  const hasMeasurements = Boolean(liveAgg && liveAgg.count > 0);
  const headlineScore = hasMeasurements ? liveAgg!.overall : summary.overallScore;
  const headlinePillars = hasMeasurements
    ? { coverage: liveAgg!.coverage ?? summary.pillars.coverage, trust: liveAgg!.trust ?? summary.pillars.trust, sentiment: liveAgg!.sentiment ?? summary.pillars.sentiment }
    : summary.pillars;

  const hasLive = Boolean(liveAgg?.liveCount && liveAgg.liveCount > 0);
  const providers = liveAgg?.providers ?? [];
  const providerLabel = hasLive
    ? ` (live: ${providers.filter((p) => p !== "mock").join(", ") || "provider"})`
    : providers.includes("mock")
      ? " (mock provider)"
      : "";

  const engineRanks =
    evidence.find((r) => r.engineRanks && r.engineRanks.length > 0)?.engineRanks ?? [];
  const recentCitationRuns = evidence.filter((run) => (run.response.citations?.length ?? 0) > 0).length;
  const activeEngineCount = liveAgg?.providers?.length ?? 0;
  const labels = { answer_engines: "Answer engines", assistants: "Assistants", search_overviews: "Search overviews" } as const;
  const buckets = new Map<string, { coverage: number; trust: number; sentiment: number; count: number }>();
  for (const run of evidence) {
    if (run.status === "failed" || run.response.error) continue;
    const key = run.surface ?? "answer_engines";
    const b = buckets.get(key) ?? { coverage: 0, trust: 0, sentiment: 0, count: 0 };
    b.coverage += run.scores.coverage ?? 0; b.trust += run.scores.trust ?? 0;
    b.sentiment += run.scores.sentiment ?? 0; b.count += 1; buckets.set(key, b);
  }
  const measuredSurfaces: SurfaceScore[] = [...buckets.entries()].map(([key, b]) => {
    const coverage = Math.round(b.coverage / b.count), trust = Math.round(b.trust / b.count), sentiment = Math.round(b.sentiment / b.count);
    return { key: key as SurfaceScore["key"], label: labels[key as keyof typeof labels] ?? key, coverage, trust, sentiment, score: Math.round(coverage * .4 + trust * .4 + sentiment * .2) };
  });
  const tenantRecommendations = hasMeasurements ? buildImprovements(headlinePillars, measuredSurfaces) : [];
  const completedCount = tenantRecommendations.filter((item) => done[item.id]).length;

  return (
    <div className="dashRoot" data-ui={uiMode}>
      <header className="dashTop">
        <div className="dashBrand">
          <span className="dashLogo">kyzen</span>
          <span className="dashMeta">
            {summary.organization} · {summary.brand}
          </span>
        </div>
        <div className="dashTopActions">
          <div className="modeToggle" role="group" aria-label="Interface density">
            <button
              type="button"
              className={uiMode === "classic" ? "active" : ""}
              onClick={() => setUiModePersist("classic")}
              title="Spacious buyer-facing layout"
            >
              Classic
            </button>
            <button
              type="button"
              className={uiMode === "advanced" ? "active" : ""}
              onClick={() => setUiModePersist("advanced")}
              title="Dense power-user layout"
            >
              Advanced
            </button>
          </div>
          <div className="modeToggle" role="group" aria-label="Data mode">
            <button
              type="button"
              className={mode === "sample" ? "active" : ""}
              onClick={() => setModePersist("sample")}
            >
              Sample
            </button>
            <button
              type="button"
              className={mode === "seeded" ? "active" : ""}
              onClick={() => setModePersist("seeded")}
            >
              Seeded
            </button>
          </div>
          <button
            type="button"
            className="hamburger"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </header>

      <div
        className={`menuOverlay ${menuOpen ? "open" : ""}`}
        onClick={() => setMenuOpen(false)}
        aria-hidden={!menuOpen}
      />
      <aside className={`sideMenu ${menuOpen ? "open" : ""}`} aria-hidden={!menuOpen}>
        <div className="sideMenuHead">
          <strong>Menu</strong>
          <button type="button" className="sideClose" aria-label="Close" onClick={() => setMenuOpen(false)}>
            ×
          </button>
        </div>
        <nav className="sideNav">
          <Link href="/" onClick={() => setMenuOpen(false)}>
            Home
          </Link>
          <Link href="/start" onClick={() => setMenuOpen(false)}>
            Product tour
          </Link>
          <Link href="/dashboard" onClick={() => setMenuOpen(false)}>
            Dashboard
          </Link>
          <Link href="/onboarding" onClick={() => setMenuOpen(false)}>
            Onboarding
          </Link>
        </nav>
        <p className="sideNote">
          Interface: <strong>{uiMode}</strong> · Data: {mode}
        </p>
      </aside>

      <div className={uiMode === "advanced" ? "dashShell" : undefined}>
        {uiMode === "advanced" && (
          <aside className="advSidebar" aria-label="Advanced navigation">
            <div className="advSidebarBrand">
              <div className="advSidebarLogo">K</div>
              <div>
                <div className="advSidebarTitle">KYZEN</div>
                <div className="advSidebarSub">AI visibility</div>
              </div>
            </div>
            <nav className="advNav">
              <button
                type="button"
                className={activeSection === "overview" ? "active" : ""}
                onClick={() => {
                  setActiveSection("overview");
                  document
                    .getElementById("adv-overview")
                    ?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
              >
                <span className="advNavIcon" aria-hidden="true">
                  ⌂
                </span>
                Overview
              </button>
              <button
                type="button"
                className={activeSection === "measurements" ? "active" : ""}
                onClick={() => {
                  setActiveSection("measurements");
                  document
                    .getElementById("adv-measurements")
                    ?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
              >
                <span className="advNavIcon" aria-hidden="true">
                  ◎
                </span>
                Measurements
              </button>
              <button
                type="button"
                className={activeSection === "evidence" ? "active" : ""}
                onClick={() => {
                  setActiveSection("evidence");
                  document
                    .getElementById("evidence-heading")
                    ?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
              >
                <span className="advNavIcon" aria-hidden="true">
                  ▤
                </span>
                Evidence
              </button>
              <button
                type="button"
                className={activeSection === "settings" ? "active" : ""}
                onClick={() => {
                  setActiveSection("settings");
                  setMenuOpen(true);
                }}
              >
                <span className="advNavIcon" aria-hidden="true">
                  ⚙
                </span>
                Settings
              </button>
            </nav>
            <div className="advDemoBadge">
              <span className="advDemoDot" />
              {hasLive ? "LIVE MEASUREMENTS" : hasMeasurements ? "MEASURED DATA · MOCK" : "SAMPLE DATA · NOT LIVE"}
            </div>
            <div className="advUser">
              <div className="advAvatar">K</div>
              <div className="advUserMeta">
                <span className="advUserName">{summary.organization}</span>
                <span className="advUserRole">Workspace</span>
              </div>
            </div>
          </aside>
        )}
        <div className={uiMode === "advanced" ? "dashContent" : undefined}>
          <main className="dashMain">
            <div
              className={`modeBanner ${
                liveAgg && liveAgg.count > 0 ? "modeBanner-live" : "modeBanner-sample"
              }`}
            >
              {liveAgg && liveAgg.count > 0 ? (
                <>
                  <strong>
                    {hasLive ? "Live measurements" : "Measurements"}
                    {providerLabel}
                  </strong>
                  <span>
                    Evidence and aggregates from {liveAgg.count} run(s)
                    {typeof liveAgg.liveCount === "number"
                      ? ` (${liveAgg.liveCount} live)`
                      : ""}
                    {liveAgg.persisted ? " stored for this workspace" : " in session memory"}. Score
                    cards above can still use Sample or Seeded catalogs for comparison.
                  </span>
                </>
              ) : (
                <>
                  <strong>Catalog scores</strong>
                  <span>
                    Score cards use the Sample or Seeded catalog. Run{" "}
                    <a href="/onboarding">onboarding</a> or a measure API call to populate live
                    Evidence.
                  </span>
                </>
              )}
            </div>

            <section id="adv-overview" className="plane plane-raised scoreHero">
              <div className="scoreHeroLeft">
                <p className="chip">
                  <LabelWithInfo infoKey="visibility">Visibility score</LabelWithInfo>
                </p>
                <h1 className={`bigScore tone-${scoreTone(headlineScore)}`}>
                  {headlineScore}
                </h1>
                <p className="scoreSub">
                  Weighted from coverage, trust, and sentiment. Mode:{" "}
                  <strong>{hasMeasurements ? (hasLive ? "live" : "measured mock") : summary.source}</strong>. Trend: <strong>{hasMeasurements ? "awaiting history" : summary.trend}</strong>
                </p>
              </div>
              <div className="pillarRow">
                {(
                  [
                    ["Coverage", headlinePillars.coverage, "coverage"] as const,
                    ["Trust", headlinePillars.trust, "trust"] as const,
                    ["Sentiment", headlinePillars.sentiment, "sentiment"] as const,
                  ] as const
                ).map(([label, value, key]) => (
                  <div key={key} className="pillarCard">
                    <span className="pillarLabel">
                      <LabelWithInfo infoKey={key}>{label}</LabelWithInfo>
                    </span>
                    <span className={`pillarValue tone-${scoreTone(value)}`}>{value}</span>
                    <div className="barTrack">
                      <div
                        className={`barFill tone-${scoreTone(value)}`}
                        style={{ width: `${value}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="signalGrid" aria-label="Measurement signals">
              <article className="signalCard"><span>Successful responses</span><strong>{hasMeasurements ? liveAgg!.count : "—"}</strong><small>{hasMeasurements ? "Tenant-scoped measurement runs" : "Run a measurement to populate"}</small></article>
              <article className="signalCard"><span>Active engines</span><strong>{hasMeasurements ? activeEngineCount : "—"}</strong><small>{hasMeasurements ? (providers.join(" · ") || "Configured providers") : "No engine data yet"}</small></article>
              <article className="signalCard"><span>Recent runs with citations</span><strong>{hasMeasurements ? recentCitationRuns : "—"}</strong><small>{hasMeasurements ? "Among the latest evidence records loaded" : "Citation evidence appears here"}</small></article>
              <article className="signalCard"><span>Failed engine runs</span><strong>{hasMeasurements ? (liveAgg!.failedCount ?? 0) : "—"}</strong><small>{hasMeasurements ? "Excluded from successful visibility score" : "Failure tracking is enabled"}</small></article>
            </section>

            <section className="signalGrid intelligenceGrid" aria-label="Tenant intelligence">
              <article className="signalCard">
                <span>Competitor share of voice</span>
                {intelligenceLoading ? <small>Loading live comparison evidence…</small> : intelligence?.comparisonReady && intelligence.shareOfVoice.length > 0 ? (
                  <ol className="intelligenceList">{intelligence.shareOfVoice.slice(0, 5).map((item) => <li key={item.name}><strong>{item.name}</strong><span>{item.sharePct === null ? "—" : item.sharePct + "%"}</span></li>)}</ol>
                ) : <small>No live competitor comparison yet. Configure competitors and run a live provider measurement.</small>}
              </article>
              <article className="signalCard" id="citation-intelligence">
                <span>Citation domains</span>
                {intelligenceLoading ? <small>Loading citation evidence…</small> : intelligence?.citationDomains.length ? (
                  <ol className="intelligenceList">{intelligence.citationDomains.slice(0, 5).map((item) => <li key={item.domain}><strong>{item.domain}</strong><span>{item.citationCount} · {item.runCount} runs</span></li>)}</ol>
                ) : <small>No live citation URLs recorded yet. Mock citations are excluded.</small>}
              </article>
              <article className="signalCard" id="prompt-tracking">
                <span>Prompt-level tracking</span>
                {intelligenceLoading ? <small>Loading tracked prompts…</small> : intelligence?.promptTracking.length ? (
                  <ol className="intelligenceList">{intelligence.promptTracking.slice(0, 5).map((item) => <li key={item.id}><strong>{item.text}</strong><span>{item.mentionRate === null ? "No live run" : item.mentionRate + "% mention rate"} · {item.liveRunCount} live</span></li>)}</ol>
                ) : <small>No active tracked prompts are configured for this tenant.</small>}
              </article>
              <article className="signalCard" id="trend-history">
                <span>30-day trend history</span>
                {intelligenceLoading ? <small>Loading trend history…</small> : intelligence?.trend.length ? (
                  <ol className="intelligenceList">{intelligence.trend.slice(-5).map((item) => <li key={item.day}><strong>{item.day}</strong><span>{item.overall} · {item.count} runs</span></li>)}</ol>
                ) : <small>No live history yet. Measurements on multiple days create trend points.</small>}
              </article>
            </section>

            <section className="improveSection plane" id="optimization-workflows">
              <div className="improveHead">
                <h2>Evidence-backed optimization workflow</h2>
                <p className="improveLede">Actions are generated from live provider evidence. Mock measurements never create competitor or citation claims.</p>
              </div>
              {intelligenceLoading ? <p className="emptyEvidence">Loading optimization actions…</p> : intelligence?.recommendations.length ? (
                <ul className="improveList">{intelligence.recommendations.map((item) => (
                  <li key={item.id} className={"improveCard priority-" + item.priority}>
                    <div className="improveTop"><span className={"priorityPill priority-" + item.priority}>{item.priority}</span></div>
                    <h3>{item.title}</h3><p className="improveWhy">{item.detail}</p>
                    <div className="improveActions"><a className="improveCta" href={item.href}>{item.action}<span aria-hidden="true">→</span></a></div>
                  </li>
                ))}</ul>
              ) : <p className="emptyEvidence">No optimization actions are available yet.</p>}
            </section>

            <section id="adv-measurements" className="surfaceSection">
              <h2>Measured visibility by surface</h2>
              <p className="sectionNote">Scores use successful, tenant-scoped measurement runs only. Sample surface scores are not displayed.</p>
              {measuredSurfaces.length === 0 ? <p className="emptyEvidence">No successful tenant measurements are available by surface yet.</p> : (
              <div className="surfaceGrid">
                {measuredSurfaces.map((s) => {
                  const weakest = Math.min(...measuredSurfaces.map((x) => x.score));
                  const strongest = Math.max(...measuredSurfaces.map((x) => x.score));
                  const priorityClass =
                    s.score === weakest && weakest < strongest
                      ? "priority-weak"
                      : s.score === strongest
                        ? "priority-strong"
                        : "";
                  return (
                    <article
                      key={s.key}
                      id={`surface-${s.key}`}
                      className={`surfaceCard ${priorityClass}`.trim()}
                    >
                      <header>
                        <h3>
                          <LabelWithInfo infoKey={s.key}>{s.label}</LabelWithInfo>
                        </h3>
                        <span className={`surfaceScore tone-${scoreTone(s.score)}`}>{s.score}</span>
                      </header>
                      <ul className="metricList">
                        <li>
                          <span>
                            <LabelWithInfo infoKey="coverage">Coverage</LabelWithInfo>
                          </span>
                          <strong>{s.coverage}</strong>
                        </li>
                        <li>
                          <span>
                            <LabelWithInfo infoKey="trust">Trust</LabelWithInfo>
                          </span>
                          <strong>{s.trust}</strong>
                        </li>
                        <li>
                          <span>
                            <LabelWithInfo infoKey="sentiment">Sentiment</LabelWithInfo>
                          </span>
                          <strong>{s.sentiment}</strong>
                        </li>
                      </ul>
                    </article>
                  );
                })}
              </div>
              )}
            </section>

            <section className="improveSection plane" aria-labelledby="improve-heading">
              <div className="improveHead">
                <h2 id="improve-heading">{hasMeasurements ? "Suggested optimization actions" : "Recommended improvements"}</h2>
                <p className="improveLede">
                  {hasMeasurements ? "Prioritized from measured tenant visibility gaps." : "Recommendations appear after the first successful tenant measurement."}
                  {tenantRecommendations.length > 0 ? ` (${completedCount} / ${tenantRecommendations.length} complete).` : ""}
                </p>
              </div>
              {tenantRecommendations.length === 0 ? <p className="emptyEvidence">No tenant-backed recommendations yet. Run a successful measurement to generate evidence-based actions.</p> : (
              <ul className="improveList">
                {tenantRecommendations.map((item) => {
                  const isDone = Boolean(done[item.id]);
                  return (
                    <li
                      key={item.id}
                      className={`improveCard priority-${item.priority} ${isDone ? "isDone" : ""}`}
                    >
                      <div className="improveTop">
                        <span className={`priorityPill priority-${item.priority}`}>{item.priority}</span>
                        <span className="impactTag">{item.impact}</span>
                      </div>
                      <h3>{item.title}</h3>
                      <p className="improveWhy">{item.why}</p>
                      <div className="improveActions">
                        <button
                          type="button"
                          className={`checkBtn ${isDone ? "checked" : ""}`}
                          aria-pressed={isDone}
                          onClick={() => toggleDone(item)}
                        >
                          {isDone ? "Done" : "Mark done"}
                        </button>
                        <a
                          className="improveCta"
                          href={item.href}
                          {...(item.href.startsWith("http")
                            ? { target: "_blank", rel: "noopener noreferrer" }
                            : {})}
                        >
                          {item.cta}
                          <span aria-hidden="true">→</span>
                        </a>
                      </div>
                    </li>
                  );
                })}
              </ul>
              )}
            </section>

            <section className="improveSection plane" aria-labelledby="evidence-heading">
              <div className="improveHead">
                <h2 id="evidence-heading">Evidence{providerLabel}</h2>
                <p className="improveLede">
                  {liveAgg
                    ? `Aggregate ${liveAgg.overall} from ${liveAgg.count} run(s)${
                        typeof liveAgg.liveCount === "number" ? ` · ${liveAgg.liveCount} live` : ""
                      }${liveAgg.persisted ? " (persisted)" : " (session)"}${providerLabel}.`
                    : "No measurements yet. Complete onboarding or POST /api/visibility/measure."}
                </p>
              </div>
              {evidenceLoading ? (
                <div className="evidenceSkeleton" aria-busy="true" aria-label="Loading evidence">
                  <div className="skeletonCard" />
                  <div className="skeletonCard" />
                  <div className="skeletonCard" />
                </div>
              ) : evidence.length > 0 ? (
                <ul className="evidenceList">
                  {evidence.map((run) => {
                    const isLive = run.evidence?.isLive ?? run.response.provider !== "mock";
                    const mentioned = run.evidence?.mentioned;
                    const mentionCount = run.evidence?.mentionCount;
                    const overall = run.scores.overall;
                    const scoreClass =
                      overall >= 70 ? "score-high" : overall >= 50 ? "score-mid" : "score-low";
                    return (
                      <li key={run.id} className={`evidenceCard ${scoreClass}`}>
                        <div className="evidenceCardHead">
                          <div>
                            <div className="evidenceBrand">{run.brandName}</div>
                            <div className="evidenceMeta" style={{ marginTop: "0.35rem" }}>
                              <span
                                className={`evidenceChip ${isLive ? "" : "mock"}`}
                                title={isLive ? "Live provider response" : "Mock / demo response"}
                              >
                                {isLive ? "live" : "mock"}
                              </span>
                            </div>
                          </div>
                          <span className={`evidenceScore tone-${scoreTone(overall)}`}>{overall}</span>
                        </div>
                        <p className="evidencePrompt">{run.prompt}</p>
                        {run.response.rawText && (
                          <p className="evidenceExcerpt">
                            {run.response.rawText.slice(0, uiMode === "advanced" ? 220 : 160)}
                            {run.response.rawText.length > (uiMode === "advanced" ? 220 : 160)
                              ? "…"
                              : ""}
                          </p>
                        )}
                        <div className="evidenceFoot">
                          <span>{run.response.measuredAt?.slice(0, 19).replace("T", " ")}</span>
                          {run.response.provider && (
                            <span>
                              {run.response.provider}
                              {run.response.model ? ` / ${run.response.model}` : ""}
                            </span>
                          )}
                          {run.response.citations?.length ? (
                            <span>{run.response.citations.length} citation(s)</span>
                          ) : null}
                          {typeof mentioned === "boolean" && (
                            <span>
                              {mentioned
                                ? `mentioned${typeof mentionCount === "number" ? ` ×${mentionCount}` : ""}`
                                : "not mentioned"}
                            </span>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="emptyEvidence">
                  <p className="improveWhy">
                    No live measurement runs yet. Catalog scores above are for evaluation only.
                  </p>
                  <div className="heroActions">
                    <a className="btnPrimary" href="/onboarding">
                      Start setup wizard
                    </a>
                    <a className="btnGhost" href="/start">
                      Product tour
                    </a>
                  </div>
                </div>
              )}

              <div className="mt-6">
                {engineRanks.length > 0 ? <GeoRankSection ranks={engineRanks} isLoading={evidenceLoading} trackGeoRanksEnabled={true} /> : <p className="emptyEvidence">Engine rankings appear when measured rank evidence is available. No sample rankings are displayed.</p>}
              </div>
            </section>

            <section className="howSection">
              <h2>How scoring works</h2>
              <p>
                Each surface scores <code>coverage × 40% + trust × 40% + sentiment × 20%</code>. Sample
                and Seeded modes provide comparable catalogs; live Evidence comes from the measure API.
                Engine Rankings show mention and citation position across major AI models when GEO
                tracking is enabled. Structured evidence (mentioned, mentionCount, isLive) is attached
                to every measurement run.
              </p>
              <ul>
                {summary.notes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </section>
          </main>
        </div>
      </div>
    </div>
  );
}
