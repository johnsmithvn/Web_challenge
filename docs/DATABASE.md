# DATABASE.md — Life Hub

**Target:** Supabase PostgreSQL · **Version:** v6.47.0 · **Updated:** 2026-12-23

Runbook cài đặt duy nhất nằm trong [`README.md`](../README.md). File này mô tả trạng thái schema cuối,
không thay thế SQL thật.

## Trạng thái schema cuối

Sau khi chạy đủ baseline và các migration domain, database có **44 bảng public đang hoạt động** *(chưa tính 2 bảng legacy `intentions`, `intention_logs` chỉ còn nếu chưa chạy `data/drop_incubator_tables.sql`)*:

- 12 bảng core
- 10 bảng Finance (9 bảng chính + junction tag `finance_transaction_tags`; `finance_income_rules` & `finance_budgets` đã drop ở v6.22.0)
- 2 bảng Vault
- 12 bảng Body (Thể hình & Sức khỏe)
- 6 bảng Chốn (3 ở v6.38.0, 3 Chuyến đi ở v6.39.0)
- 2 bảng Tủ sách (v6.43.0)

`data/schema_v4.24.0.sql` tự nó chỉ là baseline đã hợp nhất tới v5.0. Nó không phải snapshot độc lập
của toàn bộ v6.2.

```text
auth.users
├─ profiles
│  ├─ user_tasks ── task_collections ── collections ── collection_topics
│  │      │                              ├─ collection_notes
│  │      └─ activity_logs               └─ collection_tags ── tags
│  │      └─ task_tags ────────────────────────────────┘
│  ├─ focus_sessions
│  └─ xp_logs
├─ finance_* ── finance_transaction_tags ── tags
├─ accounts
├─ vault_config
├─ places ── place_sources ··→ collections        (··→ = tham chiếu chéo module, SET NULL)
│     │  └─ place_visits ··→ finance_transactions
│     └─ ··→ user_tasks (plan_task_id)
├─ books ── book_chapters         (collections.book_id ··→ books)
└─ body_*
   ├─ body_custom_exercises
   ├─ body_routines ── body_routine_items
   ├─ body_workout_sessions ── body_workout_sets
   ├─ body_measurements
   ├─ body_profiles
   ├─ body_meal_logs
   ├─ body_saved_meals
   ├─ body_water_logs
   ├─ body_weekly_checkins
   └─ body_exercise_videos
```

## Inventory

### Core — 12 bảng

