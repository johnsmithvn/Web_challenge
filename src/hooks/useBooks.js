import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase, isSupabaseEnabled } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { logger } from '../utils/logger';
import { chunkBySize, bookUpdatePatch } from '../utils/bookUtils';

/**
 * useBooks — Tủ sách (bảng `books` + `book_chapters`).
 * Danh sách sách tải một lần (không kèm nội dung); mục lục và từng chương chỉ tải khi mở đọc.
 */
const LIST_COLUMNS = 'id, title, author, translator, publisher, description, review, review_audio, cover, source_url, chapter_count, '
  + 'word_count, pos_chapter, pos_ratio, progress, last_read_at, finished_at, created_at';
const SEND_CHARS = 1500000; // mỗi lượt gửi chương ≤ ~1,5 MB chữ (chương có hình là data URL)

/** Gửi chương theo lượt. @returns {Promise<number>} số chương đã gửi (ít hơn tổng = lỗi, đã ghi log) */
async function sendChapters(userId, bookId, chapters, onProgress) {
  let sent = 0;
  for (const part of chunkBySize(chapters, SEND_CHARS)) {
    const { error } = await supabase.from('book_chapters').insert(part.map(c => ({
      user_id: userId, book_id: bookId, idx: c.idx, level: c.level, title: c.title, body: c.body, word_count: c.word_count,
    })));
    if (error) {
      logger.error('[useBooks] chapters error:', error.message);
      return sent;
    }
    sent += part.length;
    onProgress?.(sent, chapters.length);
  }
  return sent;
}

