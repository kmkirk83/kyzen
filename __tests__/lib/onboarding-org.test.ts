import { saveOrganization, type OnboardingOrgDb } from "@/lib/onboarding-org";
import type { SessionUser } from "@/lib/session";

const owner = { id: "user_owner", email: "owner@example.com", name: "Owner" };
const existingOrg = {
  id: "org_existing",
  name: "Kyzen Demo Live",
  slug: "kyzendemolive",
  memberships: [{ role: "OWNER" as const, user: owner }],
};

function fakeDb(existing: typeof existingOrg | null): OnboardingOrgDb & {
  created: unknown[];
} {
  const created: unknown[] = [];
  return {
    created,
    organization: {
      findUnique: async () => existing,
      create: async (args) => {
        created.push(args);
        return { id: "org_new", name: args.data.name, slug: args.data.slug };
      },
    },
    user: {
      upsert: async (args) => ({ id: "user_new", email: args.where.email, name: args.create.name }),
    },
  };
}

const input = { name: "Kyzen Demo Live", slug: "kyzendemolive", ownerEmail: "Owner@Example.com" };

describe("saveOrganization", () => {
  it("creates a new organization and issues an OWNER session", async () => {
    const db = fakeDb(null);
    const result = await saveOrganization(db, input, null, { demoMode: false });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.mode).toBe("persisted");
    expect(result.organization.slug).toBe("kyzendemolive");
    expect(result.organization.ownerEmail).toBe("owner@example.com");
    expect(result.session).toMatchObject({ organizationId: "org_new", role: "OWNER" });
    expect(db.created).toHaveLength(1);
  });

  it("resumes an existing organization for a session member", async () => {
    const session: SessionUser = {
      userId: owner.id,
      email: owner.email,
      organizationId: existingOrg.id,
      role: "OWNER",
    };
    const result = await saveOrganization(fakeDb(existingOrg), input, session, {
      demoMode: false,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.mode).toBe("resumed");
    expect(result.organization.id).toBe(existingOrg.id);
    expect(result.session.userId).toBe(owner.id);
  });

  it("rejects an existing slug without legitimate access, leaking no tenant data", async () => {
    const result = await saveOrganization(fakeDb(existingOrg), input, null, {
      demoMode: false,
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.status).toBe(409);
    expect(result.code).toBe("ORG_SLUG_TAKEN");
    expect(result.error).not.toContain(owner.email);
    expect(result.error).not.toContain(existingOrg.id);
    expect(result.error).not.toContain(existingOrg.name);
  });

  it("rejects a session that belongs to a different organization", async () => {
    const session: SessionUser = {
      userId: owner.id,
      email: owner.email,
      organizationId: "org_someone_else",
      role: "OWNER",
    };
    const result = await saveOrganization(fakeDb(existingOrg), input, session, {
      demoMode: false,
    });
    expect(result.ok).toBe(false);
  });

  it("rejects owner-email-only resume outside demo mode, allows it in demo mode", async () => {
    const denied = await saveOrganization(fakeDb(existingOrg), input, null, {
      demoMode: false,
    });
    expect(denied.ok).toBe(false);

    const resumed = await saveOrganization(fakeDb(existingOrg), input, null, {
      demoMode: true,
    });
    expect(resumed.ok).toBe(true);
    if (!resumed.ok) return;
    expect(resumed.mode).toBe("resumed");
    expect(resumed.session).toMatchObject({ userId: owner.id, role: "OWNER" });
  });

  it("rejects demo-mode resume when the email is not the owner", async () => {
    const result = await saveOrganization(
      fakeDb(existingOrg),
      { ...input, ownerEmail: "stranger@example.com" },
      null,
      { demoMode: true },
    );
    expect(result.ok).toBe(false);
  });
});
