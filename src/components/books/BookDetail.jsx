import { useEffect, useRef, useState } from 'react';
import AppIcon from '../AppIcon';
import BookCover from './BookCover';
import BookReview from './BookReview';
import { useConfirm } from '../ConfirmModal';
import { useToast } from '../../contexts/ToastContext';
import { shelfOf, isPartAt, formatMinutes, minutesFor, parseReview, reviewMarkdown, parseBook } from '../../utils/bookUtils';
import { formatDate } from '../../utils/dateUtils';
import { normalizeHttpUrl } from '../../utils/mediaUtils';
import { slugifyVi } from '../../utils/kbDeriveUtils';

/**
 * BookDetail — trang một cuốn (/books/:bookId), kiểu trang sách của thư viện online:
 * bìa + thông tin, nút đọc, thẻ review / giới thiệu (BookReview), mục lục theo Phần → Chương, quản lý (link bản gốc,
 * nhập review từ file .md, đã đọc, xoá); `children` ở cuối trang (BooksPage đặt mục Ghi chép — BookNotes).
 */
export default function BookDetail({ book, isLoading, getToc, onBack, onRead, onUpdate, onReplaceContent, onDelete, onReviewNotes, children }) {
  const { showToast } = useToast();
  const { confirm, ConfirmModal } = useConfirm();
  const [toc, setToc] = useState(null);
  const [tocError, setTocError] = useState('');
  const [link, setLink] = useState(book?.source_url || '');
  const [linkError, setLinkError] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [reviewDrag, setReviewDrag] = useState(false);
  const reviewFile = useRef(null);
  const [contentError, setContentError] = useState('');
  const [contentDrag, setContentDrag] = useState(false);
  const [contentBusy, setContentBusy] = useState(false);
  const contentFile = useRef(null);

  const bookId = book?.id;
  const hasText = (book?.chapter_count || 0) > 0;
  useEffect(() => {
    if (!bookId || !hasText) return undefined;
    let live = true;
    getToc(bookId).then(r => {
      if (!live) return;
      if (r.error) setTocError(r.error);
      else setToc(r.toc);
    });
    return () => { live = false; };
  }, [bookId, hasText, getToc]);

  if (!book) {
    return (
      <div className="bk-wrap">
        <button type="button" className="bk-back" onClick={onBack}><AppIcon name="caretLeft" size={16} /> Tủ sách</button>
        {isLoading ? <div className="bk-detail__skel bk-skel" /> : <p className="bk-none">Không thấy cuốn sách này. Có thể sách đã bị xoá.</p>}
      </div>
    );
  }

  const shelf = shelfOf(book);
  const pct = Math.round(book.progress * 100);
  const current = toc?.[book.pos_chapter];
  const readLabel = shelf === 'reading' ? 'Đọc tiếp' : shelf === 'done' ? 'Đọc lại' : 'Bắt đầu đọc';

  const saveLink = async (e) => {
    e.preventDefault();
    const raw = link.trim();
    const url = raw ? normalizeHttpUrl(raw) : null;
    if (raw && !url) { setLinkError('Link phải là địa chỉ web (http:// hoặc https://).'); return; }
    setLinkError('');
    const { error } = await onUpdate(book.id, { source_url: url });
    if (error) setLinkError(error);
    else { setLink(url || ''); showToast(url ? 'Đã lưu link bản gốc.' : 'Đã bỏ link bản gốc.'); }
  };

  const handleReviewFile = async (file) => {
    if (!file) return;
    if (!/\.(md|markdown)$/i.test(file.name)) { setReviewError('Chỉ nhận file .md hoặc .markdown.'); return; }
    const r = parseReview(await file.text());
    setReviewError(r.error || '');
    if (r.error) return;
    const { notes, ...patch } = r;
    const { error } = await onUpdate(book.id, patch);
    if (error) { setReviewError(error); return; }
    const saved = patch.review_audio ? 'Đã lưu review kèm audio' : 'Đã lưu review';
    if (!notes.length) { showToast(`${saved}.`); return; }
    const added = await onReviewNotes(notes);
    if (added === null) showToast(`${saved}, nhưng chưa thêm được ghi chép. Nhập lại file để thử tiếp.`, { icon: 'warning' });
    else showToast(added ? `${saved} · thêm ${added} ghi chép.` : `${saved}. Ghi chép trong file đã có sẵn.`);
  };
  const importReview = (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // chọn lại đúng file đó (đã sửa) vẫn nhập được
    handleReviewFile(file);
  };

  const exportReview = () => {
    const blob = new Blob([reviewMarkdown(book)], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slugifyVi(book.title) || 'review'}-review.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleContentFile = async (file) => {
    if (!file || contentBusy) return;
    if (!/\.(md|markdown)$/i.test(file.name)) { setContentError('Chỉ nhận file .md hoặc .markdown.'); return; }
    const parsed = parseBook(await file.text(), file.name);
    if (parsed.error) { setContentError(parsed.error); return; }
    const ok = await confirm({
      title: 'Ghi đè nội dung sách?',
      message: 'Thay hết nội dung hiện tại bằng file này. Chỗ đang đọc và Đã đọc về lại đầu sách vì cấu trúc chương có thể đã đổi; review, ghi chép, trích dẫn đã lưu không mất.',
      confirmLabel: 'Ghi đè', danger: true,
    });
    if (!ok) return;
    setContentBusy(true);
    setContentError('');
    const { error } = await onReplaceContent(book.id, parsed);
    setContentBusy(false);
    if (error) { setContentError(error); return; }
    showToast('Đã cập nhật nội dung sách.');
    const r = await getToc(book.id); // BooksPage đã bỏ mục lục nhớ cũ → tải mục lục mới
    setTocError(r.error || '');
    if (!r.error) setToc(r.toc);
  };
  const importContent = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    handleContentFile(file);
  };

  const removeReview = async () => {
    const ok = await confirm({
      title: 'Xoá review?', message: 'Bỏ review và audio của cuốn này. File .md của bạn vẫn còn, nhập lại lúc nào cũng được.',
      confirmLabel: 'Xoá', danger: true,
    });
    if (!ok) return;
    const { error } = await onUpdate(book.id, { review: '', review_audio: null });
    showToast(error || 'Đã xoá review.');
  };

  const toggleDone = async () => {
    const { error } = await onUpdate(book.id, { finished_at: book.finished_at ? null : new Date().toISOString() });
    showToast(error || (book.finished_at ? 'Đã bỏ đánh dấu đã đọc.' : 'Đã chuyển sang kệ Đã đọc.'));
  };

  return (
    <div className="bk-detail">
      <div className="bk-detail__band">
        {book.cover && <img className="bk-detail__backdrop" src={book.cover} alt="" aria-hidden="true" />}
        <div className="bk-wrap">
          <button type="button" className="bk-back" onClick={onBack}><AppIcon name="caretLeft" size={16} /> Tủ sách</button>
          <section className="bk-detail__hero">
            <div className="bk-detail__cover"><BookCover book={book} size="xl" /></div>
            <div className="bk-detail__info">
              <h1 className="bk-detail__title">{book.title}</h1>
              {book.author && <p className="bk-detail__author">{book.author}</p>}
              <dl className="bk-facts">
                {book.translator && <div><dt>Người dịch</dt><dd>{book.translator}</dd></div>}
                {book.publisher && <div><dt>Nhà xuất bản</dt><dd>{book.publisher}</dd></div>}
                <div>
                  <dt>Độ dài</dt>
                  <dd>{hasText ? `${book.chapter_count} mục · khoảng ${formatMinutes(minutesFor(book.word_count))} đọc` : 'Chỉ có bản gốc'}</dd>
                </div>
                <div>
                  <dt>Trạng thái</dt>
                  <dd>{shelf === 'done' ? `Đã đọc xong ${formatDate(book.finished_at)}` : shelf === 'reading' ? `Đang đọc · ${pct}%` : 'Chưa đọc'}</dd>
                </div>
                <div><dt>Thêm vào</dt><dd>{formatDate(book.created_at)}</dd></div>
              </dl>
              {shelf === 'reading' && (
                <div className="bk-detail__progress">
                  <div className="bk-bar" aria-hidden="true"><i style={{ width: `${pct}%` }} /></div>
                  <span>
                    {pct}% · còn khoảng {formatMinutes(minutesFor(book.word_count * (1 - book.progress)))}
                    {current ? ` · đang ở “${current.title || 'Mở đầu'}”` : ''}
                  </span>
                </div>
              )}
              <div className="bk-actions">
                {hasText && (
                  <button type="button" className="bk-btn bk-btn--primary" onClick={() => onRead(shelf === 'done' ? { chapter: 0 } : undefined)}>
                    <AppIcon name="book" size={17} /> {readLabel}
                  </button>
                )}
                {hasText && shelf === 'reading' && (
                  <button type="button" className="bk-btn" onClick={() => onRead({ chapter: 0 })}>Đọc từ đầu</button>
                )}
                {book.source_url && (
                  <button type="button" className="bk-btn" onClick={() => onRead({ original: true })}><AppIcon name="file" size={16} /> Bản gốc</button>
                )}
              </div>
            </div>
          </section>
        </div>
      </div>

      <div className="bk-wrap bk-detail__body">
        <BookReview book={book} />
        {hasText && (
          <section className="bk-sec">
            <h2 className="bk-sec__title">Mục lục <span>{book.chapter_count} mục</span></h2>
            {tocError ? <p className="bk-err">{tocError}</p> : !toc ? <p className="bk-none">Đang tải mục lục…</p> : (
              <ol className="bk-toc bk-toc--box">
                {toc.map((ch, i) => {
                  const part = isPartAt(toc, i);
                  const isCurrent = shelf === 'reading' && i === book.pos_chapter;
                  const isRead = shelf === 'done' || (shelf === 'reading' && i < book.pos_chapter);
                  const cls = ['bk-toc__item', part && 'is-part', ch.level === 2 && 'is-sub', isCurrent && 'is-current', isRead && 'is-read'].filter(Boolean).join(' ');
                  return (
                    <li key={ch.idx}>
                      <button type="button" className={cls} onClick={() => onRead({ chapter: i })}>
                        <span className="bk-toc__name">{isRead && !part ? <AppIcon name="check" size={14} /> : null}{ch.title || 'Mở đầu'}</span>
                        <span className="bk-toc__meta">{isCurrent ? 'đang đọc' : part ? '' : formatMinutes(minutesFor(ch.word_count))}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        )}

        <section className="bk-sec bk-manage">
          <h2 className="bk-sec__title">Quản lý</h2>
          <form className="bk-link" onSubmit={saveLink}>
            <label htmlFor="bk-source">Link bản gốc (Google Drive)</label>
            <div className="bk-link__row">
              <input id="bk-source" className="bk-input" value={link} onChange={e => setLink(e.target.value)} placeholder="https://drive.google.com/file/d/…" inputMode="url" />
              <button type="submit" className="bk-btn" disabled={link.trim() === (book.source_url || '')}>Lưu</button>
            </div>
            {linkError ? <p className="bk-err">{linkError}</p> : <p className="bk-hint">Sách scan hoặc muốn xem trang gốc: tải PDF lên Google Drive rồi dán link vào đây.</p>}
          </form>
          <div
            className={`bk-link${reviewDrag ? ' is-drag' : ''}`}
            onDragOver={e => { e.preventDefault(); setReviewDrag(true); }}
            onDragLeave={() => setReviewDrag(false)}
            onDrop={e => { e.preventDefault(); setReviewDrag(false); handleReviewFile(e.dataTransfer?.files?.[0]); }}
          >
            <label htmlFor="bk-review-file">Review đầu trang (file .md) — kéo thả hoặc bấm nút</label>
            <div className="bk-link__row">
              <button type="button" className="bk-btn" onClick={() => reviewFile.current?.click()}>
                <AppIcon name="upload" size={16} /> {book.review ? 'Thay review' : 'Nhập review'}
              </button>
              {book.review && <button type="button" className="bk-btn" onClick={exportReview}><AppIcon name="download" size={16} /> Tải review</button>}
              {book.review && <button type="button" className="bk-btn" onClick={removeReview}><AppIcon name="trash" size={16} /> Xoá review</button>}
              <input ref={reviewFile} id="bk-review-file" type="file" accept=".md,.markdown,text/markdown" hidden onChange={importReview} />
            </div>
            {reviewError ? <p className="bk-err">{reviewError}</p> : <p className="bk-hint">Bài .md kiểu Knowledge; có dòng audio: (link Google Drive) thì nghe kèm trong popup.</p>}
          </div>
          <div
            className={`bk-link${contentDrag ? ' is-drag' : ''}`}
            onDragOver={e => { e.preventDefault(); setContentDrag(true); }}
            onDragLeave={() => setContentDrag(false)}
            onDrop={e => { e.preventDefault(); setContentDrag(false); handleContentFile(e.dataTransfer?.files?.[0]); }}
          >
            <label htmlFor="bk-content-file">Ghi đè nội dung (file .md cùng định dạng Thêm sách) — kéo thả hoặc bấm nút</label>
            <div className="bk-link__row">
              <button type="button" className="bk-btn" disabled={contentBusy} onClick={() => contentFile.current?.click()}>
                <AppIcon name="upload" size={16} /> {contentBusy ? 'Đang ghi đè…' : 'Cập nhật nội dung'}
              </button>
              <input ref={contentFile} id="bk-content-file" type="file" accept=".md,.markdown,text/markdown" hidden onChange={importContent} />
            </div>
            {contentError ? <p className="bk-err">{contentError}</p> : <p className="bk-hint">Thay hết chương bằng file mới; chỗ đang đọc về lại đầu sách. Review, ghi chép, trích dẫn giữ nguyên.</p>}
          </div>
          <div className="bk-manage__row">
            <button type="button" className="bk-btn" onClick={toggleDone}>
              <AppIcon name={book.finished_at ? 'refresh' : 'checkCircle'} size={16} /> {book.finished_at ? 'Bỏ đánh dấu đã đọc' : 'Đánh dấu đã đọc'}
            </button>
            <button type="button" className="bk-btn bk-btn--danger" onClick={() => onDelete(book)}><AppIcon name="trash" size={16} /> Xoá sách</button>
          </div>
        </section>

        {children}
      </div>
      {ConfirmModal}
    </div>
  );
}
