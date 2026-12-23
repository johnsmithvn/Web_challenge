# DESIGN — Finance v6.12 (Nocturne)

**Trạng thái:** code + migration + local auth/CRUD smoke đã triển khai. Production vẫn user-run theo
README. · **Updated:** 2026-08-30

Đây là hợp đồng sản phẩm/kỹ thuật của module Finance hiện hành, không phải kế hoạch triển khai.

## 1. Ba nguyên lý

1. **Không tính số dư tổng.** App ghi chi, thu và tiết kiệm nhưng không suy “tiền còn lại”. Income
   không là mẫu số mặc định của tỷ lệ nào.
2. **Một sổ giao dịch, lọc theo kỳ.** Mọi số trên UI tính lại từ `finance_transactions.occurred_at`.
   Không lưu aggregate cần đồng bộ ngược.
3. **App ghi nhận, không trả hộ.** Hóa đơn/vay chỉ là nghĩa vụ. User xác nhận thì RPC tạo
   transaction thật và cập nhật progress nguyên khối.

Không còn hạn mức (module Ngân sách gỡ 01/09/2026) và không còn thu định kỳ (gỡ 10/2026): Finance
theo dõi chi tiêu; so sánh là so với kỳ trước, không so với hạn mức.

## 2. Phạm vi thời gian

| Khu vực | Kỳ đọc |
|---|---|
| Tổng quan + Giao dịch | Bộ chọn tháng/năm/tất cả dùng chung trong session |
| Ngân sách | Tháng đang chạy |
| Hóa đơn / Thu / Vay / Thẻ / Cho vay | Tháng đang chạy |
| Thống kê | Bộ chọn riêng 3/6/12 tháng |

So sánh kỳ:

- Tháng đang chạy: so cùng cửa sổ số ngày với tháng trước.
- Hai tháng hoàn chỉnh: so tổng.
- Kỳ dài/chưa hoàn chỉnh: so trung bình mỗi ngày.

## 3. Data model

Migration: `data/migration_v6.0.0_finance.sql` → ... → `..._v6.11.0_finance_taxonomy.sql` → `..._v6.12.0_finance_necessity_two_tiers.sql`.

| Table | Vai trò |
|---|---|
| `finance_transactions` | Sổ duy nhất; expense/income/saving; Task/Inbox/rule references |
| `finance_bills` | Khoản phải trả fixed/ask + recurrence/skip + `note` của quy tắc |
| `finance_loans` | Vay interest/amort và progress |
| `finance_lendings` | Cho vay — khoản phải thu, thu về nhiều lần |
| `finance_cards` | Ngày chốt/đến hạn/sao kê |
| `finance_saving_goals` | Quỹ + lock policy/withdrawal request |
| `finance_deposits` | Nơi gửi thuộc quỹ + rate/term/maturity |
| `finance_shortcuts` | Mẫu nhập nhanh, không giữ amount cố định |
| `finance_category_overrides` | Custom label/color/icon/subcategory |
| `finance_transaction_tags` | Transaction ↔ central tags |

Migration là clean rebuild của Finance legacy và drop `expenses`, `subscriptions`,
`expense_tags`, `subscription_tags`. Không chạy trên database có dữ liệu Finance thật mà chưa backup và
chưa được user chấp thuận.

### Transaction rules

- `amount > 0`; `type ∈ expense|income|saving`.
- Expense/income phải dùng parent category thuộc tập đóng; saving không dùng category.
- `excluded=true` dùng cho principal/card statement payment và thu về khoản cho vay — không được đếm lại như chi mới hay thu nhập mới.
- Bill/income/loan/card period có uniqueness để chặn ghi cùng nghĩa vụ hai lần.
- Trigger validate ownership các FK Finance/Task/Inbox.
- `source_kind` được suy từ reference, không do UI tự gán tùy ý.

### Saving rules

