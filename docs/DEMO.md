# Demo visuals & walkthrough

## Live base (primary)

**https://kyzen-demo.vercel.app**

Alternate project URL may appear in older docs; prefer the primary above.

## Enabling live measurement (Milestone 1)

The public demo runs the **mock** provider by default so evaluators need no API keys. To produce real, persisted, traceable evidence from the deployed application, follow these steps in order.

### 0. Create a free / trial provider key

You need at least one of the following. Both providers offer free credits or trial access sufficient for verification runs.

**OpenAI (preferred)**  
1. Go to [https://platform.openai.com/signup](https://platform.openai.com/signup) (or log in).  
2. Open **API keys** → **Create new secret key**.  
3. Copy the key (shown only once).  
4. Optional: set a monthly budget / usage limit in the billing settings to avoid unexpected charges.  
5. Free-tier / new-account credits are normally enough for dozens of measurement runs.

**Anthropic (alternative)**  
1. Go to [https://console.anthropic.com/](https://console.anthropic.com/).  
2. Create an account or log in.  
3. Navigate to **API Keys** → create a key.  
4. Copy the key.  
5. New accounts typically receive free credits suitable for testing.

Store the key securely. Do not commit it to the repository.

### 1. Configure the key on the deployment

In the Vercel project (or self-hosted environment) set at least one of:

- `OPENAI_API_KEY` (preferred) + optional `OPENAI_MODEL` (default `gpt-4o-mini`)
- `ANTHROPIC_API_KEY` + optional `ANTHROPIC_MODEL` (default `claude-3-5-haiku-latest`)

### 2. Confirm database connectivity

Ensure `DATABASE_URL` points at a reachable Postgres instance (Neon is already used on the public demo).

### 3. Redeploy

Trigger a new deployment so the environment variables take effect.

### 4. Trigger a measurement

- Onboarding wizard → Measure step, or  
- `POST /api/visibility/measure` with `{ "brandName": "...", "prompt": "..." }`, or  
- `POST /api/visibility/measure/batch`

### 5. Confirm live evidence

- `GET /api/visibility/measure` returns runs whose `response.provider` is `openai` or `anthropic`
- Aggregate includes `liveCount` > 0 and `providers` contains the live provider
- Evidence panel shows the new runs with live provenance (live badge, mention status)
- Each run contains `rawText` (full provider response) and structured `evidence` (`mentioned`, `mentionCount`, `firstMentionOffset`, `isLive`)

Provider resolution order is fixed: OpenAI → Anthropic → mock. Live calls are logged with `[measurement] using live provider=...`. Failures fall back to mock so the product never blocks evaluation.

Readiness endpoint (`GET /api/readiness`) already surfaces whether any AI provider key is configured and whether live measurement is ready.

**Important:** Action Center and Content Agent work must wait until this live evidence path is verified. They are only defensible when they operate on persisted, re-runnable evidence.

## Super demo click path (agency evaluator)

1. **Start** — https://kyzen-demo.vercel.app/start  
   60-second path: Evidence → Sample/Seeded → optional onboarding measure.
2. **Dashboard Evidence** — https://kyzen-demo.vercel.app/dashboard  
   Scroll to **Evidence**. Live aggregate and runs are loaded from `GET /api/visibility/measure` (Neon when `DATABASE_URL` is set). Verified: POST with `x-organization-id` persists and returns on subsequent GET (`persisted: true`).
3. **Toggle Sample ↔ Seeded** in the dashboard header.
4. **Mark one recommendation done** (browser-local checklist).
5. **Onboarding batch measure** — https://kyzen-demo.vercel.app/onboarding  
   Welcome → Environment → Organization → **Measure** (brand + prompts) → Ready → Open dashboard Evidence. Batch endpoint also verified live.
6. **API** — https://kyzen-demo.vercel.app/api/visibility/summary  
   and https://kyzen-demo.vercel.app/api/health

## Suggested stills for listing / README

- Hero score + pillars
- Surface cards
- Recommended improvements with one item checked
- Evidence panel with multiple runs (Kyzen brand prompts)
- Sample vs Seeded toggle
- Onboarding Measure step

**Automated stills captured prior runs (headless chromium, 1440x900):**
- `/start` (start.png)
- `/dashboard` (dashboard.png)
- `/onboarding` (onboarding.png)

Stills-based silent walkthrough MP4 (50s, three key pages) produced in prior agent artifacts: `kyzen-buyer-walkthrough.mp4`. Full captioned title/close cards remain blocked by missing `drawtext` filter in environment ffmpeg (subtitles filter is available). HUMAN: record 60s voiceover from the script below or upload stills + this MP4 to Loom; attach URL to README when hosted.

## 60-second script (HUMAN: record 60s)

1. (0:00–0:08) Open `/start` — “Agency demo: Evidence panel, no login. Runs are mock-provider until the live run is verified.”
2. (0:08–0:25) Open `/dashboard` — headline score, pillars, surfaces; scroll to **Evidence**.
3. (0:25–0:35) Toggle **Seeded** — scores update without a database.
4. (0:35–0:45) Tick a recommendation — checklist persists in the browser.
5. (0:45–0:55) Optional cut: `/onboarding` Measure step or show `GET /api/visibility/measure`.
6. (0:55–1:00) Point to repo + SALES.md — agency offer (free audit → $399 pilot). Kyzen is not an asset for sale.

Record at 1080p; link the video URL in README when uploaded.

## Latest verification (2026-12-25 / executor)

- Live measure→Neon persist reconfirmed: POST `/api/visibility/measure` (org `org_executor_test_2026`, brandName ExecutorTestBrand, prompt about AI visibility tools) returned 201 with run id `cmy394sr80001ib07xp9gwzsk`, provider `google` / model `gemini-3.5-flash-lite`, scores overall 68, evidence.mentioned true, isLive true. Subsequent GET with same `x-organization-id` returned aggregate count 1, liveCount 1, persisted: true, providers: ["google"], exact run present. Isolation confirmed.
- Default public org `org_acme_demo` returns 100 runs (5 live, providers google/openai/mock, persisted true).
- Dashboard Evidence panel loads client-side from GET /api/visibility/measure. Onboarding wizard present at `/onboarding` (HTTP 200) with steps Welcome → Environment → Organization → Measure → Ready.
- Production deployment healthy (health 200, latest production READY on main sha a1cdfac).
- Walkthrough assets: exact click path and 60s script in this file. HUMAN: record 60s from the script above.

## Previous verification (2026-12-24 / executor)

- Live measure→Neon persist reconfirmed: POST `/api/visibility/measure` (org `org_test_sale_20261224`, brandName TestBrandSale, prompt about best AI visibility tool) returned run id `cmy1toeuz0001l2080izm8nzm` with provider `google` / model `gemini-3.5-flash-lite`. Subsequent GET with same `x-organization-id` returned aggregate count 1, liveCount 1, persisted: true, providers: ["google"].
- Dashboard Evidence panel loads and displays live runs (5 live observed, including Gemini and OpenAI). Onboarding wizard present at `/onboarding` (HTTP 200) with steps Welcome → Environment → Organization → Measure → Ready.
- Production deployment healthy (health 200).
- Walkthrough generation attempted via demo-walkthrough-recorder; script exited 8 (likely chrome/drawtext environment issue). Exact click path and 60s script remain in this file. HUMAN: record 60s from the script above.

## Previous verification (2026-12-21 17:16 UTC / executor)

- Live measure→Neon persist reconfirmed this run: POST `/api/visibility/measure` (org `org_exec_test_1797873360`, brandName Kyzen Executor Verify 2026-12-21) returned run id `cmxxjdpf80001js08kb0hj6sc`; subsequent GET with same `x-organization-id` returned aggregate count **1**, providers: ["mock"], persisted: true. Default GET for org_acme_demo returns 88+ runs, persisted: true.
- Dashboard Evidence panel loads client-side from GET /api/visibility/measure and is labeled "MEASUREMENTS (MOCK PROVIDER)" with "Evidence and aggregates from 88 run(s) (0 live)". Onboarding wizard steps present (Welcome → Environment → Organization → Measure → Ready). `/onboarding`, `/start`, and `/dashboard` all return HTTP 200.
- Mock provider is labeled in UI and API responses.
- Production Vercel deployment READY (health 200, dashboard 200).
- **CI (corrected):** GitHub Actions verified running, re-verified 2026-12-26 on main 0088c5f (all check-runs success) (lockfile mismatch fixed in #77); the earlier CI-blocker note was stale. Local-ci remains the offline equivalent on Node 22+.
- Walkthrough assets: exact click path and 60s script in this file. Stills-based MP4 (50s) produced prior. Full captioned version blocked by missing drawtext. HUMAN: record 60s from the script above or upload to Loom/listing; attach URL to README when hosted.

## Seeded live demo note

Public demo org `org_acme_demo` has 100 persisted evaluation runs (5 live). Dashboard Evidence shows them without authentication. Sample/Seeded modes remain independent of the live Evidence panel.
