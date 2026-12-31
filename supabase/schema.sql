-- Ejecutar una sola vez en un proyecto Supabase NUEVO (SQL Editor)
create table profiles(id uuid primary key references auth.users on delete cascade,
  role text not null check(role in('admin','operador')));
create table shelters(id uuid primary key default gen_random_uuid(), name text not null, address text not null,
  lat float8 not null, lng float8 not null, capacity int not null check(capacity>0), occupancy int not null default 0,
  status text not null default 'cerrado' check(status in('abierto','lleno','cerrado')), verified boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  check(occupancy between 0 and capacity));
create table alerts(id uuid primary key default gen_random_uuid(), title text not null, body text not null, source text not null,
  level text not null default 'info' check(level in('info','precaucion','urgente')), active boolean not null default false,
  created_at timestamptz not null default now());
create table citizen_reports(id uuid primary key default gen_random_uuid(), kind text not null check(length(kind)<=40),
  location text not null check(length(location) between 5 and 200), description text not null check(length(description) between 10 and 1000),
  status text not null default 'nuevo' check(status in('nuevo','en_revision','atendido','descartado')),
  created_at timestamptz not null default now());
create table audit_logs(id bigint generated always as identity primary key, user_id uuid, table_name text, action text,
  row_data jsonb, created_at timestamptz not null default now());

create function is_staff() returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from profiles where id=auth.uid()) $$;
create function touch() returns trigger language plpgsql as $$ begin new.updated_at=now(); return new; end $$;
create trigger t_touch before update on shelters for each row execute function touch();
create function audit() returns trigger language plpgsql security definer set search_path=public as $$
begin insert into audit_logs(user_id,table_name,action,row_data) values(auth.uid(),tg_table_name,tg_op,to_jsonb(new)); return new; end $$;
create trigger a_s after insert or update on shelters for each row execute function audit();
create trigger a_a after insert or update on alerts for each row execute function audit();
create trigger a_r after update on citizen_reports for each row execute function audit();

alter table profiles enable row level security;
alter table shelters enable row level security;
alter table alerts enable row level security;
alter table citizen_reports enable row level security;
alter table audit_logs enable row level security;

create policy own on profiles for select using(id=auth.uid());
create policy pub on shelters for select using(verified or is_staff());
create policy ins on shelters for insert with check(is_staff());
create policy upd on shelters for update using(is_staff()) with check(is_staff());
create policy pub on alerts for select using(active or is_staff());
create policy ins on alerts for insert with check(is_staff());
create policy upd on alerts for update using(is_staff()) with check(is_staff());
create policy send on citizen_reports for insert with check(status='nuevo');
create policy rd on citizen_reports for select using(is_staff());
create policy upd on citizen_reports for update using(is_staff()) with check(is_staff());
create policy rd on audit_logs for select using(is_staff());

grant select on profiles, audit_logs to authenticated;
grant select on shelters, alerts to anon, authenticated;
grant insert, update on shelters, alerts to authenticated;
grant insert on citizen_reports to anon, authenticated;
grant select, update on citizen_reports to authenticated;
alter publication supabase_realtime add table shelters, alerts;
