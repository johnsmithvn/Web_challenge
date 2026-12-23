/**
 * BookCover — bìa sách: ảnh bìa nếu có, không thì bìa chữ (màu theo tên sách, 11 tông trong books.css).
 * Trang trí thuần: tên sách luôn in bên cạnh nên alt rỗng.
 */
const TONES = 11;

function toneOf(text = '') {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0;
  return h % TONES;
}

export default function BookCover({ book, size = 'md' }) {
  if (book.cover) {
    return <img className={`bk-cover bk-cover--${size}`} src={book.cover} alt="" loading="lazy" decoding="async" />;
  }
  return (
    <span className={`bk-cover bk-cover--${size} bk-cover--text bk-tone-${toneOf(book.title)}`} aria-hidden="true">
      <span className="bk-cover__title">{book.title}</span>
      {book.author ? <span className="bk-cover__author">{book.author}</span> : null}
    </span>
  );
}
