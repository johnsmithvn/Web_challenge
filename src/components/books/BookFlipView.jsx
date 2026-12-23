import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import AppIcon from '../AppIcon';
import BookCover from './BookCover';
import { pageFromRatio, stepView } from '../../utils/bookUtils';

/**
 * BookFlipView — đọc kiểu "Lật trang" (giống sách giấy / flipbook).
 * Mỗi chương dàn bằng CSS multi-column: cột = trang; một trang = khung cắt nhìn vào luồng chữ dịch
 * sang trái `--p` cột. Máy tính ngang: hai trang (trái / phải), điện thoại: một trang.
 * Lật = một tờ (leaf) xoay quanh gáy: mặt trước là trang đang đọc, mặt sau là trang kế.
 * Kéo / vuốt thì tờ đi theo tay; bấm mép, phím ←/→, cuộn chuột thì tờ tự lật.
 * Có bìa: mở ở đầu sách thì sách đang gập (bìa trước); lật qua màn cuối thì gập lại (bìa sau).
 */
const GAP = 48;        // khoảng giữa hai cột trong luồng chữ (không nhìn thấy, chỉ để không dính nhau)
const TURN_MS = 620;

function geometry(w, h) {
  if (w >= 960 && w / h >= 1.2) {
    const pageH = Math.min(h - 32, 980);
    const pageW = Math.min(Math.round(pageH * 0.7), Math.floor((w - 150) / 2));
    const padX = Math.round(Math.min(64, Math.max(32, pageW * 0.1)));
    return { per: 2, phone: false, pageW, pageH, padX, padTop: 58, padBottom: 54 };
  }
  const phone = w < 640;
  const pageW = phone ? w : Math.min(w - 120, 700);
  const pageH = phone ? h : h - 32;
  const padX = phone ? 22 : Math.round(Math.max(36, pageW * 0.09));
  return { per: 1, phone, pageW, pageH, padX, padTop: phone ? 50 : 58, padBottom: phone ? 42 : 54 };
}

/**
 * Dàn ẩn một chương để biết số trang (cột chứa mảnh cuối của phần tử cuối).
 * html phải có sẵn width/height trên mọi <img> (trình đọc ghi từ kích thước thật khi dựng html),
 * nên đo một lần là đúng, không phải chờ hình tải.
 */
function Measure({ c, html, lang, layoutKey, onPages }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const last = el.lastElementChild;
    if (!last) { onPages(c, layoutKey, 1); return; }
    const rects = last.getClientRects();
    const r = rects[rects.length - 1] || last.getBoundingClientRect();
    const step = el.clientWidth + GAP;
    onPages(c, layoutKey, Math.max(1, Math.floor((r.left - el.getBoundingClientRect().left) / step + 0.01) + 1));
  }, [c, html, layoutKey, onPages]);
  return <div ref={ref} className="bk-text bk-flow" lang={lang} dangerouslySetInnerHTML={{ __html: html }} />;
}

function Page({ side, html, page, head, num, lang, state, onRetry, none, cover, book }) {
  if (none) return <div className={`bk-pg bk-pg--${side} bk-pg--none`} />;
  if (cover) { // ảnh bìa trên nền chính nó làm mờ; bìa sau ẩn ảnh / chữ (CSS), chỉ còn nền
    return (
      <div className={`bk-pg bk-pg--${side} bk-pg--cover${cover === 'back' ? ' is-back' : ''}`}>
        {book.cover ? <img className="bk-pg__blur" src={book.cover} alt="" /> : null}
        <BookCover book={book} size="page" />
      </div>
    );
  }
  return (
    <div className={`bk-pg bk-pg--${side}`}>
      {head ? <div className="bk-pg__head">{head}</div> : null}
      <div className="bk-pg__body">
        {html != null ? <div className="bk-text bk-flow" lang={lang} style={{ '--p': page }} dangerouslySetInnerHTML={{ __html: html }} /> : null}
        {state === 'loading' ? <div className="bk-pg__msg">Đang mở chương…</div> : null}
        {state === 'error' ? (
          <div className="bk-pg__msg">Không tải được chương này.<button type="button" className="bk-btn" onClick={onRetry}>Thử lại</button></div>
        ) : null}
      </div>
      {num != null ? <div className="bk-pg__num">{num}</div> : null}
    </div>
  );
}