- Balance quỹ = tổng `finance_deposits`, không có cột balance cache.
- Deposit đáo hạn được suy từ ngày mở + kỳ hạn.
- Lock `term` cần `lock_until`; rút trước hạn tạo request và chỉ hoàn tất sau 48 giờ.
- Lãi suất bình quân là weighted average của deposit thực.

## 4. Taxonomy và input

`src/data/finance-categories.json` là taxonomy mặc định: 11 nhóm chi, 7 nhóm thu, subcategory và mức
cần thiết. Parent key là tập đóng để constraint/budget/report ổn định. User chỉ override presentation
và subcategory hợp lệ; không tạo parent tùy ý.

Phân loại theo **mục đích** của khoản chi, không theo hình thức thanh toán. "Định kỳ" là thuộc tính
(`finance_bills` + `is_fixed`), không phải nhóm cha — nên Netflix nằm ở Cá nhân & Giải trí, gym ở Sức
khỏe, và `subscription` mang nhãn **Liên lạc & Dịch vụ số** (internet, 4G, phần mềm/AI, cloud).

v6.11.0 hạ 11 nhóm chi xuống 10: `shopping` đổi key thành `personal` (nhãn **Cá nhân & Giải trí**) và
nhóm `entertainment` bị bỏ hẳn, sub của nó dồn sang `personal` (riêng `entertainment.party` sang
`food`). Đây là lần duy nhất một parent key đổi tên — phải đi kèm
`data/migration_v6.11.0_finance_taxonomy.sql` vì hàm CHECK `finance_valid_expense_category` khóa tập
key ở tầng database. Tập key đó và `expenseGroups` bị test `financeMigration.test.js` ép phải khớp
nhau.

- Sub được đổi nhóm cha nhưng **giữ nguyên key** (`housing.internet` ở nhóm `subscription`,
  `subscription.streaming` và `entertainment.*` ở `personal`, `entertainment.party` ở `food`,
  `shopping.home` ở `family`, `subscription.learning` ở `family`, `subscription.membership` ở
  `health`).  Migration v6.11.0 đổi `category_id` của dữ liệu cũ nhưng **không** đụng
  `subcategory_id` vì đúng lý do này. Đổi key làm `subLabel()` trả null → giao dịch/hóa đơn cũ mất
  nhãn. Key là định danh bên, không cần trùng tiền tố với nhóm đang chứa nó.
- Sub `systemOnly: true` (`finance.principal`, `finance.card`) chỉ do RPC ghi kèm `excluded=TRUE`; ẩn
  khỏi mọi ô chọn lúc GHI (thêm mới, sửa giao dịch, mẫu hóa đơn) để không đếm trùng, vẫn hiện ở ô lọc.
- Ô tiền/số nguyên sanitize về digit.
- Ô lãi/phần trăm cho phép decimal.
- Shortcut không lưu amount; user nhập số mỗi lần.

## 5. Navigation và screen contract

`FinancePage` tạo một object `nav` và truyền qua props; không có `FinanceNav` context.
`nav.go(screen, { state })` đưa `state` thành router state. `list` đọc `{ txId, edit }` để mở sẵn chi tiết giao dịch
(`edit: true` = vào thẳng form sửa, có ô Nguồn tiền); dùng ở mục Giao dịch trên thẻ của `recurring`.

| Route screen | Nội dung |
|---|---|
| `overview` | Tổng quan + Báo cáo; `?view=stats` cũ chuyển về đây |
| `add` | Nhập nhanh, shortcut, form transaction |
| `list` | Search/filter/group/edit/delete/export CSV |
| `cats` | Category editor và schema reference |
| `recurring` | Phải trả, Khoản vay, Thẻ, Cho vay, Quỹ tiết kiệm |

### Tổng quan

- Tổng chi, so kỳ trước, trung bình ngày, tỷ lệ fixed.
- Donut category và necessity must/want.
- Spending rhythm theo ngày hoặc tháng, khoản lớn nhất, saving summary.
- Stats đọc 3/6/12 tháng theo category/comparison/bill/card.

