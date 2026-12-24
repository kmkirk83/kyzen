import type { SessionUser } from "@/lib/session";

/**
 * Onboarding organization save/resume logic.
 *
 * Security boundary:
 * - Creating a new organization issues an OWNER session for that tenant.
 * - Resuming an existing organization requires a valid signed session whose
 *   user holds a membership in that organization. Knowing a slug (or the
 *   owner email) is never sufficient on its own.
 * - Sole exception: when the operator explicitly sets DEMO_MODE=true (the
 *   public demo deployment), an owner-email match may resume the workspace.
 *   That mirrors the existing email-only demo login and must stay off for
 *   deployments holding real tenants.
 */

export type OnboardingOrgInput = {
  name: string;
  slug: string;
  ownerEmail: string;
};

type MembershipRow = {
  role: SessionUser["role"];
  user: { id: string; email: string; name: string | null };
};

type OrganizationRow = {
  id: string;
  name: string;
  slug: string;
  memberships: MembershipRow[];
};

/** Minimal Prisma surface used here, so tests can inject a fake client. */
export interface OnboardingOrgDb {
  organization: {
    findUnique(args: {
      where: { slug: string };
      include: { memberships: { include: { user: true } } };
    }): Promise<OrganizationRow | null>;
    create(args: {
      data: {
        name: string;
        slug: string;
        memberships: { create: { userId: string; role: "OWNER" } };
      };
    }): Promise<{ id: string; name: string; slug: string }>;
  };
  user: {
    upsert(args: {
      where: { email: string };
      create: { email: string; name: string };
      update: Record<string, never>;
    }): Promise<{ id: string; email: string; name: string | null }>;
  };
}

export type SaveOrganizationResult =
  | {
      ok: true;
      status: 200;
      mode: "persisted" | "resumed";
      organization: { id: string; name: string; slug: string; ownerEmail: string };
      message: string;
      session: SessionUser;
    }
  | { ok: false; status: 409; code: "ORG_SLUG_TAKEN"; error: string };

export async function saveOrganization(
  db: OnboardingOrgDb,
  input: OnboardingOrgInput,
  session: SessionUser | null,
  options: { demoMode: boolean },
): Promise<SaveOrganizationResult> {
  const name = input.name.trim();
  const slug = input.slug.trim();
  const ownerEmail = input.ownerEmail.trim().toLowerCase();

  const existing = await db.organization.findUnique({
    where: { slug },
    include: { memberships: { include: { user: true } } },
  });

  if (existing) {
    const sessionMembership =
      session && session.organizationId === existing.id
        ? existing.memberships.find((m) => m.user.id === session.userId)
        : undefined;
    const demoOwnerMembership =
      !sessionMembership && options.demoMode
        ? existing.memberships.find(
            (m) => m.role === "OWNER" && m.user.email.toLowerCase() === ownerEmail,
          )
        : undefined;
    const membership = sessionMembership ?? demoOwnerMembership;

    if (!membership) {
      // No tenant data beyond the slug the caller already supplied.
      return {
        ok: false,
        status: 409,
        code: "ORG_SLUG_TAKEN",
        error: `Organization slug "${slug}" is already taken. Sign in with an account that belongs to that workspace, or choose a different slug.`,
      };
    }

    return {
      ok: true,
      status: 200,
      mode: "resumed",
      organization: {
        id: existing.id,
        name: existing.name,
        slug: existing.slug,
        ownerEmail: membership.user.email,
      },
      message: "Existing organization resumed.",
      session: {
        userId: membership.user.id,
        email: membership.user.email,
        name: membership.user.name ?? undefined,
        organizationId: existing.id,
        role: membership.role,
      },
    };
  }

  const user = await db.user.upsert({
    where: { email: ownerEmail },
    create: { email: ownerEmail, name },
    update: {},
  });

  const organization = await db.organization.create({
    data: {
      name,
      slug,
      memberships: { create: { userId: user.id, role: "OWNER" } },
    },
  });

  return {
    ok: true,
    status: 200,
    mode: "persisted",
    organization: {
      id: organization.id,
      name: organization.name,
      slug: organization.slug,
      ownerEmail,
    },
    message: "Organization and OWNER membership created.",
    session: {
      userId: user.id,
      email: user.email,
      name: user.name ?? undefined,
      organizationId: organization.id,
      role: "OWNER",
    },
  };
}
