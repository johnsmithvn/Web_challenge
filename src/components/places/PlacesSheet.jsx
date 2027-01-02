import { useCallback, useEffect, useId, useRef, useState } from 'react';
import AppIcon from '../AppIcon';
import { useConfirm } from '../ConfirmModal';

const FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled):not([type="hidden"]), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

/**
 * Khung hộp thoại của Places: điện thoại = bottom sheet, máy tính = hộp thoại giữa màn (`size` quyết định độ rộng).
 * Nền đặc --places-pop (không backdrop-filter: trời phía sau chuyển động). Esc / bấm nền mờ = đóng,
 * mở thì focus ô đầu tiên (hoặc phần tử có [data-autofocus]), đóng thì trả focus về chỗ cũ.
 * Dựng riêng thay GenericModal vì cần bottom sheet + đầu / chân tuỳ biến theo mockup 2B / 2D
 * (giống Body có body-modal-panel riêng) — ghi ở DESIGN.md mục Places.
 *
 * @param draft — phần user đang gõ / chọn (so bằng JSON với lúc mở). Đã khác → Esc / nền mờ / nút đóng phải hỏi lại.
 * @param {string} error — lỗi khi lưu, hiện ngay trên nút ở chân để không bị khuất dưới form dài.
 * @param children — node, hoặc (requestClose) => node khi thân form tự vẽ nút đóng (hideHeader).
 */
export default function PlacesSheet({
  title, subtitle, onClose, footer, children, size = 'md', className = '', hideHeader = false, label, draft = null, error = '',
}) {
  const panelRef = useRef(null);
  const titleId = useId();
  const { confirm, ConfirmModal } = useConfirm();
  const asking = !!ConfirmModal;
  const draftKey = JSON.stringify(draft);
  const [initialKey] = useState(draftKey);
  const dirty = draftKey !== initialKey;

  const requestClose = useCallback(async () => {
    if (asking) return;
    if (dirty) {
      const back = document.activeElement;
      const ok = await confirm({
        title: 'Bỏ phần đang nhập?',
        message: 'Những gì bạn vừa nhập chưa được lưu.',
        confirmLabel: 'Bỏ',
        cancelLabel: 'Nhập tiếp',
        danger: true,
      });
      if (!ok) { back?.focus?.(); return; }
    }
    onClose();
  }, [asking, dirty, confirm, onClose]);

  useEffect(() => {
    const prev = document.activeElement;
    const panel = panelRef.current;
    const target = panel?.querySelector('[data-autofocus]')
      || panel?.querySelector('input:not([type="hidden"]), textarea, select, button:not(.places-sheet__close)');
    target?.focus();
    return () => { if (prev && typeof prev.focus === 'function') prev.focus(); };
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        // Popover con (lịch, ô dán link) nhận Esc ở pha capture rồi chặn lại, nên Esc tới đây là của sheet.
        e.stopPropagation();
        requestClose();
      } else if (e.key === 'Tab' && !asking) {
        // Giữ Tab trong hộp thoại; focus đang ở popover con (ngoài panel) thì để nguyên.
        const panel = panelRef.current;
        const at = document.activeElement;
        if (!panel || (at !== document.body && !panel.contains(at))) return;
        const els = [...panel.querySelectorAll(FOCUSABLE)].filter(el => el.getClientRects().length);
        if (!els.length) return;
        const first = els[0];
        const last = els[els.length - 1];
        const outside = at === document.body || at === panel;
        if (e.shiftKey ? (outside || at === first) : (at === document.body || at === last)) {
          e.preventDefault();
          (e.shiftKey ? last : first).focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [requestClose, asking]);

  return (
    <>
    <div className="places-sheet-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) requestClose(); }}>
      <section
        ref={panelRef}
        tabIndex={-1}
        className={`places-sheet places-sheet--${size} ${className}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={hideHeader ? undefined : titleId}
        aria-label={hideHeader ? (label || title) : undefined}
      >
        <span className="places-sheet__grip" aria-hidden="true" />
        {!hideHeader && (
          <header className="places-sheet__head">
            <div className="places-sheet__titles">
              <h2 id={titleId} className="places-sheet__title">{title}</h2>
              {subtitle && <p className="places-sheet__sub">{subtitle}</p>}
            </div>
            <button type="button" className="places-icon-btn places-sheet__close" onClick={requestClose} aria-label="Đóng">
              <AppIcon name="x" size={18} />
            </button>
          </header>
        )}
        <div className="places-sheet__body">{typeof children === 'function' ? children(requestClose) : children}</div>
        {error && <p className="places-error places-sheet__error" role="alert">{error}</p>}
        {footer && <footer className="places-sheet__foot">{footer}</footer>}
      </section>
    </div>
    {ConfirmModal}
    </>
  );
}
