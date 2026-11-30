# Design Notes — Kyzen UI

## Design quality gate (post Classic/Advanced work)

### Intent
- Classic remains the default evaluation surface for buyers.
- Advanced applies the visual density and score treatment from the provided measurement/overview templates without changing the product domain (AI visibility, not security compliance).

### Critique findings

**P0 (resolved or mitigated)**
- Branding consistency: Clarion remnants removed from code, env, health, and core docs in prior commits.
- Local CI fail-open (`|| true` on prisma) removed; local-ci is now fail-hard.
- UI mode preference is persisted and labeled in the header and side menu.

**P1 (accepted for now)**
- Full left sidebar (Overview / Measurements / Evidence / Settings) from the second mockup is not yet implemented. Advanced currently densifies the existing dashboard rather than introducing a new information architecture. Deferred to keep the sale demo surface stable.
- Circular score is CSS-only; a true SVG gauge with animated arc can be added later without blocking buyers.

**P2**
- Motion in Advanced could further match the staggered “enter” annotations from the measurement mockup (already partially applied via animation-delay on evidence cards).
- Dark theme tokens already match the cyan/teal accent language of the templates.

### Anti-slop checks applied
- No decorative gradients that obscure content.
- Numeric scores remain tabular and high-contrast.
- Toggle controls use clear labels (Classic / Advanced, Sample / Seeded).
- Empty and loading states remain explicit.

### Residual risk
Advanced density may feel abrupt on first load for buyers who never switch. Mitigated by defaulting to Classic and keeping the toggle discoverable in the header.
