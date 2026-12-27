/**
 * scripts/books/extract.js — tách sách PDF thành file .md cho Tủ sách (/books).
 * Chạy trên máy, không ship vào app. Định dạng .md: đầu src/utils/bookUtils.js; mỗi file ra được kiểm lại bằng
 * chính parseBook của app.
 *
 *   npm run book:extract -- "<file.pdf | thư mục>" [--out <thư mục>] [--only <chữ trong tên file>]
 *
 * - Mặc định ghi vào <thư mục sách>/da-tach/<tên file>.md (ghi đè).
 * - <thư mục ra>/books-meta.json (nếu có) đè thông tin tự đoán, theo tên file PDF:
 *     { "<tên file>.pdf": { "title", "author", "translator", "publisher", "description", "source_url", "cover", "skip": true } }
 *   "cover": file ảnh bìa (jpg / png / webp, đường dẫn tính từ thư mục ra), cho PDF không có trang bìa.
 *   "chapters": chia chương bằng tay khi tự đoán sai (sách scan): [{ "at": "<regex đoạn mở chương>", "title" | "titles": [...] | "drop": true, "above": true, "last": true }]
 *   — xem setChapters.
 * - Sách scan không có lớp chữ, chữ OCR hỏng hoặc bảng mã TCVN3 (.Vn…), VNI → vẽ từng trang rồi đọc chữ bằng Tesseract
 *   (tesseract.js + dữ liệu tiếng Việt trong node_modules, không tải gì từ mạng); mất hình / bảng trong trang.
 *   Font bảng mã ghép AVn… đổi sang Unicode; lớp chữ OCR ẩn còn tốt thì dùng.
 *
 * Cách làm: đọc chữ + vị trí + font từng trang (pdfjs) → bỏ dòng đầu / chân trang, số trang, watermark lặp lại → ghép
 * dòng thành đoạn → chia chương theo mục lục PDF (hoặc theo tiêu đề "Chương n" / cỡ chữ lớn) → đề từ, thơ, chú thích
 * cuối trang, hình (ảnh nhúng nén webp; bảng / sơ đồ vẽ bằng nét thì chụp lại vùng đó) → Markdown.
 */
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import { createScheduler, createWorker, OEM } from 'tesseract.js';
import { parseBook } from '../../src/utils/bookUtils.js';
import { normalizeVi } from '../../src/utils/kbDeriveUtils.js';

const { OPS } = pdfjs;
const PDFJS = fileURLToPath(new URL('../../node_modules/pdfjs-dist/', import.meta.url)).replaceAll('\\', '/');
const USAGE = 'Cách dùng: npm run book:extract -- "<file.pdf | thư mục>" [--out <thư mục>] [--only <chữ trong tên file>]';

const IMG = { maxW: 900, maxH: 1300, q: 75 };        // ảnh nhúng
const FIG = { scale: 2, maxW: 1100, q: 88 };          // bảng / sơ đồ vẽ bằng nét: chụp vùng
const COVER = { w: 480, q: 72, maxChars: 200000 };    // app nhận bìa ≤ 300 000 ký tự
const CHAPTER_MAX = 4800000;                          // app nhận chương ≤ 5 000 000 ký tự
const OCR = {                                         // sách scan: vẽ trang ×3 → Tesseract; bỏ dòng độ tin < 50, tên chương < 80 → "Phần n"
  scale: 3, conf: 50, titleConf: 80, workers: Math.max(1, Math.min(8, os.cpus().length - 2)),
  lang: fileURLToPath(new URL('../../node_modules/@tesseract.js-data/vie/4.0.0_best_int', import.meta.url)),
};
const PAINT = new Set([OPS.stroke, OPS.closeStroke, OPS.fill, OPS.eoFill, OPS.fillStroke, OPS.eoFillStroke,
  OPS.closeFillStroke, OPS.closeEOFillStroke]);

const CHAPTER_RE = /^(chương|chapter|phần|part|quyển|tập|hồi|book)\s+([0-9]{1,3}|[ivxlcdm]{1,6}|một|hai|ba|bốn|năm|sáu|bảy|tám|chín|mười|thứ\s*\p{L}+|one|two|three|four|five|six|seven|eight|nine|ten|first|second|third)(?![\p{L}\p{N}])/iu; // không dùng \b: JS chỉ coi chữ ASCII là chữ
const LABEL_ONLY = /^(chương|chapter|phần|part|quyển|tập|hồi|book)\s+(thứ\s*\p{L}+|\S+?)[.:]?$/iu;
const PART_RE = /^(phần|part|quyển|book)\b/iu;
const FRONT_RE = /^(lời (nói đầu|giới thiệu|tựa|mở đầu|cảm ơn|tác giả|bạt|kết|người dịch|dẫn)|giới thiệu|mở đầu|tựa|kết luận|phần kết|phụ lục|đề tặng|về tác giả|tiểu tự|preface|foreword|introduction|prologue|epilogue|afterword|acknowledg|appendix|conclusion)/iu;
const SKIP_TITLE = /^(thông tin (ebook|sách)|mục lục|table of contents|contents)$/iu;
// tên mục trên trang thông tin sách ("Tác giả: …"), so sau normalizeVi; hội thoại "Anh: …" / "Tôi: …" không tính
const INFO_KEY = /^(ten (sach|ebook|goc|truyen)|nguyen tac|tac gia|(nguoi |bien )?dich( gia| thuat)?|hieu dinh|bien tap|trinh bay|(ve )?bia|minh hoa|chiu trach nhiem.*|(nha |nam |ngay )?xuat ban|nxb|(cong ty |nha |nam |ngay )?phat hanh|tai ban.*|the loai|hinh thuc|so trang|kho( sach)?|kich thuoc|trong luong.*|gia( bia)?|isbn|nguon( truyen)?|sua (chinh ta|ban in)|soat loi|chup pic|danh may|.*e-?book.*|website|e-?mail|fanpage|dia chi|dt|dien thoai|fax|https?|author|translator|publisher)$/;
const JUNK_TITLE = /^(img|dsc|scan|binder|page|untitled)[\W_]*\d*|_\d+$|\.(pdf|jpe?g|png|tiff?)$|^\d{6,}|_compress/iu;
const PAGE_NO = /^[\s\-–—|•·.[\]()]*(?:trang|page|tr\.)?\s*(\d{1,4}|[ivxlcdm]{1,7})(\s*(\/|of|trên)\s*\d{1,4})?[\s\-–—|•·.[\]()]*$/iu;
const CREDIT = /(^(dịch giả|người dịch|biên dịch)\s*:|e-?book|ghé thăm|mời (các )?bạn|chào mừng (các )?bạn|tải (sách|ebook|miễn phí)|download|sưu tầm|nguồn truyện|tạo ebook|thư viện (sách|ebook|online))/iu;
const WATERMARK = /(www\.|https?:\/\/|\.(com|vn|net|org|info)\b|e-?book|thư viện|tải sách|sưu tầm|nguồn truyện)/iu;
const SCENE = /^(([*•·⁂~＊◆❖✽✻☆★●○◇#=-]\s*){1,7}|[-–—~]*\s*o\s*0\s*o\s*[-–—~]*|oOo|0o0)$/iu;
const BULLET = /^[•●▪■◆♦❖➢►✓✔◦‣]\s*/u;
const CAPTION_RE = /^(hình|ảnh|hình ảnh|biểu đồ|bảng|sơ đồ|minh họa|minh hoạ|figure|fig\.|table|chart|plate)\s*[\dIVX.:–-]/iu;
const VI_CHARS = /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹàáèéìíòóùúýãõĩũ]/giu;
const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };

/* ── Hình học, thống kê ───────────────────────────────────── */
const mul = (m, n) => [
  m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5],
];
function boxOf(m, x0, y0, x1, y1) {
  const xs = [], ys = [];
  for (const [x, y] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) {
    xs.push(m[0] * x + m[2] * y + m[4]);
    ys.push(m[1] * x + m[3] * y + m[5]);
  }
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
}
const clip = (b, W, H) => ({ x0: Math.max(0, b.x0), y0: Math.max(0, b.y0), x1: Math.min(W, b.x1), y1: Math.min(H, b.y1) });
const area = b => Math.max(0, b.x1 - b.x0) * Math.max(0, b.y1 - b.y0);
const near = (a, b, d) => a.x0 - d <= b.x1 && b.x0 - d <= a.x1 && a.y0 - d <= b.y1 && b.y0 - d <= a.y1;
function modeOf(pairs, step) {
  const m = new Map();
  let best = null, bestW = -1;
  for (const [v, w] of pairs) {
    const k = Math.round(v / step) * step;
    const t = (m.get(k) || 0) + w;
    m.set(k, t);
    if (t > bestW) { bestW = t; best = k; }
  }
  return best;
}
function quantile(vals, q) {
  if (!vals.length) return 0;
  const s = [...vals].sort((a, b) => a - b);
  return s[Math.round(q * (s.length - 1))];
}
const spread = (n, k) => [...new Set(Array.from({ length: Math.min(n, k) }, (_, i) => 1 + Math.floor((i + 0.5) * n / Math.min(n, k))))];

/* ── Chữ ──────────────────────────────────────────────────── */
const cleanStr = s => s
  .replace(/[\u00AD\u200B-\u200D\u2060\uFEFF]/g, '')
  .replace(/[\u00A0\u2007\u202F]/g, ' ')
  .replace(/\u01A3/g, 'ư').replace(/\u01A2/g, 'Ư')                    // ƣ/Ƣ: font ánh xạ nhầm chữ ư
  .replace(/[\uF0B7\uF0A7\uF076\uF0D8\uF0FC\uF0A8\uF06C\uF06E]/g, '•')  // dấu chấm đầu dòng của font Symbol/Wingdings
  .replace(/[\uE000-\uF8FF]/g, '')
  .replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, ''); // eslint-disable-line no-control-regex
/** Font lỗi bảng mã (sách vnthuquan cũ): vài chữ Việt ra chữ Kirin / dấu kết hợp; font thường còn tráo à→Ơ, â→ơ. */
const GLYPH_FIX = { 'ѫ': 'ơ', 'Ѫ': 'Ơ', 'ӡ': 'ờ', 'Ӡ': 'Ờ', '\u0365': 'ờ', 'ӣ': 'ở', 'Ӣ': 'Ở', '\u0367': 'ở', 'ҥ': 'ạ', 'Ҥ': 'Ạ', 'ҧ': 'ả', 'Ҧ': 'Ả', 'ӧ': 'ợ', 'Ӧ': 'Ợ', 'ө': 'ụ', 'Ө': 'Ụ' };
const GLYPH_RE = /[ѫѪӡӠӣӢҥҤҧҦӧӦөӨ]|\u0365|\u0367/gu;
const fixGlyphs = (s, swap) => (swap ? s.normalize('NFC').replace(/[Ơơ]/g, c => (c === 'Ơ' ? 'à' : 'â')) : s).replace(GLYPH_RE, c => GLYPH_FIX[c]);
/** Font AVn… (AVnPalatino2, AVnGiovanni, AVnSwiss…): bảng mã ghép trên Latin-1 — chữ có mũ / râu, đ và i có dấu là một ký tự,
 *  dấu thanh là ký tự rời đi sau nguyên âm (ba bộ vị trí, cùng nghĩa: sắc huyền hỏi ngã nặng). */
