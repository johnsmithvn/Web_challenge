-- ══════════════════════════════════════════════════════════════════════════════
-- LIFE HUB — GHI CHÉP THEO SÁCH v6.45.0: bài Knowledge gắn với một cuốn trong Tủ sách
-- Hành vi: docs/FEATURES.md "Tủ sách" → Ghi chép.
--
-- collections.book_id → books: ghi chú viết ở trang sách và trích dẫn lưu khi đọc.
-- Hiện ở mục "Ghi chép" cuối trang sách; ở /collect vẫn là bài Knowledge bình thường.
-- Xoá sách → bài vẫn còn, chỉ bỏ liên kết (SET NULL). FK hai cột: chỉ gắn được sách của chính mình.
--
-- Additive, không xoá dữ liệu. Idempotent (chạy lại được). Chạy sau 20261222000000_books_v6_43_0.sql.
-- Chạy: psql "$DATABASE_URL" -f supabase/migrations/20261223000000_book_notes_v6_45_0.sql
-- ══════════════════════════════════════════════════════════════════════════════

BEGIN;

ALTER TABLE collections ADD COLUMN IF NOT EXISTS book_id UUID;

ALTER TABLE collections DROP CONSTRAINT IF EXISTS fk_collections_book;
ALTER TABLE collections ADD CONSTRAINT fk_collections_book
  FOREIGN KEY (book_id, user_id) REFERENCES books (id, user_id)
  ON DELETE SET NULL (book_id);

CREATE INDEX IF NOT EXISTS idx_collections_book ON collections (book_id) WHERE book_id IS NOT NULL;

COMMIT;
