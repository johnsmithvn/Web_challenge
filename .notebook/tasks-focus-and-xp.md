# Tasks, Focus & XP
> Guest in-memory vs Supabase RLS, subtask hierarchy, and reversible XP events

Entry: `src/hooks/useUserTasks.js:useUserTasks()` (L45-60)
Select query: `TASK_SELECT` joins `task_collections` (`LINK_COLLECTION_FIELDS`) and `task_tags` (`src/hooks/useUserTasks.js` L18-19)
XP & levels: `src/hooks/useXpStore.js:XP_REWARDS` (`task_done: 10`, `focus_session: 15`), `computeLevel()` (L21-40)

Rules & invariants:
- `parent_task_id` != NULL marks a 1-level subtask; excluded from calendar/list views (`docs/DATABASE.md` L58)
- Recurring: at most one next occurrence per task (`recurrence_parent_id`). Retries upsert one fixed id; un-ticking deletes all children (`src/hooks/useUserTasks.js:spawnRecurringTask`, `uncompleteTask`)
- `task_done` XP is reversible: uncompleting a task deletes its deduped XP row (`src/hooks/useXpStore.js` L19-23)
- `activity_logs` writes only after DB mutation succeeds; deleting a task cascades logs (`src/hooks/useUserTasks.js` L35-43)
- Guest mode keeps Tasks/Focus in React memory (reset on reload; never persisted to localStorage) (`docs/RULES.md` §4)

Updated: 2026-12-23
