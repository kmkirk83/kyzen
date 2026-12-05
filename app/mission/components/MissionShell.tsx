"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const NAV = [
  { href: "/mission", label: "Overview", exact: true },
  { href: "/mission/measurements", label: "Measurements" },
  { href: "/mission/evidence", label: "Evidence" },
  { href: "/mission/policies", label: "Policies" },
  { href: "/mission/insights", label: "Insights" },
  { href: "/mission/settings", label: "Settings" },
];

export function MissionShell({
  children,
  bodyClassName,
}: {
  children: ReactNode;
  bodyClassName?: string;
}) {
  const pathname = usePathname();

  return (
    <>
      <header className="missionTopNav">
        <Link href="/mission" className="missionBrand">
          <span className="missionBrandMark">K</span>
          <span className="missionBrandText">
            <strong>Kyzen</strong>
            <span>Measure. Trust. Improve.</span>
          </span>
        </Link>
        <nav className="missionNavLinks" aria-label="Primary">
          {NAV.map((item) => {
            const active = item.exact
              ? pathname === item.href
              : pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={active ? "active" : undefined}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="missionNavRight">
          <span className="missionProBadge">PRO</span>
          <button type="button" className="missionUser" aria-label="Account menu">
            <span className="missionAvatar">AC</span>
            <span className="missionUserMeta">
              <strong>Alex Chen</strong>
              <span>Admin</span>
            </span>
          </button>
        </div>
      </header>

      <div className={`missionBody ${bodyClassName ?? ""}`}>{children}</div>

      <footer className="missionFooter">
        <span>
          <span className="dot" aria-hidden />
          All systems operational
        </span>
        <span>
          Workspace: Engineering · Plan: Enterprise · Data residency: US East
        </span>
      </footer>
    </>
  );
}