### Nhập nhanh và giao dịch

- Keyboard `N`, shortcut và full form.
- Form Nhập nhanh chỉ ghi **khoản chi** (nguồn, necessity, Task link).
  Không có chỗ ghi thu nhập tay; gửi/rút quỹ đi qua panel quỹ ở Định kỳ & Quỹ.
- List group theo ngày, có filter/search, edit detail, tag, CSV.
- Lọc hai tầng: chip loại luôn hiện, còn nhóm · danh mục con · khoảng ngày nằm trong popover nút
  **Lọc**. Điều kiện cộng dồn (AND); danh mục con phải có nhóm cha; khoảng ngày thu hẹp trong kỳ chứ
  không thay bộ chọn kỳ (kỳ dùng chung với Tổng quan). Điều kiện đang bật phải đọc được ngoài popover.
- Mobile detail dùng layout thay thế; desktop có detail column.
  - Điện thoại: chi tiết là sheet đáy; bấm **Sửa** thì sheet chi tiết **ở lại dưới**, form sửa là sheet
    đáy 94dvh trượt lên đè (không trượt ngang). Hủy/Lưu chỉ gỡ form sửa — sheet bên dưới không gắn lại
    nên không nháy lớp tối, không trượt lại từ đầu. Escape lúc đó chỉ đóng form sửa.

### Nghĩa vụ

- Bill fixed hoặc ask (ước tính từ ba transaction gần nhất); có skip period.
- Income rule ghi nhận đã thu, không gọi là overdue.
- Loan interest/amort tách principal/interest.
- Card statement dùng đúng khoảng giữa hai ngày chốt, hỗ trợ trả một phần và chặn vượt outstanding.
  Chi tiết thẻ có `<details>` **Giao dịch trên thẻ**: khoản chi `source_card_id` = thẻ, không `excluded`, sau ngày chốt
  kỳ trước (kỳ vừa chốt + kỳ đang mở) — các khoản làm ra số dư trên; bấm dòng → `list` ở form sửa.
- Lending (Cho vay) là segment thứ năm: cho mượn **không** phải chi tiêu, thu về **không** phải thu nhập.
  Giao dịch thu về mang `excluded=true`; chặn thu quá số đã cho mượn; thu đủ thì tự đóng.

Năm segment dùng chung một cấu trúc dòng (`RuleCard`): icon nhóm · tên + phụ đề · số tiền + trạng thái ·
sửa/công tắc/xóa, phần mở thêm (khối ghi kỳ, form sửa, lịch sử) nằm ngay dưới dòng đó.

- Sáu trạng thái chỉ đổi **màu viền thẻ + vạch trái + dòng chữ**, cấu trúc dòng giữ nguyên. Chỉ ba
  trạng thái cần hành động mới được tô; `paid`/`wait`/`off` dùng viền mặc định và vạch trong suốt —
  tô hết thì không dòng nào nổi:

  | tone | Khi nào | Chữ | Viền thẻ | Vạch trái |
  |---|---|---|---|---|
  | `over` | quá hạn ≥ 4 ngày | `#e07f93` | `rgba(224,127,147,.45)` | `#e07f93` |
  | `late` | quá hạn 1–3 ngày | `#e2a94e` | `rgba(226,169,78,.4)` | `#e2a94e` |
  | `due` | đúng ngày đến hạn | `#d2cefd` | `rgba(145,132,217,.45)` | `#9184d9` |
  | `paid` · `wait` · `off` | còn lại | `#7fc060` / `#75798c` | mặc định | trong suốt |
