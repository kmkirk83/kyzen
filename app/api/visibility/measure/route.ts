import { NextRequest, NextResponse } from "next/server";

import { denyIfCannotWrite, resolveRequestTenant } from "@/lib/auth-tenant";
import {
  aggregateOrgScores,
  getMeasurement,
  listMeasurements,
  runMeasurement,
} from "@/lib/measurement";

// Simple in-memory rate limit (per-instance; suitable for demo/sale evaluation).
// Limits POST to 10 per minute per organizationId.
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 10;

const MAX_BRAND_LEN = 120;
const MAX_PROMPT_LEN = 2000;
const ALLOWED_SURFACES = new Set(["answer_engines", "assistants", "search_overviews"] as const);

function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(key);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_LIMIT_MAX) return false;
  entry.count += 1;
  return true;
}

function clientError(message: string, status: number, code?: string, details?: unknown) {
  return NextResponse.json(
    { error: message, ...(code ? { code } : {}), ...(details !== undefined ? { details } : {}) },
    { status },
  );
}

function serverError(err: unknown, context: string) {
  const message = err instanceof Error ? err.message : "Unknown error";
  console.error(`[api/visibility/measure] ${context}:`, message);
  return NextResponse.json(
    { error: "Internal server error", code: "INTERNAL_ERROR" },
    { status: 500 },
  );
}

export async function GET(request: NextRequest) {
  try {
    const tenant = await resolveRequestTenant(request);
    const id = request.nextUrl.searchParams.get("id");

    if (id) {
      if (id.length > 128) {
        return clientError("Invalid measurement id", 400, "INVALID_ID");
      }
      try {
        const run = await getMeasurement(id, tenant.organizationId);
        if (!run) return clientError("Not found", 404, "NOT_FOUND");
        return NextResponse.json(run);
      } catch (err) {
        return serverError(err, "getMeasurement");
      }
    }

    try {
      const [runs, aggregate] = await Promise.all([
        listMeasurements(tenant.organizationId),
        aggregateOrgScores(tenant.organizationId),
      ]);
      return NextResponse.json({
        organizationId: tenant.organizationId,
        authenticated: tenant.authenticated,
        aggregate,
        runs,
      });
    } catch (err) {
      return serverError(err, "listMeasurements/aggregate");
    }
  } catch (err) {
    return serverError(err, "GET resolveRequestTenant");
  }
}

export async function POST(request: NextRequest) {
  try {
    const tenant = await resolveRequestTenant(request);
    const denied = denyIfCannotWrite(tenant);
    if (denied) return denied;

    const rateKey = `measure:${tenant.organizationId}`;
    if (!checkRateLimit(rateKey)) {
      return clientError("Rate limit exceeded. Try again in a minute.", 429, "RATE_LIMITED");
    }

    let body: {
      brandName?: string;
      brandId?: string;
      prompt?: string;
      surface?: string;
      organizationId?: string;
      trackGeoRanks?: boolean;
    };

    try {
      body = await request.json();
    } catch {
      return clientError("Invalid JSON", 400, "INVALID_JSON");
    }

    if (body == null || typeof body !== "object") {
      return clientError("Request body must be a JSON object", 400, "INVALID_BODY");
    }

    if (body.organizationId && body.organizationId !== tenant.organizationId) {
      return clientError("Tenant isolation violation", 403, "TENANT_ISOLATION");
    }

    const brandName = typeof body.brandName === "string" ? body.brandName.trim() : "";
    const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";

    if (!brandName || !prompt) {
      return clientError("brandName and prompt are required", 400, "VALIDATION");
    }
    if (brandName.length > MAX_BRAND_LEN) {
      return clientError(`brandName must be ≤ ${MAX_BRAND_LEN} characters`, 400, "VALIDATION");
    }
    if (prompt.length > MAX_PROMPT_LEN) {
      return clientError(`prompt must be ≤ ${MAX_PROMPT_LEN} characters`, 400, "VALIDATION");
    }

    let surface: "answer_engines" | "assistants" | "search_overviews" | undefined;
    if (body.surface !== undefined && body.surface !== null) {
      if (typeof body.surface !== "string" || !ALLOWED_SURFACES.has(body.surface as never)) {
        return clientError(
          `surface must be one of: ${[...ALLOWED_SURFACES].join(", ")}`,
          400,
          "VALIDATION",
        );
      }
      surface = body.surface as typeof surface;
    }

    try {
      const run = await runMeasurement({
        organizationId: tenant.organizationId,
        brandId:
          (typeof body.brandId === "string" && body.brandId.trim()) ||
          `brand_${brandName.toLowerCase().replace(/\s+/g, "_")}`,
        brandName,
        prompt,
        surface,
        trackGeoRanks: body.trackGeoRanks === true,
      });
      return NextResponse.json(run, { status: 201 });
    } catch (err) {
      return serverError(err, "runMeasurement");
    }
  } catch (err) {
    return serverError(err, "POST outer");
  }
}
