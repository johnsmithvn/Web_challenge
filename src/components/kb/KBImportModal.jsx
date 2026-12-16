import { useEffect, useMemo, useRef, useState } from 'react';
import AppIcon from '../AppIcon';
import { parseMarkdownImport, prepareImportItems } from '../../utils/kbImportUtils';

const isMarkdownFile = (file) => /\.(md|markdown)$/i.test(file?.name || '');

/**
 * KBImportModal — Nhập hàng loạt bài Markdown (.md) vào Knowledge.
 * Parent chỉ mount khi mở nên mỗi lần mở luôn sạch state.
 */
export default function KBImportModal({
  onClose,
  topics,
  existingArticles,
  centralTags,
  addItem,
  addCentralTag,
  linkTag,
  addNote,
  onImported,
}) {
  const [items, setItems] = useState([]);
  const [skippedCount, setSkippedCount] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0, title: '' });
  const fileInputRef = useRef(null);

  // Esc đóng modal (trừ khi đang chạy import để tránh ngắt ngang batch)
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'Escape' && !isImporting) {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handler, true);
    return () => window.removeEventListener('keydown', handler, true);
  }, [isImporting, onClose]);

  const handleFiles = async (fileList) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    const mdFiles = files.filter(isMarkdownFile);
    const nonMd = files.length - mdFiles.length;
    if (nonMd > 0) setSkippedCount(prev => prev + nonMd);
    if (mdFiles.length === 0) return;

    const parsed = await Promise.all(
      mdFiles.map(async (f) => parseMarkdownImport(await f.text(), f.name)),
    );

    setItems((prev) => {
      const existingKeys = new Set(prev.map(i => i.filename));
      const fresh = parsed.filter(p => !existingKeys.has(p.filename));
      const prepared = prepareImportItems(fresh, existingArticles, topics);
      // Đánh dấu unique key theo thời điểm thêm để không đụng key khi thêm nhiều đợt
      const stamp = Date.now();
      return [
        ...prev,
        ...prepared.map((it, idx) => ({ ...it, key: `${stamp}-${idx}-${it.filename}` })),
      ];
    });
  };

  const selectedItems = useMemo(() => items.filter(i => i.selected && i.status !== 'done'), [items]);
  const duplicateCount = useMemo(() => items.filter(i => i.isDuplicate).length, [items]);
  const failedCount = useMemo(() => items.filter(i => i.status === 'error').length, [items]);

  const toggleSelect = (key) => {
    if (isImporting) return;
    setItems(prev => prev.map(i => (i.key === key ? { ...i, selected: !i.selected } : i)));
  };

  const selectAll = () => {
    if (isImporting) return;
    setItems(prev => prev.map(i => (i.status === 'done' ? i : { ...i, selected: true })));
  };

  const deselectAll = () => {
    if (isImporting) return;
    setItems(prev => prev.map(i => ({ ...i, selected: false })));
  };

  const changeTopic = (key, topicId) => {
    if (isImporting) return;
    setItems(prev => prev.map(i => (
      i.key === key ? { ...i, topic_id: topicId || null, topicUnmatched: false } : i
    )));
  };

  const removeItem = (key) => {
    if (isImporting) return;
    setItems(prev => prev.filter(i => i.key !== key));
  };

  const handleImport = async () => {
    const queue = items.filter(i => i.selected && i.status !== 'done');
    if (queue.length === 0 || isImporting) return;

    setIsImporting(true);
    setProgress({ current: 0, total: queue.length, title: '' });

    // Cache tag cục bộ suốt batch để nhiều bài chung tag mới không tạo trùng/gửi thừa
    const tagCache = new Map(centralTags.map(t => [t.name.toLowerCase(), t]));
    let successCount = 0;
    let errorCount = 0;

    for (let idx = 0; idx < queue.length; idx += 1) {
      const row = queue[idx];
      setProgress({ current: idx + 1, total: queue.length, title: row.title });
      setItems(prev => prev.map(i => (i.key === row.key ? { ...i, status: 'importing', error: '' } : i)));

      try {
        const created = await addItem({
          title: row.title,
          body: row.body,
          body_text: row.body_text,
          word_count: row.word_count,
          content_format: 'markdown',
          type: row.type,
          topic_id: row.topic_id || null,
          url: row.url || null,
          status: 'read',
        });

        if (!created?.id) throw new Error('Không lưu được bài viết lên Supabase.');

        // Gắn thẻ (tuần tự theo cache để không race UNIQUE)
        for (const tagName of row.tags) {
          let tagObj = tagCache.get(tagName);
          if (!tagObj) {
            tagObj = await addCentralTag(tagName, '#8b5cf6');
            if (tagObj) tagCache.set(tagObj.name.toLowerCase(), tagObj);
          }
          if (tagObj?.id) await linkTag(created.id, tagObj.id, 'collection');
        }

        // Gắn ghi chú cá nhân nếu YAML có note
        for (const noteText of row.notes) {
          await addNote(created.id, noteText);
        }

        successCount += 1;
        setItems(prev => prev.map(i => (
          i.key === row.key ? { ...i, status: 'done', selected: false } : i
        )));
      } catch (err) {
        errorCount += 1;
        setItems(prev => prev.map(i => (
          i.key === row.key ? { ...i, status: 'error', error: err?.message || 'Lỗi không xác định' } : i
        )));
      }
    }

    setIsImporting(false);
    await onImported({ successCount, errorCount });
    if (errorCount === 0 && successCount > 0) onClose();
  };

  const openPicker = () => fileInputRef.current?.click();

  return (
    <div className="kb-overlay" onClick={() => !isImporting && onClose()}>
      <div
        className="kb-modal kb-imp"
        role="dialog"
        aria-modal="true"
        aria-label="Nhập hàng loạt từ Markdown"
        onClick={e => e.stopPropagation()}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".md,.markdown,text/markdown,text/plain"
          style={{ display: 'none' }}
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = '';
          }}
        />

        {/* Header */}
        <header className="kb-modal__head">
          <div className="kb-modal__titles">
            <div className="kb-modal__title-line">
              <h2 className="kb-modal__title">Nhập bài từ Markdown</h2>
              {items.length > 0 && <span className="kb-palette__count">{items.length} file</span>}
            </div>
            <p className="kb-imp__sub">
              Hỗ trợ YAML front matter (<code>title, topic, tags, url, audio, note, type</code>) và liên kết <code>[[Tên bài]]</code>.
            </p>
          </div>
          <button
            type="button"
            className="kb-icon-btn"
            onClick={onClose}
            disabled={isImporting}
            aria-label="Đóng"
          >
            <AppIcon name="x" size={18} />
          </button>
        </header>

        {/* Body */}
        {items.length === 0 ? (
          <div className="kb-imp__drop-wrap">
            <div
              className={`kb-imp__drop${isDragging ? ' is-drag' : ''}`}
              role="button"
              tabIndex={0}
              onClick={openPicker}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openPicker(); } }}
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                handleFiles(e.dataTransfer?.files);
              }}
            >
              <span className="kb-imp__drop-icon"><AppIcon name="upload" size={26} /></span>
              <div className="kb-imp__drop-title">Kéo thả các file <code>.md</code> vào đây</div>
              <div className="kb-imp__drop-hint">hoặc bấm để chọn nhiều file từ máy tính</div>
            </div>
            {skippedCount > 0 && (
              <p className="kb-imp__notice">
                Đã bỏ qua {skippedCount} file không phải <code>.md</code> / <code>.markdown</code> (upload audio sẽ bổ sung sau).
              </p>
            )}
          </div>
        ) : (
          <>
            {/* Toolbar */}
            <div className="kb-imp__bar">
              <div className="kb-imp__summary">
                <span>Đã chọn <strong>{selectedItems.length}</strong> / {items.length}</span>
                {duplicateCount > 0 && <span className="kb-imp__warn-count">· {duplicateCount} đã có</span>}
                {failedCount > 0 && <span className="kb-imp__err-count">· {failedCount} lỗi</span>}
              </div>
              <div className="kb-imp__bar-actions">
                <button type="button" className="kb-link" onClick={selectAll} disabled={isImporting}>Chọn hết</button>
                <button type="button" className="kb-link" onClick={deselectAll} disabled={isImporting}>Bỏ chọn</button>
                <button type="button" className="kb-btn-ghost kb-btn-ghost--small" onClick={openPicker} disabled={isImporting}>
                  <AppIcon name="plus" size={13} />
                  Thêm file
                </button>
              </div>
            </div>

            {skippedCount > 0 && (
              <div className="kb-imp__banner">
                <AppIcon name="info" size={14} />
                <span>Đã bỏ qua {skippedCount} file không phải <code>.md</code> / <code>.markdown</code>.</span>
              </div>
            )}

            {/* Preview List */}
            <div
              className={`kb-imp__list${isDragging ? ' is-drag' : ''}`}
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                if (!isImporting) handleFiles(e.dataTransfer?.files);
              }}
            >
              {items.map((item) => (
                <div
                  key={item.key}
                  className={`kb-imp__row${item.selected ? ' is-picked' : ''}${item.status === 'done' ? ' is-done' : ''}${item.status === 'error' ? ' is-error' : ''}`}
                >
                  <input
                    type="checkbox"
                    className="kb-check"
                    checked={item.selected}
                    disabled={isImporting || item.status === 'done'}
                    onChange={() => toggleSelect(item.key)}
                    aria-label={`Chọn ${item.title}`}
                  />

                  <div className="kb-imp__main">
                    <div className="kb-imp__title-row">
                      <span className="kb-imp__title">{item.title}</span>
                      {item.isDuplicate && <span className="kb-imp__badge kb-imp__badge--dup">Đã có</span>}
                      {item.type === 'quote' && <span className="kb-imp__badge">Trích dẫn</span>}
                      {item.status === 'importing' && <span className="kb-imp__badge kb-imp__badge--accent">Đang lưu…</span>}
                      {item.status === 'done' && <span className="kb-imp__badge kb-imp__badge--ok">Đã nhập</span>}
                      {item.status === 'error' && <span className="kb-imp__badge kb-imp__badge--err">Lỗi</span>}
                    </div>

                    <div className="kb-imp__meta">
                      <span>{item.word_count} từ</span>
                      {item.audioUrl && <span>♪ Link audio</span>}
                      {!item.audioUrl && item.sourceUrl && <span>🔗 Có link nguồn</span>}
                      {item.notes.length > 0 && <span>✎ {item.notes.length} ghi chú</span>}
                      {item.wikiLinks.length > 0 && <span>↔ {item.wikiLinks.length} liên kết</span>}
                      {item.tags.slice(0, 4).map(t => (
                        <span key={t} className="kb-imp__tag">#{t}</span>
                      ))}
                      {item.tags.length > 4 && <span>+{item.tags.length - 4}</span>}
                    </div>

                    {item.topicUnmatched && (
                      <div className="kb-imp__hint">
                        Chủ đề YAML “{item.topicName}” chưa khớp chủ đề nào → đang để Chưa xếp.
                      </div>
                    )}
                    {item.localAudioRef && (
                      <div className="kb-imp__hint">
                        Tạm bỏ qua audio cục bộ “{item.localAudioRef}” (chỉ nhận link HTTP; upload làm sau).
                      </div>
                    )}
                    {item.error && <div className="kb-imp__err-text">{item.error}</div>}
                  </div>

                  <div className="kb-imp__right">
                    <select
                      className="kb-tm__merge kb-imp__topic"
                      value={item.topic_id || ''}
                      disabled={isImporting || item.status === 'done'}
                      onChange={(e) => changeTopic(item.key, e.target.value)}
                      aria-label={`Chủ đề cho ${item.title}`}
                    >
                      <option value="">Chưa xếp</option>
                      {topics.map(t => (
                        <option key={t.id} value={t.id}>{t.name}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="kb-icon-btn"
                      onClick={() => removeItem(item.key)}
                      disabled={isImporting}
                      title="Bỏ khỏi danh sách"
                      aria-label={`Bỏ ${item.title}`}
                    >
                      <AppIcon name="x" size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* Footer */}
        <footer className="kb-imp__foot">
          {isImporting ? (
            <div className="kb-imp__prog">
              <div className="kb-imp__prog-label">
                Đang nhập {progress.current}/{progress.total}: {progress.title}
              </div>
              <div className="kb-imp__prog-track">
                <div
                  className="kb-imp__prog-fill"
                  style={{ width: `${progress.total ? Math.round((progress.current / progress.total) * 100) : 0}%` }}
                />
              </div>
            </div>
          ) : (
            <>
              <span className="kb-imp__foot-note">Lưu dạng Markdown · tự gắn thẻ, ghi chú &amp; liên kết [[ ]]</span>
              <div className="kb-imp__foot-actions">
                <button type="button" className="kb-btn-ghost" onClick={onClose}>Đóng</button>
                <button
                  type="button"
                  className="kb-btn-primary"
                  disabled={selectedItems.length === 0}
                  onClick={handleImport}
                >
                  Nhập {selectedItems.length > 0 ? `${selectedItems.length} bài` : ''}
                </button>
              </div>
            </>
          )}
        </footer>
      </div>
    </div>
  );
}
