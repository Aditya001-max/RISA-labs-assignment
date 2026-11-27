import { computeFunnelSnapshot } from './analytics';
import type { CampaignMetrics, FunnelSnapshot, StoreData, TaskItem } from './types';

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface PendingAction {
  type: 'create_task' | 'update_campaign';
  summary: string;
  payload: Record<string, unknown>;
}

export interface CopilotResponse {
  reply: string;
  mode: 'gemini_tool_calling' | 'grounded_local_engine';
  tools_used: string[];
  citations: string[];
  pending_action?: PendingAction | null;
}

function executeTool(
  name: string,
  args: Record<string, unknown>,
  store: StoreData,
  defaultAsOfDate: string
): { result: unknown; citation: string } {
  const asOf = (typeof args.as_of_date === 'string' && args.as_of_date) || defaultAsOfDate;
  const snapshot = computeFunnelSnapshot(store, asOf);

  switch (name) {
    case 'get_funnel_snapshot': {
      return {
        result: {
          as_of_date: snapshot.as_of_date,
          active_target: snapshot.active_target,
          totals: snapshot.totals,
          hygiene_audit: snapshot.hygiene_audit,
        },
        citation: `Funnel snapshot as of ${snapshot.as_of_date} (${snapshot.active_target.target_version})`,
      };
    }

    case 'get_campaign_breakdown': {
      const cid = typeof args.campaign_id === 'string' ? args.campaign_id.toUpperCase() : null;
      const filtered = cid
        ? snapshot.campaigns.filter((c) => c.campaign_id.toUpperCase() === cid)
        : snapshot.campaigns;
      return {
        result: filtered,
        citation: cid
          ? `Live campaign metrics for ${cid} as of ${snapshot.as_of_date}`
          : `All ${filtered.length} campaigns as of ${snapshot.as_of_date}`,
      };
    }

    case 'get_dropoff_diagnostics': {
      const t = snapshot.totals;
      const identifiedDrop = Math.max(0, t.identified_external_people - t.walkin_visitors - t.external_registrations);
      const topNoShow = [...snapshot.campaigns].sort((a, b) => b.no_show_count - a.no_show_count);
      const topOptOut = [...snapshot.campaigns].sort((a, b) => b.opt_outs - a.opt_outs);
      return {
        result: {
          identified_non_registered_external: identifiedDrop,
          registrations_stuck_waitlisted: t.waitlisted_registrations,
          registrations_stuck_interested: t.interested_registrations,
          registrations_cancelled: t.cancelled_registrations,
          confirmed_no_shows: t.confirmed_no_shows,
          no_show_rate_pct: t.no_show_rate_pct,
          top_no_show_campaigns: topNoShow.slice(0, 3).map((c) => ({
            campaign_id: c.campaign_id,
            campaign_name: c.campaign_name,
            no_show_count: c.no_show_count,
            no_show_pct: c.no_show_pct,
          })),
          top_opt_out_campaigns: topOptOut.slice(0, 3).map((c) => ({
            campaign_id: c.campaign_id,
            campaign_name: c.campaign_name,
            opt_outs: c.opt_outs,
            opt_out_pct: c.opt_out_pct,
          })),
        },
        citation: `Funnel drop-off audit as of ${snapshot.as_of_date}`,
      };
    }

    case 'get_tasks': {
      const statusFilter = typeof args.status === 'string' ? args.status : null;
      const campFilter = typeof args.campaign_id === 'string' ? args.campaign_id.toUpperCase() : null;
      const tasks = store.tasks.filter((t) => {
        if (statusFilter && t.status !== statusFilter) return false;
        if (campFilter && t.campaign_id.toUpperCase() !== campFilter) return false;
        return true;
      });
      return {
        result: tasks,
        citation: `Execution Manager tasks (${tasks.length} matching)`,
      };
    }

    case 'simulate_budget_reallocation': {
      const fromId = String(args.from_campaign_id ?? 'C02').toUpperCase();
      const toId = String(args.to_campaign_id ?? 'C04').toUpperCase();
      const amount = Math.max(0, Number(args.amount_inr ?? 40000));
      const fromCamp = snapshot.campaigns.find((c) => c.campaign_id === fromId);
      const toCamp = snapshot.campaigns.find((c) => c.campaign_id === toId);
      if (!fromCamp || !toCamp) {
        return {
          result: { error: `Unknown campaign_id (${fromId} or ${toId}).` },
          citation: 'Campaign lookup',
        };
      }
      const fromCost = fromCamp.cost_per_visitor_inr ?? 273.5;
      const toCost = toCamp.cost_per_visitor_inr ?? 100;
      const visitorsLostAtAvg = Math.round(amount / fromCost);
      const visitorsGainedAtAvg = Math.round(amount / toCost);
      return {
        result: {
          assumption_note:
            'Linear marginal projection assuming historical average cost/visitor holds; diminishing returns may apply at higher scale.',
          from_campaign: `${fromCamp.campaign_id} ${fromCamp.campaign_name} (₹${fromCost}/visitor)`,
          to_campaign: `${toCamp.campaign_id} ${toCamp.campaign_name} (₹${toCost}/visitor)`,
          reallocated_inr: amount,
          estimated_visitors_forgone_from: visitorsLostAtAvg,
          estimated_visitors_gained_to: visitorsGainedAtAvg,
          net_incremental_visitors: visitorsGainedAtAvg - visitorsLostAtAvg,
        },
        citation: `Simulation using live unit costs as of ${snapshot.as_of_date}`,
      };
    }

    case 'check_missing_data': {
      return {
        result: {
          unavailable_fields: snapshot.unavailable_fields_note,
          note: 'The dataset only tracks Attendee marketing activity, person types, engagements, registration statuses, and check-ins in INR.',
        },
        citation: 'Attendee Dataset schema boundary check',
      };
    }

    default:
      return { result: { error: 'Unknown tool' }, citation: 'None' };
  }
}

