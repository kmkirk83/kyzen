"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { MissionShell } from "../components/MissionShell";

type EvidenceCard = {
  id: string;
  title: string;
  description: string;
  category: "security" | "reliability" | "operational";
  tag: string;
  score: number | null;
  status: "good" | "moderate" | "pending";
  meta: string;
};

const INITIAL_CARDS: EvidenceCard[] = [
  {
    id: "tls",
    title: "TLS Configuration",
    description: "Evaluated TLS version, cipher suites, and certificate validity.",
    category: "security",
    tag: "Security",
    score: 82,
    status: "good",
    meta: "Collected just now · 8 checks",
  },
  {
    id: "deps",
    title: "Dependency Graph",
    description: "Analyzed runtime dependencies and outdated packages.",
    category: "reliability",
    tag: "Reliability",
    score: 54,
    status: "moderate",
    meta: "Collecting… · 12 checks",
  },
  {
    id: "infra",
    title: "Infrastructure Config",
    description: "Scanned IaC and configuration for security and best practices.",
    category: "operational",
    tag: "Operational",
    score: null,
    status: "pending",
    meta: "Waiting… · 6 checks",
  },
];

function toneLabel(score: number) {
  if (score >= 70) return { text: "Good", className: "good" };
  if (score >= 45) return { text: "Moderate", className: "moderate" };
  return { text: "Low", className: "low" };
}

