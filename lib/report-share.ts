import { createHash, randomBytes } from "crypto";

/**
 * Tokenized public share links for the white-label /report.
 *
 * Storage: reuses the ApiKey table (hashed token, organizationId,
 * expiresAt, revokedAt) with scope "report:share" — no schema migration
 * needed against the production Neon database. The stored hash is
 * domain-separated ("report-share:" prefix) and tokens use a distinct
 * "kyzshr_" prefix, so a share token can never be replayed as an API
 * key (verifyApiKey requires "kyz_" and hashes without the prefix).
 *
 * A token resolves to exactly one organization; the public endpoint
 * only ever reads that organization's actuals.
 */

export const REPORT_SHARE_SCOPE = "report:share";
const LABEL_PREFIX = "report-share:";
const MAX_EXPIRY_DAYS = 90;
export const DEFAULT_EXPIRY_DAYS = 30;

export type ReportShareRecord = {
  id: string;
  organizationId: string;
  brand: string;
  createdAt: string;
  expiresAt: string;
  revokedAt?: string;
};

type MemoryShare = ReportShareRecord & { hashedToken: string; userId: string };
const memoryShares: MemoryShare[] = [];

export function hashShareToken(raw: string) {
  return createHash("sha256").update(`report-share:${raw}`).digest("hex");
}

export function generateShareToken(): { raw: string; hashedToken: string } {
  const raw = `kyzshr_${randomBytes(32).toString("hex")}`;
  return { raw, hashedToken: hashShareToken(raw) };
}

export function clampExpiryDays(days: unknown): number {
  const n = typeof days === "number" && Number.isFinite(days) ? Math.floor(days) : DEFAULT_EXPIRY_DAYS;
  return Math.min(Math.max(n, 1), MAX_EXPIRY_DAYS);
}

function brandFromLabel(label: string): string {
  return label.startsWith(LABEL_PREFIX) ? label.slice(LABEL_PREFIX.length) : "Client";
}

export async function createReportShare(input: {
  organizationId: string;
  userId: string;
  brand?: string;
  expiresInDays?: unknown;
}): Promise<{ raw: string; record: ReportShareRecord }> {
  const brand = (input.brand?.trim() || "Client").slice(0, 80);
  const expiresAt = new Date(Date.now() + clampExpiryDays(input.expiresInDays) * 86_400_000);
  const { raw, hashedToken } = generateShareToken();

  if (process.env.DATABASE_URL?.trim()) {
    const { prisma } = await import("@/lib/prisma");
    const row = await prisma.apiKey.create({
      data: {
        organizationId: input.organizationId,
        userId: input.userId,
        label: `${LABEL_PREFIX}${brand}`,
        hashedKey: hashedToken,
        scopes: REPORT_SHARE_SCOPE,
        expiresAt,
      },
    });
    return {
      raw,
      record: {
        id: row.id,
        organizationId: row.organizationId,
        brand,
        createdAt: row.createdAt.toISOString(),
        expiresAt: expiresAt.toISOString(),
      },
    };
  }

  const record: MemoryShare = {
    id: `share_${randomBytes(8).toString("hex")}`,
    organizationId: input.organizationId,
    userId: input.userId,
    brand,
    hashedToken,
    createdAt: new Date().toISOString(),
    expiresAt: expiresAt.toISOString(),
  };
  memoryShares.push(record);
  return {
    raw,
    record: {
      id: record.id, organizationId: record.organizationId, brand: record.brand,
      createdAt: record.createdAt, expiresAt: record.expiresAt,
    },
  };
}

/** Resolve a public token to its single tenant, or null if invalid/expired/revoked. */
export async function verifyReportShare(
  raw: string | null | undefined,
): Promise<{ organizationId: string; brand: string; expiresAt: string } | null> {
  if (!raw?.startsWith("kyzshr_") || raw.length < 40) return null;
  const hashedToken = hashShareToken(raw);

  if (process.env.DATABASE_URL?.trim()) {
    try {
      const { prisma } = await import("@/lib/prisma");
      const row = await prisma.apiKey.findFirst({
        where: { hashedKey: hashedToken, scopes: REPORT_SHARE_SCOPE },
      });
      if (!row || row.revokedAt) return null;
      if (!row.expiresAt || row.expiresAt.getTime() < Date.now()) return null;
      await prisma.apiKey
        .update({ where: { id: row.id }, data: { lastUsedAt: new Date() } })
        .catch(() => undefined);
      return {
        organizationId: row.organizationId,
        brand: brandFromLabel(row.label),
        expiresAt: row.expiresAt.toISOString(),
      };
    } catch (err) {
      console.error("Report share verify failed", err);
      return null;
    }
  }

  const record = memoryShares.find((s) => s.hashedToken === hashedToken);
  if (!record || record.revokedAt) return null;
  if (Date.parse(record.expiresAt) < Date.now()) return null;
  return {
    organizationId: record.organizationId,
    brand: record.brand,
    expiresAt: record.expiresAt,
  };
}

export async function listReportShares(organizationId: string): Promise<ReportShareRecord[]> {
  if (process.env.DATABASE_URL?.trim()) {
    const { prisma } = await import("@/lib/prisma");
    const rows = await prisma.apiKey.findMany({
      where: { organizationId, scopes: REPORT_SHARE_SCOPE },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    type Row = {
      id: string; organizationId: string; label: string; createdAt: Date;
      expiresAt: Date | null; revokedAt: Date | null;
    };
    return rows.map((row: Row) => ({
      id: row.id,
      organizationId: row.organizationId,
      brand: brandFromLabel(row.label),
      createdAt: row.createdAt.toISOString(),
      expiresAt: row.expiresAt?.toISOString() ?? "",
      revokedAt: row.revokedAt?.toISOString(),
    }));
  }
  return memoryShares
    .filter((s) => s.organizationId === organizationId)
    .map((s) => ({
      id: s.id, organizationId: s.organizationId, brand: s.brand,
      createdAt: s.createdAt, expiresAt: s.expiresAt, revokedAt: s.revokedAt,
    }));
}

/** Revoke only within the caller's organization. Returns false if not found there. */
export async function revokeReportShare(organizationId: string, id: string): Promise<boolean> {
  if (process.env.DATABASE_URL?.trim()) {
    const { prisma } = await import("@/lib/prisma");
    const result = await prisma.apiKey.updateMany({
      where: { id, organizationId, scopes: REPORT_SHARE_SCOPE, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return result.count > 0;
  }
  const record = memoryShares.find(
    (s) => s.id === id && s.organizationId === organizationId && !s.revokedAt,
  );
  if (!record) return false;
  record.revokedAt = new Date().toISOString();
  return true;
}