const AVN_FONT = /(^|\+)AVn[A-Z]/;
const AVN = Object.fromEntries([
  ...[...'àêïöùúûñòóôõÀÊÏÖÙÚÛÑÒÓÔÕ'].map((c, i) => [c, [...'đâêôăơưíìỉĩịĐÂÊÔĂƠƯÍÌỈĨỊ'][i]]),
  ...[...'áâãäåæçèéëìíîÁÂÃÄÅÆÇÈÉËÌÍÎ'].map((c, i) => [c, '\u0301\u0300\u0309\u0303\u0323\u0301\u0300\u0309\u0303\u0301\u0300\u0309\u0303'[i % 13]]),
]);
const fromAvn = s => s.replace(/[\u00C0-\u00FF]/g, c => AVN[c] ?? c).replace(/(\p{M})\1+/gu, '$1').normalize('NFC'); // bản gốc đôi khi gõ lặp dấu
/** Chữ của một mẩu đã sửa bảng mã theo font (ctx.fix: font vnthuquan lỗi, quyết định sau khi đọc thử). */
const textOf = (s, f, ctx) => (f.avn ? fromAvn(s) : ctx.fix ? fixGlyphs(s, ctx.fix.has(f.name)) : s);
const tokens = s => normalizeVi(s).split(/[^a-z0-9]+/).filter(Boolean);
const LABEL_TOK = new Set(['chuong', 'phan', 'chapter', 'part', 'quyen', 'tap', 'hoi', 'book', 'mot', 'hai', 'ba', 'bon', 'nam', 'sau', 'bay', 'tam', 'chin', 'muoi', 'thu']);
const wordCount = s => (s.match(/[\p{L}\p{N}]+/gu) || []).length;
const viRatio = s => (s.match(VI_CHARS) || []).length / Math.max(1, (s.match(/\p{L}/gu) || []).length);

