import { useCallback, useState } from 'react';

/**
 * useBookPrefs — tuỳ chọn của Tủ sách trong localStorage `vl_books` (một khoá cho cả module):
 * view 'shelf'|'list' · sort · mode 'flip'|'scroll' · theme 'auto'|'paper'|'sepia'|'night' · size (px).
 * Ghi luôn gộp với bản đang lưu, nên trang thư viện và trình đọc cùng ghi không đè mất của nhau.
 */
const KEY = 'vl_books';
export const FONT_SIZES = [15, 16, 17, 18, 19, 20, 22, 24];
const ALLOWED = {
  view: ['shelf', 'list'],
  sort: ['recent', 'added', 'title'],
  mode: ['flip', 'scroll'],
  theme: ['auto', 'paper', 'sepia', 'night'],
};

function read() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { saved = {}; }
  const prefs = { view: 'shelf', sort: 'recent', mode: 'flip', theme: 'auto', size: window.innerWidth < 640 ? 17 : 18 };
  for (const [k, list] of Object.entries(ALLOWED)) if (list.includes(saved[k])) prefs[k] = saved[k];
  if (FONT_SIZES.includes(saved.size)) prefs.size = saved.size;
  return prefs;
}

export function useBookPrefs() {
  const [prefs, setPrefs] = useState(read);
  const update = useCallback((patch) => {
    const next = { ...read(), ...patch };
    localStorage.setItem(KEY, JSON.stringify(next));
    setPrefs(next);
  }, []);
  return [prefs, update];
}