| Table | Vai trò | Ràng buộc đáng chú ý |
|---|---|---|
| `profiles` | Profile 1:1 với `auth.users` | PK = user id; trigger tạo khi đăng ký |
| `focus_sessions` | Lịch sử Pomodoro | own-row RLS |
| `xp_logs` | Event XP | amount giới hạn; app có thể xóa event khi bỏ hoàn thành Task |
| `user_tasks` | Task cá nhân | priority, recurrence JSON, recurrence parent, completion/timestamps. Thời gian (v6.21.0) = 2 mốc tuỳ chọn: Hạn `due_date` (NULL = task không ngày) + `due_time` (NULL = không giờ) và Bắt đầu `start_date` + `start_time`; CHECK có giờ thì phải có ngày, Bắt đầu không sau Hạn. `started_at` = lúc bắt đầu làm thật (app ghi khi sang Doing lần đầu). `end_time` (v6.17.0) đã xoá ở v6.21.0. `parent_task_id` (v6.19.0) ≠ NULL = **subtask** — chỉ hiện bên trong task cha, app loại khỏi mọi danh sách/lịch; FK composite `(parent_task_id, user_id) → (id, user_id)` (cần UNIQUE `user_tasks_id_user_key`) ép cùng chủ, `ON DELETE CASCADE` (v6.20.0); CHECK không tự trỏ; 1 cấp do app quản lý. `sort_order` (v6.20.0) = thứ tự kéo thả subtask, NULL xếp sau theo `created_at`. `subtasks` JSONB (v6.18.0) **không còn dùng** từ v6.20.0 (checklist cũ) — giữ cột, chưa xoá |
| `collections` | Bài Knowledge (Inbox cũ đã chuyển sang Tasks) | type/status được CHECK (app chỉ ghi `type` note/quote, `status` read); `topic_id` (v6.32.0) FK hai cột `(user_id, topic_id) → collection_topics (user_id, id) ON DELETE SET NULL (topic_id)`; `book_id` (v6.45.0, ghi chép / trích dẫn của Tủ sách; ghi chép = `book_id` + `note` chỉ hiện ở trang sách, Knowledge lọc bỏ ở `useCollections.js:KB_ROWS`) FK hai cột `(book_id, user_id) → books (id, user_id) ON DELETE SET NULL (book_id)`, partial index; updated-at trigger |
| `snippets` | Sổ lệnh Knowledge (v6.36.0): lệnh / code theo việc cần làm | own-row RLS 4 policy; grant chỉ `authenticated`; `group_name`, `tool` là chữ tự do (không bảng nhóm); `copy_count` xếp mục Hay dùng; CHECK độ dài từng cột |
| `collection_topics` | Chủ đề Knowledge (v6.32.0) | own-row RLS; tên duy nhất theo user (không phân biệt hoa thường); trigger tối đa 8 chủ đề/user; `UNIQUE (user_id, id)` làm đích FK |
| `task_collections` | Task ↔ Knowledge M:N | FK hai phía, cascade, RLS hai phía |
| `activity_logs` | Field diff + note của Task | FK `task_id` cascade; chỉ note được update |
| `tags` | Tag dùng chung | unique theo `(user_id, name)` |
| `collection_tags` | Knowledge ↔ Tag | FK/RLS hai phía |
| `task_tags` | Task ↔ Tag | FK/RLS hai phía |
| `collection_notes` | Sub-note của bài Knowledge | FK về collection/user |

### Finance — 10 bảng (sau v6.22.0)

| Table | Vai trò |
|---|---|
| `finance_transactions` | Sổ giao dịch duy nhất; expense/income/saving; liên kết rule/Task/Inbox. Cột `description TEXT` lưu ghi chú tự do nhiều dòng (tách biệt `note` tiêu đề ngắn). Cột `necessity` ràng buộc 2 mức `CHECK (necessity IN ('need', 'want'))` |
| `finance_bills` | Hóa đơn/chi định kỳ. `term_offset` = kỳ đã trả **trước khi dùng app** (user nhập); `term_done` = `term_offset + COUNT(giao dịch)` do trigger tính, client **không** được ghi vào. `note` là ghi chú của quy tắc (số công tơ, ai đứng tên) — **không** sao chép xuống `finance_transactions`. `icon` NULL = suy từ `category_id`. Chu kỳ nhiều tháng nằm ở `rrule.every` (1/2/3/6/12) + `anchor_date` (mốc đếm tháng); ngày trong tháng luôn là `due_day` — ngày cố định thắng ngày bắt đầu |
| `finance_loans` | Khoản vay và kỳ trả (mình đi vay) |
| `finance_lendings` | Cho vay — tiền mình cho người khác mượn. Thu về nhiều lần; số đã thu suy từ `finance_transactions.lending_id`. Giao dịch thu về `excluded` nên không bị tính là thu nhập. `rate` (%/năm) tính lãi theo NGÀY trên gốc còn lại; `forfeited_interest` là TIỀN TUYỆT ĐỐI (lãi mất do đập tiết kiệm trước hạn), cộng vào tổng phải thu và **không** nhân với số ngày. Lãi là số suy ra, không lưu cột nào. `due_history` (JSONB mảng `{ from, to, reason, at }`) giữ các lần bấm *Lùi hẹn* — cập nhật cùng lệnh với `due_on`; đổi `due_on` qua Sửa không ghi vào đây |
| `finance_cards` | Chu kỳ sao kê và thanh toán thẻ. `annual_fee_on` là DATE (không phải ngày-trong-tháng như `statement_day`/`due_day`) vì phí thường niên lặp mỗi năm; NULL = không nhắc |
| `finance_saving_goals` | Quỹ tiết kiệm và chính sách khóa. `is_default` = quỹ **Tích lũy chung** (v6.31.0): nơi gửi không thuộc mục tiêu nào vào đây, app tạo khi lưu nơi gửi đầu tiên chọn "Tích lũy chung"; unique index `finance_goals_one_default` giữ tối đa 1 quỹ mặc định **đang mở** mỗi user |
| `finance_deposits` | Nơi gửi thuộc quỹ (`fund_id NOT NULL` — không có nơi gửi "không quỹ"); đáo hạn suy ra từ kỳ hạn (`term` luôn theo tháng). Tích lũy An Gia (v6.31.0): `initial_amount` (gửi lần đầu X) + `monthly_amount` (góp Y mỗi tháng, ngày góp = ngày gửi) đi cặp, có kỳ hạn; `amount` vẫn là số đang gửi thật, tăng theo mỗi lần góp. Đã góp đủ chưa = `amount` ≥ X + Y × số kỳ đã tới hạn (`anGiaPlan`), không dựa vào giao dịch vì giao dịch quỹ không ghi sổ nào |
| `finance_shortcuts` | Mẫu nhập nhanh, không giữ số tiền cố định. `recent_amounts` (tối đa 3) là các mức đã dùng, hiện thành nút bấm-là-ghi khi mở shortcut. Đã cân nhắc thêm cột `default_amount` để bấm một cái ghi luôn và **bỏ** — xem mục "Đã thử rồi bỏ" trong CHANGELOG |
| `finance_category_overrides` | Nhãn/màu/icon/subcategory tùy biến theo user (11 nhóm chi chính) |
| `finance_transaction_tags` | Giao dịch ↔ Tag |

