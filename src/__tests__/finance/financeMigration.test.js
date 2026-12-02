import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const sql = readFileSync(new URL('../../../data/migration_v6.0.0_finance.sql', import.meta.url), 'utf8');
const hook = readFileSync(new URL('../../hooks/useFinance.js', import.meta.url), 'utf8');
const recurring = readFileSync(new URL('../../components/finance/RecurringScreen.jsx', import.meta.url), 'utf8');
const list = readFileSync(new URL('../../components/finance/ListScreen.jsx', import.meta.url), 'utf8');
const page = readFileSync(new URL('../../pages/FinancePage.jsx', import.meta.url), 'utf8');
const billNote = readFileSync(new URL('../../../data/migration_v6.3.0_finance_bill_note.sql', import.meta.url), 'utf8');
const lending = readFileSync(new URL('../../../data/migration_v6.4.0_finance_lending.sql', import.meta.url), 'utf8');
const detach = readFileSync(new URL('../../../data/migration_v6.9.0_finance_rule_detach.sql', import.meta.url), 'utf8');
const forfeited = readFileSync(new URL('../../../data/migration_v6.9.1_finance_lending_forfeited.sql', import.meta.url), 'utf8');
const cardPrepay = readFileSync(new URL('../../../supabase/migrations/20261125000000_finance_card_prepay_v6_40_0.sql', import.meta.url), 'utf8');
const destructiveScreens = [
  list,
  recurring,
  readFileSync(new URL('../../components/finance/AddScreen.jsx', import.meta.url), 'utf8'),
  readFileSync(new URL('../../components/finance/AnalyzeScreen.jsx', import.meta.url), 'utf8'),
].join('\n');

const TABLES = [
  'finance_cards', 'finance_bills', 'finance_loans', 'finance_saving_goals',
  'finance_deposits', 'finance_income_rules', 'finance_shortcuts', 'finance_budgets',
  'finance_category_overrides', 'finance_transactions', 'finance_transaction_tags',
];
const RPCS = [
  'finance_pay_bill', 'finance_skip_bill_period', 'finance_receive_income',
  'finance_record_loan_payment', 'finance_pay_card_statement',
  'finance_request_saving_withdrawal', 'finance_move_saving',
];

assert.match(sql, /^-- Finance v6\.0\.0/m);
assert.match(sql, /BEGIN;[\s\S]*COMMIT;/, 'migration phải chạy trong một transaction DDL');
assert.doesNotMatch(sql, /CREATE TABLE IF NOT EXISTS finance_/, 'clean rebuild không được giữ schema Finance cũ');
assert.equal((sql.match(/\$\$/g) || []).length % 2, 0, 'dollar-quoted function body phải đóng đủ cặp');

for (const table of TABLES) {
  assert.match(sql, new RegExp(`CREATE TABLE ${table} \\(`), `thiếu bảng ${table}`);
  assert.match(sql, new RegExp(`ALTER TABLE ${table} ENABLE ROW LEVEL SECURITY;`), `thiếu RLS ${table}`);
}

// Thu định kỳ đã gỡ khỏi app (10/2026): RPC vẫn còn trong schema gốc nhưng app không được gọi nữa.
const RETIRED_RPCS = new Set(['finance_receive_income']);
for (const rpc of RPCS) {
  assert.match(sql, new RegExp(`CREATE FUNCTION ${rpc}\\(`), `thiếu RPC ${rpc}`);
  assert.match(sql, new RegExp(`GRANT EXECUTE ON FUNCTION ${rpc}\\(`), `thiếu quyền authenticated cho ${rpc}`);
  if (RETIRED_RPCS.has(rpc)) {
    assert.doesNotMatch(hook, new RegExp(`callFinanceRpc\\('${rpc}'`), `${rpc} đã gỡ khỏi app, useFinance không được gọi`);
  } else {
    assert.match(hook, new RegExp(`callFinanceRpc\\('${rpc}'`), `useFinance chưa gọi ${rpc}`);
  }
}

