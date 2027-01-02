# FEATURES.md — Life Hub

**Version:** v6.48.0 · **Updated:** 2026-12-23

Tài liệu này chỉ mô tả tính năng đang chạy. Feature đã xóa và chi tiết release nằm trong
[`CHANGELOG.md`](../CHANGELOG.md).

## Tổng quan truy cập

| Module | Route | Guest | Đăng nhập |
|---|---|:---:|:---:|
| Landing | `/` | ✅ | ✅ |
| Nhiệm vụ | `/tasks` | List in-memory | Full sync + Lịch 5 chế độ |
| Focus | `/focus` | In-memory | Sync session + XP |
| Knowledge | `/collect` | — | ✅ |
| Tủ sách | `/books`, `/books/:bookId`, `/books/:bookId/read` | — | ✅ |
| Finance | `/finance/:screen?` | — | ✅ |
| Body | `/body/:screen?` | In-memory | Sync Supabase |
| Places | `/places`, `/places/:placeId`, `/places/trip/:tripId` | — | ✅ |
| Vault | `/accounts` | — | Login + Vault unlock |
| Cài đặt | `/settings` | — | ✅ |
| FX Lab | `/fx-lab` | ✅ | ✅ |

## 1. App shell và Auth

**Files:** `src/App.jsx`, `src/contexts/AuthContext.jsx`, `src/components/AuthModal.jsx`,
`src/components/Navbar.jsx`

- Email/password và Google OAuth qua Supabase Auth.
- **Quên mật khẩu & Khôi phục tài khoản:** Hỗ trợ luồng gửi email khôi phục mật khẩu (OTP / reset password link) trực tiếp từ modal đăng nhập.
- Đăng nhập bằng username dùng RPC lookup email; kiểm tra username/email tồn tại cũng đi qua RPC.
- Navbar có sidebar desktop, topbar + bottom tabs mobile, user menu, XP bar và cảnh báo Finance.
- Landing là entry public; page khác lazy-load với `Suspense` và `ErrorBoundary`.
- Quick Capture (nút ＋ nổi, `QuickCapture.jsx`): gõ nhanh một dòng → tạo Task `todo` trong `user_tasks`.
  Ẩn ở các module có nút thêm riêng (Nhiệm vụ, Finance, Body, Knowledge, Vault, Places); khách được mời đăng nhập.
- Thiếu Supabase env sẽ tắt Auth thật. Task list và Focus vẫn dùng được in-memory; các module auth-only
  hiện cổng đăng nhập thay vì giả lập dữ liệu.

### Trang chủ khi đã đăng nhập (`HomeDashboard`, `dashboardAlerts.js`)

- **Cần xử lý ngay:** khoản tài chính quá hạn/đến hạn hôm nay (hóa đơn, sao kê thẻ kể cả nợ kỳ cũ, kỳ vay,
  tất toán gốc, cho vay quá hẹn, sổ tiết kiệm đã đáo hạn) + nhiệm vụ quá hạn. Task đến hạn hôm nay chỉ nằm
  ở card "Nhiệm vụ hôm nay", không lặp lại. Bấm cảnh báo tài chính mở đúng tab con của màn Định kỳ; "Bỏ kỳ"
  hỏi xác nhận trước.
- Chưa tải xong hoặc Finance lỗi thì **không** báo "mọi thứ đúng hạn": hiện trạng thái đang tải, hoặc banner
  lỗi kèm nút Tải lại.
- **Sắp tới hạn:** task/hóa đơn/vay/cho vay còn 1–3 ngày, sao kê và phí thường niên ≤5 ngày, sổ đáo hạn
  ≤14 ngày; bấm được, có số tiền, quá 5 mục thì "Xem thêm". Vượt ngân sách theo danh mục hiện ở widget ngân
  sách (tên danh mục thật), % đã dùng hiện số thật kể cả khi >100%.
- Lời chào, ngày (kèm âm lịch và năm can chi) và lịch tập tự sang ngày mới khi tab mở qua đêm. Buổi tập dở
  chỉ tính trong ngày.
- Khoản có số tiền biết trước (hóa đơn cố định, sao kê thẻ, kỳ vay) có nút **"Đã trả"** ngay trong khối gấp:
  hỏi xác nhận rồi ghi hôm nay, không gắn thẻ nguồn; muốn đổi ngày/số tiền/thẻ thì mở màn Định kỳ.
- **Nhiệm vụ hôm nay:** việc đã xong trong ngày vẫn hiện (gạch ngang, `x/y xong`) và bỏ tick được. Trống thì
  gợi ý tối đa 3 việc có hạn trong 7 ngày tới (hạn gần trước, cùng hạn ưu tiên cao trước) với nút "+ Hôm nay"
  và "Thêm cả N"; thanh tiến độ ẩn khi trống.
- Khối "Cần xử lý ngay" chỉ hiện cột còn mục; cột đã hết thành nhãn xanh ở góc tiêu đề.
- **Dự kiến cuối tháng** = chi cố định đã trả + chi cố định còn đến hạn trong tháng + chi biến đổi ÷ số ngày đã
  qua × số ngày của tháng. Chi cố định = giao dịch `is_fixed` (hóa đơn, lãi vay ghi qua Định kỳ tự đánh dấu);
  khoản cố định nhập tay không đánh dấu vẫn bị coi là biến đổi.
- **Bức tranh nhịp sống** (`dashboardMetrics.js`, chỉ dữ liệu thật — thiếu thì hiện "—"/trạng thái trống):
  biểu đồ chi cộng dồn tháng (bậc thang) so với đường cộng dồn tháng trước + dự kiến cuối tháng, 4 nhóm chi
  nhiều nhất kèm % trong tổng và so cùng kỳ tháng trước (không có hạn mức — module Ngân sách đã gỡ 01/09/2026);
  lịch thanh toán tháng (hóa đơn tới kỳ, sao kê thẻ, kỳ vay, phí thường niên — đã trả/quá hạn/hôm nay/sắp tới
  đọc từ giao dịch); 5 ô module: việc xong 14 ngày + % đúng hạn, chi TB/ngày so tháng trước, cân nặng tới mục
  tiêu, số ghi chú + mới tuần này. Vault mã hóa nên chỉ hiện trạng thái, không đọc số mục khi chưa mở khóa.
- Card Body: trạng thái buổi tập (đang dở có tiến độ set thật / xong / có lịch / nghỉ kèm buổi tới / chưa có
  lộ trình), nhóm cơ Cần nghỉ/Đang hồi/Sẵn sàng theo set đã tập, thanh tuần T2→CN (đã tập/bỏ lỡ/sắp tới).

## 2. Nhiệm vụ (`/tasks`)

**Files:** `src/pages/TasksPage.jsx`, `src/components/TaskListSection.jsx`,
`src/components/TaskDetailModal.jsx`, `src/components/TaskDetailDrawer.jsx`,
`src/components/CalendarToolbar.jsx`, `src/components/CalendarWidgetPanel.jsx`,
`src/components/CalendarAgendaView.jsx`, `src/components/CalendarDayView.jsx`,
`src/components/WeekCalendar.jsx`, `src/components/MonthCalendar.jsx`,
`src/hooks/useUserTasks.js`, `src/hooks/useActivityLog.js`

### Subtask (v6.20.0)
- Subtask là **task đầy đủ chi tiết** (`user_tasks.parent_task_id`): mô tả, Bắt đầu, Hạn, ưu tiên, tag, ghi
  chú, lịch sử — nhưng **chỉ sống bên trong task cha**: không hiện ở Kanban, Danh sách, Lịch, số đếm hay bộ chọn
  task của Finance/Knowledge. Thay checklist JSONB `subtasks` của v6.18.0 (cột cũ không còn dùng).
- **Mặt trước** (thẻ Kanban, hàng Danh sách): badge `☑ 2/4`; mở ra tick trực tiếp, bấm tên → popup Chi tiết
  của subtask.
- **Đang làm (v6.30.0):** nút ▶ trên hàng việc con (thẻ Kanban/Danh sách, ngăn chi tiết) chuyển việc đó sang
  "Đang làm" (không cần đặt giờ; ⏸ = dừng, về Chưa làm). Mỗi task cha chỉ 1 việc con đang làm; task cha còn "Cần làm"
  thì tự sang "Đang làm". Hàng đang làm nổi màu vàng + lên đầu; mặt thẻ (kể cả khi thu gọn) có dòng "● Đang làm: …".
- **Nhắc hạn (v6.30.0):** việc con có giờ hạn hoặc hạn khác task cha hiện chip giờ: quá hạn / trễ giờ đỏ, còn ≤ 60
  phút vàng đậm "còn 25p" (icon nhấp nháy), hôm nay vàng, sắp tới xanh. Việc con cùng hạn task cha, không giờ → không chip.
- **Thứ tự (v6.29.0, v6.30.0):** việc con đang làm lên đầu, **đã xong / bỏ qua tự xuống cuối**; trong mỗi nhóm ưu
  tiên cao trước (Khẩn → Không), cùng mức thì theo kéo thả — áp mọi nơi hiện subtask
  (thẻ Kanban/Danh sách, ngăn chi tiết, popup Chi tiết, hộp việc con ‹ ›, khối giờ tab Ngày). **Kéo thả** bằng tay
  nắm `⠿` trên thẻ Kanban/Danh sách và ngăn chi tiết (chuột + cảm ứng; bàn phím Alt + ↑/↓) chỉ đổi chỗ trong cùng
  nhóm trạng thái + mức ưu tiên: kéo vượt nhóm thì dừng ở đầu/cuối nhóm, vạch thả hiện đúng chỗ sẽ rơi. Muốn đổi nhóm → đổi ưu tiên
  bằng **nút ưu tiên trên từng hàng** (icon màu; chưa đặt thì icon mờ hiện khi rê chuột, cảm ứng luôn hiện mờ).
- **Popup Chi tiết** task cha và form **sửa**: khu Subtask — tick, bấm tên để mở, **kéo thả sắp xếp** (bàn phím:
  Alt + ↑/↓ trên tay nắm), xoá (có xác nhận), Enter ở ô cuối để thêm (hạn = hạn task cha). Mọi thao tác lưu ngay.
- Form **tạo** task: thêm subtask nháp (Enter thêm tiếp), tạo cùng task cha khi bấm Lưu.
- Popup của subtask có chip **↳ Task cha** để quay về. Chỉ 1 cấp (subtask không có subtask).
- Subtask đặt giờ Bắt đầu/Hạn **vẫn được nhắc giờ**. Hoàn thành subtask **không** cộng XP; tick hết không tự hoàn
  thành task cha.
