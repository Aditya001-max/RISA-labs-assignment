from reportlab.lib import colors
from reportlab.lib.units import inch
from reportlab.pdfgen import canvas
from reportlab.platypus import Table, TableStyle, Paragraph
from reportlab.lib.styles import ParagraphStyle

W, H = 13.333 * inch, 7.5 * inch  # 16:9 widescreen (960 x 540 pt)
OUT_PDF = r"C:\Users\aarrk\Downloads\IIT KGP_RISA Labs Growth APM Assignment-20261125T043301Z-1-001\IIT KGP_RISA Labs Growth APM Assignment\RISA_Growth_APM_Attendee_Strategy.pdf"

INDIGO = colors.HexColor("#4338CA")
INDIGO_DARK = colors.HexColor("#1E1B4B")
INDIGO_LIGHT = colors.HexColor("#EEF2FF")
SLATE_900 = colors.HexColor("#0F172A")
SLATE_700 = colors.HexColor("#334155")
SLATE_500 = colors.HexColor("#64748B")
SLATE_200 = colors.HexColor("#E2E8F0")
SLATE_50 = colors.HexColor("#F8FAFC")
EMERALD = colors.HexColor("#047857")
EMERALD_BG = colors.HexColor("#ECFDF5")
AMBER = colors.HexColor("#B45309")
AMBER_BG = colors.HexColor("#FFFBEB")
ROSE = colors.HexColor("#BE123C")
ROSE_BG = colors.HexColor("#FFF1F2")

S_BODY = ParagraphStyle("body", fontName="Helvetica", fontSize=8.3, leading=11.0, textColor=SLATE_700)
S_SMALL = ParagraphStyle("small", fontName="Helvetica", fontSize=7.4, leading=9.8, textColor=SLATE_700)
S_CELL = ParagraphStyle("cell", fontName="Helvetica", fontSize=7.2, leading=9.3, textColor=SLATE_700)
S_CELL_B = ParagraphStyle("cellb", fontName="Helvetica-Bold", fontSize=7.2, leading=9.3, textColor=SLATE_900)
S_CELL_C = ParagraphStyle("cellc", fontName="Helvetica-Bold", fontSize=7.2, leading=9.3, textColor=SLATE_900, alignment=1)
S_HDR = ParagraphStyle("hdr", fontName="Helvetica-Bold", fontSize=7.3, leading=9.5, textColor=colors.white)
S_HDR_DARK = ParagraphStyle("hdrd", fontName="Helvetica-Bold", fontSize=7.3, leading=9.5, textColor=INDIGO_DARK)
S_CELL_GREEN = ParagraphStyle("cellg", fontName="Helvetica-Bold", fontSize=7.2, leading=9.3, textColor=EMERALD, alignment=1)
S_CELL_AMBER = ParagraphStyle("cella", fontName="Helvetica-Bold", fontSize=7.2, leading=9.3, textColor=AMBER, alignment=1)
S_CELL_ROSE = ParagraphStyle("cellr", fontName="Helvetica-Bold", fontSize=7.2, leading=9.3, textColor=ROSE, alignment=1)


def P(text, style=S_CELL):
    return Paragraph(text, style)


def draw_header(c, slide_num, kicker, title, right_badge=""):
    c.setFillColor(SLATE_50)
    c.rect(0, 0, W, H, fill=1, stroke=0)

    c.setFillColor(INDIGO)
    c.rect(0, H - 6, W, 6, fill=1, stroke=0)

    c.setFont("Helvetica-Bold", 8.5)
    c.setFillColor(INDIGO)
    c.drawString(28, H - 27, kicker.upper())

    c.setFont("Helvetica-Bold", 16.5)
    c.setFillColor(SLATE_900)
    c.drawString(28, H - 48, title)

    if right_badge:
        c.setFillColor(INDIGO_LIGHT)
        c.roundRect(W - 265, H - 47, 237, 23, 6, fill=1, stroke=0)
        c.setFont("Helvetica-Bold", 8.3)
        c.setFillColor(INDIGO_DARK)
        c.drawCentredString(W - 146.5, H - 38.5, right_badge)

    c.setStrokeColor(SLATE_200)
    c.setLineWidth(1)
    c.line(28, H - 58, W - 28, H - 58)

    c.setFont("Helvetica", 7.4)
    c.setFillColor(SLATE_500)
    c.drawString(28, 13, "CampusFest 2025 (Bengaluru) · Challenge A: Attendee Growth · RISA Labs Growth APM Assignment")
    c.drawRightString(W - 28, 13, f"Slide {slide_num} of 3")


