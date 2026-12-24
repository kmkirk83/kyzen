import Link from "next/link"; import { notFound } from "next/navigation"; import "../../marketing.css"; import { competitors } from "@/lib/marketing";
export function generateStaticParams(){return Object.keys(competitors).map(slug=>({slug}));}
export default async function Compare({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params; const c=competitors[slug]; if(!c) notFound();
 return(<main className="mkt"><span className="eyebrow">Comparison</span><h1>Kyzen vs {c.name}</h1>
 <p className="sub">Honest comparison, updated 2026-12-23. {c.name} is a strong product; Kyzen is built for a narrower job: white-label GEO reporting per client workspace for small agencies.</p>
 <table className="mktTable"><thead><tr><th></th><th>Kyzen</th><th>{c.name}</th></tr></thead><tbody>
 <tr><td>Pricing</td><td>Free audit · $399 pilot · $149/mo 5 workspaces · $349/mo 15 · +$25/workspace</td><td>{c.price}</td></tr>
 <tr><td>Best at</td><td>Agency client reporting, citation gaps, white-label</td><td>{c.best}</td></tr>
 <tr><td>Watch out</td><td>Newer; pilot stage; fewer engines today</td><td>{c.gap}</td></tr>
 <tr><td>Choose if</td><td>You report GEO results to 5–30 clients monthly</td><td>You need brand-side tracking at scale</td></tr>
 </tbody></table>
 <Link href="/onboarding" className="btnPrimary ix">Run a free citation audit</Link> <Link href="/pricing" className="btnGhost ix">See pricing</Link></main>);}
