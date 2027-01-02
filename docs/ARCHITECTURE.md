# ARCHITECTURE.md — Life Hub

**Version:** v6.48.0 · **Updated:** 2026-12-23

## Tổng quan

Life Hub là một React SPA. `LandingPage` nằm trong entry chunk; các page còn lại được lazy-load.
Supabase cung cấp Auth, PostgreSQL và RLS. Frontend hiện dùng fetch + optimistic state, không đăng ký
`postgres_changes`; publication Realtime của schema không đồng nghĩa app đang subscribe realtime.

```text
ThemeProvider
└─ ToastProvider
   └─ AuthProvider
      └─ BrowserRouter
         └─ AppShell
            ├─ PageMeta
            ├─ Navbar + QuickCapture   (GlobalAudioPlayer đang tạm ẩn trong App.jsx)
            └─ ErrorBoundary → Suspense → Routes
```

## Cấu trúc repo

```text
src/
├─ App.jsx             route, shell, provider wiring
├─ assets/             tài nguyên đi qua Vite build
├─ pages/              một page theo route (Landing, Tasks, Focus, Collect, Books, Finance, Body, Chon, Accounts, Settings, FxLab)
├─ components/         UI dùng lại; components/finance (màn Finance), components/kb (màn Knowledge), components/books (Tủ sách), components/body (Body), components/places (Places), components/dashboard (Trang chủ)
├─ hooks/              state + Supabase/domain actions
├─ contexts/           Auth, Theme, Toast
├─ utils/              logic thuần: kbDeriveUtils, calendarTimeUtils, lunarUtils, financeLogic, vaultCrypto
├─ data/               JSON tĩnh: taxonomy, template, holiday, UI copy
├─ styles/             CSS theo domain (kb-tokens, sky — nền trời dùng chung, tasks-aurora, tasks-elf...); global.css giữ token chung
├─ extensions/         Tiptap MediaNode
├─ lib/supabase.js     Supabase singleton + graceful disabled mode
└─ __tests__/          self-check node:assert phân theo 5 domain: tasks/, vault/, finance/, body/, core/

api/                   Vercel Functions cho upload/stream Google Drive
data/                  SQL dùng cho fresh install/production handoff
supabase/migrations/   snapshot migration timestamp cho local
public/                gốc: favicon, icon PWA, manifest.json, sw.js (chỉ vỏ app)
├─ art/<tính-năng>/    ảnh app tải lúc chạy (sprite, nền) — RULES #16
└─ fx-experiments/     thí nghiệm của /fx-lab: <tên>.html + <tên>/ (RULES #15)
design/                (khi có) bản gốc / phương án thiết kế, không deploy
docs/                  tài liệu hiện hành (+ architecture-map.html bản đồ kiến trúc Archify)
.notebook/             sổ tay con trỏ file:fn cho coding agent (codenavi)
```

Không đóng đinh số lượng file trong tài liệu: danh sách file thật trong repo là nguồn đúng hơn và
không bị stale khi thêm/xóa component.

## Routes và quyền truy cập