def draw_card(c, x, y, w, h, title=None, fill=colors.white, border=SLATE_200):
    c.setFillColor(fill)
    c.setStrokeColor(border)
    c.setLineWidth(1)
    c.roundRect(x, y, w, h, 8, fill=1, stroke=1)
    if title:
        c.setFont("Helvetica-Bold", 9.8)
        c.setFillColor(SLATE_900)
        c.drawString(x + 12, y + h - 19, title)
        c.setStrokeColor(SLATE_200)
        c.line(x + 12, y + h - 25, x + w - 12, y + h - 25)


def draw_slide_1(c):
    draw_header(
        c,
        1,
        "Slide 1 · How High Can You Aim?",
        "Bengaluru Attendee Funnel Model: 2,750 Base vs. 3,350 Stretch Visitors",
        "Aditya Raj Kaushik · Bengaluru",
    )

    # Left top: City & Target Audiences
    card1_y, card1_h = H - 258, 190
    draw_card(c, 28, card1_y, 430, card1_h, "1. City Choice (Bengaluru) & Prioritized Audience Segments")
    p_city = P(
        "<b>Why Bengaluru:</b> 100+ engineering, design &amp; UG/PG campuses (RVCE, PES, BMS, Christ, IISc, IIIT-B) linked by Namma Metro; dense club culture lowers weekend travel friction.",
        S_BODY,
    )
    _, ph = p_city.wrapOn(c, 406, 50)
    p_city.drawOn(c, 40, card1_y + card1_h - 32 - ph)

    aud_data = [
        [P("Segment (Priority)", S_HDR_DARK), P("Est. TAM", S_HDR_DARK), P("Why Prioritize / Deprioritize", S_HDR_DARK)],
        [P("P1: College Clubs (C04/C07)", S_CELL_B), P("~45,000", S_CELL), P("82-86% reg->visitor; Rs.81-97/vis; group commitment", S_CELL)],
        [P("P2: Peer Squads (C05/C01)", S_CELL_B), P("~80,000", S_CELL), P("75-79% reg->visitor; Rs.69-108/vis; social proof", S_CELL)],
        [P("P3: Organic Search (C06)", S_CELL_B), P("~25,000/mo", S_CELL), P("78% reg->visitor; Rs.72/vis; captures active intent", S_CELL)],
        [P("Deprioritize: Cold Social (C02/C03)", S_CELL_B), P("150k+ broad", S_CELL), P("Only 50% show-up; Rs.274-337/vis; 160 opt-outs", S_CELL)],
    ]
    t_aud = Table(aud_data, colWidths=[142, 64, 200])
    t_aud.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), INDIGO_LIGHT),
            ("GRID", (0, 0), (-1, -1), 0.4, SLATE_200),
            ("BACKGROUND", (0, 4), (-1, 4), ROSE_BG),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("TOPPADDING", (0, 0), (-1, -1), 3),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
        ])
    )
    _, th = t_aud.wrapOn(c, 406, 130)
    t_aud.drawOn(c, 40, card1_y + 10)

    # Left bottom: Constraints & Hygiene
    card2_y, card2_h = 32, card1_y - 12 - 32
    draw_card(c, 28, card2_y, 430, card2_h, "2. Capacity Constraints, Budget & Data Hygiene Rules")
    bullets = [
        "<b>Budget Cap:</b> Rs.300,000 revised limit (Rs.274k spent historically; Rs.26k unspent + Rs.107k reallocatable from C02/C03).",
        "<b>Venue Capacity Assumption:</b> Dataset omits venue cap; modeled at 2,500 concurrent / 3,500 daily (4,500 2-day unique) for a Tier-1 Bengaluru campus ground.",
        "<b>Data Hygiene Applied:</b> Excluded 26 duplicate ID rows, 60 non-external profiles (internal/staff/test), and 80 denied/unverified check-ins.",
        "<b>Confirmed No-Show Bottleneck:</b> 575 confirmed external registrants (23%) never checked in—our single cheapest recovery lever.",
    ]
    yy = card2_y + card2_h - 34
    for b in bullets:
        p = P(f"• {b}", S_BODY)
        _, h = p.wrapOn(c, 406, 60)
        p.drawOn(c, 40, yy - h)
        yy -= h + 6

    # Right: Quantitative Funnel Model (width = 960 - 28 - 472 = 460 -> inner 436)
    rc_x, rc_y, rc_w, rc_h = 472, 32, W - 28 - 472, H - 68 - 32
    draw_card(c, rc_x, rc_y, rc_w, rc_h, "3. Quantitative Funnel Model: Baseline vs. Base & Stretch Targets")

    funnel_data = [
        [P("Funnel Stage / Metric", S_HDR), P("Historical\n(Rs.274k)", S_HDR), P("Base Case\n(Rs.300k)", S_HDR), P("Stretch\n(Rs.300k)", S_HDR), P("Key Driver / Math Assumption", S_HDR)],
        [P("Marketing Spend", S_CELL_B), P("Rs.274,000", S_CELL), P("Rs.300,000", S_CELL), P("Rs.300,000", S_CELL), P("Deploy full revised cap; shift Rs.107k from C02/C03", S_CELL)],
        [P("Reported Reach*", S_CELL_B), P("~476,000*", S_CELL), P("~520,000", S_CELL), P("~640,000", S_CELL), P("*Sum of channel reach (deduped daily rows)", S_CELL)],
        [P("Identified Ext. Leads", S_CELL_B), P("3,625", S_CELL), P("4,100", S_CELL), P("4,850", S_CELL), P("Club cohorts + viral squad invite shares", S_CELL)],
        [P("Ext. Registrations", S_CELL_B), P("2,800 (77.2%)", S_CELL), P("3,400 (82.9%)", S_CELL), P("4,050 (83.5%)", S_CELL), P("Fix registration_start drop-off (725 lost)", S_CELL)],
        [P("Confirmed Regs", S_CELL_B), P("2,500 (89.3%)", S_CELL), P("3,120 (91.8%)", S_CELL), P("3,750 (92.6%)", S_CELL), P("Clear 88 waitlisted + 24h confirmation", S_CELL)],
        [P("Registered Visitors", S_CELL_B), P("1,925 (77.0%)", S_CELL), P("2,600 (83.3%)", S_CELL), P("3,180 (84.8%)", S_CELL), P("Cut no-show 23% -> 16.7% (Base) / 15.2%", S_CELL)],
        [P("Walk-in Visitors", S_CELL_B), P("125", S_CELL), P("150", S_CELL), P("170", S_CELL), P("On-campus QR gate pass for friend squads", S_CELL)],
        [P("UNIQUE VISITORS", S_CELL_B), P("2,050 (-150)", S_CELL_ROSE), P("2,750 (+34%)", S_CELL_GREEN), P("3,350 (+63%)", S_CELL_GREEN), P("Beats 2,200 goal by +550 to +1,150", S_CELL_B)],
        [P("Blended Cost/Vis", S_CELL_B), P("Rs.133.7", S_CELL_B), P("Rs.109.1", S_CELL_B), P("Rs.89.6", S_CELL_B), P("Driven by C04 (Rs.81) & C05 (Rs.69) mix", S_CELL)],
    ]

    t_fun = Table(funnel_data, colWidths=[88, 72, 72, 72, 132])
    t_fun.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), INDIGO_DARK),
            ("GRID", (0, 0), (-1, -1), 0.4, SLATE_200),
            ("BACKGROUND", (0, 8), (-1, 8), EMERALD_BG),
            ("BACKGROUND", (0, 9), (-1, 9), INDIGO_LIGHT),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("TOPPADDING", (0, 0), (-1, -1), 4),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
            ("LEFTPADDING", (0, 0), (-1, -1), 4),
            ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ])
    )
    _, fh = t_fun.wrapOn(c, rc_w - 24, 380)
    t_fun.drawOn(c, rc_x + 12, rc_y + rc_h - 34 - fh)

    p_note = P(
        "<b>Evidence vs. Assumption:</b> Baseline reflects exact deduplicated external records in <i>Attendee Dataset.xlsx</i> (Day 1: 1,430; Day 2: 1,345). Base/Stretch model uplift from spend reallocation and fixing the 23% confirmed no-show leak.",
        S_SMALL,
    )
    _, nh = p_note.wrapOn(c, rc_w - 24, 60)
    p_note.drawOn(c, rc_x + 12, rc_y + 12)


