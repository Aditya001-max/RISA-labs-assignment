'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Database,
  FlaskConical,
  KeyRound,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Sliders,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { ArcGauge } from '@/components/ArcGauge';
import { CopilotPanel } from '@/components/CopilotPanel';
import { DonutCard } from '@/components/DonutCard';
import { SparkCard } from '@/components/SparkCard';
import { TrendChart } from '@/components/TrendChart';
import type { PendingAction } from '@/lib/copilot';
import type { CampaignMetrics, FunnelSnapshot, TaskItem } from '@/lib/types';

type TabKey = 'overview' | 'diagnose' | 'manage' | 'experiments';

const DATE_STRIP = [
  { top: 'Feb', num: '15', label: 'Early', date: '2025-02-15' },
  { top: 'Mar', num: '14', label: 'Pre-Rev', date: '2025-03-14' },
  { top: 'Mar', num: '15', label: 'Revised', date: '2025-03-15' },
  { top: 'Apr', num: '11', label: 'Eve', date: '2025-04-11' },
  { top: 'Apr', num: '12', label: 'Day 1', date: '2025-04-12' },
  { top: 'Apr', num: '13', label: 'Day 2', date: '2025-04-13' },
  { top: 'Apr', num: '20', label: 'Final', date: '2025-04-20' },
];

const GUARDRAIL_EXPERIMENTS = [
  {
    rank: 1,
    bet: 'College Club Cohort Passes (C04)',
    decision: 'DOUBLE DOWN',
    scaleThreshold: 'Cost/Visitor ≤ ₹90 & Reg→Visitor ≥ 82%',
    changeThreshold: 'Reg→Visitor 65%–81% → bundle reserved workshop seats',
    stopThreshold: 'Cost/Visitor > ₹140 after ₹10k incremental spend',
    campaignId: 'C04',
  },
  {
    rank: 2,
    bet: 'Two-Sided Squad Referral Loop (C05)',
    decision: 'DOUBLE DOWN',
    scaleThreshold: 'Cost/Visitor ≤ ₹80 & Reg→Visitor ≥ 75%',
    changeThreshold: 'Invite completion < 30% → lower squad reward from 3 to 2 friends',
    stopThreshold: 'Cost/Visitor > ₹130 or duplicate check-ins > 5%',
    campaignId: 'C05',
  },
  {
    rank: 3,
    bet: 'WhatsApp T-24h Reminders & Waitlist Rescue',
    decision: 'DOUBLE DOWN',
    scaleThreshold: 'Confirmed→Visitor lift ≥ +8 pts on C02/C03 cohorts',
    changeThreshold: 'Opt-out rate > 5% → reduce from 3 nudges to 1 pass-only SMS',
    stopThreshold: 'Zero lift in Day-1 morning check-ins vs control cohort',
    campaignId: 'C02',
  },
  {
    rank: 4,
    bet: 'Campus Ambassadors Check-in Bounties (C01)',
    decision: 'OPTIMIZE',
    scaleThreshold: 'Cost/Visitor ≤ ₹110 & Reg→Visitor ≥ 75%',
    changeThreshold: 'Dormant ambassadors > 40% → tie stipends to verified check-ins',
    stopThreshold: 'Cost/Visitor > ₹160 or Reg→Visitor < 60%',
    campaignId: 'C01',
  },
  {
    rank: 5,
    bet: 'Paid Social & Creator Restructure (C02 / C03)',
    decision: 'CAP / RESTRUCTURE',
    scaleThreshold: 'Only re-enable prospecting if Cost/Visitor drops ≤ ₹140',
    changeThreshold: 'Restrict spend strictly to brochure/page-visit retargeting',
    stopThreshold: 'Cost/Visitor > ₹250 or Opt-out > 8% (CURRENTLY TRIGGERED)',
    campaignId: 'C03',
  },
];

