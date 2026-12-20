"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useState } from "react";

import { compositeScore } from "@/lib/visibility-summary";
import type { EngineRank } from "@/lib/geo-rank";
import { GeoRankSection } from "@/packages/geo-rank-tracking/components/GeoRankSection";
import { ReferenceOverview } from "@/components/dashboard/ReferenceOverview";
import type { ChartRange } from "@/components/dashboard/AnalyticsChart";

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

type EvidenceRun = {
  id: string;
  prompt: string;
  brandName: string;
  surface: "answer_engines" | "assistants" | "search_overviews";
  scores: { overall: number; coverage: number; trust: number; sentiment: number };
  response: {
    measuredAt: string;
    citations: Array<{ title: string; url?: string }>;
    provider?: string;
    model?: string;
    rawText?: string;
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
  const [uiMode] = useState<UiMode>("advanced");
  const [activeSection, setActiveSection] = useState<
    "overview" | "measurements" | "evidence" | "settings"
  >("overview");

  const [evidence, setEvidence] = useState<EvidenceRun[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchIndex, setSearchIndex] = useState<Array<{ id: string; label: string; type: string; href: string }>>([]);
  const [primaryBrandName, setPrimaryBrandName] = useState<string | null>(null);
  const [sessionUser, setSessionUser] = useState<{ name?: string; email: string; role: string } | null>(null);
  const [liveAgg, setLiveAgg] = useState<{
    overall: number;
    count: number;
    liveCount?: number;
    persisted?: boolean;
    providers?: string[];
  } | null>(null);
  const [evidenceLoading, setEvidenceLoading] = useState(true);
  const [dateRange, setDateRange] = useState<ChartRange>("30d");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [appHealth, setAppHealth] = useState<"checking" | "healthy" | "unavailable">("checking");
  const [subscription, setSubscription] = useState<{ plan: string; status: string; currentPeriodEnd: string | null } | null>(null);
  const [billingAvailable, setBillingAvailable] = useState(false);

;

  useEffect(() => { fetch("/api/dashboard/search-index").then((response) => response.ok ? response.json() : null).then((data) => { if (Array.isArray(data?.items)) setSearchIndex(data.items); if (typeof data?.primaryBrandName === "string") setPrimaryBrandName(data.primaryBrandName); }).catch(() => {}); }, []);

  useEffect(() => {
    fetch("/api/visibility/measure")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.runs)) setEvidence(data.runs);
        if (data.aggregate) setLiveAgg(data.aggregate);
      })
      .catch(() => {})
      .finally(() => setEvidenceLoading(false));
  }, []);



  const hasLive = Boolean(liveAgg?.liveCount && liveAgg.liveCount > 0);
  const recentActivity = evidence.length;
  useEffect(() => { fetch("/api/billing/status").then((response) => response.ok ? response.json() : null).then((data) => { setBillingAvailable(Boolean(data?.available)); setSubscription(data?.subscription ?? null); }).catch(() => setBillingAvailable(false)); }, []);
  useEffect(() => { fetch("/api/health").then((response) => response.ok ? response.json() : null).then((data) => setAppHealth(data?.status === "ok" ? "healthy" : "unavailable")).catch(() => setAppHealth("unavailable")); }, []);
  useEffect(() => {
    fetch("/api/auth/me")
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        if (data?.authenticated && data.session) {
          setSessionUser({
            name: data.session.name,
            email: data.session.email,
            role: data.session.role,
          });
        }
      })
      .catch(() => {});
  }, []);

  const visibleEvidence = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return evidence;
    return evidence.filter((run) => {
      const searchable = [
        run.brandName,
        run.prompt,
        run.response.provider,
        run.response.model,
        run.response.rawText,
        ...(run.response.citations ?? []).flatMap((citation) => [citation.title, citation.url]),
      ].filter(Boolean).join(" ").toLowerCase();
      return searchable.includes(query);
    });
  }, [evidence, searchQuery]);

  const searchMatches = useMemo(() => { const query = searchQuery.trim().toLowerCase(); return query ? searchIndex.filter((item) => item.label.toLowerCase().includes(query) || item.type.toLowerCase().includes(query)).slice(0, 6) : []; }, [searchIndex, searchQuery]);

  const dashboardEvidence = useMemo(() => {
    if (dateRange === "all" || visibleEvidence.length === 0) return visibleEvidence;
    const days = Number.parseInt(dateRange, 10);
    const latest = visibleEvidence.map((run) => Date.parse(run.response.measuredAt)).filter(Number.isFinite).sort((a, b) => b - a)[0];
    if (!latest) return visibleEvidence;
    const cutoff = latest - days * 24 * 60 * 60 * 1000;
    return visibleEvidence.filter((run) => Date.parse(run.response.measuredAt) >= cutoff);
  }, [visibleEvidence, dateRange]);

  const surfaceSummaries = useMemo(() => {
    const definitions = [
      ["answer_engines", "Answer engines"],
      ["assistants", "Assistants"],
      ["search_overviews", "Search overviews"],
    ] as const;
    return definitions.flatMap(([key, label]) => {
      const runs = dashboardEvidence.filter((run) => run.surface === key);
      if (!runs.length) return [];
      const average = (field: "coverage" | "trust" | "sentiment") =>
        Math.round(runs.reduce((total, run) => total + run.scores[field], 0) / runs.length);
      const coverage = average("coverage");
      const trust = average("trust");
      const sentiment = average("sentiment");
      return [{ key, label, coverage, trust, sentiment, score: compositeScore(coverage, trust, sentiment), count: runs.length }];
    });
  }, [dashboardEvidence]);

  const providers = liveAgg?.providers ?? [];
  const providerLabel = hasLive
    ? ` (live: ${providers.filter((p) => p !== "mock").join(", ") || "provider"})`
    : providers.includes("mock")
      ? " (mock provider)"
      : "";

  const engineRanks = dashboardEvidence.find((r) => r.engineRanks && r.engineRanks.length > 0)?.engineRanks ?? [];

  return (
    <div className="dashRoot" data-ui={uiMode}>
      <header className="dashTop">
        <div className="dashTopSpacer" />
        <div className="dashSearchContainer">
          <label className="dashSearch">
            <span aria-hidden="true">⌕</span>
            <input type="search" aria-label="Search prompts, topics, or competitors" placeholder="Search prompts, topics, or competitors..." value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} />
            {searchQuery && <button type="button" onClick={() => setSearchQuery("")} aria-label="Clear search">×</button>}
          </label>
          {searchQuery.trim() && <div className="searchResults" role="listbox" aria-label="Search results">
            {searchMatches.length ? searchMatches.map((item) => <Link key={item.id} href={item.href} onClick={() => setSearchQuery("")}><span>{item.type}</span><strong>{item.label}</strong></Link>) : <p>No matching saved prompts, brands, or competitors.</p>}
          </div>}
        </div>
        <div className="dashTopActions">
          <div className="notificationWrap">
            <button type="button" className="notificationButton" aria-label="Open activity notifications" aria-expanded={notificationsOpen} onClick={() => setNotificationsOpen((value) => !value)}>♧{recentActivity > 0 && <span className="notificationCount">{recentActivity > 9 ? "9+" : recentActivity}</span>}</button>
            {notificationsOpen && <div className="notificationPopover">
              <div className="notificationPopoverHead"><strong>Recent activity</strong><button type="button" onClick={() => setNotificationsOpen(false)} aria-label="Close notifications">×</button></div>
              {evidence.slice(0, 4).length ? evidence.slice(0, 4).map((run) => <div className="notificationItem" key={run.id}><span className="notificationDot" /><div><strong>{run.brandName} measured</strong><small>{run.prompt}</small><time>{new Date(run.response.measuredAt).toLocaleString()}</time></div></div>) : <p className="notificationEmpty">No measurement activity yet. Run a measurement to populate this feed.</p>}
            </div>}
          </div>
          <div className="topProfile"><span className="topAvatar">{(sessionUser?.name ?? sessionUser?.email ?? "WK").slice(0,2).toUpperCase()}</span><span><strong>{sessionUser?.name ?? sessionUser?.email ?? "Workspace"}</strong><small>{subscription?.plan ?? sessionUser?.role ?? "Workspace account"}</small></span></div>
          <button type="button" className="hamburger" aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} onClick={() => setMenuOpen((value) => !value)}><span /><span /><span /></button>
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
          <Link href="/dashboard" onClick={() => setMenuOpen(false)}>Dashboard</Link>
          <Link href="/mission/insights" onClick={() => setMenuOpen(false)}>Competitor Intel</Link>
          <Link href="/mission/prompts" onClick={() => setMenuOpen(false)}>Prompt Tracking</Link>
          <Link href="/mission/evidence" onClick={() => setMenuOpen(false)}>Citations &amp; Sources</Link>
          <a href="#analytics-heading" onClick={() => setMenuOpen(false)}>Trend Analytics</a>
          <a href="#reference-recommendations" onClick={() => setMenuOpen(false)}>Recommendations</a>
          <Link href="/mission" onClick={() => setMenuOpen(false)}>Mission Control</Link>
          <Link href="/mission/settings" onClick={() => setMenuOpen(false)}>Settings</Link>
        </nav>
        <p className="sideNote">
          Interface: <strong>{uiMode}</strong>
        </p>
      </aside>

      <div className={uiMode === "advanced" ? "dashShell" : undefined}>
        {uiMode === "advanced" && (
          <aside className="advSidebar" aria-label="Primary navigation">
            <div className="advSidebarBrand">
              <div className="advBrandMark" aria-hidden="true"><span /><span /><span /></div>
              <div><div className="advSidebarTitle">Kyzen</div><div className="advSidebarSub">AI Visibility Intelligence</div></div>
            </div>
            <nav className="advNav">
              <button type="button" className={activeSection === "overview" ? "active" : ""} onClick={() => { setActiveSection("overview"); document.getElementById("adv-overview")?.scrollIntoView({behavior:"smooth",block:"start"}); }}><span className="advNavIcon">⌂</span>Dashboard</button>
              <Link href="/mission/insights" className="advNavLink"><span className="advNavIcon">◇</span>Competitor Intel</Link>
              <Link href="/mission/prompts" className="advNavLink"><span className="advNavIcon">↗</span>Prompt Tracking</Link>
              <Link href="/mission/evidence" className="advNavLink"><span className="advNavIcon">▤</span>Citations &amp; Sources</Link>
              <button type="button" onClick={() => document.getElementById("analytics-heading")?.scrollIntoView({behavior:"smooth",block:"start"})}><span className="advNavIcon">⌁</span>Trend Analytics</button>
              <button type="button" onClick={() => document.getElementById("reference-recommendations")?.scrollIntoView({behavior:"smooth",block:"start"})}><span className="advNavIcon">✧</span>Recommendations</button>
              <Link href="/mission" className="advNavLink"><span className="advNavIcon">⌘</span>Mission Control</Link>
              <Link href="/mission/settings" className="advNavLink"><span className="advNavIcon">⚙</span>Settings</Link>
            </nav>
            <section className="advPlanCard"><div className="advPlanHead"><strong>♛ {subscription?.plan ?? "Workspace Plan"}</strong><span className={subscription?.status === "ACTIVE" ? "planActive" : ""}>{subscription?.status ? subscription.status.replace("_", " ") : billingAvailable ? "No plan" : "Unavailable"}</span></div><p>{subscription?.currentPeriodEnd ? "Renewal: " + new Date(subscription.currentPeriodEnd).toLocaleDateString() : subscription ? "No renewal date recorded." : billingAvailable ? "No subscription is recorded for this workspace." : "Subscription information is not available."}</p><Link href="/mission/settings">Manage plan →</Link></section>
            <section className="advHelpCard"><strong>Need help?</strong><p>Explore setup and product guidance.</p><Link href="/mission">Help &amp; Mission Control →</Link></section>
            <div className="advUser"><div className="advAvatar">{(sessionUser?.name ?? sessionUser?.email ?? "WK").slice(0,2).toUpperCase()}</div><div className="advUserMeta"><span className="advUserName">{sessionUser?.name ?? sessionUser?.email ?? "Workspace user"}</span><span className="advUserRole">{sessionUser?.role ?? "Not signed in"}</span></div></div>
          </aside>
        )}
        <div className={uiMode === "advanced" ? "dashContent" : undefined}>
          <main className="dashMain">
            <div className="referencePageHeading">
              <div><h1 id="reference-overview-title">Your AI Visibility at a Glance</h1><p>Real measurements. Real citations. Real competitive intelligence.</p></div>
              <div className="referenceHeadingControls">
                <span className={hasLive ? "referenceLive isLive" : "referenceLive"}><i />{hasLive ? "Live" : "Evidence status"}<small>{evidence.length ? "Updated " + new Date(evidence[0].response.measuredAt).toLocaleString() : evidenceLoading ? "Loading measurements" : "Awaiting first measurement"}</small></span>
                <label className="dateRangeControl"><span aria-hidden="true">▦</span><select aria-label="Dashboard date range" value={dateRange} onChange={(event) => setDateRange(event.target.value as ChartRange)}><option value="7d">Last 7 Days</option><option value="30d">Last 30 Days</option><option value="90d">Last 90 Days</option><option value="all">All Time</option></select></label>
              </div>
            </div>
            <ReferenceOverview runs={dashboardEvidence} range={dateRange} onRangeChange={setDateRange} primaryBrandName={primaryBrandName} />






            <section id="adv-measurements" className="surfaceSection">
              <h2>Performance by surface</h2>
              <p className="improveLede">Averages calculated from this workspace&apos;s recorded measurements.</p>
              {surfaceSummaries.length ? (
                <div className="surfaceGrid">
                  {surfaceSummaries.map((surface) => (
                    <article key={surface.key} id={`surface-${surface.key}`} className="surfaceCard">
                      <header>
                        <h3><LabelWithInfo infoKey={surface.key}>{surface.label}</LabelWithInfo></h3>
                        <span className={`surfaceScore tone-${scoreTone(surface.score)}`}>{surface.score}</span>
                      </header>
                      <ul className="metricList">
                        <li><span><LabelWithInfo infoKey="coverage">Coverage</LabelWithInfo></span><strong>{surface.coverage}</strong></li>
                        <li><span><LabelWithInfo infoKey="trust">Trust</LabelWithInfo></span><strong>{surface.trust}</strong></li>
                        <li><span><LabelWithInfo infoKey="sentiment">Sentiment</LabelWithInfo></span><strong>{surface.sentiment}</strong></li>
                      </ul>
                      <p className="improveWhy">{surface.count} measured run(s)</p>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="emptyEvidence"><p className="improveWhy">Surface metrics will appear after the first tenant measurement.</p></div>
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
              ) : visibleEvidence.length > 0 ? (
                <ul className="evidenceList">
                  {visibleEvidence.slice(0, 12).map((run) => {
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
                <GeoRankSection
                  ranks={engineRanks}
                  isLoading={evidenceLoading}
                  trackGeoRanksEnabled={true}
                />
              </div>
            </section>

            <section className="systemStatusBar" aria-label="System status">
              <div><i className={appHealth === "healthy" ? "statusCheck" : "statusPending"}>{appHealth === "healthy" ? "✓" : "•"}</i><span><strong>Application Health</strong><small>{appHealth === "healthy" ? "Operational" : appHealth === "checking" ? "Checking…" : "Unavailable"}</small></span></div>
              <div><i className={evidenceLoading ? "statusPending" : "statusCheck"}>{evidenceLoading ? "•" : "✓"}</i><span><strong>Tenant Evidence</strong><small>{evidenceLoading ? "Loading" : evidence.length + " recorded runs"}</small></span></div>
              <div><i className={visibleEvidence.some((run) => (run.response.citations?.length ?? 0) > 0) ? "statusCheck" : "statusPending"}>{visibleEvidence.some((run) => (run.response.citations?.length ?? 0) > 0) ? "✓" : "•"}</i><span><strong>Citation Sources</strong><small>{visibleEvidence.reduce((sum, run) => sum + (run.response.citations?.length ?? 0), 0)} citation records</small></span></div>
              <div><i className={(liveAgg?.providers ?? []).some((provider) => provider !== "mock") ? "statusCheck" : "statusPending"}>{(liveAgg?.providers ?? []).some((provider) => provider !== "mock") ? "✓" : "•"}</i><span><strong>AI Providers</strong><small>{(liveAgg?.providers ?? []).filter((provider) => provider !== "mock").join(", ") || "No live provider confirmed"}</small></span></div>
              <div><i className={appHealth === "healthy" ? "statusCheck" : "statusPending"}>{appHealth === "healthy" ? "✓" : "•"}</i><span><strong>Deployment</strong><small>{appHealth === "healthy" ? "Runtime responding" : "Status unverified"}</small></span></div>
              <strong className={appHealth === "healthy" ? "systemOverall healthy" : "systemOverall"}>{appHealth === "healthy" ? "Application Operational ✓" : "Checking system status"}</strong>
            </section>
            <section className="howSection">
              <h2>How scoring works</h2>
              <p>
                Each surface score is <code>coverage × 40% + trust × 40% + sentiment × 20%</code>. All dashboard metrics are derived from this tenant’s recorded measurements and citations. Engine rankings appear only when a run records GEO rank data.
              </p>

            </section>
          </main>
        </div>
      </div>
    </div>
  );
}
