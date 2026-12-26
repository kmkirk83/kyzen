import Link from "next/link";
import "../marketing.css";
import { competitors } from "@/lib/marketing";

export const metadata = { title: "Kyzen comparisons", description: "Honest comparisons: Kyzen vs Peec, Otterly, and Profound for agency GEO reporting." };

export default function CompareIndex() {
  return (
    <div className="dashRoot">
      <header className="dashTop"><div className="dashBrand"><span className="dashLogo">kyzen</span><span className="dashMeta">GEO reporting for agencies</span></div>
      <nav className="topLinks"><Link className="ix" href="/">Home</Link><Link className="ix" href="/pricing">Pricing</Link><Link href="/onboarding" className="topCta ix">Free audit</Link></nav></header>
      <main className="mkt">
        <span className="eyebrow">Comparisons</span>
        <h1>Kyzen vs the trackers</h1>
        <p className="sub">Honest comparisons, updated 2026-12-23. These are strong products; Kyzen is built for a narrower job: white-label GEO reporting per client workspace for small agencies. Measured live today: Gemini only — other engines not_configured, never simulated.</p>
        <div className="mktGrid">
          {Object.entries(competitors).map(([slug, c]) => (
            <article key={slug} className="mktCard">
              <h2>Kyzen vs {c.name}</h2>
              <p><strong>{c.name} pricing:</strong> {c.price}</p>
              <p><strong>Best at:</strong> {c.best}</p>
              <p><strong>Gap for agencies:</strong> {c.gap}</p>
              <Link href={`/compare/${slug}`} className="btnGhost ix">Full comparison</Link>
            </article>
          ))}
        </div>
        <Link href="/onboarding" className="btnPrimary ix">Run a free citation audit</Link>
        <footer className="siteFooter"><span>Kyzen — GEO client reporting for agencies</span><span><Link href="/pricing">Pricing</Link> · <a href="https://github.com/kmkirk83/kyzen">GitHub / contact</a></span></footer>
      </main>
    </div>
  );
}
