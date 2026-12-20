"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";

const NAV = [
  { href: "/mission", label: "Overview", exact: true },
  { href: "/mission/prompts", label: "Prompt Tracking" },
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
  const [account, setAccount] = useState<{ name?: string; email: string; role: string; plan?: string } | null>(null);
  const [healthy, setHealthy] = useState<boolean | null>(null);
  useEffect(() => {
    fetch("/api/auth/me").then((response) => response.ok ? response.json() : null).then((data) => { if (data?.authenticated && data.session) setAccount({ name: data.session.name, email: data.session.email, role: data.session.role }); }).catch(() => {});
    fetch("/api/billing/status").then((response) => response.ok ? response.json() : null).then((data) => { if (data?.subscription?.plan) setAccount((current) => current ? { ...current, plan: data.subscription.plan } : current); }).catch(() => {});
    fetch("/api/health").then((response) => setHealthy(response.ok)).catch(() => setHealthy(false));
  }, []);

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
          {account?.plan && <span className="missionProBadge">{account.plan.toUpperCase()}</span>}
          <button type="button" className="missionUser" aria-label="Account menu">
            <span className="missionAvatar">{(account?.name ?? account?.email ?? "WK").slice(0, 2).toUpperCase()}</span>
            <span className="missionUserMeta">
              <strong>{account?.name ?? account?.email ?? "Workspace"}</strong>
              <span>{account?.role ?? "Not signed in"}</span>
            </span>
          </button>
        </div>
      </header>

      <div className={`missionBody ${bodyClassName ?? ""}`}>{children}</div>

      <footer className="missionFooter">
        <span>
          <span className="dot" aria-hidden />
          {healthy === null ? "Checking application health" : healthy ? "Application operational" : "Application health unavailable"}
        </span>
        <span>
          Workspace dashboard · Tenant-scoped measurements
        </span>
      </footer>
    </>
  );
}
