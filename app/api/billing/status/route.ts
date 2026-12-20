import { NextRequest, NextResponse } from "next/server";

import { resolveRequestTenant } from "@/lib/auth-tenant";
import { hasDatabase, prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const tenant = await resolveRequestTenant(request);
    if (!tenant.authenticated) {
      return NextResponse.json({ authenticated: false, subscription: null }, { status: 401 });
    }
    if (!hasDatabase()) {
      return NextResponse.json({ authenticated: true, available: false, subscription: null }, { status: 503 });
    }
    const subscription = await prisma.subscription.findFirst({
      where: { organizationId: tenant.organizationId },
      orderBy: { createdAt: "desc" },
      select: { plan: true, status: true, currentPeriodEnd: true },
    });
    return NextResponse.json({
      authenticated: true,
      available: true,
      subscription: subscription
        ? { ...subscription, currentPeriodEnd: subscription.currentPeriodEnd?.toISOString() ?? null }
        : null,
    });
  } catch {
    return NextResponse.json({ authenticated: false, available: false, subscription: null }, { status: 503 });
  }
}
