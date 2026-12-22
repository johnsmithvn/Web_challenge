import { useEffect, useMemo, useRef, useState } from 'react';
import AppIcon from '../AppIcon';
import SearchSelect from '../SearchSelect';
import {
  parseMarkdownImport,
  prepareImportItems,
  duplicateUpdate,
  parseBulkLinkRows,
  matchBulkLinksToArticles,
  buildKnowledgeBackupEntries,
  buildStoreZipBytes,
} from '../../utils/kbImportUtils';

const isMarkdownFile = (file) => /\.(md|markdown)$/i.test(file?.name || '');

const TOPIC_MENU_STYLE = { left: 'auto', width: 220 };
const ARTICLE_MENU_STYLE = { left: 'auto', width: 320 };

/**
 * KBImportModal — Nhập hàng loạt bài Markdown (.md), gắn link audio hàng loạt,
 * và sao lưu toàn bộ Kho Kiến Thức thành file .zip (.md + drive-audio-map.csv).
 * Parent chỉ mount khi mở nên mỗi lần mở luôn sạch state.
 */
export default function KBImportModal({
  onClose,
  topics,
  existingArticles,
  centralTags,
  addItem,
  updateItem,
  addCentralTag,
  linkTag,
  addNote,
  onImported,
}) {
  const [mode, setMode] = useState('md'); // 'md' | 'links' | 'backup'

  // ── Tab 1: Nhập .md ────────────────────────────────────────
  const [items, setItems] = useState([]);
  const [skippedCount, setSkippedCount] = useState(0);
  const [updateDuplicates, setUpdateDuplicates] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  // ── Tab 2: Gắn link hàng loạt ──────────────────────────────
  const [rawLinksText, setRawLinksText] = useState('');
  const [linkRows, setLinkRows] = useState([]);

  // ── Shared batch progress ──────────────────────────────────
  const [isImporting, setIsImporting] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0, title: '' });
  const fileInputRef = useRef(null);

  // Esc đóng modal (trừ khi đang chạy batch để tránh ngắt ngang)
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

  const topicOptions = useMemo(() => ([
    { value: 'none', label: 'Chưa xếp' },
    ...topics.map(t => ({ value: t.id, label: t.name })),
  ]), [topics]);

  const articleOptions = useMemo(() => (
    existingArticles.map(a => ({
      value: a.id,
      label: a.title || 'Không có tiêu đề',
      sub: a.url ? 'Đã có link' : undefined,
    }))
  ), [existingArticles]);

  const articleTitleById = useMemo(() => (
    new Map(existingArticles.map(a => [a.id, a.title]))
  ), [existingArticles]);

  // ── Tab 1 handlers ─────────────────────────────────────────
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
      const stamp = Date.now();
      return [
        ...prev,
        ...prepared.map((it, idx) => ({
          ...it,
          key: `${stamp}-${idx}-${it.filename}`,
          selected: it.isDuplicate ? updateDuplicates : true,
        })),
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

  const toggleUpdateDuplicates = (checked) => {
    if (isImporting) return;
    setUpdateDuplicates(checked);
    setItems(prev => prev.map(i => (
      i.isDuplicate && i.status !== 'done' ? { ...i, selected: checked } : i
    )));
  };

  const selectAll = () => {
    if (isImporting) return;
    setItems(prev => prev.map(i => (i.status === 'done' ? i : { ...i, selected: true })));
  };

  const deselectAll = () => {
    if (isImporting) return;
    setItems(prev => prev.map(i => ({ ...i, selected: false })));
  };

  const changeTopic = (key, val) => {
    if (isImporting) return;
    const topicId = !val || val === 'none' ? null : val;
    setItems(prev => prev.map(i => (
      i.key === key ? { ...i, topic_id: topicId, topicUnmatched: false } : i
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

    const tagCache = new Map(centralTags.map(t => [t.name.toLowerCase(), t]));
    // Gắn thẻ theo tên, tạo thẻ chung nếu chưa có — bài mới lẫn bài cập nhật
    const linkTags = async (itemId, names) => {
      for (const tagName of names) {
        let tagObj = tagCache.get(tagName);
        if (!tagObj) {
          tagObj = await addCentralTag(tagName, '#8b5cf6');
          if (tagObj) tagCache.set(tagObj.name.toLowerCase(), tagObj);
        }
        if (tagObj?.id) await linkTag(itemId, tagObj.id, 'collection');
      }
    };
    let successCount = 0;
    let updatedCount = 0;
    let errorCount = 0;

    for (let idx = 0; idx < queue.length; idx += 1) {
      const row = queue[idx];
      setProgress({ current: idx + 1, total: queue.length, title: row.title });
      setItems(prev => prev.map(i => (i.key === row.key ? { ...i, status: 'importing', error: '' } : i)));

      try {
        if (row.isDuplicate && updateDuplicates && row.existingId && updateItem) {
          const { patch, addTags } = duplicateUpdate(row, existingArticles.find(a => a.id === row.existingId));
          const ok = await updateItem(row.existingId, patch);
          if (!ok) throw new Error('Không cập nhật được bài viết lên Supabase.');
          await linkTags(row.existingId, addTags);
          updatedCount += 1;
        } else {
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

          await linkTags(created.id, row.tags);

          for (const noteText of row.notes) {
            await addNote(created.id, noteText);
          }
          successCount += 1;
        }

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
    await onImported({ successCount, updatedCount, errorCount, mode: 'md' });
    if (errorCount === 0 && (successCount + updatedCount) > 0) onClose();
  };

  // ── Tab 2 handlers: Bulk link matcher ──────────────────────
  const selectedLinkRows = useMemo(
    () => linkRows.filter(r => r.selected && r.targetId && r.status !== 'done'),
    [linkRows],
  );
  const matchedLinkCount = useMemo(
    () => linkRows.filter(r => Boolean(r.targetId)).length,
    [linkRows],
  );

  const handleParseBulkLinks = () => {
    const parsed = parseBulkLinkRows(rawLinksText);
    const matched = matchBulkLinksToArticles(parsed, existingArticles);
    setLinkRows(matched);
  };

  const toggleLinkSelect = (key) => {
    if (isImporting) return;
    setLinkRows(prev => prev.map(r => (r.key === key ? { ...r, selected: !r.selected } : r)));
  };

  const changeLinkTarget = (key, targetId) => {
    if (isImporting) return;
    const cleanId = targetId || '';
    const targetArticle = existingArticles.find(a => a.id === cleanId);
    setLinkRows(prev => prev.map((r) => {
      if (r.key !== key) return r;
      const alreadySameUrl = Boolean(targetArticle && targetArticle.url === r.url);
      return {
        ...r,
        targetId: cleanId,
        matchKind: cleanId ? 'manual' : 'none',
        alreadySameUrl,
        selected: Boolean(cleanId && !alreadySameUrl),
      };
    }));
  };

  const handleApplyBulkLinks = async () => {
    const queue = linkRows.filter(r => r.selected && r.targetId && r.status !== 'done');
    if (queue.length === 0 || isImporting || !updateItem) return;

    setIsImporting(true);
    setProgress({ current: 0, total: queue.length, title: '' });

    let updatedCount = 0;
    let errorCount = 0;

    for (let idx = 0; idx < queue.length; idx += 1) {
      const row = queue[idx];
      const targetTitle = articleTitleById.get(row.targetId) || row.rawName;
      setProgress({ current: idx + 1, total: queue.length, title: targetTitle });
      setLinkRows(prev => prev.map(r => (r.key === row.key ? { ...r, status: 'importing', error: '' } : r)));

      try {
        const ok = await updateItem(row.targetId, { url: row.url });
        if (!ok) throw new Error('Không cập nhật được link lên Supabase.');
        updatedCount += 1;
        setLinkRows(prev => prev.map(r => (
          r.key === row.key ? { ...r, status: 'done', selected: false } : r
        )));
      } catch (err) {
        errorCount += 1;
        setLinkRows(prev => prev.map(r => (
          r.key === row.key ? { ...r, status: 'error', error: err?.message || 'Lỗi không xác định' } : r
        )));
      }
    }

    setIsImporting(false);
    await onImported({ successCount: 0, updatedCount, errorCount, mode: 'links' });
    if (errorCount === 0 && updatedCount > 0) onClose();
  };

  // ── Tab 3 handler: Backup ZIP ──────────────────────────────
  const backupStats = useMemo(() => ({
    total: existingArticles.length,
    withUrl: existingArticles.filter(a => Boolean(a.url)).length,
    notes: existingArticles.reduce((s, a) => s + (a._notes?.length || a._noteCount || 0), 0),
  }), [existingArticles]);

  const handleDownloadBackup = () => {
    if (existingArticles.length === 0) return;
    const entries = buildKnowledgeBackupEntries(existingArticles, topics);
    const bytes = buildStoreZipBytes(entries);
    const blob = new Blob([bytes], { type: 'application/zip' });
    const url = URL.createObjectURL(blob);
    const dateStamp = new Date().toISOString().slice(0, 10);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lifehub-knowledge-backup-${dateStamp}.zip`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const openPicker = () => fileInputRef.current?.click();

  return (
    <div className="kb-overlay" onClick={() => !isImporting && onClose()}>
      <div
        className="kb-modal kb-imp"
        role="dialog"
        aria-modal="true"
        aria-label="Nhập, gắn link và sao lưu Knowledge"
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
              <h2 className="kb-modal__title">Kho bài Markdown</h2>
              {mode === 'md' && items.length > 0 && <span className="kb-palette__count">{items.length} file</span>}
              {mode === 'links' && linkRows.length > 0 && <span className="kb-palette__count">{linkRows.length} dòng</span>}
            </div>
            <p className="kb-imp__sub">
              Nhập <code>.md</code>, ghép link audio Google Drive hàng loạt hoặc xuất bản sao lưu <code>.zip</code>.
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

        {/* Mode Switcher */}
        <div className="kb-imp__tabs">
          <div className="kb-seg" role="tablist" aria-label="Chế độ thao tác">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'md'}
              className={`kb-seg__item${mode === 'md' ? ' is-active' : ''}`}
              disabled={isImporting}
              onClick={() => setMode('md')}
            >
              Nhập .md
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'links'}
              className={`kb-seg__item${mode === 'links' ? ' is-active' : ''}`}
              disabled={isImporting}
              onClick={() => setMode('links')}
            >
              Gắn link hàng loạt
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'backup'}
              className={`kb-seg__item${mode === 'backup' ? ' is-active' : ''}`}
              disabled={isImporting}
              onClick={() => setMode('backup')}
            >
              Sao lưu (.zip)
            </button>
          </div>
        </div>

        {/* Tab 1: Nhập .md */}
        {mode === 'md' && (
          items.length === 0 ? (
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
                  Đã bỏ qua {skippedCount} file không phải <code>.md</code> / <code>.markdown</code>.
                </p>
              )}
            </div>
          ) : (
            <>
              <div className="kb-imp__bar">
                <div className="kb-imp__summary">
                  <span>Đã chọn <strong>{selectedItems.length}</strong> / {items.length}</span>
                  {duplicateCount > 0 && <span className="kb-imp__warn-count">· {duplicateCount} trùng tiêu đề</span>}
                  {failedCount > 0 && <span className="kb-imp__err-count">· {failedCount} lỗi</span>}
                </div>
                <div className="kb-imp__bar-actions">
                  {duplicateCount > 0 && (
                    <label className="kb-imp__toggle" title="Ghi đè nội dung bài trùng tiêu đề. Link và chủ đề chỉ đổi khi file có ghi; thẻ mới được thêm, ghi chú giữ nguyên">
                      <input
                        type="checkbox"
                        className="kb-check"
                        checked={updateDuplicates}
                        disabled={isImporting}
                        onChange={e => toggleUpdateDuplicates(e.target.checked)}
                      />
                      <span>Cập nhật bài trùng</span>
                    </label>
                  )}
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
                {items.map((item) => {
                  const willUpdate = item.isDuplicate && updateDuplicates;
                  return (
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
                          {willUpdate && item.status !== 'done' && (
                            <span className="kb-imp__badge kb-imp__badge--accent">Cập nhật</span>
                          )}
                          {item.isDuplicate && !updateDuplicates && (
                            <span className="kb-imp__badge kb-imp__badge--dup">Đã có</span>
                          )}
                          {item.type === 'quote' && <span className="kb-imp__badge">Trích dẫn</span>}
                          {item.status === 'importing' && <span className="kb-imp__badge kb-imp__badge--accent">Đang lưu…</span>}
                          {item.status === 'done' && <span className="kb-imp__badge kb-imp__badge--ok">Xong</span>}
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
                            Tạm bỏ qua audio cục bộ “{item.localAudioRef}” (chỉ nhận link HTTP; gắn bù qua tab Gắn link hàng loạt).
                          </div>
                        )}
                        {item.error && <div className="kb-imp__err-text">{item.error}</div>}
                      </div>

                      <div className="kb-imp__right">
                        <div className="kb-imp__topic">
                          <SearchSelect
                            size="sm"
                            options={topicOptions}
                            value={item.topic_id || 'none'}
                            disabled={isImporting || item.status === 'done'}
                            onChange={(val) => changeTopic(item.key, val)}
                            searchPlaceholder="Tìm chủ đề…"
                            noResultsText="Không có chủ đề này"
                            ariaLabel={`Chủ đề cho ${item.title}`}
                            inputProps={{ inputMode: 'none' }}
                            menuStyle={TOPIC_MENU_STYLE}
                          />
                        </div>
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
                  );
                })}
              </div>
            </>
          )
        )}

        {/* Tab 2: Gắn link hàng loạt */}
        {mode === 'links' && (
          linkRows.length === 0 ? (
            <div className="kb-imp__paste">
              <p className="kb-imp__paste-hint">
                Dán bảng <code>Ten file | Link</code> copy từ Google Sheets (hoặc dạng CSV / cách bởi dấu phẩy, tab, <code>|</code>). App tự khớp không dấu tên file với tiêu đề bài viết đang có.
              </p>
              <textarea
                className="kb-imp__textarea"
                rows={8}
                value={rawLinksText}
                onChange={e => setRawLinksText(e.target.value)}
                placeholder={'5-meo-tam-ly-hoc.mp3\thttps://drive.google.com/file/d/.../view\ndung-tu-lam-suy-yeu-minh.mp3\thttps://drive.google.com/file/d/.../view'}
                aria-label="Dán danh sách tên file và link Drive"
              />
              <div className="kb-imp__paste-actions">
                <button
                  type="button"
                  className="kb-btn-primary"
                  disabled={!rawLinksText.trim()}
                  onClick={handleParseBulkLinks}
                >
                  Phân tích &amp; ghép tự động
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="kb-imp__bar">
                <div className="kb-imp__summary">
                  <span>Khớp <strong>{matchedLinkCount}</strong> / {linkRows.length}</span>
                  <span>· Đã chọn <strong>{selectedLinkRows.length}</strong></span>
                </div>
                <div className="kb-imp__bar-actions">
                  <button
                    type="button"
                    className="kb-link"
                    disabled={isImporting}
                    onClick={() => setLinkRows(prev => prev.map(r => (r.status === 'done' || !r.targetId ? r : { ...r, selected: true })))}
                  >
                    Chọn đã khớp
                  </button>
                  <button
                    type="button"
                    className="kb-link"
                    disabled={isImporting}
                    onClick={() => setLinkRows(prev => prev.map(r => ({ ...r, selected: false })))}
                  >
                    Bỏ chọn
                  </button>
                  <button
                    type="button"
                    className="kb-btn-ghost kb-btn-ghost--small"
                    disabled={isImporting}
                    onClick={() => setLinkRows([])}
                  >
                    Nhập lại bảng
                  </button>
                </div>
              </div>

              <div className="kb-imp__list">
                {linkRows.map(row => (
                  <div
                    key={row.key}
                    className={`kb-imp__row${row.selected ? ' is-picked' : ''}${row.status === 'done' ? ' is-done' : ''}${row.status === 'error' ? ' is-error' : ''}`}
                  >
                    <input
                      type="checkbox"
                      className="kb-check"
                      checked={row.selected}
                      disabled={isImporting || !row.targetId || row.status === 'done'}
                      onChange={() => toggleLinkSelect(row.key)}
                      aria-label={`Chọn gắn link ${row.rawName}`}
                    />
                    <div className="kb-imp__main">
                      <div className="kb-imp__title-row">
                        <span className="kb-imp__title">{row.rawName}</span>
                        {row.status === 'done' ? (
                          <span className="kb-imp__badge kb-imp__badge--ok">Đã gắn</span>
                        ) : row.status === 'importing' ? (
                          <span className="kb-imp__badge kb-imp__badge--accent">Đang lưu…</span>
                        ) : row.status === 'error' ? (
                          <span className="kb-imp__badge kb-imp__badge--err">Lỗi</span>
                        ) : row.alreadySameUrl ? (
                          <span className="kb-imp__badge">Đã có link này</span>
                        ) : row.targetId ? (
                          <span className="kb-imp__badge kb-imp__badge--ok">
                            {row.matchKind === 'manual' ? 'Chọn tay' : 'Khớp tự động'}
                          </span>
                        ) : (
                          <span className="kb-imp__badge kb-imp__badge--dup">Chưa khớp</span>
                        )}
                      </div>
                      <div className="kb-imp__url" title={row.url}>{row.url}</div>
                      {row.error && <div className="kb-imp__err-text">{row.error}</div>}
                    </div>
                    <div className="kb-imp__right">
                      <div className="kb-imp__target">
                        <SearchSelect
                          size="sm"
                          clearable
                          options={articleOptions}
                          value={row.targetId || ''}
                          disabled={isImporting || row.status === 'done'}
                          onChange={(val) => changeLinkTarget(row.key, val)}
                          placeholder="Chọn bài viết…"
                          searchPlaceholder="Tìm tên bài…"
                          noResultsText="Không thấy bài viết"
                          ariaLabel={`Bài viết cho ${row.rawName}`}
                          menuStyle={ARTICLE_MENU_STYLE}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )
        )}

        {/* Tab 3: Sao lưu (.zip) */}
        {mode === 'backup' && (
          <div className="kb-imp__backup">
            <div className="kb-imp__backup-card">
              <div className="kb-imp__backup-icon"><AppIcon name="download" size={24} /></div>
              <div className="kb-imp__backup-title">Xuất toàn bộ Kho Kiến Thức (.zip)</div>
              <p className="kb-imp__backup-desc">
                Tải về <strong>{backupStats.total} bài viết</strong> dạng file <code>.md</code> (giữ đủ tiêu đề, chủ đề, thẻ, link audio/nguồn, ghi chú cá nhân và liên kết <code>[[ ]]</code>) kèm file <code>drive-audio-map.csv</code> đối chiếu tên file khi cần chuyển tài khoản Drive.
              </p>
              <div className="kb-imp__backup-meta">
                <span>{backupStats.total} bài viết</span>
                <span>·</span>
                <span>{backupStats.withUrl} bài có link media/nguồn</span>
                <span>·</span>
                <span>{backupStats.notes} ghi chú cá nhân</span>
              </div>
              <button
                type="button"
                className="kb-btn-primary"
                disabled={backupStats.total === 0}
                onClick={handleDownloadBackup}
              >
                <AppIcon name="download" size={16} />
                Tải bản sao lưu (.zip)
              </button>
            </div>
          </div>
        )}

        {/* Footer */}
        <footer className="kb-imp__foot">
          {isImporting ? (
            <div className="kb-imp__prog">
              <div className="kb-imp__prog-label">
                Đang xử lý {progress.current}/{progress.total}: {progress.title}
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
              <span className="kb-imp__foot-note">
                {mode === 'md' && 'Lưu dạng Markdown · giữ thẻ, ghi chú & liên kết [[ ]]'}
                {mode === 'links' && 'Chỉ cập nhật link (collections.url) · giữ nguyên ghi chú & thẻ cũ'}
                {mode === 'backup' && 'Đóng gói offline ngay trên trình duyệt · không gửi đi đâu'}
              </span>
              <div className="kb-imp__foot-actions">
                <button type="button" className="kb-btn-ghost" onClick={onClose}>Đóng</button>
                {mode === 'md' && (
                  <button
                    type="button"
                    className="kb-btn-primary"
                    disabled={selectedItems.length === 0}
                    onClick={handleImport}
                  >
                    {updateDuplicates && selectedItems.some(i => i.isDuplicate)
                      ? `Nhập / Cập nhật ${selectedItems.length} bài`
                      : `Nhập ${selectedItems.length > 0 ? `${selectedItems.length} bài` : ''}`}
                  </button>
                )}
                {mode === 'links' && linkRows.length > 0 && (
                  <button
                    type="button"
                    className="kb-btn-primary"
                    disabled={selectedLinkRows.length === 0}
                    onClick={handleApplyBulkLinks}
                  >
                    Cập nhật {selectedLinkRows.length > 0 ? `${selectedLinkRows.length} link` : ''}
                  </button>
                )}
              </div>
            </>
          )}
        </footer>
      </div>
    </div>
  );
}
