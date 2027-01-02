-- ============================================================================
-- v6.50.0 — Module Chốn đổi tên thành Places: đổi chữ do hàm light_place ghi ra.
--
-- Chỉ đổi 2 câu: ghi chú của giao dịch Tài chính ("Places · <tên>") và lỗi "Không tìm thấy chỗ này".
-- Thân hàm còn lại y nguyên bản v6.38.0. Không đổi bảng, không đụng dữ liệu đã lưu (giao dịch cũ giữ ghi chú cũ).
-- CREATE OR REPLACE giữ nguyên quyền đã cấp. Chạy lại nhiều lần được. App vẫn chạy bình thường khi chưa chạy file này.
-- ============================================================================
BEGIN;

CREATE OR REPLACE FUNCTION light_place(
  p_place_id       UUID,
  p_visited_on     DATE     DEFAULT CURRENT_DATE,
  p_rating         SMALLINT DEFAULT NULL,
  p_revisit        TEXT     DEFAULT NULL,
  p_dishes         TEXT[]   DEFAULT '{}',
  p_liked_dishes   TEXT[]   DEFAULT '{}',
  p_party_size     SMALLINT DEFAULT NULL,
  p_note           TEXT     DEFAULT '',
  p_photos         TEXT[]   DEFAULT '{}',
  p_spent          BIGINT   DEFAULT NULL,
  p_to_finance     BOOLEAN  DEFAULT FALSE,
  p_category_id    TEXT     DEFAULT NULL,
  p_subcategory_id TEXT     DEFAULT NULL,
  p_necessity      TEXT     DEFAULT NULL
)
RETURNS place_visits LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE
  v_user  UUID := auth.uid();
  v_name  TEXT;
  v_tx_id UUID;
  v_visit place_visits;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Cần đăng nhập.' USING ERRCODE = 'insufficient_privilege';
  END IF;

  -- RLS chỉ cho thấy chỗ của chính user: không thấy = không phải của mình.
  SELECT name INTO v_name FROM places
   WHERE id = p_place_id AND user_id = v_user AND archived_at IS NULL;
  IF v_name IS NULL THEN
    RAISE EXCEPTION 'Không tìm thấy chỗ này (có thể đã vào Thùng rác).' USING ERRCODE = 'no_data_found';
  END IF;

  IF p_to_finance THEN
    IF p_spent IS NULL OR p_spent <= 0 THEN
      RAISE EXCEPTION 'Nhập chi phí lớn hơn 0 để ghi vào Tài chính.' USING ERRCODE = 'invalid_parameter_value';
    END IF;
    IF p_category_id IS NULL OR p_necessity IS NULL THEN
      RAISE EXCEPTION 'Thiếu danh mục Tài chính.' USING ERRCODE = 'invalid_parameter_value';
    END IF;
    INSERT INTO finance_transactions (user_id, amount, occurred_at, type, category_id, subcategory_id,
                                      necessity, merchant, note)
    VALUES (v_user, p_spent, COALESCE(p_visited_on, CURRENT_DATE), 'expense', p_category_id, p_subcategory_id,
            p_necessity, left(v_name, 120), 'Places · ' || v_name)
    RETURNING id INTO v_tx_id;
  END IF;

  INSERT INTO place_visits (user_id, place_id, visited_on, rating, revisit, dishes, liked_dishes,
                            party_size, note, photos, spent, finance_tx_id)
  VALUES (v_user, p_place_id, COALESCE(p_visited_on, CURRENT_DATE), p_rating, p_revisit,
          COALESCE(p_dishes, '{}'), COALESCE(p_liked_dishes, '{}'), p_party_size,
          COALESCE(p_note, ''), COALESCE(p_photos, '{}'), p_spent, v_tx_id)
  RETURNING * INTO v_visit;

  RETURN v_visit;
END;
$$;

COMMENT ON FUNCTION light_place(UUID, DATE, SMALLINT, TEXT, TEXT[], TEXT[], SMALLINT, TEXT, TEXT[], BIGINT, BOOLEAN, TEXT, TEXT, TEXT) IS
  'Ghi một lần đến: place_visits và (nếu p_to_finance) giao dịch chi finance_transactions trong một transaction.';
COMMENT ON TABLE places IS
  'Places: chỗ muốn đến / đã đến. Đã đến = có place_visits. archived_at khác NULL = trong Thùng rác.';

COMMIT;