| Path | Page | Load | Data owner | Chế độ dữ liệu |
|---|---|---|---|---|
| `/` | `LandingPage` (logged-in: `HomeDashboard`) | Eager | — (Dashboard đọc từ `useUserTasks`, `useFinance`, `useWorkouts`, `useBiometrics`, `useCollections().fetchStats`) | Public / Guest xem Landing |
| `/tasks` | `TasksPage` | Lazy | `useUserTasks`, `useActivityLog` | List guest in-memory; sync/lịch sử hoàn thành cần login |
| `/focus` | `FocusPage` | Lazy | `useFocusTimer`, `useXpStore` | Guest in-memory hoặc Supabase khi login |
| `/collect` | `CollectPage` | Lazy | `useCollections`, `useCollectionTopics`, `useCollectionNotes`, `useSnippets`, `useTags` | Auth-only |
| `/books`, `/books/:bookId`, `/books/:bookId/read` | `BooksPage` | Lazy | `useBooks`, `useBookPrefs`, `useCollections` (Ghi chép `{ bookId }`, Lưu trích dẫn) | Auth-only; `/books?continue=1` = lối tắt PWA "Đọc tiếp" (mở cuốn đọc gần nhất) |
| `/finance`, `/finance/:screen` | `FinancePage` | Lazy | `useFinance` | Auth-only |
| `/body`, `/body/:screen` | `BodyPage` | Lazy | `useWorkouts`, `useBiometrics`, `useNutrition`, `useExerciseVideo` | Guest in-memory hoặc Supabase khi login |
| `/places`, `/places/:placeId`, `/places/trip/:tripId` | `PlacesPage` | Lazy | `usePlaces`, `useTrips` | Auth-only; `/places?share=1&title=&text=&url=` = đích Chia sẻ Android (`manifest.json` `share_target`) |
| `/accounts` | `AccountsPage` | Lazy | `useAccounts` | Auth-only + Vault unlock |
| `/settings` | `SettingsPage` | Lazy | `useTags`, profile (`AuthContext`) | Auth-only |
| `/fx-lab` | `FxLabPage` | Lazy | — | Sidebar → Khác → FX Lab (mobile: menu Thêm): xem trước hiệu ứng nền trang Nhiệm vụ, không đụng dữ liệu; đổi Kiểu/Ngày-Đêm thật, rời trang trả lại (RULES #15) |
| `/inbox`, `/incubator`, `/tracker`, `/habits`, `/dashboard`, `/journey` | redirect `/tasks` | — | — | Bookmark/route cũ đã gỡ (Inbox gộp vào Nhiệm vụ) |
| `*` | `LandingPage` | — | — | Catch-all |

Finance screen hợp lệ: `overview`, `add`, `list`, `cats`, `recurring`. Ngân sách và Thống kê là view
của `overview`, điều khiển bằng query string.

## Mô hình dữ liệu phía client

Không có một “dual-mode” áp dụng cho mọi hook.

| Nhóm | Khi guest | Khi đăng nhập |
|---|---|---|
| Task list | State in-memory, mất khi reload | `user_tasks` + quan hệ/log/XP trên Supabase |
| Focus + XP | State in-memory | `focus_sessions`, `xp_logs` |
| Knowledge / Tags | Không cho thao tác dữ liệu | Supabase |
| Tủ sách | Không cho thao tác dữ liệu | `books`, `book_chapters` trên Supabase |
| Finance | Không cho thao tác dữ liệu | Supabase |
| Body | State in-memory, mất khi reload | `body_*` trên Supabase |
| Places | Không cho thao tác dữ liệu | `places`, `place_visits`, `trips`… trên Supabase |
| Vault | Không khả dụng | Supabase ciphertext; phải unlock client-side |

Các hook CRUD thường làm optimistic update rồi rollback khi write lỗi. Không áp dụng giả định này cho
mọi thao tác: Finance RPC, Vault CAS và các flow nhiều bảng tuân theo hợp đồng riêng của domain.

## Data flow theo domain

### Task và Không gian Lịch

```text
TasksPage (CalendarToolbar)
  ├─ List View (TaskListSection)
  ├─ Agenda / Day / Week / Month Calendar
  └─ CalendarWidgetPanel (Lịch vạn niên + tiết khí, giờ hoàng đạo, lịch tháng nhỏ, bật/tắt lịch, sự kiện & kỷ niệm)
        ↓
useUserTasks
  ├─ user_tasks
  ├─ task_tags / task_collections
  ├─ activity_logs qua useActivityLog
  └─ xp_logs qua useXpStore
```

- Task lặp chỉ sinh occurrence kế tiếp sau khi occurrence hiện tại hoàn thành.
- `completed_at` do một action tạo và dùng nhất quán cho pending/completed state.
- Activity diff và note gắn FK thật vào `task_id`; xóa Task sẽ cascade log.
- 5 chế độ xem chia sẻ chung state `tasks`, tính toán layout thời gian thực client-side qua `calendarTimeUtils.js` và `lunarUtils.js`.

### Knowledge

```text
CollectPage (view, lọc chủ đề / loại / có liên kết / thẻ / tìm, nhóm theo, bài đang đọc giữ bằng id)
  ├─ SkyBackground calm (nền trời dùng chung với Nhiệm vụ)
  ├─ KBSidebar (tìm, viết bài, kiểu xem, Tiếp lửa, chủ đề)
  ├─ KBOverview (lời chào, Một câu cho hôm nay, Xếp nhanh, Các chủ đề, Gặp lại hôm nay, Gần đây)
  ├─ KBListView / KBGalleryView / KBGraphView / KBCanvasView (chỉ bài thường)
  ├─ KBFireView (Tiếp lửa: lời nhắc = bài type 'quote', tách khỏi thư viện ở CollectPage)
  ├─ KBReaderView (Xung quanh, backlink, mục lục, ghi chú cá nhân)
  ├─ KBEditorView (Markdown / Tiptap, chọn chủ đề + kiểu)
  ├─ KBImportModal (3 tab: nhập .md + cập nhật bài trùng · gắn link Drive hàng loạt · sao lưu .zip), KBShortcutsModal, KBTaskPicker
  └─ KBSnippetsView / KBTrashView / KBTopicModal / KBTopicPicker / KBTagModal / KBLinkModal
        ↓
kbDeriveUtils · kbImportUtils · snippetUtils (pure logic)
        ↓
useCollections / useCollectionTopics / useCollectionNotes / useSnippets / useTags
```

- `collections` là bài Knowledge (Inbox cũ đã chuyển sang Tasks). `topic_id` → `collection_topics` (tối đa 8,
  FK hai cột giữ cùng chủ); `book_id` → `books` (ghi chép / trích dẫn của Tủ sách, FK hai cột, xoá sách = SET NULL).
  `collection_tags` và `task_collections` giữ tag/link M:N. `collection_notes` là ghi chú cá nhân của bài.
- Loại bài (Repo, Video, Bài FB…) suy ra từ URL ở client, không lưu.
- Wiki-links cú pháp `[[Tên trang]]` được phân tích tự động bằng `parseWikiLinks` và `slugifyVi` để dựng mạng lưới liên kết 2 chiều và Backlinks client-side mà không cần cột dữ liệu phụ trợ trên server.
- Chi tiết: [`MODULE_KNOWLEDGE.md`](MODULE_KNOWLEDGE.md).
- Trang chủ (`HomeDashboard`) mở thẳng tab con của màn Định kỳ bằng navigation state
  `navigate('/finance/recurring', { state: { recurringSeg } })`; `FinancePage` chỉ nhận segment nằm trong
  `RECURRING_SEGS`, lạ thì về `out`.
- Trang chủ chỉ đọc qua data owner sẵn có: `useUserTasks` (`getCompletedTasksRange` 14 ngày), `useFinance`,
  `useWorkouts`, `useBiometrics`, `useCollections().fetchStats` (đếm + `created_at`, không kéo nội dung/tag).
  Không gọi `useAccounts`: Vault chưa mở khóa thì không có số liệu để hiện. Mọi phép tính nằm ở
  `utils/dashboardMetrics.js` (thuần, có test).

### Tủ sách

```text
BooksPage (/books thư viện · /books/:bookId trang sách · /books/:bookId/read trình đọc)
  ├─ BookLibrary (khối Đang đọc, kệ Đang đọc dở / Chưa đọc / Đã đọc, xem Kệ hoặc Danh sách, tìm, xếp)
  ├─ BookDetail (dải đầu tràn viền: bìa + thông tin + nút đọc; các khối: BookReview review / giới thiệu + popup Xem thêm
  │    có audio, Mục lục theo Phần → Chương, Quản lý: link bản gốc, nhập review .md, đã đọc, xoá)
  ├─ BookImportModal (nhiều file .md, mỗi file một cuốn; cuốn đã có → thay hết chương qua replaceBookContent, như Ghi đè nội dung)
  └─ BookReader (portal ra <body>): ChapterSource ẩn dựng html một lần / chương
       ├─ BookFlipView "Lật trang": CSS multi-column = trang, tờ lật 3D, kéo / vuốt / phím / cuộn chuột, bìa trước / sau
       ├─ BookScrollView "Cuộn dọc": mỗi lần một chương
       └─ Bản gốc: iframe Google Drive preview (sách scan, 0 chương)
        ↓
bookUtils (pure: parseBook, parseReview, splitChapters, shelfOf, bookProgress, locateProgress, stepView…)
        ↓
useBooks → books (danh sách, không kèm nội dung) / book_chapters (mục lục và từng chương tải khi đọc)
BookNotes → useCollections({ bookId }) → collections có book_id (mục Ghi chép cuối trang sách; /collect bỏ book_id + note: KB_ROWS)
```

- Nội dung sách do `scripts/books/extract.js` (`npm run book:extract`, chạy trên máy bằng devDependencies `pdfjs-dist`
  + `@napi-rs/canvas`, sách scan đọc chữ bằng `tesseract.js` + `@tesseract.js-data/vie`, không ship) tách từ PDF thành
  một file `.md` / cuốn, kiểm lại bằng `parseBook` của app;
  định dạng ghi ở đầu `src/utils/bookUtils.js`. Không dùng Supabase Storage: hình là data URL trong chương, bìa là
  data URL trong `books.cover`; trình đọc đổi data URL sang blob URL trước khi dựng html.
- Kệ suy ra, không có cột trạng thái: `finished_at` → Đã đọc, `last_read_at` → Đang đọc, còn lại Chưa đọc.
- Vị trí đọc = `pos_chapter` + `pos_ratio` (phần chương đã qua), lưu gom 1,5 giây và khi đóng / rời ứng dụng;
  hai kiểu đọc dùng chung nên đổi kiểu không mất chỗ.

### Places

```text
PlacesPage (tab Muốn đến / Đã đến / Thùng rác, lọc, vị trí, /places/:placeId = chi tiết)
  ├─ SkyBackground calm
  ├─ PlaceCard · PlacesMap (Leaflet, tải lười) · PlaceDetail
  ├─ PlaceCaptureSheet (Lưu / Sửa, bản đồ nhỏ) · PlaceVisitSheet (Ghi lần đến)
  ├─ PlacePlanDialog (lazy, mount useUserTasks.addTask chỉ khi mở)
  ├─ TripCard · TripSheet (tab Chuyến đi)
  ├─ TripView (lazy, /places/trip/:tripId): bảng so sánh, TripOptionSheet, TripChooseDialog, AddPlacesSheet,
  │    TripPrep (mount useUserTasks: addTask, addSubtasks, getSubtasks)
  └─ PlacesLayer: lớp nổi render qua portal ra <body> (.places-page có isolation → z-index bị nhốt dưới tab đáy)
        ↓
placeLogic / tripLogic (pure: placeState, filterPlaces, nearbyClusters, parseMapsUrl… / tripEstimate,
  groupTripPlaces, pastTripHint, parseQuote, clean*…)
        ↓
usePlaces → places / place_sources / place_visits, RPC light_place (+ finance_transactions)
useTrips  → trips / trip_options / trip_places, RPC choose_trip_option (+ finance_transactions)
useCollections (fetchLinkOptions, addItem cho "Viết thành bài")
```

- Đã đến = có `place_visits` (không có cột trạng thái). Liên kết sang module khác chỉ nằm ở bảng Places
  (`places.plan_task_id`, `place_sources.collection_id`, `place_visits.finance_tx_id`).
- Đánh dấu đã đến có chi phí thì ghi hai bảng trong RPC `light_place` (SECURITY INVOKER) — không optimistic. Danh mục + necessity
  tính ở client: `place-kinds.json` chọn nhóm / danh mục con, ghép tuỳ chỉnh của user bằng
  `financeLogic.mergeCategoryOverrides` (cùng hàm `useFinance` dùng) trên dữ liệu `usePlaces.fetchCategoryOverrides` —
  một lần đọc chỉ bảng `finance_category_overrides`, không mount `useFinance` (kéo cả giao dịch / hoá đơn / thẻ).
- Chuẩn bị của chuyến: một nguồn sự thật mỗi lúc — trước khi đẩy là `trips.prep_items`, đẩy rồi là việc cha + việc
  con bên Nhiệm vụ (`trips.prep_task_id`), `prep_items` rỗng.
- Bản đồ: ô CARTO Voyager (dữ liệu OpenStreetMap) tải trực tiếp từ `basemaps.cartocdn.com` kèm key `VITE_CARTO_KEY`
  (thiếu / sai key vẫn trả 200 nhưng là ô trắng in "API KEY REQUIRED"; CARTO thấy vùng đang xem; không dùng
  `tile.openstreetmap.org` vì DNS một số mạng chặn cả tên miền openstreetmap.org); vị trí người dùng chỉ nằm trong
  state, không lưu.

### Finance

`useFinance` là data owner duy nhất cho module và fetch state nhiều bảng một lần. UI lọc/tính báo cáo
phía client bằng `financeLogic`; RPC database xử lý các write nguyên khối như trả hóa đơn, nhận thu,
trả vay/thẻ và chuyển tiền tiết kiệm. Không có balance tổng lưu sẵn.

### Vault

```text
Supabase Auth
  → load vault_config only
  → Cách 1 (Mật khẩu chính): Passphrase + PBKDF2 derive KEK → unwrap DEK
  → Cách 2 (Khóa khôi phục): Recovery Key 24 từ / base64 + PBKDF2 → unwrap DEK
  → Đổi mật khẩu: unwrap DEK → derive KEK mới → re-wrap DEK → UPDATE vault_config
  → DEK giải mã accounts ciphertext bằng AES-GCM trong browser memory
```

- Một item = một encrypted JSON; Supabase không đọc được nội dung user nhập.
- Epoch/sequence guard chặn response cũ đưa plaintext trở lại sau lock, sign-out hoặc đổi user.
- Update/delete so `updated_at`; zero-row là conflict, không ghi đè bản mới hơn.
- Logo/icon item là data URI PNG 48×48 lưu trong encrypted payload; không dùng external favicon service để tránh rò rỉ danh sách dịch vụ.
- Hỗ trợ đổi Master Passphrase (re-wrap DEK) và tạo Emergency Recovery Key khẩn cấp.

Chi tiết mật mã: [`DESIGN_ACCOUNT_VAULT.md`](DESIGN_ACCOUNT_VAULT.md).

### Media

`UrlInputPopover`/Tiptap gửi multipart cùng Supabase access token tới `api/upload.js`. Function xác
thực user, upload vào thư mục Drive được cấu hình và trả URL. `api/stream.js` xác minh file thuộc
`DRIVE_FOLDER_ID`, lấy token readonly và proxy Range/seek. `?meta=1` chỉ trả `{ mimeType, streamable }`
(không nội dung, không giới hạn folder — ngoài folder service account chỉ thấy file chia sẻ bằng link) để
`MediaPreview` chọn trình phát audio / video hoặc iframe Drive. Hai function dùng rate limit in-memory theo
instance; đây không phải quota phân tán toàn hệ thống.

## Browser storage đang dùng

### `localStorage`

| Key | Nội dung |
|---|---|
| `vl_theme` | light/dark preference |
| `vl_reduce_motion` | cài đặt Giảm chuyển động (`1`/`0`, mặc định tắt) — `ThemeContext` gắn `data-reduce-motion` lên `<html>` |
| `vl_onboarded` | đã đóng onboarding |
| `vl_focus_settings` | thời lượng Focus/break |
| `vl_xp_store` | dữ liệu XP legacy chỉ để migrate rồi xóa |
| `vl_xp_migrated` | cờ migration XP theo user |
| `kb_editor_mode` | Markdown/Tiptap visual preference |
| `kb_canvas_nodes`, `kb_canvas_edges` | vị trí node / cạnh của Canvas Knowledge |
| `vl_kb_recent` | id 10 bài Knowledge mở gần nhất (khối "Mở gần đây") |
| `vl_kb_search` | cách tìm của ô tìm Knowledge `{ searchIn, match }` (Tìm trong · Gần đúng / Chính xác) |
| `vl_kb_snippet_closed` | tên các nhóm đang thu gọn ở Sổ lệnh Knowledge |
| `vl_books` | tuỳ chọn Tủ sách `{view, sort, mode, theme, size}`: kiểu xem kệ / danh sách, cách xếp, kiểu đọc lật trang / cuộn, nền giấy, cỡ chữ (`useBookPrefs`) |
| `lh_usd_rate`, `lh_auto_k` | preference nhập/đổi tiền |
| `lh_finance_saving_as_expense` | preference báo cáo Finance |
| `lh_fin_hidden_seed_shortcuts` | shortcut mẫu đã ẩn ở màn Nhập nhanh |
| `lh_custom_anniversaries` | danh sách ngày kỷ niệm cá nhân người dùng tự thêm (Lịch / Tasks) |
| `lh_cal_filters` | trạng thái bật/tắt các danh mục ngày lễ trên Lịch |
| `vl_dv_side_closed` | `1` = đã thu gọn cột phải (Chưa xếp giờ + giờ hoàng đạo) ở tab Ngày, desktop |
| `body_custom_exercise_videos` | link video bài tập Body legacy — chỉ đọc để chuyển lên bảng `body_exercise_videos` rồi xóa (`useExerciseVideo`), không ghi mới |

### `sessionStorage`

| Key | Nội dung |
|---|---|
| `lh_finance_period` | kỳ Finance đang xem |
| `lh_chunk_reload` | mốc lần tự tải lại gần nhất khi chunk cũ chết sau deploy (chống loop) |

Các prefix cũ được giữ để không làm mất preference. Key mới nên dùng `vl_`, nhưng không rename key
đang tồn tại chỉ để đẹp convention. Không key nào được chứa Vault passphrase, KEK, DEK hoặc decrypted
Vault item.

## Supabase và security boundary

- Mọi bảng user-owned bật RLS; junction kiểm ownership cả entity lẫn tag/đích liên kết.
- `profiles` chỉ đọc/sửa row chính mình. Ba RPC Auth (`login_email`, `username_exists`, `email_exists`)
  là boundary có chủ ý cho lookup trước đăng nhập.
- `tagged_items` dùng `security_invoker=true`; Vault tag không tham gia view vì nằm trong ciphertext.
- `vault_config` cấp SELECT/INSERT/UPDATE cho authenticated; UPDATE chỉ cho phép cập nhật KDF/wrap metadata khi đổi mật khẩu hoặc lưu recovery key.
- Component thường nhận props và gọi hook, nhưng repo có boundary component gọi trực tiếp Auth/profile,
  media upload hoặc query nhỏ. Không mở rộng ngoại lệ nếu logic đã có data owner phù hợp.

Schema và thứ tự cài đặt: [`DATABASE.md`](DATABASE.md) và [`README.md`](../README.md).

## Error, loading và performance

- `React.lazy` + `Suspense` tách page chunk; `ErrorBoundary` giữ lỗi render không biến thành trang trắng.
- Hook phải phân biệt loading/empty/error và không commit response của user/session cũ.
- Retry/loop luôn có giới hạn. Không thêm retry nếu operation không idempotent hoặc không có cách phân
  biệt write đã thành công.
- Static content lặp lại nằm trong `src/data`; logic nghiệp vụ có edge case nằm trong pure util và có
  self-check nhỏ.

## Quyết định hiện tại

- Production database không được tự động push/link/reset từ agent.
- Snapshot trong `supabase/migrations` là bất biến; schema mới dùng migration timestamp mới.
- `data/schema_v4.24.0.sql` là baseline lịch sử đến v5.0, không phải toàn bộ schema v6.2 đứng riêng.
- Source of truth cho lịch sử là `CHANGELOG.md`; kiến trúc hiện hành không giữ section gạch ngang của
  feature đã xóa.