export default function GrowthCenterPage() {
  const [tab, setTab] = useState<TabKey>('overview');
  const [asOfDate, setAsOfDate] = useState('2025-04-20');
  const [snapshot, setSnapshot] = useState<FunnelSnapshot | null>(null);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [persistenceMode, setPersistenceMode] = useState<string>('local_file_store');
  const [loading, setLoading] = useState(true);
  const [busyMsg, setBusyMsg] = useState<string | null>(null);

  const [geminiKey, setGeminiKey] = useState('');
  const [showKeyModal, setShowKeyModal] = useState(false);

  const [simFrom, setSimFrom] = useState('C02');
  const [simTo, setSimTo] = useState('C04');
  const [simAmount, setSimAmount] = useState(40000);

  const [budgetEdits, setBudgetEdits] = useState<Record<string, number>>({});
  const [newCampName, setNewCampName] = useState('');
  const [newCampChannel, setNewCampChannel] = useState('whatsapp_nudge');
  const [newCampBudget, setNewCampBudget] = useState(15000);
  const [newCampOwner, setNewCampOwner] = useState('Meera Iyer');

  const [taskTitle, setTaskTitle] = useState('');
  const [taskCampaign, setTaskCampaign] = useState('C04');
  const [taskOwner, setTaskOwner] = useState('Meera Iyer');
  const [taskDue, setTaskDue] = useState('2025-04-08');
  const [taskPriority, setTaskPriority] = useState<'high' | 'medium' | 'low'>('high');

  // Extended DESIGN.md UI states: search, verdict filter, selected row popover, segmented task filter
  const [diagSearch, setDiagSearch] = useState('');
  const [diagVerdictFilter, setDiagVerdictFilter] = useState<string>('ALL');
  const [selectedCampaign, setSelectedCampaign] = useState<CampaignMetrics | null>(null);
  const [taskStatusFilter, setTaskStatusFilter] = useState<'all' | 'open' | 'done'>('all');

  const loadDashboard = useCallback(async (dateVal: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/dashboard?asOfDate=${encodeURIComponent(dateVal)}`);
      const data = await res.json();
      setSnapshot(data.snapshot);
      setTasks(data.tasks ?? []);
      if (data.persistence_mode) setPersistenceMode(data.persistence_mode);
      const edits: Record<string, number> = {};
      for (const c of data.snapshot?.campaigns ?? []) {
        edits[c.campaign_id] = c.allocated_budget_inr;
      }
      setBudgetEdits(edits);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard(asOfDate);
  }, [asOfDate, loadDashboard]);

  async function handleReset() {
    setBusyMsg('Resetting to original Attendee Dataset...');
    const res = await fetch('/api/reset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ asOfDate }),
    });
    const data = await res.json();
    setSnapshot(data.snapshot);
    setTasks(data.tasks);
    const edits: Record<string, number> = {};
    for (const c of data.snapshot?.campaigns ?? []) {
      edits[c.campaign_id] = c.allocated_budget_inr;
    }
    setBudgetEdits(edits);
    setBusyMsg(null);
  }

  async function updateCampaign(
    campaignId: string,
    patch: { allocated_budget_inr?: number; status?: string; add_spend_inr?: number }
  ) {
    setBusyMsg(`Updating ${campaignId}...`);
    const res = await fetch('/api/campaigns', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ campaign_id: campaignId, asOfDate, ...patch }),
    });
    const data = await res.json();
    if (data.snapshot) setSnapshot(data.snapshot);
    setBusyMsg(null);
  }

  async function createCampaign(e: React.FormEvent) {
    e.preventDefault();
    if (!newCampName.trim()) return;
    setBusyMsg('Adding campaign...');
    const res = await fetch('/api/campaigns', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        campaign_name: newCampName,
        channel: newCampChannel,
        allocated_budget_inr: newCampBudget,
        owner_name: newCampOwner,
        asOfDate,
      }),
    });
    const data = await res.json();
    if (data.snapshot) setSnapshot(data.snapshot);
    setNewCampName('');
    setBusyMsg(null);
  }

  async function createTask(e: React.FormEvent) {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    const res = await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: taskTitle,
        campaign_id: taskCampaign,
        owner_name: taskOwner,
        due_date: taskDue,
        priority: taskPriority,
        source: 'manual',
        asOfDate,
      }),
    });
    const data = await res.json();
    if (data.tasks) setTasks(data.tasks);
    if (data.snapshot) setSnapshot(data.snapshot);
    setTaskTitle('');
  }

  async function cycleTaskStatus(task: TaskItem) {
    const next =
      task.status === 'todo' ? 'in_progress' : task.status === 'in_progress' ? 'done' : 'todo';
    const res = await fetch('/api/tasks', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ task_id: task.task_id, status: next, asOfDate }),
    });
    const data = await res.json();
    if (data.tasks) setTasks(data.tasks);
    if (data.snapshot) setSnapshot(data.snapshot);
  }

  async function deleteTask(taskId: string) {
    const res = await fetch(
      `/api/tasks?task_id=${encodeURIComponent(taskId)}&asOfDate=${encodeURIComponent(asOfDate)}`,
      { method: 'DELETE' }
    );
    const data = await res.json();
    if (data.tasks) setTasks(data.tasks);
    if (data.snapshot) setSnapshot(data.snapshot);
  }

  async function handleCopilotAction(action: PendingAction) {
    if (action.type === 'create_task') {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...action.payload, asOfDate }),
      });
      const data = await res.json();
      if (data.tasks) setTasks(data.tasks);
      if (data.snapshot) setSnapshot(data.snapshot);
    } else if (action.type === 'update_campaign') {
      await updateCampaign(String(action.payload.campaign_id), {
        allocated_budget_inr: Number(action.payload.allocated_budget_inr),
        status: action.payload.status ? String(action.payload.status) : undefined,
      });
    }
  }

  const t = snapshot?.totals;
  const target = snapshot?.active_target;

  const simFromCamp = snapshot?.campaigns.find((c) => c.campaign_id === simFrom);
  const simToCamp = snapshot?.campaigns.find((c) => c.campaign_id === simTo);
  const simLost = simFromCamp?.cost_per_visitor_inr
    ? Math.round(simAmount / simFromCamp.cost_per_visitor_inr)
    : 0;
  const simGained = simToCamp?.cost_per_visitor_inr
    ? Math.round(simAmount / simToCamp.cost_per_visitor_inr)
    : Math.round(simAmount / 110);

  return (
    <div className="min-h-screen bg-[#F4F7FB]">
      {/* Floating Translucent Pill Header (DESIGN.md Pattern #1) */}
      <header className="sticky top-0 z-20 border-b border-[#E6EDF6] bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Brand + Greeting */}
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#1D63FF] text-sm font-bold text-white shadow-sm">
              CF
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-[#0F1E36]">
                  CampusFest 2025 · Growth Center
                </h1>
                <span className="rounded-full bg-[#EAF1FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#1D63FF]">
                  Bengaluru · Challenge A
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#E6EDF6] bg-[#F8FAFD] px-2 py-0.5 text-[10px] font-medium text-[#526581]">
                  <Database className="h-2.5 w-2.5 text-[#1D63FF]" />
                  {persistenceMode === 'supabase_postgres' ? 'Supabase Postgres' : 'Persistent Store'}
                </span>
              </div>
              <p className="text-xs text-[#8395AE]">
                Active Plan: <span className="font-semibold text-[#526581]">{target?.target_version ?? '...'}</span>
                {busyMsg ? <span className="ml-2 font-semibold text-[#1D63FF]">· {busyMsg}</span> : null}
              </p>
            </div>
          </div>

          {/* Floating Pill Navigation (Pattern #1) */}
          <nav className="flex items-center gap-1 rounded-full border border-[#E6EDF6] bg-[#F8FAFD] p-1">
            {[
              { id: 'overview', label: 'Overview', icon: BarChart3 },
              { id: 'diagnose', label: 'Diagnose', icon: Activity },
              { id: 'manage', label: 'Execution', icon: ClipboardList },
              { id: 'experiments', label: 'Guardrails', icon: FlaskConical },
            ].map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id as TabKey)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-[#1D63FF] text-white shadow-sm'
                      : 'text-[#526581] hover:text-[#0F1E36]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Date Capsule & Circular Utility Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-full border border-[#E6EDF6] bg-[#F8FAFD] px-3 py-1.5 text-xs">
              <Calendar className="h-3.5 w-3.5 text-[#1D63FF]" />
              <span className="font-medium text-[#8395AE]">As-Of</span>
              <input
                type="date"
                min="2025-01-15"
                max="2025-04-20"
                value={asOfDate}
                onChange={(e) => setAsOfDate(e.target.value)}
                className="bg-transparent font-semibold text-[#0F1E36] tabular-nums focus:outline-none"
              />
            </div>

            <div className="hidden 2xl:flex items-center gap-1">
              {DATE_STRIP.map((p) => (
                <button
                  key={p.date}
                  type="button"
                  onClick={() => setAsOfDate(p.date)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                    asOfDate === p.date
                      ? 'bg-[#EAF1FF] font-semibold text-[#1D63FF]'
                      : 'text-[#8395AE] hover:bg-white hover:text-[#0F1E36]'
                  }`}
                >
                  {p.top} {p.num}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowKeyModal(true)}
              title="Connect Google AI Studio Gemini Key"
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                geminiKey
                  ? 'border-[#BFD4FF] bg-[#EAF1FF] text-[#1D63FF]'
                  : 'border-[#E6EDF6] bg-white text-[#526581] hover:border-[#BFD4FF]'
              }`}
            >
              <KeyRound className="h-3.5 w-3.5" />
              {geminiKey ? 'Gemini Live' : 'Gemini Key'}
            </button>

            <button
              type="button"
              onClick={handleReset}
              title="Reset to Original Attendee Dataset"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E6EDF6] bg-white text-[#526581] transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Bento Grid + Persistent Copilot Sidebar */}
      <main className="mx-auto grid max-w-[1600px] grid-cols-1 gap-5 px-4 py-5 sm:px-6 lg:grid-cols-12">
        <section className="space-y-5 lg:col-span-8">
          {loading || !snapshot || !t || !target ? (
            <div className="bento-card flex h-72 items-center justify-center text-sm text-[#8395AE]">
              <RefreshCw className="mr-2 h-4 w-4 animate-spin text-[#1D63FF]" /> Loading deduplicated dataset...
            </div>
          ) : (
            <>
              {/* Top 4-up Mini Sparkline/Equalizer KPI Tiles (Pattern #4) */}
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <SparkCard
                  title="External Registrations"
                  subtitle={`Goal ${target.registration_goal.toLocaleString('en-IN')}`}
                  value={t.external_registrations.toLocaleString('en-IN')}
                  pillText={`${t.confirmed_registrations} confirmed`}
                  pillTone={t.reg_gap_to_goal >= 0 ? 'green' : 'amber'}
                  variant="bars"
                  bars={[28, 44, 58, 66, 75, 82, 90, 84, 79, 88]}
                  onClick={() => setTab('overview')}
                />
                <SparkCard
                  title="Spend vs. Budget"
                  subtitle={`Cap ₹${(target.marketing_budget_inr / 1000).toFixed(0)}k`}
                  value={`₹${(t.total_spend_inr / 1000).toFixed(0)}k`}
                  pillText={`₹${(t.remaining_target_budget_inr / 1000).toFixed(0)}k unspent`}
                  pillTone="blue"
                  variant="wave"
                  onClick={() => setTab('manage')}
                />
                <SparkCard
                  title="Blended Cost / Visitor"
                  subtitle="Target ≤ ₹115/vis"
                  value={t.blended_cost_per_visitor_inr ? `₹${t.blended_cost_per_visitor_inr}` : '—'}
                  pillText={`Reg CAC: ₹${t.blended_cost_per_reg_inr ?? '—'}`}
                  pillTone={
                    t.blended_cost_per_visitor_inr && t.blended_cost_per_visitor_inr <= 115
                      ? 'green'
                      : 'amber'
                  }
                  variant="bars"
                  bars={[88, 76, 94, 55, 42, 48, 52, 61, 58, 49]}
                  onClick={() => setTab('diagnose')}
                />
                <SparkCard
                  title="Confirmed No-Shows"
                  subtitle="Confirmed → Attendance"
                  value={`${t.no_show_rate_pct}%`}
                  pillText={`${t.confirmed_no_shows} did not check in`}
                  pillTone={t.no_show_rate_pct > 20 ? 'rose' : 'green'}
                  variant="wave"
                  onClick={() => setTab('diagnose')}
                />
              </div>

              {/* TAB 1: OVERVIEW (Arc Gauge + Cobalt Hero Bento + Soft Area Velocity) */}
              {tab === 'overview' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
                    {/* Arc Progress Gauge Card (Pattern #2) */}
                    <div className="bento-card flex flex-col justify-between p-5 md:col-span-5">
                      <div className="flex items-center justify-between">
                        <div>
                          <h2 className="text-sm font-bold text-[#0F1E36]">Attendance Progress</h2>
                          <p className="text-xs text-[#8395AE]">Verified external visitors vs. goal</p>
                        </div>
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                          <ShieldCheck className="h-3 w-3" /> Clean
                        </span>
                      </div>

                      <div className="my-2">
                        <ArcGauge
                          value={t.unique_external_visitors}
                          goal={target.unique_external_visitors_goal}
                          label="Unique External Visitors"
                          sublabel={
                            t.visitor_gap_to_goal >= 0
                              ? `+${t.visitor_gap_to_goal} ahead`
                              : `${t.visitor_gap_to_goal} gap`
                          }
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2 rounded-2xl bg-[#F8FAFD] p-3 text-xs border border-[#E6EDF6]">
                        <div>
                          <span className="text-[#8395AE]">Identified Ext.</span>
                          <p className="font-bold text-[#0F1E36] tabular-nums">
                            {t.identified_external_people.toLocaleString('en-IN')}
                          </p>
                        </div>
                        <div>
                          <span className="text-[#8395AE]">Waitlisted / Stuck</span>
                          <p className="font-bold text-[#0F1E36] tabular-nums">
                            {t.waitlisted_registrations + t.interested_registrations}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Cobalt Feature Card with 2x2 Frosted Glass Tiles (Pattern #3) */}
                    <div className="cobalt-hero-card flex flex-col justify-between p-5 text-white md:col-span-7">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-medium text-blue-100">
                            Live Projected Outcome (Budget + Tasks)
                          </p>
                          <div className="mt-1 flex items-baseline gap-2.5">
                            <span className="text-3xl font-bold tracking-tight tabular-nums">
                              {t.projected_total_visitors.toLocaleString('en-IN')}
                            </span>
                            <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-sm">
                              Projected Visitors
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setTab('manage')}
                          className="rounded-full bg-white/15 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur-sm transition hover:bg-white/25"
                        >
                          Adjust Budgets ↗
                        </button>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-3">
                        {[
                          {
                            label: 'Day 1 Unique (Apr 12)',
                            val: t.day1_unique_visitors.toLocaleString('en-IN'),
                            sub: 'Primary opening surge',
                          },
                          {
                            label: 'Day 2 Unique (Apr 13)',
                            val: t.day2_unique_visitors.toLocaleString('en-IN'),
                            sub: 'Repeat + fresh entries',
                          },
                          {
                            label: 'Registered Attendees',
                            val: t.registered_visitors.toLocaleString('en-IN'),
                            sub: `${t.total_valid_checkins} total check-ins`,
                          },
                          {
                            label: 'Walk-in Visitors',
                            val: t.walkin_visitors.toLocaleString('en-IN'),
                            sub: 'Unregistered gate passes',
                          },
                        ].map((tile) => (
                          <div
                            key={tile.label}
                            className="rounded-2xl border border-white/15 bg-white/12 p-3 backdrop-blur-sm"
                          >
                            <p className="text-[11px] text-blue-100">{tile.label}</p>
                            <p className="mt-1 text-xl font-bold tabular-nums">{tile.val}</p>
                            <p className="text-[10px] text-blue-100/80">{tile.sub}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Funnel Flow Strip */}
                  <div className="bento-card p-5">
                    <h2 className="mb-3 text-sm font-bold text-[#0F1E36]">
                      End-to-End Conversion Funnel
                    </h2>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                      {[
                        { label: 'Impressions', val: t.impressions, sub: `CTR ${t.ctr_pct}%` },
                        { label: 'Sessions', val: t.landing_page_sessions, sub: `${t.clicks.toLocaleString('en-IN')} clicks` },
                        { label: 'Identified Ext.', val: t.identified_external_people, sub: `Goal ${target.identified_external_people_goal}` },
                        { label: 'Registrations', val: t.external_registrations, sub: `${t.waitlisted_registrations} waitlisted` },
                        { label: 'Confirmed', val: t.confirmed_registrations, sub: `${t.cancelled_registrations} cancelled` },
                        { label: 'Unique Visitors', val: t.unique_external_visitors, sub: `${t.total_valid_checkins} valid scans`, highlight: true },
                      ].map((stage, idx, arr) => (
                        <div
                          key={stage.label}
                          className={`relative rounded-2xl border p-3 ${
                            stage.highlight
                              ? 'border-[#BFD4FF] bg-[#EAF1FF]/70'
                              : 'border-[#E6EDF6] bg-[#F8FAFD]'
                          }`}
                        >
                          <p className="text-[11px] font-medium text-[#8395AE]">{stage.label}</p>
                          <p className="mt-1 text-lg font-bold text-[#0F1E36] tabular-nums">
                            {stage.val.toLocaleString('en-IN')}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#526581]">{stage.sub}</p>
                          {idx < arr.length - 1 && (
                            <ArrowRight className="absolute -right-2.5 top-1/2 hidden h-4 w-4 -translate-y-1/2 rounded-full bg-white text-[#8395AE] lg:block" />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Interactive Milestone Date-Strip Scroller (DESIGN.md Extended Pattern) */}
                  <div className="bento-card flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                    <div>
                      <p className="text-xs font-bold text-[#0F1E36]">Campaign Snapshot Timeline</p>
                      <p className="text-[11px] text-[#8395AE]">
                        Point-in-time IST isolation · Active Plan: {target.target_version}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {DATE_STRIP.map((d) => {
                        const active = asOfDate === d.date;
                        return (
                          <button
                            key={d.date}
                            type="button"
                            onClick={() => setAsOfDate(d.date)}
                            className={`flex flex-col items-center rounded-2xl px-3 py-1.5 text-center transition ${
                              active
                                ? 'bg-emerald-600 text-white shadow-sm'
                                : 'border border-[#E6EDF6] bg-[#F8FAFD] text-[#526581] hover:border-[#BFD4FF] hover:bg-[#EAF1FF]'
                            }`}
                          >
                            <span className={`text-[10px] font-medium ${active ? 'text-emerald-100' : 'text-[#8395AE]'}`}>
                              {d.top}
                            </span>
                            <span className="text-xs font-bold tabular-nums">{d.num}</span>
                            <span className={`text-[9px] ${active ? 'text-emerald-100' : 'text-[#8395AE]'}`}>
                              {d.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Soft Area Velocity Chart + Donut Mix Card (Pattern #5 & Extended Donut) */}
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
                    <div className="bento-card p-5 md:col-span-8">
                      <div className="mb-3 flex items-center justify-between">
                        <div>
                          <h2 className="text-sm font-bold text-[#0F1E36]">
                            Daily Registration & Check-In Velocity
                          </h2>
                          <p className="text-xs text-[#8395AE]">
                            Smooth campaign progression through {asOfDate}
                          </p>
                        </div>
                      </div>
                      <TrendChart data={snapshot.daily_series} />
                    </div>

                    <div className="md:col-span-4">
                      <DonutCard
                        title="Visitor Mix Breakdown"
                        totalLabel="Unique"
                        totalValue={t.unique_external_visitors}
                        segments={[
                          {
                            label: 'Peer & Organic (C01,C04-C07)',
                            value: snapshot.campaigns
                              .filter((c) => !['C02', 'C03'].includes(c.campaign_id))
                              .reduce((a, c) => a + c.unique_external_visitors, 0),
                            color: '#1D63FF',
                          },
                          {
                            label: 'Paid Social & Creators (C02,C03)',
                            value: snapshot.campaigns
                              .filter((c) => ['C02', 'C03'].includes(c.campaign_id))
                              .reduce((a, c) => a + c.unique_external_visitors, 0),
                            color: '#A5B4FC',
                          },
                          {
                            label: 'Walk-ins (Unregistered)',
                            value: t.walkin_visitors,
                            color: '#10B981',
                          },
                        ]}
                      />
                    </div>
                  </div>

                  {/* Source Integrity & Hygiene Strip */}
                  <div className="bento-card p-4">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#8395AE]">
                      Source Integrity & Hygiene Audit
                    </h3>
                    <div className="mt-2.5 grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-3 lg:grid-cols-6">
                      {[
                        ['Dup Daily Rows', snapshot.hygiene_audit.duplicate_daily_marketing_removed],
                        ['Dup Reg History', snapshot.hygiene_audit.duplicate_reg_history_removed],
                        ['Dup Check-ins', snapshot.hygiene_audit.duplicate_checkins_removed],
                        ['Non-Ext People', snapshot.hygiene_audit.non_external_people_excluded],
                        ['Non-Ext Regs', snapshot.hygiene_audit.non_external_registrations_excluded],
                        ['Denied/Unverified', snapshot.hygiene_audit.invalid_checkins_excluded],
                      ].map(([label, val]) => (
                        <div
                          key={String(label)}
                          className="rounded-xl border border-[#E6EDF6] bg-[#F8FAFD] px-3 py-2"
                        >
                          <span className="text-[11px] text-[#8395AE]">{label}</span>
                          <p className="font-bold text-[#0F1E36] tabular-nums">{val}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: DIAGNOSE & SIMULATE */}
              {tab === 'diagnose' && (
                <div className="space-y-5">
                  <div className="bento-card relative p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="text-sm font-bold text-[#0F1E36]">
                          Channel Diagnostics & Automated Threshold Verdicts
                        </h2>
                        <p className="mt-0.5 text-xs text-[#8395AE]">
                          Click any row to inspect unit economics and trigger quick actions.
                        </p>
                      </div>

                      {/* Clean Table Toolbar (DESIGN.md Extended Pattern) */}
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="flex items-center gap-1.5 rounded-xl border border-[#E6EDF6] bg-[#F8FAFD] px-3 py-1.5 text-xs">
                          <Search className="h-3.5 w-3.5 text-[#8395AE]" />
                          <input
                            value={diagSearch}
                            onChange={(e) => setDiagSearch(e.target.value)}
                            placeholder="Search campaign or owner..."
                            className="w-40 bg-transparent text-[#0F1E36] placeholder:text-[#8395AE] focus:outline-none"
                          />
                        </div>
                        <select
                          value={diagVerdictFilter}
                          onChange={(e) => setDiagVerdictFilter(e.target.value)}
                          className="rounded-xl border border-[#E6EDF6] bg-[#F8FAFD] px-2.5 py-1.5 text-xs text-[#526581]"
                        >
                          <option value="ALL">All Verdicts</option>
                          <option value="SCALE">● Scale</option>
                          <option value="WATCH">● Watch</option>
                          <option value="CAP / RESTRUCTURE">● Cap / Restructure</option>
                          <option value="STOP">● Stop</option>
                        </select>
                      </div>
                    </div>

                    <div className="mt-4 overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-[#E6EDF6] text-[#8395AE]">
                          <tr>
                            <th className="py-2.5 pr-3 font-semibold">Campaign</th>
                            <th className="px-2 py-2.5 text-right font-semibold">Spend</th>
                            <th className="px-2 py-2.5 text-right font-semibold">Regs</th>
                            <th className="px-2 py-2.5 text-right font-semibold">Visitors</th>
                            <th className="px-2 py-2.5 text-right font-semibold">₹/Visitor</th>
                            <th className="px-2 py-2.5 text-right font-semibold">Reg→Vis</th>
                            <th className="px-2 py-2.5 text-right font-semibold">No-Show</th>
                            <th className="px-2 py-2.5 text-right font-semibold">Opt-Outs</th>
                            <th className="py-2.5 pl-2 font-semibold">Verdict</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EEF3FA]">
                          {snapshot.campaigns
                            .filter((c) => {
                              if (diagVerdictFilter !== 'ALL' && c.verdict !== diagVerdictFilter) return false;
                              if (
                                diagSearch.trim() &&
                                !`${c.campaign_id} ${c.campaign_name} ${c.owner_name}`
                                  .toLowerCase()
                                  .includes(diagSearch.toLowerCase())
                              ) {
                                return false;
                              }
                              return true;
                            })
                            .map((c) => {
                              const isSelected = selectedCampaign?.campaign_id === c.campaign_id;
                              return (
                                <tr
                                  key={c.campaign_id}
                                  onClick={() =>
                                    setSelectedCampaign(isSelected ? null : c)
                                  }
                                  className={`cursor-pointer transition ${
                                    isSelected ? 'bg-[#F4F2FF]' : 'hover:bg-[#F4F2FF]/60'
                                  }`}
                                >
                                  <td className="py-3 pr-3">
                                    <div className="flex items-center gap-2.5">
                                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EAF1FF] text-[11px] font-bold text-[#1D63FF]">
                                        {c.campaign_id}
                                      </span>
                                      <div>
                                        <div className="font-semibold text-[#0F1E36]">{c.campaign_name}</div>
                                        <div className="text-[11px] text-[#8395AE]">{c.owner_name}</div>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="px-2 py-3 text-right font-mono tabular-nums text-[#526581]">
                                    ₹{c.spend_inr.toLocaleString('en-IN')}
                                  </td>
                                  <td className="px-2 py-3 text-right font-mono tabular-nums text-[#526581]">
                                    {c.external_registrations}
                                  </td>
                                  <td className="px-2 py-3 text-right font-mono font-bold tabular-nums text-[#0F1E36]">
                                    {c.unique_external_visitors}
                                  </td>
                                  <td className="px-2 py-3 text-right font-mono tabular-nums text-[#0F1E36]">
                                    {c.cost_per_visitor_inr ? `₹${c.cost_per_visitor_inr}` : '—'}
                                  </td>
                                  <td className="px-2 py-3 text-right font-mono tabular-nums text-[#526581]">
                                    {c.reg_to_visitor_pct}%
                                  </td>
                                  <td className="px-2 py-3 text-right font-mono tabular-nums text-rose-600">
                                    {c.no_show_count} ({c.no_show_pct}%)
                                  </td>
                                  <td className="px-2 py-3 text-right font-mono tabular-nums text-[#526581]">
                                    {c.opt_outs} ({c.opt_out_pct}%)
                                  </td>
                                  <td className="py-3 pl-2">
                                    <span
                                      title={c.verdict_reasons.join(' ')}
                                      className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0F1E36]"
                                    >
                                      <span
                                        className={`h-2 w-2 rounded-full ${
                                          c.verdict === 'SCALE'
                                            ? 'bg-emerald-500'
                                            : c.verdict === 'CAP / RESTRUCTURE'
                                            ? 'bg-rose-500'
                                            : c.verdict === 'STOP'
                                            ? 'bg-slate-400'
                                            : 'bg-amber-500'
                                        }`}
                                      />
                                      {c.verdict}
                                    </span>
                                  </td>
                                </tr>
                              );
                            })}
                        </tbody>
                      </table>
                    </div>

                    {/* Floating Quick-Inspect Row Popover (DESIGN.md Extended Pattern) */}
                    {selectedCampaign && (
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D8D4FB] bg-white p-4 shadow-md text-xs">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-[#0F1E36]">
                              {selectedCampaign.campaign_id} · {selectedCampaign.campaign_name}
                            </span>
                            <span className="text-[#8395AE]">Owner: {selectedCampaign.owner_name}</span>
                          </div>
                          <p className="mt-1 text-[#526581]">{selectedCampaign.verdict_reasons.join(' ')}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setTaskCampaign(selectedCampaign.campaign_id);
                              setTaskOwner(selectedCampaign.owner_name);
                              setTaskTitle(`Action review for ${selectedCampaign.campaign_name} (${selectedCampaign.verdict})`);
                              setTab('manage');
                            }}
                            className="rounded-full bg-[#1D63FF] px-3.5 py-1.5 font-semibold text-white hover:bg-[#1346C2]"
                          >
                            Create Task ↗
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedCampaign(null)}
                            className="rounded-full border border-[#E6EDF6] px-3 py-1.5 font-medium text-[#526581] hover:bg-[#F8FAFD]"
                          >
                            Close
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Interactive Budget Reallocation Simulator */}
                  <div className="bento-card p-5">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#EAF1FF] text-[#1D63FF]">
                        <Sliders className="h-4 w-4" />
                      </span>
                      <div>
                        <h2 className="text-sm font-bold text-[#0F1E36]">
                          Budget Reallocation Decision Simulator
                        </h2>
                        <p className="text-xs text-[#8395AE]">
                          Simulate shifting INR from high-CAC channels into peer-led engines.
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <label className="text-xs">
                        <span className="font-medium text-[#526581]">Reduce From</span>
                        <select
                          value={simFrom}
                          onChange={(e) => setSimFrom(e.target.value)}
                          className="mt-1 w-full rounded-xl border border-[#E6EDF6] bg-[#F8FAFD] px-3 py-2 text-xs text-[#0F1E36]"
                        >
                          {snapshot.campaigns.map((c) => (
                            <option key={c.campaign_id} value={c.campaign_id}>
                              {c.campaign_id} {c.campaign_name} (₹{c.cost_per_visitor_inr ?? 'N/A'}/vis)
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="text-xs">
                        <span className="font-medium text-[#526581]">Reallocate To</span>
                        <select
                          value={simTo}
                          onChange={(e) => setSimTo(e.target.value)}
                          className="mt-1 w-full rounded-xl border border-[#E6EDF6] bg-[#F8FAFD] px-3 py-2 text-xs text-[#0F1E36]"
                        >
                          {snapshot.campaigns.map((c) => (
                            <option key={c.campaign_id} value={c.campaign_id}>
                              {c.campaign_id} {c.campaign_name} (₹{c.cost_per_visitor_inr ?? 'N/A'}/vis)
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="text-xs">
                        <span className="font-medium text-[#526581]">Shift Amount (INR)</span>
                        <input
                          type="number"
                          step={5000}
                          min={5000}
                          max={90000}
                          value={simAmount}
                          onChange={(e) => setSimAmount(Number(e.target.value))}
                          className="mt-1 w-full rounded-xl border border-[#E6EDF6] bg-[#F8FAFD] px-3 py-2 text-xs font-mono text-[#0F1E36]"
                        />
                      </label>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6EDF6] bg-[#F8FAFD] p-4 text-xs">
                      <div className="space-y-0.5">
                        <p className="text-[#526581]">
                          Forgone in <strong>{simFrom}</strong>: ~{simLost} visitors · Gained in{' '}
                          <strong>{simTo}</strong>: ~{simGained} visitors
                        </p>
                        <p className="text-sm font-bold text-emerald-700">
                          Net Modeled Uplift:{' '}
                          {simGained - simLost >= 0 ? `+${simGained - simLost}` : simGained - simLost} unique visitors
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!simFromCamp || !simToCamp) return;
                          await updateCampaign(simFrom, {
                            allocated_budget_inr: Math.max(0, simFromCamp.allocated_budget_inr - simAmount),
                            status: 'watch',
                          });
                          await updateCampaign(simTo, {
                            allocated_budget_inr: simToCamp.allocated_budget_inr + simAmount,
                            status: 'scaled',
                          });
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#1D63FF] px-4 py-2 font-semibold text-white shadow-sm hover:bg-[#1346C2]"
                      >
                        <TrendingUp className="h-3.5 w-3.5" /> Apply Shift to Plan
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: CAMPAIGNS & EXECUTION MANAGER */}
              {tab === 'manage' && (
                <div className="space-y-5">
                  <div className="bento-card p-5">
                    <h2 className="text-sm font-bold text-[#0F1E36]">
                      Campaign Controls (Persistent Edits Update Live Projections)
                    </h2>
                    <div className="mt-3 space-y-2.5">
                      {snapshot.campaigns.map((c) => (
                        <div
                          key={c.campaign_id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6EDF6] bg-[#F8FAFD]/60 p-3.5 text-xs transition hover:bg-[#F8FAFD]"
                        >
                          <div className="min-w-[200px] flex-1">
                            <div className="flex items-center gap-2">
                              <span
                                className={`h-2 w-2 rounded-full ${
                                  c.control_status === 'paused'
                                    ? 'bg-slate-400'
                                    : c.verdict === 'SCALE'
                                    ? 'bg-emerald-500'
                                    : c.verdict === 'CAP / RESTRUCTURE'
                                    ? 'bg-rose-500'
                                    : 'bg-amber-500'
                                }`}
                              />
                              <span className="font-bold text-[#0F1E36]">
                                {c.campaign_id} · {c.campaign_name}
                              </span>
                              <span className="rounded-full bg-white px-2 py-0.5 text-[10px] text-[#526581] border border-[#E6EDF6]">
                                {c.owner_name}
                              </span>
                            </div>
                            <p className="mt-1 text-[11px] text-[#526581]">
                              Spend: ₹{c.spend_inr.toLocaleString('en-IN')} · Projected Visitors:{' '}
                              <strong className="text-[#0F1E36]">{c.projected_visitors_at_budget}</strong>
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="number"
                              step={1000}
                              value={budgetEdits[c.campaign_id] ?? c.allocated_budget_inr}
                              onChange={(e) =>
                                setBudgetEdits((prev) => ({
                                  ...prev,
                                  [c.campaign_id]: Number(e.target.value),
                                }))
                              }
                              className="w-24 rounded-xl border border-[#E6EDF6] bg-white px-2.5 py-1.5 font-mono text-xs text-[#0F1E36]"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                updateCampaign(c.campaign_id, {
                                  allocated_budget_inr: budgetEdits[c.campaign_id],
                                })
                              }
                              className="rounded-full bg-[#1D63FF] px-3 py-1.5 font-semibold text-white hover:bg-[#1346C2]"
                            >
                              Save
                            </button>
                            <select
                              value={c.control_status}
                              onChange={(e) =>
                                updateCampaign(c.campaign_id, { status: e.target.value })
                              }
                              className="rounded-xl border border-[#E6EDF6] bg-white px-2.5 py-1.5 text-xs text-[#0F1E36]"
                            >
                              <option value="active">Active</option>
                              <option value="scaled">Scaled</option>
                              <option value="watch">Watch</option>
                              <option value="paused">Paused</option>
                            </select>
                            <button
                              type="button"
                              title="Simulate +₹5,000 actual spend"
                              onClick={() => updateCampaign(c.campaign_id, { add_spend_inr: 5000 })}
                              className="rounded-full border border-[#E6EDF6] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#526581] hover:border-[#BFD4FF] hover:text-[#1D63FF]"
                            >
                              +₹5k Spend
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <form
                      onSubmit={createCampaign}
                      className="mt-4 flex flex-wrap items-end gap-2.5 rounded-2xl border border-[#E6EDF6] bg-[#F8FAFD] p-3.5 text-xs"
                    >
                      <label className="flex-1 min-w-[160px]">
                        <span className="font-medium text-[#526581]">New Campaign Name</span>
                        <input
                          value={newCampName}
                          onChange={(e) => setNewCampName(e.target.value)}
                          placeholder="e.g. WhatsApp Pass Nudges"
                          className="mt-1 w-full rounded-xl border border-[#E6EDF6] bg-white px-3 py-1.5"
                        />
                      </label>
                      <label className="w-32">
                        <span className="font-medium text-[#526581]">Channel</span>
                        <input
                          value={newCampChannel}
                          onChange={(e) => setNewCampChannel(e.target.value)}
                          className="mt-1 w-full rounded-xl border border-[#E6EDF6] bg-white px-3 py-1.5"
                        />
                      </label>
                      <label className="w-28">
                        <span className="font-medium text-[#526581]">Budget (INR)</span>
                        <input
                          type="number"
                          value={newCampBudget}
                          onChange={(e) => setNewCampBudget(Number(e.target.value))}
                          className="mt-1 w-full rounded-xl border border-[#E6EDF6] bg-white px-3 py-1.5 font-mono"
                        />
                      </label>
                      <label className="w-32">
                        <span className="font-medium text-[#526581]">Owner</span>
                        <input
                          value={newCampOwner}
                          onChange={(e) => setNewCampOwner(e.target.value)}
                          className="mt-1 w-full rounded-xl border border-[#E6EDF6] bg-white px-3 py-1.5"
                        />
                      </label>
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1 rounded-full bg-[#1D63FF] px-4 py-2 font-semibold text-white hover:bg-[#1346C2]"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add Campaign
                      </button>
                    </form>
                  </div>

                  {/* Execution Task Manager */}
                  <div className="bento-card p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-sm font-bold text-[#0F1E36]">
                        Execution & Action Items ({tasks.length})
                      </h2>
                      {/* Segmented Filter Pills (DESIGN.md Extended Pattern) */}
                      <div className="flex items-center gap-1 rounded-full border border-[#E6EDF6] bg-[#F8FAFD] p-1 text-[11px] font-semibold">
                        {[
                          { k: 'all', label: 'All' },
                          { k: 'open', label: 'Open' },
                          { k: 'done', label: 'Done' },
                        ].map((f) => (
                          <button
                            key={f.k}
                            type="button"
                            onClick={() => setTaskStatusFilter(f.k as 'all' | 'open' | 'done')}
                            className={`rounded-full px-3 py-1 transition ${
                              taskStatusFilter === f.k
                                ? 'bg-[#1D63FF] text-white'
                                : 'text-[#526581] hover:text-[#0F1E36]'
                            }`}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <form onSubmit={createTask} className="mt-3 flex flex-wrap gap-2 text-xs">
                      <input
                        value={taskTitle}
                        onChange={(e) => setTaskTitle(e.target.value)}
                        placeholder="Add actionable task (e.g. Deploy QR check-in SMS for C02)"
                        className="flex-1 min-w-[220px] rounded-xl border border-[#E6EDF6] bg-[#F8FAFD] px-3 py-2"
                      />
                      <select
                        value={taskCampaign}
                        onChange={(e) => setTaskCampaign(e.target.value)}
                        className="rounded-xl border border-[#E6EDF6] bg-[#F8FAFD] px-2.5 py-2"
                      >
                        {snapshot.campaigns.map((c) => (
                          <option key={c.campaign_id} value={c.campaign_id}>
                            {c.campaign_id}
                          </option>
                        ))}
                      </select>
                      <input
                        value={taskOwner}
                        onChange={(e) => setTaskOwner(e.target.value)}
                        className="w-28 rounded-xl border border-[#E6EDF6] bg-[#F8FAFD] px-2.5 py-2"
                      />
                      <input
                        type="date"
                        value={taskDue}
                        onChange={(e) => setTaskDue(e.target.value)}
                        className="rounded-xl border border-[#E6EDF6] bg-[#F8FAFD] px-2.5 py-2"
                      />
                      <select
                        value={taskPriority}
                        onChange={(e) => setTaskPriority(e.target.value as 'high' | 'medium' | 'low')}
                        className="rounded-xl border border-[#E6EDF6] bg-[#F8FAFD] px-2.5 py-2"
                      >
                        <option value="high">High</option>
                        <option value="medium">Medium</option>
                        <option value="low">Low</option>
                      </select>
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1 rounded-full bg-[#1D63FF] px-4 py-2 font-semibold text-white hover:bg-[#1346C2]"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add Task
                      </button>
                    </form>

                    <div className="mt-4 space-y-2">
                      {tasks
                        .filter((tk) => {
                          if (taskStatusFilter === 'open') return tk.status !== 'done';
                          if (taskStatusFilter === 'done') return tk.status === 'done';
                          return true;
                        })
                        .map((tk) => (
                        <div
                          key={tk.task_id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E6EDF6] bg-white p-3.5 text-xs transition hover:bg-[#F8FAFD]"
                        >
                          <div className="flex items-start gap-2.5">
                            <button
                              type="button"
                              onClick={() => cycleTaskStatus(tk)}
                              className={`mt-0.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                                tk.status === 'done'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : tk.status === 'in_progress'
                                  ? 'bg-amber-50 text-amber-700'
                                  : 'bg-[#EAF1FF] text-[#1D63FF]'
                              }`}
                            >
                              {tk.status.replace('_', ' ')}
                            </button>
                            <div>
                              <p
                                className={`font-semibold ${
                                  tk.status === 'done' ? 'line-through text-[#8395AE]' : 'text-[#0F1E36]'
                                }`}
                              >
                                {tk.title}
                              </p>
                              <p className="mt-0.5 text-[11px] text-[#8395AE]">
                                {tk.campaign_id} · Owner: {tk.owner_name} · Due: {tk.due_date} · Priority:{' '}
                                {tk.priority} · Source: {tk.source}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => deleteTask(tk.task_id)}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#8395AE] hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: GUARDRAILS & BETS */}
              {tab === 'experiments' && (
                <div className="bento-card p-5">
                  <h2 className="text-sm font-bold text-[#0F1E36]">
                    5 Prioritized Bets & Scale / Change / Stop Guardrails
                  </h2>
                  <p className="mt-0.5 text-xs text-[#8395AE]">
                    Directly links Slide 2 & Slide 3 strategy thresholds to live campaign performance.
                  </p>
                  <div className="mt-4 space-y-3">
                    {GUARDRAIL_EXPERIMENTS.map((exp) => {
                      const liveCamp = snapshot.campaigns.find((c) => c.campaign_id === exp.campaignId);
                      return (
                        <div
                          key={exp.rank}
                          className="rounded-2xl border border-[#E6EDF6] bg-[#F8FAFD]/50 p-4 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1D63FF] text-[11px] font-bold text-white">
                                {exp.rank}
                              </span>
                              <h3 className="font-bold text-[#0F1E36]">{exp.bet}</h3>
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                  exp.decision.includes('DOUBLE')
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : exp.decision.includes('CAP')
                                    ? 'bg-rose-50 text-rose-700'
                                    : 'bg-amber-50 text-amber-700'
                                }`}
                              >
                                {exp.decision}
                              </span>
                            </div>
                            {liveCamp && (
                              <span className="rounded-full border border-[#E6EDF6] bg-white px-2.5 py-0.5 font-mono text-[11px] text-[#526581]">
                                Live: ₹{liveCamp.cost_per_visitor_inr ?? 'N/A'}/vis ·{' '}
                                {liveCamp.reg_to_visitor_pct}% reg→vis
                              </span>
                            )}
                          </div>

                          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                            <div className="rounded-2xl bg-emerald-50/70 p-3">
                              <p className="flex items-center gap-1 font-semibold text-emerald-800">
                                <CheckCircle2 className="h-3.5 w-3.5" /> Scale Threshold
                              </p>
                              <p className="mt-1 text-emerald-900">{exp.scaleThreshold}</p>
                            </div>
                            <div className="rounded-2xl bg-amber-50/70 p-3">
                              <p className="flex items-center gap-1 font-semibold text-amber-800">
                                <Sliders className="h-3.5 w-3.5" /> Change / Pivot
                              </p>
                              <p className="mt-1 text-amber-900">{exp.changeThreshold}</p>
                            </div>
                            <div className="rounded-2xl bg-rose-50/70 p-3">
                              <p className="flex items-center gap-1 font-semibold text-rose-800">
                                <AlertTriangle className="h-3.5 w-3.5" /> Stop / Cap
                              </p>
                              <p className="mt-1 text-rose-900">{exp.stopThreshold}</p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </section>

        {/* Persistent Right AI Copilot Column */}
        <section className="lg:col-span-4">
          <div className="lg:sticky lg:top-24">
            <CopilotPanel
              asOfDate={asOfDate}
              geminiKey={geminiKey}
              onExecuteAction={handleCopilotAction}
            />
          </div>
        </section>
      </main>

      {/* Gemini Key Modal */}
      {showKeyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1E36]/30 p-4 backdrop-blur-sm">
          <div className="bento-card w-full max-w-md p-6">
            <h3 className="text-sm font-bold text-[#0F1E36]">Connect Google AI Studio Gemini Key</h3>
            <p className="mt-1 text-xs text-[#526581]">
              Without a key, the Copilot runs our built-in grounded tool engine against your live data. Paste a free Google AI Studio key here (kept in browser memory only) to enable live Gemini 2.5 Flash function calling.
            </p>
            <input
              type="password"
              value={geminiKey}
              onChange={(e) => setGeminiKey(e.target.value)}
              placeholder="AIza..."
              className="mt-3 w-full rounded-xl border border-[#E6EDF6] bg-[#F8FAFD] px-3.5 py-2.5 text-xs font-mono text-[#0F1E36]"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setGeminiKey('')}
                className="rounded-full border border-[#E6EDF6] px-3.5 py-1.5 text-xs font-medium text-[#526581] hover:bg-[#F8FAFD]"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => setShowKeyModal(false)}
                className="rounded-full bg-[#1D63FF] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#1346C2]"
              >
                Save & Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
