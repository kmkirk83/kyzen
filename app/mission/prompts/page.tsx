"use client";

import { useCallback, useEffect, useState } from "react";
import { MissionShell } from "../components/MissionShell";

type Prompt = { id: string; text: string; surface: string; createdAt: string };

const SURFACES = [
  { value: "answer_engines", label: "Answer engines" },
  { value: "assistants", label: "AI assistants" },
  { value: "search_overviews", label: "Search overviews" },
];

export default function PromptTrackingPage() {
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [brandName, setBrandName] = useState("");
  const [promptText, setPromptText] = useState("");
  const [surface, setSurface] = useState("answer_engines");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [runningId, setRunningId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<{ prompt: string; score: number | null; provider: string } | null>(null);

  const loadPrompts = useCallback(async () => {
    try {
      const response = await fetch("/api/visibility/prompts");
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Unable to load saved prompts.");
      setPrompts(Array.isArray(data.prompts) ? data.prompts : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load saved prompts.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadPrompts(); }, [loadPrompts]);

  async function savePrompt(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true); setError(null); setNotice(null);
    try {
      const response = await fetch("/api/visibility/prompts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: promptText, surface }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not save prompt.");
      setPromptText("");
      setNotice("Prompt saved to this workspace.");
      await loadPrompts();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save prompt.");
    } finally { setSaving(false); }
  }

  async function measurePrompt(prompt: Prompt) {
    if (!brandName.trim()) { setError("Enter your brand name before measuring a prompt."); return; }
    setRunningId(prompt.id); setError(null); setNotice(null); setLastResult(null);
    try {
      const response = await fetch("/api/visibility/measure", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brandName: brandName.trim(), prompt: prompt.text, surface: prompt.surface, trackGeoRanks: true }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Measurement failed.");
      setLastResult({ prompt: prompt.text, score: typeof data?.scores?.overall === "number" ? data.scores.overall : null, provider: data?.response?.provider ?? "provider unavailable" });
      setNotice("Measurement completed and saved to workspace evidence.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Measurement failed.");
    } finally { setRunningId(null); }
  }

  async function archivePrompt(id: string) {
    setError(null);
    try {
      const response = await fetch("/api/visibility/prompts?id=" + encodeURIComponent(id), { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not archive prompt.");
      setPrompts((current) => current.filter((prompt) => prompt.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not archive prompt.");
    }
  }

  return (
    <MissionShell bodyClassName="promptTrackingLayout">
      <section className="mCard promptComposer">
        <div className="mCardHead"><div><h2>Prompt Tracking</h2><p>Save the questions that matter to your brand and measure them across AI answer surfaces.</p></div><span className="promptCount">{prompts.length} active prompts</span></div>
        <form onSubmit={savePrompt} className="promptForm">
          <label>Brand to measure<input value={brandName} onChange={(event) => setBrandName(event.target.value)} placeholder="Your brand name" /></label>
          <label>AI prompt<textarea value={promptText} onChange={(event) => setPromptText(event.target.value)} required maxLength={2000} rows={3} placeholder="e.g. What are the best providers of [category] for [audience]?" /></label>
          <label>Answer surface<select value={surface} onChange={(event) => setSurface(event.target.value)}>{SURFACES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
          <button type="submit" disabled={saving || !promptText.trim()}>{saving ? "Saving…" : "Save prompt"}</button>
        </form>
        {error && <p className="promptMessage isError" role="alert">{error}</p>}
        {notice && <p className="promptMessage" role="status">{notice}</p>}
        {lastResult && <div className="promptResult"><strong>Latest measurement</strong><span>{lastResult.prompt}</span><b>{lastResult.score === null ? "Score unavailable" : lastResult.score.toFixed(1) + " / 100"}</b><small>Provider: {lastResult.provider}</small></div>}
      </section>

      <section className="mCard">
        <div className="mCardHead"><div><h2>Tracked prompts</h2><p>Run a fresh measurement or archive prompts you no longer track.</p></div><button type="button" className="filterSelect" onClick={() => { setLoading(true); void loadPrompts(); }}>Refresh</button></div>
        {!brandName.trim() && <p className="promptHint">Enter your brand name above before running measurements.</p>}
        {loading ? <p className="promptHint">Loading saved prompts…</p> : prompts.length ? (
          <div className="trackedPromptList">{prompts.map((prompt) => (
            <article className="trackedPrompt" key={prompt.id}>
              <div><span className="promptSurface">{SURFACES.find((item) => item.value === prompt.surface)?.label ?? prompt.surface}</span><p>{prompt.text}</p><small>Saved {new Date(prompt.createdAt).toLocaleDateString()}</small></div>
              <div className="trackedPromptActions"><button type="button" onClick={() => void measurePrompt(prompt)} disabled={Boolean(runningId)}>{runningId === prompt.id ? "Measuring…" : "Measure now"}</button><button type="button" className="promptArchive" onClick={() => void archivePrompt(prompt.id)} disabled={Boolean(runningId)}>Archive</button></div>
            </article>
          ))}</div>
        ) : <div className="promptEmpty"><strong>No tracked prompts yet</strong><span>Save a prompt above to start building your measurement history.</span></div>}
      </section>
    </MissionShell>
  );
}
