-- ═══════════════════════════════════════════════════════════════════
-- LIFE HUB — REVIEW ĐẦU TRANG SÁCH v6.47.0: bài review (Markdown) + audio nghe kèm
-- Hành vi: docs/FEATURES.md "Tủ sách" → Review.
--
-- books.review: nhập từ file .md ở trang sách (Quản lý → Nhập review). Cột riêng với description
--   (giới thiệu theo file sách): "Thêm sách → Cập nhật" chỉ sửa description, không đụng review.
-- books.review_audio: link audio (dòng `audio:` của file review, thường là Google Drive), phát trong popup.
--
-- Additive, không xoá dữ liệu. Idempotent (chạy lại được). Chạy sau 20261222000000_books_v6_43_0.sql.
-- Chạy: psql "$DATABASE_URL" -f supabase/migrations/20261223010000_book_review_v6_47_0.sql
-- ═══════════════════════════════════════════════════════════════════

BEGIN;

ALTER TABLE books ADD COLUMN IF NOT EXISTS review TEXT NOT NULL DEFAULT ''
  CHECK (length(review) <= 12000);

ALTER TABLE books ADD COLUMN IF NOT EXISTS review_audio TEXT
  CHECK (review_audio IS NULL OR (review_audio ~* '^https?://' AND length(review_audio) <= 2000));

COMMIT;
