-- Stage 7C migration: repeating tasks, your own order, history. Run in Supabase: SQL Editor > New query > paste > Run.
-- Safe to run again. It only adds columns to tasks and never touches existing data.
alter table public.tasks add column if not exists repeat text not null default 'none';
alter table public.tasks drop constraint if exists tasks_repeat_check;
alter table public.tasks add constraint tasks_repeat_check check (repeat in ('none','daily','weekdays','weekly','monthly'));
alter table public.tasks add column if not exists position integer not null default 0;
alter table public.tasks add column if not exists source_id uuid;
