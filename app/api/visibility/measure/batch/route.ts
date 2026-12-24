import { NextRequest, NextResponse } from "next/server";

import { denyIfCannotWrite, resolveRequestTenant } from "@/lib/auth-tenant";
import { runMultiEngineMeasurement, type MeasurementRun } from "@/lib/measurement";
import { aggregateEngineActuals, type EngineActual } from "@/lib/engine-actuals";

const MAX_BRAND_LEN = 120;
const MAX_PROMPT_LEN = 2000;
const MAX_BATCH = 10;
const ALLOWED_SURFACES = new Set(["answer_engines", "assistants", "search_overviews"] as const);

function clientError(message: string, status: number, code?: string) {
  return NextResponse.json({ error: message, ...(code ? { code } : {}) }, { status });
}

export async function POST(request: NextRequest) {
  try {
    const tenant = await resolveRequestTenant(request);
    const denied = denyIfCannotWrite(tenant);
    if (denied) return denied;

    let body: {
      brandName?: string;
      brandId?: string;
      prompts?: unknown;
      surface?: string;
    };

    try {
      body = await request.json();
    } catch {
      return clientError("Invalid JSON", 400, "INVALID_JSON");
    }

    if (body == null || typeof body !== "object") {
      return clientError("Request body must be a JSON object", 400, "INVALID_BODY");
    }

    const brandName = typeof body.brandName === "string" ? body.brandName.trim() : "";
    if (!brandName) {
      return clientError("brandName is required", 400, "VALIDATION");
    }
    if (brandName.length > MAX_BRAND_LEN) {
      return clientError(`brandName must be ≤ ${MAX_BRAND_LEN} characters`, 400, "VALIDATION");
    }

    if (!Array.isArray(body.prompts)) {
      return clientError("prompts must be an array of strings", 400, "VALIDATION");
    }

    const prompts = body.prompts
      .filter((p): p is string => typeof p === "string")
      .map((p) => p.trim())
      .filter(Boolean)
      .slice(0, MAX_BATCH);

    if (prompts.length === 0) {
      return clientError("prompts[] must contain at least one non-empty string", 400, "VALIDATION");
    }

    for (const p of prompts) {
      if (p.length > MAX_PROMPT_LEN) {
        return clientError(`each prompt must be ≤ ${MAX_PROMPT_LEN} characters`, 400, "VALIDATION");
      }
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

    const runs: MeasurementRun[] = [];
    const errors: Array<{ prompt: string; error: string }> = [];
    const engineActuals: EngineActual[] = [];
    let notConfiguredCount = 0;

    for (const prompt of prompts) {
      try {
        const multi = await runMultiEngineMeasurement({
          organizationId: tenant.organizationId,
          brandId,
          brandName,
          prompt,
          surface,
        });
        runs.push(...multi.runs);
        engineActuals.push(...multi.actuals.engines);
        notConfiguredCount = multi.notConfiguredCount;
        for (const e of multi.actuals.engines) {
          if (e.status === "failed") {
            errors.push({ prompt, error: `${e.engine}: ${e.error || "failed"}` });
          }
        }
        if (multi.successCount === 0 && multi.failureCount === 0) {
          errors.push({
            prompt,
            error: "No live AI engine configured; nothing measured (mock fallback disabled).",
          });
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : "Measurement failed";
        console.error("[api/visibility/measure/batch] prompt failed:", message);
        errors.push({ prompt, error: message });
      }
    }

    const succeeded = runs.filter((r) => r.status !== "failed").length;
    const status = succeeded === 0 ? 502 : errors.length > 0 ? 207 : 201;

    return NextResponse.json(
      {
        count: runs.length,
        succeeded,
        failed: errors.length,
        notConfiguredEngines: notConfiguredCount,
        actuals: aggregateEngineActuals(engineActuals),
        runs,
        ...(errors.length > 0 ? { errors } : {}),
      },
      { status },
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("[api/visibility/measure/batch] outer:", message);
    return NextResponse.json(
      { error: "Internal server error", code: "INTERNAL_ERROR" },
      { status: 500 },
    );
  }
}