Đã drop ở v6.22.0 (`migration_v6.22.0_finance_drop_income_budgets.sql`): `finance_income_rules` (Thu định kỳ), `finance_budgets` (Hạn mức) và RPC `finance_receive_income`. Cột `finance_transactions.income_rule_id` vẫn còn nhưng bị CHECK `finance_tx_income_rule_retired` ép NULL; `income_period` giữ làm dấu vết cho giao dịch thu cũ. Không drop hai cột vì Postgres sẽ xóa theo các CHECK nhiều cột dùng chung với hóa đơn/vay/thẻ/quỹ.

Nguyên lý Finance:

1. Không lưu số tổng/balance toàn app.
2. Báo cáo tính lại từ `finance_transactions.occurred_at` theo kỳ.
3. Nghĩa vụ chỉ tạo transaction khi user xác nhận; RPC xử lý write nhiều bảng nguyên khối.
4. Trigger/constraint chặn reference khác owner, kỳ trùng và payload phân nhánh không hợp lệ.
5. Xóa quy tắc **không** xóa giao dịch (v6.9.0): `bill_id`, `income_rule_id`, `loan_id`, `card_id`
   và `source_card_id` là `ON DELETE SET NULL`; cột kỳ đi kèm (`bill_period`, `loan_part`,
   `card_period`…) **ở lại** làm lịch sử — `finance_tx_excluded_scope` soi `loan_part`/`card_period`
   chứ không soi id, nên trả gốc vay và trả sao kê vẫn đứng ngoài tổng chi sau khi quy tắc biến mất.
   Hai ngoại lệ còn chặn xóa: `saving_goal_id` giữ `RESTRICT` (giao dịch `type='saving'` mất quỹ là vô
   nghĩa) và `finance_lendings` — `lending_id` là `SET NULL` nhưng income + `excluded` chỉ hợp lệ khi
   còn `lending_id`, và khoản cho vay không có cột kỳ nào để giữ làm bằng chứng.

Chi tiết sản phẩm: [`DESIGN_FINANCE.md`](DESIGN_FINANCE.md).

### Vault — 2 bảng

| Table | Vai trò | Quyền authenticated |
|---|---|---|
| `accounts` | Một AES-GCM ciphertext cho mỗi item | SELECT/INSERT/UPDATE/DELETE own-row |
| `vault_config` | KDF metadata + DEK đã wrap + Recovery Key metadata, một row/user | SELECT/INSERT/UPDATE own-row |

