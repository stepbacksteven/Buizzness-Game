-- Buizzness world engine, version 1
-- Apply after schema.sql in the dedicated Buizzness Supabase project.
-- The engine runs from Postgres Cron, so the world continues while browsers are closed.

create extension if not exists pg_cron with schema pg_catalog;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- Allow one company to own multiple products, with one designated flagship.
alter table public.company_products
  drop constraint if exists company_products_company_id_key;
alter table public.company_products
  add column if not exists is_primary boolean not null default false;
create unique index if not exists company_products_one_primary_per_company
  on public.company_products(company_id) where is_primary;

-- Force every new player company to use the same starting economy.
create or replace function private.prepare_new_company()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'A signed-in account is required.';
  end if;

  new.owner_id := auth.uid();
  new.cash_balance := 250000;
  new.season_revenue := 0;
  new.season_expenses := 0;
  new.season_profit := 0;
  new.company_value := 250000;
  new.market_share := 0.1;
  new.satisfaction := 75;
  new.employee_count := 5;
  new.location_count := 1;
  new.marketing_budget := 5000;
  new.monthly_salary := 4200;
  new.monthly_rent := 3000;
  new.product_price := 49;
  new.research_level := 0;
  new.loan_balance := 0;
  new.season_key := date_trunc('month', now())::date;
  return new;
end;
$$;

drop trigger if exists prepare_new_company on public.player_companies;
create trigger prepare_new_company
before insert on public.player_companies
for each row execute function private.prepare_new_company();

create or replace function private.initialize_company()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.company_products
    (company_id, product_name, selling_price, unit_cost, inventory_units, quality, is_primary)
  values
    (new.id, 'Core product', 49, 17, 1200, 50, true);

  insert into public.company_staff
    (company_id, role_name, employee_count, monthly_salary)
  values
    (new.id, 'General team', 5, 4200);

  insert into public.company_locations
    (company_id, location_name, monthly_rent)
  values
    (new.id, 'Head office', 3000);

  return new;
end;
$$;

drop trigger if exists initialize_company on public.player_companies;
create trigger initialize_company
after insert on public.player_companies
for each row execute function private.initialize_company();

