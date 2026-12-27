import { useMemo } from 'react';
import AppIcon from '../AppIcon';
import BookCover from './BookCover';
import { filterBooks, sortBooks, shelfOf, BOOK_SORTS, formatMinutes, minutesFor } from '../../utils/bookUtils';
import { formatDate } from '../../utils/dateUtils';
import { timeAgo } from '../../utils/placeLogic';

/**
 * BookLibrary — màn chính /books: đầu trang (tìm, Thêm sách), khối Đang đọc, các kệ
 * Đang đọc dở / Chưa đọc / Đã đọc (suy ra từ tiến độ), xem dạng Kệ hoặc Danh sách.
 */
const pct = b => Math.round((b.progress || 0) * 100);
const leftOf = b => formatMinutes(minutesFor((b.word_count || 0) * (1 - (b.progress || 0))));

function statusLine(book) {
  const shelf = shelfOf(book);
  if (shelf === 'done') return `xong ${formatDate(book.finished_at).slice(3)}`;
  if (shelf === 'reading') return `${pct(book)}%`;
  return book.author || (book.chapter_count ? `${book.chapter_count} mục` : 'Bản gốc');
}

function BookCard({ book, onOpen }) {
  const reading = shelfOf(book) === 'reading';
  return (
    <li>
      <button type="button" className="bk-card" onClick={() => onOpen(book.id)}>
        <span className="bk-card__cover">
          <BookCover book={book} />
          {reading && <span className="bk-card__bar" aria-hidden="true"><i style={{ width: `${pct(book)}%` }} /></span>}
        </span>
        <span className="bk-card__title">{book.title}</span>
        <span className="bk-card__meta">{statusLine(book)}</span>
      </button>
    </li>
  );
}

function BookRow({ book, onOpen }) {
  const shelf = shelfOf(book);
  return (
    <li>
      <button type="button" className="bk-row" onClick={() => onOpen(book.id)}>
        <BookCover book={book} size="sm" />
        <span className="bk-row__main">
          <span className="bk-row__title">{book.title}</span>
          <span className="bk-row__author">{[book.author, book.translator && `dịch: ${book.translator}`].filter(Boolean).join(' · ') || 'Chưa rõ tác giả'}</span>
          {shelf === 'reading' && <span className="bk-bar bk-row__bar" aria-hidden="true"><i style={{ width: `${pct(book)}%` }} /></span>}
        </span>
        {/* Chưa đọc: statusLine chỉ là tên tác giả, dòng dưới tên sách đã có. */}
        {shelf !== 'unread' && <span className="bk-row__side">{statusLine(book)}</span>}
      </button>
    </li>
  );
}

function Shelf({ title, books, view, onOpen }) {
  if (!books.length) return null;
  return (
    <section className="bk-shelf-sec" aria-label={title}>
      <h2 className="bk-shelf-sec__title">{title} <span>{books.length}</span></h2>
      {view === 'list' ? (
        <ul className="bk-rows">{books.map(b => <BookRow key={b.id} book={b} onOpen={onOpen} />)}</ul>
      ) : (
        <ul className="bk-shelf">{books.map(b => <BookCard key={b.id} book={b} onOpen={onOpen} />)}</ul>
      )}
    </section>
  );
}

function Hero({ book, others, onOpen, onRead }) {
  return (
    <section className="bk-hero" aria-label="Đang đọc">
      <button type="button" className="bk-hero__cover" onClick={() => onOpen(book.id)} aria-label={`Xem ${book.title}`}>
        <BookCover book={book} size="lg" />
      </button>
      <div className="bk-hero__main">
        <div className="bk-eyebrow">Đang đọc · lần cuối {timeAgo(book.last_read_at)}</div>
        <h2 className="bk-hero__title">{book.title}</h2>
        {book.author && <div className="bk-hero__author">{book.author}</div>}
        <div className="bk-bar bk-hero__bar" aria-hidden="true"><i style={{ width: `${pct(book)}%` }} /></div>
        <div className="bk-hero__meta">{pct(book)}% · còn khoảng {leftOf(book)}</div>
        <button type="button" className="bk-btn bk-btn--primary" onClick={() => onRead(book.id)}>
          <AppIcon name="book" size={17} /> Đọc tiếp
        </button>
      </div>
      {others.length > 0 && (
        <aside className="bk-hero__also">
          <div className="bk-eyebrow">Cũng đang đọc</div>
          <ul>
            {others.map(b => (
              <li key={b.id}>
                <button type="button" className="bk-also" onClick={() => onOpen(b.id)}>
                  <BookCover book={b} size="xs" />
                  <span><span className="bk-also__title">{b.title}</span><span className="bk-also__meta">{pct(b)}%</span></span>
                </button>
              </li>
            ))}
          </ul>
        </aside>
      )}
    </section>
  );
}

