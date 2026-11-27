export interface EventMeta {
  event_name: string;
  history_start: string;
  history_end: string;
  event_starts_at: string;
  event_ends_at: string;
  timezone: string;
  currency: string;
  fictional: boolean;
}

export interface TargetPlan {
  effective_at: string;
  identified_external_people_goal: number;
  registration_goal: number;
  unique_external_visitors_goal: number;
  marketing_budget_inr: number;
  target_version: string;
}

export interface CampaignRecord {
  campaign_id: string;
  campaign_name: string;
  channel: string;
  target_audience: string;
  objective: string;
  owner_name: string;
  owner_id: string;
  created_at: string;
  planned_start_at: string;
  planned_end_at: string;
}

export interface DailyMarketingRow {
  activity_id: string;
  campaign_id: string;
  campaign_name: string;
  owner_id: string;
  owner_name: string;
  activity_date: string;
  impressions: number;
  clicks: number;
  reported_reach: number;
  landing_page_sessions: number;
  registration_starts: number;
  marketing_spend_inr: number;
  platform: string;
}

export interface PersonRow {
  person_id: string;
  person_name: string;
  person_type: 'external' | 'internal' | 'staff' | 'test' | string;
  first_seen_at: string;
  first_touch_source: string;
  first_campaign_id: string | null;
  first_campaign_name: string | null;
  owner_id: string;
  owner_name: string;
}

export interface InteractionRow {
  interaction_id: string;
  person_id: string;
  person_name: string;
  campaign_id: string;
  campaign_name: string;
  owner_id: string;
  owner_name: string;
  occurred_at: string;
  event_type: string;
  detail: string;
}

export interface RegistrationRow {
  registration_id: string;
  person_id: string;
  person_name: string;
  campaign_id: string;
  campaign_name: string;
  owner_id: string;
  owner_name: string;
  registered_at: string;
}

export interface RegistrationHistoryRow {
  history_id: string;
  registration_id: string;
  person_id: string;
  person_name: string;
  campaign_id: string;
  campaign_name: string;
  owner_id: string;
  owner_name: string;
  effective_at: string;
  status: 'interested' | 'confirmed' | 'cancelled' | 'waitlisted' | string;
}

export interface CheckinRow {
  event_id: string;
  person_id: string;
  person_name: string;
  registration_id: string | null;
  campaign_id: string | null;
  campaign_name: string | null;
  owner_id: string;
  owner_name: string;
  occurred_at: string;
  result: 'admitted' | 'denied' | 'pending' | string;
  verification: 'verified' | 'unverified' | string;
  source: string;
}

export interface CampaignControl {
  campaign_id: string;
  allocated_budget_inr: number;
  status: 'active' | 'watch' | 'paused' | 'scaled';
  strategy_bet: string;
}

export interface TaskItem {
  task_id: string;
  title: string;
  campaign_id: string;
  owner_name: string;
  due_date: string;
  priority: 'high' | 'medium' | 'low';
  status: 'todo' | 'in_progress' | 'done';
  source: 'strategy_bet' | 'diagnosis' | 'copilot' | 'manual';
  notes: string;
}

export interface StoreData {
  meta: {
    event_name: string;
    city: string;
    challenge: string;
    source_file: string;
    currency: string;
    timezone: string;
  };
  event: EventMeta[];
  targets: TargetPlan[];
  campaigns: CampaignRecord[];
  daily_marketing: DailyMarketingRow[];
  people: PersonRow[];
  interactions: InteractionRow[];
  registrations: RegistrationRow[];
  registration_history: RegistrationHistoryRow[];
  checkins: CheckinRow[];
  campaign_controls: CampaignControl[];
  tasks: TaskItem[];
}

export interface CampaignMetrics {
  campaign_id: string;
  campaign_name: string;
  channel: string;
  owner_name: string;
  target_audience: string;
  objective: string;
  allocated_budget_inr: number;
  control_status: 'active' | 'watch' | 'paused' | 'scaled';
  strategy_bet: string;
  spend_inr: number;
  budget_utilization_pct: number;
  impressions: number;
  clicks: number;
  ctr_pct: number;
  reported_reach: number;
  landing_page_sessions: number;
  registration_starts_dm: number;
  identified_external_people: number;
  external_registrations: number;
  confirmed_registrations: number;
  cancelled_registrations: number;
  waitlisted_registrations: number;
  interested_registrations: number;
  unique_external_visitors: number;
  total_valid_checkins: number;
  cost_per_registration_inr: number | null;
  cost_per_visitor_inr: number | null;
  identified_to_reg_pct: number;
  reg_to_visitor_pct: number;
  confirmed_to_visitor_pct: number;
  no_show_count: number;
  no_show_pct: number;
  opt_outs: number;
  opt_out_pct: number;
  brochure_downloads: number;
  questions_submitted: number;
  verdict: 'SCALE' | 'WATCH' | 'CAP / RESTRUCTURE' | 'STOP';
  verdict_reasons: string[];
  projected_visitors_at_budget: number;
}

export interface FunnelSnapshot {
  as_of_date: string;
  active_target: TargetPlan;
  all_targets: TargetPlan[];
  hygiene_audit: {
    duplicate_daily_marketing_removed: number;
    duplicate_reg_history_removed: number;
    duplicate_checkins_removed: number;
    non_external_people_excluded: number;
    non_external_registrations_excluded: number;
    invalid_checkins_excluded: number;
  };
  totals: {
    total_allocated_budget_inr: number;
    total_spend_inr: number;
    remaining_target_budget_inr: number;
    impressions: number;
    clicks: number;
    ctr_pct: number;
    landing_page_sessions: number;
    identified_external_people: number;
    external_registrations: number;
    confirmed_registrations: number;
    cancelled_registrations: number;
    waitlisted_registrations: number;
    interested_registrations: number;
    unique_external_visitors: number;
    registered_visitors: number;
    walkin_visitors: number;
    total_valid_checkins: number;
    day1_unique_visitors: number;
    day2_unique_visitors: number;
    confirmed_no_shows: number;
    no_show_rate_pct: number;
    blended_cost_per_visitor_inr: number | null;
    blended_cost_per_reg_inr: number | null;
    projected_total_visitors: number;
    visitor_gap_to_goal: number;
    reg_gap_to_goal: number;
  };
  campaigns: CampaignMetrics[];
  daily_series: Array<{
    date: string;
    spend_inr: number;
    sessions: number;
    registrations: number;
    checkins: number;
  }>;
  unavailable_fields_note: string[];
}