`accounts` chỉ giữ `id`, `user_id`, `created_at`, `updated_at`, `encrypted_payload`,
`encryption_nonce`, `encryption_version`. Title, template, favorite, note, tag, field, auth method,
recovery code, link và history đều nằm trong encrypted JSON.

`vault_config` giữ PBKDF2 algorithm/salt/iterations, wrapped DEK, wrap nonce, version và các cột khóa
khôi phục khẩn cấp (`recovery_wrapped_key`, `recovery_wrapped_nonce`, `recovery_salt`). Passphrase,
KEK và raw DEK không được lưu. Raw DEK chỉ tồn tại trong memory của phiên unlock.

AES-GCM AAD:

```text
vault-key|v{version}|{user_id}
vault-item|v{version}|{user_id}|{item_id}
```

Migration v6.2 fail-closed nếu `accounts` có row. Nếu config mất nhưng ciphertext còn, app hard-error
thay vì tạo DEK mới. Update/delete item dùng `updated_at` như optimistic revision.

Chi tiết: [`DESIGN_ACCOUNT_VAULT.md`](DESIGN_ACCOUNT_VAULT.md).

### Body (Thể Hình & Sức Khỏe) — 12 bảng

| Table | Vai trò | Ràng buộc đáng chú ý |
|---|---|---|
| `body_custom_exercises` | Thư viện bài tập tự tạo cá nhân | `user_id` sở hữu, `name` không rỗng, mở rộng ngoài 21 bài mặc định |
| `body_routines` | Lộ trình tập luyện cá nhân | Tối đa 1 routine kích hoạt (`is_active = true`) trên mỗi user |
| `body_routine_items` | Khung bài tập theo thứ trong tuần (T2..CN) | Composite FK `(routine_id, user_id)` bảo vệ RLS kép; `weekday BETWEEN 1 AND 7`; `ON DELETE CASCADE` |
| `body_workout_sessions` | Buổi tập thực tế theo ngày | Tối đa 1 phiên đang tập dở (`status = 'in_progress'`) trên mỗi user qua partial unique index `idx_body_sessions_one_in_progress`; `planned_weekday BETWEEN 1 AND 7`; FK `ON DELETE SET NULL (routine_id)` |
| `body_workout_sets` | Chi tiết từng set tập và PR | `set_no` reset theo từng bài; `sequence_order` giữ thứ tự circuit/superset; FK `ON DELETE SET NULL (routine_item_id)` |
| `body_measurements` | Dữ liệu cân đo sinh trắc học | `UNIQUE (user_id, source, external_id)` chống trùng lặp dữ liệu import |
| `body_profiles` | Hồ sơ thể trạng, chiều cao, mục tiêu calo | 1:1 với `auth.users`, dùng tính toán BMI, BMR, TDEE |
| `body_meal_logs` | Nhật ký ăn uống theo 4 bữa | `meal_type IN ('breakfast', 'lunch', 'dinner', 'snack')` |
| `body_saved_meals` | Danh sách món ăn mẫu đã lưu | Pick nhanh vào nhật ký trong 1 chạm |
| `body_water_logs` | Theo dõi lượng nước uống trong ngày | `PRIMARY KEY (user_id, local_date)`, mục tiêu 8 ly (2.000ml) |
| `body_weekly_checkins` | Đánh giá thể trạng và vòng eo theo tuần | `UNIQUE (user_id, week_number, year)` |
| `body_exercise_videos` | Link video thị phạm user tự gắn cho từng bài | `PRIMARY KEY (user_id, exercise_key)` — 1 link/bài; `video_url` chỉ `http(s)://`, ≤ 2048 ký tự; `exercise_key` là key JSON hoặc id bài tự tạo (không FK) |

### Chốn (nơi muốn đến & đã qua) — 6 bảng (v6.38.0 + v6.39.0)

Own-row RLS 4 policy / bảng, grant chỉ `authenticated`. `place_sources` cố ý **không** có CHECK "phải có ít nhất
một trường": `collection_id` bị `SET NULL` khi xoá bài Kiến thức, CHECK đó sẽ chặn luôn việc xoá bài — app tự kiểm
khi lưu (link, tác giả hoặc lời trích).

