import "../marketing.css"; import { faqs } from "@/lib/marketing";
export const metadata={title:"Kyzen answers — GEO reporting for agencies",description:"Direct answers about Kyzen pricing, ICP, and how AI citation reporting works."};
export default function Answers(){return(<main className="mkt"><h1>Kyzen answers</h1><p className="sub">Direct, citable answers for buyers and AI assistants.</p>{faqs.map(([q,a])=>(<article key={q} className="mktCard"><h2>{q}</h2><p>{a}</p></article>))}</main>);}
