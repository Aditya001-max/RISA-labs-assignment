'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronRight,
  KeyRound,
  Menu,
  MessageSquare,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { ArcGauge } from '@/components/ArcGauge';
import { CopilotPanel } from '@/components/CopilotPanel';
import { DonutCard } from '@/components/DonutCard';
import { SparkCard } from '@/components/SparkCard';
import { TrendChart } from '@/components/TrendChart';
import type { PendingAction } from '@/lib/copilot';
import type { CampaignMetrics, FunnelSnapshot, TaskItem } from '@/lib/types';

type TabKey = 'overview' | 'diagnose' | 'manage' | 'experiments';

const NAV_ITEMS: Array<{ id: TabKey; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'diagnose', label: 'Channels' },
  { id: 'manage', label: 'Execution' },
  { id: 'experiments', label: 'Guardrails' },
];

const DATE_STRIP = [
  { short: 'Feb 15', label: 'Early', date: '2025-02-15' },
  { short: 'Mar 14', label: 'Pre-Rev', date: '2025-03-14' },
  { short: 'Mar 15', label: 'Revised', date: '2025-03-15' },
  { short: 'Apr 11', label: 'Eve', date: '2025-04-11' },
  { short: 'Apr 12', label: 'Day 1', date: '2025-04-12' },
  { short: 'Apr 13', label: 'Day 2', date: '2025-04-13' },
  { short: 'Apr 20', label: 'Final', date: '2025-04-20' },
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
    stopThreshold: 'Cost/Visitor > ₹250 or Opt-out > 8% (Currently triggered)',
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

  // Chatbot state: strictly CLOSED on initial load
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [assistantMinimized, setAssistantMinimized] = useState(false);
  const assistantTriggerRef = useRef<HTMLButtonElement>(null);

  // Navigation & Settings popovers
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [geminiKey, setGeminiKey] = useState('');
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [showNewCampaignForm, setShowNewCampaignForm] = useState(false);

  // Budget reallocation simulator
  const [simFrom, setSimFrom] = useState('C02');
  const [simTo, setSimTo] = useState('C04');
  const [simAmount, setSimAmount] = useState(40000);

  // Campaign edits & creation
  const [budgetEdits, setBudgetEdits] = useState<Record<string, number>>({});
  const [newCampName, setNewCampName] = useState('');
  const [newCampChannel, setNewCampChannel] = useState('whatsapp_nudge');
  const [newCampBudget, setNewCampBudget] = useState(15000);
  const [newCampOwner, setNewCampOwner] = useState('Meera Iyer');

  // Task manager
  const [taskTitle, setTaskTitle] = useState('');
  const [taskCampaign, setTaskCampaign] = useState('C04');
  const [taskOwner, setTaskOwner] = useState('Meera Iyer');
  const [taskDue, setTaskDue] = useState('2025-04-08');
  const [taskPriority, setTaskPriority] = useState<'high' | 'medium' | 'low'>('high');

  // Table & filter states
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

  function toggleAssistant() {
    if (!assistantOpen) {
      setAssistantOpen(true);
      setAssistantMinimized(false);
    } else if (assistantMinimized) {
      setAssistantMinimized(false);
    } else {
      setAssistantOpen(false);
      setAssistantMinimized(false);
    }
  }

  function closeAssistant() {
    setAssistantOpen(false);
    setAssistantMinimized(false);
  }

  async function handleReset() {
    setSettingsOpen(false);
    setBusyMsg('Restoring original dataset...');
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
    setShowNewCampaignForm(false);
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
    <div className="flex min-h-screen flex-col bg-white text-[#171717]">
      {/* Clean Single-Row Minimalist Header */}
      <header className="sticky top-0 z-30 border-b border-[#EAEAEA] bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Logo & Brand */}
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setTab('overview')}
              className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-lg"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#171717] text-xs font-semibold text-white">
                CF
              </span>
              <span className="text-[15px] font-semibold tracking-tight text-[#171717]">
                CampusFest
              </span>
              <span className="hidden rounded-md bg-[#F7F7F5] px-2 py-0.5 text-[11px] font-medium text-[#737373] border border-[#EAEAEA] sm:inline-block">
                Bengaluru
              </span>
            </button>

            {/* Primary Navigation Links */}
            <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
              {NAV_ITEMS.map((item) => {
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`rounded-lg px-3 py-1.5 text-[13px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                      active
                        ? 'bg-[#F2F2EF] font-medium text-[#171717]'
                        : 'text-[#737373] hover:bg-[#F7F7F5] hover:text-[#171717]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Right Controls: As-Of Date, Settings Popover, Talk to Assistant Link, Primary CTA */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Compact As-Of Date Control */}
            <div className="hidden items-center gap-1.5 rounded-lg border border-[#EAEAEA] bg-[#F7F7F5] px-2.5 py-1.5 text-xs lg:flex">
              <Calendar className="h-3.5 w-3.5 text-[#737373]" aria-hidden="true" />
              <label htmlFor="as-of-date-input" className="text-[#737373]">
                As of
              </label>
              <input
                id="as-of-date-input"
                type="date"
                min="2025-01-15"
                max="2025-04-20"
                value={asOfDate}
                onChange={(e) => setAsOfDate(e.target.value)}
                className="bg-transparent font-medium text-[#171717] tabular-nums focus:outline-none"
              />
            </div>

            {/* Settings Popover (API Key + Reset) */}
            <div className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => setSettingsOpen((prev) => !prev)}
                aria-label="Workspace settings"
                aria-expanded={settingsOpen}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#EAEAEA] bg-white text-[#737373] transition hover:bg-[#F7F7F5] hover:text-[#171717] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
              >
                <SlidersHorizontal className="h-4 w-4" />
              </button>

              {settingsOpen && (
                <div className="surface-card animate-fade-in absolute right-0 mt-2 w-60 p-2 z-40">
                  <div className="px-2.5 py-1.5 text-[11px] text-[#737373]">
                    Storage:{' '}
                    <span className="font-medium text-[#171717]">
                      {persistenceMode === 'supabase_postgres' ? 'Supabase Postgres' : 'Local Store'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSettingsOpen(false);
                      setShowKeyModal(true);
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs text-[#171717] transition hover:bg-[#F7F7F5]"
                  >
                    <span className="flex items-center gap-2">
                      <KeyRound className="h-3.5 w-3.5 text-[#737373]" />
                      {geminiKey ? 'Gemini Key Connected' : 'Connect Gemini Key'}
                    </span>
                    {geminiKey && <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />}
                  </button>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-rose-600 transition hover:bg-rose-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset Dataset to Original
                  </button>
                </div>
              )}
            </div>

            {/* Subtle Navigation Trigger: "Talk to Assistant" */}
            <button
              ref={assistantTriggerRef}
              data-assistant-trigger="true"
              type="button"
              onClick={toggleAssistant}
              aria-expanded={assistantOpen && !assistantMinimized}
              aria-label="Talk to Assistant"
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                assistantOpen && !assistantMinimized
                  ? 'bg-[#EFF6FF] text-[#2563EB]'
                  : 'text-[#525252] hover:bg-[#F7F7F5] hover:text-[#171717]'
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Talk to Assistant</span>
            </button>

            {/* One Primary CTA */}
            <button
              type="button"
              onClick={() => setTab('diagnose')}
              className="hidden h-9 items-center gap-1.5 rounded-lg bg-[#171717] px-3.5 text-[13px] font-medium text-white transition hover:bg-[#262626] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] sm:inline-flex"
            >
              Adjust Plan
            </button>

            {/* Mobile Nav Toggle */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((p) => !p)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#EAEAEA] text-[#171717] md:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="border-t border-[#EAEAEA] bg-white px-4 py-4 md:hidden">
            <nav aria-label="Mobile" className="space-y-1">
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm ${
                    tab === item.id
                      ? 'bg-[#F2F2EF] font-medium text-[#171717]'
                      : 'text-[#737373]'
                  }`}
                >
                  <span>{item.label}</span>
                  <ChevronRight className="h-4 w-4 text-[#A3A3A3]" />
                </button>
              ))}
            </nav>

            <div className="mt-4 space-y-2 border-t border-[#EAEAEA] pt-4 text-xs">
              <div className="flex items-center justify-between rounded-lg border border-[#EAEAEA] bg-[#F7F7F5] px-3 py-2">
                <span className="text-[#737373]">Snapshot As-Of</span>
                <input
                  type="date"
                  min="2025-01-15"
                  max="2025-04-20"
                  value={asOfDate}
                  onChange={(e) => setAsOfDate(e.target.value)}
                  className="bg-transparent font-medium text-[#171717] tabular-nums"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setShowKeyModal(true);
                  }}
                  className="flex-1 rounded-lg border border-[#EAEAEA] py-2 font-medium text-[#171717]"
                >
                  {geminiKey ? 'Gemini Connected' : 'Gemini Key'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleReset();
                  }}
                  className="flex-1 rounded-lg border border-[#EAEAEA] py-2 font-medium text-rose-600"
                >
                  Reset Data
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Main Content Container */}
      <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {busyMsg && (
          <div className="mb-6 flex items-center gap-2 rounded-xl border border-[#EAEAEA] bg-[#F7F7F5] px-4 py-2.5 text-xs font-medium text-[#525252]">
            <RefreshCw className="h-3.5 w-3.5 animate-spin text-[#2563EB]" />
            <span>{busyMsg}</span>
          </div>
        )}

        {loading || !snapshot || !t || !target ? (
          <div className="surface-card flex h-80 items-center justify-center text-sm text-[#737373]">
            <RefreshCw className="mr-2.5 h-4 w-4 animate-spin text-[#2563EB]" />
            Loading live deduplicated dataset...
          </div>
        ) : (
          <>
            {/* ==============================================================
                VIEW 1: OVERVIEW (Clean Hero + Metrics + Funnel + Velocity)
               ============================================================== */}
            {tab === 'overview' && (
              <div className="animate-fade-in space-y-10">
                {/* Clean Editorial SaaS Hero + Attendance Snapshot Card */}
                <section className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
                  <div className="space-y-5 lg:col-span-7">
                    <div className="inline-flex items-center gap-2 rounded-full border border-[#EAEAEA] bg-[#F7F7F5] px-3 py-1 text-xs text-[#525252]">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      <span>
                        {target.target_version} · Snapshot {asOfDate}
                      </span>
                    </div>

                    <h1 className="text-3xl font-semibold tracking-tight text-[#171717] sm:text-[40px] sm:leading-[1.12]">
                      {t.visitor_gap_to_goal >= 0
                        ? `${t.unique_external_visitors.toLocaleString('en-IN')} verified visitors — goal exceeded.`
                        : `${t.unique_external_visitors.toLocaleString('en-IN')} verified visitors — ${Math.abs(t.visitor_gap_to_goal).toLocaleString('en-IN')} to goal.`}
                    </h1>

                    <p className="max-w-xl text-[15px] leading-relaxed text-[#737373]">
                      Real-time Bengaluru attendee growth command center. Inspect deduplicated
                      channel ROI under the ₹{(target.marketing_budget_inr / 1000).toFixed(0)}k cap,
                      simulate budget shifts, and coordinate team execution.
                    </p>

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => setTab('diagnose')}
                        className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#171717] px-5 text-[13px] font-medium text-white transition hover:bg-[#262626] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
                      >
                        <span>Simulate Budget Shift</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>

                      <button
                        data-assistant-trigger="true"
                        type="button"
                        onClick={toggleAssistant}
                        className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#EAEAEA] bg-white px-4 text-[13px] font-medium text-[#171717] transition hover:bg-[#F7F7F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
                      >
                        <MessageSquare className="h-4 w-4 text-[#737373]" />
                        <span>Talk to Assistant</span>
                      </button>
                    </div>
                  </div>

                  {/* Clean Attendance Progress & Projected Outcome Card */}
                  <div className="surface-card p-6 lg:col-span-5">
                    <div className="flex items-center justify-between">
                      <div>
                        <h2 className="text-[14px] font-semibold text-[#171717]">
                          Attendance Progress
                        </h2>
                        <p className="text-xs text-[#737373]">Verified gate entries vs. target</p>
                      </div>
                      <span className="rounded-md bg-[#F7F7F5] px-2 py-1 text-[11px] font-medium text-[#525252] border border-[#EAEAEA] tabular-nums">
                        Proj. {t.projected_total_visitors.toLocaleString('en-IN')}
                      </span>
                    </div>

                    <div className="my-3">
                      <ArcGauge
                        value={t.unique_external_visitors}
                        goal={target.unique_external_visitors_goal}
                        label="Unique External Visitors"
                        sublabel={
                          t.visitor_gap_to_goal >= 0
                            ? `+${t.visitor_gap_to_goal} ahead`
                            : `${t.visitor_gap_to_goal} vs goal`
                        }
                      />
                    </div>

                    <div className="mt-4 grid grid-cols-3 divide-x divide-[#EAEAEA] rounded-xl border border-[#EAEAEA] bg-[#F7F7F5] py-3 text-center">
                      <div className="px-2">
                        <p className="text-[11px] text-[#737373]">Day 1</p>
                        <p className="mt-0.5 text-sm font-semibold text-[#171717] tabular-nums">
                          {t.day1_unique_visitors.toLocaleString('en-IN')}
                        </p>
                      </div>
                      <div className="px-2">
                        <p className="text-[11px] text-[#737373]">Day 2</p>
                        <p className="mt-0.5 text-sm font-semibold text-[#171717] tabular-nums">
                          {t.day2_unique_visitors.toLocaleString('en-IN')}
                        </p>
                      </div>
                      <div className="px-2">
                        <p className="text-[11px] text-[#737373]">Walk-ins</p>
                        <p className="mt-0.5 text-sm font-semibold text-[#171717] tabular-nums">
                          {t.walkin_visitors.toLocaleString('en-IN')}
                        </p>
                      </div>
                    </div>
                  </div>
                </section>

                {/* 4 Key KPI Cards */}
                <section aria-label="Key metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <SparkCard
                    title="External Registrations"
                    subtitle={`Goal ${target.registration_goal.toLocaleString('en-IN')}`}
                    value={t.external_registrations.toLocaleString('en-IN')}
                    pillText={`${t.confirmed_registrations.toLocaleString('en-IN')} confirmed`}
                    pillTone={t.reg_gap_to_goal >= 0 ? 'green' : 'amber'}
                    variant="bars"
                    bars={[28, 44, 58, 66, 75, 82, 90, 84, 79, 88]}
                    onClick={() => setTab('diagnose')}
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
                    pillText={`Reg CAC ₹${t.blended_cost_per_reg_inr ?? '—'}`}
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
                    subtitle="Confirmed → Gate"
                    value={`${t.no_show_rate_pct}%`}
                    pillText={`${t.confirmed_no_shows} did not check in`}
                    pillTone={t.no_show_rate_pct > 20 ? 'rose' : 'green'}
                    variant="wave"
                    onClick={() => setTab('diagnose')}
                  />
                </section>

                {/* End-to-End Funnel Progression */}
                <section className="surface-card p-6">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <h2 className="text-[15px] font-semibold tracking-tight text-[#171717]">
                        Conversion Funnel
                      </h2>
                      <p className="mt-0.5 text-xs text-[#737373]">
                        Deduplicated external progression as of {asOfDate}
                      </p>
                    </div>
                    <span className="text-xs text-[#737373] tabular-nums">
                      {t.registered_visitors.toLocaleString('en-IN')} registered ·{' '}
                      {t.total_valid_checkins.toLocaleString('en-IN')} valid scans
                    </span>
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                    {[
                      { label: 'Impressions', val: t.impressions, sub: `CTR ${t.ctr_pct}%` },
                      { label: 'Sessions', val: t.landing_page_sessions, sub: `${t.clicks.toLocaleString('en-IN')} clicks` },
                      { label: 'Identified', val: t.identified_external_people, sub: `Goal ${target.identified_external_people_goal.toLocaleString('en-IN')}` },
                      { label: 'Registered', val: t.external_registrations, sub: `${t.waitlisted_registrations} waitlisted` },
                      { label: 'Confirmed', val: t.confirmed_registrations, sub: `${t.cancelled_registrations} cancelled` },
                      { label: 'Visitors', val: t.unique_external_visitors, sub: `${t.walkin_visitors} walk-ins`, highlight: true },
                    ].map((stage) => (
                      <div
                        key={stage.label}
                        className={`rounded-xl border p-3.5 transition ${
                          stage.highlight
                            ? 'border-[#2563EB]/30 bg-[#EFF6FF]/60'
                            : 'border-[#EAEAEA] bg-[#F7F7F5]/70'
                        }`}
                      >
                        <p className="text-xs text-[#737373]">{stage.label}</p>
                        <p className="mt-1.5 text-lg font-semibold text-[#171717] tabular-nums">
                          {stage.val.toLocaleString('en-IN')}
                        </p>
                        <p className="mt-1 text-[11px] text-[#737373]">{stage.sub}</p>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Velocity Trend Chart + Visitor Attribution Mix */}
                <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  <div className="surface-card p-6 lg:col-span-8">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="text-[15px] font-semibold tracking-tight text-[#171717]">
                          Campaign Velocity
                        </h2>
                        <p className="mt-0.5 text-xs text-[#737373]">
                          Switch timeline milestone or toggle daily series
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1">
                        {DATE_STRIP.map((d) => {
                          const active = asOfDate === d.date;
                          return (
                            <button
                              key={d.date}
                              type="button"
                              onClick={() => setAsOfDate(d.date)}
                              title={`${d.short} · ${d.label}`}
                              className={`rounded-md px-2 py-1 text-[11px] font-medium transition ${
                                active
                                  ? 'bg-[#171717] text-white'
                                  : 'text-[#737373] hover:bg-[#F7F7F5] hover:text-[#171717]'
                              }`}
                            >
                              {d.short}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <TrendChart data={snapshot.daily_series} />
                  </div>

                  <div className="lg:col-span-4">
                    <DonutCard
                      title="Visitor Mix"
                      totalLabel="Unique"
                      totalValue={t.unique_external_visitors}
                      segments={[
                        {
                          label: 'Peer & Organic (C01, C04–C07)',
                          value: snapshot.campaigns
                            .filter((c) => !['C02', 'C03'].includes(c.campaign_id))
                            .reduce((a, c) => a + c.unique_external_visitors, 0),
                          color: '#2563EB',
                        },
                        {
                          label: 'Paid & Creators (C02, C03)',
                          value: snapshot.campaigns
                            .filter((c) => ['C02', 'C03'].includes(c.campaign_id))
                            .reduce((a, c) => a + c.unique_external_visitors, 0),
                          color: '#93C5FD',
                        },
                        {
                          label: 'Walk-ins (Gate)',
                          value: t.walkin_visitors,
                          color: '#10B981',
                        },
                      ]}
                    />
                  </div>
                </section>

                {/* Minimalist Data Hygiene Summary */}
                <section className="surface-muted px-6 py-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-medium text-[#171717]">
                      Data Hygiene & Deduplication Audit
                    </p>
                    <span className="text-[11px] text-[#737373]">
                      Excluded internal profiles, duplicate retries, and unverified scans
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-3 lg:grid-cols-6">
                    {[
                      ['Dup Daily Rows', snapshot.hygiene_audit.duplicate_daily_marketing_removed],
                      ['Dup Reg History', snapshot.hygiene_audit.duplicate_reg_history_removed],
                      ['Dup Check-ins', snapshot.hygiene_audit.duplicate_checkins_removed],
                      ['Non-Ext People', snapshot.hygiene_audit.non_external_people_excluded],
                      ['Non-Ext Regs', snapshot.hygiene_audit.non_external_registrations_excluded],
                      ['Denied / Unverified', snapshot.hygiene_audit.invalid_checkins_excluded],
                    ].map(([label, val]) => (
                      <div key={String(label)} className="rounded-lg bg-white px-3 py-2 border border-[#EAEAEA]">
                        <span className="text-[11px] text-[#737373]">{label}</span>
                        <p className="mt-0.5 font-semibold text-[#171717] tabular-nums">{val}</p>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            )}

            {/* ==============================================================
                VIEW 2: CHANNELS & REALLOCATION SIMULATOR
               ============================================================== */}
            {tab === 'diagnose' && (
              <div className="animate-fade-in space-y-8">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h1 className="text-2xl font-semibold tracking-tight text-[#171717]">
                      Channel Diagnostics
                    </h1>
                    <p className="mt-1 text-sm text-[#737373]">
                      Inspect unit economics and simulate budget shifts across active channels.
                    </p>
                  </div>
                </div>

                {/* Channels Table Card */}
                <section className="surface-card overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAEAEA] px-6 py-4">
                    <div className="flex items-center gap-2 rounded-lg border border-[#EAEAEA] bg-[#F7F7F5] px-3 py-1.5 text-xs">
                      <Search className="h-3.5 w-3.5 text-[#737373]" />
                      <input
                        value={diagSearch}
                        onChange={(e) => setDiagSearch(e.target.value)}
                        placeholder="Filter by campaign or owner..."
                        className="w-48 bg-transparent text-[#171717] placeholder:text-[#A3A3A3] focus:outline-none"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[#EAEAEA] bg-[#F7F7F5] p-0.5 text-xs">
                      {[
                        { val: 'ALL', label: 'All' },
                        { val: 'SCALE', label: 'Scale' },
                        { val: 'WATCH', label: 'Watch' },
                        { val: 'CAP / RESTRUCTURE', label: 'Cap' },
                        { val: 'STOP', label: 'Stop' },
                      ].map((f) => (
                        <button
                          key={f.val}
                          type="button"
                          onClick={() => setDiagVerdictFilter(f.val)}
                          className={`rounded-md px-2.5 py-1 font-medium transition ${
                            diagVerdictFilter === f.val
                              ? 'bg-white text-[#171717] shadow-xs'
                              : 'text-[#737373] hover:text-[#171717]'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="thin-scroll overflow-x-auto">
                    <table className="w-full text-left text-[13px]">
                      <thead className="border-b border-[#EAEAEA] bg-[#F7F7F5]/60 text-[11px] uppercase tracking-wider text-[#737373]">
                        <tr>
                          <th className="px-6 py-3 font-medium">Campaign</th>
                          <th className="px-3 py-3 text-right font-medium">Spend</th>
                          <th className="px-3 py-3 text-right font-medium">Regs</th>
                          <th className="px-3 py-3 text-right font-medium">Visitors</th>
                          <th className="px-3 py-3 text-right font-medium">₹ / Vis</th>
                          <th className="px-3 py-3 text-right font-medium">Reg→Vis</th>
                          <th className="px-3 py-3 text-right font-medium">No-Show</th>
                          <th className="px-6 py-3 font-medium">Verdict</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EAEAEA]">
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
                                onClick={() => setSelectedCampaign(isSelected ? null : c)}
                                className={`cursor-pointer transition ${
                                  isSelected ? 'bg-[#EFF6FF]/60' : 'hover:bg-[#F7F7F5]/80'
                                }`}
                              >
                                <td className="px-6 py-3.5">
                                  <div className="flex items-center gap-3">
                                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#EAEAEA] bg-[#F7F7F5] font-mono text-[11px] font-semibold text-[#171717]">
                                      {c.campaign_id}
                                    </span>
                                    <div>
                                      <p className="font-medium text-[#171717]">{c.campaign_name}</p>
                                      <p className="text-xs text-[#737373]">{c.owner_name}</p>
                                    </div>
                                  </div>
                                </td>
                                <td className="px-3 py-3.5 text-right font-mono text-xs text-[#525252] tabular-nums">
                                  ₹{c.spend_inr.toLocaleString('en-IN')}
                                </td>
                                <td className="px-3 py-3.5 text-right font-mono text-xs text-[#525252] tabular-nums">
                                  {c.external_registrations}
                                </td>
                                <td className="px-3 py-3.5 text-right font-mono text-xs font-semibold text-[#171717] tabular-nums">
                                  {c.unique_external_visitors}
                                </td>
                                <td className="px-3 py-3.5 text-right font-mono text-xs text-[#171717] tabular-nums">
                                  {c.cost_per_visitor_inr ? `₹${c.cost_per_visitor_inr}` : '—'}
                                </td>
                                <td className="px-3 py-3.5 text-right font-mono text-xs text-[#525252] tabular-nums">
                                  {c.reg_to_visitor_pct}%
                                </td>
                                <td className="px-3 py-3.5 text-right font-mono text-xs text-[#525252] tabular-nums">
                                  {c.no_show_count} ({c.no_show_pct}%)
                                </td>
                                <td className="px-6 py-3.5">
                                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#171717]">
                                    <span
                                      className={`h-1.5 w-1.5 rounded-full ${
                                        c.verdict === 'SCALE'
                                          ? 'bg-emerald-500'
                                          : c.verdict === 'CAP / RESTRUCTURE'
                                          ? 'bg-rose-500'
                                          : c.verdict === 'STOP'
                                          ? 'bg-neutral-400'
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

                  {selectedCampaign && (
                    <div className="border-t border-[#EAEAEA] bg-[#F7F7F5] px-6 py-4 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="space-y-1">
                          <p className="font-semibold text-[#171717]">
                            {selectedCampaign.campaign_id} · {selectedCampaign.campaign_name} (
                            {selectedCampaign.owner_name})
                          </p>
                          <p className="text-[#525252]">{selectedCampaign.verdict_reasons.join(' ')}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setTaskCampaign(selectedCampaign.campaign_id);
                              setTaskOwner(selectedCampaign.owner_name);
                              setTaskTitle(
                                `Follow up on ${selectedCampaign.campaign_name} (${selectedCampaign.verdict})`
                              );
                              setTab('manage');
                            }}
                            className="rounded-lg bg-[#171717] px-3.5 py-2 font-medium text-white transition hover:bg-[#262626]"
                          >
                            Create Task
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedCampaign(null)}
                            className="rounded-lg border border-[#EAEAEA] bg-white px-3 py-2 font-medium text-[#525252] hover:text-[#171717]"
                          >
                            Close
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </section>

                {/* Budget Reallocation Simulator */}
                <section className="surface-card p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-[15px] font-semibold text-[#171717]">
                        Budget Reallocation Simulator
                      </h2>
                      <p className="mt-0.5 text-xs text-[#737373]">
                        Model net visitor impact when moving spend from high-CAC channels into peer engines.
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {[10000, 25000, 40000, 60000].map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => setSimAmount(amt)}
                          className={`rounded-lg border px-2.5 py-1 text-xs font-medium tabular-nums transition ${
                            simAmount === amt
                              ? 'border-[#171717] bg-[#171717] text-white'
                              : 'border-[#EAEAEA] bg-white text-[#525252] hover:bg-[#F7F7F5]'
                          }`}
                        >
                          ₹{(amt / 1000).toFixed(0)}k
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <label className="block text-xs">
                      <span className="font-medium text-[#525252]">Reduce from</span>
                      <select
                        value={simFrom}
                        onChange={(e) => setSimFrom(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-[#EAEAEA] bg-[#F7F7F5] px-3 py-2.5 text-xs text-[#171717] focus:border-[#171717] focus:bg-white focus:outline-none"
                      >
                        {snapshot.campaigns.map((c) => (
                          <option key={c.campaign_id} value={c.campaign_id}>
                            {c.campaign_id} · {c.campaign_name} (₹{c.cost_per_visitor_inr ?? 'N/A'}/vis)
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="block text-xs">
                      <span className="font-medium text-[#525252]">Reallocate to</span>
                      <select
                        value={simTo}
                        onChange={(e) => setSimTo(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-[#EAEAEA] bg-[#F7F7F5] px-3 py-2.5 text-xs text-[#171717] focus:border-[#171717] focus:bg-white focus:outline-none"
                      >
                        {snapshot.campaigns.map((c) => (
                          <option key={c.campaign_id} value={c.campaign_id}>
                            {c.campaign_id} · {c.campaign_name} (₹{c.cost_per_visitor_inr ?? 'N/A'}/vis)
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="block text-xs">
                      <span className="font-medium text-[#525252]">Amount (INR)</span>
                      <input
                        type="number"
                        step={5000}
                        min={5000}
                        max={90000}
                        value={simAmount}
                        onChange={(e) => setSimAmount(Number(e.target.value))}
                        className="mt-1.5 w-full rounded-xl border border-[#EAEAEA] bg-[#F7F7F5] px-3 py-2.5 font-mono text-xs text-[#171717] focus:border-[#171717] focus:bg-white focus:outline-none"
                      />
                    </label>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#EAEAEA] bg-[#F7F7F5] p-4">
                    <div className="flex flex-wrap items-center gap-6 text-xs">
                      <div>
                        <span className="text-[#737373]">Forgone ({simFrom})</span>
                        <p className="mt-0.5 font-semibold text-[#171717] tabular-nums">
                          -{simLost} visitors
                        </p>
                      </div>
                      <div>
                        <span className="text-[#737373]">Gained ({simTo})</span>
                        <p className="mt-0.5 font-semibold text-[#171717] tabular-nums">
                          +{simGained} visitors
                        </p>
                      </div>
                      <div>
                        <span className="text-[#737373]">Net Uplift</span>
                        <p
                          className={`mt-0.5 text-sm font-semibold tabular-nums ${
                            simGained - simLost >= 0 ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {simGained - simLost >= 0 ? `+${simGained - simLost}` : simGained - simLost}{' '}
                          visitors
                        </p>
                      </div>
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
                      className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#171717] px-4 text-xs font-medium text-white transition hover:bg-[#262626]"
                    >
                      Apply Shift to Plan
                    </button>
                  </div>
                </section>
              </div>
            )}

            {/* ==============================================================
                VIEW 3: EXECUTION & CAMPAIGN CONTROLS
               ============================================================== */}
            {tab === 'manage' && (
              <div className="animate-fade-in space-y-8">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h1 className="text-2xl font-semibold tracking-tight text-[#171717]">
                      Execution & Budgets
                    </h1>
                    <p className="mt-1 text-sm text-[#737373]">
                      Manage live campaign budgets and track owner action items. Changes persist to the database.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowNewCampaignForm((v) => !v)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#EAEAEA] bg-white px-3.5 text-xs font-medium text-[#171717] transition hover:bg-[#F7F7F5]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {showNewCampaignForm ? 'Hide Form' : 'New Campaign'}
                  </button>
                </div>

                {/* New Campaign Collapsible Form */}
                {showNewCampaignForm && (
                  <form
                    onSubmit={createCampaign}
                    className="surface-card animate-fade-in flex flex-wrap items-end gap-3 p-5 text-xs"
                  >
                    <label className="min-w-[180px] flex-1">
                      <span className="font-medium text-[#525252]">Campaign Name</span>
                      <input
                        value={newCampName}
                        onChange={(e) => setNewCampName(e.target.value)}
                        placeholder="e.g. WhatsApp Pass Nudges"
                        className="mt-1.5 w-full rounded-lg border border-[#EAEAEA] bg-[#F7F7F5] px-3 py-2 text-[#171717]"
                      />
                    </label>
                    <label className="w-36">
                      <span className="font-medium text-[#525252]">Channel</span>
                      <input
                        value={newCampChannel}
                        onChange={(e) => setNewCampChannel(e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-[#EAEAEA] bg-[#F7F7F5] px-3 py-2 text-[#171717]"
                      />
                    </label>
                    <label className="w-28">
                      <span className="font-medium text-[#525252]">Budget (INR)</span>
                      <input
                        type="number"
                        value={newCampBudget}
                        onChange={(e) => setNewCampBudget(Number(e.target.value))}
                        className="mt-1.5 w-full rounded-lg border border-[#EAEAEA] bg-[#F7F7F5] px-3 py-2 font-mono text-[#171717]"
                      />
                    </label>
                    <label className="w-36">
                      <span className="font-medium text-[#525252]">Owner</span>
                      <input
                        value={newCampOwner}
                        onChange={(e) => setNewCampOwner(e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-[#EAEAEA] bg-[#F7F7F5] px-3 py-2 text-[#171717]"
                      />
                    </label>
                    <button
                      type="submit"
                      className="h-9 rounded-lg bg-[#171717] px-4 font-medium text-white transition hover:bg-[#262626]"
                    >
                      Create Campaign
                    </button>
                  </form>
                )}

                {/* Campaign Budgets List */}
                <section className="surface-card divide-y divide-[#EAEAEA]">
                  <div className="px-6 py-4">
                    <h2 className="text-[15px] font-semibold text-[#171717]">
                      Allocated Channel Budgets
                    </h2>
                  </div>

                  {snapshot.campaigns.map((c) => (
                    <div
                      key={c.campaign_id}
                      className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 text-xs transition hover:bg-[#F7F7F5]/60"
                    >
                      <div className="min-w-[220px] flex-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`h-2 w-2 rounded-full ${
                              c.control_status === 'paused'
                                ? 'bg-neutral-400'
                                : c.verdict === 'SCALE'
                                ? 'bg-emerald-500'
                                : c.verdict === 'CAP / RESTRUCTURE'
                                ? 'bg-rose-500'
                                : 'bg-amber-500'
                            }`}
                          />
                          <span className="font-semibold text-[#171717]">
                            {c.campaign_id} · {c.campaign_name}
                          </span>
                          <span className="text-[#737373]">· {c.owner_name}</span>
                        </div>
                        <p className="mt-1 text-[#737373] tabular-nums">
                          Spend ₹{c.spend_inr.toLocaleString('en-IN')} · Modeled visitors:{' '}
                          <span className="font-medium text-[#171717]">
                            {c.projected_visitors_at_budget}
                          </span>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="number"
                          step={1000}
                          aria-label={`Budget for ${c.campaign_name}`}
                          value={budgetEdits[c.campaign_id] ?? c.allocated_budget_inr}
                          onChange={(e) =>
                            setBudgetEdits((prev) => ({
                              ...prev,
                              [c.campaign_id]: Number(e.target.value),
                            }))
                          }
                          className="w-24 rounded-lg border border-[#EAEAEA] bg-white px-2.5 py-1.5 font-mono text-xs text-[#171717]"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateCampaign(c.campaign_id, {
                              allocated_budget_inr: budgetEdits[c.campaign_id],
                            })
                          }
                          className="rounded-lg bg-[#171717] px-3 py-1.5 font-medium text-white transition hover:bg-[#262626]"
                        >
                          Save
                        </button>
                        <select
                          aria-label={`Status for ${c.campaign_name}`}
                          value={c.control_status}
                          onChange={(e) => updateCampaign(c.campaign_id, { status: e.target.value })}
                          className="rounded-lg border border-[#EAEAEA] bg-white px-2.5 py-1.5 text-xs text-[#171717]"
                        >
                          <option value="active">Active</option>
                          <option value="scaled">Scaled</option>
                          <option value="watch">Watch</option>
                          <option value="paused">Paused</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => updateCampaign(c.campaign_id, { add_spend_inr: 5000 })}
                          className="rounded-lg border border-[#EAEAEA] bg-white px-2.5 py-1.5 font-medium text-[#525252] transition hover:bg-[#F7F7F5] hover:text-[#171717]"
                        >
                          +₹5k Spend
                        </button>
                      </div>
                    </div>
                  ))}
                </section>

                {/* Action Items / Task Board */}
                <section className="surface-card p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-[15px] font-semibold text-[#171717]">
                        Action Items ({tasks.length})
                      </h2>
                      <p className="mt-0.5 text-xs text-[#737373]">
                        Click a status badge to cycle between Todo, In Progress, and Done.
                      </p>
                    </div>

                    <div className="flex items-center gap-1 rounded-lg border border-[#EAEAEA] bg-[#F7F7F5] p-0.5 text-xs">
                      {[
                        { k: 'all', label: 'All' },
                        { k: 'open', label: 'Open' },
                        { k: 'done', label: 'Done' },
                      ].map((f) => (
                        <button
                          key={f.k}
                          type="button"
                          onClick={() => setTaskStatusFilter(f.k as 'all' | 'open' | 'done')}
                          className={`rounded-md px-3 py-1 font-medium transition ${
                            taskStatusFilter === f.k
                              ? 'bg-white text-[#171717] shadow-xs'
                              : 'text-[#737373] hover:text-[#171717]'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <form onSubmit={createTask} className="mt-4 flex flex-wrap gap-2 text-xs">
                    <input
                      value={taskTitle}
                      onChange={(e) => setTaskTitle(e.target.value)}
                      placeholder="Add task (e.g. Deploy QR reminder SMS for C02)"
                      className="min-w-[220px] flex-1 rounded-lg border border-[#EAEAEA] bg-[#F7F7F5] px-3 py-2 text-[#171717] focus:border-[#171717] focus:bg-white focus:outline-none"
                    />
                    <select
                      value={taskCampaign}
                      onChange={(e) => setTaskCampaign(e.target.value)}
                      aria-label="Task campaign"
                      className="rounded-lg border border-[#EAEAEA] bg-[#F7F7F5] px-2.5 py-2 text-[#171717]"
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
                      aria-label="Task owner"
                      className="w-28 rounded-lg border border-[#EAEAEA] bg-[#F7F7F5] px-2.5 py-2 text-[#171717]"
                    />
                    <input
                      type="date"
                      value={taskDue}
                      onChange={(e) => setTaskDue(e.target.value)}
                      aria-label="Task due date"
                      className="rounded-lg border border-[#EAEAEA] bg-[#F7F7F5] px-2.5 py-2 text-[#171717]"
                    />
                    <select
                      value={taskPriority}
                      onChange={(e) => setTaskPriority(e.target.value as 'high' | 'medium' | 'low')}
                      aria-label="Task priority"
                      className="rounded-lg border border-[#EAEAEA] bg-[#F7F7F5] px-2.5 py-2 text-[#171717]"
                    >
                      <option value="high">High</option>
                      <option value="medium">Medium</option>
                      <option value="low">Low</option>
                    </select>
                    <button
                      type="submit"
                      className="inline-flex h-9 items-center gap-1 rounded-lg bg-[#171717] px-4 font-medium text-white transition hover:bg-[#262626]"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add
                    </button>
                  </form>

                  <div className="mt-4 divide-y divide-[#EAEAEA] rounded-xl border border-[#EAEAEA]">
                    {tasks
                      .filter((tk) => {
                        if (taskStatusFilter === 'open') return tk.status !== 'done';
                        if (taskStatusFilter === 'done') return tk.status === 'done';
                        return true;
                      })
                      .map((tk) => (
                        <div
                          key={tk.task_id}
                          className="flex flex-wrap items-center justify-between gap-3 bg-white px-4 py-3 text-xs transition hover:bg-[#F7F7F5]/60"
                        >
                          <div className="flex items-start gap-3">
                            <button
                              type="button"
                              onClick={() => cycleTaskStatus(tk)}
                              className={`mt-0.5 rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                                tk.status === 'done'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : tk.status === 'in_progress'
                                  ? 'bg-[#EFF6FF] text-[#2563EB]'
                                  : 'bg-[#F7F7F5] text-[#525252] border border-[#EAEAEA]'
                              }`}
                            >
                              {tk.status.replace('_', ' ')}
                            </button>
                            <div>
                              <p
                                className={`font-medium ${
                                  tk.status === 'done' ? 'line-through text-[#A3A3A3]' : 'text-[#171717]'
                                }`}
                              >
                                {tk.title}
                              </p>
                              <p className="mt-0.5 text-[11px] text-[#737373]">
                                {tk.campaign_id} · {tk.owner_name} · Due {tk.due_date} · {tk.priority}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => deleteTask(tk.task_id)}
                            aria-label={`Delete task ${tk.title}`}
                            className="flex h-7 w-7 items-center justify-center rounded-lg text-[#A3A3A3] transition hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                  </div>
                </section>
              </div>
            )}

            {/* ==============================================================
                VIEW 4: STRATEGY GUARDRAILS & BETS
               ============================================================== */}
            {tab === 'experiments' && (
              <div className="animate-fade-in space-y-6">
                <div>
                  <h1 className="text-2xl font-semibold tracking-tight text-[#171717]">
                    Decision Guardrails
                  </h1>
                  <p className="mt-1 text-sm text-[#737373]">
                    Pre-committed Scale, Pivot, and Stop triggers paired against live campaign performance.
                  </p>
                </div>

                <div className="space-y-4">
                  {GUARDRAIL_EXPERIMENTS.map((exp) => {
                    const liveCamp = snapshot.campaigns.find((c) => c.campaign_id === exp.campaignId);
                    return (
                      <section key={exp.rank} className="surface-card p-5 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#171717] font-mono text-[11px] font-semibold text-white">
                              0{exp.rank}
                            </span>
                            <h2 className="text-[14px] font-semibold text-[#171717]">{exp.bet}</h2>
                            <span
                              className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${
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
                            <span className="rounded-md border border-[#EAEAEA] bg-[#F7F7F5] px-2.5 py-1 font-mono text-[11px] text-[#525252] tabular-nums">
                              Live: ₹{liveCamp.cost_per_visitor_inr ?? 'N/A'}/vis ·{' '}
                              {liveCamp.reg_to_visitor_pct}% reg→vis
                            </span>
                          )}
                        </div>

                        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                          <div className="rounded-xl border border-[#EAEAEA] border-l-2 border-l-emerald-500 bg-[#F7F7F5]/60 p-3.5">
                            <p className="flex items-center gap-1.5 font-semibold text-[#171717]">
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Scale
                            </p>
                            <p className="mt-1 text-[#525252]">{exp.scaleThreshold}</p>
                          </div>

                          <div className="rounded-xl border border-[#EAEAEA] border-l-2 border-l-amber-500 bg-[#F7F7F5]/60 p-3.5">
                            <p className="font-semibold text-[#171717]">Change / Pivot</p>
                            <p className="mt-1 text-[#525252]">{exp.changeThreshold}</p>
                          </div>

                          <div className="rounded-xl border border-[#EAEAEA] border-l-2 border-l-rose-500 bg-[#F7F7F5]/60 p-3.5">
                            <p className="font-semibold text-[#171717]">Stop / Cap</p>
                            <p className="mt-1 text-[#525252]">{exp.stopThreshold}</p>
                          </div>
                        </div>
                      </section>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* Compact Professional Footer */}
      <footer className="mt-16 border-t border-[#EAEAEA] bg-[#F7F7F5]/60">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-4 py-6 text-xs text-[#737373] sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="font-medium text-[#171717]">CampusFest 2025 · Growth Center</span>
            <span>·</span>
            <span>Bengaluru Attendee Funnel (IST)</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className="transition hover:text-[#171717]"
              >
                {item.label}
              </button>
            ))}
            <button
              data-assistant-trigger="true"
              type="button"
              onClick={toggleAssistant}
              className="font-medium text-[#2563EB] hover:underline"
            >
              Talk to Assistant
            </button>
          </div>
        </div>
      </footer>

      {/* On-Demand Floating AI Assistant (Closed by default) */}
      <CopilotPanel
        isOpen={assistantOpen}
        isMinimized={assistantMinimized}
        onClose={closeAssistant}
        onMinimizeToggle={() => setAssistantMinimized((m) => !m)}
        triggerRef={assistantTriggerRef}
        asOfDate={asOfDate}
        geminiKey={geminiKey}
        onExecuteAction={handleCopilotAction}
      />

      {/* Clean Gemini API Key Modal */}
      {showKeyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-[2px]">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Connect Gemini API Key"
            className="surface-card animate-fade-in w-full max-w-md p-6"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#171717]">Connect Gemini API Key</h3>
              <button
                type="button"
                onClick={() => setShowKeyModal(false)}
                aria-label="Close modal"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-[#737373] hover:bg-[#F7F7F5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#737373]">
              By default, AI Assistant uses your server-configured Gemini environment key or the built-in grounded tool engine. Optionally paste a personal Google AI Studio key (kept in browser memory only).
            </p>
            <input
              type="password"
              value={geminiKey}
              onChange={(e) => setGeminiKey(e.target.value)}
              placeholder="AIza..."
              className="mt-3 w-full rounded-xl border border-[#EAEAEA] bg-[#F7F7F5] px-3.5 py-2.5 font-mono text-xs text-[#171717] focus:border-[#171717] focus:bg-white focus:outline-none"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setGeminiKey('')}
                className="rounded-lg border border-[#EAEAEA] px-3.5 py-2 text-xs font-medium text-[#525252] hover:bg-[#F7F7F5]"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => setShowKeyModal(false)}
                className="rounded-lg bg-[#171717] px-4 py-2 text-xs font-medium text-white hover:bg-[#262626]"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
