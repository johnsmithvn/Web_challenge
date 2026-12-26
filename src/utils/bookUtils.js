/**
 * bookUtils.js — Tủ sách (/books): đọc file sách .md, tiến độ, kệ, tìm, xếp, lật trang.
 * Thuần JS (không Supabase / React). Test: src/__tests__/core/bookUtils.test.js
 *
 * ĐỊNH DẠNG FILE SÁCH — một cuốn = một file .md (scripts/books tạo ra, hoặc tự viết):
 *   ---
 *   title: Tên sách                         bắt buộc (thiếu thì lấy tên file)
 *   author: Tác giả
 *   translator: Người dịch
 *   publisher: Nhà xuất bản
 *   description: |                          giới thiệu ngắn
 *     …
 *   cover: data:image/webp;base64,…         bìa (webp / jpeg / png)
 *   source_url: https://drive.google.com/…  bản gốc
 *   ---
 *   # Tên chương                  mục lục cấp 1, mỗi `#` / `##` mở trang mới
 *   ## Chương trong một Phần      mục lục cấp 2 (khi đó `#` ngay trước nó là trang tên Phần)
 *   ### Tiểu mục                  tiêu đề trong chương
 *   > Đề từ ngay sau tên chương
 *   >
 *   > — Người nói                  đoạn riêng, mở đầu bằng "—"
 *   ```poem … ```                 thơ, giữ nguyên xuống dòng
 *   ![Chú thích](data:image/webp;base64,…)   hình (chữ trong ngoặc vuông = chú thích dưới hình)
 *   Câu có chú thích[^1].  …  [^1]: Nội dung chú thích (một dòng)
 *   ***                           ngắt cảnh
 * Không có chương nào: sách chỉ có bìa / bản gốc, thêm link bản gốc sau để mở bằng Google Drive.
 */
import { parseFrontMatter, normalizeNotes } from './kbImportUtils.js';
import { normalizeVi } from './kbDeriveUtils.js';

export const BOOK_LIMITS = {
  title: 300, author: 200, translator: 200, publisher: 200, description: 4000, review: 12000,
  cover: 300000, url: 2000, chapters: 2000, chapterTitle: 300, chapterChars: 5000000,
};
export const WORDS_PER_MINUTE = 230;

const HEADING = /^(#{1,2})[ \t]+(.+?)(?:[ \t]+#+)?[ \t]*$/;
const FENCE = /^[ \t]*(`{3,}|~{3,})/;
const COVER = /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/;

const str = v => (typeof v === 'string' ? v.trim() : '');
const clamp01 = n => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0);

/** Số chữ để tính thời gian đọc: bỏ hình (data URL rất dài) và ký hiệu Markdown. */
export function countWords(md = '') {
  const text = String(md)
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/^\[\^[^\]]+\]:/gm, ' ')
    .replace(/[#>*_`~[\]()|]/g, ' ');
  return (text.match(/\S+/g) || []).length;
}

const trimBlank = lines => lines.join('\n').replace(/^(?:[ \t]*\n)+/, '').replace(/\s+$/, '');

/** Tách thân sách thành chương theo `#` / `##` (bỏ qua dòng trong khối ``` ```). */
export function splitChapters(md = '') {
  const sections = [];
  const pre = [];
  let cur = null;
  let fence = null;
  for (const line of String(md).replace(/\r\n?/g, '\n').split('\n')) {
    const f = line.match(FENCE);
    if (f) {
      if (!fence) fence = f[1][0];
      else if (f[1][0] === fence) fence = null;
    }
    const h = !fence && !f && line.match(HEADING);
    if (h) {
      cur = { level: h[1].length, title: h[2].trim(), lines: [] };
      sections.push(cur);
    } else {
      (cur ? cur.lines : pre).push(line);
    }
  }
  // `##` trước mọi `#` (hoặc sách không dùng `#`) là chương thường, không thuộc Phần nào.
  let seenH1 = false;
  for (const s of sections) {
    if (s.level === 1) seenH1 = true;
    else if (!seenH1) s.level = 1;
  }
  const out = sections.map(s => ({ level: s.level, title: s.title, body: trimBlank(s.lines) }));
  const preBody = trimBlank(pre);
  if (preBody) out.unshift({ level: 1, title: '', body: preBody });
  return out.map((c, idx) => ({ idx, ...c, word_count: countWords(c.body) }));
}

