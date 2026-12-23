import { useEffect, useMemo, useRef, useState } from 'react';
import GenericModal from '../GenericModal';
import AppIcon from '../AppIcon';
import BookCover from './BookCover';
import { useToast } from '../../contexts/ToastContext';
import { parseBook, bookKey } from '../../utils/bookUtils';

/**
 * BookImportModal — thêm sách từ file .md (mỗi file một cuốn, định dạng ở đầu bookUtils.js).
 * Đọc + kiểm từng file trên máy, đánh dấu cuốn đã có trong tủ (bỏ chọn sẵn), rồi lưu lần lượt.
 */
const fmtSize = n => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

export default function BookImportModal({ books, addBook, onClose }) {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [skipped, setSkipped] = useState(0);
  const inputRef = useRef(null);
  const owned = useMemo(() => new Set(books.map(b => bookKey(b.title, b.author))), [books]);

  const close = () => { if (!busy) onClose(); };
  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape' && !busy) onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [busy, onClose]);

  const patch = (id, change) => setItems(prev => prev.map(it => (it.id === id ? { ...it, ...change } : it)));

  const addFiles = async (fileList) => {
    const all = [...(fileList || [])];
    const files = all.filter(f => /\.(md|markdown)$/i.test(f.name));
    setSkipped(all.length - files.length);
    const read = await Promise.all(files.map(async f => ({ f, r: parseBook(await f.text(), f.name) })));
    setItems(prev => {
      const ids = new Set(prev.map(it => it.id));
      const keys = new Set(prev.filter(it => !it.error).map(it => bookKey(it.meta.title, it.meta.author)));
      const next = [...prev];
      for (const { f, r } of read) {
        const id = `${f.name}:${f.size}:${f.lastModified}`;
        if (ids.has(id)) continue;
        ids.add(id);
        const key = r.error ? null : bookKey(r.meta.title, r.meta.author);
        const dup = key ? owned.has(key) || keys.has(key) : false;
        if (key) keys.add(key);
        next.push({ id, name: f.name, size: f.size, ...r, dup, checked: !r.error && !dup, status: 'ready', progress: 0, message: '' });
      }
      return next;
    });
  };

  const chosen = items.filter(it => it.checked && it.status !== 'done');

  const run = async () => {
    setBusy(true);
    let added = 0;
    for (const it of chosen) {
      patch(it.id, { status: 'adding', progress: 0, message: '' });
      const res = await addBook(it, (sent, total) => patch(it.id, { progress: total ? sent / total : 1 }));
      if (res.error) patch(it.id, { status: 'failed', message: res.error });
      else { added += 1; patch(it.id, { status: 'done', checked: false }); }
    }
    setBusy(false);
    if (added) showToast(`Đã thêm ${added} cuốn vào Tủ sách.`);
  };

  return (
    <GenericModal onClose={close} title="Thêm sách" className="bk-import" maxWidth={640}>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept=".md,.markdown,text/markdown"
        hidden
        onChange={e => { addFiles(e.target.files); e.target.value = ''; }}
      />
      <GenericModal.Body>
        {!items.length ? (
          <div
            className={`bk-drop${dragging ? ' is-drag' : ''}`}
            role="button"
            tabIndex={0}
            onClick={() => inputRef.current?.click()}
            onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inputRef.current?.click(); } }}
            onDragOver={e => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={e => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer?.files); }}
          >
            <AppIcon name="upload" size={26} />
            <strong>Kéo thả file sách <code>.md</code> vào đây</strong>
            <span>hoặc bấm để chọn nhiều file · mỗi file một cuốn</span>
          </div>
        ) : (
          <ul className="bk-imp">
            {items.map(it => (
              <li key={it.id} className={`bk-imp__row is-${it.status}`}>
                <input
                  type="checkbox"
                  checked={it.checked}
                  disabled={!!it.error || busy || it.status === 'done'}
                  onChange={e => patch(it.id, { checked: e.target.checked })}
                  aria-label={`Chọn ${it.meta?.title || it.name}`}
                />
                <BookCover book={it.meta || { title: it.name }} size="xs" />
                <div className="bk-imp__main">
                  <div className="bk-imp__title">{it.meta?.title || it.name}</div>
                  {it.error ? <div className="bk-err">{it.name}: {it.error}</div> : (
                    <div className="bk-imp__meta">
                      {[it.meta.author, `${it.chapters.length} mục`, fmtSize(it.size)].filter(Boolean).join(' · ')}
                      {it.dup && it.status !== 'done' && <span className="bk-tag">Đã có trong tủ</span>}
                      {it.warnings.map(w => <span key={w} className="bk-tag bk-tag--soft">{w}</span>)}
                    </div>
                  )}
                  {it.status === 'adding' && <div className="bk-bar" aria-hidden="true"><i style={{ width: `${Math.round(it.progress * 100)}%` }} /></div>}
                  {it.status === 'failed' && <div className="bk-err">{it.message}</div>}
                </div>
                <span className="bk-imp__state">
                  {it.status === 'done' ? <><AppIcon name="checkCircle" size={18} /><span className="sr-only">Đã thêm</span></> : it.status === 'adding' ? 'Đang thêm…' : null}
                </span>
              </li>
            ))}
          </ul>
        )}
        {skipped > 0 && <p className="bk-hint">Đã bỏ qua {skipped} file không phải <code>.md</code>.</p>}
      </GenericModal.Body>
      <GenericModal.Footer>
        {items.length > 0 && <button type="button" className="bk-btn" disabled={busy} onClick={() => inputRef.current?.click()}>Chọn thêm file</button>}
        <button type="button" className="bk-btn" disabled={busy} onClick={close}>{items.some(it => it.status === 'done') ? 'Xong' : 'Đóng'}</button>
        {items.length > 0 && (
          <button type="button" className="bk-btn bk-btn--primary" disabled={busy || !chosen.length} onClick={run}>
            {busy ? 'Đang thêm…' : `Thêm ${chosen.length} cuốn`}
          </button>
        )}
      </GenericModal.Footer>
    </GenericModal>
  );
}
