"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

type ReadinessCheck = {
  name: string;
  configured: boolean;
  status?: "ready" | "configured-unverified" | "optional";
  description: string;
};

type ReadinessPayload = {
  service?: string;
  version?: string;
  readiness?: {
    validEnvironmentShape: boolean;
    configuredChecks: number;
    totalChecks: number;
    checks: ReadinessCheck[];
    liveMeasurement?: {
      ready: boolean;
      configured?: boolean;
      openaiConfigured: boolean;
      anthropicConfigured: boolean;
    };
  };
};

type OrgForm = {
  name: string;
  slug: string;
  ownerEmail: string;
};

const STEPS = [
  { id: "welcome", label: "Welcome" },
  { id: "environment", label: "Environment" },
  { id: "organization", label: "Organization" },
  { id: "measure", label: "Measure" },
  { id: "complete", label: "Ready" },
] as const;

const STORAGE_KEY = "kyzen-onboarding-draft";

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

function checkTone(check: ReadinessCheck) {
  return check.status === "ready" || (!check.status && check.configured)
    ? "tone-good"
    : "tone-mid";
}

function checkLabel(check: ReadinessCheck) {
  if (check.status === "configured-unverified") return "Configured · unverified";
  if (check.status === "ready" || (!check.status && check.configured)) return "Ready";
  return "Optional";
}

