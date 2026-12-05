"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import {
  buildVisibilitySummary,
  type DataMode,
} from "@/lib/visibility-summary";

type EvidenceRun = {
  id: string;
  prompt: string;
  brandName: string;
  scores: { overall: number; coverage?: number; trust?: number; sentiment?: number };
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
};

const MODE_KEY = "kyzen-data-mode";

type NavKey = "overview" | "runs" | "evidence" | "policies" | "controls" | "insights" | "settings";

const NAV: { key: NavKey; label: string; icon: string }[] = [
  { key: "overview", label: "Overview", icon: "home" },
  { key: "runs", label: "Runs", icon: "pulse" },
  { key: "evidence", label: "Evidence", icon: "clock" },
  { key: "policies", label: "Policies", icon: "doc" },
  { key: "controls", label: "Controls", icon: "search" },
  { key: "insights", label: "Insights", icon: "timer" },
  { key: "settings", label: "Settings", icon: "gear" },
];

function NavIcon({ name }: { name: string }) {
  const common = {
    width: 18,
    height: 18,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.75,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  switch (name) {
    case "home":
      return (
        <svg {...common}>
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5 9.5V21h14V9.5" />
        </svg>
      );
    case "pulse":
      return (
        <svg {...common}>
          <path d="M3 12h4l2-5 4 10 2-5h6" />
        </svg>
      );
    case "clock":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
      );
    case "doc":
      return (
        <svg {...common}>
          <path d="M7 3h7l5 5v13H7z" />
          <path d="M14 3v5h5" />
        </svg>
      );
    case "search":
      return (
        <svg {...common}>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
      );
    case "timer":
      return (
        <svg {...common}>
          <circle cx="12" cy="13" r="8" />
          <path d="M12 9v4l2.5 1.5M9 3h6" />
        </svg>
      );
    case "gear":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3" />
          <path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" />
        </svg>
      );
    default:
      return null;
  }
}