- Xoá task cha → **xoá luôn subtask**. Task cha lặp → kỳ sau mang theo subtask (chưa xong, hạn dời theo, không
  mang chuỗi lặp riêng của subtask).

### Thời gian của task (v6.21.0)
- Form có 1 dòng **Thời gian** mở popover chọn cả 2 mốc: ô Bắt đầu / ô Hạn (ô đang chọn nhận lần bấm lịch, mặc
  định Hạn; đặt Bắt đầu xong tự sang Hạn), lịch tô khoảng giữa, giờ ẩn sau nút **Thêm giờ**.
- 2 mốc, **đều tuỳ chọn** (ngày và giờ trong mỗi mốc cũng tuỳ chọn): **Bắt đầu** (`start_date` + `start_time`) và
  **Hạn** (`due_date` + `due_time`). Không có "kết thúc" riêng — kết thúc = Hạn (khung 9–10h = Bắt đầu 9:00, Hạn
  10:00). Bắt đầu phải trước Hạn; task lặp bắt buộc có Hạn. Không giờ = để trống (không còn "23:59 = Hết ngày").
- Task mới **mặc định không ngày** (form Danh sách, nút thêm Kanban, QuickCapture); tạo từ Lịch thì điền sẵn ngày,
  bấm ô giờ trống trên lưới Ngày/Tuần → Bắt đầu = ô đó, Hạn +1 giờ (kiểu Google Calendar).
- **Lúc bắt đầu làm thật** (`started_at`) do app tự ghi khi task sang Doing **lần đầu** (kéo thẻ, nút nhanh, popup,
  hoặc tạo thẳng vào cột Doing) — không đè Bắt đầu kế hoạch, không theo sang kỳ lặp sau. Thẻ Doing hiện
  `▶ từ 14:05`; popup Chi tiết hiện "Bắt đầu làm" và "mất 2h25p" khi xong.
- Thông báo (PWA service worker, best-effort, cho task chưa xong): "⏱ Đến giờ làm" lúc Bắt đầu (bỏ qua nếu task đã
  ở Doing, không nhắc muộn sau giờ Hạn cùng ngày) và "📌 Nhiệm Vụ Đến Hạn" lúc Hạn — chỉ khi mốc có giờ; mỗi nhắc
  1 lần/ngày.

### Danh sách
- Task **Bỏ qua** (cột Skip của Kanban, `status = 'skip'`) không còn là việc cần làm: không vào Quá hạn/Hôm nay/
  Sắp tới, không đếm, không hiện trên Lịch, không nhắc giờ. Kéo về To Do/Doing để làm lại.
  Bỏ qua một task **lặp lại** = bỏ qua kỳ này: kỳ sau vẫn được sinh (không cộng XP), chuỗi lặp không bị đứt.
- Chia Task chưa xong thành Quá hạn, Hôm nay, Sắp tới và **Không hạn**; sắp theo ngày/giờ/priority.
- Tạo và sửa title, description, Bắt đầu, Hạn, priority, recurrence, tag và liên kết Knowledge.
  Một form dùng chung (`TaskForm`) cho form thêm, sửa tại hàng, popup Chi tiết và modal tạo từ Lịch/Kanban;
  Enter ở ô tiêu đề hoặc `Ctrl + Enter` để lưu.
- Hoàn thành dùng optimistic state; write lỗi rollback cả danh sách đang làm và khối đã hoàn thành.
- Khối Đã hoàn thành lọc theo khoảng ngày với preset; có thể bỏ hoàn thành hoặc xóa.
- Guest có Task in-memory và mất khi reload. Đăng nhập mới sync Supabase, activity log, tag/link và XP.

### Chế độ xem & Workspace Lịch
- **6 chế độ xem** (mặc định `kanban`, nhớ lựa chọn trong `lh_tasks_active_view`):
  - `kanban` (Bảng Kanban): 4 cột To Do · Doing · Done · Skip, kéo thả hoặc nút chuyển cột trên mobile, thu gọn
    cột, bộ lọc thời gian (Tất cả / Hôm nay / 7 ngày / Tuỳ chọn — To Do/Doing/Skip lọc theo ngày hạn, Done theo
    ngày hoàn thành; task không hạn chỉ hiện ở Tất cả, xếp cuối cột), double-click cột hoặc nút "Thêm việc" để
    tạo nhanh (không ngày). Bấm thẻ → ngăn chi tiết **nổi đè** lên bảng (không đẩy các cột co lại; mobile là sheet
    dưới có phủ mờ). Chỉ khi đăng nhập.
  - `list` (Danh sách công việc): Chia việc theo Quá hạn, Hôm nay, Sắp tới; kèm thanh Mini Summary Bar (`Quá hạn | Hôm nay | Sắp tới`).
  - **Menu ⋯ của việc** (thẻ Kanban, hàng Danh sách, thẻ mobile; nút ⋯ hiện khi rê, luôn hiện trên cảm ứng; chuột
    phải vào việc mở cùng menu): Trạng thái › · Ưu tiên › · Đổi hạn… · Dời hạn › (Hôm nay / Ngày mai / Thứ Hai tuần
    sau) · Thêm việc con · Nhân bản (kèm thẻ) · Chép tên việc · Xoá (hỏi lại). Việc đã xong ẩn Đổi / Dời hạn.
    Chuột phải vào **việc con trong ngăn chi tiết** mở cùng menu (không có Thêm việc con; Nhân bản ra việc con cùng cha).
    View **Lịch** (desktop) cũng mở menu này khi chuột phải vào việc — Ngày: khối giờ, thẻ Chưa xếp giờ, việc xong ở hàng
    Cả ngày, việc con trong khối · Tuần: khối giờ, pill Cả ngày · Tháng: pill trong ô · Lịch biểu: hàng việc, hàng Quá
    hạn (không có Thêm việc con — bấm việc để mở ngăn chi tiết).
  - `agenda` (Lịch biểu): Dải ngày 45 ngày quanh ngày chọn, hiển thị cả ngày lễ và task theo timeline dọc.
  - `day` (Lịch Ngày): Lưới 24 giờ với trục thời gian thực (vạch đỏ), gom task cả ngày (All-day) và task có giờ.
    Khối dài (≥ ~1g45) dồn nội dung lên đầu và hiện **việc con** (tick được, bấm tên mở hộp việc con) vừa đủ chiều
    cao khối, thiếu chỗ thì "+N việc con"; dòng trạng thái có tiến độ `☑ 2/4`. Khung "Chưa xếp giờ" (xem hôm nay)
    tách nhóm **Quá hạn** riêng — việc hạn từ hôm trước (kể cả có giờ, ghi "Hôm qua, 15:00"); kéo vào lưới = dời sang hôm nay.
    Thả việc có giờ vào "Cả ngày" / "Chưa xếp giờ" = bỏ giờ, có toast **Hoàn tác**; thả lại đúng chỗ cũ thì không đổi gì.
    Mọi giờ hợp lệ (kể cả 00:00, 23:59) là giờ thật; chỉ giờ trống mới là "không giờ".
  - `week` (Lịch Tuần): 7 cột ngày tương thích cả Chủ Nhật hoặc Thứ Hai khởi đầu, bố trí overlapping task thông minh.
  - `month` (Lịch Tháng): Hiển thị Task pending + completed, song song Dương lịch & Âm lịch Việt Nam, giới hạn chip thông minh và popup chi tiết ngày.
- **Task đã xong trên Lịch** nằm ở ngày kế hoạch (Bắt đầu→Hạn), gạch/đánh dấu ✓ — không nhảy sang ngày bấm
  hoàn thành. Thời điểm hoàn thành (`completed_at`) là lịch sử: xem ở khối "Đã xong" của Danh sách và Kanban.
- Task hiện trên lịch ở **mọi ngày từ Bắt đầu đến Hạn** (chỉ 1 mốc → đúng ngày đó; không ngày → không lên lịch).
  Lưới Ngày/Tuần: Bắt đầu + Hạn cùng ngày, cả hai có giờ → khối thật Bắt đầu→Hạn; ngày Hạn có giờ → mốc ngắn `⏰`;
  ngày Bắt đầu có giờ → mốc ngắn `▶` (không vẽ khối tới nửa đêm); ngày giữa của task nhiều ngày hoặc không giờ →
  hàng "Cả ngày". Chip Cả ngày / Lịch Tháng của task nhiều ngày có `▶` (ngày đầu), `↔` (ngày giữa), `⏰` (ngày Hạn);
  Lịch biểu hiện `▶ 09:00`, `⏰ 17:00` hoặc "↔ Nhiều ngày".