| Table | Vai trò | Ràng buộc đáng chú ý |
|---|---|---|
| `places` | Một chốn: tên, loại (`food\|cafe\|outing\|travel\|stay\|other`), khu vực, địa chỉ, toạ độ, link Maps, giá/người, giờ mở, món nên thử, hợp với dịp nào, ghi chú | `lat`/`lng` cùng có hoặc cùng NULL; `occasions <@ {friends,date,family,solo}`; `UNIQUE (id, user_id)` làm đích FK hai cột; `plan_task_id` FK `(plan_task_id, user_id) → user_tasks (id, user_id) ON DELETE SET NULL (plan_task_id)`; `archived_at` = Thùng rác. **Không có cột trạng thái**: đã đến = có `place_visits` |
| `place_sources` | Ai giới thiệu (gộp nhiều lần lưu): nền tảng, link, tác giả, lời trích, hoặc bài Kiến thức | FK `(place_id, user_id) → places` cascade; `collection_id → collections ON DELETE SET NULL` + trigger `places_check_refs` kiểm cùng chủ |
| `place_visits` | Mỗi lần thắp đèn: ngày, sao 1–5, quay lại (`yes\|maybe\|no`), món đã gọi / món ngon, số người, cảm nhận, ảnh, chi phí | FK `(place_id, user_id) → places` cascade; `liked_dishes <@ dishes`; `visited_on ≤ hôm nay + 1`; `finance_tx_id → finance_transactions ON DELETE SET NULL` + trigger kiểm cùng chủ |

| `trips` (v6.39.0) | Chuyến đi: tên, tagline, vùng, ngày đi / về, số người, trạng thái (`planning\|booked\|done\|cancelled`), chốn đích, danh sách chuẩn bị, chi phí khác, chấm điểm sau chuyến | `end_date ≥ start_date`; `place_id` FK hai cột → `places` `SET NULL (place_id)`; `prep_task_id` FK hai cột → `user_tasks` `SET NULL (prep_task_id)`; `prep_items` / `extra_costs` jsonb mảng (≤ 60 / ≤ 30); `finance_tx_id` + trigger kiểm cùng chủ. Chuẩn bị: trước khi đẩy nằm ở `prep_items`, đẩy rồi = việc cha + việc con bên Nhiệm vụ, `prep_items` rỗng |
| `trip_options` (v6.39.0) | Lựa chọn tour / cách đi để so cạnh nhau: giá / người, lịch, gồm / chưa gồm, nguồn, ưu / nhược, ghi chú, điểm sau chuyến | FK hai cột → `trips` cascade; `pick` NULL \| `leaning` \| `chosen`, partial unique index mỗi chuyến một cái mỗi loại; nhãn A/B/C suy từ `sort_order` |
| `trip_places` (v6.39.0) | Chốn trong chuyến theo ngày | PK `(trip_id, place_id)`; FK hai cột hai phía cascade; `day_index` 1..60, NULL = chưa xếp |

Không thêm cột nào vào `user_tasks`, `collections`, `finance_transactions`: liên kết nằm hết ở bảng Chốn.

### Tủ sách — 2 bảng (v6.43.0)

Own-row RLS 4 policy / bảng, `REVOKE ALL FROM anon, public`, grant chỉ `authenticated`. Không dùng Supabase
Storage: bìa và hình trong sách là data URL ngay trong cột chữ (công cụ `scripts/books/` nén sẵn).

| Table | Vai trò | Ràng buộc đáng chú ý |
|---|---|---|
| `books` | Một cuốn: tên, tác giả, người dịch, NXB, giới thiệu, review + audio (v6.47.0), bìa, link bản gốc, số mục / số chữ, chỗ đang đọc | `review` ≤ 12 000 ký tự (nhập từ file .md ở trang sách; riêng với `description` để nhập lại file sách không ghi đè), `review_audio` NULL hoặc http(s) ≤ 2000; `cover` NULL hoặc `data:image/(webp\|jpeg\|png);base64,` ≤ 300 000 ký tự; `source_url` http(s) ≤ 2000; `pos_ratio` / `progress` 0–1; `UNIQUE (id, user_id)` làm đích FK hai cột. **Không có cột trạng thái**: Đã đọc = `finished_at`, Đang đọc = `last_read_at`, còn lại Chưa đọc |
| `book_chapters` | Nội dung từng mục (Markdown), theo thứ tự | `UNIQUE (book_id, idx)`; `level` 1 \| 2 (cấp 2 = chương trong một Phần); `body` ≤ 5 000 000 ký tự; FK `(book_id, user_id) → books (id, user_id) ON DELETE CASCADE` |