function relativeTime(iso?: string) {
  if (!iso) return "—";
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return iso.slice(0, 16);
  const mins = Math.max(0, Math.round((Date.now() - t) / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 48) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
}

function statusFromRun(run: EvidenceRun): { label: string; tone: "pass" | "warn" | "info" } {
  const overall = run.scores.overall;
  const mentioned = run.evidence?.mentioned;
  if (overall >= 70 && mentioned !== false) return { label: "PASSED", tone: "pass" };
  if (overall < 50 || mentioned === false) return { label: "WARN", tone: "warn" };
  return { label: "INFO", tone: "info" };
}

export default function DashboardPage() {
  const [mode, setMode] = useState<DataMode>("sample");
  const [nav, setNav] = useState<NavKey>("overview");
  const [liveOn, setLiveOn] = useState(true);
  const [toast, setToast] = useState(true);
  const [evidence, setEvidence] = useState<EvidenceRun[]>([]);
  const [liveAgg, setLiveAgg] = useState<{
    overall: number;
    count: number;
    liveCount?: number;
    persisted?: boolean;
    providers?: string[];
  } | null>(null);
  const [evidenceLoading, setEvidenceLoading] = useState(true);

  useEffect(() => {
    try {
      const m = localStorage.getItem(MODE_KEY) as DataMode | null;
      if (m === "sample" || m === "seeded") setMode(m);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    setEvidenceLoading(true);
    fetch("/api/visibility/measure")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.runs)) setEvidence(data.runs.slice(0, 9));
        if (data.aggregate) setLiveAgg(data.aggregate);
      })
      .catch(() => {})
      .finally(() => setEvidenceLoading(false));
  }, []);

  const summary = useMemo(
    () => buildVisibilitySummary("2026-10-22T00:00:00.000Z", mode),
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

  const coverage = summary.pillars.coverage;
  const score = summary.overallScore;
  const evidenceCount = liveAgg?.count ?? evidence.length;
  const reliability = summary.pillars.trust;
  const coveragePct = Math.min(100, Math.round(coverage));
  const reliabilityPct = Math.min(100, Math.round(reliability));

  return (
    <div className="shellRoot">
      <aside className="shellSide" aria-label="Primary">
        <div className="shellBrand">
          <span className="shellLogoMark" aria-hidden>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 2 4 6.5v11L12 22l8-4.5v-11L12 2Z"
                stroke="url(#kg)"
                strokeWidth="1.6"
              />
              <path d="M12 8v8M8.5 10.5 12 8l3.5 2.5" stroke="url(#kg)" strokeWidth="1.6" />
              <defs>
                <linearGradient id="kg" x1="4" y1="2" x2="20" y2="22">
                  <stop stopColor="#22D3EE" />
                  <stop offset="1" stopColor="#2DD4BF" />
                </linearGradient>
              </defs>
            </svg>
          </span>
          <span className="shellLogoText">KYZEN</span>
        </div>

        <nav className="shellNav">
          {NAV.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`shellNavItem ${nav === item.key ? "active" : ""}`}
              onClick={() => setNav(item.key)}
            >
              <NavIcon name={item.icon} />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="shellSideFoot">
          <div className="demoChip">
            <span className="demoPulse" aria-hidden />
            <div>
              <strong>DEMO MODE</strong>
              <span>Data resets daily</span>
            </div>
          </div>
          <div className="userChip">
            <span className="userAvatar">AD</span>
            <div>
              <strong>Alex Demo</strong>
              <span>Admin</span>
            </div>
            <span className="userCaret" aria-hidden>
              ▾
            </span>
          </div>
        </div>
      </aside>

      <div className="shellMain">
        <header className="shellTop">
          <div>
            <h1 className="shellTitle">Overview</h1>
            <p className="shellSubtitle">Real-time visibility posture and evidence health</p>
          </div>
          <div className="shellTopRight">
            {toast && (
              <div className="shellToast" role="status">
                <span className="toastCheck" aria-hidden>
                  ✓
                </span>
                <span>
                  {evidenceCount} runs · Evidence {liveAgg?.persisted ? "persisted" : "updated"}
                </span>
                <button type="button" className="toastClose" aria-label="Dismiss" onClick={() => setToast(false)}>
                  ×
                </button>
              </div>
            )}
            <label className="liveToggle">
              <span>Live updates</span>
              <button
                type="button"
                role="switch"
                aria-checked={liveOn}
                className={`switch ${liveOn ? "on" : ""}`}
                onClick={() => setLiveOn((v) => !v)}
              >
                <span className="switchKnob" />
              </button>
            </label>
          </div>
        </header>

        <section className="postureSection" aria-labelledby="posture-heading">
          <div className="postureHead">
            <div>
              <h2 id="posture-heading">
                Visibility Posture <span className="infoDot" title="Key metrics across AI answer surfaces">i</span>
              </h2>
              <p>Key metrics across your environment</p>
            </div>
            <div className="modeMini" role="group" aria-label="Data mode">
              <button type="button" className={mode === "sample" ? "active" : ""} onClick={() => setModePersist("sample")}>
                Sample
              </button>
              <button type="button" className={mode === "seeded" ? "active" : ""} onClick={() => setModePersist("seeded")}>
                Seeded
              </button>
            </div>
          </div>

          <div className="metricGrid">
            <article className="metricCard">
              <div className="metricLabel">
                <span className="metricIcon ring" aria-hidden />
                Coverage
              </div>
              <div className="metricValue">{coveragePct}%</div>
              <div className="metricBar">
                <div className="metricBarFill" style={{ width: `${coveragePct}%` }} />
              </div>
              <p className="metricMeta">{Math.round((coveragePct / 100) * 200)} / 200 surfaces covered</p>
            </article>

            <article className="metricCard">
              <div className="metricLabel">
                <span className="metricIcon shield" aria-hidden />
                Score
              </div>
              <div className="metricValue">{score}</div>
              <p className={`metricDelta ${score >= 70 ? "up" : score >= 45 ? "mid" : "down"}`}>
                {score >= 70 ? "Strong ↑" : score >= 45 ? "Moderate" : "Needs work ↓"}
              </p>
              <div className="metricBar thin">
                <div className="metricBarFill" style={{ width: `${score}%` }} />
              </div>
              <p className="metricMeta">
                {summary.trend === "up" ? "↑" : summary.trend === "down" ? "↓" : "→"} trend · {summary.source}
              </p>
            </article>

            <article className="metricCard">
              <div className="metricLabel">
                <span className="metricIcon stack" aria-hidden />
                Evidence
              </div>
              <div className="metricValue">{evidenceCount}</div>
              <p className="metricDelta up">Updated just now</p>
              <div className="metricBar thin">
                <div className="metricBarFill" style={{ width: `${Math.min(100, evidenceCount)}%` }} />
              </div>
              <p className="metricMeta">
                {liveAgg?.liveCount ?? 0} live · {evidence.length} shown
              </p>
            </article>

            <article className="metricCard">
              <div className="metricLabel">
                <span className="metricIcon shield" aria-hidden />
                Reliability
              </div>
              <div className="metricValue">{reliabilityPct}%</div>
              <p className="metricDelta up">High confidence</p>
              <div className="metricBar thin">
                <div className="metricBarFill" style={{ width: `${reliabilityPct}%` }} />
              </div>
              <p className="metricMeta">Trust pillar · citation quality</p>
            </article>
          </div>
        </section>

        <section className="recentSection" aria-labelledby="recent-heading">
          <div className="recentHead">
            <h2 id="recent-heading">Recent Evidence</h2>
            <p>Latest evidence from runs · Hover cards for details</p>
          </div>

          {evidenceLoading ? (
            <div className="evidenceSkeletonGrid" aria-busy="true">
              <div className="skelCard" />
              <div className="skelCard" />
              <div className="skelCard" />
            </div>
          ) : evidence.length === 0 ? (
            <div className="emptyPanel">
              <p>No measurement runs yet. Complete onboarding or POST /api/visibility/measure.</p>
              <div className="emptyActions">
                <Link className="btnPrimary" href="/onboarding">
                  Start setup wizard
                </Link>
                <Link className="btnGhost" href="/start">
                  Product tour
                </Link>
              </div>
            </div>
          ) : (
            <div className="evidenceGrid">
              {evidence.slice(0, 6).map((run) => {
                const status = statusFromRun(run);
                const isLive = run.evidence?.isLive ?? run.response.provider !== "mock";
                return (
                  <article key={run.id} className={`evCard tone-${status.tone}`}>
                    <div className="evTop">
                      <span className={`evIcon tone-${status.tone}`} aria-hidden>
                        {status.tone === "pass" ? "📄" : status.tone === "warn" ? "▣" : "ℹ"}
                      </span>
                      <span className={`evBadge tone-${status.tone}`}>{status.label}</span>
                    </div>
                    <h3 className="evTitle">{run.prompt.slice(0, 48)}{run.prompt.length > 48 ? "…" : ""}</h3>
                    <p className="evMeta">
                      {run.brandName} · {relativeTime(run.response.measuredAt)}
                      {isLive ? " · live" : " · mock"}
                    </p>
                    <div className="evFoot">
                      <span>
                        Score {run.scores.overall}
                        {typeof run.evidence?.mentionCount === "number"
                          ? ` · mentioned ×${run.evidence.mentionCount}`
                          : ""}
                      </span>
                      <span className="evArrow" aria-hidden>
                        →
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section className="badgeRow">
          <div className="mockBadgeCard">
            <span className="badgeShield" aria-hidden>
              🛡
            </span>
            <div>
              <strong>Mock Badge</strong>
              <p>Showcases animated badge pulse</p>
            </div>
          </div>
          <div className="achievedCard">
            <div className="achievedRing" aria-hidden>
              <span>🛡</span>
            </div>
            <div>
              <span className="achievedEyebrow">KYZEN VISIBILITY</span>
              <strong>Mock Achieved</strong>
              <span className="demoTag">DEMO</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
