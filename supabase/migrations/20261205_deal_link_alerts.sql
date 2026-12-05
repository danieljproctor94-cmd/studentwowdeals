-- Student Wow Deals: Affiliate Link Health & 404 Alert System
-- Safe to run multiple times in Supabase Dashboard -> SQL Editor

create table if not exists public.deal_link_alerts (
  deal_slug text primary key,
  deal_brand text not null,
  deal_title text not null,
  deal_kind text not null default 'online',
  affiliate_url text not null,
  status text not null check (status in ('broken', 'warning', 'healthy', 'resolved')),
  http_status integer,
  final_url text,
  error_reason text not null default '',
  reported_by text not null default 'admin_scan' check (reported_by in ('admin_scan', 'student_report')),
  report_count integer not null default 0 check (report_count >= 0),
  checked_at timestamptz not null default now(),
  resolved_at timestamptz,
  updated_at timestamptz not null default now()
);

create index if not exists deal_link_alerts_active_idx
  on public.deal_link_alerts (status, checked_at desc)
  where status in ('broken', 'warning');

alter table public.deal_link_alerts enable row level security;

drop policy if exists "Public reads active deal link alerts" on public.deal_link_alerts;
create policy "Public reads active deal link alerts"
  on public.deal_link_alerts
  for select
  to anon
  using (status in ('broken', 'warning'));

drop policy if exists "Authenticated reads active or admin reads all deal link alerts" on public.deal_link_alerts;
create policy "Authenticated reads active or admin reads all deal link alerts"
  on public.deal_link_alerts
  for select
  to authenticated
  using (status in ('broken', 'warning') or (select private.is_admin_user()));

drop policy if exists "Admins insert deal link alerts" on public.deal_link_alerts;
create policy "Admins insert deal link alerts"
  on public.deal_link_alerts
  for insert
  to authenticated
  with check ((select private.is_admin_user()));

drop policy if exists "Admins update deal link alerts" on public.deal_link_alerts;
create policy "Admins update deal link alerts"
  on public.deal_link_alerts
  for update
  to authenticated
  using ((select private.is_admin_user()))
  with check ((select private.is_admin_user()));

drop policy if exists "Admins delete deal link alerts" on public.deal_link_alerts;
create policy "Admins delete deal link alerts"
  on public.deal_link_alerts
  for delete
  to authenticated
  using ((select private.is_admin_user()));

create or replace function public.report_broken_deal_link(
  p_deal_slug text,
  p_deal_brand text,
  p_deal_title text,
  p_deal_kind text,
  p_affiliate_url text,
  p_reason text default 'Reported broken or 404 by student'
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_slug text := lower(trim(coalesce(p_deal_slug, '')));
  v_brand text := left(trim(coalesce(p_deal_brand, '')), 120);
  v_title text := left(trim(coalesce(p_deal_title, '')), 200);
  v_kind text := left(lower(trim(coalesce(p_deal_kind, 'online'))), 24);
  v_url text := left(trim(coalesce(p_affiliate_url, '')), 1000);
  v_reason text := left(trim(coalesce(nullif(p_reason, ''), 'Reported broken or 404 by student')), 240);
begin
  if v_slug = '' or v_brand = '' or v_url = '' then
    raise exception 'Missing required deal link report fields';
  end if;

  if v_url !~* '^https?://' then
    raise exception 'Invalid affiliate URL protocol';
  end if;

  insert into public.deal_link_alerts (
    deal_slug, deal_brand, deal_title, deal_kind, affiliate_url,
    status, http_status, error_reason, reported_by, report_count, checked_at, updated_at
  )
  values (
    v_slug, v_brand, coalesce(nullif(v_title, ''), v_brand), v_kind, v_url,
    'warning', null, v_reason, 'student_report', 1, now(), now()
  )
  on conflict (deal_slug) do update set
    report_count = public.deal_link_alerts.report_count + 1,
    affiliate_url = excluded.affiliate_url,
    status = case
      when public.deal_link_alerts.status = 'broken' then 'broken'
      else 'warning'
    end,
    error_reason = case
      when public.deal_link_alerts.status = 'broken' then public.deal_link_alerts.error_reason
      else excluded.error_reason
    end,
    reported_by = case
      when public.deal_link_alerts.status = 'broken' then public.deal_link_alerts.reported_by
      else 'student_report'
    end,
    resolved_at = null,
    updated_at = now();
end;
$$;

revoke all on function public.report_broken_deal_link(text, text, text, text, text, text) from public;
grant execute on function public.report_broken_deal_link(text, text, text, text, text, text) to anon, authenticated;