- Danh sách sắp theo **ngày trong tháng**, không theo mức khẩn — vị trí một dòng không đổi theo ngày.
- Ghi một kỳ (`PayBlock`, `.fin-pay`) mở **ngay trong panel chi tiết**, không chồng modal, nhưng cùng
  khuôn với hộp thoại Sửa: tiêu đề (vd "Trả lãi kỳ 11/2026") · trường `fin-sm__*` (ô 44px, chip, gợi ý
  11.5px) · chân **Hủy / Xác nhận** (nút chính giãn hết hàng). Số tiền gợi ý điền sẵn và bôi đen trên
  desktop; điện thoại không tự focus. Ngày trả có chip nhanh (hôm nay / hôm qua / đúng hạn), nguồn tiền và
  kỳ dạng chip, Nhiệm vụ là một trường. Ctrl+Enter xác nhận, Escape đóng khối. Trả sớm không bị chặn.
- Sửa quy tắc dùng lại đúng form thêm (`RuleForm`, hai chế độ). Sửa số tiền **áp dụng từ kỳ sau**; kỳ đã
  ghi không bị viết lại, nên ô số tiền lúc sửa luôn kèm cảnh báo.
- Mẫu hóa đơn chỉ điền tên/nhóm/danh mục con/icon, **không điền số tiền**.
  - `finance_bills.icon` do user chọn từ 32 khóa icon; NULL thì suy từ `category_id`. **Màu icon luôn
    theo nhóm**, không cho chọn riêng — để donut, danh sách và biểu đồ cùng một bảng màu.
- `finance_bills.note` là ghi chú của **quy tắc**, hiện khi mở dòng và sửa trong form. `finance_pay_bill`
  vẫn ghi `note = bill.name` xuống transaction; ghi chú quy tắc **không** rơi xuống từng kỳ.
- Nhân bản hóa đơn chép quy tắc sang form thêm (chưa ghi DB), reset `term_done`/`skipped_periods`/
  `finished_at`; giao dịch cũ giữ `bill_id` cũ nên lịch sử không theo sang bản sao.
- "Bỏ kỳ này" phải có đường quay lại: RPC chỉ thêm vào `skipped_periods`, UI gỡ bằng UPDATE own-row.
  Không có nút gỡ thì một cú bấm nhầm khóa cả kỳ tới tháng sau.
- **Hai bậc `necessity` trả lời đúng một câu: "thiếu tiền thì cắt khoản nào trước?"** Nhãn hiển thị là
  **Phải trả · Tùy chọn** (`NECESSITY_META` — nơi duy nhất giữ nhãn; key DB là `must/want`, bậc `need`
  cũ ("Cắt bớt được") đã được gỡ bỏ từ v6.12.0). Ranh giới không phải mức độ cần mà là **ai giữ quyền
  quyết định**: `must` người khác quyết và không chi là có hậu quả từ bên ngoài; `want` được phép chọn
  chi hoặc không chi. Không đặt nhãn theo cảm xúc lúc mua ("muốn có") — quà tặng và đồ ăn vặt không
  lọt vào khung đó, mà cả hai đều là khoản cắt được.
  xét về người nhận chứ không phải về dòng tiền.
- Xóa quy tắc không xóa transaction; hộp xác nhận nói đúng số giao dịch được giữ lại. Giao dịch chỉ
  rời khỏi quy tắc (id về NULL, cột kỳ ở lại) và thao tác này **không hoàn tác được** — quy tắc mất
  thì không còn đường gắn lại. Hai ngoại lệ vẫn chặn xóa và phải nói thẳng trong hộp xác nhận thay vì
  hứa suông: **quỹ tiết kiệm** (giao dịch gửi quỹ mất quỹ là vô nghĩa) và **khoản cho vay** đã có lần
  thu (income + `excluded` chỉ hợp lệ khi còn `lending_id`).

## 6. Pure logic API

`src/utils/financeLogic.js` không import React/Supabase/JSON và được test bằng `node:assert`.

