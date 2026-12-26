import { NextRequest, NextResponse } from "next/server";

import { requireAuthTenant } from "@/lib/auth-tenant";
import {
  createReportShare,
  listReportShares,
  revokeReportShare,
} from "@/lib/report-share";

/** Authenticated management of public report share links (own tenant only). */

export async function POST(request: NextRequest) {
  const tenant = await requireAuthTenant(request);
  if (tenant instanceof NextResponse) return tenant;
  if (tenant.role === "VIEWER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  let body: { brand?: string; expiresInDays?: number } = {};
  try {
    body = await request.json();
  } catch {
    /* optional body */
  }
  const { raw, record } = await createReportShare({
    organizationId: tenant.organizationId,
    userId: tenant.user!.userId,
    brand: body.brand,
    expiresInDays: body.expiresInDays,
  });
  const origin = new URL(request.url).origin;
  return NextResponse.json(
    {
      shareUrl: `${origin}/report/share/${raw}`,
      record,
      warning: "Anyone with this link can view this organization's report until it expires or is revoked. It will not be shown again.",
    },
    { status: 201 },
  );
}

export async function GET(request: NextRequest) {
  const tenant = await requireAuthTenant(request);
  if (tenant instanceof NextResponse) return tenant;
  const shares = await listReportShares(tenant.organizationId);
  return NextResponse.json({ shares });
}

export async function DELETE(request: NextRequest) {
  const tenant = await requireAuthTenant(request);
  if (tenant instanceof NextResponse) return tenant;
  if (tenant.role === "VIEWER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
  const revoked = await revokeReportShare(tenant.organizationId, id);
  if (!revoked) return NextResponse.json({ error: "Share link not found" }, { status: 404 });
  return NextResponse.json({ revoked: true, id });
}