const GEMINI_TOOLS = [
  {
    functionDeclarations: [
      {
        name: 'get_funnel_snapshot',
        description:
          'Get deduplicated external funnel totals, active target plan, goal gaps, and hygiene exclusions as of a date.',
        parameters: {
          type: 'OBJECT',
          properties: {
            as_of_date: { type: 'STRING', description: 'YYYY-MM-DD date in IST (default latest).' },
          },
        },
      },
      {
        name: 'get_campaign_breakdown',
        description:
          'Get live spend, allocated budget, registrations, confirmed count, unique external visitors, cost per visitor, opt-outs, and automated Scale/Watch/Cap verdict for all campaigns or one campaign_id.',
        parameters: {
          type: 'OBJECT',
          properties: {
            campaign_id: { type: 'STRING', description: 'Optional campaign ID like C01..C07.' },
            as_of_date: { type: 'STRING', description: 'Optional YYYY-MM-DD date.' },
          },
        },
      },
      {
        name: 'get_dropoff_diagnostics',
        description:
          'Analyze funnel leaks: identified non-registered leads, waitlisted/cancelled/interested registrations, confirmed no-shows, and opt-outs by campaign.',
        parameters: {
          type: 'OBJECT',
          properties: {
            as_of_date: { type: 'STRING', description: 'Optional YYYY-MM-DD date.' },
          },
        },
      },
      {
        name: 'get_tasks',
        description: 'List current Execution Manager tasks filtered optionally by status or campaign_id.',
        parameters: {
          type: 'OBJECT',
          properties: {
            status: { type: 'STRING', description: 'todo | in_progress | done' },
            campaign_id: { type: 'STRING', description: 'e.g. C01' },
          },
        },
      },
      {
        name: 'simulate_budget_reallocation',
        description:
          'Simulate reallocating INR budget from one campaign to another using live cost-per-visitor unit economics.',
        parameters: {
          type: 'OBJECT',
          properties: {
            from_campaign_id: { type: 'STRING' },
            to_campaign_id: { type: 'STRING' },
            amount_inr: { type: 'NUMBER' },
          },
          required: ['from_campaign_id', 'to_campaign_id', 'amount_inr'],
        },
      },
      {
        name: 'propose_task_creation',
        description:
          'Propose creating a new trackable task in the Execution Manager. Always requires explicit user confirmation in UI before saving.',
        parameters: {
          type: 'OBJECT',
          properties: {
            title: { type: 'STRING' },
            campaign_id: { type: 'STRING' },
            owner_name: { type: 'STRING' },
            due_date: { type: 'STRING', description: 'YYYY-MM-DD' },
            priority: { type: 'STRING', description: 'high | medium | low' },
            notes: { type: 'STRING' },
          },
          required: ['title', 'campaign_id', 'owner_name', 'due_date', 'priority'],
        },
      },
      {
        name: 'propose_budget_update',
        description:
          'Propose updating a campaign allocated budget or status in the Execution Manager. Requires user confirmation.',
        parameters: {
          type: 'OBJECT',
          properties: {
            campaign_id: { type: 'STRING' },
            allocated_budget_inr: { type: 'NUMBER' },
            status: { type: 'STRING', description: 'active | watch | paused | scaled' },
            rationale: { type: 'STRING' },
          },
          required: ['campaign_id', 'allocated_budget_inr', 'rationale'],
        },
      },
      {
        name: 'check_missing_data',
        description:
          'Check which business fields are NOT available in the Attendee dataset (e.g., venue capacity, ticket pricing, revenue, college names, NPS).',
        parameters: { type: 'OBJECT', properties: {} },
      },
    ],
  },
];

