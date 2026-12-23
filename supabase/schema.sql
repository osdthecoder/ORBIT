-- ORBIT database schema (Stage 5B: adds voice notes). Run in Supabase: SQL Editor > New query > paste > Run.
-- Safe to run again: it only adds what is missing and refreshes the security policies.
-- Every table has owner-only Row Level Security and no access for the anon role.
-- No foreign keys between tables on purpose: the app syncs offline changes in any order,
-- and a foreign key would reject a child record that arrives before its parent.

create table if not exists public.notes (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null default '',
  body text not null default '',
  category text not null default 'Personal',
  tags text[] not null default '{}',
  pinned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- Stage 7B: richer notes (checklists, pictures, favourites, archive)
alter table public.notes add column if not exists favorite boolean not null default false;
alter table public.notes add column if not exists archived boolean not null default false;
alter table public.notes add column if not exists checklist jsonb not null default '[]';
alter table public.notes add column if not exists images jsonb not null default '[]';

create table if not exists public.tasks (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null default '',
  priority text not null default 'medium' check (priority in ('low','medium','high')),
  category text not null default 'Personal',
  due_date date,
  done boolean not null default false,
  subtasks jsonb not null default '[]',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
-- Stage 3B: tasks can belong to a goal
alter table public.tasks add column if not exists goal_id uuid;
-- Stage 4A: when a task was completed (powers Insights)
alter table public.tasks add column if not exists completed_at timestamptz;

-- Stage 7C: repeating tasks, your own order, and history (a finished repeat is saved as a done copy)
alter table public.tasks add column if not exists repeat text not null default 'none';
alter table public.tasks drop constraint if exists tasks_repeat_check;
alter table public.tasks add constraint tasks_repeat_check check (repeat in ('none','daily','weekdays','weekly','monthly'));
alter table public.tasks add column if not exists position integer not null default 0;
alter table public.tasks add column if not exists source_id uuid;

create table if not exists public.events (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null default '',
  description text not null default '',
  category text not null default 'Personal',
  start_date date not null,
  start_time text,
  end_date date,
  end_time text,
  task_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.goals (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null default '',
  description text not null default '',
  start_date date,
  target_date date,
  status text not null default 'active' check (status in ('active','completed','archived')),
  progress_mode text not null default 'milestones' check (progress_mode in ('milestones','manual')),
  manual_progress integer not null default 0 check (manual_progress between 0 and 100),
  progress_snapshot integer check (progress_snapshot between 0 and 100),
  completed_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.milestones (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  goal_id uuid not null,
  title text not null default '',
  done boolean not null default false,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.habits (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null default '',
  identity text not null default '',
  cue text not null default '',
  place_time text not null default '',
  tiny_version text not null default '',
  reward text not null default '',
  days integer[] not null default '{0,1,2,3,4,5,6}',
  start_date date not null,
  target_days integer not null default 21 check (target_days in (21, 66)),
  status text not null default 'active' check (status in ('active','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- One row per habit per day. The app derives the id from habit + date so a day is never stored twice.
create table if not exists public.habit_logs (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  habit_id uuid not null,
  date date not null,
  done boolean not null default true,
  tiny boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- A person's motivating photo and words. The photo is a small JPEG stored as text (resized on the phone).
create table if not exists public.motivations (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null default '',
  message text not null default '',
  photo text check (photo is null or length(photo) <= 300000),
  goal_id uuid,
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.trackers (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null default '',
  kind text not null default 'number' check (kind in ('number','check')),
  unit text not null default '',
  target numeric check (target is null or target >= 0),
  status text not null default 'active' check (status in ('active','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- One row per tracker per day. The app derives the id from tracker + date so a day is never stored twice.
create table if not exists public.tracker_entries (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tracker_id uuid not null,
  date date not null,
  value numeric not null default 0 check (value >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- Private vault. Everything the app puts in these tables is already encrypted on the phone:
-- the database only ever sees scrambled text. The password and key never leave the phone.
create table if not exists public.vault_meta (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  salt text not null,
  verifier text not null,
  iterations integer not null default 210000,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.vault_items (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('text','image')),
  title_enc text not null default '',
  body_enc text not null default '' check (length(body_enc) <= 700000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- Reminders. The phone schedules the actual notifications; this table keeps them in step across devices.
create table if not exists public.reminders (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null default '',
  note text not null default '',
  due_at timestamptz not null,
  repeat text not null default 'none' check (repeat in ('none','daily','weekly','monthly')),
  snoozed_until timestamptz,
  done boolean not null default false,
  done_at timestamptz,
  last_done_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- Voice notes: short recordings or uploaded audio, stored as text (base64). Keeps syncing simple and private.
create table if not exists public.voice_notes (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null default '',
  mime text not null default 'audio/webm',
  duration_s integer not null default 0,
  size_kb integer not null default 0,
  audio text not null check (length(audio) <= 900000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- Stage 5B: a reminder can carry a voice note; the vault can hold voice notes (encrypted like everything in it)
alter table public.reminders add column if not exists voice_id uuid;
alter table public.vault_items drop constraint if exists vault_items_kind_check;
alter table public.vault_items add constraint vault_items_kind_check check (kind in ('text','image','voice'));

do $$
declare t text;
begin
  foreach t in array array['notes','tasks','events','goals','milestones','habits','habit_logs','motivations','trackers','tracker_entries','vault_meta','vault_items','reminders','voice_notes'] loop
    execute format('create index if not exists %I on public.%I (user_id, updated_at)', t || '_user_updated', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists %I on public.%I', t || '_select_own', t);
    execute format('drop policy if exists %I on public.%I', t || '_insert_own', t);
    execute format('drop policy if exists %I on public.%I', t || '_update_own', t);
    execute format('drop policy if exists %I on public.%I', t || '_delete_own', t);
    execute format('create policy %I on public.%I for select to authenticated using (user_id = auth.uid())', t || '_select_own', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (user_id = auth.uid())', t || '_insert_own', t);
    execute format('create policy %I on public.%I for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())', t || '_update_own', t);
    execute format('create policy %I on public.%I for delete to authenticated using (user_id = auth.uid())', t || '_delete_own', t);
  end loop;
end $$;

-- Check afterwards (optional): every row below should show rowsecurity = true
-- select tablename, rowsecurity from pg_tables where schemaname = 'public' and tablename in ('notes','tasks','events','goals','milestones','habits','habit_logs','motivations','trackers','tracker_entries');
