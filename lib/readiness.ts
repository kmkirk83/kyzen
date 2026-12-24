import { readAppEnv } from "@/lib/env";
import { getProviderCapabilities } from "@/lib/measurement";

export function getReadinessReport() {
  const envResult = readAppEnv();
  const env = envResult.success ? envResult.data : undefined;
  const caps = getProviderCapabilities();

  const checks = [
    {
      name: "database",
      configured: Boolean(env?.DATABASE_URL),
      description: "PostgreSQL connection for tenant, report, and billing data.",
    },
    {
      name: "authentication",
      configured: Boolean(env?.AUTH_SECRET),
      description: "Shared secret for production-grade auth/session protection.",
    },
    {
      name: "aiProviders",
      configured: caps.livePreferred,
      // Key presence is not proof the provider call works (bad key, no
      // quota, or wrong model all fail at measure time and fall back to
      // mock), so never report this check as plain "Ready".
      status: caps.livePreferred ? "configured-unverified" : "optional",
      description: caps.livePreferred
        ? `Provider key configured (${[
            caps.openaiConfigured
              ? `OpenAI-compatible ${caps.openaiModel} via ${caps.openaiBaseUrl}`
              : null,
            caps.anthropicConfigured ? `Anthropic ${caps.anthropicModel}` : null,
          ]
            .filter(Boolean)
            .join(", ")}). Not verified until a live run succeeds — failed calls fail loudly per engine — no mock fallback.`
        : "No AI engine keys configured — measurements will not run until an engine key is set (mock fallback disabled).",
    },
    {
      name: "telegramConnector",
      configured: Boolean(
        env?.TELEGRAM_BOT_TOKEN &&
          env?.TELEGRAM_WEBHOOK_SECRET &&
          (env?.OPENAI_API_KEY || env?.ANTHROPIC_API_KEY),
      ),
      description: "Telegram bot credentials and a copilot provider are configured.",
    },
    {
      name: "billing",
      configured: Boolean(env?.STRIPE_SECRET_KEY && env?.STRIPE_WEBHOOK_SECRET),
      description: "Stripe billing and webhook secrets are ready.",
    },
    {
      name: "monitoring",
      configured: Boolean(env?.SENTRY_DSN),
      description: "Runtime monitoring sink is configured.",
    },
  ];

  const checksWithStatus = checks.map((check) => ({
    status: check.configured ? "ready" : "optional",
    ...check,
  }));

  return {
    validEnvironmentShape: envResult.success,
    configuredChecks: checks.filter((check) => check.configured).length,
    totalChecks: checks.length,
    checks: checksWithStatus,
    liveMeasurement: {
      // "ready" would claim the provider call works; only a persisted
      // live run proves that. Report configuration, not readiness.
      ready: false,
      configured: caps.livePreferred,
      openaiBaseUrl: caps.openaiBaseUrl,
      openaiConfigured: caps.openaiConfigured,
      anthropicConfigured: caps.anthropicConfigured,
      openaiModel: caps.openaiModel,
      anthropicModel: caps.anthropicModel,
    },
  };
}