export default function OnboardingPage() {
  const [step, setStep] = useState(0);
  const [readiness, setReadiness] = useState<ReadinessPayload | null>(null);
  const [readinessError, setReadinessError] = useState<string | null>(null);
  const [loadingReadiness, setLoadingReadiness] = useState(false);
  const [org, setOrg] = useState<OrgForm>({ name: "", slug: "", ownerEmail: "" });
  const [orgMessage, setOrgMessage] = useState<string | null>(null);
  const [orgPersisted, setOrgPersisted] = useState(false);
  const [submittingOrg, setSubmittingOrg] = useState(false);
  const [brandName, setBrandName] = useState("");
  const [prompts, setPrompts] = useState("What is this brand known for?\nBest alternatives to this product");
  const [measuring, setMeasuring] = useState(false);
  const [measureMessage, setMeasureMessage] = useState<string | null>(null);
  const [measureCount, setMeasureCount] = useState(0);

  // Intentional post-mount hydration from browser-only localStorage.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        step?: number;
        org?: OrgForm;
        orgPersisted?: boolean;
        brandName?: string;
        prompts?: string;
      };
      if (parsed.org) setOrg(parsed.org);
      if (typeof parsed.step === "number") setStep(Math.min(parsed.step, STEPS.length - 1));
      if (parsed.orgPersisted) setOrgPersisted(true);
      if (parsed.brandName) setBrandName(parsed.brandName);
      if (parsed.prompts) setPrompts(parsed.prompts);
    } catch {
      // ignore corrupt draft
    }
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ step, org, orgPersisted, brandName, prompts }),
      );
    } catch {
      // storage may be unavailable
    }
  }, [step, org, orgPersisted, brandName, prompts]);

  const loadReadiness = useCallback(async () => {
    setLoadingReadiness(true);
    setReadinessError(null);
    try {
      const res = await fetch("/api/readiness", { cache: "no-store" });
      if (!res.ok) throw new Error(`Readiness returned ${res.status}`);
      const data = (await res.json()) as ReadinessPayload;
      setReadiness(data);
    } catch (err) {
      setReadinessError(err instanceof Error ? err.message : "Unable to load readiness");
    } finally {
      setLoadingReadiness(false);
    }
  }, []);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (step === 1) void loadReadiness();
  }, [step, loadReadiness]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const checks = readiness?.readiness?.checks ?? [];
  const configuredCount = readiness?.readiness?.configuredChecks ?? 0;
  const totalChecks = readiness?.readiness?.totalChecks ?? 0;
  const liveReady =
    readiness?.readiness?.liveMeasurement?.configured ??
    readiness?.readiness?.liveMeasurement?.ready ??
    false;

  const orgValid = useMemo(() => {
    return (
      org.name.trim().length >= 2 &&
      org.slug.trim().length >= 2 &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(org.ownerEmail.trim())
    );
  }, [org]);

  async function submitOrganization() {
    if (!orgValid) return;
    setSubmittingOrg(true);
    setOrgMessage(null);
    try {
      const res = await fetch("/api/onboarding/create-org", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: org.name.trim(),
          slug: org.slug.trim(),
          ownerEmail: org.ownerEmail.trim(),
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        mode?: "persisted" | "resumed" | "draft";
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || `Request failed (${res.status})`);
      }
      setOrgPersisted(data.mode === "persisted" || data.mode === "resumed");
      setOrgMessage(
        data.message ||
          (data.mode === "persisted"
            ? "Organization created in the database."
            : "Draft saved. Connect DATABASE_URL to persist tenants."),
      );
      setStep(3);
    } catch (err) {
      setOrgMessage(err instanceof Error ? err.message : "Unable to create organization");
    } finally {
      setSubmittingOrg(false);
    }
  }

  async function runBatchMeasure() {
    const name = brandName.trim();
    const promptList = prompts.split("\n").map((p) => p.trim()).filter(Boolean);
    if (!name || promptList.length === 0) {
      setMeasureMessage("Brand name and at least one prompt required.");
      return;
    }
    setMeasuring(true);
    setMeasureMessage(null);
    try {
      const res = await fetch("/api/visibility/measure/batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brandName: name, prompts: promptList }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Measure failed (${res.status})`);
      setMeasureCount(data.count || promptList.length);
      setMeasureMessage(
        `Created ${data.count || promptList.length} measurement run(s). Open dashboard Evidence to view (live when provider keys are configured).`,
      );
      setStep(4);
    } catch (err) {
      setMeasureMessage(err instanceof Error ? err.message : "Unable to run measurements");
    } finally {
      setMeasuring(false);
    }
  }

  return (
    <>
      <section className="plane plane-raised heroPlane hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
        <span className="eyebrow hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">Customer onboarding</span>
        <h1 className="marketingTitle hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">Set up your workspace</h1>
        <p className="lede hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
          Guided GUI setup for your multi-tenant AI visibility instance. No terminal commands
          required. Progress is saved in this browser so you can pause and resume.
        </p>

        <ol className="onboardProgress hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" aria-label="Onboarding progress">
          {STEPS.map((s, index) => (
            <li
              key={s.id}
              className={`ix ${
                index === step ? "active" : index < step ? "done" : undefined
              } hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60`}
            >
              <span className="onboardStepIndex hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">{index + 1}</span>
              <span>{s.label}</span>
            </li>
          ))}
        </ol>
      </section>

      {step === 0 && (
        <section className="plane improveSection hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
          <h2>Welcome</h2>
          <p className="improveWhy hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
            After repository transfer, this wizard walks you through environment readiness,
            the first organization, brand prompts, and a batch measurement that appears in dashboard Evidence.
          </p>
          <ul className="checklist hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
            <li>Environment checks use the existing readiness API.</li>
            <li>Organization details can be drafted without CLI.</li>
            <li>Batch measure writes runs visible on /dashboard Evidence.</li>
          </ul>
          <div className="heroActions hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
            <button type="button" className="btnPrimary ix hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" onClick={() => setStep(1)}>
              Start environment check
            </button>
            <Link href="/dashboard" className="btnGhost ix hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
              Open dashboard
            </Link>
          </div>
        </section>
      )}

      {step === 1 && (
        <section className="plane improveSection hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
          <h2>1. Environment check</h2>
          <p className="improveWhy hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
            Live status from <code>GET /api/readiness</code>. Missing items are optional for
            sample-data evaluation; they become required for production tenants.
            {liveReady
              ? " A provider key is configured, but live measurement is only proven by a successful live run — failed calls fall back to mock."
              : " No provider keys detected — measurements will use the mock provider until keys are added."}
          </p>

          <div className="heroActions hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" style={{ marginBottom: "1rem" }}>
            <button
              type="button"
              className="btnGhost ix hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
              onClick={() => void loadReadiness()}
              disabled={loadingReadiness}
            >
              {loadingReadiness ? "Checking\u2026" : "Re-run check"}
            </button>
          </div>

          {readinessError && (
            <p className="tone-low hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" role="alert">
              {readinessError}
            </p>
          )}

          {!readinessError && (
            <p className="improveWhy hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
              Configured checks:{" "}
              <strong>
                {configuredCount}/{totalChecks || "\u2014"}
              </strong>
              {readiness?.readiness?.validEnvironmentShape === false && (
                <> \u00b7 Environment shape has validation issues.</>
              )}
            </p>
          )}

          <ul className="surfaceGrid hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" style={{ listStyle: "none", padding: 0, marginTop: "1rem" }}>
            {checks.map((check) => (
              <li key={check.name} className="surfaceCard hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
                <header>
                  <h3>{check.name}</h3>
                  <span className={`ix surfaceScore checkStatus ${checkTone(check)} hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60`}>
                    {checkLabel(check)}
                  </span>
                </header>
                <p className="improveWhy hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" style={{ margin: 0 }}>
                  {check.description}
                </p>
              </li>
            ))}
          </ul>

          <div className="heroActions hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
            <button type="button" className="btnGhost ix hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" onClick={() => setStep(0)}>
              Back
            </button>
            <button type="button" className="btnPrimary ix hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" onClick={() => setStep(2)}>
              Continue to organization
            </button>
          </div>
        </section>
      )}

      {step === 2 && (
        <section className="plane improveSection hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
          <h2>2. Create organization</h2>
          <p className="improveWhy hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
            Define the first tenant. If <code>DATABASE_URL</code> is configured, the API will
            persist Organization + OWNER membership. Otherwise a browser draft is stored and you
            can continue with sample data.
          </p>

          <div className="onboardForm hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
            <label>
              Organization name
              <input aria-label="Input field"
                type="text"
                value={org.name}
                onChange={(e) => {
                  const name = e.target.value;
                  setOrg((prev) => ({
                    ...prev,
                    name,
                    slug: prev.slug && prev.slug !== slugify(prev.name) ? prev.slug : slugify(name),
                  }));
                }}
                placeholder="Acme Visibility"
                autoComplete="organization"
              />
            </label>
            <label>
              URL slug
              <input aria-label="Input field"
                type="text"
                value={org.slug}
                onChange={(e) => setOrg((prev) => ({ ...prev, slug: slugify(e.target.value) }))}
                placeholder="acme-visibility"
              />
            </label>
            <label>
              Owner email
              <input aria-label="Input field"
                type="email"
                value={org.ownerEmail}
                onChange={(e) => setOrg((prev) => ({ ...prev, ownerEmail: e.target.value }))}
                placeholder="owner@example.com"
                autoComplete="email"
              />
            </label>
          </div>

          {orgMessage && (
            <p className={orgPersisted ? "tone-good" : "tone-mid"} role="status">
              {orgMessage}
            </p>
          )}

          <div className="heroActions hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
            <button type="button" className="btnGhost ix hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" onClick={() => setStep(1)}>
              Back
            </button>
            <button
              type="button"
              className="btnPrimary ix hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
              disabled={!orgValid || submittingOrg}
              onClick={() => void submitOrganization()}
            >
              {submittingOrg ? "Saving\u2026" : "Save organization"}
            </button>
            {orgPersisted && (
              <button
                type="button"
                className="btnGhost ix hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
                onClick={() => setStep(3)}
              >
                Continue to Measure
              </button>
            )}
          </div>
          {orgPersisted && (
            <p className="improveWhy hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
              This browser already saved an organization. Saving again resumes it when your
              session belongs to that workspace; otherwise continue to Measure.
            </p>
          )}
        </section>
      )}

      {step === 3 && (
        <section className="plane improveSection hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
          <h2>3. Brand and batch measure</h2>
          <p className="improveWhy hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
            Enter a brand and one or more prompts (one per line). This calls{" "}
            <code>POST /api/visibility/measure/batch</code>. When{" "}
            <code>OPENAI_API_KEY</code> or <code>ANTHROPIC_API_KEY</code> is configured, live
            provider responses are used and persisted; otherwise the deterministic mock provider
            is used. Runs appear under Evidence on the dashboard with structured mention evidence.
          </p>
          <div className="onboardForm hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
            <label>
              Brand name
              <input aria-label="Input field"
                type="text"
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                placeholder="Acme Corp"
              />
            </label>
            <label>
              Prompts (one per line)
              <textarea
                value={prompts}
                onChange={(e) => setPrompts(e.target.value)}
                rows={4}
                placeholder="What is Acme known for?\nTop competitors of Acme"
              />
            </label>
          </div>
          {measureMessage && (
            <p className={measureCount > 0 ? "tone-good" : "tone-mid"} role="status">
              {measureMessage}
            </p>
          )}
          <div className="heroActions hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
            <button type="button" className="btnGhost ix hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" onClick={() => setStep(2)}>
              Back
            </button>
            <button
              type="button"
              className="btnPrimary ix hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
              disabled={measuring || !brandName.trim()}
              onClick={() => void runBatchMeasure()}
            >
              {measuring ? "Measuring\u2026" : "Run batch measure"}
            </button>
          </div>
        </section>
      )}

      {step === 4 && (
        <section className="plane improveSection hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
          <h2>Setup ready</h2>
          <p className="improveWhy hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
            {measureCount > 0
              ? `Batch complete: ${measureCount} run(s) created. Open the dashboard Evidence panel to review.`
              : orgPersisted
                ? "Your organization is stored. Open the dashboard to continue."
                : "Draft organization is saved in this browser. Connect PostgreSQL and re-run when ready for live data."}
          </p>
          <ul className="checklist hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
            <li>
              Organization: <strong>{org.name || "\u2014"}</strong> ({org.slug || "\u2014"})
            </li>
            <li>
              Owner: <strong>{org.ownerEmail || "\u2014"}</strong>
            </li>
            <li>
              Mode: <strong>{orgPersisted ? "Persisted" : "Draft / sample"}</strong>
            </li>
            {measureCount > 0 && <li>Measurements: <strong>{measureCount}</strong></li>}
          </ul>
          <div className="heroActions hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
            <Link href="/dashboard" className="btnPrimary ix hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
              Open dashboard Evidence
            </Link>
            <button type="button" className="btnGhost ix hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" onClick={() => setStep(3)}>
              Edit brand / re-measure
            </button>
            <Link href="/start" className="btnGhost ix hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
              Evaluation guide
            </Link>
          </div>
        </section>
      )}
    </>
  );
}
