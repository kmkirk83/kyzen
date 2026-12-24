import { NextResponse } from "next/server";
import { z } from "zod";

import { readAppEnv } from "@/lib/env";
import { saveOrganization } from "@/lib/onboarding-org";
import { getSession, sessionCookieHeader } from "@/lib/session";

const bodySchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(48)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must be lowercase alphanumeric with hyphens"),
  ownerEmail: z.string().trim().email(),
});

/**
 * Creates the first organization when DATABASE_URL is available, or resumes
 * an existing one for a legitimate returning user (see lib/onboarding-org
 * for the security boundary). Falls back to a validated draft response so
 * the GUI wizard can continue without a live database (sample-data path).
 */
export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { name, slug, ownerEmail } = parsed.data;
  const envResult = readAppEnv();
  const hasDatabase = Boolean(envResult.success && envResult.data.DATABASE_URL);

  if (!hasDatabase) {
    return NextResponse.json({
      ok: true,
      mode: "draft" as const,
      organization: { name, slug, ownerEmail },
      message:
        "Organization draft accepted. DATABASE_URL is not configured, so the tenant was not written to Postgres. Continue with sample data or set DATABASE_URL and submit again.",
    });
  }

  try {
    const { prisma } = await import("@/lib/prisma");
    const session = await getSession().catch(() => null);
    const result = await saveOrganization(prisma, { name, slug, ownerEmail }, session, {
      demoMode: process.env.DEMO_MODE === "true",
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error, code: result.code },
        { status: result.status },
      );
    }

    const res = NextResponse.json({
      ok: true,
      mode: result.mode,
      organization: result.organization,
      message: result.message,
    });
    res.headers.set("Set-Cookie", sessionCookieHeader(result.session));
    return res;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Database write failed";
    return NextResponse.json(
      {
        error: message,
        hint: "Confirm DATABASE_URL, run prisma generate, and ensure the schema is applied.",
      },
      { status: 503 },
    );
  }
}
