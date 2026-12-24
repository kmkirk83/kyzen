export const SITE = "https://kyzen-demo.vercel.app";
export const tiers = [
  { name: "Free citation audit", price: "$0", per: "one audit", features: ["1 client domain", "10 category prompts", "Cited-or-not per engine", "Who AI cites instead", "5 fixes, shareable report"] },
  { name: "Pilot", price: "$399", per: "30 days", features: ["3 client workspaces", "Weekly tracking", "White-label report", "Competitor citation gaps"] },
  { name: "Agency", price: "$149", per: "/mo", features: ["5 client workspaces", "50 prompts each", "Daily runs", "White-label reports", "Prompt library"] },
  { name: "Agency Pro", price: "$349", per: "/mo", features: ["15 client workspaces", "150 prompts each", "Competitor gap alerts", "Technical-structure audit", "API access"] },
];
export const faqs = [
  ["What is Kyzen?", "Kyzen is GEO client reporting for agencies: it tracks whether AI answers cite your clients or their competitors, and turns that into white-label monthly reports."],
  ["Who is Kyzen for?", "Founder-led SEO/GEO agencies with 5–30 clients selling AI-search retainers who need proof-of-work reporting."],
  ["How much does Kyzen cost?", "Free citation audit; $399 30-day pilot; Agency $149/mo for 5 client workspaces; Agency Pro $349/mo for 15; additional workspaces $25/mo."],
  ["Is the data live or sample?", "Every run is labeled live or sample/mock with provider provenance. We never present sample data as results."],
  ["How is Kyzen different from Peec or Otterly?", "They track brands; Kyzen is built per-client-workspace for agencies — white-label reporting and citation-gap fix lists, priced per client."],
];
export const competitors: Record<string, { name: string; price: string; best: string; gap: string }> = {
  profound: { name: "Profound", price: "Enterprise quote-only (~$36k/yr median; ~$399/client workspace)", best: "Enterprise AI marketing platform, research, 11 engines", gap: "Priced out small agencies; sales-call only, no trial" },
  peec: { name: "Peec AI", price: "$95–$495 brands; $245–$795 agencies", best: "Best self-serve AI search analytics, public pricing, free trial", gap: "Brand-centric; weak white-label client reporting, no fix workflow" },
  otterly: { name: "Otterly.AI", price: "$29–$489 credit-based", best: "Cheapest tracking, 7-day no-card trial", gap: "Tracking only; no client-ready reports or actions" },
};
