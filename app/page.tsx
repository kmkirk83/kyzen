import Link from "next/link";
import "./marketing.css";
import { faqs } from "@/lib/marketing";
import { HeroGraphic } from "@/components/HeroGraphic";

export const metadata = { title: "Kyzen — GEO client reporting for agencies", description: "White-label AI citation tracking and reporting for agencies. Free citation audit." };

const CARDS = [
  { t: "Share of voice", d: "Your client vs every competitor, trended.", icon: <><circle cx="12" cy="12" r="9" /><path d="M12 3v9l6.5 4" /></> },
  { t: "Citation sources", d: "Domains AI cites. Your target list.", icon: <><path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1.5 1.5" /><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7L12.5 19" /></> },
  { t: "Competitor gaps", d: "Prompts they win. Ranked fix list.", icon: <><path d="M4 20V10M10 20V4M16 20v-8M22 20H2" /></> },
  { t: "White-label reports", d: "Your brand. Monthly proof.", icon: <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 8h8M8 12h8M8 16h5" /></> },
];

export default function Home() {
  return (
    <div className="dashRoot">
      <header className="dashTop"><div className="dashBrand"><span className="dashLogo">kyzen</span><span className="dashMeta">GEO reporting for agencies</span></div>
      <nav className="topLinks"><Link className="ix" href="/pricing">Pricing</Link><Link className="ix" href="/answers">Answers</Link><Link href="/onboarding" className="topCta ix">Free audit</Link></nav></header>
      <main className="mkt">
        <div className="heroSplit">
          <div>
            <span className="eyebrow">For founder-led SEO / GEO agencies</span>
            <h1>Your clients are losing citations to competitors in AI answers.</h1>
            <p className="sub">See who AI cites instead — then report the fix, under your brand.</p>
            <div className="heroActions">
              <Link href="/onboarding" className="btnPrimary ix">Run a free citation audit</Link>
              <Link href="/dashboard" className="btnGhost ix">See a sample report</Link>
            </div>
            <div className="engineChips" aria-label="Engines tracked">
              <span>Gemini</span><span>ChatGPT</span><span>Perplexity</span><span>Claude</span><span>Grok</span><span>Groq</span>
            </div>
            <div className="proofStrip"><span>5 workspaces · $149/mo</span><span>Live / sample labeled</span><span>Your brand</span></div>
          </div>
          <HeroGraphic />
        </div>
        <div className="mktGrid">
          {CARDS.map((c) => (
            <article key={c.t} className="mktCard iconCard">
              <div className="cardIcon" aria-hidden="true"><svg viewBox="0 0 24 24">{c.icon}</svg></div>
              <h3>{c.t}</h3><p>{c.d}</p>
            </article>
          ))}
        </div>
        <section className="reportMock" aria-label="Sample client report">
          <strong>Sample client report</strong> <em>(illustrative sample data — not a customer result)</em>
          <p>Share of voice — client vs top competitor</p><div className="bar"><i style={{ width: "34%" }} /></div>
          <p>Citation coverage across tracked prompts</p><div className="bar"><i style={{ width: "52%" }} /></div>
        </section>
        <h2>Proof, honestly</h2>
        <p className="sub">No logos or results we can&apos;t verify. Every metric labeled <strong>live</strong> or <strong>sample</strong>, with provider provenance.</p>
        <p className="sub"><Link href="/compare/peec">vs Peec</Link> · <Link href="/compare/otterly">vs Otterly</Link> · <Link href="/compare/profound">vs Profound</Link> · <Link href="/pricing">Pricing</Link></p>
        <h2>FAQ</h2>
        {faqs.map(([q, a]) => (
          <details key={q} className="faqItem"><summary>{q}</summary><p>{a}</p></details>
        ))}
        <div className="heroActions" style={{ marginTop: "2rem" }}><Link href="/onboarding" className="btnPrimary ix">Run a free citation audit</Link></div>
      </main>
    </div>
  );
}
