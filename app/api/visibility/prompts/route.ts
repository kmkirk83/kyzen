import { NextRequest, NextResponse } from "next/server";

import { denyIfCannotWrite, resolveRequestTenant } from "@/lib/auth-tenant";
import { hasDatabase, prisma } from "@/lib/prisma";

const surfaces = new Set(["answer_engines", "assistants", "search_overviews"]);

export async function GET(request: NextRequest) {
  const tenant = await resolveRequestTenant(request);
  if (!tenant.authenticated) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  if (!hasDatabase()) return NextResponse.json({ prompts: [] }, { status: 503 });
  const prompts = await prisma.evaluationPrompt.findMany({
    where: { organizationId: tenant.organizationId, active: true },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  return NextResponse.json({ prompts });
}

export async function POST(request: NextRequest) {
  const tenant = await resolveRequestTenant(request);
  if (!tenant.authenticated) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  const denied = denyIfCannotWrite(tenant);
  if (denied) return denied;
  if (!hasDatabase()) return NextResponse.json({ error: "Database unavailable" }, { status: 503 });
  const body = await request.json().catch(() => null) as { text?: unknown; surface?: unknown; brandId?: unknown } | null;
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  const surface = typeof body?.surface === "string" ? body.surface : "answer_engines";
  const brandId = typeof body?.brandId === "string" && body.brandId.trim() ? body.brandId.trim() : null;
  if (!text || text.length > 2000) return NextResponse.json({ error: "Prompt text must contain 1–2,000 characters." }, { status: 400 });
  if (!surfaces.has(surface)) return NextResponse.json({ error: "Unsupported measurement surface." }, { status: 400 });
  const prompt = await prisma.evaluationPrompt.create({
    data: { organizationId: tenant.organizationId, text, surface, brandId },
  });
  return NextResponse.json({ prompt }, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  const tenant = await resolveRequestTenant(request);
  if (!tenant.authenticated) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  const denied = denyIfCannotWrite(tenant);
  if (denied) return denied;
  if (!hasDatabase()) return NextResponse.json({ error: "Database unavailable" }, { status: 503 });
  const id = request.nextUrl.searchParams.get("id");
  if (!id || id.length > 128) return NextResponse.json({ error: "A valid prompt id is required." }, { status: 400 });
  const result = await prisma.evaluationPrompt.updateMany({
    where: { id, organizationId: tenant.organizationId, active: true },
    data: { active: false },
  });
  return result.count ? NextResponse.json({ success: true }) : NextResponse.json({ error: "Prompt not found." }, { status: 404 });
}