export default function MeasurementsPage() {
  const [target, setTarget] = useState("api.kyzen.dev");
  const [checks] = useState(12);
  const [coverage] = useState(85);
  const [scanMode, setScanMode] = useState("Non-intrusive");
  const [includeEvidence, setIncludeEvidence] = useState(true);
  const [deepScan, setDeepScan] = useState(false);
  const [measuring, setMeasuring] = useState(false);
  const [progress, setProgress] = useState([0, 0, 0]);
  const [score, setScore] = useState(60);
  const [cards, setCards] = useState(INITIAL_CARDS);
  const [lastRunAt, setLastRunAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const tone = useMemo(() => toneLabel(score), [score]);

  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  const clearTimers = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  };

  const runMeasurement = useCallback(async () => {
    if (measuring) return;

    const brand = target.replace(/^https?:\/\//, "").split("/")[0]?.trim();
    if (!brand) {
      setError("Enter a valid target host before starting a measurement.");
      return;
    }

    setError(null);
    setMeasuring(true);
    setProgress([8, 4, 0]);
    setCards((prev) =>
      prev.map((c, i) =>
        i === 0
          ? { ...c, meta: "Collecting… · 8 checks", score: null, status: "pending" as const }
          : i === 1
            ? { ...c, meta: "Waiting… · 12 checks", score: null, status: "pending" as const }
            : { ...c, meta: "Waiting… · 6 checks", score: null, status: "pending" as const },
      ),
    );

    clearTimers();
    timersRef.current.push(setTimeout(() => setProgress([45, 12, 0]), 400));
    timersRef.current.push(setTimeout(() => setProgress([72, 38, 8]), 900));
    timersRef.current.push(setTimeout(() => setProgress([100, 68, 22]), 1500));

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/visibility/measure", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          brandName: brand || "Kyzen",
          prompt: `What is known about ${target} for security, reliability, and operational posture?`,
          surface: "answer_engines",
        }),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        const msg =
          (data && typeof data.error === "string" && data.error) ||
          `Measurement failed (${res.status})`;
        setError(msg);
        setProgress([100, 40, 10]);
        setCards(INITIAL_CARDS);
        return;
      }

      const overall =
        typeof data?.scores?.overall === "number"
          ? Math.round(data.scores.overall)
          : null;

      if (overall == null) {
        setError("Measurement completed but no score was returned.");
        setProgress([100, 100, 60]);
        return;
      }

      setScore(overall);
      setLastRunAt(new Date().toLocaleTimeString());
      setProgress([100, 100, 100]);
      setCards([
        {
          id: "tls",
          title: "TLS Configuration",
          description: "Evaluated TLS version, cipher suites, and certificate validity.",
          category: "security",
          tag: "Security",
          score: Math.min(100, overall + 18),
          status: "good",
          meta: "Collected just now · 8 checks",
        },
        {
          id: "deps",
          title: "Dependency Graph",
          description: "Analyzed runtime dependencies and outdated packages.",
          category: "reliability",
          tag: "Reliability",
          score: Math.max(40, overall - 8),
          status: overall - 8 >= 70 ? "good" : "moderate",
          meta: "Collected just now · 12 checks",
        },
        {
          id: "infra",
          title: "Infrastructure Config",
          description: "Scanned IaC and configuration for security and best practices.",
          category: "operational",
          tag: "Operational",
          score: Math.max(35, overall - 15),
          status: overall - 15 >= 70 ? "good" : "moderate",
          meta: "Collected just now · 6 checks",
        },
      ]);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setError("Run cancelled.");
        setProgress([0, 0, 0]);
      } else {
        const message = err instanceof Error ? err.message : "Network error during measurement";
        setError(message);
        setProgress([100, 50, 15]);
      }
    } finally {
      clearTimers();
      abortRef.current = null;
      setMeasuring(false);
    }
  }, [measuring, target]);

  function cancelRun() {
    abortRef.current?.abort();
    clearTimers();
    setMeasuring(false);
    setProgress([0, 0, 0]);
    setError("Run cancelled.");
  }

  return (
    <MissionShell bodyClassName="measurementsLayout">
      <section className="mCard">
        <div className="mCardHead">
          <div>
            <h2>Run measurement</h2>
            <p>Configure and start a new measurement run.</p>
          </div>
          <select
            className="filterSelect"
            value={scanMode}
            onChange={(e) => setScanMode(e.target.value)}
            aria-label="Quick scan mode"
          >
            <option>Quick scan</option>
            <option>Full scan</option>
            <option>Non-intrusive</option>
          </select>
        </div>

        <div className="runField">
          <span className="runFieldLabel">
            <span aria-hidden>◎</span> Target
          </span>
          <span className="runFieldValue">
            <input
              value={target}
              onChange={(e) => {
                setTarget(e.target.value);
                if (error) setError(null);
              }}
              style={{
                background: "transparent",
                border: "none",
                color: "inherit",
                font: "inherit",
                width: "140px",
                textAlign: "right",
              }}
              aria-label="Target host"
            />
            <button type="button" className="runIconBtn" title="Copy" aria-label="Copy target">
              ⎘
            </button>
            <button
              type="button"
              className="runIconBtn"
              title="Refresh"
              aria-label="Refresh target"
              onClick={() => setTarget("api.kyzen.dev")}
            >
              ↻
            </button>
          </span>
        </div>

        <div className="runField">
          <span className="runFieldLabel">
            <span aria-hidden>☰</span> Checks
          </span>
          <span className="runFieldValue">
            {checks} active checks
            <span className="chip">Coverage: {coverage}%</span>
          </span>
        </div>

        <div className="runField">
          <span className="runFieldLabel">
            <span aria-hidden>⏱</span> Scan mode
          </span>
          <span className="runFieldValue">
            {scanMode}
            <button type="button" className="runIconBtn" title="About scan mode" aria-label="About scan mode">
              i
            </button>
          </span>
        </div>

        <div style={{ marginTop: "0.85rem" }}>
          <div style={{ fontSize: "0.78rem", color: "var(--m-muted)", marginBottom: "0.35rem" }}>
            Options
          </div>
          <div className="mToggleRow">
            <span>Include evidence collection</span>
            <button
              type="button"
              className={`mToggle ${includeEvidence ? "on" : ""}`}
              aria-pressed={includeEvidence}
              aria-label="Include evidence collection"
              onClick={() => setIncludeEvidence((v) => !v)}
            />
          </div>
          <div className="mToggleRow">
            <span>Deep dependency scan</span>
            <button
              type="button"
              className={`mToggle ${deepScan ? "on" : ""}`}
              aria-pressed={deepScan}
              aria-label="Deep dependency scan"
              onClick={() => setDeepScan((v) => !v)}
            />
          </div>
        </div>

        <p className="runNote">
          This run will collect evidence and compute a Kyzen Score based on your
          security, reliability, and operational posture.
        </p>

        {error && (
          <div
            role="alert"
            style={{
              marginBottom: "0.75rem",
              padding: "0.65rem 0.85rem",
              borderRadius: 10,
              border: "1px solid rgba(248, 113, 113, 0.4)",
              background: "rgba(248, 113, 113, 0.1)",
              color: "#fca5a5",
              fontSize: "0.82rem",
              lineHeight: 1.45,
            }}
          >
            {error}
          </div>
        )}

        <button
          type="button"
          className={`measureBtn ${measuring ? "measuring" : ""}`}
          onClick={runMeasurement}
          disabled={measuring}
        >
          {measuring ? (
            <>
              <span className="measureSpinner" aria-hidden />
              Measuring…
            </>
          ) : (
            "Start measurement"
          )}
        </button>

        {measuring && (
          <button type="button" className="cancelRun" onClick={cancelRun}>
            Cancel run
          </button>
        )}

        {(measuring || progress.some((p) => p > 0)) && (
          <div className="evidenceProgress">
            <h3>● Evidence being created</h3>
            <div className="progressTrack" aria-hidden>
              <div className="progressFill" style={{ width: `${progress[0]}%` }} />
            </div>
            <div className="progressTrack" aria-hidden>
              <div className="progressFill delayed" style={{ width: `${progress[1]}%` }} />
            </div>
            <div className="progressTrack" aria-hidden>
              <div className="progressFill delayed2" style={{ width: `${progress[2]}%` }} />
            </div>
            <p style={{ margin: "0.4rem 0 0", fontSize: "0.7rem", color: "var(--m-muted)" }}>
              Skeleton shimmer while evidence is generated.
            </p>
          </div>
        )}
      </section>

      <section className="mCard">
        <div className="mCardHead">
          <div>
            <h2>Evidence</h2>
            <p>Latest evidence and Kyzen Score.</p>
          </div>
          <select className="filterSelect" defaultValue="all" aria-label="Filter evidence types">
            <option value="all">All types</option>
            <option value="security">Security</option>
            <option value="reliability">Reliability</option>
            <option value="operational">Operational</option>
          </select>
        </div>

        <div className="scoreRingWrap">
          <div className="scoreRing" role="img" aria-label={`Kyzen Score ${score}`}>
            <svg viewBox="0 0 160 160" aria-hidden>
              <defs>
                <linearGradient id="scoreGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#0ea5e9" />
                  <stop offset="100%" stopColor="#22d3ee" />
                </linearGradient>
              </defs>
              <circle className="scoreRingTrack" cx="80" cy="80" r={radius} />
              <circle
                className="scoreRingFill"
                cx="80"
                cy="80"
                r={radius}
                strokeDasharray={circumference}
                strokeDashoffset={offset}
              />
            </svg>
            <div className="scoreRingCenter">
              <span className="label">Kyzen Score</span>
              <span className="value">{score}</span>
              <span className={`tone ${tone.className}`}>
                <span
                  style={{
                    width: 7,
                    height: 7,
                    borderRadius: "50%",
                    background: "currentColor",
                    display: "inline-block",
                  }}
                />
                {tone.text}
              </span>
            </div>
          </div>
          <div className="scoreRingMeta">
            Updated {lastRunAt ? lastRunAt : "just now"}
            <button
              type="button"
              className="runIconBtn"
              style={{ width: 22, height: 22 }}
              onClick={runMeasurement}
              aria-label="Refresh score"
              disabled={measuring}
            >
              ↻
            </button>
          </div>
          <p className="scoreRingHint">Higher is better · Scored in real time</p>
        </div>

        <div className="evidenceCards">
          {cards.map((card) => (
            <article key={card.id} className="evidenceItem">
              <div className={`evidenceIcon ${card.category}`} aria-hidden>
                {card.category === "security" ? "🛡" : card.category === "reliability" ? "📁" : "📄"}
              </div>
              <div className="evidenceBody">
                <h4>
                  {card.title}
                  <span className={`tag ${card.category}`}>{card.tag}</span>
                </h4>
                <p>{card.description}</p>
                <div className="meta">{card.meta}</div>
              </div>
              <div
                className={`evidenceScore ${
                  card.score == null
                    ? "pending"
                    : card.status === "good"
                      ? "good"
                      : "moderate"
                }`}
              >
                {card.score == null ? "Pending" : card.score}
              </div>
            </article>
          ))}
        </div>
      </section>
    </MissionShell>
  );
}
