# CampusFest 2025 — Submission Links & Working Product Guide

**Candidate:** Aditya Raj Kaushik  
**Challenge:** Challenge A — Attendee Growth (Bengaluru)

---

## Submission Checklist Overview

1. **Three-Slide Strategy PDF:** [`RISA_Growth_APM_Attendee_Strategy.pdf`](./RISA_Growth_APM_Attendee_Strategy.pdf)  
   - Candidate name (`Aditya Raj Kaushik`) included on Slide 1 header.
2. **Working Product Links:**
   - **Live Deployed Application (Vercel):** `<PASTE_YOUR_VERCEL_URL_HERE>` *(set Vercel Root Directory to `growth-center`)*
   - **Full Source Code (GitHub):** [https://github.com/Aditya001-max/RISA-labs-assignment](https://github.com/Aditya001-max/RISA-labs-assignment)
3. **Documentation & Rationale:** [`README.md`](./README.md)

---

## AI Assistant & Fallback Note for Reviewers

- Click **`Talk to Assistant`** in the top navigation bar (closed by default on page load) to open the embedded AI Assistant.
- If the configured `GEMINI_API_KEY` reaches rate limits or fails, `/api/chat` automatically falls back to the deterministic **Grounded Local Tool Engine** so every query still executes accurately against live data.
- To test with a personal Google AI Studio key (`gemini-2.5-flash`), open **Settings (sliders icon in header) → Connect Gemini Key**, paste your key in browser memory, and query the assistant.

---

## Quick Verification Steps for Evaluators

1. **Overview & Time Travel:** Switch **As-Of Date** to `2025-03-14` (`Mar 14`) — active plan switches back from `Attendee revised plan` (`₹300k` cap / `2,200` visitor goal) to `Attendee launch plan` (`₹240k` cap / `1,800` visitor goal) with zero April data leakage.
2. **Channels & Budget Simulator:** Navigate to **Channels**, click any campaign row to inspect automated verdicts (`SCALE` vs `CAP / RESTRUCTURE`), and model shifting `₹40,000` from `C02` → `C04`.
3. **Execution & Persistence:** Navigate to **Execution**, update a budget or add/cycle a task, reload the browser to verify Postgres persistence, and use **Settings → Reset Dataset to Original** to restore baseline metrics.
4. **AI Assistant Boundary & Action Flow:** Ask `"Diagnose bottlenecks and confirmed no-shows"`, `"Create a task for C02 Paid Social"` (renders **Confirm & Apply** card), or `"What is our venue capacity limit?"` (explicit missing-data refusal).
