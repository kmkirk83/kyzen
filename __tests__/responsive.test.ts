import fs from "fs";
import path from "path";
const css = fs.readFileSync(path.join(__dirname, "..", "app", "responsive.css"), "utf8");
const layout = fs.readFileSync(path.join(__dirname, "..", "app", "layout.tsx"), "utf8");
const panel = fs.readFileSync(
  path.join(__dirname, "..", "app", "dashboard", "components", "EngineActualsPanel.tsx"),
  "utf8",
);

describe("responsive scale layer", () => {
  test("imported last in layout", () => {
    expect(layout.indexOf("responsive.css")).toBeGreaterThan(layout.indexOf("visual.css"));
  });
  test("covers phone, tablet, desktop breakpoints", () => {
    for (const bp of ["400px", "560px", "640px", "768px", "1100px"]) {
      expect(css).toContain(bp);
    }
  });
  test("tap targets at least 44px and no page widening", () => {
    expect(css).toContain("min-height: 44px");
    expect(css).toContain("overflow-x: clip");
  });
  test("engine table becomes cards with data labels on phone", () => {
    expect(css).toContain("attr(data-label)");
    expect(panel).toContain('data-label="Visibility"');
    expect(panel).toContain("actualsBarRow");
    expect(panel).toContain("actualsSwitch");
  });
});
