-- Buizzness initial database schema
-- Apply this in a dedicated Buizzness Supabase project, not the MarketSim project.
-- This migration creates account-owned company records and public AI market data.
-- The local browser demo is not authoritative. Server simulation and monthly reset jobs
-- will be added in a later backend phase.

create extension if not exists pgcrypto;

create table if not exists public.player_companies (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() unique references auth.users(id) on delete cascade,
  company_name text not null check (char_length(company_name) between 2 and 32),
  industry text not null check (char_length(industry) between 2 and 36),
  description text not null default '' check (char_length(description) <= 180),
  logo_text text not null default 'CO' check (char_length(logo_text) between 1 and 3),
  cash_balance numeric(14,2) not null default 250000,
  season_revenue numeric(14,2) not null default 0,
  season_expenses numeric(14,2) not null default 0,
  season_profit numeric(14,2) not null default 0,
  taxes_paid numeric(14,2) not null default 0,
  company_value numeric(14,2) not null default 250000,
  market_share numeric(6,3) not null default 0,
  satisfaction integer not null default 75 check (satisfaction between 0 and 100),
  employee_count integer not null default 5 check (employee_count >= 0),
  location_count integer not null default 1 check (location_count >= 1),
  marketing_budget numeric(12,2) not null default 5000,
  monthly_salary numeric(10,2) not null default 4200,
  monthly_rent numeric(10,2) not null default 3000,
  product_price numeric(12,2) not null default 49,
  research_level integer not null default 0 check (research_level between 0 and 10),
  loan_balance numeric(14,2) not null default 0,
  season_key date not null default date_trunc('month', now())::date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ai_competitors (
  id uuid primary key default gen_random_uuid(),
  company_name text not null unique,
  industry text not null,
  cash_balance numeric(14,2) not null default 250000,
  season_revenue numeric(14,2) not null default 0,
  season_expenses numeric(14,2) not null default 0,
  season_profit numeric(14,2) not null default 0,
  company_value numeric(14,2) not null default 250000,
  market_share numeric(6,3) not null default 1,
  employee_count integer not null default 5,
  satisfaction integer not null default 75,
  product_summary text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.company_products (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null unique references public.player_companies(id) on delete cascade,
  product_name text not null default 'Core product',
  selling_price numeric(12,2) not null default 49 check (selling_price > 0),
  unit_cost numeric(12,2) not null default 17 check (unit_cost > 0),
  inventory_units integer not null default 1200 check (inventory_units >= 0),
  quality integer not null default 50 check (quality between 0 and 100),
  updated_at timestamptz not null default now()
);

create table if not exists public.company_staff (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.player_companies(id) on delete cascade,
  role_name text not null,
  employee_count integer not null default 1 check (employee_count >= 0),
  monthly_salary numeric(10,2) not null default 4200 check (monthly_salary >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.company_locations (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.player_companies(id) on delete cascade,
  location_name text not null,
  monthly_rent numeric(10,2) not null default 3000,
  opened_at timestamptz not null default now()
);

create table if not exists public.leaderboard_entries (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  company_name text not null,
  industry text not null,
  season_key date not null,
  overall_score bigint not null default 0,
  company_value numeric(14,2) not null default 0,
  season_profit numeric(14,2) not null default 0,
  market_share numeric(6,3) not null default 0,
  updated_at timestamptz not null default now(),
  unique(owner_id, season_key)
);

create table if not exists public.world_state (
  id boolean primary key default true check (id),
  season_key date not null default date_trunc('month', now())::date,
  last_tick_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.world_state(id) values(true) on conflict(id) do nothing;

alter table public.player_companies enable row level security;
alter table public.ai_competitors enable row level security;
alter table public.company_products enable row level security;
alter table public.company_staff enable row level security;
alter table public.company_locations enable row level security;
alter table public.leaderboard_entries enable row level security;
alter table public.world_state enable row level security;

drop policy if exists "Owners can read their own company" on public.player_companies;
create policy "Owners can read their own company" on public.player_companies
for select to authenticated using ((select auth.uid()) = owner_id);

drop policy if exists "Owners can create their own company" on public.player_companies;
create policy "Owners can create their own company" on public.player_companies
for insert to authenticated with check ((select auth.uid()) = owner_id);

drop policy if exists "Public can read AI competitors" on public.ai_competitors;
create policy "Public can read AI competitors" on public.ai_competitors
for select to anon, authenticated using (true);

drop policy if exists "Owners can read their own products" on public.company_products;
create policy "Owners can read their own products" on public.company_products
for select to authenticated using (exists (
  select 1 from public.player_companies c
  where c.id = company_id and c.owner_id = (select auth.uid())
));

drop policy if exists "Owners can read their own staff" on public.company_staff;
create policy "Owners can read their own staff" on public.company_staff
for select to authenticated using (exists (
  select 1 from public.player_companies c
  where c.id = company_id and c.owner_id = (select auth.uid())
));

drop policy if exists "Owners can read their own locations" on public.company_locations;
create policy "Owners can read their own locations" on public.company_locations
for select to authenticated using (exists (
  select 1 from public.player_companies c
  where c.id = company_id and c.owner_id = (select auth.uid())
));

drop policy if exists "Leaderboard is public" on public.leaderboard_entries;
create policy "Leaderboard is public" on public.leaderboard_entries
for select to anon, authenticated using (true);

-- Deliberately grant only the columns needed to create a company profile.
-- Financial columns are not writable from a browser client.
grant usage on schema public to anon, authenticated;
grant select on public.ai_competitors, public.leaderboard_entries to anon, authenticated;
grant select on public.player_companies to authenticated;
grant insert (company_name, industry, description, logo_text) on public.player_companies to authenticated;
grant select on public.company_products, public.company_staff, public.company_locations to authenticated;

-- Keep public data read-only. Keep internal world state inaccessible.
revoke insert, update, delete on public.ai_competitors, public.leaderboard_entries from anon, authenticated;
revoke insert, update, delete on public.company_products, public.company_staff, public.company_locations from anon, authenticated;
revoke all on public.world_state from anon, authenticated;

-- New Supabase projects may require explicit Data API exposure.
-- In Project Settings -> Data API, expose only the public schema objects used by the game.
-- The grants above and the RLS policies still restrict what each role can read or write.

-- Starter AI businesses. These are public simulation entities, not real players.
insert into public.ai_competitors
(company_name, industry, cash_balance, season_revenue, season_expenses, season_profit, company_value, market_share, employee_count, satisfaction, product_summary)
values
('Northstar Retail','Retail',690000,128000,109500,18500,850000,18.4,42,83,'Everyday consumer products'),
('Vertex Digital','Technology',940000,176000,133900,42100,1350000,16.2,31,88,'Software and digital services'),
('Cedar & Stone','Food service',410000,91000,77800,13200,610000,13.8,26,91,'Prepared meals and cafe products'),
('Morrow Apparel','Clothing',570000,112000,102400,9600,760000,12.7,35,79,'Clothing and accessories'),
('Apex Mobility','Automotive',1250000,214000,186400,27600,1640000,10.1,54,76,'Vehicle sales and services'),
('Greenway Market','Grocery',355000,83000,75600,7400,480000,9.6,22,86,'Grocery and household essentials')
on conflict(company_name) do nothing;

-- NOTE:
-- This initial schema is the account/data foundation only. Do not advertise global simulation,
-- authoritative player progression, or an online leaderboard as active until server-side tick,
-- action validation, and monthly season reset functions are deployed and tested.
