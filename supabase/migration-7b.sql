-- Stage 7B migration: richer notes. Run in Supabase: SQL Editor > New query > paste > Run. Safe to run again.
-- It only adds four columns to notes and never touches existing data.
alter table public.notes add column if not exists favorite boolean not null default false;
alter table public.notes add column if not exists archived boolean not null default false;
alter table public.notes add column if not exists checklist jsonb not null default '[]';
alter table public.notes add column if not exists images jsonb not null default '[]';