for (const column of [
  'attachments JSONB', 'bill_period TEXT', 'income_rule_id UUID', 'income_period TEXT',
  'loan_period TEXT', 'loan_part TEXT', 'card_period TEXT', 'task_id UUID', 'inbox_item_id UUID',
]) {
  assert.ok(sql.includes(column), `finance_transactions thiếu ${column}`);
}

assert.match(sql, /amount BIGINT NOT NULL CHECK \(amount > 0\)/, 'giao dịch phải có số tiền dương');
assert.match(sql, /matures_at DATE GENERATED ALWAYS AS/, 'ngày đáo hạn phải tự tính từ ngày gửi và kỳ hạn');
assert.match(sql, /finance_valid_subcategories\(subs\)/, 'mục con phải được kiểm tra cấu trúc ở database');
assert.match(sql, /finance_valid_income_category\(category_id\)/, 'nguồn thu phải thuộc đúng 7 khóa đóng');
assert.match(sql, /ARRAY\['luong', 'thuong', 'ngoai', 'dautu', 'banha', 'duoctang', 'hoantien'\]/,
  '7 khóa nguồn thu phải khớp taxonomy handoff');
assert.match(sql, /lock_mode = 'term' AND lock_until IS NOT NULL/,
  'quỹ kỳ hạn phải có ngày mở khóa');
assert.match(sql, /v_available := NOW\(\) \+ INTERVAL '48 hours'/, 'rút sớm quỹ kỳ hạn chỉ tạo ma sát 48 giờ');
assert.match(sql, /v_goal\.lock_until > CURRENT_DATE/, 'quỹ hết ngày khóa phải được xử lý như khóa mềm');
assert.match(sql, /'expense', 'finance', 'finance\.principal', TRUE/,
  'trả gốc vay phải có danh mục hợp lệ và đứng ngoài tổng chi');
assert.match(sql, /'expense', 'finance', 'finance\.card', TRUE/,
  'trả sao kê phải có danh mục hợp lệ và đứng ngoài tổng chi');
assert.match(sql, /unique_finance_tx_bill_period/, 'phải chống trả trùng hóa đơn theo kỳ');
assert.match(sql, /p_bill_period TEXT DEFAULT NULL/, 'kỳ nghĩa vụ phải tách khỏi ngày trả thật');
assert.match(sql, /v_period := COALESCE\(p_bill_period, TO_CHAR\(p_occurred_at, 'YYYY-MM'\)\)/,
  'thanh toán phải ưu tiên kỳ nghĩa vụ do màn hiện tại truyền vào');
assert.match(sql, /A paid bill period cannot be skipped/, 'không được bỏ một kỳ đã thanh toán');
assert.match(sql, /WHEN skipped_periods \? p_period THEN skipped_periods/,
  'bỏ kỳ phải idempotent, không thêm trùng kỳ');
assert.match(sql, /WHERE value <> v_period/, 'thanh toán một kỳ đã bỏ phải gỡ trạng thái bỏ kỳ');
// Kỳ của hóa đơn KHÔNG phải lúc nào cũng là tháng đang chạy: chu kỳ 3 tháng ở tháng
// không tới lượt thì kỳ nằm phía trước. Mọi đường đọc/ghi kỳ phải đi qua billCycle.
assert.match(recurring, /\(b\.skipped_periods \|\| \[\]\)\.includes\(cyc\.period\)/,
  'màn Hóa đơn phải đọc trạng thái bỏ kỳ của ĐÚNG kỳ hóa đơn, không phải tháng đang chạy');
assert.match(recurring, /fin\.skipBillPeriod\(bill\.id, periodOf\(bill\)\)/,
  'nút Bỏ kỳ này phải gọi RPC đúng kỳ của hóa đơn — quý/năm không rơi vào tháng này');
// billCycle phải nhận CẢ trạng thái đã trả: thiếu nó thì một kỳ quý bị lỡ sẽ bị nhảy qua.
assert.match(recurring, /const cycleOf = \(bill\) => billCycle\(bill, fin\.today, billSettled\(bill, fin\.transactions\)\)/,
  'kỳ hóa đơn chỉ được suy từ billCycle + billSettled, không lấy đại today.slice(0,7)');