async function runGeminiCopilot(
  message: string,
  history: ChatTurn[],
  store: StoreData,
  asOfDate: string,
  apiKey: string
): Promise<CopilotResponse> {
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const systemInstruction = `You are the CampusFest 2025 (Bengaluru) Growth Analyst & Copilot for Challenge A (Attendee Growth).
Rules:
1. ALWAYS call tools to read live campaign metrics, funnel totals, drop-offs, and tasks. Never invent or recall numbers from memory—data may have been edited by the user!
2. Clearly separate **Observed Data** (from tools) from **Assumptions / Projections** (e.g. reallocation simulations or estimates).
3. If the user asks about metrics NOT in the dataset (e.g., venue capacity, ticket price/revenue, sponsorships, college names, student age/gender, post-event NPS, why someone cancelled), call check_missing_data and state clearly that the dataset does not contain those records and cannot support that answer.
4. When recommending operational changes or when the user asks to create a task or change a budget, call propose_task_creation or propose_budget_update so the user gets an interactive confirmation card.
5. Keep answers concise, structured with bullet points and exact INR / % figures.`;

  const contents: Array<Record<string, unknown>> = [
    ...history.slice(-8).map((h) => ({
      role: h.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: h.content }],
    })),
    { role: 'user', parts: [{ text: `[Context: Current dashboard As-Of Date = ${asOfDate}]\n${message}` }] },
  ];

  const toolsUsed: string[] = [];
  const citations: string[] = [];
  let pendingAction: PendingAction | null = null;

  for (let hop = 0; hop < 4; hop++) {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents,
        tools: GEMINI_TOOLS,
        generationConfig: { temperature: 0.2 },
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Gemini API error (${res.status}): ${errText.slice(0, 200)}`);
    }

    const data = await res.json();
    const candidate = data?.candidates?.[0];
    const parts = candidate?.content?.parts ?? [];
    const fnCalls = parts.filter((p: Record<string, unknown>) => p.functionCall);

    if (fnCalls.length === 0) {
      const text = parts
        .map((p: Record<string, unknown>) => (typeof p.text === 'string' ? p.text : ''))
        .join('\n')
        .trim();
      return {
        reply: text || 'I checked the live store, but could not generate a response.',
        mode: 'gemini_tool_calling',
        tools_used: Array.from(new Set(toolsUsed)),
        citations: Array.from(new Set(citations)),
        pending_action: pendingAction,
      };
    }

    contents.push({ role: 'model', parts });
    const responseParts: Array<Record<string, unknown>> = [];

    for (const part of fnCalls) {
      const call = part.functionCall as { name: string; args?: Record<string, unknown> };
      toolsUsed.push(call.name);
      const args = call.args ?? {};

      if (call.name === 'propose_task_creation') {
        pendingAction = {
          type: 'create_task',
          summary: `Create task "${args.title}" for ${args.owner_name} (${args.campaign_id}, due ${args.due_date})`,
          payload: {
            title: String(args.title ?? ''),
            campaign_id: String(args.campaign_id ?? 'C01'),
            owner_name: String(args.owner_name ?? 'Meera Iyer'),
            due_date: String(args.due_date ?? '2025-04-08'),
            priority: String(args.priority ?? 'high'),
            notes: String(args.notes ?? 'Proposed by AI Growth Copilot'),
            source: 'copilot',
          },
        };
        citations.push('Prepared task proposal (awaiting user confirmation)');
        responseParts.push({
          functionResponse: {
            name: call.name,
            response: { status: 'pending_user_confirmation', pendingAction },
          },
        });
      } else if (call.name === 'propose_budget_update') {
        pendingAction = {
          type: 'update_campaign',
          summary: `Update ${args.campaign_id} budget to ₹${Number(args.allocated_budget_inr).toLocaleString('en-IN')}`,
          payload: {
            campaign_id: String(args.campaign_id),
            allocated_budget_inr: Number(args.allocated_budget_inr),
            status: args.status ? String(args.status) : undefined,
            rationale: String(args.rationale ?? ''),
          },
        };
        citations.push(`Prepared budget proposal for ${args.campaign_id} (awaiting user confirmation)`);
        responseParts.push({
          functionResponse: {
            name: call.name,
            response: { status: 'pending_user_confirmation', pendingAction },
          },
        });
      } else {
        const exec = executeTool(call.name, args, store, asOfDate);
        citations.push(exec.citation);
        responseParts.push({
          functionResponse: {
            name: call.name,
            response: { data: exec.result },
          },
        });
      }
    }

    contents.push({ role: 'user', parts: responseParts });
  }

  return {
    reply: 'Reached tool-calling limit while querying live data. Please refine your question.',
    mode: 'gemini_tool_calling',
    tools_used: Array.from(new Set(toolsUsed)),
    citations: Array.from(new Set(citations)),
    pending_action: pendingAction,
  };
}

function findMentionedCampaign(text: string, campaigns: CampaignMetrics[]): CampaignMetrics | undefined {
  const upper = text.toUpperCase();
  for (const c of campaigns) {
    if (upper.includes(c.campaign_id.toUpperCase()) || text.toLowerCase().includes(c.campaign_name.toLowerCase())) {
      return c;
    }
  }
  return undefined;
}

function runGroundedLocalEngine(
  message: string,
  history: ChatTurn[],
  store: StoreData,
  asOfDate: string
): CopilotResponse {
  const snapshot: FunnelSnapshot = computeFunnelSnapshot(store, asOfDate);
  const q = message.toLowerCase();
  const prevUserText = history
    .filter((h) => h.role === 'user')
    .slice(-1)[0]
    ?.content.toLowerCase() ?? '';
  const combinedContext = `${prevUserText} ${q}`;

  // 1. Check for unanswerable / missing-data queries first
  const missingTriggers = [
    { kw: ['capacity', 'venue size', 'max seat', 'fire code'], label: 'venue physical capacity limit' },
    { kw: ['revenue', 'ticket price', 'profit', 'roas', 'roi inr', 'margin', 'sponsor'], label: 'ticket pricing, revenue, or sponsorship cash' },
    { kw: ['nps', 'satisfaction', 'feedback score', 'rating', 'survey'], label: 'post-event NPS or attendee feedback ratings' },
    { kw: ['which college', 'college name', 'university', 'branch', 'semester', 'age', 'gender'], label: 'individual college names or demographic attributes' },
    { kw: ['why did they cancel', 'cancellation reason', 'reason for no-show'], label: 'qualitative reasons for cancellations or no-shows' },
  ];
  for (const m of missingTriggers) {
    if (m.kw.some((k) => q.includes(k))) {
      const check = executeTool('check_missing_data', {}, store, asOfDate);
      return {
        reply: [
          `**Insufficient Evidence — Missing Dataset Field**`,
          ``,
          `I cannot answer this from the current dataset because **${m.label}** is not recorded in \`Attendee Dataset.xlsx\` (or the live app store).`,
          ``,
          `**What the live dataset *does* cover (Observed Data as of ${snapshot.as_of_date}):**`,
          `- Marketing spend in INR (₹${snapshot.totals.total_spend_inr.toLocaleString('en-IN')}) and impressions/clicks/sessions.`,
          `- Person types (\`external\`, \`internal\`, \`staff\`, \`test\`), engagement events, registration status history (\`confirmed\`, \`cancelled\`, \`waitlisted\`, \`interested\`), and verified check-ins (${snapshot.totals.unique_external_visitors.toLocaleString('en-IN')} unique external visitors).`,
          ``,
          `**Suggested Next Step:** If you want to track ${m.label}, add a survey/CRM field or log it as a manual planning constraint in your strategy assumptions.`,
        ].join('\n'),
        mode: 'grounded_local_engine',
        tools_used: ['check_missing_data'],
        citations: [check.citation],
      };
    }
  }

  // 2. Task creation / action translation intent
  if (
    /\b(create|add|make|log|open)\s+(a\s+|an\s+|new\s+)?task\b/i.test(q) ||
    q.includes('assign') ||
    q.includes('turn this into a task') ||
    q.includes('action item')
  ) {
    const camp = findMentionedCampaign(message, snapshot.campaigns) ??
      findMentionedCampaign(prevUserText, snapshot.campaigns) ??
      [...snapshot.campaigns].sort((a, b) => (b.cost_per_visitor_inr ?? 0) - (a.cost_per_visitor_inr ?? 0))[0];

    const isBudgetCut = camp.verdict === 'CAP / RESTRUCTURE';
    const title = isBudgetCut
      ? `Cap underperforming ${camp.campaign_name} spend & reallocate budget to C04/C05`
      : `Scale ${camp.campaign_name} & clear registration bottlenecks`;

    const pending: PendingAction = {
      type: 'create_task',
      summary: `Create high-priority task for ${camp.owner_name} on ${camp.campaign_id} (${camp.campaign_name})`,
      payload: {
        title,
        campaign_id: camp.campaign_id,
        owner_name: camp.owner_name,
        due_date: '2025-04-05',
        priority: 'high',
        notes: `Grounded trigger: ${camp.verdict_reasons.join(' ')}`,
        source: 'copilot',
      },
    };

    return {
      reply: [
        `**Proposed Execution Task (Requires Your Confirmation)**`,
        ``,
        `Based on live metrics for **${camp.campaign_id} ${camp.campaign_name}** (Observed: ₹${camp.spend_inr.toLocaleString('en-IN')} spend, ${camp.unique_external_visitors} visitors, ₹${camp.cost_per_visitor_inr ?? 'N/A'}/visitor, ${camp.reg_to_visitor_pct}% reg→visitor):`,
        `- **Title:** ${title}`,
        `- **Owner:** ${camp.owner_name}`,
        `- **Priority:** High | **Due:** 2025-04-05`,
        ``,
        `Click **Confirm & Create Task** below to save this directly into the Execution Manager.`,
      ].join('\n'),
      mode: 'grounded_local_engine',
      tools_used: ['get_campaign_breakdown', 'propose_task_creation'],
      citations: [`Live campaign metrics for ${camp.campaign_id} as of ${snapshot.as_of_date}`],
      pending_action: pending,
    };
  }

  // 3. Budget reallocation simulation
  if (q.includes('reallocat') || q.includes('shift budget') || q.includes('move ₹') || q.includes('move rs') || q.includes('simulate')) {
    const amountMatch = message.replace(/,/g, '').match(/(\d{4,6})/);
    const amount = amountMatch ? Number(amountMatch[1]) : 40000;
    const fromCamp =
      findMentionedCampaign(message.split('to')[0] ?? '', snapshot.campaigns) ??
      snapshot.campaigns.find((c) => c.campaign_id === 'C02')!;
    const toCamp =
      findMentionedCampaign(message.split('to')[1] ?? '', snapshot.campaigns) ??
      snapshot.campaigns.find((c) => c.campaign_id === 'C04')!;

    const sim = executeTool(
      'simulate_budget_reallocation',
      { from_campaign_id: fromCamp.campaign_id, to_campaign_id: toCamp.campaign_id, amount_inr: amount },
      store,
      asOfDate
    );
    const r = sim.result as Record<string, unknown>;
    return {
      reply: [
        `**Budget Reallocation Simulation (${fromCamp.campaign_id} → ${toCamp.campaign_id})**`,
        ``,
        `**Observed Unit Economics (as of ${snapshot.as_of_date}):**`,
        `- Source: **${r.from_campaign}**`,
        `- Target: **${r.to_campaign}**`,
        ``,
        `**Modeled Assumption & Projection (shifting ₹${amount.toLocaleString('en-IN')}):**`,
        `- Estimated visitors forgone in ${fromCamp.campaign_id}: **~${r.estimated_visitors_forgone_from}**`,
        `- Estimated visitors gained in ${toCamp.campaign_id}: **~${r.estimated_visitors_gained_to}**`,
        `- **Net projected uplift:** **+${r.net_incremental_visitors} unique external visitors**`,
        ``,
        `*(Caveat: ${r.assumption_note})*`,
      ].join('\n'),
      mode: 'grounded_local_engine',
      tools_used: ['simulate_budget_reallocation'],
      citations: [sim.citation],
      pending_action: {
        type: 'update_campaign',
        summary: `Increase ${toCamp.campaign_id} budget by ₹${amount.toLocaleString('en-IN')} (to ₹${(toCamp.allocated_budget_inr + amount).toLocaleString('en-IN')})`,
        payload: {
          campaign_id: toCamp.campaign_id,
          allocated_budget_inr: toCamp.allocated_budget_inr + amount,
          status: 'scaled',
          rationale: `Simulated +${r.net_incremental_visitors} net visitors via reallocation from ${fromCamp.campaign_id}.`,
        },
      },
    };
  }

  // 4. Specific campaign lookup or follow-up ("what about its no-shows / opt-outs?")
  const mentionedCamp = findMentionedCampaign(message, snapshot.campaigns) ??
    (q.includes('it') || q.includes('that campaign') || q.includes('this channel')
      ? findMentionedCampaign(prevUserText, snapshot.campaigns)
      : undefined);

  if (mentionedCamp) {
    return {
      reply: [
        `**${mentionedCamp.campaign_id}: ${mentionedCamp.campaign_name} (Owner: ${mentionedCamp.owner_name})**`,
        ``,
        `**Observed Performance (as of ${snapshot.as_of_date}):**`,
        `- **Spend / Allocated Budget:** ₹${mentionedCamp.spend_inr.toLocaleString('en-IN')} / ₹${mentionedCamp.allocated_budget_inr.toLocaleString('en-IN')} (${mentionedCamp.budget_utilization_pct}%)`,
        `- **Funnel:** ${mentionedCamp.identified_external_people} identified external → ${mentionedCamp.external_registrations} regs (${mentionedCamp.confirmed_registrations} confirmed, ${mentionedCamp.waitlisted_registrations} waitlisted, ${mentionedCamp.cancelled_registrations} cancelled) → **${mentionedCamp.unique_external_visitors} unique visitors**`,
        `- **Unit Economics:** ₹${mentionedCamp.cost_per_visitor_inr ?? 'N/A'}/visitor | ₹${mentionedCamp.cost_per_registration_inr ?? 'N/A'}/reg | **${mentionedCamp.reg_to_visitor_pct}% reg→visitor**`,
        `- **Friction:** ${mentionedCamp.no_show_count} confirmed no-shows (${mentionedCamp.no_show_pct}%) | ${mentionedCamp.opt_outs} opt-outs (${mentionedCamp.opt_out_pct}%)`,
        ``,
        `**Verdict: \`${mentionedCamp.verdict}\`** — ${mentionedCamp.verdict_reasons.join(' ')}`,
      ].join('\n'),
      mode: 'grounded_local_engine',
      tools_used: ['get_campaign_breakdown'],
      citations: [`Live metrics for ${mentionedCamp.campaign_id} as of ${snapshot.as_of_date}`],
    };
  }

  // 5. Bottlenecks / Drop-offs / No-shows / Why we missed goal
  if (
    q.includes('bottleneck') ||
    q.includes('no-show') ||
    q.includes('no show') ||
    q.includes('drop') ||
    q.includes('leak') ||
    q.includes('why') ||
    q.includes('miss') ||
    q.includes('opt')
  ) {
    const diag = executeTool('get_dropoff_diagnostics', {}, store, asOfDate);
    const d = diag.result as Record<string, unknown>;
    const t = snapshot.totals;
    const topNoShow = d.top_no_show_campaigns as Array<Record<string, unknown>>;
    const topOptOut = d.top_opt_out_campaigns as Array<Record<string, unknown>>;

    return {
      reply: [
        `**Funnel Bottleneck Diagnosis (Observed as of ${snapshot.as_of_date})**`,
        ``,
        `We recorded **${t.unique_external_visitors.toLocaleString('en-IN')} unique external visitors** vs. the **${snapshot.active_target.unique_external_visitors_goal.toLocaleString('en-IN')}** goal (**${t.visitor_gap_to_goal} gap**). Three bottlenecks explain the shortfall:`,
        `1. **Confirmed-to-Attendee No-Show Leak (${t.confirmed_no_shows} people, ${t.no_show_rate_pct}%):** Worst in ${topNoShow.map((c) => `${c.campaign_id} ${c.campaign_name} (${c.no_show_count} no-shows, ${c.no_show_pct}%)`).join(', ')}.`,
        `2. **Top-of-Funnel Drop Before Registration (${d.identified_non_registered_external} identified external leads):** Mostly cold traffic that never finished registration.`,
        `3. **Stuck/Lost Registrations & Opt-outs:** ${t.waitlisted_registrations} waitlisted + ${t.interested_registrations} interested + ${t.cancelled_registrations} cancelled. Opt-outs are highest in ${topOptOut.slice(0, 2).map((c) => `${c.campaign_id} (${c.opt_outs}, ${c.opt_out_pct}%)`).join(' and ')}.`,
        ``,
        `**Recommended Actions:** Release the ${t.waitlisted_registrations} waitlisted slots, deploy T-24h/T-3h reminders for confirmed \`C02\`/\`C03\` registrants, and shift unspent/capped budget into \`C04\`/\`C05\`.`,
      ].join('\n'),
      mode: 'grounded_local_engine',
      tools_used: ['get_funnel_snapshot', 'get_dropoff_diagnostics'],
      citations: [`Funnel snapshot & drop-off audit as of ${snapshot.as_of_date}`],
    };
  }

  // 6. Best / Worst campaigns / Scale vs Stop / Overview
  const byBest = [...snapshot.campaigns]
    .filter((c) => c.cost_per_visitor_inr !== null)
    .sort((a, b) => (a.cost_per_visitor_inr ?? 9999) - (b.cost_per_visitor_inr ?? 9999));
  const best = byBest[0];
  const worst = byBest[byBest.length - 1];
  const t = snapshot.totals;
  const openTasks = store.tasks.filter((tk) => tk.status !== 'done').length;

  return {
    reply: [
      `**CampusFest 2025 Live Executive Summary (as of ${snapshot.as_of_date})**`,
      ``,
      `**Observed Funnel & Goal Progress (${snapshot.active_target.target_version}):**`,
      `- **Unique External Visitors:** **${t.unique_external_visitors.toLocaleString('en-IN')}** / ${snapshot.active_target.unique_external_visitors_goal.toLocaleString('en-IN')} (${t.visitor_gap_to_goal >= 0 ? `+${t.visitor_gap_to_goal}` : t.visitor_gap_to_goal}) — includes ${t.registered_visitors} registered + ${t.walkin_visitors} walk-ins.`,
      `- **External Registrations:** **${t.external_registrations.toLocaleString('en-IN')}** / ${snapshot.active_target.registration_goal.toLocaleString('en-IN')} (${t.confirmed_registrations} confirmed, ${t.waitlisted_registrations} waitlisted).`,
      `- **Spend vs. Target Budget:** ₹${t.total_spend_inr.toLocaleString('en-IN')} / ₹${snapshot.active_target.marketing_budget_inr.toLocaleString('en-IN')} (₹${t.remaining_target_budget_inr.toLocaleString('en-IN')} unspent; ₹${t.blended_cost_per_visitor_inr ?? 'N/A'} blended cost/visitor).`,
      `- **Data Hygiene Applied:** Deduplicated ${snapshot.hygiene_audit.duplicate_checkins_removed} check-ins & ${snapshot.hygiene_audit.duplicate_reg_history_removed} history rows; excluded ${snapshot.hygiene_audit.non_external_people_excluded} internal/staff/test people and ${snapshot.hygiene_audit.invalid_checkins_excluded} denied/unverified check-ins.`,
      ``,
      `**Channel Highlights:**`,
      `- **Most Efficient:** ${best ? `${best.campaign_id} ${best.campaign_name} at ₹${best.cost_per_visitor_inr}/visitor (${best.reg_to_visitor_pct}% reg→visitor)` : 'N/A'}`,
      `- **Least Efficient:** ${worst ? `${worst.campaign_id} ${worst.campaign_name} at ₹${worst.cost_per_visitor_inr}/visitor (${worst.reg_to_visitor_pct}% reg→visitor)` : 'N/A'}`,
      `- **Active Execution Tasks:** ${openTasks} open out of ${store.tasks.length} total.`,
      ``,
      `Ask me to *"diagnose bottlenecks"*, *"simulate moving ₹40,000 from C02 to C04"*, *"create a task for C02"*, or test missing data like *"what is our venue capacity?"*.`,
    ].join('\n'),
    mode: 'grounded_local_engine',
    tools_used: ['get_funnel_snapshot', 'get_campaign_breakdown', 'get_tasks'],
    citations: [`Live snapshot & ${snapshot.campaigns.length} campaigns as of ${snapshot.as_of_date}`],
  };
}

export async function handleCopilotChat(params: {
  message: string;
  history: ChatTurn[];
  store: StoreData;
  asOfDate: string;
  userApiKey?: string;
}): Promise<CopilotResponse> {
  const apiKey = params.userApiKey?.trim() || process.env.GEMINI_API_KEY?.trim() || '';
  if (apiKey) {
    try {
      return await runGeminiCopilot(
        params.message,
        params.history,
        params.store,
        params.asOfDate,
        apiKey
      );
    } catch (err) {
      const fallback = runGroundedLocalEngine(
        params.message,
        params.history,
        params.store,
        params.asOfDate
      );
      fallback.reply = `*(Gemini API call failed: ${err instanceof Error ? err.message : 'Unknown error'} — fell back to grounded local tool engine)*\n\n${fallback.reply}`;
      return fallback;
    }
  }

  return runGroundedLocalEngine(
    params.message,
    params.history,
    params.store,
    params.asOfDate
  );
}