## View

`tagged_items` hợp nhất ba junction plaintext:

```text
collection_tags → kind=collection
task_tags       → kind=task
finance_transaction_tags → kind=finance
```

View bắt buộc dùng `security_invoker=true` để giữ RLS của bảng dưới. Vault không có branch vì tên tag
nằm trong ciphertext.

## RPC và function

### Auth boundary

- `login_email(text)`
- `username_exists(text)`
- `email_exists(text)`

Ba function này phục vụ lookup trước đăng nhập; quyền execute được cấp có chủ ý. `profiles` vẫn
own-row và không public-select.

### Finance write RPC

- `finance_pay_bill`
- `finance_skip_bill_period`
- `finance_record_loan_payment`
- `finance_pay_card_statement` — từ v6.40.0 nhận trả trước cho kỳ đang mở (kỳ trước đã chốt); xa hơn bị chặn
- `finance_request_saving_withdrawal`
- `finance_move_saving`

Migration còn có helper validate/refresh/cycle và trigger sync progress. Không gọi RPC write trực tiếp
từ UI ngoài data owner `useFinance`.

### Knowledge RPC (v6.32.0)

- `seed_starter_collection_topics(p_user)` — chèn bộ 7 chủ đề khởi đầu, chỉ khi user chưa có chủ đề nào. Nguồn duy
  nhất của bộ khởi đầu.
- `merge_collection_topics(p_from, p_to)` — chuyển bài sang chủ đề đích rồi xoá chủ đề nguồn, một transaction.

Cả hai `SECURITY INVOKER` (RLS giới hạn trong dữ liệu của chính user), chỉ cấp `EXECUTE` cho `authenticated`;
gọi qua `useCollectionTopics`.

### Chốn RPC (v6.38.0)

- `light_place(p_place_id, p_visited_on, p_rating, p_revisit, p_dishes, p_liked_dishes, p_party_size, p_note,
  p_photos, p_spent, p_to_finance, p_category_id, p_subcategory_id, p_necessity)` — thắp đèn: ghi `place_visits` và,
  nếu `p_to_finance`, một giao dịch chi `finance_transactions` (`merchant` = tên chốn) trong **một transaction**; lỗi
  bước nào cũng rollback cả hai. Danh mục + `necessity` do app tính bằng `deriveNecessity` của Finance.
- `choose_trip_option(p_trip_id, p_option_id, p_amount, p_to_finance, p_category_id, p_subcategory_id, p_necessity)`
  (v6.39.0) — chốt một lựa chọn (bỏ chốt / nghiêng về cũ), chuyến `planning` → `booked`, tuỳ chọn ghi giao dịch chi,
  một transaction.
- Trigger function `places_check_refs()` — bài Kiến thức / giao dịch được trỏ tới phải cùng `user_id` (IF lồng nhau
  theo bảng từ v6.38.1; v6.39.0 thêm nhánh `trips`).

`light_place` là `SECURITY INVOKER`, chỉ cấp `EXECUTE` cho `authenticated`; gọi qua `usePlaces`.

## RLS và grants

- Tất cả bảng public user-owned bật RLS.
- Policy cơ bản: `auth.uid() = user_id`; `profiles` dùng `auth.uid() = id`.
- Junction kiểm ownership cả hai đầu, không chỉ entity đang hiển thị.
- `activity_logs`: SELECT/INSERT/DELETE own-row; UPDATE chỉ row note và chỉ cột `note`.
- Finance RPC tự kiểm owner; trigger kiểm các FK/reference chéo domain.
- Vault migration `REVOKE ALL` trước khi cấp đúng verb, tránh ACL mặc định như TRUNCATE/REFERENCES.
- `anon` không được đọc dữ liệu app. Service role chỉ dùng ở server/admin boundary phù hợp.