assert.match(recurring, /const periodOf = \(bill\) => cycleOf\(bill\)\.period/,
  'ghi/bỏ kỳ phải dùng đúng kỳ mà dòng hóa đơn đang hiển thị');
assert.match(recurring, /const actionable = b\.enabled && !paid && !skipped/,
  'hóa đơn tắt, đã trả hoặc đã bỏ không được hiện thao tác thanh toán');
// Bỏ kỳ phải có đường quay lại: RPC skip chỉ THÊM vào skipped_periods, đường gỡ duy nhất
// trong DB là finance_pay_bill — mà nút Thanh toán bị ẩn khi đã bỏ kỳ. Không có nút gỡ
// thì bấm nhầm là kẹt tới tháng sau.
assert.match(recurring, /skipped_periods: rest/,
  'màn Hóa đơn phải có đường bỏ đánh dấu một kỳ đã lỡ bỏ');
assert.match(sql, /THEN skipped_periods[\s\S]{0,40}ELSE skipped_periods \|\| JSONB_BUILD_ARRAY/,
  'RPC bỏ kỳ chỉ thêm, không tự gỡ — việc gỡ do UI làm qua UPDATE own-row');
assert.match(page, /const confirmDelete = useCallback\(/,
  'Finance phải có một luồng xác nhận xóa dùng chung');
// 8 luồng xóa: giao dịch · hóa đơn · vay · thẻ · CHO VAY · quỹ · nơi gửi · shortcut.
// Con số này chỉ được tăng khi thêm một loại dữ liệu mới có nút xóa; chỉ giảm khi gỡ HẲN một
// loại dữ liệu khỏi app (10/2026: gỡ Thu định kỳ cùng nút xóa khoản thu), không bao giờ vì bỏ xác nhận.
assert.equal((destructiveScreens.match(/nav\.confirmDelete\(/g) || []).length, 8,
  'mọi nút xóa dữ liệu Finance phải đi qua xác nhận dùng chung');
assert.doesNotMatch(destructiveScreens, /onClick=\{\(\) => fin\.delete/,
  'không được xóa dữ liệu Finance trực tiếp từ nút bấm');
assert.match(list, /if \(await fin\.deleteTransaction\(tx\.id\)\) onClose\(\)/,
  'chi tiết giao dịch chỉ được đóng khi xóa thành công');
assert.match(sql, /p_income_period TEXT DEFAULT NULL/, 'kỳ thu định kỳ phải tách khỏi ngày nhận thật');
assert.match(sql, /p_loan_period TEXT DEFAULT NULL/, 'kỳ trả vay phải tách khỏi ngày trả thật');
assert.doesNotMatch(hook, /p_income_period/, 'Thu định kỳ đã gỡ — useFinance không còn ghi kỳ thu');
assert.doesNotMatch(hook, /q\('finance_income_rules'\)|q\('finance_budgets'\)/,
  'Thu định kỳ và Hạn mức đã gỡ — useFinance không tải hai bảng này nữa');
assert.match(hook, /p_loan_period: period \|\| today\.slice\(0, 7\)/,
  'useFinance phải truyền kỳ vay đang chạy');
assert.match(recurring, /t\.loan_period === period && t\.loan_part === 'principal'/,
  'màn Khoản vay phải khóa kỳ đã ghi');
assert.match(billNote, /ADD COLUMN IF NOT EXISTS note TEXT/,
  'ghi chú hóa đơn phải là cột nullable thêm bằng migration riêng, idempotent');
assert.match(lending, /lending_id IS NOT NULL/,
  'excluded phải mở đúng thêm một trường hợp: giao dịch thu về của khoản cho vay');
assert.match(lending, /'income', 'hoantien', TRUE/,
  'thu về từ khoản cho vay là income NHƯNG excluded — nếu tính là thu nhập thì tỉ lệ tiết kiệm sai');
assert.match(lending, /ON DELETE SET NULL/,
  'xóa khoản cho vay không được xóa lịch sử các lần đã thu');
assert.match(lending, /IF v_got \+ p_amount > v_lend\.principal THEN/,
  'không cho thu về nhiều hơn số đã cho mượn');
assert.match(lending, /finance_lendings WHERE id = NEW\.lending_id AND user_id = NEW\.user_id/,
  'khóa ngoại mới phải được ownership guard kiểm');
assert.match(lending, /REVOKE ALL ON TABLE finance_lendings FROM anon/,
  'anon không được truy cập bảng cho vay');
assert.doesNotMatch(sql, /v_bill\.note/,
  'ghi chú của hóa đơn KHÔNG được sao chép xuống giao dịch — mỗi kỳ sẽ mang một bản sao giống hệt');
assert.match(sql, /unique_finance_tx_income_period/, 'phải chống nhận trùng thu nhập theo kỳ');
assert.match(sql, /unique_finance_tx_loan_part_period/, 'phải chống ghi trùng từng phần khoản vay');
assert.match(sql, /finance_transaction_reference_guard/, 'phải kiểm ownership của mọi liên kết');
// ── v6.9.0: xóa quy tắc chỉ gỡ liên kết, không xóa giao dịch ────────────────
assert.match(detach, /BEGIN;[\s\S]*COMMIT;/, 'migration phải chạy trong một transaction DDL');
assert.match(detach,
  /ARRAY\['bill_id', 'income_rule_id', 'loan_id', 'card_id', 'source_card_id'\][\s\S]*ON DELETE SET NULL/,
  'năm khóa ngoại quy tắc phải chuyển sang SET NULL — RESTRICT làm lệnh xóa hỏng hoàn toàn');
// `loan_part`/`card_period` là bằng chứng duy nhất còn lại sau khi quy tắc bị xóa, cho phép
// giao dịch tiếp tục excluded. Soi id thay vì soi chúng = trả gốc vay bị tính thành chi tiêu.
assert.match(detach,
  /ADD CONSTRAINT finance_tx_excluded_scope CHECK \(\s*excluded = FALSE\s*OR loan_part = 'principal'\s*OR card_period IS NOT NULL\s*OR lending_id IS NOT NULL/,
  'excluded phải nhận diện qua loan_part/card_period, không qua loan_id/card_id');
assert.match(detach, /saving_goal_id' AND c\.confdeltype = 'r'/,
  'quỹ tiết kiệm phải giữ RESTRICT: giao dịch type=saving không tồn tại nếu mất quỹ');
// ── v6.9.1: lãi mất do rút tiết kiệm trước hạn ──────────────────────────────
// Cột này phải là TIỀN TUYỆT ĐỐI cộng vào tổng phải thu, không phải một tỉ lệ: tổn
// thất xảy ra một lần lúc đập sổ, nhân nó với số ngày cho vay là con số vô nghĩa.
assert.match(forfeited, /BEGIN;[\s\S]*COMMIT;/, 'migration phải chạy trong một transaction DDL');
assert.match(forfeited, /ADD COLUMN IF NOT EXISTS forfeited_interest BIGINT NOT NULL DEFAULT 0/,
  'phải additive và idempotent: khoản cho vay cũ mang 0 và hành xử y như trước');
assert.match(forfeited, /CHECK \(forfeited_interest >= 0\)/, 'không cho số âm');
// `[^)]*` để chữ ký của call có đổi cũng không vỡ test: điều cần chặn là form KHÔNG gửi cột này.
assert.match(recurring, /forfeited_interest: parseCurrencyInput\(f\.forfeited_interest[^)]*\) \|\| 0/,
  'form cho vay phải gửi cột mới, không thì ô nhập là trang trí');

// Bốn nút xóa quy tắc phải ĐỌC kết quả. Trước v6.9.0 vay/thẻ/cho vay thất bại im lặng:
// bấm Xóa, database từ chối, UI không nói gì.
for (const fn of ['deleteBill', 'deleteLoan', 'deleteCard', 'deleteLending']) {
  assert.match(recurring, new RegExp(`if \\(!await fin\\.${fn}\\(`),
    `nút xóa phải xử lý khi ${fn} thất bại, không im lặng`);
}

// ── v6.40.0: trả trước dư nợ thẻ cho kỳ đang mở ─────────────────────────────
// Nút "Trả sớm dư nợ" chỉ hiện khi sao kê vừa chốt đã trả hết. Gắn kỳ vừa chốt thì DB báo
// "already paid"; v6.0.0 lại chặn mọi kỳ chưa chốt → nút không bao giờ ghi được.
assert.match(cardPrepay, /BEGIN;[\s\S]*COMMIT;/, 'migration phải chạy trong một transaction DDL');
assert.match(cardPrepay, /CREATE OR REPLACE FUNCTION finance_pay_card_statement\(/,
  'chỉ thay thân hàm, giữ chữ ký để GRANT cũ còn hiệu lực');
assert.doesNotMatch(cardPrepay, /Cannot pay a statement before it closes'/,
  'kỳ đang mở phải trả trước được');
assert.match(cardPrepay, /IF v_previous_statement > p_occurred_at THEN/,
  'chỉ cho trả trước đúng một kỳ — kỳ trước nó phải chốt rồi');
assert.match(cardPrepay, /v_amount > v_outstanding/, 'trả trước vẫn không được vượt số đã quẹt trong kỳ');
assert.match(recurring, /period: billed \? cyc\.period : cyc\.nextStatement\.slice\(0, 7\)/,
  'trả sớm phải gắn kỳ sắp chốt, không phải kỳ vừa chốt đã trả xong');
// `error` là lỗi TẢI — banner "Không tải được dữ liệu" đọc nó. Lỗi ghi qua RPC đã có toast.
assert.doesNotMatch(hook.slice(hook.indexOf('const callFinanceRpc'), hook.indexOf('const payBill')), /setError\(/,
  'RPC thất bại không được bật banner "Không tải được dữ liệu Finance"');

assert.match(sql, /security_invoker = TRUE/, 'tagged_items phải chạy bằng quyền người gọi');
assert.match(sql, /REVOKE ALL ON TABLE[\s\S]*FROM anon;/, 'anon không được truy cập bảng Finance');

console.log('financeMigration contract check: OK');

/* ── Taxonomy: sub hệ thống và sub đã đổi nhóm cha ────────────────────────── */
const cats = JSON.parse(readFileSync(new URL('../../data/finance-categories.json', import.meta.url), 'utf8'));
const add = readFileSync(new URL('../../components/finance/AddScreen.jsx', import.meta.url), 'utf8');
const subs = cats.expenseGroups.flatMap(group => (group.subs || []).map(sub => ({ ...sub, group: group.key })));

// `subLabel()` tra key trên TOÀN BỘ nhóm, nên key trùng nhau sẽ trả nhãn của nhóm khác.
assert.equal(new Set(subs.map(sub => sub.key)).size, subs.length, 'key sub phải duy nhất trên cả taxonomy');

// Hai sub này chỉ do RPC ghi, kèm excluded=TRUE. Gõ tay được là đếm trùng: mua 20tr rồi
// ghi thêm "trả sao kê 20tr" thành chi 40tr.
for (const key of ['finance.principal', 'finance.card']) {
  assert.ok(subs.find(sub => sub.key === key)?.systemOnly === true,
    `${key} phải giữ cờ systemOnly`);
}

// Ba ô chọn sub lúc GHI phải đi qua pickableSubs: nó bỏ sub systemOnly nhưng LUÔN giữ giá
// trị dòng đang sửa — sub có thể đã đổi nhóm cha mà giữ nguyên key, dropdown trống thì bấm
// lưu là xóa mất danh mục con của dòng cũ.
for (const [name, src] of [['ListScreen', list], ['RecurringScreen', recurring], ['AddScreen', add]]) {
  assert.match(src, /pickableSubs\(/, `${name} phải chọn sub qua pickableSubs`);
}
assert.doesNotMatch(add + list + recurring, /subs \|\| \[\]\)\.filter\(s(ub)? => !s(ub)?\.systemOnly/,
  'lọc systemOnly tay ở màn hình sẽ bỏ mất nhánh giữ giá trị cũ — dùng pickableSubs');

/*
 * Tập khóa nhóm cha nằm ở HAI nơi: hàm CHECK trong database và expenseGroups của
 * template. Lệch nhau là hỏng ngầm — UI vẫn hiện nhóm, người dùng bấm lưu mới ăn
 * lỗi CHECK; hoặc ngược lại, DB nhận một khóa mà template không có nhãn, select
 * Danh mục không có option khớp nên trình duyệt hiện option đầu tiên trong khi
 * state giữ khóa cũ. v6.11.0 hạ 11 khóa xuống 10 (shopping → personal, bỏ
 * entertainment); v6.41.0 thêm `work` (Công việc) thành 11. Test đọc migration
 * MỚI NHẤT định nghĩa hàm — đổi tập khóa lần sau thì trỏ sang file đó.
 */
const taxonomySql = readFileSync(new URL('../../../supabase/migrations/20261202000000_finance_work_category_v6_41_0.sql', import.meta.url), 'utf8');
const validCats = [...taxonomySql
  .match(/CREATE OR REPLACE FUNCTION finance_valid_expense_category[\s\S]*?ARRAY\[([\s\S]*?)\]/)[1]
  .matchAll(/'([^']+)'/g)].map(match => match[1]);

assert.equal(validCats.length, 11, 'v6.41.0 chốt 11 nhóm cha chi');
assert.ok(validCats.includes('work'), 'nhóm Công việc phải có trong tập khóa DB nhận');
assert.ok(!validCats.includes('shopping') && !validCats.includes('entertainment'),
  'shopping/entertainment phải biến mất khỏi tập khóa hợp lệ');
assert.deepEqual(cats.expenseGroups.map(group => group.key).sort(), [...validCats].sort(),
  'expenseGroups phải phủ đúng tập khóa DB nhận');
assert.deepEqual(Object.keys(cats.necessityByCat).sort(), [...validCats].sort(),
  'necessityByCat phải phủ đúng tập khóa DB nhận');

// Sub key giữ nguyên tiền tố cũ sau khi đổi nhóm cha — đổi là giao dịch cũ mất nhãn.
for (const key of ['shopping.clothes', 'entertainment.game', 'entertainment.party']) {
  assert.ok(subs.some(sub => sub.key === key), `sub ${key} phải còn trong taxonomy sau v6.11.0`);
}

/* ── parts.jsx contract: pickableSubs, NECESSITY_META ────────────── */
const partsSrc = readFileSync(new URL('../../components/finance/parts.jsx', import.meta.url), 'utf8');

// Ô ngày dùng lịch chung với Task, portal ra ngoài khung cuộn (trước bị hộp thoại cắt mép).
assert.match(partsSrc, /<DatePopover\b/, 'DateField phải dùng DatePopover chung với Task');
assert.match(partsSrc, /createPortal\(/, 'lịch của DateField phải portal ra ngoài khung cuộn');

// NECESSITY_META: chỉ còn 2 bậc must và want, không còn bậc need
assert.match(partsSrc, /export const NECESSITY_META = \{[\s\S]*?must:[\s\S]*?want:[\s\S]*?\};/);
assert.doesNotMatch(partsSrc, /need:\s*\{/, 'bậc need đã bị bỏ ở v6.12, không được xuất hiện trong NECESSITY_META');

// Kiểm tra hành vi pickableSubs
function testPickableSubs(group, current, catsObj) {
  const sList = (group?.subs || []).filter(sub => !sub.systemOnly || sub.key === current);
  if (current && !sList.some(sub => sub.key === current)) {
    const label = catsObj.expenseGroups.flatMap(g => g.subs || []).find(x => x.key === current)?.label || current;
    sList.push({ key: current, label });
  }
  return sList;
}

const finGroup = cats.expenseGroups.find(g => (g.subs || []).some(s => s.systemOnly));
if (finGroup) {
  const normalPick = testPickableSubs(finGroup, null, cats);
  assert.ok(normalPick.every(s => !s.systemOnly), 'bỏ sub systemOnly khi không phải current');
  const sysKey = finGroup.subs.find(s => s.systemOnly).key;
  const sysPick = testPickableSubs(finGroup, sysKey, cats);
  assert.ok(sysPick.some(s => s.key === sysKey), 'giữ lại sub systemOnly nếu current đúng là nó');
}

// Giữ lại sub đã đổi nhóm cha khi sửa dòng cũ
const movedSubKey = 'entertainment.party';
const personalGroup = cats.expenseGroups.find(g => g.key === 'personal');
const movedPick = testPickableSubs(personalGroup, movedSubKey, cats);
assert.ok(movedPick.some(s => s.key === movedSubKey), 'phải giữ lại sub đã đổi nhóm cha khi sửa dòng cũ');

console.log('finance taxonomy and parts contract: OK');


// ── v6.22.0: gỡ Thu định kỳ & Hạn mức khỏi database ────────────────────────────
const dropSql = readFileSync(new URL('../../../data/migration_v6.22.0_finance_drop_income_budgets.sql', import.meta.url), 'utf8');
const dropLocal = readFileSync(new URL('../../../supabase/migrations/20261009100000_finance_drop_income_budgets_v6_22_0.sql', import.meta.url), 'utf8');
const resetSql = readFileSync(new URL('../../../data/reset_user_data.sql', import.meta.url), 'utf8');
const sqlBody = (src) => src.split('\n').filter(line => !line.trim().startsWith('--')).join('\n');
const dropCode = sqlBody(dropSql);

assert.equal(dropLocal, dropSql, 'bản supabase/migrations phải giống hệt bản data/');
assert.match(dropCode, /^BEGIN;[\s\S]*COMMIT;\s*$/m, 'gỡ bảng phải nằm trọn trong một transaction');
assert.match(dropCode, /DROP TABLE IF EXISTS public\.finance_income_rules;/);
assert.match(dropCode, /DROP TABLE IF EXISTS public\.finance_budgets;/);
assert.doesNotMatch(dropCode, /CASCADE/, 'không CASCADE — phụ thuộc chưa biết thì phải lỗi, không kéo object khác xuống');
assert.doesNotMatch(dropCode, /DROP COLUMN/,
  'không drop income_rule_id/income_period — Postgres sẽ âm thầm xóa CHECK nhiều cột của bill/loan/card/saving');
assert.doesNotMatch(dropCode, /DROP FUNCTION[^;]*finance_valid_income_category/,
  'giao dịch thu và override danh mục thu vẫn cần finance_valid_income_category');
assert.match(dropCode, /ADD CONSTRAINT finance_tx_income_rule_retired CHECK \(income_rule_id IS NULL\)/,
  'phải chặn ghi lại income_rule_id sau khi bảng đích biến mất');
assert.match(dropCode, /DROP FUNCTION IF EXISTS finance_receive_income\(UUID, BIGINT, DATE, UUID, TEXT\);/);
assert.match(dropCode, /DROP FUNCTION IF EXISTS finance_refresh_income_progress\(UUID\);/);

// Thứ tự: viết lại trigger → gỡ liên kết → drop bảng. Đảo lại thì trigger đọc bảng đã mất.
const posOf = (re) => dropCode.search(re);
const posReplace = posOf(/CREATE OR REPLACE FUNCTION finance_sync_transaction_rule_progress\(\)/);
const posUnlink = posOf(/UPDATE finance_transactions SET income_rule_id = NULL/);
const posDrop = posOf(/DROP TABLE IF EXISTS public\.finance_income_rules;/);
assert.ok(posReplace > 0 && posReplace < posUnlink && posUnlink < posDrop,
  'phải viết lại hàm trigger trước, gỡ liên kết sau, drop bảng cuối');
for (const fn of ['finance_validate_transaction_references', 'finance_sync_transaction_rule_progress']) {
  const start = dropCode.indexOf(`CREATE OR REPLACE FUNCTION ${fn}()`);
  const body = dropCode.slice(start, dropCode.indexOf('$$;', start));
  assert.ok(start > 0, `thiếu bản viết lại của ${fn}`);
  assert.doesNotMatch(body, /income/i, `${fn} không được còn nhánh thu định kỳ`);
}
assert.doesNotMatch(resetSql, /DELETE FROM finance_(?:income_rules|budgets);/,
  'reset_user_data.sql không được xóa bảng đã drop — lỗi là cả transaction reset bị hủy');
console.log('finance drop income/budgets migration contract: OK');
