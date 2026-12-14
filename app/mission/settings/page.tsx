"use client";

import Link from "next/link";
import { MissionShell } from "../components/MissionShell";

export default function SettingsPage() {
  return (
    <MissionShell>
      <section className="mCard" style={{ gridColumn: "1 / -1" }}>
        <div className="mCardHead">
          <div>
            <h2>Settings</h2>
            <p>Workspace preferences and provider configuration.</p>
          </div>
        </div>
        <ul style={{ color: "var(--m-muted)", fontSize: "0.9rem", lineHeight: 1.7, paddingLeft: "1.1rem" }}>
          <li>
            Provider keys are configured via environment variables (OPENAI_API_KEY,
            ANTHROPIC_API_KEY). Check <Link href="/api/readiness">/api/readiness</Link>.
          </li>
          <li>
            <Link href="/dashboard">Classic dashboard</Link> remains available
          </li>
        </ul>
      </section>
    </MissionShell>
  );
}
