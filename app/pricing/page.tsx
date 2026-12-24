import Link from "next/link";
import "../marketing.css";
import { tiers } from "@/lib/marketing";

export const metadata = { title: "Kyzen pricing — per client workspace", description: "Free audit, $399 pilot, Agency $149/mo (5 workspaces), Agency Pro $349/mo (15)." };

export default function Pricing() {
  return (
    <main className="mkt">
      <span className="eyebrow">Pricing</span>
      <h1>Per client workspace. Published. No sales call.</h1>
      <p className="sub">+$25/mo per extra workspace · Annual = 2 months free · Cancel anytime</p>
      <div className="mktGrid">
        {tiers.map((t) => (
          <article key={t.name} className={`mktCard priceCard${t.name === "Agency" ? " popular" : ""}`}>
            {t.name === "Agency" && <span className="popularTag">MOST POPULAR</span>}
            <h2>{t.name}</h2>
            <div className="price">{t.price}<small> {t.per}</small></div>
            <ul>{t.features.map((f) => <li key={f}>{f}</li>)}</ul>
          </article>
        ))}
      </div>
      <Link href="/onboarding" className="btnPrimary ix">Run a free citation audit</Link>
    </main>
  );
}
