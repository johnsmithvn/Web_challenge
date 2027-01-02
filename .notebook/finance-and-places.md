# Finance & Places Data Flows
> Single-owner useFinance client period filtering and Places cross-module links

Finance entry: `src/hooks/useFinance.js:useFinance()` (L23-59)
- Fetches `transactions` from `01/01` of prior year (`dataFrom` L38) + rules/cards/savings once; period filtering runs client-side in `src/utils/financeLogic.js`
- Cross-screen deep link: `nav.go('list', { state: { txId, edit: true } })` → `ListScreen` opens that tx in edit mode (used by Card detail "Giao dịch trên thẻ" list in `RecurringScreen.jsx:CardDetail`)
- Multi-table mutations use Postgres RPCs (e.g. `finance_pay_card_statement` supports paying next open unclosed cycle in `v6.40.0`; `work` expense category added in `v6.41.0`)

Places entry: `src/hooks/usePlaces.js:usePlaces()` (L28-50), `src/hooks/useTrips.js:useTrips()` (L25-45)
- Place visited state derives from `place_visits` existence (no status column) (`docs/DATABASE.md` L154)
- Cross-module FKs stay on Places tables: `places.plan_task_id`, `place_sources.collection_id`, `place_visits.finance_tx_id`, `trips.prep_task_id` (`docs/DATABASE.md` L154-162)
- Trip prep has one source of truth: `trips.prep_items` before push -> `user_tasks` parent + subtasks after push (`docs/DATABASE.md` L158)

Updated: 2026-12-17