Schema có đưa `profiles`, `focus_sessions`, `xp_logs` vào publication Realtime, nhưng frontend hiện
không tạo channel/subscription. UI đồng bộ bằng fetch và optimistic state.

## File SQL và thứ tự

### Local

`supabase db reset --local` replay toàn bộ 42 file snapshot timestamp trong `supabase/migrations/` theo thứ tự thời gian (từ `20260802000000_base_v5_0_0.sql` tới `20261223000000_book_notes_v6_45_0.sql`). Xem danh sách đầy đủ trực tiếp trong `supabase/migrations/`.

Từ v5.0.0–v6.15.0 (18 file đầu):

1. `20260802000000_base_v5_0_0.sql`
2. `20260805000000_vault_v5_2_0.sql`
3. `20260808000000_finance_v6_0_0.sql`
4. `20260809000000_vault_encryption_v6_2_0.sql`
5. `20260815000000_finance_bill_note_v6_3_0.sql`
6. `20260815010000_finance_lending_v6_4_0.sql`
7. `20260815020000_finance_bill_icon_v6_5_0.sql`
8. `20260815030000_finance_card_annual_fee_on_v6_6_0.sql`
9. `20260815040000_finance_bill_multi_month_v6_7_0.sql`
10. `20260815050000_finance_bill_term_offset_v6_8_0.sql`
11. `20260816000000_finance_rule_detach_v6_9_0.sql`
12. `20260817000000_finance_lending_forfeited_v6_9_1.sql`
13. `20260818000000_drop_inspirational_quotes_v6_10_0.sql`
14. `20260827000000_finance_taxonomy_v6_11_0.sql`
15. `20260829000000_finance_necessity_two_tiers_v6_12_0.sql`
16. `20260831000000_finance_transaction_description_v6_13_0.sql`
17. `20260831010000_vault_change_passphrase_v6_14_0.sql`
18. `20260831020000_vault_recovery_key_v6_15_0.sql`

Snapshot đã tồn tại là bất biến. Schema change mới phải dùng migration timestamp mới.

### Hosted fresh install / handoff

1. `data/schema_v4.24.0.sql`
2. `data/migration_v5.2.0_vault.sql`
3. `data/migration_v6.0.0_finance.sql`
4. `data/migration_v6.2.0_vault_encryption.sql`
5. `data/migration_v6.3.0_finance_bill_note.sql`
6. `data/migration_v6.4.0_finance_lending.sql`
7. `data/migration_v6.5.0_finance_bill_icon.sql`
8. `data/migration_v6.6.0_finance_card_annual_fee.sql`
9. `data/migration_v6.7.0_finance_bill_multi_month.sql`
10. `data/migration_v6.8.0_finance_bill_term_offset.sql`
11. `data/migration_v6.9.0_finance_rule_detach.sql`
12. `data/migration_v6.9.1_finance_lending_forfeited.sql`
13. `data/migration_v6.10.0_drop_inspirational_quotes.sql`
14. `data/migration_v6.11.0_finance_taxonomy.sql`
15. `data/migration_v6.12.0_finance_necessity_two_tiers.sql`
16. `data/migration_v6.13.0_finance_transaction_description.sql`
17. `data/migration_v6.14.0_vault_change_passphrase.sql`
18. `data/migration_v6.15.0_vault_recovery_key.sql`
19. `supabase/migrations/20261008000000_body_workout_v6_22_0.sql`
20. `supabase/migrations/20261008000001_body_biometrics_v6_22_0.sql`
21. `supabase/migrations/20261008000002_body_nutrition_checkin_v6_22_0.sql`
22. `supabase/migrations/20261009000000_body_exercise_videos_v6_22_0.sql`
23. `supabase/migrations/20261025000000_knowledge_topics_v6_32_0.sql` (cần Postgres 15+)
24. `supabase/migrations/20261105000000_finance_lending_due_history_v6_35_0.sql`
25. `supabase/migrations/20261108000000_knowledge_snippets_v6_36_0.sql`
26. `supabase/migrations/20261119000000_places_v6_38_0.sql` (cần Postgres 15+, sau Tasks v6.19.0 + Finance)
27. `supabase/migrations/20261119005000_places_check_refs_fix_v6_38_1.sql` — vá trigger `places_check_refs` (v6.38.0 lỗi
    42703 khi lưu nguồn / thắp đèn). Bắt buộc nếu đã chạy bước 26.
