/**
 * Report share links: token lifecycle + tenant isolation.
 * Runs against the in-memory fallback (no DATABASE_URL in test env).
 */
import { verifyApiKey } from "@/lib/api-keys";
import {
  clampExpiryDays,
  createReportShare,
  listReportShares,
  revokeReportShare,
  verifyReportShare,
} from "@/lib/report-share";

describe("report share links", () => {
  it("creates a token that resolves to exactly its own organization", async () => {
    const a = await createReportShare({ organizationId: "org_a", userId: "u1", brand: "Acme" });
    const b = await createReportShare({ organizationId: "org_b", userId: "u2", brand: "Beta" });
    expect(a.raw.startsWith("kyzshr_")).toBe(true);
    expect(await verifyReportShare(a.raw)).toMatchObject({ organizationId: "org_a", brand: "Acme" });
    expect(await verifyReportShare(b.raw)).toMatchObject({ organizationId: "org_b", brand: "Beta" });
  });

  it("rejects garbage, truncated, and unknown tokens", async () => {
    expect(await verifyReportShare("nope")).toBeNull();
    expect(await verifyReportShare("kyzshr_short")).toBeNull();
    expect(await verifyReportShare(`kyzshr_${"0".repeat(64)}`)).toBeNull();
    expect(await verifyReportShare(null)).toBeNull();
  });

  it("share token cannot be replayed as an API key", async () => {
    const { raw } = await createReportShare({ organizationId: "org_a", userId: "u1" });
    expect(await verifyApiKey(raw)).toBeNull();
  });

  it("revocation is tenant-scoped and kills the link", async () => {
    const { raw, record } = await createReportShare({ organizationId: "org_a", userId: "u1" });
    expect(await revokeReportShare("org_b", record.id)).toBe(false);
    expect(await verifyReportShare(raw)).not.toBeNull();
    expect(await revokeReportShare("org_a", record.id)).toBe(true);
    expect(await verifyReportShare(raw)).toBeNull();
  });

  it("lists only the caller's shares without token material", async () => {
    await createReportShare({ organizationId: "org_list", userId: "u1", brand: "Listed" });
    const shares = await listReportShares("org_list");
    expect(shares).toHaveLength(1);
    expect(shares[0].brand).toBe("Listed");
    expect(JSON.stringify(shares)).not.toContain("kyzshr_");
    expect(await listReportShares("org_other")).toHaveLength(0);
  });

  it("clamps expiry to 1–90 days, default 30", () => {
    expect(clampExpiryDays(undefined)).toBe(30);
    expect(clampExpiryDays(0)).toBe(1);
    expect(clampExpiryDays(365)).toBe(90);
    expect(clampExpiryDays(14)).toBe(14);
  });
});
