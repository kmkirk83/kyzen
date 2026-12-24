import { NextRequest, NextResponse } from "next/server";
import { denyIfCannotWrite, resolveRequestTenant } from "@/lib/auth-tenant";

/** Scrunch-style GEO asset audit: llms.txt, robots, schema, sitemap.
 *  SSRF-guarded: https only, no private/loopback hosts, short timeout. */
function safeUrl(raw: string): URL | null {
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:") return null;
    const host = url.hostname.toLowerCase();
    if (
      host === "localhost" || host.endsWith(".local") || host.endsWith(".internal") ||
      /^(127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host) ||
      host === "::1"
    ) return null;
    return url;
  } catch { return null; }
}

async function probe(url: string): Promise<{ ok: boolean; status: number | null; body: string }> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000), redirect: "follow" });
    const body = res.ok ? (await res.text()).slice(0, 20000) : "";
    return { ok: res.ok, status: res.status, body };
  } catch { return { ok: false, status: null, body: "" }; }
}

export async function POST(request: NextRequest) {
  const tenant = await resolveRequestTenant(request);
  const denied = denyIfCannotWrite(tenant);
  if (denied) return denied;
  let body: { url?: string };
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const target = typeof body.url === "string" ? safeUrl(body.url.trim()) : null;
  if (!target) {
    return NextResponse.json(
      { error: "Provide a public https URL" }, { status: 400 },
    );
  }
  const origin = target.origin;
  const [llms, robots, home, sitemap] = await Promise.all([
    probe(`${origin}/llms.txt`),
    probe(`${origin}/robots.txt`),
    probe(origin),
    probe(`${origin}/sitemap.xml`),
  ]);
  const checks = [
    { key: "llms_txt", label: "llms.txt present", pass: llms.ok && llms.body.length > 20, detail: llms.ok ? `${llms.body.length} chars` : `HTTP ${llms.status ?? "unreachable"}` },
    { key: "robots", label: "robots.txt present", pass: robots.ok, detail: robots.ok ? (robots.body.toLowerCase().includes("gptbot") ? "mentions GPTBot" : "no AI-crawler rules found") : `HTTP ${robots.status ?? "unreachable"}` },
    { key: "schema", label: "JSON-LD schema on homepage", pass: home.body.includes("application/ld+json"), detail: home.body.includes("application/ld+json") ? "found" : "not found" },
    { key: "sitemap", label: "sitemap.xml present", pass: sitemap.ok, detail: sitemap.ok ? "found" : `HTTP ${sitemap.status ?? "unreachable"}` },
    { key: "https", label: "HTTPS", pass: true, detail: origin },
  ];
  const score = Math.round((checks.filter((c) => c.pass).length / checks.length) * 100);
  return NextResponse.json({ url: origin, score, checks, basis: "actual fetch" });
}
