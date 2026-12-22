-- ══════════════════════════════════════════════════════════════════════════════
-- LIFE HUB — TỦ SÁCH v6.43.0: thư viện sách đọc ngay trong app (/books)
-- Hành vi: docs/FEATURES.md "Tủ sách". Định dạng file sách: đầu src/utils/bookUtils.js.
--
-- 1. `books`         — một cuốn: thông tin, bìa (data URL nhỏ), link bản gốc, vị trí đang đọc.
-- 2. `book_chapters` — nội dung từng chương (Markdown, hình là data URL), tải từng chương khi đọc.
--
-- Kệ "Đang đọc / Chưa đọc / Đã đọc" KHÔNG có cột: app suy ra từ last_read_at / finished_at.
-- Sách chỉ có bản gốc (scan) = 0 chương + source_url (xem bằng Google Drive).
-- Không dùng Supabase Storage (gói free): hình nằm trong body dạng data URL.
--
-- Additive, không xoá dữ liệu. Idempotent (chạy lại được).
-- Chạy: psql "$DATABASE_URL" -f supabase/migrations/20261222000000_books_v6_43_0.sql
-- ══════════════════════════════════════════════════════════════════════════════

BEGIN;

-- ── 1. books ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS books (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title         TEXT NOT NULL CHECK (length(btrim(title)) BETWEEN 1 AND 300),
  author        TEXT NOT NULL DEFAULT '' CHECK (length(author) <= 200),
  translator    TEXT NOT NULL DEFAULT '' CHECK (length(translator) <= 200),
  publisher     TEXT NOT NULL DEFAULT '' CHECK (length(publisher) <= 200),
  description   TEXT NOT NULL DEFAULT '' CHECK (length(description) <= 4000),
  cover         TEXT CHECK (cover IS NULL OR (cover ~ '^data:image/(webp|jpeg|png);base64,' AND length(cover) <= 300000)),
  source_url    TEXT CHECK (source_url IS NULL OR (source_url ~* '^https?://' AND length(source_url) <= 2000)),
  chapter_count SMALLINT NOT NULL DEFAULT 0 CHECK (chapter_count BETWEEN 0 AND 2000),
  word_count    INTEGER NOT NULL DEFAULT 0 CHECK (word_count >= 0),
  pos_chapter   SMALLINT NOT NULL DEFAULT 0 CHECK (pos_chapter >= 0),
  pos_ratio     REAL NOT NULL DEFAULT 0 CHECK (pos_ratio BETWEEN 0 AND 1),
  progress      REAL NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 1),
  last_read_at  TIMESTAMPTZ,
  finished_at   TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_books_id_user UNIQUE (id, user_id)            -- đích FK hai cột của book_chapters
);

CREATE INDEX IF NOT EXISTS idx_books_user ON books (user_id, created_at DESC);

COMMENT ON TABLE books IS
  'Tủ sách: một cuốn. Kệ suy ra: finished_at = Đã đọc, last_read_at = Đang đọc, còn lại Chưa đọc. 0 chương + source_url = chỉ có bản gốc.';
COMMENT ON COLUMN books.pos_ratio IS
  'Vị trí trong chương pos_chapter (0–1, đầu trang đang mở). Theo tỉ lệ, không theo số trang, vì số trang đổi theo cỡ chữ / màn hình.';

-- ── 2. book_chapters ─────────────────────────────────────────────────────────
-- level 1 = chương (hoặc Phần nếu ngay sau là chương level 2); level 2 = chương trong một Phần.
CREATE TABLE IF NOT EXISTS book_chapters (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  book_id    UUID NOT NULL,
  idx        SMALLINT NOT NULL CHECK (idx BETWEEN 0 AND 1999),
  level      SMALLINT NOT NULL DEFAULT 1 CHECK (level IN (1, 2)),
  title      TEXT NOT NULL DEFAULT '' CHECK (length(title) <= 300),
  body       TEXT NOT NULL DEFAULT '' CHECK (length(body) <= 5000000),
  word_count INTEGER NOT NULL DEFAULT 0 CHECK (word_count >= 0),
  CONSTRAINT uq_book_chapters_idx UNIQUE (book_id, idx),
  CONSTRAINT fk_book_chapters_book FOREIGN KEY (book_id, user_id)
    REFERENCES books (id, user_id) ON DELETE CASCADE
);

COMMENT ON TABLE book_chapters IS
  'Nội dung một chương (Markdown). FK (book_id, user_id) nên luôn cùng chủ với cuốn sách; xoá sách → xoá chương.';

-- ── RLS + grants ─────────────────────────────────────────────────────────────
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['books', 'book_chapters'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I', t || '_select_own', t);
    EXECUTE format('CREATE POLICY %I ON %I FOR SELECT USING (user_id = auth.uid())', t || '_select_own', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I', t || '_insert_own', t);
    EXECUTE format('CREATE POLICY %I ON %I FOR INSERT WITH CHECK (user_id = auth.uid())', t || '_insert_own', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I', t || '_update_own', t);
    EXECUTE format('CREATE POLICY %I ON %I FOR UPDATE USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid())', t || '_update_own', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I', t || '_delete_own', t);
    EXECUTE format('CREATE POLICY %I ON %I FOR DELETE USING (user_id = auth.uid())', t || '_delete_own', t);
    -- config.toml đặt auto_expose_new_tables = false: cấp quyền tường minh, không cho anon.
    EXECUTE format('REVOKE ALL ON TABLE %I FROM anon, public', t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE %I TO authenticated', t);
  END LOOP;
END
$$;

-- ── VERIFY ───────────────────────────────────────────────────────────────────
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['books', 'book_chapters'] LOOP
    IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid = to_regclass('public.' || t)) THEN
      RAISE EXCEPTION 'Books migration failed: RLS is off on %.', t;
    END IF;
    IF (SELECT count(*) FROM pg_policies WHERE schemaname = 'public' AND tablename = t) <> 4 THEN
      RAISE EXCEPTION 'Books migration failed: % must have exactly 4 policies.', t;
    END IF;
    IF has_table_privilege('anon', 'public.' || t, 'SELECT') THEN
      RAISE EXCEPTION 'Books migration failed: anon can read %.', t;
    END IF;
  END LOOP;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_book_chapters_book') THEN
    RAISE EXCEPTION 'Books migration failed: fk_book_chapters_book is missing.';
  END IF;
END
$$;

COMMIT;

-- ── ROLLBACK (xoá mọi sách và chương đã thêm — CHỈ khi user đồng ý) ───────────
-- DROP TABLE IF EXISTS book_chapters;
-- DROP TABLE IF EXISTS books;
