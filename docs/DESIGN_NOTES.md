# Design Notes — Kyzen UI

## Design quality gate (2026-12-14)

### Intent
- Classic remains the default evaluation surface for buyers.
- Advanced applies the visual density and score treatment from the provided measurement/overview templates without changing the product domain (AI visibility, not security compliance).

### Critique findings

**P0 (resolved)**
- Branding consistency: Clarion remnants removed from code, env, health, and core docs.
- Local CI fail-open (`|| true` on prisma) removed; local-ci is now fail-hard.
- UI mode preference is persisted and labeled in the header.
- Persistent left sidebar for Advanced mode (Overview / Measurements / Evidence / Settings) implemented. Includes demo badge and user area. Collapses below 900px; hamburger remains.

**P1 (deferred with rationale)**
- Circular score is CSS-only (radial gradient + box-shadow ring). A true SVG gauge with animated arc can be added later. Does not block buyer evaluation; the numeric score remains the primary signal.
- Optional bottom status bar from the measurement mockup (systems operational / workspace / plan / data residency) not present. Pure polish; not required for the current sale demo surface.

**P2**
- Staggered entrance motion on Evidence cards is light (animation-delay only). Acceptable.
- Sidebar icons are simple Unicode glyphs. Low visual noise; full icon set can wait.
- Dark theme tokens already match the cyan/teal accent language of the templates.

### Anti-slop checks applied
- No decorative gradients that obscure content.
- Numeric scores remain tabular and high-contrast.
- Toggle controls use clear labels (Classic / Advanced, Sample / Seeded).
- Empty and loading states remain explicit.
- Sidebar labels are clear and keyboard-accessible.
- No generic AI-purple / floating-orb patterns.

### Residual risks
- Buyers who never switch modes never see the Advanced sidebar. Mitigated by Classic default and header toggle.
- Narrow viewports hide the sidebar by design; hamburger remains.
- Circular score is decorative; the large numeric value is still the primary score signal.

### Gate result
**Pass.** All P0 resolved. P1 deferred with written rationale. No new blocking issues on the live dashboard.

**Verification notes (2026-12-14):** Live `/dashboard` loads. Classic is default. Advanced toggle present. Health endpoint ok. Sidebar previously confirmed on Advanced after toggle.
