import { NextRequest, NextResponse } from "next/server";

import { resolveRequestTenant } from "@/lib/auth-tenant";
import { hasDatabase, prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const tenant = await resolveRequestTenant(request);
    if (!tenant.authenticated) return NextResponse.json({ items: [] }, { status: 401 });
    if (!hasDatabase()) return NextResponse.json({ items: [] }, { status: 503 });

    const [brands, prompts] = await Promise.all([
      prisma.brand.findMany({
        where: { organizationId: tenant.organizationId },
        select: { id: true, name: true, competitors: { select: { id: true, name: true } } },
        orderBy: { createdAt: "asc" },
      }),
      prisma.evaluationPrompt.findMany({
        where: { organizationId: tenant.organizationId, active: true },
        select: { id: true, text: true },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
    ]);

    const items = [
      ...brands.map((brand) => ({ id: brand.id, label: brand.name, type: "Brand", href: "/mission/measurements" })),
      ...brands.flatMap((brand) => brand.competitors.map((competitor) => ({ id: competitor.id, label: competitor.name, type: "Competitor", href: "/mission/insights" }))),
      ...prompts.map((prompt) => ({ id: prompt.id, label: prompt.text, type: "Prompt", href: "/mission/prompts" })),
    ];
    return NextResponse.json({ items, primaryBrandName: brands[0]?.name ?? null });
  } catch {
    return NextResponse.json({ items: [] }, { status: 503 });
  }
}
