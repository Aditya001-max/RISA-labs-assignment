# DESIGN.md — Soothing Ice-Blue Bento Design System Rulebook

> **Purpose:** Visual design specification derived from 9 reference UI patterns (calm, minimalist, airy healthcare & habit-analytics interfaces) adapted for the **CampusFest 2025 Growth Center** web application.  
> **Core Principle:** High-signal quantitative analytics should feel **effortless, calm, and breathable**—never cluttered, noisy, or harsh.

---

## 1. Visual Philosophy & Mood
- **Calm Analytical Minimalism:** Replace harsh high-contrast borders and dense spreadsheets with soft ice-tinted surfaces, generous whitespace, and clear typographic hierarchy.
- **Tactile Layered Surfaces:** Primary containers float gently above a cool mist canvas using hairline borders and whisper-soft ambient shadows.
- **Restrained Accent Discipline:** Color is earned. Over 85% of the viewport stays neutral white and ice-slate; **Cobalt Azure (`#1D63FF`)** directs attention exclusively to active navigation, primary CTAs, and the hero insight tile.

---

## 2. Color Tokens (Exact Palette)

| Token Name | Hex / Value | Usage |
|---|---|---|
| `--bg-canvas` | `#F4F7FB` | Outer page backdrop (cool ice-mist off-white) |
| `--bg-surface` | `#FFFFFF` | Primary bento cards, tables, modals, Copilot shell |
| `--bg-surface-soft` | `#F8FAFD` | Nested metric sub-tiles, table header tint, input fills |
| `--bg-glass` | `rgba(255, 255, 255, 0.86)` | Floating sticky header & translucent overlay pills (`backdrop-blur-md`) |
| `--border-hairline` | `#E6EDF6` | 1px card & divider borders (zero heavy dark borders) |
| `--ink-primary` | `#0F1E36` | Headings, primary KPI numerals, card titles |
| `--ink-secondary` | `#526581` | Body copy, table cells, secondary labels |
| `--ink-muted` | `#8395AE` | Micro-labels, timestamps, axis ticks |
| `--accent-cobalt` | `#1D63FF` | Active pill nav, primary CTA buttons, primary chart spline, radial gauge arc |
| `--accent-cobalt-deep` | `#1346C2` | Gradient endpoint for Hero Cobalt Feature Card |
| `--accent-sky-soft` | `#EAF1FF` | Soft pill badges, active chip hover, secondary icon wells |
| `--status-healthy` | `#10B981` / `#ECFDF5` | `SCALE` verdict, goal met, healthy show-up indicators |
| `--status-watch` | `#F59E0B` / `#FFFBEB` | `WATCH` / `OPTIMIZE` threshold warnings |
| `--status-alert` | `#EF4444` / `#FFF1F2` | `CAP / RESTRUCTURE` / `STOP` stop-loss flags & no-show leaks |

---

## 3. Typography & Numeric Hierarchy
- **Font Stack:** `Plus Jakarta Sans` / `Inter` / system geometric sans (`-apple-system, BlinkMacSystemFont, sans-serif`) for clean rounded geometry.
- **Numeric Discipline:** All KPI figures, INR currency values, and percentages MUST use `tabular-nums` (`font-variant-numeric: tabular-nums`) so live updates never jitter horizontally.
- **Scale:**
  - **Page Greeting / Title:** `20px–22px`, `font-weight: 700`, `letter-spacing: -0.02em`, `#0F1E36`.
  - **Hero KPI Numeral (Arc Gauge / Cobalt Card):** `32px–36px`, `font-weight: 700`, `letter-spacing: -0.03em`.
  - **Bento Card Title:** `14px`, `font-weight: 600`, `#0F1E36`.
  - **Tile KPI Value:** `20px–24px`, `font-weight: 700`.
  - **Micro Label / Unit:** `11px`, `font-weight: 500`, `#8395AE`.

---

## 4. Shape, Elevation & Spacing Rules
- **Border Radii (Generous & Soft):**
  - Outer Bento Containers: `24px` (`rounded-3xl`)
  - Inner Sub-Cards / Tiles: `16px` (`rounded-2xl`)
  - Inputs / Small Buttons: `12px` (`rounded-xl`)
  - Navigation Pills, Search Capsules, Status Dots, Circular Action Buttons: `9999px` (`rounded-full`)
- **Elevation (No Heavy Drop Shadows):**
  - Standard Card Shadow: `0 10px 30px -10px rgba(15, 30, 54, 0.06)`
  - Cobalt Hero Card Shadow: `0 16px 32px -12px rgba(29, 99, 255, 0.35)`
- **Breathing Room:** Minimum `16px–20px` (`gap-4` / `gap-5`) between bento cards; `20px` (`p-5`) internal card padding.

---

## 5. Signature UI Patterns & Where Each Applies in Growth Center