-- Browser requests can change decisions, but cannot directly edit financial results.
create or replace function public.apply_company_decision(
  p_action text,
  p_payload jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_company public.player_companies%rowtype;
  v_product public.company_products%rowtype;
  v_amount numeric(14,2);
  v_units integer;
  v_price numeric(12,2);
  v_cost numeric(12,2);
  v_name text;
  v_charge numeric(14,2);
begin
  if v_uid is null then
    raise exception 'A signed-in account is required.';
  end if;

  select * into v_company
  from public.player_companies
  where owner_id = v_uid
  for update;

  if not found then
    raise exception 'Create a company before making business decisions.';
  end if;

  select * into v_product
  from public.company_products
  where company_id = v_company.id
  order by is_primary desc, updated_at desc
  limit 1
  for update;

  if not found then
    raise exception 'Your company product could not be found.';
  end if;

  if p_action = 'update_product' then
    v_name := coalesce(nullif(trim(p_payload->>'productName'), ''), 'Core product');
    v_price := (p_payload->>'price')::numeric;
    v_cost := (p_payload->>'unitCost')::numeric;
    if v_price < 1 or v_price > 100000 or v_cost < 0.01 or v_cost >= v_price or v_cost > 50000 then
      raise exception 'Enter a valid selling price and a lower unit cost.';
    end if;
    update public.company_products
    set product_name = left(v_name, 48),
        selling_price = v_price,
        unit_cost = v_cost,
        updated_at = now()
    where id = v_product.id;

  elsif p_action = 'update_marketing' then
    v_amount := (p_payload->>'budget')::numeric;
    if v_amount < 0 or v_amount > 50000 then
      raise exception 'Marketing budget must be between $0 and $50,000.';
    end if;
    update public.player_companies
    set marketing_budget = v_amount, updated_at = now()
    where id = v_company.id;

  elsif p_action = 'update_salary' then
    v_amount := (p_payload->>'salary')::numeric;
    if v_amount < 1000 or v_amount > 50000 then
      raise exception 'Monthly salary must be between $1,000 and $50,000.';
    end if;
    update public.player_companies
    set monthly_salary = v_amount, updated_at = now()
    where id = v_company.id;
    update public.company_staff
    set monthly_salary = v_amount
    where company_id = v_company.id;

  elsif p_action = 'update_rent' then
    v_amount := (p_payload->>'rent')::numeric;
    if v_amount < 500 or v_amount > 100000 then
      raise exception 'Monthly rent per location must be between $500 and $100,000.';
    end if;
    update public.player_companies
    set monthly_rent = v_amount, updated_at = now()
    where id = v_company.id;
    update public.company_locations
    set monthly_rent = v_amount
    where company_id = v_company.id;

  elsif p_action = 'hire_employee' then
    if v_company.employee_count >= 500 then
      raise exception 'Your business has reached the employee limit.';
    end if;
    update public.player_companies
    set employee_count = employee_count + 1, updated_at = now()
    where id = v_company.id;
    update public.company_staff
    set employee_count = employee_count + 1
    where company_id = v_company.id and role_name = 'General team';

  elsif p_action = 'fire_employee' then
    if v_company.employee_count <= 1 then
      raise exception 'Your business must keep at least one employee.';
    end if;
    update public.player_companies
    set employee_count = employee_count - 1, updated_at = now()
    where id = v_company.id;
    update public.company_staff
    set employee_count = greatest(0, employee_count - 1)
    where company_id = v_company.id and role_name = 'General team';

  elsif p_action = 'order_inventory' then
    v_units := (p_payload->>'units')::integer;
    if v_units < 1 or v_units > 10000 then
      raise exception 'Inventory orders must be between 1 and 10,000 units.';
    end if;
    v_charge := v_units * v_product.unit_cost;
    if v_company.cash_balance < v_charge then
      raise exception 'There is not enough cash for this inventory order.';
    end if;
    update public.player_companies
    set cash_balance = cash_balance - v_charge,
        season_expenses = season_expenses + v_charge,
        season_profit = season_profit - v_charge,
        updated_at = now()
    where id = v_company.id;
    update public.company_products
    set inventory_units = inventory_units + v_units, updated_at = now()
    where id = v_product.id;

  elsif p_action = 'take_loan' then
    update public.player_companies
    set cash_balance = cash_balance + 25000,
        loan_balance = loan_balance + 25000,
        updated_at = now()
    where id = v_company.id;

  elsif p_action = 'repay_loan' then
    v_charge := least(5000, v_company.loan_balance);
    if v_charge <= 0 then
      raise exception 'There is no outstanding loan to repay.';
    end if;
    if v_company.cash_balance < v_charge then
      raise exception 'There is not enough cash to make this repayment.';
    end if;
    update public.player_companies
    set cash_balance = cash_balance - v_charge,
        loan_balance = loan_balance - v_charge,
        updated_at = now()
    where id = v_company.id;

  elsif p_action = 'fund_research' then
    v_charge := 15000 + v_company.research_level * 10000;
    if v_company.research_level >= 10 then
      raise exception 'Research is already at the maximum level.';
    end if;
    if v_company.cash_balance < v_charge then
      raise exception 'There is not enough cash to fund this research level.';
    end if;
    update public.player_companies
    set cash_balance = cash_balance - v_charge,
        research_level = research_level + 1,
        updated_at = now()
    where id = v_company.id;
    update public.company_products
    set quality = least(100, quality + 5), updated_at = now()
    where company_id = v_company.id;

  elsif p_action = 'open_location' then
    v_charge := 75000 + greatest(0, v_company.location_count - 1) * 35000;
    if v_company.cash_balance < v_charge then
      raise exception 'There is not enough cash to open another location.';
    end if;
    if v_company.location_count >= 50 then
      raise exception 'Your business has reached the location limit.';
    end if;
    update public.player_companies
    set cash_balance = cash_balance - v_charge,
        location_count = location_count + 1,
        updated_at = now()
    where id = v_company.id;
    insert into public.company_locations(company_id, location_name, monthly_rent)
    values (v_company.id, 'Location ' || (v_company.location_count + 1)::text, v_company.monthly_rent);

  elsif p_action = 'add_product' then
    v_name := coalesce(nullif(trim(p_payload->>'productName'), ''), 'New product');
    v_price := (p_payload->>'price')::numeric;
    v_cost := (p_payload->>'unitCost')::numeric;
    if v_price < 1 or v_price > 100000 or v_cost < 0.01 or v_cost >= v_price or v_cost > 50000 then
      raise exception 'Enter a valid selling price and a lower unit cost.';
    end if;
    if (select count(*) from public.company_products where company_id = v_company.id) >= 25 then
      raise exception 'Your business has reached the product limit.';
    end if;
    v_charge := 250 * v_cost;
    if v_company.cash_balance < v_charge then
      raise exception 'There is not enough cash to prepare the first product inventory batch.';
    end if;
    update public.player_companies
    set cash_balance = cash_balance - v_charge,
        season_expenses = season_expenses + v_charge,
        season_profit = season_profit - v_charge,
        updated_at = now()
    where id = v_company.id;
    insert into public.company_products
      (company_id, product_name, selling_price, unit_cost, inventory_units, quality, is_primary)
    values (v_company.id, left(v_name,48), v_price, v_cost, 250, 50, false);

  else
    raise exception 'Unknown company decision.';
  end if;

  return jsonb_build_object('success', true, 'action', p_action);
end;
$$;

revoke all on function public.apply_company_decision(text, jsonb) from public, anon;
grant execute on function public.apply_company_decision(text, jsonb) to authenticated;

-- The persistent simulation is run by Postgres Cron, even when all players are offline.
create or replace function private.run_world_tick()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := clock_timestamp();
  v_last timestamptz;
  v_season date;
  v_old_season date;
  v_elapsed numeric;
  v_month_seconds numeric;
begin
  select last_tick_at, season_key
  into v_last, v_old_season
  from public.world_state
  where id = true
  for update;

  v_season := date_trunc('month', v_now)::date;
  v_month_seconds := extract(epoch from (
    date_trunc('month', v_now) + interval '1 month' - date_trunc('month', v_now)
  ));

  if v_old_season is distinct from v_season then
    update public.player_companies
    set cash_balance = 250000,
        season_revenue = 0,
        season_expenses = 0,
        season_profit = 0,
        taxes_paid = 0,
        company_value = 250000,
        market_share = 0.1,
        satisfaction = 75,
        employee_count = 5,
        location_count = 1,
        marketing_budget = 5000,
        monthly_salary = 4200,
        monthly_rent = 3000,
        product_price = 49,
        research_level = 0,
        loan_balance = 0,
        season_key = v_season,
        updated_at = v_now;

    delete from public.company_products p
    using public.player_companies c
    where p.company_id = c.id and p.is_primary = false;

    update public.company_products
    set product_name = 'Core product',
        selling_price = 49,
        unit_cost = 17,
        inventory_units = 1200,
        quality = 50,
        is_primary = true,
        updated_at = v_now;

    delete from public.company_staff;
    insert into public.company_staff(company_id, role_name, employee_count, monthly_salary)
    select id, 'General team', 5, 4200 from public.player_companies;

    delete from public.company_locations;
    insert into public.company_locations(company_id, location_name, monthly_rent)
    select id, 'Head office', 3000 from public.player_companies;

    update public.ai_competitors
    set cash_balance = 250000,
        season_revenue = 0,
        season_expenses = 0,
        season_profit = 0,
        company_value = 250000,
        market_share = 0.1,
        employee_count = 5,
        satisfaction = 75;

    delete from public.leaderboard_entries;
    update public.world_state
    set season_key = v_season, last_tick_at = v_now, updated_at = v_now
    where id = true;
    return;
  end if;

  v_elapsed := greatest(0, extract(epoch from (v_now - v_last)));
  if v_elapsed <= 0 then
    return;
  end if;

  with base_economics as (
    select
      c.id,
      (58000
        * greatest(0.45, least(1.25, 1.25 - coalesce(avg(p.selling_price),49) / 80))
        * (1 + c.marketing_budget / 50000)
        * (0.75 + coalesce(avg(p.quality),50) / 200)
        * (0.75 + c.satisfaction / 300.0)
        * (1 + greatest(0,c.location_count - 1) * 0.55)
        * (1 + c.research_level * 0.035)
        * greatest(0.65, least(1.5, 0.65 + c.employee_count / 14.0))
      )::numeric as month_revenue,
      (
        c.employee_count * c.monthly_salary
        + c.location_count * c.monthly_rent
        + c.marketing_budget
        + (58000
          * greatest(0.45, least(1.25, 1.25 - coalesce(avg(p.selling_price),49) / 80))
          * (1 + c.marketing_budget / 50000)
          * (0.75 + coalesce(avg(p.quality),50) / 200)
          * (0.75 + c.satisfaction / 300.0)
          * (1 + greatest(0,c.location_count - 1) * 0.55)
          * (1 + c.research_level * 0.035)
          * greatest(0.65, least(1.5, 0.65 + c.employee_count / 14.0))
        ) * coalesce(avg(p.unit_cost / greatest(p.selling_price,1)),0.35)
        + c.loan_balance * 0.012
      )::numeric as pre_tax_expenses
    from public.player_companies c
    left join public.company_products p on p.company_id = c.id
    group by c.id
  ),
  economics as (
    select id, month_revenue, pre_tax_expenses,
      greatest(0, month_revenue - pre_tax_expenses) * 0.12 as month_tax,
      pre_tax_expenses + greatest(0, month_revenue - pre_tax_expenses) * 0.12 as month_expenses
    from base_economics
  )
  update public.player_companies c
  set cash_balance = greatest(-999999999, c.cash_balance + ((e.month_revenue - e.month_expenses) * v_elapsed / v_month_seconds)),
      season_revenue = c.season_revenue + (e.month_revenue * v_elapsed / v_month_seconds),
      season_expenses = c.season_expenses + (e.month_expenses * v_elapsed / v_month_seconds),
      season_profit = c.season_profit + ((e.month_revenue - e.month_expenses) * v_elapsed / v_month_seconds),
      taxes_paid = c.taxes_paid + (e.month_tax * v_elapsed / v_month_seconds),
      company_value = greatest(0, c.cash_balance + ((e.month_revenue - e.month_expenses) * v_elapsed / v_month_seconds) + greatest(0,e.month_revenue-e.month_expenses)*5 + c.research_level*6500),
      market_share = greatest(0.1, least(35, c.market_share + case when e.month_revenue > e.month_expenses then 0.000000008 else -0.000000006 end * v_elapsed)),
      satisfaction = greatest(25, least(99, c.satisfaction + round(case when e.month_revenue > e.month_expenses then 0.0000005 else -0.00000065 end * v_elapsed)::integer)),
      updated_at = v_now
  from economics e
  where c.id = e.id;

  update public.company_products p
  set inventory_units = greatest(0, p.inventory_units - floor(
        (e.month_revenue / greatest(p.selling_price,1)) * 0.15 * v_elapsed / v_month_seconds
      )::integer),
      updated_at = v_now
  from (
    select c.id, (58000 * greatest(0.45, least(1.25, 1.25 - coalesce(avg(cp.selling_price),49)/80))
      * (1 + c.marketing_budget/50000)
      * (0.75 + coalesce(avg(cp.quality),50)/200)
      * (0.75 + c.satisfaction/300.0)
      * (1 + greatest(0,c.location_count-1)*0.55)
      * (1 + c.research_level*0.035)
      * greatest(0.65, least(1.5,0.65+c.employee_count/14.0)))::numeric as month_revenue
    from public.player_companies c
    left join public.company_products cp on cp.company_id=c.id
    group by c.id
  ) e
  where p.company_id=e.id;

  with ai_economics as (
    select a.id,
      (45000 + mod(abs(hashtext(a.company_name)::bigint),50000))::numeric as month_revenue,
      (0.72 + mod(abs(hashtext(a.company_name)::bigint),13)/100.0)::numeric as cost_ratio
    from public.ai_competitors a
  )
  update public.ai_competitors a
  set season_revenue = a.season_revenue + (e.month_revenue * v_elapsed / v_month_seconds),
      season_expenses = a.season_expenses + ((e.month_revenue * e.cost_ratio + 21000 + greatest(0,e.month_revenue*(1-e.cost_ratio)-21000)*0.12) * v_elapsed / v_month_seconds),
      season_profit = a.season_profit + ((e.month_revenue * (1-e.cost_ratio) - 21000 - greatest(0,e.month_revenue*(1-e.cost_ratio)-21000)*0.12) * v_elapsed / v_month_seconds),
      cash_balance = a.cash_balance + ((e.month_revenue * (1-e.cost_ratio) - 21000 - greatest(0,e.month_revenue*(1-e.cost_ratio)-21000)*0.12) * v_elapsed / v_month_seconds),
      company_value = greatest(0, a.cash_balance + ((e.month_revenue * (1-e.cost_ratio) - 21000 - greatest(0,e.month_revenue*(1-e.cost_ratio)-21000)*0.12) * v_elapsed / v_month_seconds) + greatest(0,e.month_revenue*(1-e.cost_ratio)-21000)*5),
      market_share = greatest(0.1, least(30, a.market_share + (case when e.cost_ratio < 0.82 then 0.000000008 else -0.000000006 end)*v_elapsed)),
      satisfaction = greatest(25, least(99, a.satisfaction + round(case when e.cost_ratio < 0.82 then 0.0000005 else -0.00000065 end*v_elapsed)::integer))
  from ai_economics e
  where a.id=e.id;

  -- Calculate each company's share from its sales in the common market.
  with sales as (
    select id, season_revenue as sales, 'player'::text as company_type
    from public.player_companies
    union all
    select id, season_revenue as sales, 'ai'::text as company_type
    from public.ai_competitors
  ),
  market_total as (
    select greatest(1, sum(sales)) as total_sales from sales
  ),
  shares as (
    select sales.id, sales.company_type,
      round((100 * sales.sales / market_total.total_sales)::numeric, 3) as share
    from sales cross join market_total
  )
  update public.player_companies p
  set market_share = shares.share
  from shares
  where shares.company_type = 'player' and p.id = shares.id;

  with sales as (
    select id, season_revenue as sales, 'player'::text as company_type
    from public.player_companies
    union all
    select id, season_revenue as sales, 'ai'::text as company_type
    from public.ai_competitors
  ),
  market_total as (
    select greatest(1, sum(sales)) as total_sales from sales
  ),
  shares as (
    select sales.id, sales.company_type,
      round((100 * sales.sales / market_total.total_sales)::numeric, 3) as share
    from sales cross join market_total
  )
  update public.ai_competitors a
  set market_share = shares.share
  from shares
  where shares.company_type = 'ai' and a.id = shares.id;

  insert into public.leaderboard_entries
    (owner_id, company_name, industry, season_key, overall_score, company_value, season_profit, market_share, updated_at)
  select
    c.owner_id,
    c.company_name,
    c.industry,
    v_season,
    round(
      (ln(greatest(c.company_value,0)+1)/ln(10)*180)
      + case when c.season_revenue > 0 then c.season_profit/c.season_revenue*1300 else 0 end
      + c.market_share*42
      + c.satisfaction*3
    )::bigint,
    c.company_value,
    c.season_profit,
    c.market_share,
    v_now
  from public.player_companies c
  on conflict(owner_id,season_key) do update
  set company_name=excluded.company_name,
      industry=excluded.industry,
      overall_score=excluded.overall_score,
      company_value=excluded.company_value,
      season_profit=excluded.season_profit,
      market_share=excluded.market_share,
      updated_at=excluded.updated_at;

  update public.world_state
  set last_tick_at=v_now, updated_at=v_now
  where id=true;
end;
$$;

-- Schedule one server tick every minute. This job continues when all players are offline.
do $$
declare
  v_job_id bigint;
begin
  for v_job_id in select jobid from cron.job where jobname='buizzness-world-tick'
  loop
    perform cron.unschedule(v_job_id);
  end loop;

  perform cron.schedule(
    'buizzness-world-tick',
    '* * * * *',
    'select private.run_world_tick();'
  );
end;
$$;

-- The private tick function is not exposed through the Supabase Data API.
revoke all on function private.run_world_tick() from public, anon, authenticated;
revoke all on function private.prepare_new_company() from public, anon, authenticated;
revoke all on function private.initialize_company() from public, anon, authenticated;
