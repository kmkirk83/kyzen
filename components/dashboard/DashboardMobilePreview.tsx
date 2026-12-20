import Link from "next/link";

export function DashboardMobilePreview({ visibility, rank, share, sources }: { visibility: number | null; rank: number | null; share: number | null; sources: number }) {
  const score = visibility === null ? 0 : Math.max(0, Math.min(100, visibility));
  return (
    <aside className="dashboardPhonePreview" aria-label="Live mobile dashboard preview">
      <div className="phoneFrame">
        <div className="phoneNotch" />
        <div className="phoneStatus"><span>9:41</span><span>▴ ▮ ▰</span></div>
        <div className="phoneBrand"><span className="advBrandMark"><i /><i /><i /></span><strong>Kyzen</strong><span>☰</span></div>
        <h2>AI Visibility Intelligence</h2>
        <p>Track. Improve. Grow.</p>
        <div className="phoneGauge" style={{ background: `conic-gradient(from 220deg, #17d5a8 0%, #17d5a8 ${score * .78}%, #2c4964 ${score * .78}% 78%, transparent 78% 100%)` }}>
          <div><strong>{visibility === null ? "—" : visibility.toFixed(1) + "%"}</strong><span>Visibility Score</span></div>
        </div>
        <div className="phoneTrend"><svg viewBox="0 0 220 44" role="img" aria-label="Visibility trend sparkline"><path d="M0 31 C18 24 24 34 43 25 S68 28 83 18 S107 24 126 13 S150 19 170 10 S195 18 220 5" /></svg></div>
        <div className="phoneMetrics">
          <div><span>♜</span><strong>{rank === null ? "—" : "#" + rank.toFixed(1)}</strong><small>Avg. AI Rank</small></div>
          <div><span>◌</span><strong>{share === null ? "—" : share.toFixed(1) + "%"}</strong><small>Share of Voice</small></div>
          <div><span>▤</span><strong>{sources}</strong><small>Cited Sources</small></div>
        </div>
        <Link className="phoneReportLink" href="/mission">View Full Report →</Link>
        <nav className="phoneBottomNav" aria-label="Mobile preview navigation"><Link href="/dashboard">⌂<small>Home</small></Link><Link href="/mission/insights">◉<small>Insights</small></Link><Link href="/mission/prompts">↗<small>Actions</small></Link><Link href="/mission/settings">☰<small>More</small></Link></nav>
      </div>
    </aside>
  );
}
