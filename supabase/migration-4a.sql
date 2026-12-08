-- Stage 4A migration. The only database change in this stage: one new column on tasks.
-- Run this alone if you prefer a minimal change, or run the full schema.sql (it includes this line).
-- It never drops or changes existing data.
alter table public.tasks add column if not exists completed_at timestamptz;