def draw_slide_2(c):
    draw_header(
        c,
        2,
        "Slide 2 · Where Will You Place Your Bets?",
        "Five Ranked Strategies (RICE Framework) & Explicit Resource Tradeoffs",
        "Reallocated Budget Cap: Rs.300,000",
    )

    tc_x, tc_y, tc_w, tc_h = 28, 178, W - 56, H - 68 - 178
    draw_card(c, tc_x, tc_y, tc_w, tc_h, "Prioritized Growth Bets Ranked by RICE Score (Reach × Impact × Confidence ÷ Effort)")

    bets_data = [
        [
            P("Rank & Strategy", S_HDR),
            P("Concept & Why It Works", S_HDR),
            P("Expected Lift", S_HDR),
            P("Budget & Timeline", S_HDR),
            P("Test Design & Primary KPIs", S_HDR),
            P("RICE", S_HDR),
            P("Bet", S_HDR),
        ],
        [
            P("#1 College Club Cohort Passes (C04)", S_CELL_B),
            P("4+ member club bundles with reserved workshop seats. Leverages highest trust & 85.6% reg->visitor rate.", S_CELL),
            P("+420 visitors (Rs.81-90/vis)", S_CELL),
            P("Rs.75,000 | Wks 2-11 | Meera + 5 clubs", S_CELL),
            P("Pilot with 15 Bengaluru clubs vs solo signups. KPI: Group size, Reg->Visitor %", S_CELL),
            P("9.2", S_CELL_C),
            P("DOUBLE DOWN", S_CELL_GREEN),
        ],
        [
            P("#2 Two-Sided Squad Referrals (C05)", S_CELL_B),
            P("Unlock priority stage entry/merch when 3 referred friends check in. Builds on lowest CAC (Rs.69.1/vis).", S_CELL),
            P("+310 visitors (Rs.70-80/vis)", S_CELL),
            P("Rs.55,000 | Wks 3-11 | Dev + product", S_CELL),
            P("A/B test 2-friend vs 3-friend tier on post-reg page. KPI: K-factor, check-in yield", S_CELL),
            P("8.6", S_CELL_C),
            P("DOUBLE DOWN", S_CELL_GREEN),
        ],
        [
            P("#3 T-24h Pass Nudges & Waitlist Rescue", S_CELL_B),
            P("Auto-release 88 waitlisted + WhatsApp/SMS QR pass reminders targeting 575 confirmed no-shows.", S_CELL),
            P("+240 visitors (Recover leak)", S_CELL),
            P("Rs.25,000 | Wks 8-12 | Meera + ops", S_CELL),
            P("50/50 holdout on C02/C03 confirmed regs. KPI: Confirmed->Visitor % (target >=83%)", S_CELL),
            P("8.4", S_CELL_C),
            P("DOUBLE DOWN", S_CELL_GREEN),
        ],
        [
            P("#4 Ambassador Check-In Bounties (C01)", S_CELL_B),
            P("Replace flat stipends with tiered rewards paid only on verified Day 1/2 check-ins (cuts ghost regs).", S_CELL),
            P("+180 visitors (Rs.100-110/vis)", S_CELL),
            P("Rs.55,000 | Wks 2-12 | Meera + reps", S_CELL),
            P("Cohort split across 20 campus reps. KPI: Verified visitors/rep, Reg->Vis (>=78%)", S_CELL),
            P("6.8", S_CELL_C),
            P("OPTIMIZE", S_CELL_AMBER),
        ],
        [
            P("#5 Paid Social & Creator Retargeting (C02/C03)", S_CELL_B),
            P("Kill broad cold ads; spend only on retargeting brochure/page visitors + affiliate creator codes.", S_CELL),
            P("+100 net vis (Saves Rs.107k)", S_CELL),
            P("Rs.55,000 cap* | Wks 4-11 | Arjun/Nisha", S_CELL),
            P("Geo-fenced retargeting holdout; pay creators per check-in. KPI: <=Rs.150/vis, Opt-out <5%", S_CELL),
            P("3.1", S_CELL_C),
            P("CAP / KILL COLD", S_CELL_ROSE),
        ],
    ]

    # Inner table width = 960 - 56 - 24 = 880 pt
    t_bets = Table(bets_data, colWidths=[116, 224, 88, 108, 224, 42, 78])
    t_bets.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), INDIGO_DARK),
            ("GRID", (0, 0), (-1, -1), 0.4, SLATE_200),
            ("BACKGROUND", (6, 1), (6, 3), EMERALD_BG),
            ("BACKGROUND", (6, 4), (6, 4), AMBER_BG),
            ("BACKGROUND", (6, 5), (6, 5), ROSE_BG),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("TOPPADDING", (0, 0), (-1, -1), 4),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
            ("LEFTPADDING", (0, 0), (-1, -1), 5),
            ("RIGHTPADDING", (0, 0), (-1, -1), 5),
        ])
    )
    _, bh = t_bets.wrapOn(c, tc_w - 24, tc_h - 40)
    t_bets.drawOn(c, tc_x + 12, tc_y + tc_h - 34 - bh)

    # Bottom 2 cards
    draw_card(c, 28, 32, 442, 134, "Explicit Bets: Where We Double Down", fill=EMERALD_BG, border=EMERALD)
    p_dd = P(
        "• <b>Peer &amp; Group Engines (C04 + C05 + C01):</b> Allocate Rs.185,000 (62% of budget) to channels with proven 75-86% show-up and Rs.69-108/visitor.<br/>"
        "• <b>Mid-Funnel Recovery (#3):</b> Fixing the 23% confirmed no-show rate + 88 waitlisted slots yields higher marginal ROI than buying cold top-of-funnel clicks.<br/>"
        "• <b>Organic Search &amp; Community (C06/C07):</b> Reserve remaining Rs.35,000 to maintain Rs.72-97/visitor baseline.",
        S_BODY,
    )
    _, ddh = p_dd.wrapOn(c, 418, 100)
    p_dd.drawOn(c, 40, 32 + 134 - 32 - ddh)

    draw_card(c, 486, 32, W - 514, 134, "Explicit Rejections, Overlaps & Dependencies", fill=ROSE_BG, border=ROSE)
    p_rj = P(
        "• <b>Killed / Rejected:</b> Broad cold Paid Social prospecting (C02) and flat-fee Creator posts (C03)—together burned 55.5% of spend (Rs.152k) for 25% of visitors and 160 opt-outs.<br/>"
        "• <b>Overlap Guardrail:</b> Squad referrals (#2) and Club passes (#1) deduplicate person_id at check-in so one visitor isn't double-rewarded.<br/>"
        "• <b>Dependency:</b> #3 requires QR pass delivery before Apr 10 and rapid waitlist SLA (&lt;24h).",
        S_BODY,
    )
    _, rjh = p_rj.wrapOn(c, W - 514 - 24, 100)
    p_rj.drawOn(c, 498, 32 + 134 - 32 - rjh)


