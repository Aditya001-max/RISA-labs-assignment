# Lovable UI & Architecture Guide — CampusFest 2025 Growth Center

> **Why this guide works in Lovable:** Sending one massive prompt to Lovable creates cramped, generic layouts. Using these **4 staged prompts** in order produces a spacious, soothing, ice-blue minimalist dashboard matching your reference aesthetic—while keeping 100% of the assignment's quantitative rigor, Supabase persistence, and grounded Gemini AI Copilot intact.

---

## Before You Start in Lovable
1. Open [lovable.dev](https://lovable.dev/) and start a new project.
2. **Upload 2–3 of your favorite reference images directly into Lovable's chat** alongside **Prompt 1** (especially the *MediSync* top nav + bento layout, the *Koru* clean table with monogram avatars & floating quick-action popover, and the *Arc Gauge / Cobalt Feature Card* screen). Lovable reads visual spacing, whitespace, and proportions far better when shown an image + exact hex tokens.
3. Connect **Supabase** via Lovable's native Supabase integration button before running **Prompt 4** (or paste our schema from `growth-center/supabase/schema.sql`).

---

## Stage 1 — Prompt 1: Design System, Spatial Shell & Airy Bento Grid

Copy and paste this first into Lovable:

```text
Build the visual shell and design system for "CampusFest 2025 · Growth Center" (Bengaluru, Challenge A: Attendee Growth).

CRITICAL DESIGN AESTHETIC (calm, soothing, spacious medical/habit-analytics minimalism):
- Outer background canvas: cool ice-mist `#F4F7FB` (never stark white or dark gray).
- Cards & surfaces: pure white `#FFFFFF` with `24px` border-radius (`rounded-3xl`), `1px solid #E6EDF6` hairline borders, generous `24px` internal padding, and whisper-soft ambient shadow (`0 12px 32px -12px rgba(15, 30, 54, 0.06)`). Never use heavy borders or dark drop shadows.
- Typography: load `Plus Jakarta Sans` (weights 400, 500, 600, 700). Primary ink `#0F1E36`, secondary `#526581`, muted `#8395AE`. Use `tabular-nums` on all metrics.
- Color restraint: 85%+ of the screen stays white and `#F4F7FB`. Reserve Cobalt Azure `#1D63FF` (gradient to `#1346C2`) for active nav pills, primary CTAs, and one focal hero card. Use Soft Lavender `#F4F2FF` for table hover washes, Emerald `#10B981` for healthy/active date pills, Amber `#F59E0B` for watch, Rose `#EF4444` for stop-loss alerts.

LAYOUT ARCHITECTURE (maximum breathing room — do NOT permanently squeeze the dashboard with a wide sidebar):
1. Slim fixed left icon rail (`64px` wide, dark midnight `#141229` or crisp white with `#E6EDF6` border) with 4 clean icon-only navigation items + tooltips: Overview, Diagnose, Execution, Guardrails.
2. Floating translucent top bar (`bg-white/80 backdrop-blur-md`):
   - Left: Greeting & title ("CampusFest 2025 · Growth Center") + soft pill badge ("Bengaluru · Challenge A").
   - Center: Pill-shaped segmented tab switcher (`Overview`, `Diagnose`, `Execution`, `Guardrails`) with `#1D63FF` active pill.
   - Right: Rounded `As-Of Date` capsule (`2025-01-15` to `2025-04-20`), circular icon buttons for "Reset Dataset", "Gemini Settings", and a glowing Cobalt pill button **"Ask AI Copilot"** that toggles a sleek `420px` slide-over glass drawer (so the main 12-column bento canvas stays wide and breathable!).
3. Add smooth Framer Motion transitions when switching tabs or opening the Copilot drawer.
```

---

## Stage 2 — Prompt 2: Overview Bento Dashboard (Gauge, Cobalt Hero & Calm Charts)

Once Stage 1 renders cleanly, paste **Prompt 2**:

```text
Now build the "Overview" tab as an asymmetric, airy bento grid with Recharts / custom clean SVGs:

1. TOP ROW — 4 Equalizer / Sparkline KPI Cards (grid-cols-4, `gap-5`):
   - Card 1: "External Registrations" -> `2,800` (inside a soft `#F8FAFD` rounded-xl pill box), inline mini vertical equalizer bars (`#DCE7F7` with last 3 bars `#1D63FF`), soft status pill `2,500 confirmed`, top-right circular `↗` button.
   - Card 2: "Spend vs. Approved Budget" -> `₹274k`, smooth mini cobalt wave sparkline, pill `₹26k unspent`.
   - Card 3: "Blended Cost / Visitor" -> `₹133.7`, mini equalizer bars, pill `Reg CAC ₹97.9`.
   - Card 4: "Confirmed No-Shows" -> `23.0%`, smooth mini wave sparkline, soft rose pill `575 did not check in`.

2. HERO ROW — 2 Asymmetric Feature Cards (`gap-5`):
   - Left (5 cols): White Bento Card with a Semi-Circular Radial Tick Arc Gauge showing `2,050` Unique External Visitors inside a soft cobalt sweep arc (`#1D63FF`) with 29 subtle radial tick marks inside the ring, badge `93% of 2,200 goal (-150 gap)`, and 2 soft `#F8FAFD` footer pills (`3,625 Identified External` | `117 Waitlisted / Stuck`).
   - Right (7 cols): Saturated Cobalt Gradient Feature Card (`linear-gradient(135deg, #1D63FF 0%, #1346C2 100%)`) with white typography showing `Live Projected Outcome` + `2×2` translucent frosted white-glass sub-tiles (`bg-white/12 backdrop-blur-sm border-white/15`):
     1) Day 1 Unique (Apr 12): `1,430`
     2) Day 2 Unique (Apr 13): `1,345`
     3) Registered Visitors: `1,925` (3,250 total valid scans)
     4) Walk-in Visitors: `125`