| Nhóm | API hiện hành |
|---|---|
| Date/period | `ymd`, `parseYmd`, `addDaysStr`, `daysInclusive`, `dueDateInMonth`, `daysUntilDue`, `listPeriodOptions`, `periodFromKey`, `currentMonthPeriod` |
| Totals/comparison | `periodTotals`, `comparePeriods`, `spendingRhythm`, `groupByDate` |
| Category | `deriveNecessity` |
| Card/loan/bill | `cardCycle`, `cardBalance`, `cardStatementSummary`, `cardCarryOver`, `floatInterest`, `loanSchedule`, `loanCycle`, `billCycle`, `billAmountEstimate` |
| Saving | `fundBalance`, `blendedRate`, `maturityWarn` |

`periodTotals` là nơi tính tổng duy nhất. Function cần taxonomy nhận `cats` qua tham số để pure test
không phụ thuộc JSON loader.

## 7. Write boundary

`useFinance` sở hữu state/action của toàn module thay vì mười hook CRUD gần giống nhau. Lý do: các màn
đọc nhiều bảng cùng lúc và RPC ghi chéo transaction/rule.

Bảy RPC user-facing app đang gọi:

- `finance_pay_bill`
- `finance_skip_bill_period`
- `finance_record_loan_payment`
- `finance_pay_card_statement`
- `finance_record_lending_repayment`
- `finance_request_saving_withdrawal`
- `finance_move_saving`

`finance_receive_income`, `finance_income_rules` và `finance_budgets` đã drop ở v6.22.0 (`migration_v6.22.0_finance_drop_income_budgets.sql`).

RPC/trigger phải tự validate owner, reference, amount/period và rollback nguyên transaction khi lỗi.

## 8. Cross-module integration hiện có

### Task

Transaction có `task_id`; form/detail cho chọn hoặc đổi Task. Hiện **chưa có** clickable Task chip,
navigation mở Task hoặc báo cáo “đã chi cho Task này”. Không mô tả ba feature đó là đã triển khai.

### Tags

Chỉ transaction có central tag qua `finance_transaction_tags`. `tagged_items` branch Finance dùng
kind `finance`. Vault tag không liên quan vì được mã hóa.

## 9. Nocturne visual contract

- Scope trong `.finance-module`; không thay token global.
- **Thang khung dùng chung cho cả năm màn** — lệch thang là thứ làm một màn trông "khác app":

  | Vai trò | Radius | Bóng | Ví dụ |
  |---|---|---|---|
  | Thanh công cụ | 12px | `0 8px 22px rgba(4,5,12,.1)` | `.fin-period` · `.fin-list__controls` · `.fin-recurring__bar` |
  | Thẻ tổng / hero | 14px | `0 10px 28px rgba(4,5,12,.12)` | `.fin-obligation-summary` · `.fin-summary-strip` · `.fin-entry-card` |
  | Dòng danh sách | 8px | không bóng, chỉ viền 1px | `.fin-txrow` · `.fin-category-card` · `.fin-rule` |
  | Khối mở trong dòng | 8px | không bóng | `.fin-payblock` (máy tính lãi mất) · `.fin-bill-history` · `.fin-ruleform--edit` |
  | Khối trong panel Hub | 12px | không bóng | `.fin-hub__progbox` (`.fin-pay` sát mép panel, không bo) |
  | Empty state | 10px | viền đứt, nền `rgba(35,37,50,.45)` | `.fin-list-empty` · `.fin-rules-empty` |

- Không màn nào tự đặt `max-width` riêng; mọi màn tràn hết vùng nội dung và co bằng grid bên trong.
- Dark Nocturne là bản thiết kế của module, nhưng mọi text/control vẫn phải đọc được trong shell app.
- Phosphor icon qua `AppIcon`; emoji không dùng làm icon điều khiển.
- Desktop có child navigation trong sidebar; mobile giữ vùng chạm và sheet/detail phù hợp.
- Mobile không có topbar riêng của module (thanh tên + Thêm + sáng/tối + avatar đã bỏ — chỉ có nút về Hub là duy nhất):
  ô Home chỉ icon (40px) đứng đầu tab đáy `.fin-mobile-bottom-nav`, ngăn với 5 tab bằng vạch mảnh. Đổi sáng/tối ở
  topbar chung của app (trang Home).
