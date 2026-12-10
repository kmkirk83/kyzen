import type { ReactNode } from "react";
import "../mission-ui.css";

export default function MissionLayout({ children }: { children: ReactNode }) {
  return <div className="missionRoot">{children}</div>;
}
