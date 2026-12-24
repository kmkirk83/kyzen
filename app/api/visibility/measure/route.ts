import { NextRequest, NextResponse } from "next/server";

import { denyIfCannotWrite, resolveRequestTenant } from "@/lib/auth-tenant";
import {
  aggregateOrgScores,
  getMeasurement,
  listMeasurements,
  runMeasurement,
  runMultiEngineMeasurement,
} from "@/lib/measurement";
import type { ProviderId } from "@/lib/providers";

const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 10;

const MAX_BRAND_LEN = 120;
const MAX_PROMPT_LEN = 2000;
const ALLOWED_SURFACES = new Set(["answer_engines", "assistants", "search_overviews"] as const);
const ALLOWED_ENGINES = new Set(["google", "openai", "anthropic", "perplexity", "xai", "groq"] as const);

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

function clientError(message: string, status: number, code?: string) {
  return NextResponse.json({ error: message, ...(code ? { code } : {}) }, { status });
}

function serverError(err: unknown, context: string) {
  const message = err instanceof Error ? err.message : "Unknown error";
  console.error(`[api/visibility/measure] ${context}:`, message);
  // Temporary diagnostic: expose message so sale executor can resolve Neon persist failure.
  return NextResponse.json(
    { error: message, code: "INTERNAL_ERROR", context },
    { status: 500 },
  );
}

export async function GET(request: NextRequest) {
  try {
    const tenant = await resolveRequestTenant(request);
    const id = request.nextUrl.searchParams.get("id");

    if (id) {
      if (id.length > 128) return clientError("Invalid measurement id", 400, "INVALID_ID");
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
      multi?: boolean;
      engines?: string[];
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

    const brandId =
      (typeof body.brandId === "string" && body.brandId.trim()) ||
      `brand_${brandName.toLowerCase().replace(/\s+/g, "_")}`;

    if (body.multi === true) {
      let engines: ProviderId[] | undefined;
      if (Array.isArray(body.engines) && body.engines.length > 0) {
        const invalid = body.engines.filter((e) => !ALLOWED_ENGINES.has(e as never));
        if (invalid.length) {
          return clientError(
            `engines must be subset of: ${[...ALLOWED_ENGINES].join(", ")}`,
            400,
            "VALIDATION",
          );
        }
        engines = body.engines as ProviderId[];
      }

      try {
        const multi = await runMultiEngineMeasurement({
          organizationId: tenant.organizationId,
          brandId,
          brandName,
          prompt,
          surface,
          engines,
        });
        const status =
          multi.successCount === 0 ? 502 : multi.failureCount > 0 ? 207 : 201;
        return NextResponse.json(
          {
            multi: true,
            successCount: multi.successCount,
            failureCount: multi.failureCount,
            notConfiguredCount: multi.notConfiguredCount,
            actuals: multi.actuals,
            runs: multi.runs,
            results: multi.results,
          },
          { status },
        );
      } catch (err) {
        return serverError(err, "runMultiEngineMeasurement");
      }
    }

    try {
      const run = await runMeasurement({
        organizationId: tenant.organizationId,
        brandId,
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
