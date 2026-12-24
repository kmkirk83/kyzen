import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Regression guard for the 2026-12-24 KPI-card collapse: the reference
 * overview classes rendered as bare inline text because no stylesheet
 * defined their base rules (advanced-ui.css only overrode columns under
 * [data-ui="advanced"]). Every class the overview markup relies on for
 * card layout must have a base (unscoped) rule in visual.css, which
 * loads last, so both Classic and Advanced render real cards.
 */
const visualCss = readFileSync(join(process.cwd(), "app/visual.css"), "utf8");
const overview = readFileSync(
  join(process.cwd(), "components/dashboard/ReferenceOverview.tsx"),
  "utf8",
);

function hasBaseRule(className: string) {
  // A selector line starting with the class (not scoped under [data-ui=...]).
  return new RegExp(`(^|\\n|, )\\.${className}\\b[^\\n{]*\\{`).test(visualCss);
}

describe("dashboard reference overview CSS", () => {
  const required = [
    "referenceOverview",
    "referenceMetricGrid",
    "referenceMetricCard",
    "referenceMetricIcon",
    "referenceMetricLabel",
    "referenceInsightCard",
    "referenceAnalyticsGrid",
    "referenceInsightGrid",
    "dashboardPhonePreview",
  ];

  it.each(required)("defines a base rule for .%s", (className) => {
    expect(overview.includes(className) || className === "dashboardPhonePreview").toBe(true);
    expect(hasBaseRule(className)).toBe(true);
  });

  it("lays the KPI row out as a grid and stacks it on narrow screens", () => {
    expect(visualCss).toMatch(/\.referenceMetricGrid\s*\{[^}]*display:\s*grid/);
    expect(visualCss).toMatch(
      /@media \(max-width: 560px\)[\s\S]*?\.referenceMetricGrid\s*\{\s*grid-template-columns:\s*minmax\(0,\s*1fr\)/,
    );
  });

  it("reserves space for the wide-screen phone preview so it cannot overlap cards", () => {
    expect(visualCss).toMatch(
      /@media \(min-width: 1450px\)[\s\S]*?\[data-ui="advanced"\] \.referenceOverview\s*\{\s*padding-right:/,
    );
    expect(visualCss).toMatch(/\.dashboardPhonePreview\s*\{\s*display:\s*none/);
  });

  it("keeps reduced-motion overrides for the KPI cards", () => {
    expect(visualCss).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.referenceMetricCard/,
    );
  });
});
