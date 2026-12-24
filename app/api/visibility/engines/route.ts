import { NextRequest, NextResponse } from "next/server";
import { resolveRequestTenant } from "@/lib/auth-tenant";
import { engineActualsForOrg } from "@/lib/measurement";

export async function GET(request: NextRequest) {
  try {
    const tenant = await resolveRequestTenant(request);
    const data = await engineActualsForOrg(tenant.organizationId);
    return NextResponse.json({ organizationId: tenant.organizationId, ...data });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("[api/visibility/engines]", message);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
