"use client";

import { useMemo, useState } from "react";

export type TrendPoint = {
  day: string;
  overall: number;
  count: number;
};

type View = "line" | "area" | "bars" | "table";

const WIDTH = 640;
const HEIGHT = 190;
const PAD_X = 24;
const PAD_Y = 18;

export function TrendVisualization({ points }: { points: TrendPoint[] }) {
  const [view, setView] = useState<View>("line");
  const chart = useMemo(() => {
    const values = points.map((point) => point.overall);
    const min = Math.max(0, Math.min(...values) - 8);
    const max = Math.min(100, Math.max(...values) + 8);
    const range = Math.max(1, max - min);
    const xStep = points.length > 1 ? (WIDTH - PAD_X * 2) / (points.length - 1) : 0;
    const coords = points.map((point, index) => ({
      ...point,
      x: points.length === 1 ? WIDTH / 2 : PAD_X + index * xStep,
      y: HEIGHT - PAD_Y - ((point.overall - min) / range) * (HEIGHT - PAD_Y * 2),
    }));
    return { coords, min, max, baseline: HEIGHT - PAD_Y };
  }, [points]);

  if (points.length === 0) {
    return <p className="emptyEvidence hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">No live history yet. Measurements on multiple days create trend points.</p>;
  }

  const line = chart.coords.map((point) => `${point.x},${point.y}`).join(" ");
  const area = `${PAD_X},${chart.baseline} ${line} ${chart.coords[chart.coords.length - 1].x},${chart.baseline}`;
  const barWidth = Math.max(4, Math.min(28, (WIDTH - PAD_X * 2) / points.length * 0.56));

  return (
    <div className="trendVisualization hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
      <div className="trendViewControls hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" role="group" aria-label="Trend chart view">
        {(["line", "area", "bars", "table"] as const).map((option) => (
          <button
            key={option}
            type="button"
            className={`ix ${view === option ? "active" : ""} hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60`}
            aria-pressed={view === option}
            onClick={() => setView(option)}
          >
            {option === "line" ? "Line" : option === "area" ? "Area" : option === "bars" ? "Bars" : "Table"}
          </button>
        ))}
      </div>

      {view === "table" ? (
        <div className="trendTableWrap hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
          <table className="trendTable hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
            <thead><tr><th>Date</th><th>Visibility</th><th>Runs</th></tr></thead>
            <tbody>
              {chart.coords.map((point) => (
                <tr key={point.day}>
                  <td>{point.day}</td><td>{point.overall}</td><td>{point.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <svg
          className="trendChart hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          role="img"
          aria-label={`Visibility trend, ${points.length} measured days`}
        >
          {[0, 1, 2, 3].map((step) => {
            const y = PAD_Y + step * ((HEIGHT - PAD_Y * 2) / 3);
            return <line key={step} x1={PAD_X} x2={WIDTH - PAD_X} y1={y} y2={y} className="trendGridLine hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" />;
          })}
          {view === "area" && <polygon points={area} className="trendArea hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" />}
          {view === "line" && <polyline points={line} className="trendLine hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60" />}
          {view === "bars" && chart.coords.map((point) => (
            <rect
              key={point.day}
              x={point.x - barWidth / 2}
              y={point.y}
              width={barWidth}
              height={Math.max(1, chart.baseline - point.y)}
              rx="3"
              className="trendBar hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
            >
              <title>{point.day}: {point.overall} · {point.count} runs</title>
            </rect>
          ))}
          {view !== "bars" && chart.coords.map((point) => (
            <circle key={point.day} cx={point.x} cy={point.y} r="4" className="trendPoint hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
              <title>{point.day}: {point.overall} · {point.count} runs</title>
            </circle>
          ))}
          <text x={PAD_X} y={12} className="trendAxisLabel hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">{chart.max}</text>
          <text x={PAD_X} y={HEIGHT - 2} className="trendAxisLabel hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">{chart.min}</text>
          <text x={WIDTH - PAD_X} y={HEIGHT - 2} textAnchor="end" className="trendAxisLabel hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">0–100 visibility</text>
        </svg>
      )}
      <div className="trendChartFooter hover:bg-[var(--interactive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60">
        <span>{points.length} measured day{points.length === 1 ? "" : "s"}</span>
        <span>Live-provider data only</span>
      </div>
    </div>
  );
}
