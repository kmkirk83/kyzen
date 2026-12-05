"use client";

import { MissionShell } from "../components/MissionShell";

export default function PoliciesPage() {
  return (
    <MissionShell>
      <section className="mCard" style={{ gridColumn: "1 / -1" }}>
        <div className="mCardHead">
          <div>
            <h2>Policies</h2>
            <p>Policy packs and control mappings for measurement runs.</p>
          </div>
        </div>
        <p style={{ color: "var(--m-muted)", fontSize: "0.9rem" }}>
          Policy configuration is a future surface. Current measurement uses the
          visibility scoring model (coverage / trust / sentiment).
        </p>
      </section>
    </MissionShell>
  );
}
