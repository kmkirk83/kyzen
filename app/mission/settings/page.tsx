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
            <p>Workspace, providers, and integration preferences.</p>
          </div>
        </div>
        <ul style={{ color: "var(--m-muted)", fontSize: "0.9rem", lineHeight: 1.7 }}>
          <li>Provider keys: configure OPENAI_API_KEY / ANTHROPIC_API_KEY in environment</li>
          <li>
            <Link href="/onboarding">Onboarding wizard</Link> for organization setup
          </li>
          <li>
            <Link href="/dashboard">Classic dashboard</Link> remains available
          </li>
        </ul>
      </section>
    </MissionShell>
  );
}