- Báo cáo (Tổng quan, `finance-report.css`): bản sáng giữ màu canvas ấm (`#F7F6F3`, `#15161A`…); dark mode là khối
  `[data-theme="dark"] .fin-report` cuối file, map sang `--n-*`. Màu inline trong `ReportScreen.jsx` viết
  `var(--rp-x, <hex sáng>)` — biến `--rp-*` chỉ khai báo ở dark nên bản sáng rơi về hex cũ. Mobile: không tiêu đề,
  header 2 hàng `‹ kỳ › · ▦ số thẻ · ⤓` / `Tháng | Quý | Năm` (chữ "Thẻ hiển thị", "Xuất CSV" chỉ hiện desktop); báo
  cáo không có lề/nền riêng — thẻ chỉ cách mép 12px của `.fin-screen`; bảng Kỳ này/kỳ trước bỏ chấm màu nhóm (thanh
  mini đã mang màu), cột NHÓM 46%.
- Hub Định kỳ & Quỹ (v6.23):
  - Desktop: Layout 2 cột — Cột trái danh sách timeline, cột phải panel chi tiết; cả hai cuộn nội bộ (Workspace pattern), không cuộn trang. Không có thanh tiêu đề trang (ẩn `fin-header` của FinancePage): tháng và nút "Thêm nguồn chi" nằm trên thẻ Lịch chi.
  - Đang ghi một kỳ (desktop lẫn mobile): panel/sheet chỉ còn đầu (tên + Sửa/đóng) và `.fin-pay` sát mép (`:has(> .fin-pay)`); thân khối cuộn, chân Hủy / Xác nhận ghim đáy panel — form dài không đẩy nút Xác nhận khỏi màn. Số cần trả, lịch sử, bảng thông tin hiện lại khi Hủy/Xác nhận.
  - Mobile (≤768px): 1 cột; panel chi tiết thành bottom sheet (cùng component với desktop) có backdrop, nút đóng, Escape; z-index trên tab dưới và FAB QuickCapture. Không thêm FAB riêng.
    - Lớp chồng lên sheet (hộp thoại Thêm/Sửa, sổ) trượt thẳng từ đáy (`fin-sheet-up`, .28s, cùng đường cong với sheet) — không dùng animation nảy (phóng 0.97 + overshoot) của `GenericModal`. Không form nào trong sheet/hộp thoại tự focus ô nhập trên điện thoại: bàn phím bật giữa lúc trượt làm cả sheet giật.
    - Sheet, thân hộp thoại `overscroll-behavior: contain`; lớp tối `touch-action: none` — cuộn tới mép không kéo trang phía sau.
  - 6 ô KPI kiêm bộ lọc, 3 tầng: tên + số đếm · số chính + dòng phụ · thanh tiến độ + chú thích mono. Mobile: cuộn ngang 150px, ẩn số đếm và chú thích.
  - Panel chi tiết: đầu (icon 42px, nhãn loại mono, tên, nút Sửa) · số tiền 32px + trạng thái · nút chính/phụ · khối tiến độ (nền `--n-sink`) · biểu đồ 6 kỳ kèm trung bình · bảng khóa-giá trị.
  - Thêm và Sửa dùng chung một hộp thoại 680px (`GenericModal` + `.fin-sm*`): ô chọn 5 loại (chỉ khi thêm), mẫu điền sẵn, tên + icon, lưới 2 cột trường theo loại, chân hộp xem trước dòng sẽ hiện + nhóm sẽ rơi vào. Mobile là sheet 94dvh, loại thành chip cuộn ngang. Ctrl+Enter lưu, Escape đóng (hỏi trước nếu đang gõ dở).
  - Dải lịch tháng mini 28–31 ngày hiển thị phân bổ hạn trả trong tháng, highlight ngày hiện tại (`is-today`) và chips sự kiện.
  - Phân nhóm timeline tự động: Quá hạn (`overdue`), Tuần này (`thisWeek`), Tuần tới (`nextWeek`), Sau đó (`later`), Mục tiêu quỹ (`none`), và nhóm đã hoàn tất (`done`) dạng collapsible toggle.
  - Token màu nghiệp vụ `--n-kind-*` (+ `-soft`): `bill` chàm, `card` xanh dương, `loan` cam, `save` xanh lá, `lend` xanh ngọc. Khai báo ở `.finance-module` (dark) và `[data-theme="light"] .finance-module`.
  - Chip lịch: cần trả = nền màu loại nhạt + icon màu loại; đã xong = xám; bỏ kỳ = viền đứt. Mobile thu thành chấm 7px, chỉ ghi số các ngày mốc. Hàng có hạn ngoài tháng hiện `T<tháng>` thay cho thứ.
  - **Xổ ra kiểu nhánh cây** — một kiểu cho cả Finance (Định kỳ, gom cụm ở Giao dịch, danh mục con ở Báo cáo, cả bảng chênh lệch kỳ): dòng cha đang mở đổi caret/mũi tên sang màu loại hoặc nhóm, có vòng màu quanh icon (Hub) và cuống nhánh chạy xuống; mỗi dòng con rẽ từ nhánh vào nó, dòng cuối bo góc. Nhánh 2px = màu loại/nhóm mờ 55% (`color-mix(... 55%, transparent)`; Hub `--branch` từ `--tile-color`, Giao dịch/Báo cáo `--cat`). Hub: dòng con có cột icon 62px với icon 26px dồn phải (nhánh ngang 20px; mobile 19px), `.is-last` là dòng cuối nhánh. Hub xổ được: quỹ → sổ (bấm được), hóa đơn → 3 kỳ gần nhất đã trả/bỏ và cho vay → các lần lùi hẹn (`item.log`, dòng chỉ đọc `.is-log`, mobile vẫn hiện dòng phụ).
  - Quỹ gom vào hub, không có màn riêng: dòng quỹ có caret, bấm để xổ sổ con (`.fin-hub__row.is-child`). Cột ngày của sổ là ngày đáo hạn. Form góp/rút (`SavingMoveForm`) và xử lý đáo hạn (`MaturityForm`) mở ngay trong panel như khối trả; thêm/sửa sổ là `DepositForm` trong `GenericModal` 680px (`.fin-dep-modal`, mobile thành sheet). Lọc Quỹ có dải tổng `.fin-hub__sumstrip` (4 số + dòng phân bổ, nền `--n-sink`).
