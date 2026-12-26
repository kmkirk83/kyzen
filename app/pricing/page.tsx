import Link from "next/link";
import "../marketing.css";
import { tiers } from "@/lib/marketing";

export const metadata = { title: "Kyzen pricing — per client workspace", description: "Free audit, $399 done-for-you pilot, Agency $149/mo self-serve (5 workspaces), Agency Pro $349/mo (15)." };

export default function Pricing() {
  return (
    <div className="dashRoot">
      <header className="dashTop"><div className="dashBrand"><span className="dashLogo">kyzen</span><span className="dashMeta">GEO reporting for agencies</span></div>
      <nav className="topLinks"><Link className="ix" href="/">Home</Link><Link className="ix" href="/compare">Compare</Link><Link className="ix" href="/answers">Answers</Link><Link href="/onboarding" className="topCta ix">Free audit</Link></nav></header>
      <main className="mkt">
        <span className="eyebrow">Pricing</span>
        <h1>Per client workspace. Published. No sales call.</h1>
        <p className="sub">Pilot is done for you; Agency plans are self-serve software. +$25/mo per extra workspace · Annual = 2 months free · Cancel anytime</p>
        <div className="mktGrid">
          {tiers.map((t) => (
            <article key={t.name} className={`mktCard priceCard${t.name === "Pilot" ? " popular" : ""}`}>
              {t.name === "Pilot" && <span className="popularTag">DONE FOR YOU</span>}
              <h2>{t.name}</h2>
              <div className="price">{t.price}<small> {t.per}</small></div>
              <p>{t.blurb}</p>
              <ul>{t.features.map((f) => <li key={f}>{f}</li>)}</ul>
              <Link href={t.href} className="btnPrimary ix">{t.cta}</Link>
            </article>
          ))}
        </div>
        <p className="sub">Measured live today: Gemini. Other engines show not_configured until keys are added — never simulated.</p>
        <footer className="siteFooter"><span>Kyzen — GEO client reporting for agencies</span><span><Link href="/">Home</Link> · <Link href="/compare">Compare</Link> · <a href="https://github.com/kmkirk83/kyzen">GitHub / contact</a></span><span>Sample data is labeled sample; live runs carry provider provenance.</span></footer>
      </main>
    </div>
  );
}
