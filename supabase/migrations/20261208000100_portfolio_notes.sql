begin;

create table public.portfolio_notes (
  id uuid primary key,
  created_at timestamptz not null default now(),
  message text not null check (length(btrim(message)) between 1 and 400),
  name text check (length(name) <= 80),
  subject text check (length(subject) <= 120),
  email text check (length(email) <= 254)
);

alter table public.portfolio_notes enable row level security;
revoke all on table public.portfolio_notes from public, anon, authenticated, service_role;
grant insert (id, message, name, subject, email) on public.portfolio_notes to service_role;

commit;