| Design Pattern (from Reference Aesthetic) | Where Applied in CampusFest Growth Center |
|---|---|
| **1. Floating Pill Header & Circular Utility Buttons** | Top command bar: pill-shaped navigation switcher (`Overview`, `Diagnose`, `Execution`, `Guardrails`), rounded `As-Of Date` capsule, and circular icon buttons for Gemini Key & Reset Dataset. |
| **2. Semi-Circular Tick Arc Gauge Card** | **Overview Tab (Hero Left):** Shows `Unique External Visitors` (`2,050`) against the active Target Plan (`2,200`) with a smooth cobalt arc and subtle radial tick marks. |
| **3. Saturated Cobalt Feature Card with 2×2 Glass Sub-Tiles** | **Overview Tab (Hero Center):** Vibrant `#1D63FF → #1346C2` gradient card displaying `Projected Visitors` + 4 translucent white-glass sub-tiles (`Day 1 Unique`, `Day 2 Unique`, `Registered Visitors`, `Walk-ins`). |
| **4. Mini Equalizer / Sparkline KPI Tiles** | **Top KPI Bento Row & Diagnostics:** Each metric (`Spend`, `Registrations`, `Cost/Visitor`, `Confirmed No-Shows`) pairs a crisp number with an inline mini SVG sparkline or rounded vertical bar equalizer and a soft pill badge. |
| **5. Soft Gradient Area Spline + Rounded Bar Chart** | **Daily Velocity Card (`TrendChart`):** Smooth cobalt bezier spline with soft translucent sky-blue area gradient underneath, paired with rounded emerald check-in bars—zero harsh gridlines. |
| **6. Segmented List Rows with Circular `↗` Action Triggers** | **Campaigns, Tasks & Guardrails:** Clean white list rows with subtle `#F8FAFD` hover, colored status dot (`●`), and circular icon actions instead of cluttered button clusters. |
| **7. Calm Frosted Copilot Sidebar** | **Persistent Right Column (4 cols):** Soft `#FFFFFF` container with `#F4F7FB` assistant bubbles, `#1D63FF` user bubbles, rounded prompt pills, and an uncluttered inline confirmation card for task/budget actions. |

---

## 6. Extended Patterns (Table Clarity, Donut Mix & Date-Strip Controls)

Synthesized from the additional clean table and multi-widget analytics references:

| Token / Pattern | Specification | Where Applied in Growth Center |
|---|---|---|
| **Soft Lavender-Periwinkle Row Wash** | `--row-active: #F4F2FF` with `--accent-violet: #5B4CE6` / `#1D63FF` subtle focus | Campaign Diagnostics table hover & selected row state |
| **Monogram Circle Avatars** | `32px` circular badge (`rounded-full`) with soft pastel tint (`#EAF1FF`, `#F3F1FE`, `#ECFDF5`) and 2-letter campaign/owner initials (`C1`, `C2`, `MI`, `AV`) | Campaign Diagnostics table & Execution Task owner rows |
| **Dot-Indicator Status (Low Visual Noise)** | `6px` colored dot (`●`) + crisp text label (`● Scale`, `● Watch`, `● Cap / Stop`) instead of heavy solid boxes on dense tables | Campaign Verdict & Task Priority columns |
| **Search + Filter + Primary CTA Table Toolbar** | Pill/rounded search input + square filter icon button + solid `+ Add` button aligned right above tables | Diagnose Campaign Table & Execution Task Tracker |
| **Floating Quick-Action Detail Popover** | Clicking/selecting a campaign row reveals a clean elevated quick-inspect card (`shadow-lg`, `rounded-2xl`) with immediate diagnostic stats and 1-click `+ Task` / `Cap` action | Campaign Diagnostics Table row inspection |
| **Donut Ring Summary Card** | Thick `12px` circular progress ring with centered total (`2,050`) and 2-row dot legend below (`Registered 93.9%` vs. `Walk-in 6.1%`, or `Peer Channels` vs. `Paid/Creator`) | **Overview Tab** beside the Velocity Chart |
| **Interactive Date-Strip Scroller** | Horizontal pill strip of key milestone dates (`Feb 15`, `Mar 14`, `Mar 15`, `Apr 11`, `Apr 12`, `Apr 13`, `Apr 20`) with a high-contrast active Emerald/Cobalt pill | **Overview / Top Bar** for instant point-in-time snapshot switching |
| **Segmented Filter Pills inside Card Headers** | Compact 3-pill toggle (`All | Open | Done`) inside list card headers | Execution & Action Items card header |

---

## 7. Anti-Patterns to Avoid
1. **No harsh `#000` text or `#CBD5E1` heavy table grids** — use `#0F1E36` text and faint `#EEF2F7` row dividers.
2. **No rainbow dashboards** — keep charts strictly within Cobalt (`#1D63FF`), Periwinkle (`#5B4CE6`), Emerald (`#10B981`), Amber (`#F59E0B`), and Rose (`#EF4444`) only when semantic meaning requires it.
3. **No cramped forms** — keep inputs pill-friendly (`rounded-xl`), soft-filled (`#F8FAFD`), and evenly spaced.