3. TIMELINE STRIP — Horizontal Milestone Date-Strip Scroller:
   - Rounded pill-card strip of dates: `Feb 15`, `Mar 14`, `Mar 15`, `Apr 11`, `Apr 12`, `Apr 13`, `Apr 20`.
   - Clicking any date updates `asOfDate` across the entire dashboard; active date uses a crisp Emerald `#10B981` pill with white text.

4. ANALYTICS ROW (12 cols, `gap-5`):
   - Left (8 cols): "Daily Registration & Check-In Velocity" — Recharts smooth `AreaChart` (`type="monotone"`, `#1D63FF` stroke, soft vertical cobalt-to-transparent gradient fill, faint dotted horizontal grid `#EEF3FA`, no vertical gridlines) + emerald rounded pill bars for Apr 12–13 check-ins.
   - Right (4 cols): "Visitor Mix Breakdown" — Thick `12px` Donut Ring chart with centered `2,050 Unique` label and 3 clean dot-legend rows (`Peer & Organic 1,410`, `Paid & Creators 515`, `Walk-ins 125`).

5. BOTTOM AUDIT STRIP:
   - Subtle collapsible or compact 6-pill "Source Integrity & Hygiene Audit" showing exact excluded counts (`2` dup daily rows, `4` dup reg history, `20` dup check-ins, `60` non-external people, `40` internal regs, `80` denied/unverified check-ins).
```

---

## Stage 3 — Prompt 3: Diagnose Table, Simulator & Execution Manager

Paste **Prompt 3** next:

```text
Now build the "Diagnose", "Execution", and "Guardrails" tabs using clean table minimalism (zero cluttered grid boxes):

1. DIAGNOSE TAB:
   - Toolbar above table: Rounded pill search input ("Search campaign or owner..."), verdict dropdown (`All`, `Scale`, `Watch`, `Cap / Restructure`, `Stop`), and a primary `#1D63FF` pill button `+ New Campaign`.
   - Campaign Table:
     - Each row starts with a `32px` pastel monogram circle (`C01`..`C07` in `#EAF1FF` text `#1D63FF`), campaign name + owner subtitle.
     - Single-line colored dot status indicators (`● SCALE` emerald, `● WATCH` amber, `● CAP / RESTRUCTURE` rose) — no heavy solid pill boxes in table cells.
     - Row hover uses soft lavender wash `#F4F2FF`.
     - Clicking a row opens an elevated **Quick-Inspect Popover Card** (`shadow-lg rounded-2xl border-[#D8D4FB]`) showing the triggered threshold rationale and a 1-click `Create Task ↗` button.
   - Below table: Clean **Budget Reallocation Simulator** bento card (select From Campaign, To Campaign, and INR slider/input → displays modeled net visitor uplift + `Apply Shift to Plan` button).

2. EXECUTION TAB:
   - Campaign Controls list: Clean white rows with inline budget input, `Save`, status selector (`Active / Scaled / Watch / Paused`), and `+₹5k Spend` test button. Updating any campaign immediately persists and recalculates projections.
   - Task & Action Manager: Card header includes 3 segmented filter pills (`All | Open | Done`). Each task row has a clickable status pill, campaign tag, owner, due date, and delete icon.

