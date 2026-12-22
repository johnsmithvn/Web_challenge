import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase, isSupabaseEnabled } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { logger } from '../utils/logger';
import { chunkBySize } from '../utils/bookUtils';

/**
 * useBooks — Tủ sách (bảng `books` + `book_chapters`).
 * Danh sách sách tải một lần (không kèm nội dung); mục lục và từng chương chỉ tải khi mở đọc.
 */
const LIST_COLUMNS = 'id, title, author, translator, publisher, description, cover, source_url, chapter_count, '
  + 'word_count, pos_chapter, pos_ratio, progress, last_read_at, finished_at, created_at';
const SEND_CHARS = 1500000; // mỗi lượt gửi chương ≤ ~1,5 MB chữ (chương có hình là data URL)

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
    let sent = 0;
    for (const part of chunkBySize(chapters, SEND_CHARS)) {
      const { error: partError } = await supabase.from('book_chapters').insert(part.map(c => ({
        user_id: userId, book_id: book.id, idx: c.idx, level: c.level, title: c.title, body: c.body, word_count: c.word_count,
      })));
      if (partError) {
        logger.error('[useBooks] chapters error:', partError.message);
        await supabase.from('books').delete().eq('id', book.id).eq('user_id', userId);
        return { error: `Không lưu được "${meta.title}" (dừng ở chương ${sent + 1}), đã huỷ cuốn này. Thử lại.` };
      }
      sent += part.length;
      onProgress?.(sent, chapters.length);
    }
    setList(prev => [book, ...prev]);
    return { book };
  }, [enabled, userId, setList]);

  /** Sửa vài cột (link bản gốc, đã đọc, vị trí đọc). Optimistic; lỗi thì trả đúng các cột đó về cũ. */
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
    deleteBook,   // (id) => Promise<boolean>
  };
}
