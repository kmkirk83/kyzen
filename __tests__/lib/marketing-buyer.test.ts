import { tiers, faqs, competitors } from "@/lib/marketing";

describe("buyer-fix marketing copy", () => {
  it("every tier has a buy/book CTA and href", () => {
    for (const t of tiers) {
      expect(t.cta.length).toBeGreaterThan(3);
      expect(t.href.startsWith("/onboarding")).toBe(true);
    }
  });
  it("pilot is framed done-for-you vs self-serve Agency", () => {
    const pilot = tiers.find((t) => t.name === "Pilot")!;
    const agency = tiers.find((t) => t.name === "Agency")!;
    expect(pilot.per).toContain("done for you");
    expect(pilot.features.join(" ")).toContain("set up for you");
    expect(pilot.features.join(" ")).toContain("review call");
    expect(agency.per).toContain("self-serve");
  });
  it("engine story is honest: Gemini live, others not_configured, never simulated", () => {
    const all = JSON.stringify({ tiers, faqs });
    expect(all).toContain("Gemini");
    expect(all).toContain("not_configured");
    expect(all).not.toContain("per engine\"");
    expect(all).not.toMatch(/OpenAI \(Gemini/);
  });
  it("compare index has competitors to list", () => {
    expect(Object.keys(competitors).sort()).toEqual(["otterly", "peec", "profound"]);
  });
});
