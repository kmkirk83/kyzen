# Kyzen scoring — actual figures only

Scoring version `v2.0.0-actuals`. Every figure in the Engine Actuals panel
is computed from a real provider response persisted as an EvaluationRun.
Sample/seeded catalog scores are separate and labelled; mock runs never
enter engine actuals, and live measurement has **no silent mock fallback**
(mock requires `KYZEN_ALLOW_MOCK_MEASUREMENT=1` and no live engine).

## Engines
Gemini (`GEMINI_API_KEY`), OpenAI (`OPENAI_API_KEY`), Anthropic
(`ANTHROPIC_API_KEY`), Perplexity (`PERPLEXITY_API_KEY`), xAI
(`XAI_API_KEY`), Groq (`GROQ_API_KEY`). No key = **not configured**,
shown greyed, never simulated. A legacy credential in `OPENAI_API_KEY`
with `OPENAI_BASE_URL` pointed at Gemini/Groq/Perplexity/xAI is
attributed to that engine by base URL, not to OpenAI.

## Rank (actual)
Parsed from a numbered/bulleted list in the response: the brand's
1-based position among list items. No list, or brand absent from it =
**unranked** (null) — never estimated. Rank range = min–max + median
across engines that actually ranked the brand.

## Visibility score 0–100 (actual)
- Not mentioned: 0.
- Ranked #r in a list of n: `100 − ((r−1)/max(n,2)) × 60`.
- Mentioned but unranked: `35 + early-position bonus (0–25) + 5×mentions (cap 5)`, capped at 85.

## Security/trust score 0–100 (actual signals + one estimate)
- Citation presence: 10 per citation, cap 4 → 0–40
- Distinct cited domains: 7 each, cap 3 → 0–21
- HTTPS ratio of citations → 0–15
- Mean domain quality (**estimate**): .gov/.edu 1.0, major news/reference 0.9,
  .org 0.8, other 0.55, example/test 0 → 0–25
- No citations = 0. Citations are only URLs actually present in (or
  returned with) the response; none are manufactured, and URL liveness
  is not yet verified — that is the labelled estimate boundary.

## Share of voice
Brand mentions on an engine ÷ brand mentions across measured engines.
It is a share across engines, not vs competitors (competitor SoV lives
in Tenant Intelligence).

## Charts
Style switcher: Score / Rank / Share of voice / Citations / Security.
Chart switcher: Bars, Trend (line), Radar (visibility/security/citations/
mentions/rank per engine), Donut (share), Rank band, Heatmap
(engine × prompt), Table. Preference persists in localStorage.
