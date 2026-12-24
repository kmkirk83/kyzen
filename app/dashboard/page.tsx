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
import EngineActualsPanel from "@/app/dashboard/components/EngineActualsPanel";
import BrandVisionBoard from "@/app/dashboard/components/BrandVisionBoard";
import { TrendVisualization } from "@/app/dashboard/components/TrendVisualization";
import { ReferenceOverview } from "@/components/dashboard/ReferenceOverview";
import { type ChartRange } from "@/components/dashboard/AnalyticsChart";
import { CountUp } from "@/components/CountUp";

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
    <span className={`ix infoWrap ${open ? "open" : ""} hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60`}>
      <button
        type="button"
        className="infoDot ix hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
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
      <span id={panelId} role="tooltip" className="infoPanel hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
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
    <span className="labelWithInfo hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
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
  const [referenceRange, setReferenceRange] = useState<ChartRange>("30d");
  const [intelligence, setIntelligence] = useState<TenantIntelligence | null>(null);
  const [intelligenceLoading, setIntelligenceLoading] = useState(true);
  const [drawerRun, setDrawerRun] = useState<EvidenceRun | null>(null);
  const [engineFilter, setEngineFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [rangeDays, setRangeDays] = useState(0);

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
        if (Array.isArray(data.runs)) setEvidence(data.runs);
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
  const nowMs = evidence.length ? new Date(evidence[0].response.measuredAt).getTime() : 0;
  const filteredEvidence = evidence.filter((run) => {
    if (engineFilter !== "all" && run.response.provider !== engineFilter) return false;
    if (statusFilter === "live" && !(run.evidence?.isLive ?? run.response.provider !== "mock")) return false;
    if (statusFilter === "failed" && run.status !== "failed" && !run.response.error) return false;
    if (rangeDays > 0) {
      const t = new Date(run.response.measuredAt).getTime();
      if (!Number.isFinite(t) || nowMs - t > rangeDays * 86400000) return false;
    }
    return true;
  });
  const tenantRecommendations = hasMeasurements ? buildImprovements(headlinePillars, measuredSurfaces) : [];
  const completedCount = tenantRecommendations.filter((item) => done[item.id]).length;

  return (
    <div className="dashRoot hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" data-ui={uiMode}>
      <header className="dashTop hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
        <div className="dashBrand hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
          <span className="dashLogo hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">kyzen</span>
          <span className="dashMeta hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
            {summary.organization} · {summary.brand}
          </span>
        </div>
        <div className="dashTopActions hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
          <div className="modeToggle hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" role="group" aria-label="Interface density">
            <button
              type="button"
              className={`ix ${uiMode === "classic" ? "active" : ""} hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60`}
              onClick={() => setUiModePersist("classic")}
              title="Spacious buyer-facing layout"
            >
              Classic
            </button>
            <button
              type="button"
              className={`ix ${uiMode === "advanced" ? "active" : ""} hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60`}
              onClick={() => setUiModePersist("advanced")}
              title="Dense power-user layout"
            >
              Advanced
            </button>
          </div>
          <div className="modeToggle hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" role="group" aria-label="Data mode">
            <button
              type="button"
              className={`ix ${mode === "sample" ? "active" : ""} hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60`}
              onClick={() => setModePersist("sample")}
            >
              Sample
            </button>
            <button
              type="button"
              className={`ix ${mode === "seeded" ? "active" : ""} hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60`}
              onClick={() => setModePersist("seeded")}
            >
              Seeded
            </button>
          </div>
          <button
            type="button"
            className="hamburger ix hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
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
        className={`ix menuOverlay ${menuOpen ? "open" : ""}`}
        onClick={() => setMenuOpen(false)}
        role="button"
        tabIndex={menuOpen ? 0 : -1}
        aria-label="Close menu"
        aria-hidden={!menuOpen}
      />
      <aside className={`ix sideMenu ${menuOpen ? "open" : ""} hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60`} aria-hidden={!menuOpen}>
        <div className="sideMenuHead hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
          <strong>Menu</strong>
          <button type="button" className="sideClose ix hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" aria-label="Close" onClick={() => setMenuOpen(false)}>
            ×
          </button>
        </div>
        <nav className="sideNav hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
          <Link className="ix hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" href="/" onClick={() => setMenuOpen(false)}>
            Home
          </Link>
          <Link className="ix hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" href="/start" onClick={() => setMenuOpen(false)}>
            Product tour
          </Link>
          <Link className="ix hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" href="/dashboard" onClick={() => setMenuOpen(false)}>
            Dashboard
          </Link>
          <Link className="ix hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" href="/onboarding" onClick={() => setMenuOpen(false)}>
            Onboarding
          </Link>
        </nav>
        <p className="sideNote hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
          Interface: <strong>{uiMode}</strong> · Data: {mode}
        </p>
      </aside>

      <div className={uiMode === "advanced" ? "dashShell" : undefined}>
        {uiMode === "advanced" && (
          <aside className="advSidebar hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" aria-label="Advanced navigation">
            <div className="advSidebarBrand hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
              <div className="advSidebarLogo hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">K</div>
              <div>
                <div className="advSidebarTitle hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">KYZEN</div>
                <div className="advSidebarSub hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">AI visibility</div>
              </div>
            </div>
            <nav className="advNav hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
              <button
                type="button"
                className={`ix ${activeSection === "overview" ? "active" : ""} hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60`}
                onClick={() => {
                  setActiveSection("overview");
                  document
                    .getElementById("adv-overview")
                    ?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
              >
                <span className="advNavIcon hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" aria-hidden="true">
                  ⌂
                </span>
                Overview
              </button>
              <button
                type="button"
                className={`ix ${activeSection === "measurements" ? "active" : ""} hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60`}
                onClick={() => {
                  setActiveSection("measurements");
                  document
                    .getElementById("adv-measurements")
                    ?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
              >
                <span className="advNavIcon hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" aria-hidden="true">
                  ◎
                </span>
                Measurements
              </button>
              <button
                type="button"
                className={`ix ${activeSection === "evidence" ? "active" : ""} hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60`}
                onClick={() => {
                  setActiveSection("evidence");
                  document
                    .getElementById("evidence-heading")
                    ?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
              >
                <span className="advNavIcon hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" aria-hidden="true">
                  ▤
                </span>
                Evidence
              </button>
              <button
                type="button"
                className={`ix ${activeSection === "settings" ? "active" : ""} hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60`}
                onClick={() => {
                  setActiveSection("settings");
                  setMenuOpen(true);
                }}
              >
                <span className="advNavIcon hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" aria-hidden="true">
                  ⚙
                </span>
                Settings
              </button>
            </nav>
            <nav className="advNav" aria-label="Workspace">
              <Link href="/dashboard">Prompts &amp; engines</Link>
              <Link href="/report">Client report</Link>
              <Link href="/onboarding">Workspace setup</Link>
            </nav>
            <div className="advDemoBadge hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
              <span className="advDemoDot hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" />
              {hasLive ? "LIVE MEASUREMENTS" : hasMeasurements ? "MEASURED DATA · MOCK" : "SAMPLE DATA · NOT LIVE"}
            </div>
            <div className="advUser hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
              <div className="advAvatar hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">K</div>
              <div className="advUserMeta hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
                <span className="advUserName hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">{summary.organization}</span>
                <span className="advUserRole hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">Workspace</span>
              </div>
            </div>
          </aside>
        )}
        <div className={uiMode === "advanced" ? "dashContent" : undefined}>
          <main className="dashMain hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
            <BrandVisionBoard />
            <section className="referenceDashboardShell" aria-label="AI visibility command center">
              <ReferenceOverview runs={evidence} range={referenceRange} onRangeChange={setReferenceRange} primaryBrandName={intelligence?.shareOfVoice.find((item) => item.kind === "brand")?.name ?? null} />
            </section>

            <div
              className={`ix modeBanner ${
                liveAgg && liveAgg.count > 0 ? "modeBanner-live" : "modeBanner-sample"
              } hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60`}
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
                    <a className="ix hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" href="/onboarding">onboarding</a> or a measure API call to populate live
                    Evidence.
                  </span>
                </>
              )}
            </div>

            <section id="adv-overview" className="plane plane-raised scoreHero hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
              <div className="scoreHeroLeft hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
                <p className="chip hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
                  <LabelWithInfo infoKey="visibility">Visibility score</LabelWithInfo>
                </p>
                <h1 className={`ix bigScore tone-${scoreTone(headlineScore)} hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60`}>
                  <CountUp value={headlineScore} />
                </h1>
                <p className="scoreSub hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
                  Weighted from coverage, trust, and sentiment. Mode:{" "}
                  <strong>{hasMeasurements ? (hasLive ? "live" : "measured mock") : summary.source}</strong>. Trend: <strong>{hasMeasurements ? "awaiting history" : summary.trend}</strong>
                </p>
              </div>
              <div className="pillarRow hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
                {(
                  [
                    ["Coverage", headlinePillars.coverage, "coverage"] as const,
                    ["Trust", headlinePillars.trust, "trust"] as const,
                    ["Sentiment", headlinePillars.sentiment, "sentiment"] as const,
                  ] as const
                ).map(([label, value, key]) => (
                  <div key={key} className="pillarCard hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
                    <span className="pillarLabel hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
                      <LabelWithInfo infoKey={key}>{label}</LabelWithInfo>
                    </span>
                    <span className={`ix pillarValue tone-${scoreTone(value)} hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60`}><CountUp value={value} /></span>
                    <div className="barTrack hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
                      <div
                        className={`ix barFill tone-${scoreTone(value)} hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60`}
                        style={{ width: `${value}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="signalGrid hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" aria-label="Measurement signals">
              <article className="signalCard hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"><span>Successful responses</span><strong>{hasMeasurements ? liveAgg!.count : "—"}</strong><small>{hasMeasurements ? "Tenant-scoped measurement runs" : "Run a measurement to populate"}</small></article>
              <article className="signalCard hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"><span>Active engines</span><strong>{hasMeasurements ? activeEngineCount : "—"}</strong><small>{hasMeasurements ? (providers.join(" · ") || "Configured providers") : "No engine data yet"}</small></article>
              <article className="signalCard hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"><span>Recent runs with citations</span><strong>{hasMeasurements ? recentCitationRuns : "—"}</strong><small>{hasMeasurements ? "Among the latest evidence records loaded" : "Citation evidence appears here"}</small></article>
              <article className="signalCard hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"><span>Failed engine runs</span><strong>{hasMeasurements ? (liveAgg!.failedCount ?? 0) : "—"}</strong><small>{hasMeasurements ? "Excluded from successful visibility score" : "Failure tracking is enabled"}</small></article>
            </section>

            <section className="signalGrid intelligenceGrid hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" aria-label="Tenant intelligence">
              <article className="signalCard hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
                <span>Competitor share of voice</span>
                {intelligenceLoading ? <small>Loading live comparison evidence…</small> : intelligence?.comparisonReady && intelligence.shareOfVoice.length > 0 ? (
                  <ol className="intelligenceList hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">{intelligence.shareOfVoice.slice(0, 5).map((item) => <li key={item.name}><strong>{item.name}</strong><span>{item.sharePct === null ? "—" : item.sharePct + "%"}</span></li>)}</ol>
                ) : <small>No live competitor comparison yet. Configure competitors and run a live provider measurement.</small>}
              </article>
              <article className="signalCard hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" id="citation-intelligence">
                <span>Citation domains</span>
                {intelligenceLoading ? <small>Loading citation evidence…</small> : intelligence?.citationDomains.length ? (
                  <ol className="intelligenceList hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">{intelligence.citationDomains.slice(0, 5).map((item) => <li key={item.domain}><strong>{item.domain}</strong><span>{item.citationCount} · {item.runCount} runs</span></li>)}</ol>
                ) : <small>No live citation URLs recorded yet. Mock citations are excluded.</small>}
              </article>
              <article className="signalCard hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" id="prompt-tracking">
                <span>Prompt-level tracking</span>
                {intelligenceLoading ? <small>Loading tracked prompts…</small> : intelligence?.promptTracking.length ? (
                  <ol className="intelligenceList hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">{intelligence.promptTracking.slice(0, 5).map((item) => <li key={item.id}><strong>{item.text}</strong><span>{item.mentionRate === null ? "No live run" : item.mentionRate + "% mention rate"} · {item.liveRunCount} live</span></li>)}</ol>
                ) : <small>No active tracked prompts are configured for this tenant.</small>}
              </article>
              <article className="signalCard hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" id="trend-history">
                <span>30-day trend history</span>
                {intelligenceLoading ? <small>Loading trend history…</small> : intelligence?.trend.length ? (
                  <TrendVisualization points={intelligence.trend} />
                ) : <small>No live history yet. Measurements on multiple days create trend points.</small>}
              </article>
            </section>

            <section className="improveSection plane hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" id="optimization-workflows">
              <div className="improveHead hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
                <h2>Evidence-backed optimization workflow</h2>
                <p className="improveLede hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">Actions are generated from live provider evidence. Mock measurements never create competitor or citation claims.</p>
              </div>
              {intelligenceLoading ? <p className="emptyEvidence hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">Loading optimization actions…</p> : intelligence?.recommendations.length ? (
                <ul className="improveList hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">{intelligence.recommendations.map((item) => (
                  <li key={item.id} className={"improveCard priority-" + item.priority}>
                    <div className="improveTop hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"><span className={"priorityPill priority-" + item.priority}>{item.priority}</span></div>
                    <h3>{item.title}</h3><p className="improveWhy hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">{item.detail}</p>
                    <div className="improveActions hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"><a className="improveCta ix hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" href={item.href}>{item.action}<span aria-hidden="true">→</span></a></div>
                  </li>
                ))}</ul>
              ) : <p className="emptyEvidence hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">No optimization actions are available yet.</p>}
            </section>

            <section id="adv-measurements" className="surfaceSection hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
              <h2>Measured visibility by surface</h2>
              <p className="sectionNote hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">Scores use successful, tenant-scoped measurement runs only. Sample surface scores are not displayed.</p>
              {measuredSurfaces.length === 0 ? <p className="emptyEvidence hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">No successful tenant measurements are available by surface yet.</p> : (
              <div className="surfaceGrid hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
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
                        <span className={`ix surfaceScore tone-${scoreTone(s.score)} hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60`}>{s.score}</span>
                      </header>
                      <ul className="metricList hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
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

            <section className="improveSection plane hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" aria-labelledby="improve-heading">
              <div className="improveHead hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
                <h2 id="improve-heading">{hasMeasurements ? "Suggested optimization actions" : "Recommended improvements"}</h2>
                <p className="improveLede hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
                  {hasMeasurements ? "Prioritized from measured tenant visibility gaps." : "Recommendations appear after the first successful tenant measurement."}
                  {tenantRecommendations.length > 0 ? ` (${completedCount} / ${tenantRecommendations.length} complete).` : ""}
                </p>
              </div>
              {tenantRecommendations.length === 0 ? <p className="emptyEvidence hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">No tenant-backed recommendations yet. Run a successful measurement to generate evidence-based actions.</p> : (
              <ul className="improveList hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
                {tenantRecommendations.map((item) => {
                  const isDone = Boolean(done[item.id]);
                  return (
                    <li
                      key={item.id}
                      className={`ix improveCard priority-${item.priority} ${isDone ? "isDone" : ""} hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60`}
                    >
                      <div className="improveTop hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
                        <span className={`ix priorityPill priority-${item.priority} hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60`}>{item.priority}</span>
                        <span className="impactTag hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">{item.impact}</span>
                      </div>
                      <h3>{item.title}</h3>
                      <p className="improveWhy hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">{item.why}</p>
                      <div className="improveActions hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
                        <button
                          type="button"
                          className={`ix checkBtn ${isDone ? "checked" : ""} hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60`}
                          aria-pressed={isDone}
                          onClick={() => toggleDone(item)}
                        >
                          {isDone ? "Done" : "Mark done"}
                        </button>
                        <a
                          className="improveCta ix hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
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

            <section className="improveSection plane hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" aria-labelledby="evidence-heading">
              <div className="improveHead hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
                <h2 id="evidence-heading">Evidence{providerLabel}</h2>
                <p className="improveLede hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
                  {liveAgg
                    ? `Aggregate ${liveAgg.overall} from ${liveAgg.count} run(s)${
                        typeof liveAgg.liveCount === "number" ? ` · ${liveAgg.liveCount} live` : ""
                      }${liveAgg.persisted ? " (persisted)" : " (session)"}${providerLabel}.`
                    : "No measurements yet. Complete onboarding or POST /api/visibility/measure."}
                </p>
              </div>
              {evidenceLoading ? (
                <div className="evidenceSkeleton hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" aria-busy="true" aria-label="Loading evidence">
                  <div className="skeletonCard hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" />
                  <div className="skeletonCard hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" />
                  <div className="skeletonCard hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" />
                </div>
              ) : evidence.length > 0 ? (
                <>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8, margin: "10px 0" }} role="group" aria-label="Evidence filters">
                  <label>Engine <select value={engineFilter} onChange={(e) => setEngineFilter(e.target.value)}>
                    <option value="all">All engines</option>
                    {Array.from(new Set(evidence.map((r) => r.response.provider).filter(Boolean))).map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select></label>
                  <label>Status <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                    <option value="all">All</option><option value="live">Live only</option><option value="failed">Failed</option>
                  </select></label>
                  <label>Date range <select value={rangeDays} onChange={(e) => setRangeDays(Number(e.target.value))}>
                    <option value={0}>All time</option><option value={7}>Last 7 days</option><option value={30}>Last 30 days</option><option value={90}>Last 90 days</option>
                  </select></label>
                  <span>{filteredEvidence.length} run(s)</span>
                </div>
                {filteredEvidence.length === 0 ? <p>No runs match these filters.</p> : (
                <ul className="evidenceList hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
                  {filteredEvidence.slice(0, 24).map((run) => {
                    const isLive = run.evidence?.isLive ?? run.response.provider !== "mock";
                    const mentioned = run.evidence?.mentioned;
                    const mentionCount = run.evidence?.mentionCount;
                    const overall = run.scores.overall;
                    const scoreClass =
                      overall >= 70 ? "score-high" : overall >= 50 ? "score-mid" : "score-low";
                    return (
                      <li key={run.id} className={`ix evidenceCard ${scoreClass} hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60`}>
                        <div className="evidenceCardHead hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
                          <div>
                            <div className="evidenceBrand hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">{run.brandName}</div>
                            <div className="evidenceMeta hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" style={{ marginTop: "0.35rem" }}>
                              <span
                                className={`ix evidenceChip ${isLive ? "" : "mock"} hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60`}
                                title={isLive ? "Live provider response" : "Mock / demo response"}
                              >
                                {isLive ? "live" : "mock"}
                              </span>
                            </div>
                          </div>
                          <span className={`ix evidenceScore tone-${scoreTone(overall)} hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60`}>{overall}</span>
                        </div>
                        <p className="evidencePrompt hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">{run.prompt}</p>
                        {run.response.rawText && (
                          <p className="evidenceExcerpt hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
                            {run.response.rawText.slice(0, uiMode === "advanced" ? 220 : 160)}
                            {run.response.rawText.length > (uiMode === "advanced" ? 220 : 160)
                              ? "…"
                              : ""}
                          </p>
                        )}
                        <div className="evidenceFoot hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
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
                          <button type="button" onClick={() => setDrawerRun(run)}>Details</button>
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
                )}
                </>
              ) : (
                <div className="emptyEvidence hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
                  <p className="improveWhy hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
                    No live measurement runs yet. Catalog scores above are for evaluation only.
                  </p>
                  <div className="heroActions hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
                    <a className="btnPrimary ix hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" href="/onboarding">
                      Start setup wizard
                    </a>
                    <a className="btnGhost ix hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" href="/start">
                      Product tour
                    </a>
                  </div>
                </div>
              )}

              <div className="mt-6 hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
                <EngineActualsPanel />
              </div>
            </section>

            <section className="howSection hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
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
            {drawerRun && (
              <aside aria-label="Evidence details" style={{ position: "fixed", top: 0, right: 0, height: "100dvh", width: "min(460px, 92vw)", overflowY: "auto", background: "var(--surface, #0f172a)", color: "inherit", borderLeft: "1px solid var(--border, #334155)", padding: 20, zIndex: 60, boxShadow: "-12px 0 32px rgba(0,0,0,.35)" }}>
                <button type="button" onClick={() => setDrawerRun(null)} aria-label="Close details" style={{ float: "right", minHeight: 40, minWidth: 40 }}>×</button>
                <h3>{drawerRun.brandName} — evidence</h3>
                <p>{drawerRun.response.provider} / {drawerRun.response.model} · {drawerRun.response.measuredAt?.slice(0, 19).replace("T", " ")} · {drawerRun.evidence?.isLive ? "live" : "mock/sample"}</p>
                <p><strong>Prompt:</strong> {drawerRun.prompt}</p>
                <p>Overall {drawerRun.scores.overall} · Coverage {drawerRun.scores.coverage ?? "—"} · Trust/security {drawerRun.scores.trust ?? "—"} · Sentiment {drawerRun.scores.sentiment ?? "—"}</p>
                {drawerRun.response.error && <p>Error: {drawerRun.response.error}</p>}
                <h4>Response</h4>
                <p style={{ whiteSpace: "pre-wrap" }}>{drawerRun.response.rawText || "(empty)"}</p>
                <h4>Citations</h4>
                {drawerRun.response.citations?.length ? (
                  <ul>{drawerRun.response.citations.map((c, i) => <li key={i}>{c.url ? <a href={c.url} target="_blank" rel="noreferrer">{c.url}</a> : c.title}</li>)}</ul>
                ) : <p>No citations in this response.</p>}
              </aside>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
