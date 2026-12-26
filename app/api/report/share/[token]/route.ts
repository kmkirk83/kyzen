import { NextRequest, NextResponse } from "next/server";

import { engineActualsForOrg } from "@/lib/measurement";
import { verifyReportShare } from "@/lib/report-share";

/**
 * Public, token-scoped report data. No login required; the token maps to
 * exactly one organization and only that organization's actuals are read.
 * Invalid, expired, and revoked tokens are indistinguishable (404).
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;
  const share = await verifyReportShare(token);
  if (!share) {
    return NextResponse.json(
      { error: "This report link is invalid, expired, or revoked." },
      { status: 404, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } },
    );
  }
  try {
    const data = await engineActualsForOrg(share.organizationId);
    const liveRunCount = data.liveRunCount ?? 0;
    return NextResponse.json(
      {
        brand: share.brand,
        expiresAt: share.expiresAt,
        dataBasis: liveRunCount > 0 ? "live" : "sample",
        dataBasisLabel:
          liveRunCount > 0
            ? `Live measured data · ${liveRunCount} live run(s)`
            : "Sample — no live measurement runs yet; figures are not measured results",
        liveRunCount,
        actuals: data.actuals,
        citationBreakdown: data.citationBreakdown,
        recommendations: data.recommendations,
      },
      { headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } },
    );
  } catch (err) {
    console.error("[api/report/share]", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