export function useBooks() {
  const { user } = useAuth();
  const enabled = isSupabaseEnabled && !!user;
  const userId = user?.id;

  // Danh sách nhớ của user nào: phản hồi trễ của user trước không lọt vào (như useSnippets).
  const [state, setState] = useState({ userId: null, list: [] });
  const books = useMemo(
    () => (enabled && state.userId === userId ? state.list : []),
    [enabled, userId, state],
  );
  const isLoading = enabled && state.userId !== userId;
  const setList = useCallback(fn => setState(prev => ({ ...prev, list: fn(prev.list) })), []);

  useEffect(() => {
    if (!enabled) return undefined;
    let live = true;
    supabase.from('books').select(LIST_COLUMNS).eq('user_id', userId).then(({ data, error }) => {
      if (!live) return;
      if (error) logger.error('[useBooks] fetch error:', error.message);
      setState({ userId, list: error ? [] : data || [] });
    });
    return () => { live = false; };
  }, [enabled, userId]);

  /** Mục lục (không kèm nội dung). @returns {Promise<{ toc?: Array, error?: string }>} */
  const loadToc = useCallback(async (bookId) => {
    const { data, error } = await supabase.from('book_chapters')
      .select('idx, level, title, word_count')
      .eq('book_id', bookId).eq('user_id', userId)
      .order('idx', { ascending: true });
    if (error) {
      logger.error('[useBooks] toc error:', error.message);
      return { error: 'Không tải được mục lục. Thử lại.' };
    }
    return { toc: data || [] };
  }, [userId]);

  /** Nội dung một chương. @returns {Promise<{ body?: string, error?: string }>} */
  const loadChapter = useCallback(async (bookId, idx) => {
    const { data, error } = await supabase.from('book_chapters')
      .select('body')
      .eq('book_id', bookId).eq('user_id', userId).eq('idx', idx)
      .single();
    if (error) {
      logger.error('[useBooks] chapter error:', error.message);
      return { error: 'Không tải được chương này. Thử lại.' };
    }
    return { body: data.body };
  }, [userId]);

  /**
   * Thêm một cuốn đã đọc bằng parseBook. Gửi chương theo lượt; lỗi giữa chừng thì xoá cuốn
   * (chương đã gửi xoá theo) để không còn sách thiếu chương.
   * @returns {Promise<{ book?: Object, error?: string }>}
   */
  const addBook = useCallback(async ({ meta, chapters, word_count }, onProgress) => {
    if (!enabled) return { error: 'Cần đăng nhập.' };
    const { data: book, error } = await supabase.from('books')
      .insert({ ...meta, user_id: userId, chapter_count: chapters.length, word_count })
      .select(LIST_COLUMNS).single();
    if (error) {
      logger.error('[useBooks] add error:', error.message);
      return { error: `Không lưu được "${meta.title}". Thử lại.` };
    }
    const sent = await sendChapters(userId, book.id, chapters, onProgress);
    if (sent < chapters.length) {
      await supabase.from('books').delete().eq('id', book.id).eq('user_id', userId);
      return { error: `Không lưu được "${meta.title}" (dừng ở chương ${sent + 1}), đã huỷ cuốn này. Thử lại.` };
    }
    setList(prev => [book, ...prev]);
    return { book };
  }, [enabled, userId, setList]);

  /** Sửa vài cột (link bản gốc, review, đã đọc, vị trí đọc). Optimistic; lỗi thì trả đúng các cột đó về cũ. */
  const updateBook = useCallback(async (id, patch) => {
    if (!enabled) return { error: 'Cần đăng nhập.' };
    const before = books.find(b => b.id === id);
    if (!before) return { error: 'Không thấy cuốn sách này.' };
    setList(prev => prev.map(b => (b.id === id ? { ...b, ...patch } : b)));
    const { error } = await supabase.from('books').update(patch).eq('id', id).eq('user_id', userId);
    if (error) {
      logger.error('[useBooks] update error:', error.message);
      const old = Object.fromEntries(Object.keys(patch).map(k => [k, before[k]]));
      setList(prev => prev.map(b => (b.id === id ? { ...b, ...old } : b)));
      return { error: 'Không lưu được. Thử lại.' };
    }
    return {};
  }, [enabled, userId, books, setList]);

  /**
   * Ghi đè toàn bộ nội dung một cuốn đã có trong tủ (file .md mới, thường là bản tách lại của cùng cuốn; cuốn 0 chương thì là nạp): xoá hết
   * chương cũ, nạp chương mới + cập nhật thông tin; chỗ đang đọc và Đã đọc về lại đầu sách (cấu trúc chương có thể
   * đã đổi khác hẳn). Review, ghi chép, trích dẫn đã lưu không đụng (gắn theo cuốn, không theo chương).
   * Lỗi giữa chừng → cuốn về 0 chương (gọi lại được, người gọi đã hỏi xác nhận trước khi gọi hàm này).
   * @returns {Promise<{error?: string}>}
   */
  const replaceBookContent = useCallback(async (id, { meta, chapters, word_count }, onProgress) => {
    if (!enabled) return { error: 'Cần đăng nhập.' };
    const reset = { pos_chapter: 0, pos_ratio: 0, progress: 0, last_read_at: null, finished_at: null };
    const { error: delError } = await supabase.from('book_chapters').delete().eq('book_id', id).eq('user_id', userId);
    if (delError) {
      logger.error('[useBooks] replace delete error:', delError.message);
      return { error: 'Không xoá được nội dung cũ. Thử lại.' };
    }
    const sent = await sendChapters(userId, id, chapters, onProgress);
    if (sent < chapters.length) {
      await supabase.from('book_chapters').delete().eq('book_id', id).eq('user_id', userId);
      await updateBook(id, { chapter_count: 0, word_count: 0, ...reset });
      return { error: `Không nạp được nội dung mới "${meta.title}" (dừng ở chương ${sent + 1}); cuốn tạm về 0 chương, thử lại.` };
    }
    return updateBook(id, { ...bookUpdatePatch(meta), chapter_count: chapters.length, word_count, ...reset });
  }, [enabled, userId, updateBook]);

  /** Xoá hẳn cuốn sách và mọi chương (người gọi đã hỏi xác nhận). */
  const deleteBook = useCallback(async (id) => {
    if (!enabled) return false;
    const backup = books;
    setList(prev => prev.filter(b => b.id !== id));
    const { error } = await supabase.from('books').delete().eq('id', id).eq('user_id', userId);
    if (error) {
      logger.error('[useBooks] delete error:', error.message);
      setList(() => backup);
      return false;
    }
    return true;
  }, [enabled, userId, books, setList]);

  return {
    books,        // chưa xếp; xếp / lọc / chia kệ ở bookUtils
    isLoading,
    loadToc,      // (bookId) => Promise<{toc?, error?}>
    loadChapter,  // (bookId, idx) => Promise<{body?, error?}>
    addBook,      // (parsed, onProgress?) => Promise<{book?, error?}>
    updateBook,   // (id, patch) => Promise<{error?}>
    replaceBookContent, // (id, parsed, onProgress?) => Promise<{error?}> — thay hết chương (Ghi đè nội dung, Thêm sách với cuốn đã có)
    deleteBook,   // (id) => Promise<boolean>
  };
}
