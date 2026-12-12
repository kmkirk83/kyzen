"use client";

import { useState } from "react";
import Link from "next/link";
import { MissionShell } from "./components/MissionShell";

const RECENT = [
  {
    id: "1",
    title: "AWS IAM Policy Review",
    status: "passed" as const,
    statusLabel: "PASSED",
    sub: "Run #24 · 2m ago",
    detail: "Evidence validated 18 controls",
  },
  {
    id: "2",
    title: "S3 Bucket Configuration",
    status: "warn" as const,
    statusLabel: "WARN",
    sub: "Run #24 · 5s ago",
    detail: "3 warnings require attention",
  },
  {
    id: "3",
    title: "Azure Policy Assignment",
    status: "info" as const,
    statusLabel: "INFO",
    sub: "Run #23 · 18m",
    detail: "12 controls checked",
  },
];

export default function MissionOverviewPage() {
  const [liveUpdates, setLiveUpdates] = useState(true);
  const [showToast, setShowToast] = useState(true);

  return (
    <MissionShell>
      <div style={{ gridColumn: "1 / -1" }}>
        {showToast && (
          <div className="toastBanner">
            <span aria-hidden>✓</span>
            2 runs created · Evidence updated
            <button
              type="button"
              onClick={() => setShowToast(false)}
              style={{
                marginLeft: "0.5rem",
                background: "transparent",
                border: "none",
                color: "inherit",
                cursor: "pointer",
                fontSize: "1rem",
              }}
              aria-label="Dismiss"
            >
              ×
            </button>
          </div>
        )}

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "0.75rem",
            marginBottom: "1rem",
          }}
        >
          <div>
            <h1 style={{ margin: 0, fontSize: "1.35rem", fontWeight: 650 }}>
              Overview
            </h1>
            <p style={{ margin: "0.25rem 0 0", color: "var(--m-muted)", fontSize: "0.85rem" }}>
              Real-time compliance posture and evidence health
            </p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
            <span style={{ fontSize: "0.8rem", color: "var(--m-muted)" }}>Live updates</span>
            <button
              type="button"
              className={`mToggle ${liveUpdates ? "on" : ""}`}
              aria-pressed={liveUpdates}
              aria-label="Live updates"
              onClick={() => setLiveUpdates((v) => !v)}
            />
          </div>
        </div>

        <h2 className="sectionTitle">Compliance Posture</h2>
        <div className="overviewGrid">
          <div className="metricCard">
            <div className="mLabel">◎ Coverage</div>
            <div className="mValue">68%</div>
            <div className="mSub">136 / 200 controls covered</div>
            <div className="mBar">
              <span style={{ width: "68%" }} />
            </div>
          </div>
          <div className="metricCard">
            <div className="mLabel">🛡 Score</div>
            <div className="mValue" style={{ color: "var(--m-good)" }}>
              82
            </div>
            <div className="mSub">Strong ↑ · +6 pts from last run</div>
            <div className="mBar">
              <span style={{ width: "82%", background: "linear-gradient(90deg,#059669,#34d399)" }} />
            </div>
          </div>
          <div className="metricCard">
            <div className="mLabel">▦ Evidence</div>
            <div className="mValue">312</div>
            <div className="mSub">Updated just now · 28 new this run</div>
            <div className="mBar">
              <span style={{ width: "78%" }} />
            </div>
          </div>
          <div className="metricCard">
            <div className="mLabel">🛡 Reliability</div>
            <div className="mValue" style={{ color: "var(--m-good)" }}>
              94%
            </div>
            <div className="mSub">High confidence · ↑ 3% from last run</div>
            <div className="mBar">
              <span style={{ width: "94%", background: "linear-gradient(90deg,#059669,#34d399)" }} />
            </div>
          </div>
        </div>

        <h2 className="sectionTitle">Recent Evidence</h2>
        <p style={{ margin: "-0.35rem 0 0.75rem", fontSize: "0.78rem", color: "var(--m-muted)" }}>
          Latest evidence from runs · Hover cards for details
        </p>
        <div className="recentList">
          {RECENT.map((item) => (
            <article key={item.id} className="recentCard">
              <span className={`status ${item.status}`}>{item.statusLabel}</span>
              <h4>{item.title}</h4>
              <p className="sub">{item.sub}</p>
              <p className="sub" style={{ marginTop: "0.45rem" }}>
                {item.detail} →
              </p>
            </article>
          ))}
        </div>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "0.85rem",
            marginTop: "1.5rem",
            alignItems: "center",
          }}
        >
          <span className="demoModePill">
            <span className="pulse" aria-hidden />
            DEMO MODE · Data resets daily
          </span>
          <div
            className="mCard"
            style={{ padding: "0.75rem 1rem", display: "flex", alignItems: "center", gap: "0.65rem" }}
          >
            <span style={{ fontSize: "1.25rem" }} aria-hidden>
              🛡
            </span>
            <div>
              <strong style={{ fontSize: "0.85rem" }}>Mock Badge</strong>
              <p style={{ margin: 0, fontSize: "0.72rem", color: "var(--m-muted)" }}>
                Showcases animated badge pulse
              </p>
            </div>
          </div>
          <div
            style={{
              marginLeft: "auto",
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              padding: "0.55rem 0.85rem",
              borderRadius: 12,
              border: "1px solid rgba(34,211,238,0.3)",
              background: "var(--m-accent-dim)",
            }}
          >
            <span style={{ fontSize: "1.1rem" }} aria-hidden>
              🛡
            </span>
            <div>
              <div style={{ fontSize: "0.78rem", fontWeight: 600 }}>KYZEN COMPLIANCE</div>
              <div style={{ fontSize: "0.7rem", color: "var(--m-accent)" }}>
                Mock Achieved <span className="tag operational">DEMO</span>
              </div>
            </div>
          </div>
        </div>

        <p style={{ marginTop: "1.5rem", fontSize: "0.8rem", color: "var(--m-muted)" }}>
          <Link href="/mission/measurements">Open Measurements →</Link>
          {" · "}
          <Link href="/dashboard">Classic dashboard →</Link>
        </p>
      </div>
    </MissionShell>
  );
}
