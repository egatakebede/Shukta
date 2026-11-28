-- ==========================================
-- SHUKTA DATABASE SCHEMA & FUNCTIONS
-- ==========================================

-- 1. TABLES
create table public.organizations (
  id bigint primary key generated always as identity,
  name text not null,
  region text,
  capacity text default 'available',
  capacity_updated_at timestamptz default now()
);

create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text,
  role text default 'reporter',
  organization_id bigint references public.organizations(id)
);

create table public.reports (
  id bigint primary key generated always as identity,
  case_code text unique not null,
  user_id uuid references auth.users(id),
  organization_id bigint references public.organizations(id),
  channel text default 'web',
  abuse_type text,
  region text,
  description text,
  contact_method text,
  contact_phone text,
  phone_hash text,
  evidence_url text,
  status text default 'Submitted',
  created_at timestamptz default now()
);

create table public.consents (
  id bigint primary key generated always as identity,
  report_id bigint references public.reports(id) on delete cascade,
  organization_id bigint references public.organizations(id) on delete cascade,
  items_shared jsonb not null,
  agreed_at timestamptz default now(),
  withdrawn_at timestamptz
);

create table public.audit_logs (
  id bigint primary key generated always as identity,
  actor_id uuid references auth.users(id),
  action text not null,
  target_report_id bigint references public.reports(id) on delete cascade,
  created_at timestamptz default now()
);

-- 2. ROW LEVEL SECURITY (RLS)
alter table public.organizations enable row level security;
alter table public.profiles enable row level security;
alter table public.reports enable row level security;
alter table public.consents enable row level security;
alter table public.audit_logs enable row level security;

-- 3. CORE FUNCTIONS (RPCs)
create or replace function get_available_providers()
returns table (id bigint, name text, region text, capacity text) as $$
begin
  return query select o.id, o.name, o.region, o.capacity from public.organizations o where o.capacity in ('available', 'limited');
end;
$$ language plpgsql security definer;

create or replace function reveal_case_contact(p_report_id bigint)
returns text as $$
declare v_phone text; v_user_id uuid;
begin
  v_user_id := auth.uid();
  insert into public.audit_logs (actor_id, action, target_report_id) values (v_user_id, 'REVEALED_PHONE', p_report_id);
  select contact_phone into v_phone from public.reports where id = p_report_id;
  return v_phone;
end;
$$ language plpgsql security definer;