def draw_slide_3(c):
    draw_header(
        c,
        3,
        "Slide 3 · How Will You Know What's Working?",
        "Leading Indicators, Scale / Change / Stop Guardrails & Copilot Execution Loop",
        "Wired Live in Growth Center",
    )

    tc_x, tc_y, tc_w, tc_h = 28, 158, W - 56, H - 68 - 158
    draw_card(c, tc_x, tc_y, tc_w, tc_h, "Experimentation Matrix: Critical Risks, Early Signals & Measurable Thresholds")

    exp_data = [
        [
            P("Strategy Bet", S_HDR),
            P("Critical Variable & Risk", S_HDR),
            P("Early Signal (48-72h)", S_HDR),
            P("Scale Threshold (Green)", S_HDR),
            P("Change / Pivot (Yellow)", S_HDR),
            P("Stop / Cap (Red) & Action", S_HDR),
        ],
        [
            P("#1 Club Cohort Passes (C04)", S_CELL_B),
            P("Club leads stall between brochure download & group reg.", S_CELL),
            P(">=4 group regs per onboarded club within 72h", S_CELL),
            P("Cost/Vis <= Rs.90 & Reg->Vis >= 82% -> +Rs.20k budget", S_CELL),
            P("Reg->Vis 65-81% -> Bundle reserved workshop seats", S_CELL),
            P("Cost/Vis > Rs.140 after Rs.10k spent -> Pause low-yield colleges; shift to C05", S_CELL),
        ],
        [
            P("#2 Squad Referral Loop (C05)", S_CELL_B),
            P("Incentive gaming or low 3-friend completion rate.", S_CELL),
            P("Share rate >=25% & 48h invite completion >=30%", S_CELL),
            P("Cost/Vis <= Rs.80 & Reg->Vis >= 75% -> Raise reward cap", S_CELL),
            P("Completion <30% -> Lower threshold from 3 to 2 friends", S_CELL),
            P("Cost/Vis > Rs.130 or >5% duplicate/unverified -> Disable bonus; audit person_id", S_CELL),
        ],
        [
            P("#3 T-24h Nudges & Waitlist", S_CELL_B),
            P("Message fatigue spikes opt-outs (>5%) without lift.", S_CELL),
            P("QR pass open rate >=65% & waitlist confirm <24h", S_CELL),
            P("Show-up lift >=+8 pts vs holdout -> Roll out to all regs", S_CELL),
            P("Opt-outs 3-5% -> Cut from 3 pings to 1 pass-only SMS", S_CELL),
            P("Opt-outs >5% or zero Day-1 morning lift -> Halt broadcasts immediately", S_CELL),
        ],
        [
            P("#4 Ambassador Bounties (C01)", S_CELL_B),
            P("Reps spam unmotivated leads who cancel/no-show.", S_CELL),
            P("Verified check-ins per active ambassador", S_CELL),
            P("Cost/Vis <= Rs.110 & Reg->Vis >= 75% -> Unlock bonus tier", S_CELL),
            P(">40% inactive reps -> Reassign codes & pay only on check-in", S_CELL),
            P("Cost/Vis > Rs.160 or Reg->Vis < 60% -> Freeze stipends; cap cohort", S_CELL),
        ],
        [
            P("#5 Paid Social & Creators (C02/C03)", S_CELL_B),
            P("High CPL + 50% no-show drains Rs.152k with low yield.", S_CELL),
            P("48h reg_start->confirmed % & daily opt-out %", S_CELL),
            P("Re-enable cold ONLY if Cost/Vis <= Rs.140", S_CELL),
            P("Restrict strictly to brochure/page retargeting", S_CELL),
            P("Cost/Vis > Rs.250 or Opt-out > 8% (ACTIVE) -> Cap cold spend; shift to C04/C05", S_CELL),
        ],
    ]

    # Inner table width = 880 pt
    t_exp = Table(exp_data, colWidths=[106, 138, 132, 152, 152, 200])
    t_exp.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), INDIGO_DARK),
            ("GRID", (0, 0), (-1, -1), 0.4, SLATE_200),
            ("BACKGROUND", (3, 1), (3, -1), EMERALD_BG),
            ("BACKGROUND", (4, 1), (4, -1), AMBER_BG),
            ("BACKGROUND", (5, 1), (5, -1), ROSE_BG),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("TOPPADDING", (0, 0), (-1, -1), 4),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
            ("LEFTPADDING", (0, 0), (-1, -1), 5),
            ("RIGHTPADDING", (0, 0), (-1, -1), 5),
        ])
    )
    _, eh = t_exp.wrapOn(c, tc_w - 24, tc_h - 40)
    t_exp.drawOn(c, tc_x + 12, tc_y + tc_h - 34 - eh)

    # Bottom workflow banner
    draw_card(c, 28, 32, W - 56, 114, "How Our Growth Center Dashboard & Grounded AI Copilot Operationalize These Rules", fill=INDIGO_LIGHT, border=INDIGO)

    steps = [
        ("1. Measure (Point-in-Time)", "As-Of Date slider prevents future data leakage, deduplicates IDs, filters non-external rows, and switches Jan/Mar Targets."),
        ("2. Diagnose (Auto-Verdicts)", "Rule engine flags C02/C03 as CAP/RESTRUCTURE (>Rs.250/vis & <60% show-up) and C04/C05/C01 as SCALE."),
        ("3. Simulate & Decide", "What-if budget simulator + AI Copilot compute marginal net visitor gain using live edited store metrics."),
        ("4. Confirm & Execute", "Copilot proposes trackable tasks/budget updates with user confirmation; changes persist and recalculate KPIs."),
    ]
    box_w = (W - 56 - 24 - 30) / 4
    bx = 40
    for title_s, desc_s in steps:
        c.setFillColor(colors.white)
        c.setStrokeColor(SLATE_200)
        c.roundRect(bx, 42, box_w, 70, 6, fill=1, stroke=1)
        c.setFont("Helvetica-Bold", 8.1)
        c.setFillColor(INDIGO_DARK)
        c.drawString(bx + 8, 97, title_s)
        p = P(desc_s, S_SMALL)
        _, sh = p.wrapOn(c, box_w - 16, 50)
        p.drawOn(c, bx + 8, 92 - sh)
        bx += box_w + 10


def main():
    c = canvas.Canvas(OUT_PDF, pagesize=(W, H))
    c.setTitle("RISA Labs Growth APM Assignment - Attendee Growth Strategy")
    draw_slide_1(c)
    c.showPage()
    draw_slide_2(c)
    c.showPage()
    draw_slide_3(c)
    c.showPage()
    c.save()
    print("Generated PDF:", OUT_PDF)


if __name__ == "__main__":
    main()
