import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import ReactMarkdown, { defaultUrlTransform } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import AppIcon from '../AppIcon';
import BookFlipView from './BookFlipView';
import BookScrollView from './BookScrollView';
import { useTheme } from '../../contexts/ThemeContext';
import { useToast } from '../../contexts/ToastContext';
import { FONT_SIZES } from '../../hooks/useBookPrefs';
import { useCollections } from '../../hooks/useCollections';
import {
  bookProgress, locateProgress, minutesFor, formatMinutes, isPartAt, splitChapterTitle, guessLang, bookQuote,
} from '../../utils/bookUtils';
import { markdownToPlainText } from '../../utils/kbDeriveUtils';
import { extractDriveFileId } from '../../utils/mediaUtils';

/**
 * BookReader — trình đọc toàn màn của Tủ sách (portal lên body, /books/:bookId/read).
 * Hai kiểu đọc dùng chung nguồn chương: "Lật trang" (BookFlipView) và "Cuộn dọc" (BookScrollView).
 *   tải chương → hình data URL đổi thành blob URL → react-markdown dựng một lần trong khung ẩn
 *   → lấy innerHTML (ghi sẵn width/height thật của hình) → các trang chỉ chép chuỗi html đó.
 * Sách không có chữ (scan) hoặc chọn "Bản gốc": xem file Google Drive trong khung.
 */
const REMARK_PLUGINS = [remarkGfm];
const REHYPE_OPTIONS = { footnoteLabel: 'Chú thích', footnoteBackLabel: 'Quay lại đoạn văn' };
const urlTransform = (url, key) => (key === 'src' && url.startsWith('blob:') ? url : defaultUrlTransform(url));
const MD_COMPONENTS = {
  img: ({ src, alt }) => (
    <span className="bk-fig">
      <img src={src} alt={alt || ''} decoding="async" />
      {alt ? <span className="bk-cap">{alt}</span> : null}
    </span>
  ),
  pre: ({ children }) => {
    const code = children?.props;
    return /\blanguage-poem\b/.test(code?.className || '')
      ? <div className="bk-poem">{String(code.children ?? '').replace(/\n+$/, '')}</div>
      : <pre>{children}</pre>;
  },
  p: ({ node, children }) => {
    const first = node?.children?.[0];
    return <p className={first?.type === 'text' && /^[—–]\s/.test(first.value) ? 'bk-attrib' : undefined}>{children}</p>;
  },
  a: ({ node, href = '', ...rest }) => (/^https?:/i.test(href)
    ? <a {...rest} href={href} target="_blank" rel="noopener noreferrer" />
    : <a {...rest} href={href} />),
};

const DATA_IMG = /\]\(data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=]+)/g;
/** Hình data URL trong chương → blob URL: chuỗi html ngắn, chép vào nhiều trang không nặng. */
function withBlobImages(body, urls) {
  return body.replace(DATA_IMG, (m, type, b64) => {
    try {
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const url = URL.createObjectURL(new Blob([bytes], { type }));
      urls.push(url);
      return `](${url}`;
    } catch {
      return m;
    }
  });
}

/** Dựng html một chương trong khung ẩn; chờ hình tải để ghi kích thước thật (đo trang mới đúng). */
function ChapterSource({ c, chapter, isPart, body, onHtml }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    const imgs = [...el.querySelectorAll('img')];
    let live = true;
    Promise.all(imgs.map(img => img.decode().catch(() => {}))).then(() => {
      if (!live) return;
      const copy = el.cloneNode(true);
      copy.querySelectorAll('img').forEach((img, i) => {
        if (imgs[i].naturalWidth) { img.width = imgs[i].naturalWidth; img.height = imgs[i].naturalHeight; }
      });
      onHtml(c, copy.innerHTML);
    });
    return () => { live = false; };
  }, [c, body, onHtml]);
  const { label, title } = splitChapterTitle(chapter.title);
  return (
    <div ref={ref}>
      {chapter.title ? (
        <header className={`bk-ch-head${isPart ? ' is-part' : ''}`}>
          {label ? <div className="bk-ch-label">{label}</div> : null}
          <h1 className="bk-ch-title">{title}</h1>
        </header>
      ) : null}
      <ReactMarkdown remarkPlugins={REMARK_PLUGINS} remarkRehypeOptions={REHYPE_OPTIONS} urlTransform={urlTransform} components={MD_COMPONENTS}>
        {body}
      </ReactMarkdown>
    </div>
  );
}

