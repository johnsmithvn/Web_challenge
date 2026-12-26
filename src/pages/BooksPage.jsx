import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { useConfirm } from '../components/ConfirmModal';
import { useBooks } from '../hooks/useBooks';
import { useBookPrefs } from '../hooks/useBookPrefs';
import AppIcon from '../components/AppIcon';
import BookLibrary from '../components/books/BookLibrary';
import BookDetail from '../components/books/BookDetail';
import BookNotes from '../components/books/BookNotes';
import BookImportModal from '../components/books/BookImportModal';
import BookReader from '../components/books/BookReader';
import { shelfOf, sortBooks } from '../utils/bookUtils';
import '../styles/books.css';

/**
 * BooksPage — Tủ sách (docs/FEATURES.md "Tủ sách").
 *   /books                 thư viện (kệ / danh sách)
 *   /books/:bookId         trang một cuốn
 *   /books/:bookId/read    trình đọc toàn màn (state: { chapter?, original?, fromApp? })
 *   /books?continue=1      lối tắt PWA "Đọc tiếp" → cuốn đọc gần nhất
 */
export default function BooksPage() {
  const { user } = useAuth();
  const { bookId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { confirm, ConfirmModal } = useConfirm();
  const { books, isLoading, loadToc, loadChapter, addBook, updateBook, replaceBookContent, deleteBook } = useBooks();
  const [prefs, setPrefs] = useBookPrefs();
  const [query, setQuery] = useState('');
  const [importOpen, setImportOpen] = useState(false);
  // "Viết đúc kết" ở cuối sách: nhớ cuốn nào, đóng trình đọc xong mới mở khung ở mục Ghi chép.
  const [wrapFor, setWrapFor] = useState(null);
  const clearWrap = useCallback(() => setWrapFor(null), []);
  // Nhập review có notes: → thêm vào Ghi chép qua chính BookNotes (một chỗ ghi collections của cuốn)
  const notesRef = useRef(null);
  const addReviewNotes = useCallback(list => notesRef.current?.addNotes(list) ?? null, []);

  // Mục lục nhớ theo sách: trang sách và trình đọc dùng chung, không tải lại.
  const tocCache = useRef(new Map());
  const getToc = useCallback((id) => {
    if (!tocCache.current.has(id)) {
      tocCache.current.set(id, loadToc(id).then(r => {
        if (r.error) tocCache.current.delete(id);
        return r;
      }));
    }
    return tocCache.current.get(id);
  }, [loadToc]);
  // Thay chương (Ghi đè nội dung ở trang sách, Thêm sách với cuốn đã có): bỏ mục lục đã nhớ của cuốn đó, cả khi lỗi (cuốn về 0 chương).
  const replaceContent = useCallback(async (id, parsed, onProgress) => {
    const res = await replaceBookContent(id, parsed, onProgress);
    tocCache.current.delete(id);
    return res;
  }, [replaceBookContent]);

  const reading = /\/read\/?$/.test(location.pathname);
  const book = bookId ? books.find(b => b.id === bookId) : null;

  // Lối tắt "Đọc tiếp" (manifest.json): mở thẳng cuốn đọc gần nhất.
  const wantsContinue = new URLSearchParams(location.search).has('continue');
  useEffect(() => {
    if (!wantsContinue || isLoading) return;
    const last = sortBooks(books.filter(b => shelfOf(b) === 'reading'), 'recent')[0];
    navigate(last ? `/books/${last.id}/read` : '/books', { replace: true });
  }, [wantsContinue, isLoading, books, navigate]);

  const openBook = useCallback(id => navigate(`/books/${id}`), [navigate]);
  const openReader = useCallback((id, start) => navigate(`/books/${id}/read`, { state: { ...start, fromApp: true } }), [navigate]);
  const closeReader = useCallback(() => {
    if (location.state?.fromApp) navigate(-1);
    else navigate(`/books/${bookId}`, { replace: true });
  }, [location.state, navigate, bookId]);
  const saveProgress = useCallback(patch => { if (bookId) updateBook(bookId, patch); }, [bookId, updateBook]);

  const handleDelete = async (b) => {
    const ok = await confirm({
      title: `Xoá “${b.title}”?`,
      message: 'Xoá hẳn cuốn sách và toàn bộ nội dung khỏi Tủ sách, không hoàn tác được. Muốn đọc lại phải thêm file sách lần nữa. Ghi chép của cuốn này vẫn giữ, chuyển sang Knowledge (Chưa xếp).',
      confirmLabel: 'Xoá sách',
      danger: true,
    });
    if (!ok) return;
    if (await deleteBook(b.id)) {
      tocCache.current.delete(b.id);
      navigate('/books', { replace: true });
      showToast(`Đã xoá “${b.title}”.`);
    } else {
      showToast('Không xoá được. Thử lại.');
    }
  };

  if (!user) {
    return (
      <div className="bk-page">
        <div className="bk-wrap">
          <div className="bk-empty">
            <AppIcon name="books" size={30} />
            <h2>Tủ sách</h2>
            <p>Đăng nhập để dùng Tủ sách.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bk-page">
      {bookId ? (
        <BookDetail
          key={book ? book.id : 'loading'}
          book={book}
          isLoading={isLoading}
          getToc={getToc}
          onBack={() => navigate('/books')}
          onRead={start => openReader(bookId, start)}
          onUpdate={updateBook}
          onReplaceContent={replaceContent}
          onDelete={handleDelete}
          onReviewNotes={addReviewNotes}
        >
          {book ? <BookNotes ref={notesRef} book={book} reading={reading} wrapUp={!reading && wrapFor === book.id} onWrapUpDone={clearWrap} /> : null}
        </BookDetail>
      ) : (
        <BookLibrary
          books={books}
          isLoading={isLoading || wantsContinue}
          prefs={prefs}
          setPrefs={setPrefs}
          query={query}
          setQuery={setQuery}
          onOpen={openBook}
          onRead={id => openReader(id)}
          onImport={() => setImportOpen(true)}
        />
      )}
      {reading && book && (
        <BookReader
          key={book.id}
          book={book}
          start={location.state}
          prefs={prefs}
          setPrefs={setPrefs}
          getToc={getToc}
          loadChapter={loadChapter}
          onSave={saveProgress}
          onClose={closeReader}
          onWrapUp={() => { setWrapFor(book.id); closeReader(); }}
        />
      )}
      {importOpen && <BookImportModal books={books} addBook={addBook} updateBook={updateBook} replaceContent={replaceContent} onClose={() => setImportOpen(false)} />}
      {ConfirmModal}
    </div>
  );
}