export default function BookFlipView({
  toc, docs, ensure, retry, target, lang, fontPx, book, reduceMotion, active, onMove, onTapCenter, onContentClick,
}) {
  const stageRef = useRef(null);
  const [size, setSize] = useState(null);
  useLayoutEffect(() => {
    const el = stageRef.current;
    const read = () => setSize(s => (s && s.w === el.clientWidth && s.h === el.clientHeight ? s : { w: el.clientWidth, h: el.clientHeight }));
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const geo = size ? geometry(size.w, size.h) : null;
  const per = geo?.per ?? 1;
  const cw = geo ? geo.pageW - 2 * geo.padX : 0;
  const ch = geo ? geo.pageH - geo.padTop - geo.padBottom : 0;
  const layoutKey = geo ? `${per}:${cw}x${ch}:${fontPx}:${lang}` : '';

  // Số trang từng chương, gắn với cách dàn (cỡ chữ, khổ trang) lúc đo.
  const [pages, setPages] = useState({});
  const pagesOf = useCallback(c => (pages[c]?.key === layoutKey ? pages[c].n : null), [pages, layoutKey]);
  const onPages = useCallback((c, key, n) => setPages(prev => (
    prev[c]?.key === key && prev[c]?.n === n ? prev : { ...prev, [c]: { key, n } }
  )), []);

  // Vị trí: chương + trang đầu màn. Đổi cỡ chữ / khổ màn thì tính lại trang từ tỉ lệ đã đọc.
  // Bìa (c = -1 / toc.length) không phải chương: p luôn 0, không báo onMove.
  const [view, setView] = useState({ c: target.cover ? -1 : target.c, p: null, ratio: target.ratio, key: '' });
  const curPages = pagesOf(view.c);
  const p = view.c < 0 || view.c >= toc.length ? 0
    : view.p != null && view.key === layoutKey ? view.p
      : curPages != null ? pageFromRatio(view.ratio, curPages, per) : null;

  const [flip, setFlip] = useState(null); // { id, dir, from, to, t, run, cancel, dur }
  const flipRef = useRef(null);
  useLayoutEffect(() => { flipRef.current = flip; });

  // Bắt đầu lật / sang trang khác thì bỏ đoạn đang bôi đen: chữ đó vừa trượt khỏi trang.
  const flipId = flip?.id;
  useEffect(() => { window.getSelection().removeAllRanges(); }, [flipId, view.c, p]);

  useEffect(() => {
    ensure(Math.min(Math.max(view.c, 0), toc.length - 1)); // ở bìa: tải sẵn chương sát bìa
    if (p == null || curPages == null) return;
    if (p + 2 * per >= curPages) ensure(view.c + 1);
    if (p < 2 * per) ensure(view.c - 1);
  }, [ensure, view.c, p, curPages, per, toc.length]);

  useEffect(() => {
    if (p == null || curPages == null) return;
    onMove({ c: view.c, ratio: p / curPages, seen: Math.min(1, (p + per) / curPages), page: p, pages: curPages, per });
  }, [view.c, p, curPages, per, onMove]);

  const commit = useCallback((to) => {
    const n = pagesOf(to.c);
    if (to.p === -1 || n == null) setView({ c: to.c, p: null, ratio: to.p === -1 ? 1 : 0, key: layoutKey });
    else setView({ c: to.c, p: to.p, ratio: to.p / n, key: layoutKey });
  }, [pagesOf, layoutKey, setView]);

  const settle = useCallback(() => {
    const f = flipRef.current;
    if (!f?.run) return;
    if (!f.cancel) commit(f.to);
    setFlip(null);
  }, [commit]);

  useEffect(() => {
    if (!flip?.run) return undefined;
    const id = setTimeout(settle, (flip.dur || TURN_MS) + 120);
    return () => clearTimeout(id);
  }, [flip, settle]);

  /** Lật một màn (dir 1 tới, -1 lui). Đang lật dở thì cho lượt cũ xong ngay rồi lật tiếp. */
  const turn = useCallback((dir) => {
    if (p == null) return;
    let from = { c: view.c, p };
    const cur = flipRef.current;
    if (cur) {
      setFlip(null);
      if (!cur.cancel) { commit(cur.to); from = cur.to; }
      if (from.p === -1) return;
    }
    const to = stepView(from, dir, pagesOf, per, toc.length);
    if (!to) return;
    if (reduceMotion || to.p === -1) { commit(to); return; }
    const id = Date.now();
    setFlip({ id, dir, from, to, t: 0, run: false, cancel: false, dur: TURN_MS });
    requestAnimationFrame(() => requestAnimationFrame(() => (
      setFlip(f => (f && f.id === id ? { ...f, t: 1, run: true } : f))
    )));
  }, [p, view.c, commit, pagesOf, per, toc.length, reduceMotion]);

  // Phím: ←/→, PageUp/PageDown, Space (Shift+Space lùi)
  useEffect(() => {
    if (!active) return undefined;
    const onKey = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest?.('input, textarea, select, [contenteditable="true"]')) return;
      const space = e.key === ' ';
      if (space && e.target.closest?.('button, a')) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown' || (space && !e.shiftKey)) { e.preventDefault(); turn(1); }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp' || (space && e.shiftKey)) { e.preventDefault(); turn(-1); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, turn]);

  // Kéo / vuốt / chạm
  const drag = useRef(null);
  // Bôi đen chữ (để Lưu trích dẫn): chuột trên khung chữ là để chọn (kéo, nhấp đúp, nhấp ba) nên không lật,
  // kéo / nhấp ở lề hoặc ngoài trang mới lật; điện thoại nhấn giữ để chọn. Đang có đoạn chọn thì cú chạm chỉ bỏ chọn.
  const onPointerDown = (e) => {
    if (!active || (e.pointerType === 'mouse' && e.button !== 0)) return;
    if (e.target.closest('a, button, input')) return;
    drag.current = {
      id: e.pointerId, x: e.clientX, y: e.clientY, time: performance.now(), mode: null, t: 0,
      text: e.pointerType !== 'touch' && !!e.target.closest('.bk-pg__body'),
      sel: !window.getSelection().isCollapsed,
    };
  };
  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    if (!d.mode) {
      if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(e.clientY - d.y) * 1.2) return;
      if (d.text || (!d.sel && !window.getSelection().isCollapsed)) return; // đang bôi đen
      if (flipRef.current || p == null) { drag.current = null; return; }
      d.dir = dx < 0 ? 1 : -1;
      d.to = stepView({ c: view.c, p }, d.dir, pagesOf, per, toc.length);
      if (!d.to) { drag.current = null; return; }
      if (reduceMotion || d.to.p === -1) { d.mode = 'swipe'; return; }
      d.mode = 'leaf';
      d.flipId = Date.now();
      e.currentTarget.setPointerCapture?.(e.pointerId);
      setFlip({ id: d.flipId, dir: d.dir, from: { c: view.c, p }, to: d.to, t: 0, run: false, cancel: false });
    }
    if (d.mode === 'leaf') {
      const span = geo.pageW * (per === 2 ? 1.1 : 0.85);
      d.t = Math.min(1, Math.max(0, (d.dir > 0 ? -dx : dx) / span));
      setFlip(f => (f && f.id === d.flipId ? { ...f, t: d.t } : f));
    }
  };
  const release = (e, cancelled) => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.id !== e.pointerId) return;
    if (!d.mode) {
      if (cancelled || d.sel || !window.getSelection().isCollapsed) return;
      if (e.target.closest('img') && onContentClick(e)) return;
      const r = stageRef.current.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      if (x >= 0.3 && x <= 0.7) onTapCenter();
      else if (!d.text) turn(x < 0.3 ? -1 : 1); // chuột nhấp lên khung chữ ở mép: không lật
      return;
    }
    if (d.mode === 'swipe') { if (!cancelled) commit(d.to); return; }
    const v = (e.clientX - d.x) / Math.max(1, performance.now() - d.time); // px/ms
    const done = !cancelled && (d.t > 0.3 || (Math.abs(v) > 0.45 && Math.sign(-v) === d.dir));
    const dur = Math.max(160, TURN_MS * (done ? 1 - d.t : d.t));
    setFlip(f => (f && f.id === d.flipId ? { ...f, t: done ? 1 : 0, run: true, cancel: !done, dur } : f));
  };

  // Link chú thích trong trang: chặn đổi #hash (đổi URL làm mất state của trình đọc), mở ô chú thích.
  const onClick = (e) => { if (e.target.closest('a')) onContentClick(e); };

  // Cuộn chuột / bàn di: gom độ cuộn, mỗi lần đủ ngưỡng lật một màn.
  const wheel = useRef({ acc: 0, until: 0 });
  const onWheel = (e) => {
    if (!active) return;
    const w = wheel.current;
    const now = performance.now();
    if (now < w.until) return;
    w.acc += Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (Math.abs(w.acc) >= 50) { turn(w.acc > 0 ? 1 : -1); w.acc = 0; w.until = now + 420; }
  };

  // Trang mở chương nằm trong một Phần: dòng đầu trang in tên Phần (như sách in).
  const partOf = (c) => {
    if (toc[c]?.level !== 2) return '';
    for (let i = c - 1; i >= 0; i--) if (toc[i].level === 1) return toc[i].title;
    return '';
  };
  // Trang ở vị trí (chương c, trang pg); quá cuối chương là trang trắng.
  // Bìa trước nằm bên phải, bìa sau bên trái; nửa còn lại để trống (sách gập).
  const pageAt = (side, c, pg) => {
    if (c < 0) return side === 'left' ? { side, none: true } : { side, cover: 'front', book };
    if (c >= toc.length) return side === 'right' ? { side, none: true } : { side, cover: 'back', book };
    const doc = docs[c];
    const n = pagesOf(c);
    if (doc?.error) return { side, state: 'error', onRetry: () => retry(c) };
    if (!doc?.html || n == null) return { side, state: 'loading' };
    if (pg < 0 || pg >= n) return { side };
    return { side, html: doc.html, page: pg, lang, num: pg + 1, head: pg > 0 ? (side === 'left' ? book.title : toc[c].title) : partOf(c) };
  };

  const timing = flip?.run ? `${flip.dur || TURN_MS}ms cubic-bezier(.3,.1,.25,1)` : '0ms';
  let base = null;
  let leaf = null;
  if (geo) {
    if (!flip || p == null) {
      // p == null: chương chưa tải / chưa dàn xong / lỗi → trang đầu hiện trạng thái (kèm Thử lại).
      const at = p ?? 0;
      base = per === 2
        ? [pageAt('left', view.c, at), p == null ? { side: 'right' } : pageAt('right', view.c, at + 1)]
        : [pageAt('single', view.c, at)];
    } else {
      const { from, to, t } = flip;
      let kind, front, back;
      if (per === 2 && flip.dir > 0) {
        base = [pageAt('left', from.c, from.p), pageAt('right', to.c, to.p + 1)];
        kind = 'fwd'; front = pageAt('right', from.c, from.p + 1); back = pageAt('left', to.c, to.p);
      } else if (per === 2) {
        base = [pageAt('left', to.c, to.p), pageAt('right', from.c, from.p + 1)];
        kind = 'back'; front = pageAt('left', from.c, from.p); back = pageAt('right', to.c, to.p + 1);
      } else if (flip.dir > 0) {
        base = [pageAt('single', to.c, to.p)];
        kind = 'fwd'; front = pageAt('single', from.c, from.p); back = null;
      } else {
        base = [pageAt('single', from.c, from.p)];
        kind = 'single-back'; front = pageAt('single', to.c, to.p); back = null;
      }
      const angle = kind === 'fwd' ? -180 * t : kind === 'back' ? 180 * t : -180 * (1 - t);
      const lift = kind === 'single-back' ? 1 - t : t;
      const shade = (o, dirClass) => <i className={`bk-leaf__shade bk-leaf__shade--${dirClass}`} style={{ opacity: o, transition: `opacity ${timing}` }} />;
      leaf = (
        <div
          className={`bk-leaf bk-leaf--${kind}`}
          style={{ transform: `rotateY(${angle}deg)`, transition: `transform ${timing}` }}
          onTransitionEnd={e => { if (e.target === e.currentTarget && e.propertyName === 'transform') settle(); }}
        >
          <div className="bk-leaf__face">
            <Page {...front} />
            {shade(Math.min(0.6, lift * 0.75), kind === 'back' ? 'r' : 'l')}
          </div>
          <div className="bk-leaf__face bk-leaf__face--back">
            {back ? <Page {...back} /> : <div className="bk-pg bk-pg--blank" />}
            {shade(Math.min(0.6, (1 - lift) * 0.75), kind === 'back' ? 'l' : 'r')}
          </div>
        </div>
      );
    }
  }

  const measureSet = new Set([view.c - 1, view.c, view.c + 1, ...(flip ? [flip.to.c] : [])]);
  const measurers = geo ? [...measureSet].filter(c => docs[c]?.html && pagesOf(c) == null) : [];
  const style = geo ? {
    '--bk-pw': `${geo.pageW}px`, '--bk-ph': `${geo.pageH}px`, '--bk-px': `${geo.padX}px`,
    '--bk-pt': `${geo.padTop}px`, '--bk-pb': `${geo.padBottom}px`, '--bk-cw': `${cw}px`, '--bk-ch': `${ch}px`,
    '--bk-gap': `${GAP}px`, '--bk-fs': `${fontPx}px`,
  } : undefined;
  const sideButtons = geo && size.w - geo.pageW * per >= 120;
  // Hai trang: sách gập lệch nửa trang về giữa màn, lật bìa thì trượt theo tờ; nửa trống không đổ bóng.
  const coverAt = c => (c < 0 ? -1 : c >= toc.length ? 1 : 0);
  const shift = flip ? coverAt(flip.from.c) + (coverAt(flip.to.c) - coverAt(flip.from.c)) * flip.t : coverAt(view.c);
  const half = per === 2 && (coverAt(view.c) !== 0 || (!!flip && coverAt(flip.to.c) !== 0));
  const bookStyle = per === 2
    ? { transform: `translateX(${(shift * geo.pageW) / 2}px)`, transition: `transform ${timing}, box-shadow 300ms` }
    : undefined;

  return (
    <div
      ref={stageRef}
      className={`bk-stage${per === 2 ? ' is-spread' : ''}${geo?.phone ? ' is-phone' : ''}`}
      style={style}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={e => release(e, false)}
      onPointerCancel={e => release(e, true)}
      onClick={onClick}
      onWheel={onWheel}
    >
      {geo && (
        <div className={`bk-book${half ? ' is-half' : ''}`} style={bookStyle}>
          {base.map(pg => <Page key={pg.side} {...pg} />)}
          {per === 2 && <div className="bk-spine" aria-hidden="true" />}
          {leaf}
        </div>
      )}
      {sideButtons && (
        <>
          <button type="button" className="bk-turn bk-turn--prev" onClick={() => turn(-1)} aria-label="Trang trước"><AppIcon name="caretLeft" size={26} /></button>
          <button type="button" className="bk-turn bk-turn--next" onClick={() => turn(1)} aria-label="Trang sau"><AppIcon name="caretRight" size={26} /></button>
        </>
      )}
      <div className="bk-measure" aria-hidden="true">
        {measurers.map(c => <Measure key={`${c}|${layoutKey}`} c={c} html={docs[c].html} lang={lang} layoutKey={layoutKey} onPages={onPages} />)}
      </div>
    </div>
  );
}
