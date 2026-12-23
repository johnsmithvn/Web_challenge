import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import AppIcon from '../AppIcon';

/**
 * BookScrollView — đọc kiểu "Cuộn dọc" (như đọc truyện trên web): mỗi lần một chương, cuộn từ trên xuống,
 * cuối chương có nút sang chương trước / sau. Vị trí = phần chương đã cuộn qua (scrollTop / chiều cao).
 */
export default function BookScrollView({ toc, docs, ensure, retry, target, lang, fontPx, active, onMove, onTapCenter, onContentClick }) {
  const ref = useRef(null);
  const [c, setC] = useState(target.c);
  const ratioRef = useRef(target.ratio);
  const html = docs[c]?.html;
  const failed = docs[c]?.error;

  useEffect(() => { ensure(c); }, [ensure, c]);
  useEffect(() => { if (active) ref.current?.focus({ preventScroll: true }); }, [active, c]);

  const report = useCallback(() => {
    const el = ref.current;
    const h = el.scrollHeight;
    const seen = Math.min(1, (el.scrollTop + el.clientHeight) / h);
    ratioRef.current = el.scrollTop / h;
    onMove({ c, ratio: ratioRef.current, seen });
    if (seen > 0.7) ensure(c + 1);
  }, [c, onMove, ensure]);

  // Chương vừa có chữ, hoặc đổi cỡ chữ: cuộn về đúng chỗ theo tỉ lệ rồi báo vị trí.
  useLayoutEffect(() => {
    if (!html) return;
    const el = ref.current;
    el.scrollTop = ratioRef.current * el.scrollHeight;
    report();
  }, [html, fontPx, report]);

  const raf = useRef(0);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  const onScroll = () => {
    if (!html) return;
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(report);
  };

  const go = (next) => { ratioRef.current = 0; setC(next); };
  const onClick = (e) => {
    if (onContentClick(e) || e.target.closest('a, button')) return;
    if (window.getSelection?.()?.toString()) return; // đang bôi đen chữ
    onTapCenter();
  };

  return (
    <div ref={ref} className="bk-scroll" tabIndex={-1} onScroll={onScroll} onClick={onClick} style={{ '--bk-fs': `${fontPx}px` }}>
      <article className="bk-scroll__col">
        {html ? <div className="bk-text" lang={lang} dangerouslySetInnerHTML={{ __html: html }} />
          : failed ? (
            <div className="bk-pg__msg">Không tải được chương này.<button type="button" className="bk-btn" onClick={() => retry(c)}>Thử lại</button></div>
          ) : <div className="bk-pg__msg">Đang mở chương…</div>}
        {html ? (
          <nav className="bk-scroll__nav" aria-label="Chuyển chương">
            <button type="button" className="bk-btn" disabled={c <= 0} onClick={() => go(c - 1)}><AppIcon name="caretLeft" size={16} /> Chương trước</button>
            {c < toc.length - 1
              ? <button type="button" className="bk-btn bk-btn--primary" onClick={() => go(c + 1)}>Chương sau <AppIcon name="caretRight" size={16} /></button>
              : <span className="bk-scroll__end">Hết sách</span>}
          </nav>
        ) : null}
      </article>
    </div>
  );
}
