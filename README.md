# CampusFest 2025 — Attendee Growth Strategy & Growth Center (`Challenge A`)

**Selected Challenge:** Challenge A — Attendee Growth (Maximize actual verified external attendees)  
**Selected Tier 1 City:** Bengaluru  

## Deliverables Included
1. **Three-Slide Strategy PDF:** [`RISA_Growth_APM_Attendee_Strategy.pdf`](./RISA_Growth_APM_Attendee_Strategy.pdf)
2. **Working Growth Center Web App:** [`./growth-center`](./growth-center) (Next.js + TypeScript + Supabase/File Persistence + Google AI Studio Gemini Copilot)
3. **Design System Rulebook:** [`DESIGN.md`](./DESIGN.md) — Soothing Ice-Blue Bento Design System extracted from minimalist visual references and implemented in the web app.
4. **This `README.md`** covering research, data hygiene, calculations, prioritization framework, tools & plans used, setup instructions, testing, and limitations.

---

## 1. Tools, Plans, Sources & What Was Reused / Modified / Verified

Per the assignment's **Suggested Starting Points and Tools**, every tool below was evaluated/integrated on its **Free Tier**:

| Tool / Library | Plan Used | Source / Role in Project | What Was Built, Modified & Verified |
|---|---|---|---|
| **Google AI Studio (Gemini 2.5 Flash)** | Free Tier | [aistudio.google.com](https://aistudio.google.com/) — Powers the embedded AI Growth Copilot via REST function calling. | Built [`src/lib/copilot.ts`](./growth-center/src/lib/copilot.ts) with 8 typed live-store tools (`get_funnel_snapshot`, `get_campaign_breakdown`, `get_dropoff_diagnostics`, `get_tasks`, `simulate_budget_reallocation`, `propose_task_creation`, `propose_budget_update`, `check_missing_data`), plus a deterministic local fallback engine when no API key is set. Verified tool-calling, missing-data refusal, and task confirmation loops. |
| **Supabase (Postgres)** | Free Tier | [supabase.com](https://supabase.com/) — Optional cloud database persistence across deployments. | Created [`supabase/schema.sql`](./growth-center/supabase/schema.sql) and [`src/lib/supabase.ts`](./growth-center/src/lib/supabase.ts). Modified [`src/lib/store.ts`](./growth-center/src/lib/store.ts) so setting `NEXT_PUBLIC_SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` persists live mutations in Postgres, with seamless local `data/store.json` + `/tmp` fallback. |
| **VS Code** | Free | [code.visualstudio.com](https://code.visualstudio.com/) — Primary code editor, TypeScript diagnostics, and workspace management. | Authored and edited all Next.js TypeScript modules, API routes, and Python data/PDF scripts directly in the workspace. |
| **Vercel** | Free Hobby Tier | [vercel.com](https://vercel.com/) — Production deployment target for the Next.js App Router app. | Configured [`next.config.ts`](./growth-center/next.config.ts) and `/tmp` serverless persistence fallback; verified clean production build (`next build`). |
| **Lovable (Workflow Reference)** | Free Tier | [lovable.dev](https://lovable.dev/) — Prompt-driven UI prototyping inspiration. | Instead of relying on an uneditable hosted prototype, we translated the rapid bento-app workflow into a full-stack Next.js codebase in VS Code governed by [`DESIGN.md`](./DESIGN.md), giving us full control over deduplication, point-in-time queries, and Gemini tool calling. |
| **Open-Source Libraries** | MIT / BSD | Next.js 15, React 19, Tailwind CSS v4, Lucide Icons, Python (`pandas`, `openpyxl`, `reportlab`). | No external chart wrapper bugs—built custom responsive SVG visualizations ([`ArcGauge.tsx`](./growth-center/src/components/ArcGauge.tsx), [`SparkCard.tsx`](./growth-center/src/components/SparkCard.tsx), [`TrendChart.tsx`](./growth-center/src/components/TrendChart.tsx)) per `DESIGN.md`. |

---

## 2. Design System (`DESIGN.md`) — Where Patterns Are Used in the Web App

Our UI implements the calm, ice-blue bento minimalism defined in [`DESIGN.md`](./DESIGN.md):
- **Ice-Mist Canvas & Hairline Bento Cards (`#F4F7FB` / `#FFFFFF` / `#E6EDF6`):** Applied globally across [`globals.css`](./growth-center/src/app/globals.css) and all dashboard views to keep high-density funnel data airy and soothing.
- **Floating Pill Header & Navigation (`#1D63FF`):** Applied in the sticky header ([`page.tsx`](./growth-center/src/app/page.tsx)) with pill tab switchers (`Overview`, `Diagnose`, `Execution`, `Guardrails`), `As-Of` date capsule, and circular icon buttons.
- **Semi-Circular Radial Tick Gauge (`ArcGauge.tsx`):** Applied in **Overview (Hero Left)** to track `Unique External Visitors` (`2,050`) against the active Target Plan (`2,200`).
- **Cobalt Feature Card with 2×2 Glass Tiles:** Applied in **Overview (Hero Right)** to surface `Projected Visitors` alongside Day 1 (`1,430`), Day 2 (`1,345`), Registered Visitors (`1,925`), and Walk-ins (`125`).
- **Mini Equalizer / Sparkline KPI Tiles (`SparkCard.tsx`):** Applied across the 4-up KPI row (`External Registrations`, `Spend vs. Budget`, `Blended Cost/Visitor`, `Confirmed No-Shows`).
- **Soft Gradient Area Spline & Pill Bars (`TrendChart.tsx`):** Applied in **Overview** for daily registration velocity and Day 1/2 check-in spikes.
- **Frosted Copilot Sidebar (`CopilotPanel.tsx`):** Persistent right-hand column with prompt pills, tool-call badges, and inline confirmation cards.

---

## 3. Data Hygiene & Source Integrity Rules (`Attendee Dataset.xlsx`)

Per the source `Read me` and `Field guide` sheets, [`src/lib/analytics.ts`](./growth-center/src/lib/analytics.ts) enforces:
1. **ID Deduplication (Import Retries):** `Daily Marketing` (483 → **481**), `Registration History` (5,911 → **5,907**), `Check-ins` (3,390 → **3,370**).
2. **External Population Filtering:** `People` (3,685 → **3,625 `external`**, excluding 40 `internal`, 10 `staff`, 10 `test`); `Registrations` (2,840 → **2,800 `external`**).
3. **Verified Attendance Filtering:** Only `person_type === 'external' && result === 'admitted' && verification === 'verified'` counts (**3,250 check-ins** from **2,050 unique external visitors** = `1,925` registered + `125` walk-ins; excludes 50 `denied` and 30 `pending`/`unverified`).
4. **Point-in-Time Snapshot Isolation (`Asia/Kolkata` +05:30):** Selecting any `As-Of Date` filters records to `<= T 23:59:59+05:30` and resolves `Targets` (`2025-01-15` launch vs. `2025-03-15` revised plan) and `Registration History` to their latest eligible version without future leakage.

---

## 4. Quantitative Funnel Math & Channel Unit Economics

| Metric | Launch Plan (`15 Jan`) | Revised Plan (`15 Mar`) | Actual (Deduplicated External) | Gap vs. Revised |
|---|---:|---:|---:|---:|
| Marketing Budget | ₹240,000 | ₹300,000 | **₹274,000** | ₹26,000 unspent |
| Identified External People | 3,200 | 3,600 | **3,625** | +25 (Beat) |
| External Registrations | 2,800 | 3,200 | **2,800** (`2,500` conf, `183` canc, `88` wait, `29` int) | -400 (Missed) |
| Unique External Visitors | 1,800 | 2,200 | **2,050** (`1,925` reg + `125` walk-in) | -150 (Missed) |

| ID | Campaign | Spend | Ext. Regs | Visitors | Cost/Visitor | Reg → Visitor |
|---|---|---:|---:|---:|---:|---:|
| `C01` | Campus Ambassadors | ₹42,000 | 520 | 390 | ₹107.7 | 75.0% |
| `C02` | Paid Social | ₹93,000 | 680 | 340 | **₹273.5** | **50.0%** |
| `C03` | Creator Partners | ₹59,000 | 350 | 175 | **₹337.1** | **50.0%** |
| `C04` | College Partnerships | ₹31,000 | 450 | 385 | ₹80.5 | **85.6%** |
| `C05` | Student Referrals | ₹19,000 | 350 | 275 | ₹69.1 | 78.6% |
| `C06` | Organic Search | ₹14,000 | 250 | 195 | ₹71.8 | 78.0% |
| `C07` | Community Groups | ₹16,000 | 200 | 165 | ₹97.0 | 82.5% |

- **Prioritization Framework (RICE):** Double down on `#1 College Club Cohort Passes (C04, RICE 9.2)`, `#2 Two-Sided Squad Referrals (C05, RICE 8.6)`, and `#3 T-24h Pass Nudges & Waitlist Rescue (RICE 8.4)`; optimize `#4 Ambassador Check-In Bounties (C01, RICE 6.8)`; cap/kill cold spend in `#5 Paid Social & Creators (C02/C03, RICE 3.1)`.

---

## 5. Setup & Deployment Instructions

### Run Locally
```bash
cd "growth-center"
npm install
# Optional: copy .env.example to .env.local and add GEMINI_API_KEY and/or Supabase keys
npm run dev
```
Open `http://localhost:3000`.

### Connect Supabase (Optional Cloud Persistence)
1. Create a free Supabase project and run [`growth-center/supabase/schema.sql`](./growth-center/supabase/schema.sql) in the SQL Editor.
2. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` to `.env.local` (or Vercel Environment Variables).

### Deploy to Vercel
1. Push the repository to GitHub (or deploy `growth-center/` directly via `npx vercel`).
2. Add `GEMINI_API_KEY` (and optional Supabase env vars) in Vercel Project Settings.

---

## 6. Testing & Known Limitations

### Evaluator Verification Prompts
1. **Mutation & Persistence:** In **Execution**, adjust `C02` budget or click `+₹5k Spend`, save, and refresh—KPIs & projections update persistently. Click the circular **Reset** icon in the header to restore the original dataset.
2. **Time-Travel Integrity:** Set **As-Of** to `2025-03-14` → target switches to `Attendee launch plan` (`1,800` visitors / `₹240k`) with `0` April check-ins leaked.
3. **Copilot Diagnosis & Follow-Up:** Ask `"Diagnose bottlenecks and confirmed no-shows"` (`575` no-shows, `23.0%`, `88` waitlisted).
4. **Copilot Insight-to-Action:** Ask `"Create a task for C02 Paid Social"` → renders an interactive confirmation card before writing to the Execution Manager.
5. **Copilot Refusal Test:** Ask `"What is our venue capacity limit?"` → explicitly states the field is missing from the dataset.

### Known Limitations
- `Attendee Dataset.xlsx` omits physical venue capacity, ticket pricing/revenue, college names, student demographics, and post-event NPS.
- `Daily Marketing` reach/impressions are observational and do not prove causal incrementality.
