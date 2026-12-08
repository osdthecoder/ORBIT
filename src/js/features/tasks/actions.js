// One place that marks a task done or not done, so completion time is always recorded the same way.
export const withDone = (t, done) => ({ ...t, done, completed_at: done ? new Date().toISOString() : null });
export const toggleDone = (taskRepo, t) => taskRepo.save(withDone(t, !t.done));