3. GUARDRAILS TAB:
   - 5 Strategy Bet cards ranked #1 to #5 (`C04 Club Cohort Passes`, `C05 Squad Referrals`, `T-24h Nudges & Waitlist Rescue`, `C01 Ambassador Bounties`, `C02/C03 Paid Social & Creators Retargeting`), each showing live unit cost alongside 3 soft-tinted horizontal threshold tiles: Green (Scale), Amber (Change/Pivot), Rose (Stop/Cap).
```

---

## Stage 4 — Prompt 4: Real Dataset Logic, Supabase Persistence & Grounded Gemini Copilot

Finally, paste **Prompt 4** so Lovable wires the real dataset rules, persistence, and AI Copilot:

```text
Connect real data logic, persistence, and the Grounded AI Growth Copilot (Slide-over Glass Drawer):

1. DATA HYGIENE & POINT-IN-TIME ENGINE (must match Attendee Dataset.xlsx):
   - Deduplicate on `activity_id` (Daily Marketing), `history_id` (Registration History), and `event_id` (Check-ins).
   - Exclude `person_type !== 'external'` (`internal`, `staff`, `test`).
   - Count valid visitors ONLY when `person_type === 'external' && result === 'admitted' && verification === 'verified'`.
   - Respect `asOfDate` (`YYYY-MM-DD 23:59:59+05:30`): switch `Targets` between `Attendee launch plan` (effective 2025-01-15: 3,200 leads, 2,800 regs, 1,800 visitors, ₹240,000) and `Attendee revised plan` (effective 2025-03-15: 3,600 leads, 3,200 regs, 2,200 visitors, ₹300,000), and resolve latest `Registration History` status as of `asOfDate` with zero future leakage.
   - Seed initial data cleanly (Baseline totals on 2025-04-20: ₹274,000 spend, 3,625 identified external, 2,800 ext regs, 2,500 confirmed, 2,050 unique external visitors = 1,925 registered + 125 walk-ins, 575 confirmed no-shows).
   - Persist all campaign budget/status edits and tasks in Supabase (with localStorage fallback + a working "Reset to Original Dataset" button).

2. GROUNDED AI GROWTH COPILOT (Slide-over Drawer):
   - Use Google Gemini (`gemini-2.5-flash` via Edge Function / API route) with structured function-calling tools that read the live mutated state (`get_funnel_snapshot`, `get_campaign_breakdown`, `get_dropoff_diagnostics`, `get_tasks`, `simulate_budget_reallocation`, `propose_task_creation`, `check_missing_data`), plus a deterministic local tool-engine fallback when no API key is entered.
   - Include 5 quick-test prompt chips inside the drawer:
     1) "Summarize live performance & goal gap"
     2) "Diagnose bottlenecks & confirmed no-shows"
     3) "Simulate moving ₹40,000 from C02 to C04"
     4) "Create a task for C02 Paid Social"
     5) "What is our venue capacity limit?"
   - Enforce 3 strict Copilot behaviors:
     - Show `tools_used` badges & `Observed Data` vs `Assumptions` labels.
     - Render an interactive **Confirm & Apply** card before creating any task or changing any budget.
     - Explicitly refuse with **"Insufficient Evidence — Missing Dataset Field"** when asked about fields absent from the dataset (venue capacity, ticket price/revenue, sponsor cash, college names, demographics, NPS).
```

---

## Quick Checklist to Polish Your Lovable Build Before Deploying to Vercel
- **Visual Spacing Check:** Verify cards have `gap-5` (`20px`) and `p-5`/`p-6` (`20–24px`), and that the Copilot opens as a slide-over drawer instead of crowding the charts.
- **Font Check:** Confirm `Plus Jakarta Sans` and `tabular-nums` are loaded in `index.html` / `globals.css`.
- **Evaluator Smoke Test:**
  1. Switch date to `Mar 14` → confirm target switches back to `1,800` visitors / `₹240k` and zero April check-ins appear.
  2. Edit `C02` budget in Execution → refresh page → confirm persistence.
  3. Ask Copilot `"What is our venue capacity limit?"` → confirm honest refusal.
  4. Ask Copilot `"Create a task for C02"` → click Confirm → verify task saves.
- **Export & Deploy:** Export from Lovable to GitHub → deploy on **Vercel** → paste your live URL into your submission and `README.md`.