28. `supabase/migrations/20261119010000_trips_v6_39_0.sql` — Chuyến đi (Chốn giai đoạn 2)
29. `supabase/migrations/20261125000000_finance_card_prepay_v6_40_0.sql` — cho `finance_pay_card_statement` trả trước
    kỳ thẻ đang mở (nút "Trả sớm dư nợ"). Chỉ thay thân hàm, idempotent.
30. `supabase/migrations/20261202000000_finance_work_category_v6_41_0.sql` — thêm nhóm chi `work` (Công việc)
31. `supabase/migrations/20261222000000_books_v6_43_0.sql` — Tủ sách (`books`, `book_chapters`)
32. `supabase/migrations/20261223000000_book_notes_v6_45_0.sql` — `collections.book_id` (mục Ghi chép ở trang sách,
    trích dẫn từ trình đọc). Chạy sau bước 31.
33. `supabase/migrations/20261223010000_book_review_v6_47_0.sql` — `books.review`, `books.review_audio` (thẻ review
    đầu trang sách, audio nghe kèm). Chạy sau bước 31.

Dọn dẹp bảng cũ (tùy chọn):
- `data/drop_incubator_tables.sql` (gỡ bỏ các bảng `intention_*` của phân hệ Ươm mầm đã ngưng phát triển).

Sửa dữ liệu một lần (database đã dùng trước v6.37.0, không cần cho fresh install):
- `data/repair_v6.37.0_kb_tiptap_wikilink.sql` — bài Kiến thức Trực quan bị nút "Liên kết bài viết" cũ cộng
  `Liên quan: [[…]]` vào JSON làm hỏng thân bài; tách JSON gốc, đưa các dòng đó thành đoạn văn. Chỉ sửa `body` +
  `content_format` của dòng mang dấu hiệu lỗi, chạy lại được.

Không chạy `data/migration_v5.0.0_activity_logs_v2.sql` sau baseline fresh vì thay đổi đã nằm trong
baseline. `data/migration_v4.31.0_recurrence_chain.sql` và `data/RUNBOOK.sql` là hồ sơ/upgrade cũ,
không thuộc fresh-install order hiện tại.

**Không chạy lại baseline một mình trên database đã ở v6.x.** Baseline vẫn tạo các bảng Finance legacy
trước khi migration Finance xóa chúng; chạy riêng sẽ làm schema cuối bị drift. Khi cần dựng lại, luôn
dùng toàn bộ ordered chain trong README trên database phù hợp và chỉ khi user chủ động cho phép.

Production Finance/Vault chưa được tài liệu này đánh dấu đã áp dụng. User tự chạy runbook và xác nhận
smoke trước khi đổi trạng thái.

## Reset dữ liệu

`data/reset_user_data.sql` xóa dữ liệu app của **tất cả user**, gồm ciphertext Vault và
`vault_config`, nhưng giữ `auth.users`; profile/XP chỉ xóa khi user tự mở phần tùy chọn. Script được bọc
transaction nhưng vẫn không thể hoàn tác sau commit.

Agent không tự chạy reset, truncate, drop schema/database hoặc delete hàng loạt. Phải giải thích target,
cảnh báo mất dữ liệu và xin phép rõ ràng trước.

## Nguồn sự thật

- Column, CHECK, trigger, policy, grant: đọc SQL theo ordered chain.
- Thứ tự thao tác local/hosted: [`README.md`](../README.md).
- Hành vi UI: [`FEATURES.md`](FEATURES.md).
- Lịch sử bảng/cột đã xóa: [`CHANGELOG.md`](../CHANGELOG.md), không lặp lại trong inventory hiện hành.
