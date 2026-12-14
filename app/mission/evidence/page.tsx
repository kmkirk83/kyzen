"use client";

import Link from "next/link";
import { MissionShell } from "../components/MissionShell";

export default function EvidencePage() {
  return (
    <MissionShell>
      <section className="mCard" style={{ gridColumn: "1 / -1" }}>
        <div className="mCardHead">
          <div>
            <h2>Evidence</h2>
            <p>Browse all collected evidence across measurement runs.</p>
          </div>
          <Link href="/mission/measurements" className="filterSelect" style={{ textDecoration: "none" }}>
            Run measurement →
          </Link>
        </div>
        <p style={{ color: "var(--m-muted)", fontSize: "0.9rem", lineHeight: 1.5 }}>
          Evidence drill-down is available from the Measurements view after a run completes.
          Live runs persist to EvaluationRun when DATABASE_URL is configured.
        </p>
      </section>
    </MissionShell>
  );
}
