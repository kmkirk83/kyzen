export const SITE = "https://kyzen-demo.vercel.app";
export const tiers = [
  { name: "Free citation audit", price: "$0", per: "one audit", blurb: "Done for you — send a client domain, get a shareable report back.", cta: "Request free audit", href: "/onboarding", features: ["1 client domain", "10 category prompts", "Cited-or-not on measured engines (Gemini live today; others added as keys are configured — never simulated)", "Who AI cites instead", "5 fixes, tokenized shareable report link"] },
  { name: "Pilot", price: "$399", per: "30 days, done for you", blurb: "We set it up and run it with you — not self-serve software you configure alone.", cta: "Book the pilot", href: "/onboarding?plan=pilot", features: ["3 client workspaces set up for you", "Weekly tracking + refresh", "White-label report built for your first client review", "Competitor citation gaps + ranked fix list", "30-minute review call"] },
  { name: "Agency", price: "$149", per: "/mo, self-serve", blurb: "Self-serve software for agencies who run it themselves.", cta: "Start Agency", href: "/onboarding?plan=agency", features: ["5 client workspaces", "50 prompts each", "Daily runs", "White-label reports", "Prompt library"] },
  { name: "Agency Pro", price: "$349", per: "/mo, self-serve", blurb: "Self-serve, for larger client rosters.", cta: "Start Agency Pro", href: "/onboarding?plan=agency-pro", features: ["15 client workspaces", "150 prompts each", "Competitor gap alerts", "Technical-structure audit", "API access"] },
];
export const faqs = [
  ["What is Kyzen?", "Kyzen is GEO client reporting for agencies: it tracks whether AI answers cite your clients or their competitors, and turns that into white-label monthly reports."],
  ["Who is Kyzen for?", "Founder-led SEO/GEO agencies with 5–30 clients selling AI-search retainers who need proof-of-work reporting."],
  ["How much does Kyzen cost?", "Free citation audit; $399 30-day done-for-you pilot (we set up 3 client workspaces, weekly refresh, white-label report, 30-minute review call); Agency $149/mo self-serve for 5 client workspaces; Agency Pro $349/mo for 15; additional workspaces $25/mo."],
  ["Why is the pilot more than Agency?", "Agency is self-serve software. The pilot is done for you: workspace setup, weekly refresh, a client-ready white-label report, and a review call — you pay for the outcome, not just the tool."],
  ["Which AI engines are measured?", "Gemini is measured live today. ChatGPT, Perplexity, Claude, Grok, and Groq slots exist and show as not_configured until keys are added — unconfigured engines are never simulated or implied live."],
  ["Is the data live or sample?", "Every run is labeled live or sample/mock with provider provenance. We never present sample data as results."],
  ["How is Kyzen different from Peec or Otterly?", "They track brands; Kyzen is built per-client-workspace for agencies — white-label reporting and citation-gap fix lists, priced per client."],
];
export const competitors: Record<string, { name: string; price: string; best: string; gap: string }> = {
  profound: { name: "Profound", price: "Enterprise quote-only (~$36k/yr median; ~$399/client workspace)", best: "Enterprise AI marketing platform, research, 11 engines", gap: "Priced out small agencies; sales-call only, no trial" },
  peec: { name: "Peec AI", price: "$95–$495 brands; $245–$795 agencies", best: "Best self-serve AI search analytics, public pricing, free trial", gap: "Brand-centric; weak white-label client reporting, no fix workflow" },
  otterly: { name: "Otterly.AI", price: "$29–$489 credit-based", best: "Cheapest tracking, 7-day no-card trial", gap: "Tracking only; no client-ready reports or actions" },
};
