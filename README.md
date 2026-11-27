# CampusFest 2025 — Attendee Growth Strategy & Growth Center (`Challenge A`)

**Candidate:** Aditya Raj Kaushik  
**Selected Challenge:** Challenge A — Attendee Growth *(Maximize actual verified external attendees)*  
**Selected Tier-1 City:** Bengaluru  
**Live App URL:** `<PASTE_YOUR_VERCEL_URL_HERE>` *(deploy `growth-center/` from GitHub)*  
**GitHub Repository:** [github.com/Aditya001-max/RISA-labs-assignment](https://github.com/Aditya001-max/RISA-labs-assignment)

> [!IMPORTANT]
> **Evaluator Note — AI Assistant & Gemini API Key Behavior:**
> The deployed application uses `GEMINI_API_KEY` (`gemini-2.5-flash` via Google AI Studio) to power **AI Assistant** function calling.
> - **Automatic Resilient Fallback:** If the server-side `GEMINI_API_KEY` is missing, rate-limited, expired, or fails for any reason, `/api/chat` **never breaks**—it automatically falls back to the built-in **Grounded Local Tool Engine**, executing the same 8 deterministic analytics tools directly against live Supabase/store data and noting the fallback transparently.
> - **Bring Your Own Gemini Key (No Redeploy Needed):** To test live **Gemini 2.5 Flash** function calling with your own key at any time, click the **Settings (`sliders` icon)** in the top navigation bar (or **Gemini Key** inside the mobile menu) → **Connect Gemini Key**, paste a free Google AI Studio key (`AIza...` kept in browser memory only), and click **Talk to Assistant**.

---

## 1. Deliverables Included

| Deliverable | Path | Purpose |
|---|---|---|
| **3-Slide Strategy Deck (PDF)** | [`RISA_Growth_APM_Attendee_Strategy.pdf`](./RISA_Growth_APM_Attendee_Strategy.pdf) | Executive strategy for Bengaluru: root-cause diagnosis, funnel math (`2,050` → `2,750` Base / `3,350` Stretch), 5 RICE-prioritized growth bets, ₹300k budget reallocation, and 48–72h operational guardrails. |
| **Growth Center Web App** | [`growth-center/`](./growth-center) | Full-stack Next.js 15 + TypeScript + Supabase Postgres + Gemini 2.5 Flash analytics dashboard, Channel Diagnostics, Budget Reallocation Simulator, Execution Manager, Decision Guardrails, and on-demand floating **AI Assistant**. |
| **Source Datasets** | [`Datasets/`](./Datasets) | Original `Attendee Dataset.xlsx` (transformed via Python into [`growth-center/data/seed.json`](./growth-center/data/seed.json)). |

---

## 2. Application Architecture & UI/UX Overview

The Growth Center (`growth-center/`) follows an Apple / Linear / Stripe-inspired minimalist interface built on a crisp neutral system (`#FFFFFF` canvas, `#F7F7F5` secondary surface, `#171717` / `#737373` hierarchy, `#EAEAEA` borders, and a restrained `#2563EB` accent):

- **Overview:** Executive progress hero (`ArcGauge` tracking verified visitors vs. active plan goal + projected visitors + Day 1 / Day 2 / Walk-in split), 4 KPI summary cards (`SparkCard`), 6-stage deduplicated Conversion Funnel, interactive Campaign Velocity chart (`Registrations`, `Gate Check-ins`, `Daily Spend` with milestone `As-Of Date` scrubber), Visitor Mix breakdown (`DonutCard`), and Data Hygiene Audit.
- **Channels (`Diagnose`):** Searchable and verdict-filtered channel unit-economics table (`SCALE`, `WATCH`, `CAP / RESTRUCTURE`, `STOP`), expandable row inspection drawer with 1-click task creation, and interactive **Budget Reallocation Simulator** (preset INR shifts + custom amount modeling forgone/gained visitors and applying shifts directly to plan).
- **Execution (`Manage`):** Persistent campaign budget & status controls (`+₹5k Spend` test action, inline budget edits, collapsible `+ New Campaign` form) paired with an Action Items task board (`All` / `Open` / `Done` filter, 1-click status cycling, task creation/deletion).
- **Guardrails:** The 5 RICE-ranked bets wired dynamically to live `₹/visitor` and `Reg → Vis %` metrics alongside pre-committed **Scale**, **Change / Pivot**, and **Stop / Cap** thresholds.
- **On-Demand Floating AI Assistant:**
  - Stays **closed on initial page load** so it never obstructs browsing.
  - Opens cleanly via the **`Talk to Assistant`** navigation trigger into a floating bottom-right desktop panel (`400px`) or responsive mobile bottom-sheet (`86dvh` with safe-area padding).
  - Supports **Minimize**, **Close**, **`Escape`**, **click-outside**, suggested starter prompts, proper Markdown rendering (`MarkdownText.tsx`), **Copy response**, and interactive **Confirm & Apply** cards for AI-proposed tasks and budget updates.

---

## 3. Data Hygiene & Source Integrity Rules (`Attendee Dataset.xlsx`)

Per the source workbook's `Read me` and `Field guide` tabs, [`growth-center/src/lib/analytics.ts`](./growth-center/src/lib/analytics.ts) enforces strict hygiene before computing any metric:

1. **ID Deduplication (Import Retries):**
   - `Daily Marketing`: `483` → **`481`** unique rows (`2` duplicates removed)
   - `Registration History`: `5,911` → **`5,907`** rows (`4` duplicates removed)
   - `Check-ins`: `3,390` → **`3,370`** rows (`20` duplicates removed)
2. **External Population Filtering:**
   - `People`: `3,685` → **`3,625 external`** (excludes `40` internal, `10` staff, `10` test profiles)
   - `Registrations`: `2,840` → **`2,800 external`** (`40` non-external registrations excluded)
3. **Verified Attendance Filtering:**
   - Only `person_type === 'external' && result === 'admitted' && verification === 'verified'` qualifies: **`3,250` valid gate scans** representing **`2,050` unique external visitors** (`1,925` registered attendees + `125` walk-ins), excluding `120` denied/unverified check-ins (`50` denied + `30` pending/unverified + non-external scans).
4. **Point-in-Time Snapshot Isolation (`Asia/Kolkata`, IST `+05:30`):**
   - Selecting any **`As-Of Date`** filters every table strictly to `<= T 23:59:59+05:30` and resolves `Targets` (`2025-01-15` Launch Plan vs. `2025-03-15` Revised Plan) and `Registration History` to their latest eligible snapshot without future leakage.

---

## 4. Research, Planning Assumptions & RICE Prioritization Framework

### City & Audience Research (Bengaluru Cluster)
- **Tier-1 Selection Rationale:** Bengaluru concentrates `100+` engineering, design, and undergraduate campuses (`RVCE`, `PES`, `BMS`, `Christ`, `IISc`, `IIIT-B`) connected along Namma Metro corridors, minimizing weekend travel friction for a 2-day fest (`Apr 12–13`).
- **Observed Demand & Intent Signals:** Out of `3,625` identified external people, peer/high-intent channels (`C01`, `C04`, `C05`) generated **`1,027` brochure downloads** and **`227` pre-event questions**—proving students evaluate schedule/workshop utility before showing up. Meanwhile, `C02` (Paid Social) + `C03` (Creators) consumed **`55.5%` (`₹152,000`)** of actual spend (`₹274,000`), drove **`160` of `229` opt-outs**, and suffered **`~40–41%` confirmed no-show rates**.

### Explicit Planning Assumptions *(Separated from Observed Data)*
1. **Modeled Physical Venue Cap (Assumption):** `3,500 visitors/day` / `4,500 2-day unique` ceiling — not present in `Attendee Dataset.xlsx`; explicitly bounded so our `2,750` (Base) and `3,350` (Stretch) projections remain operationally feasible.
2. **Budget Shift Linearity (Assumption):** Marginal ROI models assume historical average `₹/visitor` scales linearly across moderate shifts (`₹10k–₹60k`) before saturation; live 48–72h guardrails monitor diminishing returns.
3. **Recovery Yield (Assumption):** Automated T-24h WhatsApp QR pass reminders + instant approval of `88` waitlisted registrants are modeled to recover `+240` confirmed/waitlisted visitors at low marginal cost (`₹25,000`).

### RICE Prioritization (`Reach × Impact × Confidence ÷ Effort`, `₹300,000` Cap)

| Rank | Strategy Bet | Budget | Owner | RICE Score | Decision | Modeled Lift |
|---:|---|---:|---|---:|---|---|
| **1** | **College Club Cohort Passes (`C04`)** | ₹75,000 | Meera Iyer | **9.2** | Double Down | **+420 visitors** |
| **2** | **Two-Sided Squad Referral Loop (`C05`)** | ₹55,000 | Dev Malhotra | **8.6** | Double Down | **+310 visitors** |
| **3** | **T-24h Pass Nudges & Waitlist Rescue** | ₹25,000 | Meera Iyer | **8.4** | Double Down | **+240 visitors** |
| **4** | **Campus Rep Check-in Bounties (`C01`)** | ₹55,000 | Meera Iyer | **6.8** | Optimize | Gate-verified bonuses |
| **5** | **Paid Social / Creators (`C02` / `C03`)** | ₹55,000 cap | Arjun / Nisha | **3.1** | Cap / Restructure | Retargeting only (floor `C06/C07`: `₹35k`) |

---

## 5. Quantitative Funnel Math & Channel Unit Economics

| Metric | Launch Plan (`15 Jan`) | Revised Plan (`15 Mar`) | Actual (Deduplicated External) | Gap vs. Revised |
|---|---:|---:|---:|---:|
| Marketing Budget | ₹240,000 | ₹300,000 | **₹274,000** | ₹26,000 unspent |
| Identified External People | 3,200 | 3,600 | **3,625** | +25 (Beat) |
| External Registrations | 2,800 | 3,200 | **2,800** (`2,500` conf, `183` canc, `88` wait, `29` int) | -400 (Missed) |
| Unique External Visitors | 1,800 | 2,200 | **2,050** (`1,925` reg + `125` walk-in) | -150 (Missed) |

| ID | Campaign | Spend | Ext. Regs | Visitors | Cost/Visitor | Reg → Visitor | Automated Verdict |
|---|---|---:|---:|---:|---:|---:|---|
| `C01` | Campus Ambassadors | ₹42,000 | 520 | 390 | ₹107.7 | 75.0% | `SCALE` |
| `C02` | Paid Social | ₹93,000 | 680 | 340 | **₹273.5** | **50.0%** | `CAP / RESTRUCTURE` |
| `C03` | Creator Partners | ₹59,000 | 350 | 175 | **₹337.1** | **50.0%** | `CAP / RESTRUCTURE` |
| `C04` | College Partnerships | ₹31,000 | 450 | 385 | ₹80.5 | **85.6%** | `SCALE` |
| `C05` | Student Referrals | ₹19,000 | 350 | 275 | ₹69.1 | 78.6% | `SCALE` |
| `C06` | Organic Search | ₹14,000 | 250 | 195 | ₹71.8 | 78.0% | `SCALE` |
| `C07` | Community Groups | ₹16,000 | 200 | 165 | ₹97.0 | 82.5% | `SCALE` |

---

## 6. Tech Stack & Free-Tier Integrations

| Component | Tier / Stack | Details |
|---|---|---|
| **Frontend & API** | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide Icons | Custom SVG data visualizations (`ArcGauge`, `SparkCard`, `DonutCard`, `TrendChart`) and REST endpoints under `growth-center/src/app/api/`. |
| **Database Persistence** | Supabase Postgres (Free Tier) + Local Fallback | Schema & grants in [`growth-center/supabase/schema.sql`](./growth-center/supabase/schema.sql); server client in [`growth-center/src/lib/supabase.ts`](./growth-center/src/lib/supabase.ts) & [`store.ts`](./growth-center/src/lib/store.ts) with automatic `data/store.json` + `/tmp` fallback when unconfigured. |
| **AI Copilot** | Google AI Studio (`gemini-2.5-flash`) + Grounded Tool Engine | 8 declared tools (`get_funnel_snapshot`, `get_campaign_breakdown`, `get_dropoff_diagnostics`, `get_tasks`, `simulate_budget_reallocation`, `propose_task_creation`, `propose_budget_update`, `check_missing_data`) in [`copilot.ts`](./growth-center/src/lib/copilot.ts). |
| **Hosting** | Vercel Hobby Tier | Configured for deployment with **Root Directory = `growth-center`**. |

---

## 7. Local Setup & Vercel Deployment Guide

### Run Locally
```bash
cd growth-center
npm install
cp .env.example .env.local
# Edit .env.local to set GEMINI_API_KEY and Supabase variables (optional; runs locally even without keys)
npm run dev
```
Open `http://localhost:3000`.

### Environment Variables (`growth-center/.env.example`)
| Variable | Required? | Purpose |
|---|---|---|
| `GEMINI_API_KEY` | Recommended *(fallback built-in)* | Google AI Studio key for live Gemini 2.5 Flash tool calling. |
| `GEMINI_MODEL` | Optional | Defaults to `gemini-2.5-flash`. |
| `NEXT_PUBLIC_SUPABASE_URL` | Recommended *(local fallback built-in)* | Supabase Project URL (`https://<ref>.supabase.co`). |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Recommended | Supabase anon / publishable key. |
| `SUPABASE_SERVICE_ROLE_KEY` | Recommended | Server-only Postgres `service_role` secret key (never exposed to browser). |

### Supabase Setup
1. Open the SQL Editor in your Supabase project and run [`growth-center/supabase/schema.sql`](./growth-center/supabase/schema.sql) (creates `growth_store` table + role grants).
2. Set the three Supabase env vars in `.env.local` (or Vercel). On first request, the app seeds `growth_store` automatically from `data/seed.json`.

### Deploy to Vercel
1. Import [`Aditya001-max/RISA-labs-assignment`](https://github.com/Aditya001-max/RISA-labs-assignment) in Vercel.
2. Set **Root Directory** to `growth-center` (Framework Preset: **Next.js**).
3. Add the Environment Variables above in **Project Settings → Environment Variables** and deploy.

---

## 8. Evaluator QA Checklist & Known Limitations

### Verification Prompts & Flows to Test
1. **Mutation & Persistence:** Open **Execution**, change `C04` budget or click `+₹5k Spend`, click **Save**, and hard-refresh the page — updated spend and projected visitors persist across reloads. Use **Settings → Reset Dataset to Original** to restore baseline metrics cleanly.
2. **Time-Travel Integrity:** Set **As-Of Date** to `2025-03-14` (or click `Mar 14` above the chart) → active plan switches cleanly from `Attendee revised plan` (₹300k / `2,200` visitor goal) back to `Attendee launch plan` (₹240k / `1,800` visitor goal) with zero future April leakage.
3. **AI Assistant Diagnosis:** Click **Talk to Assistant** → ask `"Diagnose bottlenecks and confirmed no-shows"` → reports `575` no-shows (`23%`), `88` waitlisted, and top no-show / opt-out campaigns.
4. **Insight-to-Action Loop:** Ask `"Create a task for C02 Paid Social"` → renders an inline **Confirm & Apply** card before writing to the Execution Manager.
5. **Missing-Data Refusal Guardrail:** Ask `"What is our venue capacity limit?"` or `"What was our ticket revenue?"` → explicitly states those fields are absent from the source dataset instead of hallucinating.

### Known Dataset Limitations
- `Attendee Dataset.xlsx` does not include physical venue capacity, ticket pricing/revenue, sponsorship cashflows, individual college names, student demographics, or post-event NPS scores.
- `Daily Marketing` impressions and reach metrics are observational and do not establish causal incrementality without a holdout experiment.
