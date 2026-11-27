-- CampusFest 2025 Growth Center — Supabase Postgres Schema
-- Run this in Supabase SQL Editor when connecting a live Supabase project.

create table if not exists growth_store_state (
  id text primary key default 'primary',
  state_json jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists growth_tasks (
  task_id text primary key,
  title text not null,
  campaign_id text not null,
  owner_name text not null,
  due_date text not null,
  priority text not null check (priority in ('high', 'medium', 'low')),
  status text not null check (status in ('todo', 'in_progress', 'done')),
  source text not null,
  notes text default '',
  created_at timestamptz not null default now()
);

create table if not exists growth_campaign_controls (
  campaign_id text primary key,
  allocated_budget_inr integer not null default 0,
  status text not null check (status in ('active', 'watch', 'paused', 'scaled')),
  strategy_bet text default '',
  updated_at timestamptz not null default now()
);

-- Ensure PostgREST roles have required table privileges
grant usage on schema public to anon, authenticated, service_role;
grant all on table public.growth_store_state, public.growth_tasks, public.growth_campaign_controls to service_role;

