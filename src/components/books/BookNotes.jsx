import { useEffect, useImperativeHandle, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import AppIcon from '../AppIcon';
import { useConfirm } from '../ConfirmModal';
import { useToast } from '../../contexts/ToastContext';
import { useCollections } from '../../hooks/useCollections';
import { markdownToPlainText } from '../../utils/kbDeriveUtils';
import { formatDate } from '../../utils/dateUtils';

/**
 * BookNotes — mục "Ghi chép" cuối trang sách: ghi chú viết dần theo thời gian + trích dẫn lưu lúc đọc.
 * Cùng bảng collections (book_id = cuốn này). Ghi chú chỉ thuộc trang sách (Knowledge không hiện — KB_ROWS
 * ở useCollections): sửa ở đây, xoá = hỏi lại rồi xoá hẳn. Trích dẫn là bài Knowledge (Tiếp lửa): xoá = bỏ vào
 * Thùng rác của Knowledge.
 * `ref.addNotes(list)`: Nhập review (BookDetail) thêm `notes:` của file thành ghi chép, bỏ câu đã có.
 * "Viết đúc kết" điền khung vào ô viết khi ô trống: nút ở đây, hoặc ở cuối sách trong trình đọc (wrapUp).
 */
const WRAP = '**Một câu tóm cả cuốn:** \n\n**Ý chính**\n- \n\n**Điều mình áp dụng**\n- \n\n**Câu đáng nhớ**\n> ';
const LINKS = { a: ({ node, ...props }) => <a {...props} target="_blank" rel="noopener noreferrer" /> };

/** Markdown của review / giới thiệu (BookReview) và ghi chép (link mở tab mới). */
export function BookMarkdown({ children }) {
  return <ReactMarkdown remarkPlugins={[remarkGfm]} components={LINKS}>{children}</ReactMarkdown>;
}

// Ô viết không giữ chữ trong state: điền khung thẳng vào ô, con trỏ đặt sau dòng đầu.
function openWrap(el) {
  if (!el) return;
  const fresh = !el.value.trim();
  if (fresh) el.value = WRAP;
  el.focus();
  if (fresh) el.setSelectionRange(WRAP.indexOf('\n'), WRAP.indexOf('\n'));
}

const textFields = (body) => {
  const text = markdownToPlainText(body);
  return { body, body_text: text, word_count: text.trim().split(/\s+/).filter(Boolean).length };
};

export default function BookNotes({ ref, book, reading, wrapUp, onWrapUpDone }) {
  const { showToast } = useToast();
  const { confirm, ConfirmModal } = useConfirm();
  const { items, isLoading, fetchItems, addItem, updateItem, moveToTrash, deleteForever } = useCollections({ bookId: book.id });
  const boxRef = useRef(null);
  const [saving, setSaving] = useState(false);
  const [edit, setEdit] = useState(null); // { id, text }

  // Tải khi mở trang và mỗi lần đóng trình đọc (lấy trích dẫn vừa lưu lúc đọc).
  useEffect(() => { if (!reading) fetchItems(); }, [reading, fetchItems]);
  useEffect(() => {
    if (!wrapUp) return;
    onWrapUpDone();
    openWrap(boxRef.current);
  }, [wrapUp, onWrapUpDone]);

  // Trả số ghi chép đã thêm, null nếu lỗi giữa chừng (nhập lại file thì câu đã thêm được bỏ qua).
  // Thêm ngược để danh sách (mới trước) hiện đúng thứ tự trong file.
  useImperativeHandle(ref, () => ({
    addNotes: async (list) => {
      const have = new Set(items.filter(it => it.type === 'note').map(it => (it.body || '').trim()));
      const fresh = list.filter(n => !have.has(n));
      for (const text of [...fresh].reverse()) {
        const saved = await addItem({ type: 'note', book_id: book.id, title: `Ghi chép · ${book.title}`, ...textFields(text), status: 'read' });
        if (!saved) return null;
      }
      return fresh.length;
    },
  }), [items, addItem, book.id, book.title]);

  const add = async (e) => {
    e.preventDefault();
    const el = boxRef.current;
    const text = el.value.trim();
    if (!text) { el.focus(); return; }
    setSaving(true);
    const saved = await addItem({ type: 'note', book_id: book.id, title: `Ghi chép · ${book.title}`, ...textFields(text), status: 'read' });
    setSaving(false);
    if (!saved) { showToast('Chưa lưu được ghi chép. Thử lại.', { icon: 'warning' }); return; }
    el.value = '';
    showToast('Đã lưu ghi chép.');
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const ok = await updateItem(edit.id, textFields(edit.text.trim()));
    setSaving(false);
    if (ok) setEdit(null);
    else showToast('Chưa lưu được. Thử lại.', { icon: 'warning' });
  };

  const remove = async (it) => {
    if (it.type === 'quote') {
      if (await moveToTrash([it])) showToast('Đã bỏ trích dẫn vào Thùng rác của Knowledge.');
      else showToast('Không xoá được. Thử lại.', { icon: 'warning' });
      return;
    }
    const ok = await confirm({ title: 'Xoá ghi chép này?', message: 'Xoá hẳn, không khôi phục được.', confirmLabel: 'Xoá', danger: true });
    if (!ok) return;
    if (await deleteForever([it.id])) showToast('Đã xoá ghi chép.');
    else showToast('Không xoá được. Thử lại.', { icon: 'warning' });
  };

  return (
    <section className="bk-sec">
      <h2 className="bk-sec__title">Ghi chép {items.length ? <span>{items.length} mục</span> : null}</h2>
      <form className="bk-compose" onSubmit={add}>
        <textarea
          ref={boxRef}
          className="bk-input"
          rows={4}
          readOnly={saving}
          aria-label="Ghi chép mới"
          placeholder={book.finished_at ? 'Đọc xong rồi: vài dòng đúc kết để sau này đọc lại…' : 'Ý hay, bài học, điều muốn nhớ…'}
        />
        <div className="bk-compose__bar">
          <button type="button" className="bk-btn" onClick={() => openWrap(boxRef.current)}>Viết đúc kết</button>
          <button type="submit" className="bk-btn bk-btn--primary" disabled={saving}>Lưu ghi chép</button>
        </div>
      </form>

      {isLoading && !items.length ? <div className="bk-memo bk-memo--skel bk-skel" /> : items.length > 0 && (
        <ul className="bk-memos">
          {items.map(it => (
            <li key={it.id} className="bk-memo">
              <div className="bk-memo__head">
                <time dateTime={it.created_at}>{formatDate(it.created_at)}</time>
                {edit?.id !== it.id && (
                  <span className="bk-memo__acts">
                    {it.type !== 'quote' && (
                      <button type="button" className="bk-ibtn" onClick={() => setEdit({ id: it.id, text: it.body })} aria-label="Sửa ghi chép">
                        <AppIcon name="pencil" size={16} />
                      </button>
                    )}
                    <button type="button" className="bk-ibtn" onClick={() => remove(it)} aria-label={it.type === 'quote' ? 'Bỏ trích dẫn vào Thùng rác' : 'Xoá ghi chép'}>
                      <AppIcon name="trash" size={16} />
                    </button>
                  </span>
                )}
              </div>
              {edit?.id === it.id ? (
                <form className="bk-compose" onSubmit={saveEdit}>
                  <textarea
                    className="bk-input"
                    rows={8}
                    value={edit.text}
                    onChange={e => setEdit({ ...edit, text: e.target.value })}
                    aria-label="Sửa ghi chép"
                    autoFocus
                  />
                  <div className="bk-compose__bar">
                    <button type="button" className="bk-btn" onClick={() => setEdit(null)}>Huỷ</button>
                    <button type="submit" className="bk-btn bk-btn--primary" disabled={saving || !edit.text.trim()}>Lưu</button>
                  </div>
                </form>
              ) : (
                <div className="bk-md">
                  {it.type === 'quote' && <blockquote><p>{it.title}</p></blockquote>}
                  <BookMarkdown>{it.body}</BookMarkdown>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {ConfirmModal}
    </section>
  );
}