export default function BookLibrary({ books, isLoading, prefs, setPrefs, query, setQuery, onOpen, onRead, onImport }) {
  const searching = query.trim().length > 0;
  const sorted = useMemo(() => sortBooks(filterBooks(books, query), prefs.sort), [books, query, prefs.sort]);
  const reading = useMemo(() => sortBooks(books.filter(b => shelfOf(b) === 'reading'), 'recent'), [books]);
  const doneCount = useMemo(() => books.filter(b => shelfOf(b) === 'done').length, [books]);
  const hero = searching ? null : reading[0] || null;
  const heroIds = new Set(reading.slice(0, 4).map(b => b.id));
  const shelves = {
    reading: sorted.filter(b => shelfOf(b) === 'reading' && !heroIds.has(b.id)),
    unread: sorted.filter(b => shelfOf(b) === 'unread'),
    done: sorted.filter(b => shelfOf(b) === 'done'),
  };

  return (
    <div className="bk-wrap">
      <header className="bk-head">
        <div>
          <h1 className="bk-h1">Tủ sách</h1>
          <p className="bk-sub">{books.length} cuốn · đang đọc {reading.length} · đã đọc {doneCount}</p>
        </div>
        <div className="bk-head__tools">
          <label className="bk-search">
            <AppIcon name="search" size={16} />
            <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Tìm sách, tác giả" aria-label="Tìm sách, tác giả" />
          </label>
          <button type="button" className="bk-btn" onClick={onImport}><AppIcon name="plus" size={16} /> Thêm sách</button>
        </div>
      </header>

      {books.length > 0 && (
        <div className="bk-toolbar">
          <div className="bk-seg" role="group" aria-label="Xếp theo">
            {BOOK_SORTS.map(s => (
              <button key={s.id} type="button" aria-pressed={prefs.sort === s.id} onClick={() => setPrefs({ sort: s.id })}>{s.label}</button>
            ))}
          </div>
          <div className="bk-seg" role="group" aria-label="Kiểu xem">
            <button type="button" aria-pressed={prefs.view === 'shelf'} onClick={() => setPrefs({ view: 'shelf' })} aria-label="Xem dạng kệ" title="Kệ">
              <AppIcon name="squares" size={16} />
            </button>
            <button type="button" aria-pressed={prefs.view === 'list'} onClick={() => setPrefs({ view: 'list' })} aria-label="Xem dạng danh sách" title="Danh sách">
              <AppIcon name="rows" size={16} />
            </button>
          </div>
        </div>
      )}

      {isLoading ? (
        <ul className="bk-shelf bk-shelf--skeleton" aria-label="Đang tải">
          {Array.from({ length: 6 }, (_, i) => <li key={i}><span className="bk-card"><span className="bk-card__cover"><span className="bk-cover bk-cover--md bk-skel" /></span></span></li>)}
        </ul>
      ) : !books.length ? (
        <div className="bk-empty">
          <AppIcon name="books" size={30} />
          <h2>Tủ sách còn trống</h2>
          <p>Thêm file sách <code>.md</code> (công cụ tách sách tạo từ PDF) để bắt đầu đọc.</p>
          <button type="button" className="bk-btn bk-btn--primary" onClick={onImport}><AppIcon name="plus" size={16} /> Thêm sách</button>
        </div>
      ) : searching ? (
        sorted.length
          ? <Shelf title="Kết quả" books={sorted} view={prefs.view} onOpen={onOpen} />
          : <p className="bk-none">Không thấy sách nào khớp “{query.trim()}”.</p>
      ) : (
        <>
          {hero && <Hero book={hero} others={reading.slice(1, 4)} onOpen={onOpen} onRead={onRead} />}
          <Shelf title="Đang đọc dở" books={shelves.reading} view={prefs.view} onOpen={onOpen} />
          <Shelf title="Chưa đọc" books={shelves.unread} view={prefs.view} onOpen={onOpen} />
          <Shelf title="Đã đọc" books={shelves.done} view={prefs.view} onOpen={onOpen} />
        </>
      )}
    </div>
  );
}
