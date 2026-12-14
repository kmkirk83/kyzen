"use client";

import { MissionShell } from "../components/MissionShell";

export default function InsightsPage() {
  return (
    <MissionShell>
      <section className="mCard" style={{ gridColumn: "1 / -1" }}>
        <div className="mCardHead">
          <div>
            <h2>Insights</h2>
            <p>Trends and recommended actions derived from evidence.</p>
          </div>
        </div>
        <p style={{ color: "var(--m-muted)", fontSize: "0.9rem" }}>
          Insights will surface Action Center items once that module is implemented.
          See the classic dashboard for current recommended improvements.
        </p>
      </section>
    </MissionShell>
  );
}