- **Header cố định (Workspace pattern):** `CalendarToolbar` cố định ở đỉnh trang (100dvh workspace, cuộn nội bộ), không bị giật/nhảy layout khi chuyển giữa danh sách và các chế độ lịch.
- **Tạo việc đầy đủ = ngăn chi tiết ở chế độ tạo mới (`TaskDetailDrawer` prop `draft`):** mở từ nút "+ Việc mới"
  trên header desktop, nút "Chi tiết" ở ô thêm nhanh đầu cột Kanban và ở sheet "Việc mới". Chữ đã gõ ("mai 9h !cao
  #UI") điền sẵn tên/hạn/giờ/ưu tiên/nhãn, cột đang thêm thành trạng thái. Đầu ngăn "VIỆC MỚI · <cột>", ẩn Thực tế và
  tab Hoạt động/Ghi chú; sửa trên bản nháp cục bộ, chỉ ghi DB khi bấm "Tạo việc" (`Ctrl/⌘ + Enter`; mờ khi chưa có
  tên). X / Huỷ / `Escape` bỏ bản nháp. Tên trống thì ô tên tự focus.

- **Đổi ngày giờ** (nhãn hạn trên thẻ, ngăn chi tiết, bấm giờ của việc ở Lịch biểu): ô Bắt đầu + Kết thúc (tuỳ
  chọn), lịch có ngày âm; bấm kiểu ClickUp: ngày đầu vào Bắt đầu rồi tự nhảy sang Kết thúc, bấm tiếp là ngày cuối
  (rê chuột xem trước khoảng; bấm trước Bắt đầu = Bắt đầu mới, bấm trùng = Kết thúc cùng ngày, lưu như 1 ngày); nút ◎
  ở chân điền hôm nay vào ô đang chọn; ✕ "Bỏ hạn" xoá hết, ✕ "Bỏ ngày kết thúc" chỉ
  bỏ ngày cuối; "Thêm giờ" mở dòng giờ bắt đầu → kết thúc (1 ngày có cả 2 giờ = khối giờ cùng ngày). Lưu mờ khi
  chưa đổi. Lọc khoảng ngày: 10 khoảng nhanh (Today … This year) + bấm ngày đầu rồi ngày cuối trên lịch.
- Phụ đề hàng điều hướng: Tuần "Bính Ngọ · N việc có giờ, M cả ngày", Tháng "Bính Ngọ · N việc có hạn".

### Bảng Lịch & sự kiện (`CalendarWidgetPanel`)
Desktop nổi bên phải, mobile là sheet; mở bằng nút "Lịch & sự kiện" / bấm ngày ở đầu trang mobile.
- **Tab Lịch vạn niên:** Dương lịch | Âm lịch hôm nay (số lớn, thứ, tháng, pha trăng) + chip Năm/Tháng/Ngày can chi
  và **tiết khí** (`getSolarTerm`); "Hôm nay có" (sự kiện hôm nay) + lối tắt "N việc đến hạn hôm nay →" (mở xem Ngày);
  **giờ hoàng đạo** 12 ô (vàng = giờ tốt, viền = giờ hiện tại) + "Bây giờ: giờ …" / "Giờ tốt kế tiếp: …, còn …";
  **lịch tháng nhỏ** (ngày âm, chấm sự kiện + chấm việc đến hạn; bấm ngày → xem Ngày); **Lịch hiển thị trên bảng**:
  bật/tắt Ngày lễ Việt Nam (`solar`), Âm lịch (`lunar`), Quốc tế (`international`), Nhật Bản (`japan`), Kỷ niệm
  (`custom`), Geek (`fun`) — đồng bộ sang mọi chế độ xem lịch (`lh_cal_holiday_toggles`).
- **Ngày kỷ niệm riêng:** nút + ở dòng Kỷ niệm mở form (tên, Dương/Âm lịch, ngày, tháng, năm tuỳ chọn, biểu tượng);
  tự tính số năm; lưu `localStorage` `lh_custom_anniversaries`; xoá ở tab Sự kiện.
- **Tab Sự kiện · N:** lọc theo lịch (có số đếm), nhóm Hôm nay / 7 ngày tới / Sau đó (90 ngày tới), mỗi sự kiện có
  ngày dương + âm, đếm ngược (≤ 3 ngày tô đỏ), nút "Tạo việc" / "Đã thêm".

### Nền trang & hiệu ứng (kiểu Mặc định / Rừng tiên)
- Nền theo giờ và theme: Mặc định = trời đêm (aurora, Ngân Hà, trăng đúng pha âm lịch có chú Cuội, chòm sao, đom
  đóm) / bình minh–hoàng hôn; Rừng tiên = rừng ngày (cây, suối, nắng, sương mù) / rừng đêm. Tắt hết khi bật Giảm
  chuyển động trong Cài đặt (mặc định tắt, không theo trình duyệt).
- Hình bay ngẫu nhiên qua trời (máy bay, UFO, Hằng Nga… / hươu, rồng, hồ ly, phù thuỷ…) + ban đêm có hiệu ứng thiên
  nhiên chung: sao ước nguyện (bấm trúng → thẻ điều ước), Thợ Săn, cầu vồng trăng, Ngân Hà, sương, lá
  bạc, bồ công anh; thỉnh thoảng nguyệt thực.
- Nút "Ngắm cảnh" / "Ngắm rừng": ẩn giao diện để xem nền.
- Rừng tiên: bấm nấm → "boing!", bấm đom đóm → bay theo chuột, bấm nền → rung cây; sương tan quanh con trỏ; thẻ trễ
  có dây leo, xong có hoa, đang làm có đom đóm; xong việc → tiên bay lên, xong hết việc hôm nay → trái tim đom đóm;
  cây chuỗi ngày góc trái dưới (desktop).

### Detail, lịch sử và XP
- Detail modal cho xem/sửa Task, activity field-diff và note cá nhân. Khu Hoạt động & Ghi chú **thu gọn mặc
  định** (hiện số dòng), bấm để mở.
- **Bài viết** (ngăn chi tiết, cần đăng nhập, việc đã lưu): gắn / bỏ bài Kiến thức qua bộ chọn (tìm không dấu theo
  tên; nhóm Đã gắn / Gợi ý trùng chữ với tên việc / Gần đây; `↑↓` `Enter` `Esc`), bấm thẻ bài mở trang đọc, "Viết bài
  mới cho việc này" mở trình soạn với tên việc và tự gắn khi lưu. Thẻ việc có chip số bài. Gắn / bỏ ghi activity log.
- `activity_logs` gắn `task_id`; xóa Task cascade lịch sử. Note sửa được, field-diff không sửa.
- Hoàn thành qua `completeTask` cộng `+10 XP` có dedup (trừ subtask); bỏ hoàn thành xóa event tương ứng.

**Data:** `user_tasks`, `task_collections`, `task_tags`, `activity_logs`, `xp_logs`.

## 3. Focus và XP (`/focus`)

**Files:** `src/pages/FocusPage.jsx`, `src/components/FocusTimer.jsx`,
`src/hooks/useFocusTimer.js`, `src/hooks/useXpStore.js`

- Pomodoro focus/break, pause/resume/reset và tùy chỉnh thời lượng.
- Lưu session hoàn thành, thống kê phút hôm nay và danh sách session gần đây.
- Guest giữ session/XP trong memory; khi đăng nhập dùng `focus_sessions` và `xp_logs`.
- Session Focus hoàn thành cộng `+15 XP`, dedup theo session id.
- Setting timer nằm ở `vl_focus_settings`; không còn liên kết Habit/Journey.

## 4. Knowledge (`/collect`)

**Files:** `src/pages/CollectPage.jsx`, `src/components/kb/*`, `src/utils/kbDeriveUtils.js`,
`src/utils/kbImportUtils.js`, `src/styles/kb-tokens.css`, `src/hooks/useCollections.js`,
`src/hooks/useCollectionTopics.js`, `src/hooks/useCollectionNotes.js`, `src/hooks/useSnippets.js`

Chi tiết (quy chuẩn phân loại, dữ liệu, từng màn): [`docs/MODULE_KNOWLEDGE.md`](MODULE_KNOWLEDGE.md).

Nơi cất, xem và đọc lại kiến thức. Mỗi mục là một bài viết (Markdown hoặc Visual); media là link ngoài.
Giao diện "Cực quang" trên nền trời đêm dùng chung với Nhiệm vụ (bản yên tĩnh); cột trái gồm tìm, viết bài, kiểu xem, Tiếp lửa, chủ đề.

- **Chủ đề** (tối đa 8, mỗi bài một chủ đề hoặc Chưa xếp; bộ khởi đầu 7 chủ đề): chọn trong trình soạn thảo
  (có gợi ý), đổi ở trang đọc, gán hàng loạt ở Danh sách, quản lý (kéo đổi thứ tự, đổi tên / màu, gộp / xoá) từ "Quản lý" ở cột trái.
- **Loại** tự nhận từ link (Repo, Video, Bài FB, Âm thanh, Bài viết, Ghi chú, Trích dẫn); tiêu đề tự điền từ link khi trống.
- **Tổng quan** (màn mở đầu): lời chào + "Mở bầu trời ↗", **Một câu cho hôm nay** (một lời nhắc của Tiếp lửa, cố định cả
  ngày: bấm để mở, Nghe để mở kèm trình phát), Xếp nhanh bài mới chưa có chủ đề (phím `1`–`8`), thẻ các chủ đề, Gặp lại hôm nay, Gần đây.
- **Danh sách / Gallery / Sơ đồ / Canvas**, lọc theo chủ đề ở cột trái. Danh sách: Bộ lọc (Có liên kết, Có nhiệm vụ, Có ghi chú, Thời gian lưu), thẻ (chỉ thẻ của
  Knowledge); nhóm theo Tháng / Chủ đề; sắp xếp; chọn nhiều (gán chủ đề, xoá). Mỗi bài có menu ⋯ (hoặc chuột phải):
  Sửa, Chuyển chủ đề, Gắn vào việc…, Tạo việc từ bài, Chép [[liên kết]], Xoá. Sơ đồ là "bầu trời": mỗi bài một ngôi sao,
  bài chung một thẻ toả quanh sao-thẻ `#tên` thành chòm.
- **Tìm kiếm** không cần dấu, nhiều từ, trong cả ghi chú và tên chủ đề; `#thẻ`. Đang gõ tìm thì Danh sách có hàng
  **Tìm trong** Tất cả / Tiêu đề / Nội dung / Nguồn (link) · **Gần đúng** (mọi từ, bỏ dấu) / **Chính xác** (đúng cụm,
  đúng dấu, không phân biệt hoa thường); máy nhớ lựa chọn (`vl_kb_search`). `#thẻ` luôn tìm theo tên thẻ.
- **Trang đọc:** mục lục, `[[liên kết]]` + backlink, khung **Xung quanh** (cùng chủ đề / cùng nguồn / lưu gần thời
  điểm), sơ đồ nhỏ, ghi chú cá nhân, chế độ tập trung (`F`). **Nhiệm vụ liên kết**: việc đã gắn kèm trạng thái + hạn
  (bấm mở ngăn việc đó ở Nhiệm vụ; việc xong trước hôm nay chỉ hiện số), "Gắn vào việc" (bộ chọn chung với Nhiệm vụ,
  nhóm Đã gắn / Gợi ý / Đang làm / Cần làm), "Tạo việc từ bài này" (việc Cần làm mang tên bài, gắn sẵn).
- **Sổ lệnh** (kiểu xem thứ 6, `G` `S`): lệnh / đoạn code đặt tên theo việc cần làm. Hàng gọn một dòng có nút Copy, bấm hàng
  mở cả lệnh + ghi chú + cảnh báo; nhóm tự đặt (thu gọn được), chip lọc công cụ, mục Hay dùng (5 lệnh copy nhiều nhất). Ô tìm
  của cột trái tìm trong tên, lệnh, ghi chú; nút ＋ / phím `N` mở form Thêm lệnh ngay trên trang (`Ctrl+Enter` lưu).
- **Thùng rác:** Xoá = bỏ vào thùng rác (hoàn tác bằng toast / `⌘Z`, bài về nguyên vẹn). Mục Thùng rác ở cột trái (chỉ hiện
  khi có bài): Khôi phục, Xoá vĩnh viễn, Dọn sạch. Không có trạng thái đọc.
- **Tiếp lửa** (cột trái, mục Góc riêng; điện thoại: trong viên chủ đề): góc riêng cho lời nhắc ngắn truyền cảm hứng. Mỗi
  lời nhắc là một bài kiểu Trích dẫn (một file `.md`): tiêu đề là câu chính, thẻ tâm trạng `bo-cuoc` / `tri-hoan` / `tu-ti` /
  `lac-loi`, link audio nếu có. Tường thẻ lọc theo tâm trạng và ô tìm; bấm thẻ mở cột đọc (điện thoại: cả màn hình) có audio,
  Sửa, Xoá, **Câu sau**; audio phát như trang đọc bài (link Drive: khung Drive). Lời nhắc không lẫn vào thư viện
  (Danh sách, Gallery, Sơ đồ, Canvas, số bài). Lời nhắc cũng lưu được từ trình đọc Tủ sách (bôi đen → **Lưu trích dẫn**, §4b).
- **Nhập hàng loạt, gắn link & sao lưu (`.md` / `.zip`):** nút **Nhập .md** ở cột trái (`KBImportModal`, `kbImportUtils.js`) hỗ trợ kéo/chọn nhiều file Markdown (kèm tuỳ chọn cập nhật bài trùng tiêu đề: ghi đè nội dung; link và chủ đề chỉ đổi khi file có ghi; thêm thẻ mới, giữ thẻ cũ), tab **Gắn link hàng loạt** dán bảng `Ten file | Link` từ Drive để cập nhật `collections.url` theo tên bài, và tab **Sao lưu (.zip)** xuất toàn bộ kho bài `.md` + `drive-audio-map.csv`.

**Data:** `collections` (+ `topic_id`), `collection_topics`, `collection_notes`, `collection_tags`, `task_collections`, `snippets`.
**Local:** `vl_kb_recent` (Gần đây), `vl_kb_search` (Tìm trong / kiểu khớp), `vl_kb_snippet_closed` (nhóm Sổ lệnh đang thu gọn), `kb_editor_mode`, `kb_canvas_nodes`, `kb_canvas_edges`.

## 4b. Tủ sách (`/books`)

**Files:** `src/pages/BooksPage.jsx`, `src/components/books/*`, `src/hooks/useBooks.js`, `src/hooks/useBookPrefs.js`,
`src/hooks/useCollections.js` (Ghi chép, Lưu trích dẫn), `src/utils/bookUtils.js`, `src/styles/books.css`

Thư viện sách cá nhân, đọc như sách in. Sidebar có mục riêng dưới Knowledge; điện thoại nằm trong menu **Thêm**.

- **Thêm sách:** chọn / kéo thả nhiều file `.md`, mỗi file một cuốn (định dạng ghi ở đầu `bookUtils.js`: front matter
  tên, tác giả, người dịch, NXB, giới thiệu, bìa data URL, link bản gốc; `#` / `##` = mục lục, đề từ, thơ, hình kèm chú
  thích, chú thích cuối trang `[^1]`). Cuốn trùng tên + tác giả với sách đã có thì **thay nội dung** như Ghi đè nội dung
  ở trang sách (nhãn "Thay nội dung"; cuốn đang chỉ có bìa thì "Nạp nội dung"): thay hết chương, cập nhật tên, tác giả,
  giới thiệu, bìa; chỗ đang đọc và Đã đọc về lại đầu sách; review, ghi chép, trích dẫn giữ nguyên, file không ghi link
  bản gốc thì giữ link đang gắn. File không có chương chỉ cập nhật thông tin và bìa; file trùng một file khác trong cùng
  lượt được bỏ chọn sẵn. File do công cụ tách
  sách trên máy tạo từ PDF: `npm run book:extract -- "<thư mục PDF>"` ghi ra `<thư mục>/da-tach/`, sửa tên / tác giả /
  bỏ qua cuốn trùng / gắn ảnh bìa (`"cover": "<file ảnh>"`, cho PDF không có trang bìa) trong `da-tach/books-meta.json`. Font bảng mã ghép AVn… được đổi sang Unicode; sách scan có lớp chữ
  OCR còn tốt thì dùng lớp chữ đó. Sách scan không có lớp chữ, chữ OCR hỏng hoặc bảng mã TCVN3 (.Vn…), VNI: công cụ vẽ
  từng trang rồi đọc chữ tiếng Việt (OCR chạy trên máy); ảnh chụp hai trang sách mở được tách đôi. Bản OCR mất hình /
  bảng trong trang, chữ có thể sai dấu lác đác; tên chương in chữ trang trí đọc không rõ thành "Chương n" / "Phần n".
- **Thư viện:** khối **Đang đọc** (cuốn mở gần nhất, tiến độ, thời gian còn lại, **Đọc tiếp**, thêm 3 cuốn cũng đang
  đọc) và các kệ tự chia **Đang đọc dở / Chưa đọc / Đã đọc**. Xem dạng **Kệ** (bìa đứng trên tấm ván) hoặc **Danh sách**,
  xếp theo Đọc gần đây / Mới thêm / Tên, một ô tìm theo tên, tác giả, người dịch (không phân biệt dấu).
- **Trang một cuốn** (`/books/:bookId`): dải đầu trang tràn viền (nền là bìa làm mờ) với bìa, tác giả, người dịch,
  NXB, độ dài, trạng thái, ngày thêm, nút Đọc tiếp / Bắt đầu đọc / Đọc lại, Đọc từ đầu, Bản gốc; bên dưới là các khối
  bo góc: Review / Giới thiệu, **Mục lục** (khung bo góc, cuộn trong khung) theo Phần → Chương, đánh dấu
  chương đã đọc / đang đọc, bấm để mở đúng chương. Quản lý: link bản gốc (Google Drive), Review đầu trang (Nhập / Thay /
  Tải / Xoá review từ file .md, kéo thả hoặc bấm nút), Ghi đè nội dung (file .md cùng định dạng Thêm sách, kéo thả hoặc
  bấm nút), Đánh dấu đã đọc, Xoá sách (hỏi xác nhận). Khối cuối: Ghi chép.
- **Review đầu trang sách:** khối đầu tiên dưới dải đầu trang hiện review đã nhập, chưa có thì hiện giới thiệu theo file sách
  (Markdown). Bài dài chỉ hiện vài dòng đầu; **Xem thêm** mở popup đọc hết (điện thoại: tấm trượt từ đáy). Review có
  audio thì thanh phát nằm trên cùng popup, vừa đọc vừa nghe. File review: bài .md kiểu Knowledge, dòng `audio:` trong
  front matter là link nghe kèm (file mp3 trên Google Drive, chia sẻ "Bất kỳ ai có đường liên kết"); mục "Bài liên quan"
  được bỏ khi nhập; `notes:` (mỗi câu) thành **Ghi chép** của cuốn, câu đã có thì bỏ qua. **Tải review** xuất lại đúng file đó (sao lưu trước khi xoá sách). "Thêm sách → Cập nhật" không ghi
  đè review.
- **Ghi đè nội dung** (Quản lý): tải file `.md` mới (cùng định dạng Thêm sách) để thay hết chương của cuốn đang có —
  dùng khi tách lại được bản PDF tốt hơn mà không muốn xoá sách (mất review, ghi chép, trích dẫn đã lưu). Hỏi xác nhận
  trước khi ghi đè; chỗ đang đọc và Đã đọc về lại đầu sách vì cấu trúc chương có thể khác hẳn bản cũ. Review, ghi chép,
  trích dẫn (gắn theo cuốn, không theo chương) giữ nguyên. Lỗi giữa chừng → cuốn tạm về 0 chương, thử lại được.
- **Ghi chép** (cuối trang sách): ô viết (Markdown) + các mục mới nhất trên cùng, mỗi mục có ngày, sửa / xoá (xoá = hỏi
  lại rồi xoá hẳn). Ghi chú chỉ hiện ở trang sách, Knowledge không thấy; xoá sách thì ghi chú vẫn giữ, chuyển sang
  Knowledge (Chưa xếp, tiêu đề "Ghi chép · <tên sách>"). Trích dẫn lưu trong trình đọc cũng hiện ở đây và vẫn là lời nhắc
  ở Knowledge → Tiếp lửa (ở đây chỉ xoá = bỏ vào Thùng rác của Knowledge, sửa ở Knowledge). **Viết đúc kết** điền khung Một
  câu tóm cả cuốn / Ý chính / Điều mình áp dụng / Câu đáng nhớ khi ô đang trống; sách đã đọc xong thì ô viết gợi ý đúc kết.
- **Trình đọc** (`/books/:bookId/read`, toàn màn): hai kiểu đọc đổi trong **Cài đặt đọc**:
  - **Lật trang:** máy tính ngang mở hai trang, điện thoại một trang; tờ giấy lật quanh gáy theo tay khi vuốt / kéo,
    hoặc tự lật khi bấm mép trang, phím ← → / Space / PageUp / PageDown, cuộn chuột. Chuột trên chữ là để bôi đen (kéo,
    nhấp đúp, nhấp ba) nên không lật; lật bằng chuột thì kéo / nhấp ở lề hoặc ngoài trang. Dòng đầu trang, số trang, mỗi
    chương bắt đầu trang mới với nhãn "Chương n", tên lớn ở giữa, đề từ in nghiêng lệch phải, chữ cái lớn đầu đoạn.
    Có bìa: mở ở đầu sách thì sách đang gập (bìa trước giữa màn), lật thì bìa mở và sách trượt về giữa; lật qua màn
    cuối thì gập lại, hiện bìa sau. Đọc tiếp giữa chừng mở thẳng trang đang đọc.
  - **Cuộn dọc:** mỗi lần một chương như đọc trên web, cuối chương có Chương trước / Chương sau.
  - Nền Tự động (theo giao diện app) / Giấy / Sepia / Đêm, 8 cỡ chữ. Chạm giữa trang ẩn / hiện thanh trên dưới; thanh
    dưới kéo được để nhảy tới bất kỳ đâu trong cuốn. Hình bấm để xem to, số chú thích bấm để đọc chú thích.
  - Tự nhớ chỗ đang đọc (đổi kiểu đọc hay cỡ chữ vẫn giữ chỗ); đọc tới trang cuối cuốn tự chuyển sang kệ Đã đọc, thanh
    dưới hiện **Hết sách · Viết đúc kết** (đóng sách, mở khung đúc kết ở mục Ghi chép).
  - **Lưu trích dẫn** (cả hai kiểu đọc): bôi đen một đoạn (chuột kéo trên chữ; điện thoại nhấn giữ rồi kéo hai đầu chọn,
    qua gáy hai trang cũng được) → nút **Lưu trích dẫn** hiện dưới đoạn chọn → thành lời nhắc ở Knowledge → **Tiếp
    lửa**: câu chính là đoạn đã chọn (gộp một dòng, bỏ số chú thích, hình), thân bài ghi nguồn "— *Tên sách* · tác giả ·
    chương". Đang có đoạn chọn thì chạm vào trang chỉ bỏ chọn; lật trang hoặc `Esc` cũng bỏ chọn. Trích dẫn cũng hiện ở
    mục Ghi chép của trang sách.
  - **Bản gốc:** sách có link Google Drive mở file gốc ngay trong trình đọc (sách scan: xem hình, bảng mà bản OCR bỏ).
- Nhấn giữ icon app đã cài → **Đọc tiếp** mở thẳng cuốn đọc gần nhất (`/books?continue=1`).

**Data:** `books`, `book_chapters` (mục lục và từng chương chỉ tải khi đọc); Ghi chép và Lưu trích dẫn ghi `collections`
(`type` note / quote, `book_id` = cuốn sách).
**Local:** `vl_books` (kiểu xem, cách xếp, kiểu đọc, nền, cỡ chữ).

## 5. Tags và Cài đặt (`/settings`)

**Files:** `src/pages/SettingsPage.jsx`, `src/hooks/useTags.js`

- Hai tab: **Chung** (giao diện trang Nhiệm vụ, Giảm chuyển động, tag) và **Hồ sơ**.
- Giảm chuyển động: một công tắc cho toàn app (vật bay, hiệu ứng sự kiện, nền động, animation chuyển trang), mặc
  định tắt, lưu trên máy (`vl_reduce_motion`). Không theo `prefers-reduced-motion` của trình duyệt.
- Ô tiền lưu đúng số gõ; chỉ nhân khi có chữ chỉ độ lớn (`50k`, `2 triệu`, `3tr`, `1 củ`).
  Auto-K và tỷ giá USD đã bỏ 2026-10-11 (key localStorage cũ `lh_auto_k`, `lh_usd_rate` không còn đọc).
- Tag manager: tạo, đổi tên/màu, xem usage breakdown và xóa link có xác nhận.
- Tag plaintext dùng cho Knowledge, Task và Finance transaction qua ba junction riêng để giữ FK.
- Vault tag là ngoại lệ: nằm trong ciphertext và chỉ có sau unlock.
- Profile: avatar, username, display name và email.

**Data:** `tags`, `collection_tags`, `task_tags`, `finance_transaction_tags`, `profiles`.

## 6. Finance (`/finance`)

**Files:** `src/pages/FinancePage.jsx`, `src/components/finance/*`, `src/hooks/useFinance.js`,
`src/utils/financeLogic.js`, `src/data/finance-categories.json`

### Điều hướng & Bố cục
- `overview`: Tổng quan + Báo cáo gộp một trang, dùng chung bộ chọn kỳ Tháng/Quý/Năm (cảnh báo, chỉ số, nhịp chi, khoản lớn nhất, quỹ tiết kiệm, rồi các thẻ Báo cáo). `/finance/report` và `?view=stats` chuyển về đây.
- `add`: Nhập nhanh **khoản chi** bằng form hoặc shortcut (gửi/rút quỹ nằm ở `recurring`). Finance chỉ
  theo dõi chi: không có chỗ ghi thu nhập tay; khoản thu chỉ còn lãi cho vay và giao dịch thu cũ.
- `list`: Danh sách giao dịch với thanh Toolbar hợp nhất (`.fin-list__toolbar`), ô tìm kiếm ghim trên Header (tìm không dấu trong ghi chú, mô tả, nơi nhận, tên món, nhóm, danh mục con, nguồn tiền — trong kỳ đang chọn), bộ lọc đa cấp `FilterPop` (nhóm cha, danh mục con, khoảng ngày), xuất CSV.
- `recurring`: **Định kỳ & Quỹ** (hóa đơn, khoản vay, thẻ tín dụng, cho vay và Quỹ tiết kiệm). Giao diện Hub hợp nhất (v6.23) với:
  - Bố cục 2 cột trên Desktop (Timeline danh sách + Panel chi tiết) và Bottom Sheet trượt trên Mobile.
  - 6 ô KPI kiêm bộ lọc: Tất cả / Hóa đơn = còn phải chi tháng này + số kỳ đã xong; Thẻ = sao kê cần trả + % hạn mức đã dùng; Khoản vay = dư nợ gốc + tiến độ kỳ; Quỹ = đang gửi + % mục tiêu; Cho vay = còn phải thu + đã thu.
  - Dải lịch mini trực quan 28–31 ngày hiển thị phân bổ hạn trả trong tháng và ngày hôm nay.
  - Nhóm theo timeline (`Quá hạn` — gồm kỳ lỡ từ tháng trước, `Tuần này`, `Tuần sau`, `Cuối tháng`, `Không có kỳ trong tháng` — gồm hạn rơi sang tháng sau) và nhóm `Đã xong` dạng thu gọn.
  - Mục lưu trữ thu gọn: hóa đơn đang tắt / đã kết thúc, khoản vay đã tất toán, cho vay đã thu xong, sổ đã tất toán — vẫn mở được để sửa, bật lại / mở lại, xem lịch sử, xóa.
  - Panel chi tiết: thanh toán / bỏ kỳ / bỏ đánh dấu (chỉ cho kỳ đã bỏ — hủy một lần trả làm ở màn Giao dịch), khối tiến độ, biểu đồ 6 kỳ gần nhất (hóa đơn, khoản vay, quỹ) kèm trung bình.
  - Panel thẻ tín dụng: mục thu gọn **Giao dịch trên thẻ · N khoản** — các khoản chi quẹt bằng thẻ từ sau ngày chốt kỳ trước
    (kỳ vừa chốt + kỳ đang mở, khoản kỳ mới ghi "· kỳ mới"), mới trước. Bấm một dòng → mở thẳng giao dịch đó ở màn Giao dịch,
    vào luôn form sửa (đổi nguồn tiền khi ghi nhầm thẻ).
  - Hóa đơn đã có kỳ trả/bỏ thì bấm dòng để xổ 3 kỳ gần nhất (ngày trả · Kỳ MM/YYYY · trả bằng gì · số tiền · Đã trả/Bỏ kỳ), dòng chỉ đọc. Mọi chỗ xổ ra ở Finance cùng kiểu nhánh cây (xem DESIGN_FINANCE.md).
  - Quỹ không còn màn riêng: bấm dòng quỹ để xổ các sổ con (ngày đáo hạn, lãi suất, phần kỳ hạn đã trôi). Panel quỹ: Góp tiền / Rút ra (khóa kỳ hạn → yêu cầu chờ 48 giờ), Thêm sổ, Xóa quỹ, lãi khi đáo hạn, lãi bình quân, sổ gần đáo hạn, phân bổ ngân hàng. Panel sổ: Xử lý đáo hạn, Sửa / Xóa sổ (hộp thoại), Mở lại sổ đã tất toán. Lọc Quỹ hiện dải tổng mọi sổ (đang gửi, lãi khi đến hạn, lãi bình quân, để dành tháng này, phân bổ). Cảnh báo sổ đáo hạn ở trang chủ chọn sẵn sổ đó.
  - Thêm / Sửa nguồn chi trong một hộp thoại chung; quỹ tiết kiệm tạo/sửa tại đây gồm cả khóa khi rút (mềm / kỳ hạn + ngày mở / ngoài app) và "tiền còn ở tài khoản thường".
  - Chưa có đổi tháng: mọi kỳ tính theo hôm nay.
- `cats`: Taxonomy chi (11 nhóm chuẩn) / thu và override label/màu/icon/subcategory.

### Hành vi chính
- **Mức độ thiết yếu 2 cấp (2-tier necessity):** Phân loại chi tiêu thành **Thiết yếu** (`need`) và **Linh hoạt / Mong muốn** (`want`).
- **Ghi chú nhiều dòng (`description`):** Cột `description TEXT` cho phép ghi chú tự do nhiều dòng, tách rời tiêu đề ngắn `note`.
- **Drawer Sửa giao dịch 560px:** Mở rộng mượt mà khi chỉnh sửa giao dịch, hỗ trợ nhập *Nơi / người nhận* (`merchant`) và bảng *Chi tiết từng món* (`items`: tên món, số lượng, đơn giá, tự động tính tổng). Phím tắt `Ctrl + Enter` lưu nhanh, `Escape` đóng.
- **Gợi ý tên món** (form Thêm khoản chi + Sửa giao dịch): ô Tên món gợi ý món đã nhập ở các giao dịch đã tải
  (`SearchSelect` dùng chung, gõ để lọc không dấu, món mua nhiều/gần đây lên trước, kèm đơn giá lần gần nhất). Chọn món cũ thì điền luôn đơn giá; gõ tên mới
  vẫn là món mới.
- Hóa đơn fixed/ask, skip period, kỳ trả; khoản vay và thẻ tín dụng.
- **Nhịp chi trong kỳ** (Tổng quan) dùng chung `spendingRhythm` với mọi tổng chi khác; màu theo token
  Nocturne nên đọc được cả sáng lẫn tối.
- **Kỳ cũ chưa trả không biến mất khi sang kỳ mới:** hóa đơn hằng tháng bám kỳ tháng trước (chỉ khi kỳ đó
  từ ngày bắt đầu/ngày tạo trở đi); khoản vay bám kỳ tháng trước theo số kỳ đã ghi (không báo oan dữ liệu
  cũ trả muộn mang nhãn tháng mới, bỏ kỳ trước `opened_at`); thẻ hiện nợ sao kê kỳ trước còn treo — tiền trả
  trừ vào nợ cũ nhất trước.
- Cho vay hiện lãi đơn theo ngày trên gốc còn lại, hỗ trợ tính lãi mất do rút tiết kiệm sớm (`forfeited_interest`).
- **Lùi hẹn cho vay:** nút *Lùi hẹn* cạnh *Ghi khoản họ trả* (khoản chưa thu xong, đã có hẹn): chọn hẹn mới (gợi ý +1 tuần / +2 tuần / +1 tháng tính từ ngày xa hơn giữa hẹn cũ và hôm nay), lý do tùy chọn. Hẹn mới phải sau hẹn cũ; mỗi lần lùi lưu vào `due_history`, dòng *Hẹn trả* ghi “đã lùi N lần” (dòng trong danh sách Hub ghi “đã lùi hẹn N lần” ở dòng phụ và xổ ra được kiểu nhánh cây: mỗi lần lùi là một dòng con chỉ đọc — ngày bấm · “Lùi hẹn sang …” · hẹn cũ, lý do · “+N ngày”, “lần i”), mục xổ *Lịch sử lùi hẹn* liệt kê `cũ → mới · lý do · ngày ghi`. Đổi ngày qua *Sửa* là chữa nhầm, không ghi vết.
- Quỹ tiết kiệm: Quản lý nhiều nơi gửi/sổ ngân hàng, lãi suất bình quân, đáo hạn, lock soft/term/external và yêu cầu rút term chờ 48 giờ. Nơi gửi có 4 loại: Chứng chỉ tiền gửi, Sổ tiết kiệm, Tích lũy linh hoạt, **Tích lũy An Gia** (gửi lần đầu X, góp cố định Y mỗi tháng vào ngày gửi, kỳ hạn theo năm; lãi dự kiến tính theo lịch góp; hub nhắc kỳ góp tháng này, sổ báo "thiếu … tiền góp" khi số đang gửi thấp hơn lịch; panel sổ có Góp tiền điền sẵn số còn thiếu; đáo hạn chỉ rút về). Ô quỹ trong form nơi gửi mặc định **Tích lũy chung** — quỹ riêng, app tự tạo khi cần — không còn lặng lẽ gắn vào quỹ mục tiêu đầu danh sách.
- Sổ đã đáo hạn: nút Xử lý → rút về hoặc gửi lại (chỉ gốc / gốc + lãi). Sổ cũ đóng và vào "Lịch sử sổ đã tất toán" (mở lại được), gửi lại là một dòng sổ mới, lãi thực nhận ghi thành Thu › Lãi tiết kiệm; toast có Hoàn tác.

**Data:** 9 bảng `finance_*` chính + `finance_transaction_tags` (10 bảng Finance). Schema chi tiết ở
[`DATABASE.md`](DATABASE.md), hợp đồng sản phẩm ở [`DESIGN_FINANCE.md`](DESIGN_FINANCE.md).

## 7. Account Vault (`/accounts`)

**Files:** `src/pages/AccountsPage.jsx`, `src/components/AccountDetail.jsx`,
`src/components/AccountAvatar.jsx`, `src/hooks/useAccounts.js`, `src/utils/vaultCrypto.js`,
`src/utils/vaultLogic.js`, `src/data/account-templates.json`

### Mã hóa và khóa
- Mỗi item là một payload JSON mã hóa toàn bộ client-side (`AES-256-GCM`), dùng Master Passphrase (≥ 12 ký tự, `PBKDF2-SHA256` 600.000 vòng) hoặc Emergency Recovery Key 24 từ / base64; DEK chỉ giữ trong memory (tuỳ chọn opt-in lưu tạm có TTL).
- Hỗ trợ đổi Master Passphrase (re-wrap DEK, không mã hóa lại item), Ciphertext Backup / Restore (kể cả khi đang khóa), Plaintext JSON Export, kiểm soát revision qua `updated_at` và icon PNG 48×48 nội bộ.
- Chi tiết kiến trúc mật mã & cutover: [`DESIGN_ACCOUNT_VAULT.md`](DESIGN_ACCOUNT_VAULT.md).

### Sắp xếp và chuỗi phụ thuộc
- **Nhóm theo mục đích** là điều hướng chính (cột trái): mỗi item có một nhóm tối đa 2 cấp
  (`Tài chính/Ngân hàng`), gõ ở chế độ Edit với gợi ý nhóm đã có. Nhóm nằm trong encrypted payload
  như tag; danh sách nhóm suy ra từ item, không có nhóm rỗng. Item chưa có nhóm ở mục Ungrouped.
  Tạo item khi đang mở một nhóm thì item mới vào sẵn nhóm đó. Lọc theo loại là select nhỏ ở đầu
  danh sách; tìm kiếm khớp cả tên nhóm.
- **Depends on this** ở trang chi tiết: những item phụ thuộc vào item đang xem — qua link thật, hoặc
  vì một field của chúng trùng email/SĐT mà item này đại diện (Identity, hoặc item có tiêu đề chính là
  email/SĐT đó) — kèm cấp 2, 3 (Gmail → ngân hàng → thẻ). Có dòng tóm tắt và cảnh báo khi item chỉ
  đăng nhập bằng mật khẩu.
- **Password only:** mục ngay dưới Favourites liệt kê item mà phương thức đăng nhập đang bật duy nhất
  là mật khẩu; danh sách và trang chi tiết cũng gắn cờ vàng cho các item này.
- **Roots (bản đồ gốc định danh):** mục trong cột nhóm. Cột giữa liệt kê các gốc (item có tiêu đề là
  email/SĐT, hoặc Identity) theo số item phụ thuộc; cột phải là bản đồ của gốc đang chọn: dải số liệu,
  CHAIN (đường từ gốc phía trên xuống item đang trỏ — bấm một dòng phụ thuộc để vẽ lại), *Protected by*
  (phương thức đăng nhập + item mà gốc dựa vào) → gốc → *Depends on this* (gom theo field), cảnh báo
  mất gốc thì kéo theo những gì. Mục **Not in vault yet** liệt kê email/SĐT làm giá trị cho ≥2 item mà
  chưa có item riêng; "Add as item" tạo item Account với tiêu đề + Username điền sẵn. Mobile: danh sách
  gốc → bản đồ xếp dọc.
- **Tiêu đề = tên dịch vụ** (VIB, Gmail, Shopee), không phải username. Ô tiêu đề ở chế độ Edit xổ gợi ý:
  tên đã dùng trong vault + danh sách dịch vụ hay dùng (`titlePresets`); chọn một tên khi item chưa có nhóm
  thì nhóm được điền theo. Gõ tên khác vẫn được.
  Quy chuẩn: **một lần đăng nhập = một item**. Hộp thư (Email account) → Gmail / Outlook / iCloud Mail;
  tài khoản Google chính là hộp thư Gmail đó, không tạo thêm item "Google" — Gemini, Google One, Drive… ghi
  vào chính item Gmail. Tài khoản riêng ở công ty khác đăng nhập bằng email (Account) → Microsoft / Apple ID.
- **Bộ nhóm chuẩn (8 nhóm):** Tài chính (Ngân hàng · Ví điện tử · Thẻ · Đầu tư), Email, Công nghệ (Apple ID, Microsoft, GitHub, ChatGPT…), Mạng xã hội, Mua sắm & giải trí, Công việc, Giấy tờ & SĐT, Wi-Fi & thiết bị.
  Chọn ở ô Group cạnh ô loại item (chế độ Edit) và thanh Move to group, nhóm đã dùng đứng trước; Tài chính
  xổ thành Ngân hàng / Thẻ / …; **New group…** để gõ nhóm khác ("/" tạo nhóm con). Item mới không đứng trong nhóm nào
  vào nhóm chuẩn của loại (Thẻ → Tài chính/Thẻ, Email account → Email, Identity → Giấy tờ & SĐT,
  Wi-Fi → Wi-Fi & thiết bị, Server / Database / API key → Công việc).
- **Chuyển nhóm hàng loạt:** nút **Select** ở đầu danh sách → tick nhiều item (hoặc "Select all" theo bộ
  lọc đang xem) → chọn nhóm ở thanh **Move to group** → Move. New group… gõ tên chưa có là tạo nhóm, Ungrouped là
  bỏ nhóm. **+ New group** ở cột nhóm mở thẳng chế độ chọn ở All items, ô gõ tên nhóm mở sẵn.
- **Email account (EML) và Identity làm gốc:** hộp thư nên lưu bằng loại Email account — tiêu đề đặt tự
  do ("Gmail", "Gmail công việc"), địa chỉ ở field Email address; Roots nhận gốc theo field đó. Mỗi số
  điện thoại là một Identity (Phone numbers), dòng phụ ngoài danh sách hiện chính số đó. Item cũ có tiêu
  đề là email/SĐT vẫn là gốc như trước.
- **Hai loại liên kết:** mỗi field *Linked item* là **Sign-in · recovery** (→, mất mục được trỏ tới thì
  mất mục này) hoặc **Money · pays from** (⇒, mục này rút được tiền từ mục được trỏ tới). Chọn ở chế
  độ Edit; chưa chọn thì đoán theo tên field ("Linked bank", "Bank login", "Nguồn tiền"… là tiền). Roots
  và Depends on this chỉ đi theo liên kết đăng nhập; bản đồ gốc thêm **Money reachable** (Email B →
  ZaloPay ⇒ Ngân hàng A · B · C) và chỉ số Money reach. Trang chi tiết của tài khoản có mục **Can move
  money out of this**.
- **Money links:** mục trong cột nhóm (hiện khi có liên kết tiền). Bảng ma trận ví/thẻ × tài khoản,
  dòng cuối đếm số nguồn rút được từ mỗi tài khoản (vàng khi ≥ 2); bấm tên hàng / cột để xem panel:
  rút tiền từ đâu / bị ai rút, đăng nhập bằng gì, cảnh báo. Mobile: bảng → panel.
- **Mobile:** đi sâu từng màn — Vault (danh sách nhóm) → nhóm → chi tiết. Gõ tìm kiếm ở màn Vault là
  tìm toàn vault. Trang chi tiết có thanh Copy username / Copy password ghim đáy; chế độ sửa ghim
  Cancel · Save ở đáy. Nút Đổi mật khẩu Vault nằm cuối màn Vault. Nút tạo nhanh (QuickCapture) không
  hiện ở `/accounts`.

**Data:** `accounts` ciphertext + `vault_config`. Không có guest mode.

## 8. Body — Thể Hình & Sức Khỏe (`/body`)

**Files:** `src/pages/BodyPage.jsx`, `src/components/body/*`, `src/hooks/useWorkouts.js`, `src/hooks/useBiometrics.js`, `src/hooks/useNutrition.js`, `src/hooks/useExerciseVideo.js`, `src/utils/workoutLogic.js`, `src/utils/bodyMetrics.js`

Module quản lý toàn diện thể trạng và rèn luyện thể chất, tuân thủ nguyên tắc tối giản và không ngụy tạo số liệu. Giao diện "Ngân hà" (tối: đêm sao kính mờ; sáng: Bình minh pastel) — xem `DESIGN.md` mục Body (Ngân hà):

- **Điều hướng:** desktop có lời chào + dải tab 7 màn trên header và **nút trạng thái hôm nay** 4 kiểu: Buổi dở (tên buổi, số set đã xong, Tiếp tục) / Bắt đầu buổi tập / Đã tập hôm nay (mờ, không bấm) / Mở lộ trình (ngày nghỉ). Mobile (≤840px): header gồm nút về Life Hub, tiêu đề, nút + theo màn (Cơ thể: thêm cân đo; Tổng quan: ghi nhanh), đổi theme và dải chip 7 màn cuộn ngang — không có bottom nav. Khi đang tập, sidebar Life Hub ẩn để màn tập chiếm trọn chiều ngang.

### Lộ trình & Tập luyện (Core Workout)
- **Lộ trình theo thứ trong tuần (D1):** Gán bài tập cố định theo thứ trong tuần (T2..CN). Nếu bỏ buổi không tự dời ngày làm lệch tuần; cho phép tập bù buổi đã bỏ bất kỳ lúc nào.
  - Bấm tên lộ trình để đổi lộ trình / xem trước mẫu / tạo mới. Lịch tuần dọc có ngày tháng, chuyển tuần trước/sau; ngày đã tập đánh dấu theo thứ của buổi (tập bù vẫn gắn đúng thứ), buổi đang dở hiện trên ngày đó kèm số set đã xong.
  - Thêm bài: tìm không dấu (tên Việt/Anh), lọc nhóm cơ và dụng cụ. Kéo ⋮⋮ đổi thứ tự bài trong ngày; bấm "rep/giây" đổi kiểu mục tiêu (đặt lại 10 rep / 30s).
- **Tăng tiến tự động (Auto-progression - D2):** Khi hoàn thành tất cả các set $\ge$ mục tiêu, hệ thống tự động gợi ý tăng $+1\text{ rep}$ (hoặc $+5\text{s}$) và hiển thị checkbox cho người dùng duyệt áp dụng vào lộ trình gốc.
- **Phòng tập trực tiếp (Live Session):**
  - Chế độ tập Straight Sets, Circuit (chuyển bài 20s, hết vòng 90s), Superset (2 bài trong cặp liên tục 0s, nghỉ 75s sau mỗi cặp); chọn trước khi bắt đầu, kèm thời lượng ước tính và thứ tự A1 → B1…
  - Khóa chọn chế độ khi buổi tập đã bắt đầu nhằm bảo toàn hàng đợi và tính toàn vẹn dữ liệu.
  - Tải lại trang / mở lại buổi dở: tiếp tục đúng set còn trống, giữ chế độ và thời gian đã tập (lưu khi về Lộ trình).
  - Màn tập tách khỏi điều hướng Body: ‹ về Lộ trình giữ buổi dở; Tạm dừng tại chỗ dừng cả đồng hồ buổi lẫn đồng hồ nghỉ; Kết thúc sang màn kết quả (Tập tiếp / Hủy buổi có xác nhận / Lưu).
  - Quay lại sửa set: "Sửa set vừa ghi" ở màn nghỉ, "‹ Set trước", hoặc bấm ô set bất kỳ. Ghi lại set đã có cập nhật bản ghi cũ, không tạo bản ghi trùng; số từng set vẫn sửa được ở màn kết quả.
  - Màn kết quả: bấm hàng "Hôm nay" (hoặc "Sửa") của từng bài mở sheet sửa số đã ghi — đổi rep/giây từng set bằng − / + hoặc gõ số, ghi lại set đã bỏ, bỏ set, thêm set ngoài mục tiêu. Tổng rep, gợi ý buổi sau và kỷ lục (PR) tính lại theo số mới.
  - Mỗi bài mới có màn hướng dẫn và "Lần trước" (buổi gần nhất của bài đó); chip trạng thái từng set; nút "Bỏ bài"; bài tính giây có vòng đếm và gợi ý tư thế.
  - Thanh đoạn tiến độ dưới header (mỗi bài một ô: vạch từng set + "01 · tên bài"). Màn ghi set: vòng lớn theo số set đã xong của bài, số rep giữa vòng với − / +, chọn nhanh 7 số; cột phải tên bài, chấm set (bấm để nhảy / sửa), Xong set, Bỏ qua bài, bài kế tiếp. Màn nghỉ: vòng đếm ngược, set kế tiếp, −15 / +15 giây, Tập tiếp.
  - Màn xong buổi: "Sao {thứ} đã sáng" + pháo sao một lần (tắt khi bật Giảm chuyển động), 4 ô số (bài / set / thời gian / tổng rep · giây), rồi bảng kết quả như cũ.
  - Video thị phạm: link tự gắn lưu trên Supabase (`body_exercise_videos`), đồng bộ giữa các máy; gỡ link tự gắn thì quay về video mặc định.
  - Đồng hồ đếm giờ delta timestamp chống lệch giờ khi khóa màn hình điện thoại hoặc chuyển tab.
  - Chuông beep dùng Web Audio API tổng hợp âm tần OscillatorNode báo hiệu khi kết thúc thời gian nghỉ mà không phụ thuộc tài nguyên mạng.
  - Cho phép bỏ qua set (`null`) không tính vào tăng tiến; upsert an toàn chống xung đột id.
  - Bắt đầu buổi mới khi còn phiên dở → hỏi xác nhận rồi mới hủy (`abandoned`) phiên cũ, tuân thủ unique index PostgreSQL. Buổi tự do / tập lẻ không gắn vào lộ trình.
- **Kỷ lục cá nhân (PR Detection):** Mốc riêng cho bodyweight (rep/giây tối đa) và có tạ (1RM Epley); lần đầu tập một bài chỉ là mốc, không tính PR; tối đa 1 PR mỗi bài mỗi buổi.
- **Tiến bộ:** lịch tháng (vạch màu theo loại buổi, nhiều buổi một ngày thì nhiều vạch; ngày có lịch sắp tới viền tròn) + thẻ ngày (buổi đã tập với số từng set, hoặc Dự kiến / Bỏ lỡ kèm nút mở Lộ trình). Tiến bộ từng bài: biểu đồ cột mỗi set qua các buổi, đường mục tiêu, cột mờ "Buổi tới" (lấy từ Lộ trình ở thứ gần nhất có bài đó, không có thì +1 rep / +5s nếu buổi trước đạt), cao nhất / số buổi / so với buổi đầu. Chỉ tính buổi đã hoàn thành.
- **Tỷ lệ bám lịch:** số buổi đã hoàn thành / số buổi theo lịch từ ngày bắt đầu lộ trình (tập bù vẫn tính; hôm nay chưa tập không bị trừ).

### Thư viện bài
- Lọc theo dụng cụ (Tay không / Tạ đơn / Xà / Máy) và vùng cơ, tìm không dấu tên Việt/Anh. Bài tự tạo cũng hiện trong thư viện và ô thêm bài của Lộ trình.
- Chi tiết 4 tab: Tổng quan (video, mức tác động từng nhóm cơ, nhịp thở, tempo), Kỹ thuật, An toàn (rủi ro, không nên tập khi, bài thay thế), Biến thể (bậc thang dễ → khó, bài đang xem được đánh dấu). "Thêm vào kế hoạch" chọn thứ trong tuần (hiện số bài đã có / ngày nghỉ), số hiệp và mục tiêu; "Tập bài này ngay" mở buổi tập lẻ. Mobile: chi tiết mở toàn màn với thanh nút đáy.

### Bản đồ cơ 2D (`MuscleAnatomy2D` - D5)
- Hình cơ thể SVG 2D dùng chung (nguồn hình `react-body-highlighter` v2.0.5, MIT): desktop hai mặt trước / sau trên bệ sáng, điện thoại một mặt + nút Lật mặt. Rê chuột hiện tên cơ tiếng Việt; bấm cơ (cả Tab + Enter) đổi chi tiết. Thay bản 3D three.js cũ (đã gỡ `three` và `MuscleBodyCanvas`).
- 3 chế độ tô màu: **Nhóm cơ** (chọn & phụ trợ), **Tải 7 ngày** (thang màu nhiệt tính từ khối lượng tập thật trong 7 ngày gần nhất), **Phục hồi** (3 trạng thái: Sẵn sàng, Đang hồi, Cần nghỉ suy từ thời gian nghỉ sau buổi tập gần nhất; chỉ hiện trạng thái + số giờ, không hiện % — D4).
- Desktop: thẻ kính nổi (thông tin cơ + vòng 3 trạng thái, tuần, kỷ lục, cơ phụ, dải bài tập có nút Tập), ẩn / hiện bảng. Điện thoại: bottom sheet 3 tab.

### Tổng quan
- **Chòm sao tuần:** mỗi ngày trong tuần là một ngôi sao (đã tập sáng, nối với nhau), **Quỹ đạo hôm nay:** vòng kcal / đạm / tinh bột của ngày.

### Sinh trắc học & Dinh dưỡng (Biometrics & Nutrition)
- **Sinh trắc học:** Tính toán BMI chuẩn WHO châu Á kèm kim đồng hồ gauge (dải cân theo chiều cao thật; chưa có chiều cao thì không có kim), BMR (Mifflin-St Jeor, cần chiều cao + giới tính + năm sinh trong Hồ sơ), TDEE và Body Score (0-100) trên dữ liệu thực tế; lưới 9 chỉ số ghi rõ Đã đo / Công thức / Chưa đo (không tự điền giá trị đoán); xu hướng lọc 7 ngày / 30 ngày / 3 tháng / năm, cần ≥ 2 lần đo; mục tiêu chỉ có cân nặng (`goal_weight_kg`); đo thước dây US Navy ra % mỡ và tỉ lệ eo/cao; đánh dấu các lần cân đo lệch giờ (outlier). Màn chia 3 tab: Phân tích (đồng hồ BMI theo vùng, xu hướng, 9 chỉ số, thành phần cơ thể), Lịch sử (nhóm theo ngày, bấm một lần đo để xem chi tiết / đánh dấu lệch giờ / xóa — mobile là bottom sheet), Hồ sơ (BMR/TDEE, tiến độ mục tiêu cân, form hồ sơ). Thêm cân đo: chỉ bắt buộc cân nặng, Ctrl+Enter để lưu, mobile là bottom sheet.
- **Dinh dưỡng tối giản:** Ghi nhận 4 bữa ăn với calo & macro (đạm, carb, béo) tự động cân đối theo TDEE, chọn nhanh từ danh sách món mẫu đã lưu, ngày theo múi giờ địa phương (`toDateStr`). Biểu đồ **7 ngày qua** (kcal từng ngày tới hôm nay, đường mục tiêu; ngày chưa ghi tính 0, trung bình chỉ tính ngày có ghi — `sumKcalByDay`). Theo dõi nước uống chưa làm.
- **Check-in tuần:** Đánh giá thể trạng 4 tiêu chí (1-5 sao, khởi tạo 0 để tránh gửi điểm giả), cân nặng trung bình tuần và số đo vòng eo; tính số tuần theo chuẩn ISO-8601.

## 8b. Places — chỗ muốn đến & chỗ đã đến (`/places`)

Auth-only. Sidebar → Places (điện thoại: menu Thêm). Trước v6.50.0 tên là Chốn; link `/chon…` cũ tự chuyển sang `/places…`.

- **Vòng đời:** Muốn đến → **Đánh dấu đã đến** → cảm nhận. Không có cột trạng thái: chỗ có ít nhất một lần ghé là
  Đã đến. Ghé lại nhiều lần được ("Ghi thêm một lần đến"), mỗi lần một dòng lịch sử.
- **Danh sách (máy tính):** tab Muốn đến / Đã đến (có đếm) / Thùng rác; thẻ có hình minh hoạ theo loại (Ăn uống, Cà
  phê, Đi chơi, Du lịch, Lưu trú), nhãn nguồn (TikTok, Reel FB…), nút dấu tích, lời trích, "lưu 3 tuần trước", khoảng
  cách (khi bật Gần tôi), viên hẹn ("Hẹn T6 22/11", quá hẹn thì đỏ). Bản đồ cột phải: ghim viền (muốn đến) / dấu tích đặc (đã đến), lớp
  Muốn đến / Đã đến / Tất cả, rê thẻ thì ghim sáng, bấm ghim mở chi tiết. Menu ⋯ / chuột phải: Mở · Sửa · Đánh dấu đã đến ·
  Hẹn ngày · Chỉ đường · Rủ bạn · Bỏ vào thùng rác.
- **Lọc / tìm:** loại, khu vực (gộp cách viết hoa / không dấu), dịp (Nhóm bạn, Hẹn hò, Gia đình, Một mình), Gần tôi
  (xin quyền vị trí, xếp gần trước), tìm không dấu trong tên, khu vực, địa chỉ, món, ghi chú, người giới thiệu, lời
  trích, cảm nhận. Gợi ý cụm: ≥ 3 chỗ muốn đến trong bán kính 1 km → "Xem cụm trên bản đồ".
- **Lưu chỗ mới:** chỉ bắt buộc tên. Loại · khu vực · địa chỉ · dán link Google Maps đầy đủ (tự lấy toạ độ + tên; link
  rút gọn `maps.app.goo.gl` thì nhắc mở link rồi chép link đầy đủ) · bản đồ nhỏ chạm để cắm / kéo ghim · Ai giới thiệu
  (link tự nhận nền tảng, tác giả, lời trích, "Bạn kể"). "Thêm chi tiết": món nên thử, hợp với, giá / người, giờ mở,
  ghi chú. Trùng tên + khu vực → gợi ý gộp lời giới thiệu vào chỗ có sẵn. Ctrl+Enter lưu, Esc đóng. Nút Hẹn ngày lưu
  xong mở luôn hộp hẹn. Không tự lấy tiêu đề / ảnh từ link TikTok, FB (chưa làm).
- **Chi tiết:** Chỉ đường (Google Maps), Hẹn ngày, Rủ bạn (Chia sẻ của máy, không có thì chép vào clipboard); Những
  lần ghé (ảnh bấm để mở cỡ lớn; sửa được — giao dịch Tài chính đã ghi giữ nguyên, sửa số tiền bên Tài chính; xoá
  được, giao dịch giữ nguyên); Ai giới thiệu (thêm / xoá, chọn bài Kiến thức làm nguồn, "Viết
  thành bài Kiến thức"); Món nên thử có đếm số lần nhắc; Gần đây cũng muốn đến (≤ 3 chỗ trong 1 km) + Gom một tối.
- **Đánh dấu đã đến:** ngày đến (mặc định hôm nay, đổi được, không sau hôm nay), 1–5 sao + nhãn, Sẽ quay lại / Có thể / Một
  lần thôi, món đã gọi (chạm = ngon ♥, chạm nữa = gọi thường, chạm nữa = bỏ), cảm nhận, số người, ảnh (dán link hoặc
  tải lên Drive, tối đa 10), chi phí (gõ `360k`) + công tắc ghi Tài chính (nhóm theo loại chỗ, theo tên / mức cần thiết
  bạn đã chỉnh bên Finance, cùng transaction với lần ghé). "Để sau" đóng không lưu.
- **Bản đồ:** zoom xa thì chỗ gần nhau thành bong bóng số tô màu nhấn (cả cụm đã đến có thêm vòng viền); bấm bong bóng
  mở thẻ cụm: khu vực · số chỗ trong bán kính, danh sách (bấm mở chỗ), **Mở lộ trình N điểm** (Google Maps chỉ đường
  qua các chỗ, gần nhất trước, tối đa 10), Phóng to vùng này. Từ zoom 16 hiện từng ghim. Chưa có ghim thì căn theo vị
  trí của bạn (nếu trình duyệt đã cho phép) → chỗ mới nhất có toạ độ → toàn cảnh Việt Nam; có dòng nhắc "N chỗ chưa
  có vị trí". Form Lưu chỗ: khối xem trước (hình theo loại, tên, lời trích), "Tôi đang ở đây" cắm ghim ở vị trí hiện tại.
- **Hẹn ngày:** tạo việc "Đi <tên chỗ>" bên Nhiệm vụ (hạn = ngày chọn, giờ tuỳ chọn); xoá việc → chỗ hết hẹn.
- **Android:** cài PWA rồi Chia sẻ một link → Life Hub → form Lưu chỗ mở sẵn link + lời trích.
- **Chuyến đi (tab Chuyến đi, `/places/trip/:tripId`):** thẻ chuyến (ngày, đếm ngược, trạng thái Đang chọn / Đã chốt /
  Đã đi / Đã huỷ, lựa chọn đang dùng + ước tính). Trang chuyến:
  - **So sánh lựa chọn**: mỗi lựa chọn một cột A/B/C cùng thứ tự dòng; "rẻ nhất" khi ≥ 2 lựa chọn có giá; menu ⋯ Sửa ·
    Đang nghiêng về · Xoá; **Chốt** → chọn số tiền (mặc định giá × số người) + công tắc ghi Tài chính · Du lịch. Đổi ý
    chốt lại được (giao dịch cũ giữ bên Tài chính). Điện thoại: bảng cuộn ngang, cột tiêu chí dính trái.
  - **Dán báo giá**: dán chữ từ Zalo / FB → tách giá (số tiền đầu tiên có đơn vị), dòng gạch đầu dòng sau "Bao gồm" /
    "Không bao gồm"; chỉ điền sẵn, sửa tay được.
  - **Các chỗ trong chuyến**: theo ngày (đủ các ngày khi có ngày đi / về), "Chưa xếp ngày", thêm từ chỗ đã lưu (chỗ cùng
    vùng lên đầu), đổi ngày, bỏ khỏi chuyến, đánh dấu đã đến ngay tại đó.
  - **Chuẩn bị**: tích / thêm / bỏ trong chuyến → "Đẩy sang Nhiệm vụ" tạo việc "Chuẩn bị <chuyến>" (hạn trước ngày đi
    một ngày) + việc con cho mục chưa xong; sau đó chỉ hiện tiến độ, tích bên Nhiệm vụ ("Mở ở Nhiệm vụ").
  - **Ước tính · N người**: lựa chọn đã chốt (không thì đang nghiêng về) × số người + chi phí khác.
  - **Sau chuyến** (đã đi hoặc qua ngày về): chấm cả chuyến, chấm lựa chọn đã chốt, nhận xét → hiện lại làm gợi ý
    "Lần trước…" khi lên chuyến sau (ưu tiên cùng vùng), kèm link "Xem chuyến cũ".
  - Menu chuyến: Sửa · Đánh dấu đã đi · Quay lại đang chọn · Huỷ chuyến · Bỏ vào thùng rác. Rủ bạn đi cùng = Chia sẻ.

**Data:** `places`, `place_sources`, `place_visits`, `trips`, `trip_options`, `trip_places`, RPC `light_place`,
`choose_trip_option` (xem `DATABASE.md`).

## 9. Media, widget và PWA

- `api/upload.js`: authenticated multipart upload vào Google Drive folder đã cấu hình.
- `api/stream.js`: folder-scoped readonly proxy, hỗ trợ HTTP Range/seek cho media; `?meta=1` trả
  `{ mimeType, streamable }`.
- `MediaPreview` (Knowledge): media Drive tự chọn dạng theo `?meta=1` — stream được thì `CustomAudioPlayer`
  (audio) hoặc `<video>` đúng tỉ lệ file; không thì iframe Drive (audio khung thấp, còn lại 16:9). Không biết
  loại (file Drive riêng tư) → nút chọn tay Audio / Video, chỉ hiện ở link chính của bài và khi đang soạn.
- `GlobalAudioPlayer`: tiếp tục phát khi đổi page.
- Manifest + service worker cung cấp install metadata/cache cơ bản và Task notification best-effort.
- Nhấn giữ icon app đã cài (Android; chuột phải trên desktop) → "Ghi khoản chi" mở thẳng `/finance/add`, "Đọc tiếp"
  mở cuốn sách đọc gần nhất (`/books?continue=1`).

## 10. FX Lab (`/fx-lab`)

**Files:** `src/pages/FxLabPage.jsx`, `src/styles/fx-lab.css`, `public/fx-experiments/`

- Trang xem trước mọi vật bay, kịch bản, hiệu ứng thiên nhiên và nền động của trang Nhiệm vụ; ép chạy từng
  kịch bản trong bể (`AURORA_POOL`, `ELF_POOL`). Kịch bản trọng số 0 hiện nhãn "Nháp", app không tự bốc.
- Tab Thí nghiệm mở các trang tĩnh trong `public/fx-experiments/`. Quy trình duyệt: RULES #15.
- Vào từ sidebar → Khác → FX Lab (mobile: menu Thêm). Không ghi dữ liệu.

## Routes cũ

| Route | Hành vi hiện tại |
|---|---|
| `/inbox` | Redirect `/tasks` (Inbox đã gộp vào Nhiệm vụ; Quick Capture tạo Task) |
| `/incubator` | Redirect `/tasks` (module Ươm mầm đã gỡ bỏ hoàn toàn) |
| `/tracker` | Redirect `/tasks` |
| `/habits` | Redirect `/tasks` |
| `/dashboard` | Redirect `/tasks` |
| `/journey` | Redirect `/tasks` |

Inbox, Habit, Journey, Dashboard, Quiz, Leaderboard, Life Log, Team/Friends, Incubator và Finance legacy không còn là
feature hiện hành. Muốn xem lý do/thời điểm xóa, đọc `CHANGELOG.md`.
