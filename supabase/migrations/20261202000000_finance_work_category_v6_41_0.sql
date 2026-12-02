-- ══════════════════════════════════════════════════════════════════════════════
-- LIFE HUB — NHÓM CHI "CÔNG VIỆC" · v6.41.0
-- Run after 20261125000000_finance_card_prepay_v6_40_0.sql.
--
-- VÌ SAO: chi vì công việc (du lịch công ty, nhậu xã giao, quỹ team, tiếp khách)
-- gần như bắt buộc, khác hẳn chi tự chọn cùng loại. Gộp vào Ăn uống / Giải trí thì
-- báo cáo không trả lời được "đi làm tốn thêm bao nhiêu ngoài lương".
--
-- CHỈ NỚI tập khóa nhóm cha chi: 10 → 11 (thêm `work`). Không đổi dữ liệu nào.
-- Nhãn, màu, icon, danh mục con nằm ở src/data/finance-categories.json.
--
-- Idempotent: chạy lại không đổi gì thêm.
-- Rollback: CREATE OR REPLACE lại hàm với 10 khóa cũ — chỉ được làm khi chưa dòng
-- nào mang category_id = 'work' (CHECK không soi lại dòng cũ, dòng đó sẽ vỡ ở lần
-- UPDATE kế tiếp).
-- ══════════════════════════════════════════════════════════════════════════════

BEGIN;

-- CREATE OR REPLACE chứ không DROP: 5 CHECK constraint đang phụ thuộc hàm này.
CREATE OR REPLACE FUNCTION finance_valid_expense_category(p_category TEXT)
RETURNS BOOLEAN LANGUAGE SQL IMMUTABLE AS $$
  SELECT p_category = ANY(ARRAY[
    'food', 'transport', 'housing', 'personal', 'subscription', 'health',
    'family', 'social', 'work', 'finance', 'other'
  ]);
$$;

-- ── Verify ────────────────────────────────────────────────────────────────────
DO $$
BEGIN
  IF NOT finance_valid_expense_category('work') THEN
    RAISE EXCEPTION 'Migration failed: hàm validate chưa nhận khóa work.';
  END IF;
  IF NOT finance_valid_expense_category('personal') OR finance_valid_expense_category('shopping') THEN
    RAISE EXCEPTION 'Migration failed: tập khóa cũ bị đổi ngoài ý muốn.';
  END IF;
END
$$;

COMMIT;
