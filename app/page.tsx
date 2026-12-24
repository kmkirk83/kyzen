import Link from "next/link";
import "./marketing.css";
import { faqs } from "@/lib/marketing";
export const metadata = { title: "Kyzen — GEO client reporting for agencies", description: "White-label AI citation tracking and reporting for agencies. Free citation audit." };
export default function Home() {
  return (
    <div className="dashRoot">
      <header className="dashTop"><div className="dashBrand"><span className="dashLogo">kyzen</span><span className="dashMeta">GEO reporting for agencies</span></div>
      <nav className="topLinks"><Link className="ix" href="/pricing">Pricing</Link><Link className="ix" href="/answers">Answers</Link><Link href="/onboarding" className="topCta ix">Free audit</Link></nav></header>
      <main className="mkt">
        <span className="eyebrow">For founder-led SEO / GEO agencies</span>
        <h1>Your clients are losing citations to competitors in AI answers.</h1>
        <p className="sub">Kyzen tracks every prompt that matters, shows who AI cites instead of your client, and turns it into a white-label report your clients actually read. No screenshots — real tracked prompts, labeled live or sample.</p>
        <div className="heroActions">
          <Link href="/onboarding" className="btnPrimary ix">Run a free citation audit</Link>
          <Link href="/dashboard" className="btnGhost ix">See a sample report</Link>
        </div>
        <div className="proofStrip"><span>Built for agencies</span><span>5 client workspaces from $149/mo</span><span>Reports under your brand</span><span>Honest live/sample labeling</span></div>
        <section className="reportMock" aria-label="Sample client report">
          <strong>Sample client report</strong> <em>(illustrative sample data — not a customer result)</em>
          <p>Share of voice — client vs top competitor</p><div className="bar"><i style={{width:"34%"}}/></div>
          <p>Citation coverage across tracked prompts</p><div className="bar"><i style={{width:"52%"}}/></div>
          <p>Gap prompts where a competitor is cited and your client is not: ranked fix list included monthly.</p>
        </section>
        <h2>The problem</h2>
        <p className="sub">Buyers ask ChatGPT, Perplexity and Google AI who to hire. There is no Search Console for that. Your clients know it — and they are asking what you are doing about it.</p>
        <div className="mktGrid">
          {[["Share of voice","% of AI answers citing your client vs each competitor, trended monthly."],["Citation sources","The domains engines cite in your category — your content and PR target list."],["Competitor gaps","Prompts where competitors win citations, ranked as this month's fix list."],["White-label reporting","Your logo, your domain, monthly proof the retainer works. One dashboard, every client."]].map(([t,d])=>(<article key={t} className="mktCard"><h3>{t}</h3><p>{d}</p></article>))}
        </div>
        <h2>Proof, honestly</h2>
        <p className="sub">Kyzen is in pilot with agency operators. We publish no customer logos or results we cannot verify — pilot results will appear here with permission. Every metric in the product is labeled live or sample with provider provenance.</p>
        <h2>Compare</h2>
        <p className="sub"><Link href="/compare/peec">Kyzen vs Peec</Link> · <Link href="/compare/otterly">vs Otterly</Link> · <Link href="/compare/profound">vs Profound</Link> · <Link href="/pricing">Pricing</Link></p>
        <h2>FAQ</h2>
        {faqs.map(([q,a])=>(<article key={q} className="mktCard"><h3>{q}</h3><p>{a}</p></article>))}
        <div className="heroActions" style={{marginTop:"2rem"}}><Link href="/onboarding" className="btnPrimary ix">Run a free citation audit</Link></div>
      </main>
    </div>
  );
}
