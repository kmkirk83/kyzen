import { CountUp } from "./CountUp";

/**
 * Animated citation-network hero. Pure SVG/CSS — no stock imagery.
 * Figures are an explicitly labeled sample, never a customer result.
 */
const ENGINES = [
  { name: "Gemini", x: 52, y: 44, live: true },
  { name: "ChatGPT", x: 348, y: 40, live: false },
  { name: "Perplexity", x: 366, y: 196, live: false },
  { name: "Claude", x: 40, y: 200, live: false },
  { name: "Grok", x: 200, y: 18, live: false },
];

export function HeroGraphic() {
  return (
    <figure className="heroGraphic" aria-label="Sample citation map: AI engines citing your client">
      <svg viewBox="0 0 400 240" role="img" aria-hidden="true" className="heroSvg">
        <defs>
          <linearGradient id="hg-line" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#2dd4bf" /><stop offset="100%" stopColor="#818cf8" />
          </linearGradient>
          <radialGradient id="hg-core"><stop offset="0%" stopColor="#5eead4" /><stop offset="100%" stopColor="#0d9488" /></radialGradient>
        </defs>
        {ENGINES.map((e, i) => (
          <line key={e.name} x1={e.x} y1={e.y} x2="200" y2="122" stroke="url(#hg-line)"
            strokeWidth={e.live ? 2.4 : 1.2} opacity={e.live ? 0.95 : 0.4}
            className="heroBeam" style={{ animationDelay: `${i * 0.35}s` }} />
        ))}
        <circle cx="200" cy="122" r="34" fill="none" stroke="#2dd4bf" strokeOpacity="0.35" className="heroPulse" />
        <circle cx="200" cy="122" r="26" fill="url(#hg-core)" className="heroCore" />
        <text x="200" y="118" textAnchor="middle" className="heroCoreLabel">YOUR</text>
        <text x="200" y="132" textAnchor="middle" className="heroCoreLabel">CLIENT</text>
        {ENGINES.map((e) => (
          <g key={e.name} className={e.live ? "engineNode live" : "engineNode"}>
            <circle cx={e.x} cy={e.y} r="17" />
            <text x={e.x} y={e.y + 30} textAnchor="middle">{e.name}</text>
          </g>
        ))}
      </svg>
      <div className="heroStats">
        <div><strong><CountUp value={82} /></strong><span>visibility · sample</span></div>
        <div><strong><CountUp value={34} suffix="%" /></strong><span>share of voice · sample</span></div>
        <div><strong><CountUp value={6} /></strong><span>engines tracked</span></div>
      </div>
      <figcaption>Sample data — illustrative, not a customer result. Live runs are labeled live in-product.</figcaption>
    </figure>
  );
}
