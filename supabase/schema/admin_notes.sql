create table public.mhl_admin_notes (
  id bigint generated always as identity primary key,
  request_id uuid not null unique,
  body text not null check (length(btrim(body)) between 1 and 3000),
  done boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.mhl_admin_notes enable row level security;
revoke all on public.mhl_admin_notes from public, anon, authenticated;
grant select, insert, update on public.mhl_admin_notes to service_role;
create index mhl_admin_notes_queue_idx on public.mhl_admin_notes (done, id desc);
