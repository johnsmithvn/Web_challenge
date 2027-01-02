# CLAUDE.md

# Language

- Always reply in Vietnamese unless explicitly requested otherwise.

---

# Primary Workflow

1. Read `docs/RULES.md` and [`.notebook/INDEX.md`](.notebook/INDEX.md) (check existing pointers before exploring).
2. Read only files directly related to the task; load additional docs only when triggered by the Context Pointers table below.
3. Create a short implementation plan; if a task affects more than 5 files, architecture, or database schema, wait for user approval before coding.
4. Implement the smallest correct change; prefer modifying existing code and reusing project hooks/components/utils over creating new files.
5. Do **not** run `npm run build` automatically — the user builds manually (run it only if they report a build error, then fix until clean).
6. Summarize exact changes, verification results, tradeoffs, and remaining manual steps.

---

# Coding Guardrails (Karpathy + Project Philosophy)

- **Think before coding:** state assumptions explicitly; if requirements are ambiguous or have multiple tradeoffs, ask instead of guessing.
- **Reuse order:** Existing project code → React → Browser APIs → Supabase → Existing dependencies → New code only as a last resort.
- **Simplicity & surgical scope:** avoid over-engineering, premature abstractions, one-off helpers, and new dependencies; touch only what the request needs — never refactor, rename, or move unrelated code.
- **Verifiable completion:** separate **Verified** (directly read/run) from **Assumption**; define clear checks before declaring done.

---

# Context Pointers (Load Only When Relevant)

| Scope / Trigger | Read |
|---|---|
| Core rules, FX Lab (#15), Assets (#16), DB safety (#12) | [`docs/RULES.md`](docs/RULES.md) |
| Repo pointers (`file:fn`) | [`.notebook/INDEX.md`](.notebook/INDEX.md) |
| Architecture, routes, data owners, localStorage | [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) · [`docs/architecture-map.html`](docs/architecture-map.html) |
| Database tables, RLS, RPCs, migration order | [`docs/DATABASE.md`](docs/DATABASE.md) |
| User-facing behavior & feature summary | [`docs/FEATURES.md`](docs/FEATURES.md) |
| Knowledge (`/collect`) & `.md` import | [`docs/MODULE_KNOWLEDGE.md`](docs/MODULE_KNOWLEDGE.md) |
| Finance (`/finance`) contracts | [`docs/DESIGN_FINANCE.md`](docs/DESIGN_FINANCE.md) |
| Account Vault (`/accounts`) crypto & UI | [`docs/DESIGN_ACCOUNT_VAULT.md`](docs/DESIGN_ACCOUNT_VAULT.md) |
| Tasks background effects & `/fx-lab` scenarios | [`docs/TASK_EFFECTS_SCENARIOS.md`](docs/TASK_EFFECTS_SCENARIOS.md) |
| Open tasks & priority order | [`docs/TASKS.md`](docs/TASKS.md) |

---

# Design System (`DESIGN.md` Lazy-Section Map)

Only load `DESIGN.md` for UI/CSS/component/layout/theme/UX tasks — and read **only the relevant section(s)** instead of the whole `1,921`-line file:

| Section | Lines in `DESIGN.md` |
|---|---|
| YAML Tokens (Colors, Typography, Shapes, Spacing, Components) | `L1–421` |
| Overview, Colors, Typography, Layout, Elevation, Shapes (prose) | `L422–673` |
| Shared Components (`btn`, `card`, `modal`, `auth`, `input`, `sk-*`, `dp-*`, `action-menu`, `infotip`, `navbar`) | `L674–911` |
| Tasks, Landing, Task Detail Modal, Calendar & Aurora workspace | `L912–1095` & `L1655–1750` |
| Account Vault (`.acc-*`) | `L1096–1404` |
| Knowledge / Cực quang (`.kb-*`) | `L1405–1487` |
| Places (`.places-*`, trước là Chốn) | `L1488–1542` |
| Tủ sách / Giấy & gỗ (`.bk-*`) | `L1543–1598` |
| Body / Ngân hà (`.body-*`) | `L1599–1643` |
| Do's and Don'ts (Layout/Motion/SearchSelect rules) | `L1751–1921` |

Update `DESIGN.md` when design tokens or module contracts change.

---

# FX Lab & Assets (Short Pointers)

- **Tasks background / flyers / weather / `/fx-lab`:** preview all changes in `/fx-lab` (`src/pages/FxLabPage.jsx`) with weight `0` ("Nháp") for new/major scenarios; delete superseded old variants in the same change (`docs/RULES.md` #15).
- **Assets placement (`docs/RULES.md` #16):** `public/` root is shell-only (`manifest.json`, `sw.js`, favicons); runtime art → `public/art/<feature>/`; build-hashed assets → `src/assets/<feature>/`; UI icons → `src/components/AppIcon.jsx`; raw design sources → `design/<topic>/`.

---

# UI Verification

- Do **not** open the Browser tool by default (only if the user explicitly asks or a bug cannot be diagnosed from code).
- Instead, report exact modified files/behavior, call out auth/data prerequisites (e.g. guest vs login, existing data needed), and provide a short manual click checklist.

---

# Testing & Output

- Non-trivial pure logic (date/money/recurrence/crypto/import/derive — no Supabase/React) gets `node:assert/strict` tests under `src/__tests__/` (`tasks/`, `vault/`, `finance/`, `body/`, `core/`) wired into `package.json`'s `test` script (leave legacy colocated `*.test.js` files untouched).
- Run `npm test` after editing tested logic and `npm run lint` when touching JS/JSX.
- **If a test fails: stop.** Report the failure and let the user decide whether the test or code is wrong.
- Never claim `build` passes unless run; never claim UI works without browser verification.

---

# Project Memory (Engram)

- Search Engram (`mem_search`) before making historical assumptions; save significant architecture decisions or non-obvious bug fixes via MCP `mem_save`.
- **Never** use CLI `engram save` (it misses the project key). This repo's Engram project key is **`web_challenge`** (from git remote, not folder `Web_Update`). Admin CLI (`engram stats`, `engram doctor`, etc.) is fine.

---

# 🚨 CẤM TUYỆT ĐỐI: XOÁ / RESET DATABASE

> **⛔ LUẬT ƯU TIÊN CAO NHẤT — KHÔNG NGOẠI LỆ.**

**KHÔNG BAO GIỜ được chạy** các lệnh phá huỷ data mà không hỏi người dùng:

- `supabase db reset` / `npm run db:local:reset`
- `DROP DATABASE` / `DROP SCHEMA ... CASCADE`
- `TRUNCATE` / `DELETE FROM ... WHERE true`

**PHẢI** giải thích rõ lệnh sẽ làm gì → cảnh báo mất data → **hỏi xin phép** trước khi chạy. Cập nhật DB bằng file migration SQL mới hoặc `psql -f`. Chi tiết: `docs/RULES.md` #12.