/** Ký tự Markdown hiểu nhầm trong câu chữ (không đụng tên chương: app đọc thẳng dòng `#`). */
const esc = s => s.replace(/([\\`*_[\]~<])/g, '\\$1');
const escStart = s => s
  .replace(/^(#{1,6}|>|[+-])(?=\s|$)/, '\\$1')
  .replace(/^(\d{1,4})([.)])(?=\s)/, '$1\\$2');

/** Tên chương: bỏ dấu chấm dẫn + số trang; CHỮ IN HOA → viết thường như câu (giữ số La Mã). */
function tidyTitle(s) {
  let t = String(s).replace(/\s+/g, ' ').trim().replace(/\s*[.…·_]{2,}\s*\d{0,4}$/u, '').trim();
  if ((t.match(/\p{L}/gu) || []).length >= 4 && !/\p{Ll}/u.test(t)) {
    t = t.split(' ').map(w => (/^[IVXLCDM]+[.:)]?$/.test(w) ? w : w.toLocaleLowerCase('vi'))).join(' ');
    t = t.replace(/(^|[:.!?]\s+|\s[-–—]\s+)(\p{Ll})/gu, (m, a, b) => a + b.toLocaleUpperCase('vi'));
  }
  const lab = t.match(/^(\p{L}+)\s+(\d{1,3}|[IVXLCDM]{1,6})\s+(\p{L})/u); // "Phần 1 Nuôi con" → "Phần 1: Nuôi con"
  if (lab && /^(chương|phần|chapter|part|quyển|tập|hồi|book)$/iu.test(lab[1])) t = `${lab[1]} ${lab[2]}: ${lab[3].toLocaleUpperCase('vi')}${t.slice(lab[0].length)}`;
  return t.replace(/\s*#+$/, '').slice(0, 300);
}

/* ── Đọc PDF ──────────────────────────────────────────────── */
function fontOf(page, id, cache) {
  if (cache.has(id)) return cache.get(id);
  let name = '';
  try { name = page.commonObjs.get(id)?.name || ''; } catch { /* font không có tên */ }
  const f = { name, b: /bold|black|heavy|semibold|demi/i.test(name), i: /italic|oblique|-it\b|,i\b/i.test(name), avn: AVN_FONT.test(name) };
  cache.set(id, f);
  return f;
}

/** Ảnh trong trang: worker giải mã xong mới gửi về, có khi sau khi danh sách lệnh đã xong → chờ (ảnh hỏng → null). */
function getObj(page, id) {
  const store = id.startsWith('g_') ? page.commonObjs : page.objs;
  return new Promise(resolve => store.get(id, resolve, () => resolve(null)));
}

async function encodeImage(obj, ctx) {
  const { width: w, height: h, kind, data } = obj;
  if (!data || !w || !h) return null;
  const hash = crypto.createHash('sha1').update(data.subarray(0, Math.min(data.length, 262144))).update(`${w}x${h}`).digest('hex');
  if (ctx.images.has(hash)) return { hash, src: ctx.images.get(hash) };
  const c = createCanvas(w, h);
  const g = c.getContext('2d');
  const id = g.createImageData(w, h);
  const px = id.data;
  if (kind === 3) px.set(data.subarray(0, w * h * 4));
  else if (kind === 2) for (let i = 0, j = 0; i < w * h; i++, j += 3) { px[i * 4] = data[j]; px[i * 4 + 1] = data[j + 1]; px[i * 4 + 2] = data[j + 2]; px[i * 4 + 3] = 255; }
  else if (kind === 1) {
    const row = (w + 7) >> 3;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = data[y * row + (x >> 3)] & (128 >> (x & 7)) ? 255 : 0;
      const k = (y * w + x) * 4;
      px[k] = px[k + 1] = px[k + 2] = v; px[k + 3] = 255;
    }
  } else return null;
  g.putImageData(id, 0, 0);
  const src = await toWebp(c, IMG.maxW, IMG.maxH, IMG.q);
  ctx.images.set(hash, src);
  return { hash, src };
}

async function toWebp(canvas, maxW, maxH, q) {
  const s = Math.min(1, maxW / canvas.width, maxH / canvas.height);
  let out = canvas;
  if (s < 1) {
    out = createCanvas(Math.max(1, Math.round(canvas.width * s)), Math.max(1, Math.round(canvas.height * s)));
    out.getContext('2d').drawImage(canvas, 0, 0, out.width, out.height);
  }
  return 'data:image/webp;base64,' + (await out.encode('webp', q)).toString('base64');
}

async function renderPage(page, scale) {
  const vp = page.getViewport({ scale });
  const c = createCanvas(Math.ceil(vp.width), Math.ceil(vp.height));
  await page.render({ canvasContext: c.getContext('2d'), canvas: c, viewport: vp }).promise;
  return c;
}

async function cropWebp(full, box, scale) {
  const pad = 4 * scale;
  const x = Math.max(0, Math.floor(box.x0 * scale - pad)), y = Math.max(0, Math.floor(box.y0 * scale - pad));
  const w = Math.min(full.width, Math.ceil(box.x1 * scale + pad)) - x, h = Math.min(full.height, Math.ceil(box.y1 * scale + pad)) - y;
  const c = createCanvas(w, h);
  c.getContext('2d').drawImage(full, x, y, w, h, 0, 0, w, h);
  return toWebp(c, FIG.maxW, 2000, FIG.q);
}

/** Mẩu chữ kết thúc bằng phụ âm đầu đứng một mình ("n", "nh", "th"): không thành chữ tiếng Việt, mẩu sau là phần vần. */
const ONSET_END = /(?:^|\s)(?:ngh|ng|nh|ch|gh|gi|kh|ph|qu|th|tr|[bcdđghklmnpqrstvx])$/iu;
const VOWEL_START = /^[ăâêôơưáàảãạắằẳẵặấầẩẫậéèẻẽẹếềểễệíìỉĩịóòỏõọốồổỗộớờởỡợúùủũụứừửữựýỳỷỹỵ]/iu;
const TONE = /[\u0300\u0301\u0303\u0309\u0323]/u;
const VOWEL_WORDS = new Set(['ăn', 'ăng', 'ăm', 'ở', 'ấy', 'ông', 'ước', 'ướt', 'ạ', 'ồ', 'ổi', 'ủ', 'ơi', 'ừ', 'ít', 'ốm', 'ấm', 'ẩm', 'ẵm', 'ầm', 'ếch', 'ồn', 'ống', 'ổn', 'ơn', 'ưa', 'ưu', 'ảnh', 'ẩn', 'ép', 'ích', 'ỉ', 'ở', 'ụp', 'ừng', 'ửng', 'ứng', 'ủng', 'ấn', 'ắt', 'ẳng', 'ặt']);
/** Hai mẩu chữ liền nhau là một chữ bị PDF cắt đôi (mẩu sau mở bằng nguyên âm có dấu):
 *  mẩu trước chỉ là phụ âm đầu, hoặc khe giữa là khoảng trắng giả rộng và mẩu trước chưa mang thanh (vi|ệc, ho|ặc). */
function joinsSyllable(prev, next, wideBefore) {
  prev = prev.normalize('NFC'); // dấu rời (a + ̀) chưa ghép thì phụ âm cuối trông như đứng một mình
  if (!VOWEL_START.test(next)) return false;
  if (ONSET_END.test(prev)) return true;
  const word = prev.match(/\p{L}+$/u)?.[0];
  return !!wideBefore && !!word && /[iouyư]$/iu.test(word) && !TONE.test(word.normalize('NFD'))
    && !VOWEL_WORDS.has(next.match(/^\p{L}+/u)[0].toLowerCase());
}

/** Một dòng: nối các mẩu chữ theo x, thêm khoảng trắng theo khe hở, đánh dấu số chú thích nhỏ phía trên. */
function finishLine(g) {
  const spans = [];
  for (const s of g.spans.sort((a, b) => a.x - b.x)) {
    const p = spans[spans.length - 1];
    if (p && p.str === s.str && Math.abs(p.x - s.x) < s.size * 0.35) continue; // chữ đậm giả: cùng chữ vẽ hai lần
    spans.push(s);
  }
  const bySize = new Map();
  for (const s of spans) { const k = Math.round(s.size * 2) / 2; bySize.set(k, (bySize.get(k) || 0) + s.str.length); }
  const size = [...bySize].sort((a, b) => b[1] - a[1])[0][0];
  const main = spans.filter(s => Math.abs(s.size - size) <= 0.6);
  const y = main.reduce((t, s) => t + s.y, 0) / main.length;
  const runs = [];
  let end = null, n = 0, nb = 0, ni = 0;
  for (const s of spans) {
    const sup = s.size < size * 0.82 && y - s.y > size * 0.15 && /^[([]?(\d{1,3}|[*†‡]{1,3})[)\]]?$/.test(s.str.trim());
    let str = sup ? s.str.trim() : s.str;
    const last = runs[runs.length - 1];
    if (last && !sup && !joinsSyllable(runs.map(r => r.text).join('').slice(-12), str, s.wideBefore) && !/^\p{M}/u.test(str) && s.x - end > size * 0.16 && !/\s$/.test(last.text) && !/^\s/.test(str)) str = ' ' + str;
    if (last && (/^\p{M}/u.test(str) || (!sup && !last.sup && last.b === s.b && last.i === s.i))) last.text += str;
    else runs.push({ text: str, b: s.b, i: s.i, sup });
    end = Math.max(end ?? -Infinity, s.x + s.w);
    if (!sup) { n += s.str.length; if (s.b) nb += s.str.length; if (s.i) ni += s.str.length; }
  }
  for (const r of runs) r.text = r.text.normalize('NFC');
  const text = runs.filter(r => !r.sup).map(r => r.text).join('').replace(/\s+/g, ' ').trim();
  if (!text) return null;
  return { y, size, x0: spans[0].x, x1: end, runs, text, b: nb / (n || 1), i: ni / (n || 1), conf: Math.min(...spans.map(s => s.conf ?? 100)) };
}

/** Mẩu chữ → dòng. Chữ OCR (lớp ẩn / Tesseract): cỡ, chân chữ lệch theo từng từ → cỡ thân bài chung của trang, gom dòng rộng hơn. */
function linesOf(spans, ocr) {
  if (ocr && spans.length) {
    const body = quantile(spans.map(s => s.size), 0.5);
    for (const s of spans) if (s.size < body * 1.6) s.size = body;
  }
  // Chữ cái lớn đầu chương (drop cap) đứng riêng: gắn lại vào dòng đầu đoạn
  const med = modeOf(spans.map(s => [s.size, s.str.length]), 0.5) || 10;
  const drops = spans.filter(s => /^[“"'‘]?\p{L}$/u.test(s.str.trim()) && s.size >= med * 2.2);
  const lines = groupLines(spans.filter(s => !drops.includes(s)), ocr ? 0.55 : 0.42);
  for (const d of drops) {
    const host = lines.find(l => l.y >= d.y - d.size * 1.25 && l.y <= d.y + med && l.x0 > d.x);
    if (host) { host.runs.unshift({ text: d.str.trim(), b: false, i: false, sup: false }); host.text = d.str.trim() + host.text; host.x0 = Math.min(host.x0, d.x); }
  }
  return lines;
}

function groupLines(spans, tol = 0.42) {
  spans.sort((a, b) => a.y - b.y || a.x - b.x);
  const groups = [];
  for (const s of spans) {
    let g = null;
    for (let k = groups.length - 1; k >= Math.max(0, groups.length - 3); k--) {
      if (Math.abs(s.y - groups[k].y) <= Math.max(s.size, groups[k].size) * tol) { g = groups[k]; break; }
    }
    if (g) g.spans.push(s);
    else groups.push({ y: s.y, size: s.size, spans: [s] });
  }
  return groups.map(finishLine).filter(Boolean).sort((a, b) => a.y - b.y);
}

/** Bảng / sơ đồ vẽ bằng nét: gom các nét gần nhau, cụm đủ lớn và có nét ở giữa (không phải khung viền trang). */
function findFigures(paths, lines, W, H) {
  const cand = paths.filter(b => (b.x1 - b.x0 > 1.5 || b.y1 - b.y0 > 1.5) && !(b.x1 - b.x0 > W * 0.9 && b.y1 - b.y0 > H * 0.9)
    && b.x1 > 0 && b.y1 > 0 && b.x0 < W && b.y0 < H);
  if (cand.length < 6 || cand.length > 4000) return []; // ponytail: >4000 nét = chữ đã đổi thành nét, sách kiểu này coi như scan
  const parent = cand.map((_, i) => i);
  const find = i => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  for (let i = 0; i < cand.length; i++) for (let j = i + 1; j < cand.length; j++) {
    if (near(cand[i], cand[j], 6)) parent[find(i)] = find(j);
  }
  const groups = new Map();
  for (let i = 0; i < cand.length; i++) {
    const r = find(i);
    if (!groups.has(r)) groups.set(r, []);
    groups.get(r).push(cand[i]);
  }
  const pageChars = lines.reduce((t, l) => t + l.text.length, 0);
  const out = [];
  for (const list of groups.values()) {
    if (list.length < 6) continue;
    const box = clip(list.reduce((a, b) => ({ x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) })), W, H);
    if (box.x1 - box.x0 < 60 || box.y1 - box.y0 < 30 || area(box) < W * H * 0.03) continue;
    const ix = (box.x1 - box.x0) * 0.12, iy = (box.y1 - box.y0) * 0.12;
    const inner = list.filter(b => { const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2; return cx > box.x0 + ix && cx < box.x1 - ix && cy > box.y0 + iy && cy < box.y1 - iy; });
    if (inner.length < 3) continue; // chỉ có viền quanh trang / khung trang trí
    const inside = lines.filter(l => { const cy = l.y - l.size * 0.35; return cy >= box.y0 - 2 && cy <= box.y1 + 2 && l.x0 >= box.x0 - 4 && l.x1 <= box.x1 + 4; });
    const chars = inside.reduce((t, l) => t + l.text.length, 0);
    if (chars > 1500 || (pageChars > 400 && chars > pageChars * 0.6)) continue; // khung bao cả trang chữ: giữ chữ để đọc
    out.push({ box, lines: new Set(inside) });
  }
  return out;
}

async function readPage(doc, n, ctx) {
  const page = await doc.getPage(n);
  const vp = page.getViewport({ scale: 1 });
  const W = vp.width, H = vp.height;
  const ops = await page.getOperatorList();
  const tc = await page.getTextContent();
  const spans = [];
  // khoảng trắng rộng gấp đôi khoảng trắng hẹp nhất cùng font: có thể là khoảng giả PDF chèn khi tách chữ thành hai
  // mẩu font (Nuôi con: "vi ệc") — finishLine quyết định có nối không (joinsSyllable)
  const wsRel = it => it.width / (Math.abs(it.transform[0]) || 1);
  const wsMin = (ctx.wsMin ||= new Map()); // theo cả cuốn: có trang chỉ toàn khoảng giả
  for (const it of tc.items) if (it.str && !it.str.trim() && it.width > 0) wsMin.set(it.fontName, Math.min(wsMin.get(it.fontName) ?? Infinity, wsRel(it)));
  let wide = false;
  for (const it of tc.items) {
    const str = cleanStr(it.str || '');
    if (!str.trim()) { wide = it.width > 0 && wsRel(it) > wsMin.get(it.fontName) * 1.8; continue; }
    const wideBefore = wide;
    wide = false;
    const m = mul(vp.transform, it.transform);
    const size = Math.abs(m[3]);
    if (size < 2 || m[0] <= 0 || Math.abs(m[1]) > 0.15 * m[0]) continue; // chữ xoay, lật (chỉ xô ngang = chữ nghiêng giả: giữ)
    if (m[4] > W || m[5] < 0 || m[5] > H + size) continue;
    const f = fontOf(page, it.fontName, ctx.fonts);
    spans.push({ x: m[4], y: m[5], w: it.width, size, str: textOf(str, f, ctx), b: f.b, i: f.i || Math.abs(m[2]) > 0.1 * size, wideBefore });
  }
  const lines = linesOf(spans, ctx.ocrText);

  const raws = [], paths = [];
  let ctm = [1, 0, 0, 1, 0, 0];
  const stack = [];
  const { fnArray: fns, argsArray: args } = ops;
  for (let i = 0; i < fns.length; i++) {
    const fn = fns[i], a = args[i];
    if (fn === OPS.save) stack.push(ctm);
    else if (fn === OPS.restore) ctm = stack.pop() || ctm;
    else if (fn === OPS.transform) ctm = mul(ctm, a);
    else if (fn === OPS.paintFormXObjectBegin) { stack.push(ctm); if (a[0]?.length === 6) ctm = mul(ctm, a[0]); }
    else if (fn === OPS.paintFormXObjectEnd) ctm = stack.pop() || ctm;
    else if (fn === OPS.beginGroup) { stack.push(ctm); if (a[0]?.matrix?.length === 6) ctm = mul(ctm, a[0].matrix); }
    else if (fn === OPS.endGroup) ctm = stack.pop() || ctm;
    else if (fn === OPS.paintImageXObject || fn === OPS.paintInlineImageXObject) raws.push({ ref: a[0], box: boxOf(mul(vp.transform, ctm), 0, 0, 1, 1) });
    else if (fn === OPS.constructPath && PAINT.has(a[0]) && a[2]) paths.push(boxOf(mul(vp.transform, ctm), a[2][0], a[2][1], a[2][2], a[2][3]));
  }

  const chars = lines.reduce((t, l) => t + l.text.length, 0);
  const images = [];
  let bigImage = 0;
  for (const im of raws) {
    const box = clip(im.box, W, H);
    bigImage = Math.max(bigImage, area(box) / (W * H));
    if (box.x1 - box.x0 < 36 || box.y1 - box.y0 < 36 || area(box) < W * H * 0.012) continue; // chấm, icon, đường kẻ
    if (area(box) > W * H * 0.8 && (chars > 200 || ctx.ocrText)) continue; // nền trang / ảnh scan dưới lớp chữ OCR (ponytail: sách OCR mất luôn trang tranh minh hoạ; cần thì lọc theo độ phủ mực)
    const obj = typeof im.ref === 'string' ? await getObj(page, im.ref) : im.ref;
    const enc = obj && await encodeImage(obj, ctx);
    if (!enc) continue;
    if (!ctx.imagePages.has(enc.hash)) ctx.imagePages.set(enc.hash, new Set());
    ctx.imagePages.get(enc.hash).add(n);
    images.push({ box, ...enc });
  }
  const figures = findFigures(paths, lines, W, H);
  if (figures.length) {
    const full = await renderPage(page, FIG.scale);
    for (const f of figures) f.src = await cropWebp(full, f.box, FIG.scale);
  }
  const drop = new Set(figures.flatMap(f => [...f.lines]));
  page.cleanup();
  return { n, W, H, vp, lines: lines.filter(l => !drop.has(l)), images, figures, chars, bigImage };
}

/* ── Sách scan: đọc ảnh trang (Tesseract) ─────────────────── */
let scheduler = null; // tạo khi gặp cuốn đầu tiên cần đọc ảnh, đóng ở cuối main
async function ocrScheduler() {
  if (!scheduler) {
    scheduler = createScheduler();
    const add = async () => scheduler.addWorker(await createWorker('vie', OEM.LSTM_ONLY, { langPath: OCR.lang, cacheMethod: 'none' }));
    await Promise.all(Array.from({ length: OCR.workers }, add));
  }
  return scheduler;
}

/** Vẽ từng trang rồi đọc chữ, nhiều trang song song; mỗi dòng Tesseract thành một mẩu chữ như lớp chữ PDF.
 *  Trang ngang = hai trang sách chụp chung → cắt ảnh đôi ở giữa rồi mới đọc (đọc cả tờ thì Tesseract nối dòng qua gáy). */
async function ocrPages(doc) {
  const sched = await ocrScheduler();
  const out = [];
  const one = async n => {
    const page = await doc.getPage(n);
    const vp = page.getViewport({ scale: 1 });
    const full = await renderPage(page, OCR.scale);
    page.cleanup();
    const two = vp.width > vp.height * 1.1, pw = two ? Math.floor(full.width / 2) : full.width;
    const parts = two ? [0, pw].map(x0 => {
      const c = createCanvas(pw, full.height);
      c.getContext('2d').drawImage(full, x0, 0, pw, full.height, 0, 0, pw, full.height);
      return c;
    }) : [full];
    out[n - 1] = await Promise.all(parts.map(async c => {
      const { data } = await sched.addJob('recognize', await c.encode('png'), {}, { blocks: true, text: false });
      const spans = [];
      for (const l of (data.blocks || []).flatMap(b => b.paragraphs.flatMap(p => p.lines))) {
        const str = cleanStr(l.text).normalize('NFC')
          .replace(/\s+[|¦]+(?=\s)|^\s*[|¦]+|[|¦]+\s*$/g, '') // bóng gáy sách, viền khung đọc thành "|"
          .replace(/^\s*[°*+»„]\s+/, '• ')                    // chấm đầu dòng đọc sai
          .replace(/^\s*[.:;,¡'`^~]{1,2}\s+|\s+[.:;,¡'`^~]{1,2}\s*$/g, '') // vệt gáy / mép trang thành dấu lẻ đầu, cuối dòng
          .trim();
        if (l.confidence < OCR.conf || !/[\p{L}\p{N}]/u.test(str)) continue;
        spans.push({
          x: l.bbox.x0 / OCR.scale, w: (l.bbox.x1 - l.bbox.x0) / OCR.scale, str, b: false, i: false, conf: l.confidence,
          y: (l.baseline ? (l.baseline.y0 + l.baseline.y1) / 2 : l.bbox.y1) / OCR.scale,
          size: (l.rowAttributes?.rowHeight || l.bbox.y1 - l.bbox.y0) / OCR.scale,
        });
      }
      return { n, vp, W: pw / OCR.scale, H: vp.height, lines: linesOf(spans, true), images: [], figures: [] };
    }));
  };
  const batch = OCR.workers * 2;
  for (let n = 1; n <= doc.numPages; n += batch) {
    await Promise.all(Array.from({ length: Math.min(batch, doc.numPages - n + 1) }, (_, k) => one(n + k)));
  }
  return out.flat();
}

