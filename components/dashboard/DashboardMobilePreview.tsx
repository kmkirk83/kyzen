import Link from "next/link";

export function DashboardMobilePreview({ visibility, rank, share, sources, trend }: { visibility: number | null; rank: number | null; share: number | null; sources: number; trend: number[] }) {
  const score = visibility === null ? 0 : Math.max(0, Math.min(100, visibility));
  const trendPath = trend.length > 1
    ? trend.map((value, index) => {
        const x = (index / (trend.length - 1)) * 220;
        const y = 38 - (Math.max(0, Math.min(100, value)) / 100) * 32;
        return `${index === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
      }).join(" ")
    : "";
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
        <div className="phoneTrend">
          {trendPath ? <svg viewBox="0 0 220 44" role="img" aria-label={`Visibility trend from ${trend.length} recorded measurements`}><path d={trendPath} /></svg> : <span>Trend awaits measurements</span>}
        </div>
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