- Ô ngày (`DateField`): gõ dd/mm/yyyy hoặc mở lịch `DatePopover` dùng chung với Task (256px, ngày âm, bấm là chọn). Lịch `position: fixed`, portal vào `.finance-module` — không render trong khung cuộn (hộp thoại, sheet mobile có transform sẽ cắt mép). Màu qua `.fin-datepop` map `--tk-*` → `--n-*`.
- Money dùng tabular figures; trạng thái không truyền bằng màu một mình.
- Keyboard/focus/reduced-motion là yêu cầu, không phải polish tùy chọn.

## 10. Security và status

- Module auth-only; không có guest state.
- Mọi bảng bật RLS; junction kiểm hai phía; FK cross-domain có owner validation.
- Không remote-push/link/reset production từ agent.
- Local migration/transaction CRUD đã smoke. Bảy RPC đầy đủ, cross-module flows và responsive data-dày
  vẫn nằm trong `TASKS.md` cho tới khi có bằng chứng kiểm xong.

## 11. Cố ý ngoài phạm vi

- Tự sinh Task nhắc từ nghĩa vụ.
- Ghi `activity_logs` khi thanh toán.
- Tính số dư tổng hoặc “tiền của tôi”.
- Tự động trả/thu thay user.

Chỉ mở các mục này khi có use case thật và một data consumer rõ ràng.