/* ── Phân tích cả cuốn ────────────────────────────────────── */
function measure(pages) {
  const B = modeOf(pages.flatMap(p => p.lines.map(l => [l.size, l.text.length])), 0.5) || 11;
  const dys = [];
  for (const p of pages) {
    const body = p.lines.filter(l => Math.abs(l.size - B) <= B * 0.08);
    for (let i = 1; i < body.length; i++) { const dy = body[i].y - body[i - 1].y; if (dy > B * 0.9 && dy < B * 2.6) dys.push([dy, 1]); }
    if (body.length >= 3) { p.L = quantile(body.map(l => l.x0), 0.08); p.R = quantile(body.map(l => l.x1), 0.9); }
  }
  const known = pages.filter(p => p.L != null);
  const L = quantile(known.map(p => p.L), 0.5), R = quantile(known.map(p => p.R), 0.5);
  for (const p of pages) { if (p.L == null) { p.L = L; p.R = R; } }
  return { B, S: modeOf(dys, 0.5) || B * 1.35 };
}

/** Bỏ dòng đầu / chân trang (số trang, tên sách, tên chương lặp lại), watermark, trang mục lục in sẵn. */
function stripRunning(pages, M, titles, names, ocr) {
  const keyOf = t => normalizeVi(t).replace(/\d+/g, '#').replace(/[^a-z#]+/g, '');
  const bandPages = new Map(), anyPages = new Map();
  for (const p of pages) {
    const seenB = new Set(), seenA = new Set();
    for (const l of p.lines) {
      l.key = keyOf(l.text);
      l.band = l.y - l.size < p.H * 0.09 || l.y > p.H * 0.92;
      if (!l.key) continue;
      if (l.band && !seenB.has(l.key)) { seenB.add(l.key); bandPages.set(l.key, (bandPages.get(l.key) || 0) + 1); }
      if (!seenA.has(l.key)) { seenA.add(l.key); anyPages.set(l.key, (anyPages.get(l.key) || 0) + 1); }
    }
  }
  const nameKeys = new Set(names.filter(Boolean).map(keyOf).filter(k => k.length >= 6));
  const titleKeys = new Set(titles.map(t => keyOf(t).replace(/#/g, '')).filter(k => k.length >= 4));
  const rep = Math.max(3, Math.round(pages.length * 0.04));
  // chữ OCR: tiêu đề chạy (có số trang) đọc sai mỗi trang một kiểu → dòng đầu / cuối trang chứa (hoặc nằm trong) khoá đó là tiêu đề chạy
  const runKeys = ocr ? [...bandPages].filter(([k, c]) => c >= 3 && k.includes('#')).map(([k]) => k.replace(/#/g, '')).filter(k => k.length >= 5) : [];
  const running = (l, p) => (l === p.lines[0] || l === p.lines[p.lines.length - 1]) && l.text.length <= 90
    && runKeys.some(k => { // trùng hẳn mà không có số trang: có thể là tên mục thật
      const t = l.key.replace(/#/g, '');
      return t === k ? l.key.includes('#') : t.includes(k) || (k.includes(t) && t.length >= k.length * 0.7);
    });
  let dropped = 0;
  let brk = false; // vừa bỏ khối đầu chương lặp lại (tên sách / tác giả / dịch giả) → dòng kế là tên chương
  for (const p of pages) {
    const ls = p.lines.filter(l => l.text.length > 2);
    const tocLines = ls.filter(l => /(\.{3,}|…{2,}|\s)\s*\d{1,4}$/u.test(l.text) && !/^\d{1,4}$/.test(l.text)).length;
    const leaders = ls.filter(l => /(\.{3,}|…{2,})\s*\d{1,4}\)?$/u.test(l.text)).length; // mục lục hai dòng / mục: tên chương + dòng mô tả có chấm dẫn
    if (ls.length >= 6 && (tocLines / ls.length >= 0.6 || (leaders >= 3 && leaders / ls.length >= 0.3))) { dropped += p.lines.length; p.lines = []; brk = false; continue; }
    // mục lục dạng link (vnthuquan): từ 4 dòng liền nhau chỉ có "Chương n"
    for (let i = 0; i < p.lines.length; i++) {
      let j = i;
      while (j < p.lines.length && LABEL_ONLY.test(p.lines[j].text)) j++;
      if (j - i >= 4) { for (let k = i; k < j; k++) p.lines[k].toc = true; i = j; }
    }
    p.lines = p.lines.filter(l => {
      const small = ocr || l.size <= M.B * 1.15; // chữ OCR: tiêu đề chạy in hoa ra cỡ to, cỡ chữ không đáng tin
      const inBand = bandPages.get(l.key) || 0;
      const pre = (l.size <= M.B * 1.3 && l.text.length < 160 && CREDIT.test(l.text) && (WATERMARK.test(l.text) || l.band || anyPages.get(l.key) >= 2))
        || (nameKeys.has(l.key) && anyPages.get(l.key) >= 3);
      const drop = l.toc || pre
        || (l.band && ((small && (PAGE_NO.test(l.text) || inBand >= rep || titleKeys.has(l.key.replace(/#/g, '')))) || inBand >= Math.max(rep, pages.length * 0.2) || running(l, p)))
        || (small && WATERMARK.test(l.text) && anyPages.get(l.key) >= 2)
        || (small && l.key.length >= 8 && anyPages.get(l.key) >= Math.max(6, pages.length * 0.25));
      if (drop) { dropped++; brk ||= pre && !l.band; } else if (brk) { l.brk = true; brk = false; }
      return !drop;
    });
  }
  return dropped;
}

/** Chú thích cuối trang: khối chữ nhỏ ở chân trang mở bằng số / dấu sao → [^n], nối với số nhỏ trong bài. */
function footnotes(p, M, ctx) {
  let k = p.lines.length;
  while (k > 0 && p.lines[k - 1].size <= M.B * 0.88 && p.lines[k - 1].size >= M.B * 0.45) k--;
  // khối chữ nhỏ dài hơn phần trên: trang "Chú thích" cuối sách / cuối chương, không phải chú thích chân trang
  if (k === p.lines.length || p.lines.length - k > k || p.lines[k].y - p.lines[k - 1].y < M.S * 1.1) return;
  const markOf = l => {
    if (l.runs[0]?.sup) return l.runs[0].text.replace(/[^\d*†‡]/g, '');
    const m = l.text.match(/^(?:\((\d{1,3})\)|\[(\d{1,3})\]|(\d{1,3})(?=[\s.)]|\p{Lu})|([*†‡]{1,3}))/u);
    return m ? (m[1] || m[2] || m[3] || m[4]) : null;
  };
  const block = p.lines.slice(k);
  if (!markOf(block[0])) return;
  const defs = [];
  for (const l of block) {
    const mk = markOf(l);
    if (mk && (!defs.length || l.x0 <= defs[defs.length - 1].x0 + M.B * 0.5)) defs.push({ mark: mk, x0: l.x0, lines: [l] });
    else defs[defs.length - 1].lines.push(l);
  }
  const body = p.lines.slice(0, k);
  for (const d of defs) {
    const id = ++ctx.noteSeq;
    const text = d.lines.map(l => l.runs.filter(r => !r.sup).map(r => r.text).join('')).join(' ')
      .replace(/\s+/g, ' ').trim().replace(/^(?:\(\d{1,3}\)|\[\d{1,3}\]|\d{1,3}[.)]?|[*†‡]{1,3})\s*/u, '');
    if (!text) continue;
    ctx.notes.set(id, text);
    if (!attachRef(body, d.mark, id) && body.length) body[body.length - 1].runs.push({ text: '', ref: id });
  }
  ctx.stats.notes += defs.length;
  p.lines = body;
}

function attachRef(lines, mark, id) {
  for (const l of lines) for (const r of l.runs) {
    if (r.sup && !r.ref && r.text.replace(/[^\d*†‡]/g, '') === mark) { r.ref = id; r.text = ''; return true; }
  }
  const re = /^\d+$/.test(mark) ? new RegExp(`[(\\[]${mark}[)\\]]`) : new RegExp(`(?<=\\S)${mark.replace(/[*]/g, '\\*')}(?=[\\s.,;:!?)]|$)`);
  for (const l of lines) for (let i = 0; i < l.runs.length; i++) {
    const r = l.runs[i];
    if (r.sup || r.ref) continue;
    const m = r.text.match(re);
    if (!m) continue;
    l.runs.splice(i, 1, { ...r, text: r.text.slice(0, m.index) }, { text: '', ref: id }, { ...r, text: r.text.slice(m.index + m[0].length) });
    return true;
  }
  return false;
}

/* ── Chương ───────────────────────────────────────────────── */
async function destPos(doc, dest, pages) {
  try {
    const d = typeof dest === 'string' ? await doc.getDestination(dest) : dest;
    if (!Array.isArray(d) || !d.length) return null;
    const idx = typeof d[0] === 'number' ? d[0] : await doc.getPageIndex(d[0]);
    const p = pages.find(q => q.n === idx + 1); // sách scan chụp 2 trang / ảnh: một trang PDF thành hai trang
    if (!p) return null;
    const kind = d[1]?.name;
    const top = kind === 'XYZ' ? d[3] : kind === 'FitH' || kind === 'FitBH' ? d[2] : kind === 'FitR' ? d[5] : null;
    return { page: idx + 1, y: typeof top === 'number' ? p.vp.convertToViewportPoint(0, top)[1] - 4 : null };
  } catch { return null; }
}

/** Mục lục PDF → điểm bắt đầu chương (`#` / `##`) và tiêu đề nhỏ (`###`). */
async function outlineMarks(doc, pages) {
  let items = (await doc.getOutline().catch(() => null)) || [];
  while (items.length === 1 && items[0].items?.length) items = items[0].items; // một gốc (tên sách, "Mục lục") → các con
  const flat = [];
  const walk = (list, depth) => { for (const o of list) {
    if (/^\s*\[\d{1,3}\]\s*$/.test(o.title || '')) continue; // dấu chú thích "[8]" cũng có mục trong mục lục PDF
    flat.push({ o, depth }); if (depth < 3 && o.items?.length) walk(o.items, depth + 1);
  } };
  walk(items, 1);
  if (flat.length < 3 || flat.filter(f => JUNK_TITLE.test(f.o.title || '')).length > flat.length * 0.4) return null;
  for (const f of flat) Object.assign(f, await destPos(doc, f.o.dest, pages) || { page: null });
  const ok = flat.filter(f => f.page);
  if (ok.length < 3) return null;
  // bề dài (số trang) của mỗi mục: tới mục kế tiếp cùng cấp hoặc cấp trên
  ok.forEach((f, i) => { const nx = ok.slice(i + 1).find(g => g.depth <= f.depth); f.span = (nx ? nx.page : pages.length + 1) - f.page; });
  const marks = [];
  const isChap = t => CHAPTER_RE.test(t) && !PART_RE.test(t);
  const open = []; // các mục cha đang mở: độ sâu trong mục lục PDF → cấp thật
  let partOpen = false, partLabel = false;
  ok.forEach((f, i) => {
    const kids = [];
    for (let j = i + 1; j < ok.length && ok[j].depth > f.depth; j++) if (ok[j].depth === f.depth + 1) kids.push(ok[j]);
    const title = tidyTitle(f.o.title || '');
    while (open.at(-1)?.depth >= f.depth) open.pop();
    // trong phần mang nhãn "Phần n", mục "Chương n" là chương của phần dù mục lục PDF lồng sai (Nuôi con: Chương 7 ngang hàng
    // Phần, Chương 8–9 nằm trong Chương 7); con của nó thành tiêu đề nhỏ. Chương làm nhóm (Vô cùng tàn nhẫn: Chương I > bài) giữ nguyên
    const lv = partLabel && isChap(title) ? 2 : (open.at(-1)?.lv ?? 0) + 1;
    open.push({ depth: f.depth, lv });
    if (!title) return;
    if (lv === 1) {
      const part = kids.length >= 2 && (PART_RE.test(title) || kids.reduce((t, k) => t + k.span, 0) / kids.length >= 3);
      partOpen = part;
      partLabel = part && isPartTitle(title);
      marks.push({ kind: 'chapter', level: 1, title, page: f.page, y: f.y, part });
    } else if (lv === 2) marks.push(partOpen ? { kind: 'chapter', level: 2, title, page: f.page, y: f.y } : { kind: 'sub', title, page: f.page, y: f.y });
    else if (lv === 3 && partOpen) marks.push({ kind: 'sub', title, page: f.page, y: f.y });
  });
  return marks;
}

const headingish = (l, M) => l.size >= M.B * 1.08 || l.b >= 0.6 || (l.x0 - l.L > M.B * 2 && Math.abs((l.x0 - l.L) - (l.R - l.x1)) < M.B * 2);
const isCaps = t => (t.match(/\p{L}/gu) || []).length >= 3 && !/\p{Ll}/u.test(t);
const echoes = (l, toks) => { const t = tokens(l.text); return t.length > 0 && t.every(w => toks.has(w) || LABEL_TOK.has(w) || /^\d+$/.test(w) || /^[ivxlcdm]+$/.test(w)); };
const isPartTitle = t => PART_RE.test(t) && CHAPTER_RE.test(t) && !/^part\s+of\b/i.test(t); // "Phần mở đầu" không phải phần
const partKey = t => normalizeVi(t).replace(/^((?:phan|part|quyen|book)\s+(?:thu\s*)?[a-z0-9]+).*$/, '$1');
// các dòng tiêu đề → tên mục; nhãn đứng riêng ("Phần một") ghép với tên ở dòng sau: "Phần một: Khởi hành"
const joinTitle = x => (x.length > 1 && LABEL_ONLY.test(x[0])
  ? `${tidyTitle(x[0]).replace(/[.:]$/, '')}: ${tidyTitle(x.slice(1).join(' '))}` : tidyTitle(x.join(' ')));

/** Không có mục lục PDF: chương = dòng "Chương n" đứng đầu trang / sau khoảng trống lớn, dòng tiêu đề ngay sau khối đầu
 *  chương lặp lại (tên sách / tác giả / dịch giả, kiểu vnthuquan), hoặc bậc chữ lớn nhất lặp lại. Nhãn phần in lại ở mỗi chương
 *  chỉ tính một lần. */
function detectMarks(flow, M) {
  const groups = [];
  for (let i = 0; i < flow.length; i++) {
    const e = flow[i];
    if (e.t !== 'line') continue;
    const prev = flow[i - 1];
    const g = groups[groups.length - 1];
    const close = g && g.end === i - 1 && prev.page === e.page && e.y - prev.y <= Math.max(prev.size, e.size) * 2.4;
    const big = e.size >= M.B * 1.25, lab = CHAPTER_RE.test(e.text) && e.text.length <= 60;
    const head = e.text.length <= 120 && (headingish(e, M) || isCaps(e.text));
    const last = g?.lines[g.lines.length - 1].text;
    if (close && (big || lab || (head && (LABEL_ONLY.test(last) || (isCaps(last) && isCaps(e.text)))))) {
      g.lines.push(e); g.end = i; g.size = Math.max(g.size, e.size); g.lab ||= lab;
      continue;
    }
    if (!big && !lab && !(e.brk && head)) continue;
    const top = e.brk || !prev || prev.page !== e.page || e.top - (prev.t === 'line' ? prev.y : prev.box.y1) > M.S * 1.8;
    groups.push({ end: i, lines: [e], size: e.size, top, lab, brk: e.brk, page: e.page });
  }
  let chosen;
  const labs = groups.filter(g => g.top && (g.lab || g.brk));
  if (labs.length >= 2) {
    const sz = quantile(labs.map(g => g.size), 0.5);
    chosen = groups.filter(g => g.top && (g.lab || g.brk || (g.size >= sz * 0.95 && (g.size >= M.B * 1.25 || FRONT_RE.test(g.lines[0].text)))));
  } else {
    const big = groups.filter(g => g.top && g.size >= M.B * 1.25 && g.page > 2);
    const tiers = [...new Set(big.map(g => Math.round(g.size)))].sort((x, y) => y - x);
    const count = t => big.filter(g => Math.round(g.size) >= t).length;
    const tier = tiers.find(t => count(t) >= 3) ?? tiers.find(t => count(t) >= 2);
    if (tier == null) return [];
    chosen = big.filter(g => Math.round(g.size) >= tier);
  }
  const marks = [];
  let part = null;
  for (const g of chosen) {
    const segs = []; // mỗi nhãn "Phần / Chương …" mở một tiêu đề mới trong khối
    for (const l of g.lines) {
      if (!segs.length || CHAPTER_RE.test(l.text)) segs.push([l.text]); else segs[segs.length - 1].push(l.text);
    }
    const titles = segs.map(joinTitle);
    const base = { kind: 'chapter', page: g.page, y: g.lines[0].top - 1, lines: new Set(g.lines) };
    for (const t of titles.filter(isPartTitle)) {
      const key = partKey(t);
      if (key === part) continue;
      part = key;
      marks.push({ ...base, level: 1, title: t, part: true });
    }
    for (const t of titles.filter(x => !isPartTitle(x))) marks.push({ ...base, level: part ? 2 : 1, title: t });
  }
  return marks;
}

/** Mục lục PDF phẳng (không có phần) mà sách in nhãn "PHẦN I. …" đầu trang: thêm phần, các chương sau nó xuống cấp 2; phần đã là
 *  một mục của mục lục PDF (Muôn kiếp nhân sinh) thì thôi. Sau phần cuối, mục không mang nhãn "Chương n" (Hồi kết, Phụ lục…) về cấp 1.
 *  Mục chương cùng trang với nhãn thuộc phần đó (mục lục PDF hay trỏ đầu trang, trên nhãn): vòng đổi chỗ trong extractBook đưa phần lên trước. */
function printedParts(flow, marks, M) {
  if (marks.some(m => m.part || m.level === 2)) return marks;
  const parts = [];
  flow.forEach((e, i) => {
    if (e.t !== 'line' || e.text.length > 80 || !isPartTitle(e.text) || (flow[i - 1]?.page === e.page && !e.brk)) return;
    if (!headingish(e, M) && !isCaps(e.text)) return;
    const key = partKey(e.text);
    if (parts.at(-1)?.key === key || marks.some(m => partKey(m.title) === key)) return; // nhãn in lại / phần đã có trong mục lục PDF
    const lines = [e];
    for (let j = i + 1; j < flow.length && lines.length < 3; j++) { // tên phần xuống dòng: "SUY NGHIỆM VÀ SAI" / "LỆCH"
      const n = flow[j], l = lines[lines.length - 1];
      if (n.t !== 'line' || n.page !== e.page || n.y - l.y > Math.max(l.size, n.size) * 2.4 || CHAPTER_RE.test(n.text)
        || !(isCaps(n.text) || (LABEL_ONLY.test(l.text) && headingish(n, M)))) break;
      lines.push(n);
    }
    parts.push({ kind: 'chapter', level: 1, part: true, key, title: joinTitle(lines.map(l => l.text)), page: e.page, y: e.top - 1, lines: new Set(lines) });
  });
  if (parts.length < 2) return marks;
  const seq = [...marks, ...parts].sort((a, b) => a.page - b.page || (b.part ? 1 : 0) - (a.part ? 1 : 0) || (a.y ?? -1) - (b.y ?? -1));
  const last = seq.findLastIndex(m => m.part);
  const labeled = seq.slice(seq.findIndex(m => m.part), last).every(m => m.part || m.kind !== 'chapter' || CHAPTER_RE.test(m.title));
  let open = false;
  seq.forEach((m, i) => {
    if (m.part) open = true;
    else if (m.kind === 'chapter' && open) {
      if (i > last && (labeled ? !CHAPTER_RE.test(m.title) : FRONT_RE.test(m.title))) open = false;
      else m.level = 2;
    }
  });
  return seq;
}

/** Đặt dấu chương / tiêu đề nhỏ vào dòng chảy; vị trí lấy từ mục lục, không có thì tìm dòng tiêu đề trùng chữ trên trang. */
function placeMarks(flow, marks, M) {
  const pageEls = new Map();
  for (const e of flow) { if (!pageEls.has(e.page)) pageEls.set(e.page, []); pageEls.get(e.page).push(e); }
  for (const m of marks) {
    if (m.y != null || m.lines) continue;
    const toks = new Set(tokens(m.title));
    const hit = (pageEls.get(m.page) || []).find(e => e.t === 'line' && headingish(e, M) && echoes(e, toks));
    if (hit) m.y = hit.top - 1;
  }
  const at = m => [m.page, m.y ?? -1];
  marks.sort((a, b) => at(a)[0] - at(b)[0] || at(a)[1] - at(b)[1]);
  const markLines = new Set(marks.flatMap(m => (m.lines ? [...m.lines] : [])));
  const out = [];
  let k = 0;
  for (const e of flow) {
    while (k < marks.length && (marks[k].page < e.page || (marks[k].page === e.page && (marks[k].y == null || e.top >= marks[k].y)))) out.push({ t: 'mark', ...marks[k++] });
    if (!markLines.has(e)) out.push(e);
  }
  while (k < marks.length) out.push({ t: 'mark', ...marks[k++] });
  return out;
}

/* ── Đoạn văn ─────────────────────────────────────────────── */
const endsSentence = l => /[.!?…:;"”’»)\]]$/u.test(l.text);
function newPara(prev, l, M) {
  if (Math.abs(l.size - prev.size) > M.B * 0.12) return true;
  if (BULLET.test(l.text)) return true;
  const fw = ((l.text.split(' ')[0] || '').length + 1) * (l.x1 - l.x0) / Math.max(1, l.text.length);
  const room = prev.R - prev.x1;
  if (prev.page === l.page) {
    const dy = l.y - prev.y;
    if (dy > M.S * 1.45 || dy < 0) return true;
  }
  if (/^\p{Ll}/u.test(l.text)) return false;                    // chữ thường đầu dòng: câu đang tiếp
  if ((l.x0 - l.L) - (prev.x0 - prev.L) > M.B * 0.6) return true; // thụt đầu dòng (so với lề trang của mỗi dòng)
  if (room > fw + M.B * 0.4) return true;                       // dòng trước còn chỗ cho chữ đầu dòng này → hết đoạn
  if (endsSentence(prev) && room > M.B * 1.5) return true;
  return /^[-–—]\s/.test(l.text) && endsSentence(prev);         // lời thoại
}

function buildBlocks(els, M) {
  const blocks = [];
  let cur = null;
  const flush = () => { if (cur) blocks.push(cur); cur = null; };
  for (const e of els) {
    if (e.t !== 'line') { flush(); blocks.push(e); continue; }
    const t = e.text.trim();
    if (SCENE.test(t)) { flush(); blocks.push({ t: 'scene' }); continue; }
    if (e.size >= M.B * 1.18 && /\p{L}/u.test(t)) { // dòng không có chữ (dấu chú thích "[6]" in to) không phải tiêu đề
      const last = cur?.lines[cur.lines.length - 1];
      if (cur?.t === 'heading' && last.page === e.page && e.y - last.y <= e.size * 1.9 && Math.abs(e.size - last.size) <= e.size * 0.15) { cur.lines.push(e); continue; }
      flush(); cur = { t: 'heading', lines: [e] }; continue;
    }
    if (cur && cur.t !== 'heading' && !newPara(cur.lines[cur.lines.length - 1], e, M)) { cur.lines.push(e); continue; }
    flush();
    cur = { t: BULLET.test(t) ? 'item' : 'para', lines: [e] };
  }
  flush();
  // đoạn ngắn in đậm đứng riêng = tiêu đề nhỏ
  for (const b of blocks) {
    if (b.t !== 'para' || b.lines.length > 2) continue;
    const text = b.lines.map(l => l.text).join(' ');
    if (b.lines.every(l => l.b >= 0.9) && text.length <= 120 && !/[.,;]$/.test(text) && /\p{L}/u.test(text)) b.t = 'heading';
  }
  return blocks;
}

/** Thơ: từ 4 dòng ngắn liền nhau, phần lớn không kết thúc bằng dấu chấm câu. */
function markPoems(blocks, M) {
  const short = b => b.t === 'para' && b.lines.length === 1 && (b.lines[0].x1 - b.lines[0].x0) < (b.lines[0].R - b.lines[0].L) * 0.7
    && !/^[-–—“"'«‘(•\d]/u.test(b.lines[0].text) && !/^\p{Ll}/u.test(b.lines[0].text);
  for (let i = 0; i < blocks.length; i++) {
    let j = i;
    while (j < blocks.length && short(blocks[j])) {
      const a = blocks[j - 1]?.lines?.[0], b = blocks[j].lines[0];
      if (j > i && (a.page !== b.page ? false : b.y - a.y > M.S * 3)) break;
      j++;
    }
    const run = blocks.slice(i, j);
    if (run.length >= 4 && run.filter(b => /[.!?…]["”»]?$/u.test(b.lines[0].text)).length <= run.length * 0.5) {
      const stanzas = [[]];
      run.forEach((b, k) => {
        const prev = run[k - 1]?.lines[0], l = b.lines[0];
        if (prev && prev.page === l.page && l.y - prev.y > M.S * 1.6) stanzas.push([]);
        stanzas[stanzas.length - 1].push(l.text);
      });
      blocks.splice(i, run.length, { t: 'poem', stanzas });
    }
  }
}

/** Đề từ: ngay đầu chương, vài đoạn in nghiêng / thụt sâu (≤ 120 chữ), kèm dòng tên người nói. */
function markEpigraph(blocks) {
  let k = 0, words = 0;
  while (k < blocks.length && k < 4) {
    const b = blocks[k];
    if (b.t !== 'para' && b.t !== 'poem') break;
    if (b.t === 'para') {
      const l0 = b.lines[0], col = l0.R - l0.L;
      const ital = b.lines.reduce((t, l) => t + l.i, 0) / b.lines.length;
      const indent = Math.min(...b.lines.map(l => l.x0 - l.L));
      const attrib = /^[-–—]\s*\S/.test(l0.text) && b.lines.length <= 2 || (l0.x0 - l0.L > col * 0.45 && l0.text.length <= 60);
      if (!(ital >= 0.7 || indent > col * 0.12 || (k > 0 && attrib))) break;
      b.attrib = k > 0 && attrib;
      words += wordCount(b.lines.map(l => l.text).join(' '));
    }
    if (words > 120) return;
    k++;
  }
  if (k === 0 || k >= blocks.length) return;
  blocks.splice(0, k, { t: 'quote', blocks: blocks.slice(0, k) });
}

/* ── Markdown ─────────────────────────────────────────────── */
function inline(lines, refs, plain = false) {
  const runs = [];
  lines.forEach((l, li) => {
    if (li > 0 && runs.length) {
      const last = runs[runs.length - 1];
      const first = l.runs.find(r => r.text)?.text || '';
      if (last.ref || last.sup) runs.push({ text: ' ', i: false });
      else if (/\p{L}[-‐]$/u.test(last.text) && /^\p{Ll}/u.test(first)) last.text = last.text.slice(0, -1); // gạch nối cuối dòng
      else last.text += ' ';
    }
    for (const r of l.runs) {
      const last = runs[runs.length - 1];
      if (last && !r.ref && !r.sup && !last.ref && !last.sup && last.i === r.i) last.text += r.text;
      else runs.push({ ...r });
    }
  });
  const allItalic = runs.filter(r => !r.ref && !r.sup && r.text.trim()).every(r => r.i);
  return runs.map(r => {
    if (r.ref) { refs.push(r.ref); return `[^${r.ref}]`; }
    if (r.sup) return [...r.text].map(ch => SUP[ch] || ch).join('');
    const t = plain ? r.text : esc(r.text);
    if (!r.i || allItalic || plain) return t;
    const m = t.match(/^(\s*)(.*?)(\s*)$/su);
    return /[\p{L}\p{N}]/u.test(m[2]) ? `${m[1]}*${m[2]}*${m[3]}` : t;
  }).join('').replace(/[ \t]{2,}/g, ' ').trim();
}

function blockMd(b, refs) {
  switch (b.t) {
    case 'para': {
      let s = escStart(inline(b.lines, refs).replace(BULLET, ''));
      const bold = b.lines.every(l => l.b >= 0.9), ital = b.lines.every(l => l.i >= 0.9);
      if (bold && ital) s = `***${s}***`; else if (bold) s = `**${s}**`; else if (ital) s = `*${s}*`;
      return s;
    }
    case 'item': return '- ' + inline(b.lines, refs).replace(BULLET, '');
    case 'heading': return '### ' + esc(tidyTitle(b.lines.map(l => l.text).join(' ')));
    case 'sub': return '### ' + esc(b.title);
    case 'scene': return '***';
    case 'img': case 'fig': return `![${esc(b.caption || '').replace(/\s+/g, ' ')}](${b.src})`;
    case 'poem': return '```poem\n' + b.stanzas.map(s => s.join('\n')).join('\n\n').replace(/`{3,}/g, '') + '\n```';
    case 'quote': return b.blocks.map(q => {
      if (q.t === 'poem') return q.stanzas.map(s => s.map(l => '> ' + esc(l)).join('  \n')).join('\n>\n');
      const s = inline(q.lines, refs);
      return '> ' + (q.attrib && !/^[-–—]/.test(s) ? '— ' + s : s.replace(/^[-–]\s*/, '— '));
    }).join('\n>\n');
    default: return '';
  }
}

/** Chú thích dưới (bảng: trên) hình. */
function captions(flow, M) {
  for (let i = 0; i < flow.length; i++) {
    const f = flow[i];
    if (f.t !== 'img' && f.t !== 'fig') continue;
    const take = [];
    for (let j = i + 1; j < flow.length && take.length < 3; j++) {
      const l = flow[j];
      if (l.t !== 'line' || l.page !== f.page) break;
      const gap = l.top - (take.length ? take[take.length - 1].y : f.box.y1);
      if (gap > M.B * 2.2) break;
      const centered = Math.abs((l.x0 - l.L) - (l.R - l.x1)) < M.B * 2 && l.x0 - l.L > M.B;
      if (!take.length && !(CAPTION_RE.test(l.text) || (centered && l.size <= M.B * 0.97) || (l.i >= 0.8 && l.text.length <= 160))) break;
      if (take.length && Math.abs(l.size - take[0].size) > 0.5) break;
      take.push(l);
    }
    const prev = flow[i - 1];
    if (!take.length && prev?.t === 'line' && prev.page === f.page && /^(bảng|table)\b/iu.test(prev.text) && f.box.y0 - prev.y < M.B * 2.5) take.push(prev);
    if (!take.length) continue;
    f.caption = take.map(l => l.text).join(' ').slice(0, 300);
    for (const l of take) l.gone = true;
  }
  return flow.filter(e => !e.gone);
}

async function shrinkImages(md, factor, q) {
  const parts = [];
  let last = 0;
  for (const m of md.matchAll(/\]\((data:image\/webp;base64,([A-Za-z0-9+/=]+))\)/g)) {
    const img = await loadImage(Buffer.from(m[2], 'base64'));
    const c = createCanvas(Math.max(1, Math.round(img.width * factor)), Math.max(1, Math.round(img.height * factor)));
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    parts.push(md.slice(last, m.index), '](data:image/webp;base64,' + (await c.encode('webp', q)).toString('base64') + ')');
    last = m.index + m[0].length;
  }
  return parts.join('') + md.slice(last);
}

async function chapterMd(ch, M, ctx) {
  // bỏ dòng tiêu đề lặp lại tên chương ở đầu chương / sau tiêu đề nhỏ (app tự in tên chương)
  const els = [];
  let toks = new Set(tokens(ch.title)), budget = 5;
  const label = !ch.renamed && LABEL_ONLY.test(ch.title); // tên đặt lại (OCR đọc sai) thì dòng sau là thân bài, không ghép
  for (let i = 0; i < ch.els.length; i++) {
    const e = ch.els[i], next = ch.els[i + 1];
    if (e.t === 'sub') { els.push(e); toks = new Set(tokens(e.title)); budget = 3; continue; }
    // dòng đứng riêng ngay sau nhãn "Chương 1" = tên chương
    const alone = e.t === 'line' && label && e.text.length <= 120 && !/[.!?…,;]$/u.test(e.text)
      && (!next || next.t !== 'line' || next.page !== e.page || next.y - e.y > M.S * 1.4);
    if (budget > 0 && e.t === 'line' && (headingish(e, M) || (els.length === 0 && (isCaps(e.text) || alone)))) {
      if (echoes(e, toks)) { budget--; continue; }
      if (label && els.length === 0 && e.text.length <= 120) { ch.title = `${ch.title.replace(/[.:]$/, '')}: ${tidyTitle(e.text)}`; budget = 0; continue; }
    }
    budget = 0;
    els.push(e);
  }
  const blocks = buildBlocks(els, M);
  markPoems(blocks, M);
  markEpigraph(blocks);
  const refs = [];
  const out = [];
  blocks.forEach((b, i) => {
    const s = blockMd(b, refs);
    if (!s) return;
    out.push(i && b.t === 'item' && blocks[i - 1].t === 'item' ? '\n' + s : '\n\n' + s);
  });
  for (const id of [...new Set(refs)]) out.push(`\n\n[^${id}]: ${esc(ctx.notes.get(id) || '')}`);
  let body = out.join('').trim();
  for (let tries = 0; body.length > CHAPTER_MAX && tries < 3; tries++) body = await shrinkImages(body, 0.7, 60);
  return `${'#'.repeat(ch.level)} ${ch.title}\n\n${body}\n`;
}

/** Trang "thông tin ebook" (Tên sách: …, Tác giả: …, Giá bìa: …): không phải nội dung; phần Giới thiệu trên đó = lời giới thiệu sách. */
function infoPage(ch, M) {
  const lines = ch.els.filter(e => e.t === 'line');
  const at = lines.findIndex(l => /^giới thiệu( sách| nội dung)?\s*:?\s*$/iu.test(l.text));
  const head = at >= 0 ? lines.slice(0, at) : lines; // lời giới thiệu sách phía sau không tính vào tỉ lệ
  const kv = head.filter(l => l.text.length < 120 && /^[\p{L}\p{N} ()/.'-]{2,40}\s*:\s*\S/u.test(l.text)
    && INFO_KEY.test(normalizeVi(l.text.split(':')[0]).trim().replace(/\s+/g, ' ')));
  if (kv.length < 4 || kv.length < head.length * 0.25) return null;
  let desc = '';
  if (at >= 0) lines.slice(at + 1).forEach((l, i, arr) => { desc += (i && newPara(arr[i - 1], l, M) ? '\n\n' : i ? ' ' : '') + l.text; });
  return { description: desc.length > 1500 ? desc.slice(0, desc.lastIndexOf('.', 1500) + 1 || 1500) : desc };
}

/* ── Thông tin sách ───────────────────────────────────────── */
function fromFileName(file) {
  let s = path.basename(file, path.extname(file)).normalize('NFC')
    .replace(/^\d+\.\s*/, '').replace(/^\d+-(?=\p{L})/u, '')
    .replace(/-thuviensach\.vn-[0-9a-f-]+$/i, '').replace(/-pdf-[a-z0-9.]+$/i, '').replace(/\s+-\s+bizbooks$/i, '').trim();
  const slug = !/\s/.test(s);
  if (slug) s = s.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  const [title, ...rest] = s.split(/\s+-\s+/);
  const people = rest.join(' - ').split(/\s*&\s*/).filter(Boolean);
  const isTr = p => /\(dịch\)/iu.test(p);
  return {
    title: title.trim(), slug,
    author: people.filter(p => !isTr(p)).join(', '),
    translator: people.filter(isTr).map(p => p.replace(/\s*\(dịch\)\s*/iu, '').trim()).join(', '),
  };
}

const goodInfo = v => typeof v === 'string' && v.trim().length >= 2 && v.length <= 150
  && !/microsoft|word -|\.docx?|untitled|unknown|admin|user|calibre|^\W*$|thuviensach|ebook/iu.test(v);

function sniffCredits(pages) {
  const out = {};
  for (const p of pages.slice(0, 8)) for (const l of p.lines) {
    let m = l.text.match(/^(?:người dịch|dịch giả|biên dịch|dịch thuật|dịch)\s*[:：]\s*(.{3,80})$/iu);
    if (m && !out.translator) out.translator = m[1].trim();
    m = l.text.match(/^(?:nhà xuất bản|nxb)\s*[:：]?\s*(.{3,80})$/iu);
    if (m && !out.publisher) out.publisher = m[1].replace(/^(nhà xuất bản|nxb)\.?\s*/iu, '').trim();
  }
  return out;
}

function frontMatter(meta) {
  const q = v => (/^[\s[{'"|>#&*!%@`]/.test(v) ? `"${v.replace(/"/g, '\\"')}"` : v);
  const lines = ['---', `title: ${q(meta.title)}`];
  for (const k of ['author', 'translator', 'publisher']) if (meta[k]) lines.push(`${k}: ${q(meta[k])}`);
  if (meta.description) lines.push('description: |', ...meta.description.trim().split('\n').map(l => '  ' + l));
  if (meta.cover) lines.push(`cover: ${meta.cover}`);
  if (meta.source_url) lines.push(`source_url: ${meta.source_url}`);
  lines.push('---', '');
  return lines.join('\n');
}

async function coverOf(doc, n) {
  const page = await doc.getPage(n);
  const full = await renderPage(page, COVER.w / page.getViewport({ scale: 1 }).width);
  page.cleanup();
  return coverWebp(full);
}

/** books-meta "cover": ảnh bìa lấy từ file. */
async function coverFile(file) {
  const img = await loadImage(await fs.readFile(file));
  const s = Math.min(1, COVER.w / img.width);
  const c = createCanvas(Math.round(img.width * s), Math.round(img.height * s));
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return coverWebp(c);
}

async function coverWebp(canvas) {
  for (const [scale, q] of [[1, COVER.q], [0.85, 60], [0.7, 50]]) {
    const src = await toWebp(canvas, Math.round(canvas.width * scale), 4000, q);
    if (src.length <= COVER.maxChars) return src;
  }
  return null;
}

/** books-meta "chapters": bỏ tiêu đề tự đoán, mở chương mới ở đoạn khớp "at" (tìm lần lượt sau mục trước; "titles" = nhiều
 *  chương cùng mẫu, như "John yêu quý," mở mỗi lá thư), "drop" bỏ cả đoạn tới mục sau (mục lục in sẵn, bìa sau).
 *  "last": lấy lần khớp cuối (bìa sau chép lại câu mở lá thư cuối; chữ OCR mỗi lần đọc có thể lệch nên không dựa vào lỗi).
 *  "above": bỏ khối tên chương in sẵn ngay trên đoạn mở (tối đa 4 đoạn ngắn, không kết bằng dấu câu: tên chương, số trang,
 *  chữ OCR rác) vì đã có tên chương. */
function setChapters(md, specs) {
  const fm = md.match(/^---\n[\s\S]*?\n---\n/)[0];
  const paras = md.slice(fm.length).split(/\n{2,}/).map(x => x.trim()).filter(x => x && !/^#{1,6} /.test(x));
  const marks = specs.flatMap(sp => (sp.titles ? sp.titles.map(title => ({ ...sp, title })) : [sp]));
  const cuts = [];
  let from = 0;
  for (const m of marks) {
    const re = new RegExp(m.at, 'u');
    const i = paras[m.last ? 'findLastIndex' : 'findIndex']((x, k) => k >= from && re.test(x));
    if (i < 0) throw new Error(`books-meta chapters: không thấy đoạn "${m.at}" (mục ${cuts.length + 1}${m.title ? `, ${m.title}` : ''})`);
    let start = i;
    if (m.above) while (start > from && i - start < 4 && paras[start - 1].length <= 90 && !/[.!?…:"”]$/u.test(paras[start - 1])) start--;
    cuts.push({ ...m, start, i });
    from = i + 1;
  }
  const out = [];
  cuts.forEach((c, k) => {
    const end = cuts[k + 1]?.start ?? paras.length;
    if (!c.drop) out.push(`# ${c.title}`, ...paras.slice(c.i, end));
  });
  if (cuts[0].start > 0) out.splice(1, 0, ...paras.slice(0, cuts[0].start)); // chữ trước mục đầu: vào chương đầu
  return `${fm}\n${out.join('\n\n')}\n`;
}

/* ── Một cuốn ─────────────────────────────────────────────── */
async function extractBook(file, over) {
  const task = pdfjs.getDocument({
    data: new Uint8Array(await fs.readFile(file)), verbosity: 0, fontExtraProperties: true,
    isOffscreenCanvasSupported: false, isImageDecoderSupported: false,
    cMapUrl: PDFJS + 'cmaps/', cMapPacked: true, standardFontDataUrl: PDFJS + 'standard_fonts/', wasmUrl: PDFJS + 'wasm/',
  });
  const doc = await task.promise;
  try {
    const info = (await doc.getMetadata().catch(() => null))?.info || {};
    const fn = fromFileName(file);
    const meta = {
      title: over.title || (fn.slug && goodInfo(info.Title) ? info.Title.trim() : fn.title),
      author: over.author ?? (fn.author || (goodInfo(info.Author) ? info.Author.trim() : '')),
      translator: over.translator ?? fn.translator,
      publisher: over.publisher ?? '',
      description: over.description || '',
      source_url: over.source_url || '',
    };
    const ctx = { fonts: new Map(), images: new Map(), imagePages: new Map(), notes: new Map(), noteSeq: 0, fontStat: new Map(), stats: { notes: 0 } };

    // Thử vài trang: có lớp chữ không, chữ có đọc được không
    let chars = 0, scanLike = 0, hidden = 0, sampleText = '';
    const fonts = new Set();
    const sample = [...new Set([1, 2, ...spread(doc.numPages, 16)])].filter(n => n <= doc.numPages);
    for (const n of sample) {
      const p = await readPageLight(doc, n, ctx, fonts);
      chars += p.chars; sampleText += p.text + ' ';
      if (p.bigImage >= 0.7) { scanLike++; if (p.hidden) hidden++; }
    }
    if ((sampleText.match(GLYPH_RE) || []).length >= 20 && viRatio(sampleText) > 0.01) {
      ctx.fix = new Set([...ctx.fontStat].filter(([, st]) => st.O >= 20 && !st.a).map(([name]) => name));
    }
    const letters = (sampleText.match(/\p{L}/gu) || []).length;
    const legacy = [...fonts].some(f => /(^|[+,])\.?Vn[A-Z]|VNI[-\s]?[A-Z]/.test(f)) // TCVN3 (.Vn…), VNI: chưa có bảng chuyển
      || (letters > 1500 && viRatio(sampleText) < 0.003 && (sampleText.match(/[äëïöüûåãõ]/g) || []).length / letters > 0.04);
    const ocr = scanLike / sample.length >= 0.6;
    const tokensAll = sampleText.split(/\s+/).filter(t => t.length > 1);
    const junk = tokensAll.filter(t => /[_{}\\|�~^]|\p{L}[(),;:]\p{L}/u.test(t)).length / Math.max(1, tokensAll.length);
    // ảnh trang + lớp chữ OCR ẩn còn tốt → dùng lớp chữ (ctx.ocrText); không có chữ / chữ hỏng → đọc ảnh trang (reason)
    ctx.ocrText = ocr && hidden >= scanLike * 0.5;
    const garbled = (viRatio(meta.title) > 0.05 && viRatio(sampleText) < 0.01) || (ocr && junk > 0.03);
    const reason = chars / sample.length < 150 ? 'sách scan (không có lớp chữ)' : legacy ? 'bảng mã cũ (TCVN3 / VNI)' : garbled ? 'chữ OCR hỏng' : null;

    const coverPage = [1, 2].find(n => n <= doc.numPages && (ctx.light.get(n)?.bigImage ?? 0) >= 0.45) ?? (reason ? 1 : null);
    const cover = () => over.cover ? coverFile(over.cover) : coverPage ? coverOf(doc, coverPage) : null;

    let pages = [];
    if (reason) { ctx.ocrText = true; pages = await ocrPages(doc); }
    else for (let n = 1; n <= doc.numPages; n++) pages.push(await readPage(doc, n, ctx));
    const credits = sniffCredits(pages);
    if (!meta.translator && credits.translator) meta.translator = credits.translator;
    if (!meta.publisher && credits.publisher) meta.publisher = credits.publisher;
    meta.cover = await cover();
    for (const p of pages) if (p.n === coverPage) p.skip = true;

    const M = measure(pages);
    let marks = await outlineMarks(doc, pages);
    const dropped = stripRunning(pages, M, [meta.title, ...(marks || []).map(m => m.title)], [meta.title, ...meta.author.split(',')], ctx.ocrText);
    for (const p of pages) footnotes(p, M, ctx);

    let flow = [];
    for (const p of pages) {
      if (p.skip) continue;
      flow.push(...[
        ...p.lines.map(l => ({ t: 'line', ...l, page: p.n, top: l.y - l.size * 0.85, L: p.L, R: p.R })),
        ...p.images.filter(im => ctx.imagePages.get(im.hash).size < 3).map(im => ({ t: 'img', page: p.n, top: im.box.y0, ...im })),
        ...p.figures.map(f => ({ t: 'fig', page: p.n, top: f.box.y0, box: f.box, src: f.src })),
      ].sort((a, b) => a.top - b.top));
    }
    flow = captions(flow, M);
    marks = marks ? printedParts(flow, marks, M) : detectMarks(flow, M);
    flow = placeMarks(flow, marks, M);

    // Chia chương
    const chapters = [];
    let cur = { level: 1, title: 'Mở đầu', els: [], front: true };
    for (const e of flow) {
      if (e.t === 'mark' && e.kind === 'chapter') {
        const base = e.title.replace(/\s*\(\s*(tt|tiếp|tiếp theo|cont\.?|continued)\s*\)\s*$/iu, '').replace(/\s+\d{1,4}$/, '');
        if (base !== e.title && normalizeVi(base) === normalizeVi(cur.title)) continue; // "Tên chương (tt)" / "Tên chương 181" (tiêu đề chạy): phần tiếp của chương trước
        chapters.push(cur); cur = { level: e.level, title: e.title, els: [], part: e.part, conf: Math.min(100, ...[...(e.lines || [])].map(l => l.conf)) }; continue;
      }
      cur.els.push(e.t === 'mark' ? { t: 'sub', title: e.title } : e);
    }
    chapters.push(cur);
    const words = ch => wordCount(ch.els.filter(e => e.t === 'line').map(e => e.text).join(' '));
    for (let i = 0; i + 1 < chapters.length; i++) { // tên chương in trước nhãn phần (vnthuquan): đổi chỗ, nội dung về chương
      const x = chapters[i], y = chapters[i + 1];
      if (!x.part && !x.front && y.part && words(x) < 25) { [x.els, y.els] = [y.els, x.els]; x.level = 2; [chapters[i], chapters[i + 1]] = [y, x]; }
    }
    // "Mục lục" trong mục lục PDF mà lời giới thiệu / lời tựa ngay sau không có mục riêng: tách ở dòng tên mục đứng đầu trang, không thì mất theo
    for (let i = 0; i < chapters.length; i++) {
      const ch = chapters[i];
      if (!SKIP_TITLE.test(ch.title) && !ch.split) continue;
      const j = ch.els.findIndex((e, k) => k > 0 && (e.t === 'sub' ? FRONT_RE.test(e.title)
        : e.t === 'line' && ch.els[k - 1].page !== e.page && e.text.length <= 40 && FRONT_RE.test(e.text) && headingish(e, M)));
      if (j < 0) continue;
      const e = ch.els[j];
      chapters.splice(i + 1, 0, { level: ch.level, title: e.t === 'sub' ? e.title : tidyTitle(e.text), els: ch.els.slice(j + 1), split: true });
      ch.els = ch.els.slice(0, j);
    }
    // mục lục in sẵn không có số trang (ebook, đầu hoặc cuối sách): khúc dòng chỉ gồm tên mục của chính cuốn sách, nêu tên từ 3 chương
    // trở lên (danh sách tóm tắt trong bài chỉ nhắc mục con của chương mình), xen ≤ 2 dòng lẻ (khúc tên dài xuống dòng, "CHƯƠNG 1:" đứng riêng);
    // dòng đánh số "1. …" / "IV. …" nối tiếp khúc (mục con mà mục lục PDF không có) nhưng không tính là tên mục
    // → bỏ cả khúc cùng tiêu đề "Mục lục" ngay trước; chương còn rỗng thì lọc chữ bỏ. Chỉ xét 4 mục đầu và mục cuối, khúc phải bắt đầu
    // ở đầu trang hoặc ngay dưới tiêu đề "Mục lục": danh sách tên chương viết ngay trong bài là chữ thật (Thao túng tâm lý liệt kê
    // các chương sắp tới; Đời ngắn đừng ngủ dài in cả trăm tên bài nối nhau bằng ☎ ở trang đầu)
    const tk = t => normalizeVi(t).replace(/^[\s\d.:)-]+/, '').replace(/[^a-z0-9]+/g, '');
    const chKeys = new Set(chapters.map(c => tk(c.title)));
    const names = [...new Set([...chKeys, ...chapters.flatMap(c => c.els.filter(e => e.t === 'sub').map(e => tk(e.title)))])]
      .filter(k => k.length >= 4).sort((x, y) => y.length - x.length);
    const tocHits = e => { // tên mục mà dòng gồm (vài tên một dòng, dư ≤ 20%) hoặc là khúc của; null = chữ thường
      if (e.t !== 'line') return null;
      const k = tk(e.text);
      if (k.length < 4) return null;
      const whole = k.length >= 12 && names.find(n => n.includes(k));
      if (whole) return [whole];
      let r = k;
      const hits = [];
      for (const n of names) if (r.includes(n)) { hits.push(n); r = r.split(n).join(''); }
      return r.replace(/\d+/g, '').length <= k.length * 0.2 ? hits : null;
    };
    const label = e => (e.t === 'sub' ? e.title : e.text) ?? '';
    for (const ch of chapters.filter((c, k) => k < 4 || k === chapters.length - 1)) {
      const out = [];
      for (let i = 0; i < ch.els.length;) {
        const keys = new Set();
        let end = i, n = 0;
        const start = i === 0 || ch.els[i - 1].page !== ch.els[i].page || SKIP_TITLE.test(label(ch.els[i - 1]));
        if (start && tocHits(ch.els[i])) for (let j = i, h; j < ch.els.length && ch.els[j].t === 'line' && j - end <= 2; j++) {
          if ((h = tocHits(ch.els[j]))) { end = j; n++; h.forEach(x => chKeys.has(x) && keys.add(x)); }
          else if (/^(\d{1,3}|[IVX]{1,4})[.)]\s/.test(ch.els[j].text)) end = j;
        }
        if (n < 4 || keys.size < 3) { out.push(ch.els[i++]); continue; }
        while (out.length && SKIP_TITLE.test(label(out[out.length - 1]))) out.pop();
        i = end + 1;
      }
      ch.els = out;
    }
    for (const ch of chapters.slice(0, 4)) {
      const inf = infoPage(ch, M);
      if (!inf) continue;
      ch.info = true;
      if (!meta.description && inf.description) meta.description = inf.description;
    }
    const kept = chapters.filter((ch, i) => {
      if (ch.info || SKIP_TITLE.test(ch.title)) return false;
      if (ch.front) return words(ch) >= 150 || (chapters.length === 1 && ch.els.length);
      const isPart = ch.level === 1 && chapters[i + 1]?.level === 2;
      return isPart || words(ch) >= 25 || ch.els.some(e => e.t === 'img' || e.t === 'fig');
    });
    if (kept.length && kept[0].front && kept.length === 1) kept[0].title = meta.title;
    if (reason) kept.filter(ch => !ch.front).forEach((ch, k) => { // tên in chữ trang trí, OCR đọc sai: giữ nhãn "Chương 2" nếu đọc ra, không thì "Phần n"
      if (ch.conf < OCR.titleConf) Object.assign(ch, { title: /^(chương|phần)\s+\d{1,3}\b/iu.exec(ch.title)?.[0] ?? `Phần ${k + 1}`, renamed: true });
    });

    let md = frontMatter(meta);
    for (const ch of kept) md += '\n' + await chapterMd(ch, M, ctx);
    return {
      md, ocr: reason, pages: doc.numPages, chapters: kept.length, dropped,
      images: flow.filter(e => e.t === 'img').length, figures: flow.filter(e => e.t === 'fig').length, notes: ctx.stats.notes,
    };
  } finally {
    await task.destroy();
  }
}

/** Đọc nhanh một trang để khám bệnh (chữ, font, ảnh to). */
async function readPageLight(doc, n, ctx, fonts) {
  ctx.light ||= new Map();
  const page = await doc.getPage(n);
  const vp = page.getViewport({ scale: 1 });
  const ops = await page.getOperatorList();
  const tc = await page.getTextContent();
  let ctm = [1, 0, 0, 1, 0, 0], bigImage = 0, hidden = false;
  const stack = [];
  ops.fnArray.forEach((fn, i) => {
    const a = ops.argsArray[i];
    if (fn === OPS.save) stack.push(ctm);
    else if (fn === OPS.restore) ctm = stack.pop() || ctm;
    else if (fn === OPS.transform) ctm = mul(ctm, a);
    else if (fn === OPS.paintFormXObjectBegin) { stack.push(ctm); if (a[0]?.length === 6) ctm = mul(ctm, a[0]); }
    else if (fn === OPS.paintFormXObjectEnd) ctm = stack.pop() || ctm;
    else if (fn === OPS.setTextRenderingMode && a[0] === 3) hidden = true;
    else if (fn === OPS.paintImageXObject || fn === OPS.paintInlineImageXObject) {
      bigImage = Math.max(bigImage, area(clip(boxOf(mul(vp.transform, ctm), 0, 0, 1, 1), vp.width, vp.height)) / (vp.width * vp.height));
    }
  });
  const text = tc.items.map(it => textOf(cleanStr(it.str || ''), fontOf(page, it.fontName, ctx.fonts), ctx)).join(' ');
  for (const it of tc.items) {
    const name = fontOf(page, it.fontName, ctx.fonts).name;
    fonts.add(name);
    const st = ctx.fontStat.get(name) || { O: 0, a: 0 };
    for (const ch of cleanStr(it.str || '').normalize('NFC')) { if (ch === 'Ơ') st.O++; else if (ch === 'à') st.a++; }
    ctx.fontStat.set(name, st);
  }
  const res = { chars: text.replace(/\s+/g, '').length, text, bigImage, hidden };
  ctx.light.set(n, res);
  page.cleanup();
  return res;
}

/* ── Chạy ─────────────────────────────────────────────────── */
async function main() {
  const argv = process.argv.slice(2);
  const opt = { inputs: [], out: null, only: null };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--out') opt.out = argv[++i];
    else if (argv[i] === '--only') opt.only = argv[++i];
    else opt.inputs.push(argv[i]);
  }
  if (!opt.inputs.length) { console.log(USAGE); process.exitCode = 1; return; }
  const files = [];
  for (const p of opt.inputs) {
    if ((await fs.stat(p)).isDirectory()) {
      for (const f of (await fs.readdir(p)).sort((a, b) => a.localeCompare(b, 'vi'))) if (/\.pdf$/i.test(f)) files.push(path.join(p, f));
    } else files.push(p);
  }
  const out = opt.out || path.join(path.dirname(path.resolve(files[0] || opt.inputs[0])), 'da-tach');
  await fs.mkdir(out, { recursive: true });
  const metaPath = path.join(out, 'books-meta.json');
  const metaMap = await fs.readFile(metaPath, 'utf8').then(JSON.parse).catch(e => {
    if (e.code === 'ENOENT') return {};
    throw new Error(`Không đọc được ${metaPath}: ${e.message}`);
  });
  const only = opt.only && normalizeVi(opt.only);
  const failed = [];
  let i = 0;
  try {
    for (const file of files) {
      const name = path.basename(file);
      i++;
      if (only && !normalizeVi(name).includes(only)) continue;
      const over = { ...(metaMap[name] || metaMap[name.normalize('NFC')]) };
      if (over.cover) over.cover = path.resolve(out, over.cover);
      if (over.skip) { console.log(`[${i}/${files.length}] ${name} — bỏ qua (books-meta.json)`); continue; }
      const t0 = Date.now();
      try {
        const r = await extractBook(file, over);
        if (over.chapters) r.md = setChapters(r.md, over.chapters);
        const target = path.join(out, path.basename(name, path.extname(name)) + '.md');
        const check = parseBook(r.md, path.basename(target));
        if (check.error) throw new Error('parseBook: ' + check.error);
        await fs.writeFile(target, r.md, 'utf8');
        const sec = Math.round((Date.now() - t0) / 1000);
        const mb = (Buffer.byteLength(r.md) / 1048576).toFixed(1);
        console.log(`[${i}/${files.length}] ${check.meta.title} — ${r.ocr ? `đọc ảnh (${r.ocr}) · ` : ''}${r.pages} trang · ${check.chapters.length} mục · ${check.word_count.toLocaleString('vi')} chữ · ${r.images} hình · ${r.figures} bảng/sơ đồ · ${r.notes} chú thích · ${mb} MB · ${sec}s`);
      } catch (e) {
        failed.push(`${name}: ${e.message}`);
        console.log(`[${i}/${files.length}] ${name} — LỖI: ${e.message}`);
      }
    }
  } finally {
    await scheduler?.terminate(); // luồng đọc ảnh còn sống thì Node không thoát
  }
  console.log(`\nXong. File .md ở: ${out}`);
  if (failed.length) { console.log(`\nLỗi:\n- ${failed.join('\n- ')}`); process.exitCode = 1; }
}

main().catch(e => { console.error(e); process.exitCode = 1; });