function OriginalView({ book }) {
  const driveId = extractDriveFileId(book.source_url);
  if (driveId) {
    return <iframe className="bk-original" src={`https://drive.google.com/file/d/${driveId}/preview`} title={`Bản gốc: ${book.title}`} allow="autoplay" />;
  }
  return (
    <div className="bk-rmsg">
      {book.source_url ? (
        <>
          <p>Bản gốc nằm ở trang ngoài.</p>
          <a className="bk-btn" href={book.source_url} target="_blank" rel="noopener noreferrer">Mở bản gốc <AppIcon name="external" size={15} /></a>
        </>
      ) : (
        <>
          <p>Cuốn này chưa có nội dung để đọc.</p>
          <p className="bk-hint">Thêm link bản gốc (Google Drive) ở trang sách.</p>
        </>
      )}
    </div>
  );
}

function TocList({ toc, current, onPick }) {
  const ref = useRef(null);
  useEffect(() => { ref.current?.querySelector('.is-current')?.scrollIntoView({ block: 'center' }); }, []);
  return (
    <ol ref={ref} className="bk-toc bk-sheet__body">
      {toc.map((ch, i) => {
        const part = isPartAt(toc, i);
        const cls = ['bk-toc__item', part && 'is-part', ch.level === 2 && 'is-sub', i === current && 'is-current'].filter(Boolean).join(' ');
        return (
          <li key={ch.idx}>
            <button type="button" className={cls} onClick={() => onPick(i)} aria-current={i === current ? 'true' : undefined}>
              <span className="bk-toc__name">{ch.title || 'Mở đầu'}</span>
              <span className="bk-toc__meta">{part ? '' : formatMinutes(minutesFor(ch.word_count))}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

const TEXT_SEL = '.bk-pg__body > .bk-text, .bk-scroll .bk-text';
const textOf = n => (n.nodeType === 1 ? n : n.parentElement)?.closest(TEXT_SEL);

/**
 * Đoạn đang bôi đen trong trang sách → { text, top, bottom, mid } (toạ độ phần đang thấy, để đặt nút) hoặc null.
 * Lật hai trang: mỗi trang chép cả chương, bôi qua gáy thì điểm đầu nằm ở bản trang trái, điểm cuối ở bản trang phải.
 * Hai bản cùng một html nên đổi điểm cuối về đúng chỗ đó trong bản trang trái rồi mới lấy chữ.
 */
function readSelection() {
  const sel = window.getSelection();
  if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
  const r = sel.getRangeAt(0);
  const a = textOf(r.startContainer);
  const b = textOf(r.endContainer);
  if (!a || !b) return null;
  const range = r.cloneRange();
  let tail = r;
  if (a !== b) {
    const path = [];
    for (let n = r.endContainer; n !== b; n = n.parentNode) path.unshift([...n.parentNode.childNodes].indexOf(n));
    const end = path.reduce((n, i) => n?.childNodes[i], a);
    if (!end) return null; // hai trang không cùng chương (đang lật dở)
    range.setEnd(end, r.endOffset);
    tail = document.createRange();
    tail.setStart(b, 0);
    tail.setEnd(r.endContainer, r.endOffset);
  }
  const frag = range.cloneContents();
  frag.querySelectorAll('.bk-fig, [data-footnote-ref]').forEach(n => n.remove());
  frag.querySelectorAll('p, li, h1, h2, h3, h4, h5, h6, blockquote, header, div, br, td, th').forEach(n => n.after(' '));
  const text = frag.textContent.replace(/\s+/g, ' ').trim();
  // Chỉ những dòng đang thấy, trong khung trang chứa điểm cuối (cột ẩn của luồng chữ bị cắt khỏi trang).
  const frame = b.closest('.bk-pg__body, .bk-scroll').getBoundingClientRect();
  const lines = [...tail.getClientRects()].filter(l => (
    l.width && l.bottom > frame.top && l.top < frame.bottom && l.right > frame.left && l.left < frame.right
  ));
  if (!text || !lines.length) return null;
  return {
    text,
    top: Math.min(...lines.map(l => l.top)),
    bottom: Math.max(...lines.map(l => l.bottom)),
    mid: (Math.min(...lines.map(l => l.left)) + Math.max(...lines.map(l => l.right))) / 2,
  };
}

const MODES = [['flip', 'Lật trang'], ['scroll', 'Cuộn dọc']];
const THEMES = [['auto', 'Tự động'], ['paper', 'Giấy'], ['sepia', 'Sepia'], ['night', 'Đêm']];

export default function BookReader({ book, start, prefs, setPrefs, getToc, loadChapter, onSave, onClose, onWrapUp }) {
  const { theme: appTheme, reduceMotion } = useTheme();
  const { showToast } = useToast();
  const { addItem } = useCollections();
  const hasText = book.chapter_count > 0;
  const [original, setOriginal] = useState(() => !hasText || !!start?.original);

  // Mục lục
  const [toc, setToc] = useState(null);
  const [tocError, setTocError] = useState('');
  const [tocTry, setTocTry] = useState(0);
  const [target, setTarget] = useState(() => {
    const at = start?.chapter != null ? { c: start.chapter, ratio: 0 } : { c: book.pos_chapter || 0, ratio: book.pos_ratio || 0 };
    return { ...at, key: 0, cover: !at.c && !at.ratio }; // mở ở đầu sách: Lật trang bắt đầu từ bìa trước
  });
  useEffect(() => {
    if (!hasText) return undefined;
    let live = true;
    getToc(book.id).then(r => {
      if (!live) return;
      setTocError(r.error || '');
      if (!r.toc) return;
      setToc(r.toc);
      setTarget(t => ({ ...t, c: Math.max(0, Math.min(t.c, r.toc.length - 1)) }));
    });
    return () => { live = false; };
  }, [book.id, hasText, getToc, tocTry]);

  // Đo trang cần đúng phông Spectral (cả bộ chữ tiếng Việt), chờ tải tối đa 2,5 giây.
  const [fontsReady, setFontsReady] = useState(() => !document.fonts);
  useEffect(() => {
    if (!document.fonts) return undefined;
    let live = true;
    const sample = 'Aa Đđ Ơơ Ưư Ạạ Ễễ';
    const faces = ['400', 'italic 400', '500', '600'].map(w => document.fonts.load(`${w} 18px Spectral`, sample));
    const timeout = new Promise(resolve => { setTimeout(resolve, 2500); });
    Promise.race([Promise.all(faces), timeout]).catch(() => {}).then(() => { if (live) setFontsReady(true); });
    return () => { live = false; };
  }, []);

  // Chương: { loading } → { body } (khung ẩn dựng html) → { html } | { error }
  // ponytail: giữ mọi chương đã mở tới khi đóng sách; sách rất nhiều hình đọc liền một mạch thì nên bỏ bớt chương xa.
  const [docs, setDocs] = useState({});
  const [lang, setLang] = useState(null);
  const docsRef = useRef({});
  const urlsRef = useRef([]);
  const aliveRef = useRef(true);
  useEffect(() => {
    aliveRef.current = true;
    const urls = urlsRef.current;
    return () => {
      aliveRef.current = false;
      urls.forEach(u => URL.revokeObjectURL(u));
      urls.length = 0;
    };
  }, []);
  const setDoc = useCallback((c, doc) => {
    docsRef.current = { ...docsRef.current, [c]: doc };
    setDocs(docsRef.current);
  }, []);
  const ensure = useCallback((c) => {
    if (!toc || c < 0 || c >= toc.length || docsRef.current[c]) return;
    setDoc(c, { loading: true });
    loadChapter(book.id, toc[c].idx).then(r => {
      if (!aliveRef.current) return;
      if (r.error) { setDoc(c, { error: r.error }); return; }
      const body = withBlobImages(r.body, urlsRef.current);
      setLang(l => l || guessLang(body));
      setDoc(c, { body });
    });
  }, [toc, book.id, loadChapter, setDoc]);
  const retry = useCallback((c) => {
    docsRef.current = { ...docsRef.current, [c]: null };
    ensure(c);
  }, [ensure]);
  const onHtml = useCallback((c, html) => setDoc(c, { html }), [setDoc]);

  // Lưu chỗ đang đọc: gom 1,5 giây; đóng sách hoặc rời ứng dụng thì lưu ngay.
  const saveRef = useRef(onSave);
  useLayoutEffect(() => { saveRef.current = onSave; });
  const pendingRef = useRef(null);
  const timerRef = useRef(0);
  const flush = useCallback(() => {
    clearTimeout(timerRef.current);
    const patch = pendingRef.current;
    pendingRef.current = null;
    if (patch) saveRef.current(patch);
  }, []);
  useEffect(() => {
    const onHide = () => { if (document.visibilityState === 'hidden') flush(); };
    document.addEventListener('visibilitychange', onHide);
    return () => { document.removeEventListener('visibilitychange', onHide); flush(); };
  }, [flush]);

  const [pos, setPos] = useState(null); // { c, ratio, seen, page?, pages?, per? } — báo từ kiểu đọc đang mở
  const [chrome, setChrome] = useState(true);
  const [panel, setPanel] = useState(null); // 'toc' | 'settings'
  const [note, setNote] = useState(null);
  const [zoom, setZoom] = useState(null);
  const [scrub, setScrub] = useState(null);

  const finishedRef = useRef(!!book.finished_at);
  const movedRef = useRef(false);
  const onMove = useCallback((m) => {
    setPos(m);
    if (movedRef.current) setChrome(false);
    else movedRef.current = true;
    const now = new Date().toISOString();
    const patch = { pos_chapter: m.c, pos_ratio: m.ratio, progress: bookProgress(toc, m.c, m.seen), last_read_at: now };
    if (!finishedRef.current && m.c === toc.length - 1 && m.seen >= 0.999) {
      patch.finished_at = now;
      finishedRef.current = true;
    }
    pendingRef.current = { ...pendingRef.current, ...patch };
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(flush, 1500);
  }, [toc, flush]);

  const jump = useCallback((c, ratio = 0) => {
    setPanel(null);
    setTarget(t => ({ c, ratio, key: t.key + 1 }));
  }, []);
  const toggleChrome = useCallback(() => setChrome(v => !v), []);

  // Bấm trong trang: hình → xem to; chú thích [^n] → ô chú thích; link #… không đổi URL.
  const onContentClick = useCallback((e) => {
    const a = e.target.closest('a');
    const img = !a && e.target.closest('img');
    if (img) { setZoom({ src: img.currentSrc || img.src, alt: img.alt }); return true; }
    if (!a) return false;
    const href = a.getAttribute('href') || '';
    if (!href.startsWith('#')) return false;
    e.preventDefault();
    if (a.hasAttribute('data-footnote-ref')) {
      const li = a.closest('.bk-text')?.querySelector(`[id="${CSS.escape(decodeURIComponent(href.slice(1)))}"]`);
      if (li) {
        const copy = li.cloneNode(true);
        copy.querySelectorAll('[data-footnote-backref]').forEach(n => n.remove());
        setNote({ label: a.textContent.trim(), text: copy.textContent.trim() });
      }
    }
    return true;
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      if (zoom) setZoom(null);
      else if (note) setNote(null);
      else if (panel) setPanel(null);
      else if (!window.getSelection().isCollapsed) window.getSelection().removeAllRanges();
      else onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoom, note, panel, onClose]);

  const layerRef = useRef(null);
  useEffect(() => {
    document.body.classList.add('in-book-reader');
    layerRef.current?.focus({ preventScroll: true });
    return () => document.body.classList.remove('in-book-reader');
  }, []);

  // Bôi đen chữ → nút "Lưu trích dẫn" dưới đoạn chọn, hiện khi thôi kéo / cuộn 180ms.
  // Đoạn chọn mất (điện thoại: chạm vào chính nút cũng bỏ chọn) thì nút cũng chờ 180ms mới ẩn, để cú chạm kịp tới nút.
  const [quote, setQuote] = useState(null); // { text, x, y }
  const [savingQuote, setSavingQuote] = useState(false);
  useEffect(() => {
    let timer = 0;
    const place = () => {
      const s = readSelection();
      if (!s) { setQuote(null); return; }
      const H = 44;
      const gap = window.matchMedia('(pointer: coarse)').matches ? 30 : 10; // chạm: chừa chỗ hai tay nắm chọn chữ
      let y = s.bottom + gap;
      if (y + H > window.innerHeight - 12) y = s.top - gap - H;
      setQuote({
        text: s.text,
        x: Math.min(Math.max(s.mid, 90), window.innerWidth - 90),
        y: Math.min(Math.max(y, 12), window.innerHeight - 12 - H),
      });
    };
    const later = (hide) => {
      if (hide) setQuote(null);
      clearTimeout(timer);
      timer = setTimeout(place, 180);
    };
    const onSelect = () => later(!window.getSelection().isCollapsed);
    const onShift = () => later(true);
    const layer = layerRef.current;
    document.addEventListener('selectionchange', onSelect);
    layer.addEventListener('scroll', onShift, true);
    window.addEventListener('resize', onShift);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('selectionchange', onSelect);
      layer.removeEventListener('scroll', onShift, true);
      window.removeEventListener('resize', onShift);
    };
  }, []);

  const keepPlace = () => { if (pos) setTarget(t => ({ c: pos.c, ratio: pos.ratio, key: t.key + 1 })); };
  const setMode = (mode) => {
    if (mode === prefs.mode) return;
    keepPlace();
    setPrefs({ mode });
  };
  const toggleOriginal = () => {
    if (!original) keepPlace();
    setOriginal(o => !o);
    setPanel(null);
  };
  const si = FONT_SIZES.indexOf(prefs.size);
  const setSize = (d) => { const next = FONT_SIZES[si + d]; if (next) setPrefs({ size: next }); };

  const reading = !original && !!toc?.length && fontsReady;
  const showChrome = chrome || !!panel || !reading;
  const rd = prefs.theme === 'auto' ? (appTheme === 'light' ? 'paper' : 'night') : prefs.theme;

  const cur = reading && pos ? toc[pos.c] : null;
  const progress = cur ? bookProgress(toc, pos.c, pos.seen) : book.progress;
  const scrubAt = scrub != null && toc ? locateProgress(toc, scrub / 1000) : null;
  const commitScrub = () => {
    if (scrub == null) return;
    setScrub(null);
    jump(scrubAt.chapter, scrubAt.ratio);
  };
  const atEnd = !!cur && pos.c === toc.length - 1 && pos.seen >= 0.999; // hết sách: thanh dưới hiện "Viết đúc kết"
  let status = '';
  if (cur) {
    const a = (pos.page ?? 0) + 1;
    const b = pos.pages ? Math.min(pos.page + pos.per, pos.pages) : a;
    const where = pos.pages ? `Trang ${a}${b > a ? `–${b}` : ''} / ${pos.pages}` : `${Math.round(pos.seen * 100)}% chương`;
    const left = minutesFor(cur.word_count * (1 - pos.seen));
    status = `${where} · ${left < 1 ? 'sắp hết chương' : `còn khoảng ${formatMinutes(left)} hết chương`}`;
  }

  // Lưu thành lời nhắc ở Knowledge → Tiếp lửa (bài Trích dẫn), cùng đường tạo bài với /collect;
  // book_id: hiện cả ở mục Ghi chép của trang sách.
  const saveQuote = async () => {
    const { title, body } = bookQuote(quote.text, book, cur?.title);
    const bodyText = markdownToPlainText(body);
    setSavingQuote(true);
    const saved = await addItem({
      type: 'quote', book_id: book.id, title, body, body_text: bodyText, word_count: bodyText.split(' ').length, status: 'read',
    });
    setSavingQuote(false);
    if (!saved) { showToast('Chưa lưu được trích dẫn. Thử lại.', { icon: 'warning' }); return; }
    window.getSelection().removeAllRanges();
    setQuote(null);
    showToast('Đã lưu trích dẫn vào Tiếp lửa');
  };

  const active = !panel && !note && !zoom;
  const viewProps = {
    toc, docs, ensure, retry, target, lang: lang || 'vi', fontPx: prefs.size,
    active, onMove, onTapCenter: toggleChrome, onContentClick,
  };

  return createPortal(
    <div ref={layerRef} className="bk-layer bk-reader" data-rd={rd} role="dialog" aria-modal="true" aria-label={book.title} tabIndex={-1}>
      <header className={`bk-rbar bk-rbar--top${showChrome ? '' : ' is-hidden'}`}>
        <button type="button" className="bk-ibtn" onClick={onClose} aria-label="Đóng sách"><AppIcon name="back" size={20} /></button>
        <div className="bk-rbar__title">
          <strong>{book.title}</strong>
          {cur ? <span>{cur.title || 'Mở đầu'}</span> : null}
        </div>
        {reading ? (
          <button type="button" className={`bk-ibtn${panel === 'toc' ? ' is-on' : ''}`} onClick={() => setPanel(p => (p === 'toc' ? null : 'toc'))} aria-label="Mục lục" aria-expanded={panel === 'toc'}>
            <AppIcon name="list" size={20} />
          </button>
        ) : null}
        {hasText ? (
          <button type="button" className={`bk-ibtn${panel === 'settings' ? ' is-on' : ''}`} onClick={() => setPanel(p => (p === 'settings' ? null : 'settings'))} aria-label="Cài đặt đọc" aria-expanded={panel === 'settings'}>
            <AppIcon name="sliders" size={20} />
          </button>
        ) : null}
      </header>

      <main className="bk-rmain">
        {original || (toc && !toc.length) ? <OriginalView book={book} />
          : tocError ? (
            <div className="bk-rmsg"><p>{tocError}</p><button type="button" className="bk-btn" onClick={() => setTocTry(n => n + 1)}>Thử lại</button></div>
          ) : !reading ? <div className="bk-rmsg"><p>Đang mở sách…</p></div>
            : prefs.mode === 'scroll' ? <BookScrollView key={`s${target.key}`} {...viewProps} />
              : <BookFlipView key={`f${target.key}`} {...viewProps} book={book} reduceMotion={reduceMotion} />}
      </main>

      {cur ? (
        <footer className={`bk-rbar bk-rbar--bottom${showChrome ? '' : ' is-hidden'}`}>
          <input
            type="range"
            className="bk-scrub"
            min="0"
            max="1000"
            value={scrub ?? Math.round(progress * 1000)}
            aria-label="Tiến độ cả cuốn"
            aria-valuetext={`${Math.round((scrub ?? progress * 1000) / 10)}%`}
            onChange={e => setScrub(Number(e.target.value))}
            onPointerUp={commitScrub}
            onKeyUp={commitScrub}
            onBlur={commitScrub}
          />
          <div className="bk-rbar__label">
            <span className="bk-rbar__chap">{scrubAt ? toc[scrubAt.chapter].title || 'Mở đầu' : cur.title || 'Mở đầu'}</span>
            {atEnd && !scrubAt ? (
              <button type="button" className="bk-rbar__wrap" onClick={onWrapUp}><AppIcon name="pencil" size={14} /> Hết sách · Viết đúc kết</button>
            ) : <span>{scrubAt ? `${Math.round(scrub / 10)}%` : status}</span>}
          </div>
        </footer>
      ) : null}

      {quote && active ? (
        <button
          type="button"
          className="bk-btn bk-btn--primary bk-quote"
          style={{ left: quote.x, top: quote.y }}
          onPointerDown={e => e.preventDefault()} // giữ đoạn chọn: không cướp focus, không bỏ bôi đen
          onClick={saveQuote}
          disabled={savingQuote}
        >
          <AppIcon name="quotes" size={16} /> Lưu trích dẫn
        </button>
      ) : null}

      {panel ? (
        <>
          <div className="bk-scrim" onClick={() => setPanel(null)} aria-hidden="true" />
          <section className="bk-sheet" role="dialog" aria-label={panel === 'toc' ? 'Mục lục' : 'Cài đặt đọc'}>
            <div className="bk-sheet__head">
              <h2>{panel === 'toc' ? 'Mục lục' : 'Cài đặt đọc'}</h2>
              <button type="button" className="bk-ibtn" onClick={() => setPanel(null)} aria-label="Đóng"><AppIcon name="x" size={18} /></button>
            </div>
            {panel === 'toc' && toc ? <TocList toc={toc} current={pos?.c ?? target.c} onPick={i => jump(i, 0)} /> : (
              <div className="bk-sheet__body bk-set">
                <div className="bk-set__row">
                  <span>Kiểu đọc</span>
                  <div className="bk-seg">
                    {MODES.map(([id, label]) => <button key={id} type="button" aria-pressed={prefs.mode === id} onClick={() => setMode(id)}>{label}</button>)}
                  </div>
                </div>
                <div className="bk-set__row">
                  <span>Nền</span>
                  <div className="bk-seg">
                    {THEMES.map(([id, label]) => <button key={id} type="button" aria-pressed={prefs.theme === id} onClick={() => setPrefs({ theme: id })}>{label}</button>)}
                  </div>
                </div>
                <div className="bk-set__row">
                  <span>Cỡ chữ</span>
                  <div className="bk-size">
                    <button type="button" disabled={si <= 0} onClick={() => setSize(-1)} aria-label="Chữ nhỏ hơn">A−</button>
                    <span>{prefs.size}</span>
                    <button type="button" disabled={si >= FONT_SIZES.length - 1} onClick={() => setSize(1)} aria-label="Chữ to hơn">A+</button>
                  </div>
                </div>
                {book.source_url ? (
                  <div className="bk-set__row">
                    <span>Bản gốc</span>
                    <button type="button" className="bk-btn" onClick={toggleOriginal}>{original ? 'Đọc bản chữ' : 'Xem bản gốc'}</button>
                  </div>
                ) : null}
              </div>
            )}
          </section>
        </>
      ) : null}

      {note ? (
        <div className="bk-scrim bk-scrim--note" onClick={() => setNote(null)}>
          <div className="bk-note" role="dialog" aria-label={`Chú thích ${note.label}`} onClick={e => e.stopPropagation()}>
            <div className="bk-note__head">
              <span>Chú thích {note.label}</span>
              <button type="button" className="bk-ibtn" onClick={() => setNote(null)} aria-label="Đóng"><AppIcon name="x" size={16} /></button>
            </div>
            <p>{note.text}</p>
          </div>
        </div>
      ) : null}

      {zoom ? (
        <div className="bk-zoom" role="dialog" aria-label="Xem hình" onClick={() => setZoom(null)}>
          <img src={zoom.src} alt={zoom.alt} />
          {zoom.alt ? <p>{zoom.alt}</p> : null}
          <button type="button" className="bk-ibtn bk-zoom__close" aria-label="Đóng"><AppIcon name="x" size={20} /></button>
        </div>
      ) : null}

      <div className="bk-source" hidden>
        {toc ? Object.entries(docs).map(([k, d]) => (d?.body != null ? (
          <ChapterSource key={k} c={Number(k)} chapter={toc[k]} isPart={isPartAt(toc, Number(k))} body={d.body} onHtml={onHtml} />
        ) : null)) : null}
      </div>
    </div>,
    document.body,
  );
}