const fileTitle = name => String(name).replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();

/**
 * Đọc một file sách. Trả { meta, chapters, word_count, warnings } hoặc { error }.
 * meta khớp cột bảng books; chapters khớp book_chapters (idx, level, title, body, word_count).
 */
export function parseBook(raw = '', fileName = '') {
  const { data, body } = parseFrontMatter(raw);
  const meta = {
    title: str(data.title) || fileTitle(fileName),
    author: str(data.author),
    translator: str(data.translator),
    publisher: str(data.publisher),
    description: str(data.description),
    cover: str(data.cover) || null,
    source_url: str(data.source_url) || null,
  };
  const L = BOOK_LIMITS;
  if (!meta.title) return { error: 'Thiếu tên sách (title).' };
  for (const key of ['title', 'author', 'translator', 'publisher', 'description']) {
    if (meta[key].length > L[key]) return { error: `Trường ${key} dài quá ${L[key]} ký tự.` };
  }
  if (meta.cover && (!COVER.test(meta.cover) || meta.cover.length > L.cover)) {
    return { error: 'Bìa phải là ảnh data:image/webp|jpeg|png;base64 và nhỏ hơn khoảng 220 KB.' };
  }
  if (meta.source_url && (!/^https?:\/\//i.test(meta.source_url) || meta.source_url.length > L.url)) {
    return { error: 'Link bản gốc (source_url) phải bắt đầu bằng http:// hoặc https://.' };
  }

  const chapters = splitChapters(body);
  if (chapters.length > L.chapters) return { error: `Sách có ${chapters.length} chương, tối đa ${L.chapters}.` };
  for (const c of chapters) {
    const name = c.title || 'Mở đầu';
    if (c.title.length > L.chapterTitle) return { error: `Tên chương "${name.slice(0, 40)}…" dài quá ${L.chapterTitle} ký tự.` };
    if (c.body.length > L.chapterChars) return { error: `Chương "${name}" quá nặng (nhiều hình); tách nhỏ chương hoặc giảm cỡ hình.` };
  }

  const warnings = [];
  if (!chapters.length) warnings.push(meta.source_url ? 'Chỉ có bản gốc, đọc bằng Google Drive.' : 'Chưa có nội dung: thêm link bản gốc sau.');
  return { meta, chapters, word_count: chapters.reduce((n, c) => n + c.word_count, 0), warnings };
}

/** Khoá so trùng: tên + tác giả, bỏ dấu. */
export const bookKey = (title = '', author = '') => `${normalizeVi(title).trim()}|${normalizeVi(author).trim()}`;

/** Thông tin + bìa theo file mới cho cuốn đã có trong tủ (Thêm sách, Ghi đè nội dung; review, ghi chép giữ nguyên).
 *  File không có link bản gốc thì giữ link đang gắn ở trang sách. */
export const bookUpdatePatch = ({ source_url, ...info }) => (source_url ? { ...info, source_url } : info);

// Mục "## Bài liên quan" của bài Knowledge (link [[…]] sang bài khác, trang sách không mở được): tới tên # / ## kế tiếp.
const RELATED = /^##[ \t]+Bài liên quan[^\n]*(?:\n(?!#{1,2}[ \t])[^\n]*)*/gimu;

/**
 * Đọc file review .md cho thẻ đầu trang sách: kiểu bài Knowledge (front matter, dòng `audio:` = link nghe kèm,
 * thường là Google Drive) hoặc Markdown trơn. Bỏ mục "Bài liên quan".
 * @returns {{ review: string, review_audio: string|null } | { error: string }}
 */
export function parseReview(raw = '') {
  const { data, body } = parseFrontMatter(raw);
  const review = String(body).normalize('NFC').replace(/\r\n?/g, '\n').replace(RELATED, '').replace(/\n{3,}/g, '\n\n').trim();
  const audio = str(data.audio) || null;
  if (!review) return { error: 'File không có nội dung review.' };
  if (review.length > BOOK_LIMITS.review) return { error: `Review dài quá ${BOOK_LIMITS.review} ký tự.` };
  if (audio && (!/^https?:\/\//i.test(audio) || audio.length > BOOK_LIMITS.url)) {
    return { error: 'Dòng audio phải là link http:// hoặc https:// (vd link Google Drive của file mp3).' };
  }
  // notes: → Ghi chép của cuốn (BookNotes.addNotes), không vào cột review
  return { review, review_audio: audio, notes: normalizeNotes(data.note, data.notes) };
}

/** Ngược lại `parseReview`: dựng file .md để tải về (sao lưu / chuyển sang cuốn khác), đọc lại bằng chính parseReview. */
export function reviewMarkdown(book) {
  const head = book.review_audio ? `---\naudio: ${book.review_audio}\n---\n\n` : '';
  return `${head}${String(book.review || '').trim()}\n`;
}

/* ── Kệ, tìm, xếp ─────────────────────────────────────────── */
/** 'done' (Đã đọc) | 'reading' (Đang đọc) | 'unread' (Chưa đọc) — suy ra, không có cột trạng thái. */
export const shelfOf = book => (book.finished_at ? 'done' : book.last_read_at ? 'reading' : 'unread');

export function filterBooks(books, query = '') {
  const words = normalizeVi(query).split(/\s+/).filter(Boolean);
  if (!words.length) return books;
  return books.filter(b => {
    const hay = normalizeVi(`${b.title} ${b.author || ''} ${b.translator || ''}`);
    return words.every(w => hay.includes(w));
  });
}

export const BOOK_SORTS = [
  { id: 'recent', label: 'Đọc gần đây' },
  { id: 'added', label: 'Mới thêm' },
  { id: 'title', label: 'Tên' },
];
const time = v => (v ? Date.parse(v) || 0 : 0);

export function sortBooks(books, sort = 'recent') {
  const list = [...books];
  if (sort === 'title') return list.sort((a, b) => a.title.localeCompare(b.title, 'vi'));
  if (sort === 'added') return list.sort((a, b) => time(b.created_at) - time(a.created_at));
  return list.sort((a, b) => (time(b.last_read_at) - time(a.last_read_at)) || (time(b.created_at) - time(a.created_at)));
}

/* ── Tiến độ ──────────────────────────────────────────────── */
// Trang tên Phần (không chữ) vẫn nặng 1 để tiến độ luôn tăng khi lật qua.
const weightsOf = toc => toc.map(c => Math.max(1, c.word_count || 0));

/** Tiến độ cả cuốn (0–1) theo số chữ: các chương trước + phần đã xem của chương `chapter`. */
export function bookProgress(toc, chapter, ratio) {
  if (!toc.length) return 0;
  const w = weightsOf(toc);
  const total = w.reduce((a, b) => a + b, 0);
  const i = Math.min(Math.max(0, chapter), w.length - 1);
  const before = w.slice(0, i).reduce((a, b) => a + b, 0);
  return clamp01((before + clamp01(ratio) * w[i]) / total);
}

/** Ngược của bookProgress: tiến độ (thanh kéo) → { chapter, ratio }. */
export function locateProgress(toc, progress) {
  if (!toc.length) return { chapter: 0, ratio: 0 };
  const w = weightsOf(toc);
  const target = clamp01(progress) * w.reduce((a, b) => a + b, 0);
  let acc = 0;
  for (let i = 0; i < w.length; i++) {
    if (acc + w[i] > target || i === w.length - 1) return { chapter: i, ratio: clamp01((target - acc) / w[i]) };
    acc += w[i];
  }
  return { chapter: 0, ratio: 0 };
}

export const minutesFor = words => Math.round(Math.max(0, words) / WORDS_PER_MINUTE);

export function formatMinutes(min) {
  if (min < 1) return 'dưới 1 phút';
  if (min < 60) return `${min} phút`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} giờ ${m} phút` : `${h} giờ`;
}

/** Chương cấp 1 ngay trước chương cấp 2 là trang tên "Phần". */
export const isPartAt = (toc, i) => toc[i]?.level === 1 && toc[i + 1]?.level === 2;

const TITLE_LABEL = /^((?:chương|phần|quyển|tập|hồi|chapter|part|book)\s+[0-9ivxlcdm]+[a-z]?)\s*[:.\-–—]\s*(.+)$/iu;

/** "Chương 1: Đọc chậm" → { label: 'Chương 1', title: 'Đọc chậm' } để trang mở chương in nhãn nhỏ phía trên. */
export function splitChapterTitle(raw = '') {
  const s = String(raw).trim();
  const m = TITLE_LABEL.exec(s);
  return m ? { label: m[1], title: m[2].trim() } : { label: '', title: s };
}

/** 'en' khi gần như không có chữ có dấu tiếng Việt (để trình đọc ngắt dòng tiếng Anh). */
export function guessLang(text = '') {
  const s = String(text).slice(0, 6000);
  const letters = (s.match(/\p{L}/gu) || []).length;
  const vi = (s.match(/[ăâđêôơưạảãắằặẳẵấầậẩẫẹẻẽếềệểễịỉĩọỏõốồộổỗớờợởỡụủũứừựửữỳýỵỷỹàáèéìíòóùú]/giu) || []).length;
  return letters > 200 && vi / letters < 0.02 ? 'en' : 'vi';
}

/** Đoạn bôi đen trong trình đọc → lời nhắc Knowledge (Tiếp lửa): câu chính một dòng + nguồn "— *Sách* · tác giả · chương". */
export function bookQuote(text, book, chapter) {
  const clean = s => String(s || '').replace(/\s+/g, ' ').trim();
  const source = [`*${clean(book.title)}*`, clean(book.author), clean(chapter)].filter(Boolean);
  return { title: clean(text), body: `— ${source.join(' · ')}` };
}

/** Chia chương thành từng lượt gửi ≤ maxChars (một chương to hơn thì đi một mình). */
export function chunkBySize(chapters, maxChars) {
  const out = [];
  let cur = [];
  let size = 0;
  for (const c of chapters) {
    const n = c.body.length + c.title.length;
    if (cur.length && size + n > maxChars) { out.push(cur); cur = []; size = 0; }
    cur.push(c);
    size += n;
  }
  if (cur.length) out.push(cur);
  return out;
}

/* ── Lật trang ────────────────────────────────────────────── */
// Vị trí = { c: chương, p: trang đầu của màn đang mở }; per = 1 (điện thoại) | 2 (hai trang).
// Mỗi chương bắt đầu ở trang trái; p = -1 nghĩa là "màn cuối của chương", chờ dàn trang xong mới biết.
// c = -1 là bìa trước, c = total là bìa sau (p = 0): sách gập.

export const lastStart = (pages, per) => Math.max(0, Math.floor((Math.max(1, pages) - 1) / per) * per);

/** Tỉ lệ đã lưu → trang đầu màn (làm tròn xuống bội của per). */
export function pageFromRatio(ratio, pages, per) {
  const p = Math.floor(clamp01(ratio) * Math.max(1, pages) + 1e-6);
  return Math.min(lastStart(pages, per), p - (p % per));
}

/** Màn kế tiếp (dir 1) / trước đó (dir -1); null khi đã ở bìa. pagesOf(c) → số trang hoặc null. */
export function stepView(pos, dir, pagesOf, per, total) {
  if (dir > 0) {
    if (pos.c >= total) return null;
    const pages = pos.c < 0 ? null : pagesOf(pos.c);
    if (pages != null && pos.p + per < pages) return { c: pos.c, p: pos.p + per };
    return { c: pos.c + 1, p: 0 };
  }
  if (pos.c < 0) return null;
  if (pos.c < total && pos.p - per >= 0) return { c: pos.c, p: pos.p - per };
  if (pos.c === 0) return { c: -1, p: 0 };
  const prev = pagesOf(pos.c - 1);
  return { c: pos.c - 1, p: prev == null ? -1 : lastStart(prev, per) };
}
