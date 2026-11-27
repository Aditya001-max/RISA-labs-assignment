# Slide Design & Humanizer Standard (RISA Deck Playbook)

Use this standard whenever generating presentation PDFs so every deck reads like a sharp human operator wrote it and looks like a handcrafted Figma presentation.

---

## 1. Humanizer Writing Rules (Zero AI Slop)
- **Kill AI Buzzwords Completely:** Never use *operationalize, leverage, anchor, unlock, holistic, seamless, emit, isolate, compound, ecosystem, empower, synergy, game-changer, double down on synergies, end-to-end orchestration*.
- **Write Like a Human PM Talking to Founders:**
  - *Bad (AI):* "Operationalize closed-loop threshold alerts to mitigate top-of-funnel attrition."
  - *Good (Human):* "Catch drop-offs early so we can move budget out of ads that aren't working."
- **Stop Repeating `Label: Value` Colons:** Vary sentence structure naturally. Instead of `Concept: ... Timeline: ... Test & KPI: ...` in every card, write one crisp sentence for the idea and one clean metrics footer.
- **Natural Titles:**
  - *Bad:* `HOW OUR GROWTH CENTER DASHBOARD & GROUNDED AI COPILOT OPERATIONALIZE THIS LOOP`
  - *Good:* `HOW THE GROWTH CENTER HELPS US ACT`
  - *Bad:* `Experimentation Guardrails: Early Signals & Decision Thresholds`
  - *Good:* `HOW WE KNOW WHAT'S WORKING`
- **Word Budget:** Max 12–15 words per bullet, max 3 bullets per card. Every word must earn its pixel.

---

## 2. Strict Typography Scale (16:9 Widescreen — `13.333in × 7.5in` / `1280×720px`)
Never drop below `10px` body text. Use geometric sans (`Segoe UI` / `Plus Jakarta Sans` / `Inter`) with `font-variant-numeric: tabular-nums` on numbers:
- **Brand Mark (`RISA`):** `24px–26px`, weight `900`, tight tracking (`-0.04em`).
- **Wide-Tracked Section Title:** `14px–16px`, weight `800`, uppercase, `letter-spacing: 0.24em`, `#1F2937`.
- **Slide Subtitle:** `11.5px–12px`, weight `500`, `#4B5563`.
- **Floating Pill Card Tag:** `10.5px–11px`, weight `700`, centered on top border (`top: -11px`), padding `3px 14px`.
- **Card Sub-Heading:** `11px–11.5px`, weight `700`.
- **Body & Table Copy:** `10.2px–11px`, `line-height: 1.4`, `#374151`.
- **Micro Captions / Sources:** Minimum `9.5px`, never `7px–8px`.

---

## 3. Standardized RISA Color System (2 Primary Accents + Soft Tints)
Avoid rainbow palettes (do not mix bright green + bright yellow + bright pink + bright blue on one slide). Stick strictly to:
- **Canvas & Cards:** `#FAFAFC` slide background, `#FFFFFF` inner cards, `1.5px` crisp borders.
- **Primary 1 — Periwinkle Blue:**
  - Strong Pill / Accent: `#7D99FF` (border `#6886FA`, text `#FFFFFF`)
  - Soft Container Fill: `#EDF1FF` → `#F5F7FF` (border `#C7D2FE`)
- **Primary 2 — Soft Coral Rose:**
  - Strong Pill / Accent: `#F58982` (border `#EC746C`, text `#FFFFFF`)
  - Soft Container Fill: `#FFEAE8` → `#FFF5F4` (border `#FECACA`)
- **Semantic Status (Used Sparingly on Thresholds Only):**
  - Healthy / Positive Target: `#DCFCE7` fill, `#065F46` text
  - Caution / Pivot: `#FEF3C7` fill, `#78350F` text
  - Critical / Stop-Loss: `#FFE4E6` fill, `#9F1239` text (solid `#DC2626` only for an active triggered alert)

---

## 4. Spacing & Anti-Squish / Anti-Void Rules
1. **No Dead Whitespace Voids:** Never stretch a card to `100%` column height if its text only fills 40%. Either pair a `2×2` grid with natural content height, add clean custom SVG icons/diagrams, or use a 2-tier layout (e.g., 3 cards on top + 2 horizontal cards below instead of 5 skinny tall columns).
2. **Consistent Rhythm:** `14px` card padding (`18px` top padding when a floating pill overlaps the top border), `12px–14px` grid gaps, and `18px` clearance below the slide subtitle before top card pills.
3. **Always Visually Inspect Rendered PDFs:** Never ship without reading every rendered PDF page image to catch clipped text, awkward voids, or cramped columns.
