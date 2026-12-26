/**
 * bookUtils.test.js — Tủ sách: đọc file sách, kệ, tìm, xếp, tiến độ, lật trang.
 *
 * Run: node src/__tests__/core/bookUtils.test.js
 */
import assert from 'node:assert/strict';
import {
  parseBook, splitChapters, countWords, bookKey, shelfOf, filterBooks, sortBooks,
  bookProgress, locateProgress, minutesFor, formatMinutes, isPartAt, splitChapterTitle, guessLang, chunkBySize,
  bookQuote, lastStart, pageFromRatio, stepView, bookUpdatePatch, parseReview, reviewMarkdown, BOOK_LIMITS,
} from '../../utils/bookUtils.js';

// countWords: bỏ hình data URL và ký hiệu Markdown
assert.equal(countWords('Một hai **ba**\n\n![Hình](data:image/webp;base64,AAAA "10x10")\n\n> bốn'), 4);
assert.equal(countWords(''), 0);

// splitChapters: # và ## là chương; ### không; dòng trong ``` không tách
{
  const md = [
    'Lời đầu sách.',
    '# Phần 1: Khởi đầu',
    '## Chương 1',
    'Đoạn một.',
    '```poem',
    '# không phải chương',
    '```',
    '### Tiểu mục',
    '## Chương 2 ##',
    'Đoạn hai.',
  ].join('\n');
  const ch = splitChapters(md);
  assert.deepEqual(ch.map(c => [c.idx, c.level, c.title]), [
    [0, 1, ''], [1, 1, 'Phần 1: Khởi đầu'], [2, 2, 'Chương 1'], [3, 2, 'Chương 2'],
  ]);
  assert.equal(ch[1].body, '', 'trang tên Phần không có chữ');
  assert.match(ch[2].body, /# không phải chương/);
  assert.match(ch[2].body, /### Tiểu mục/);
  assert.ok(isPartAt(ch, 1) && !isPartAt(ch, 0) && !isPartAt(ch, 3));
}
{
  // Sách chỉ dùng ##, hoặc ## trước #: là chương thường (cấp 1)
  assert.deepEqual(splitChapters('## A\nx\n## B\ny').map(c => c.level), [1, 1]);
  assert.deepEqual(splitChapters('## Lời nói đầu\nx\n# Phần 1\n## C1\ny').map(c => c.level), [1, 1, 2]);
  // ~~~ không đóng khối ```
  assert.equal(splitChapters('# A\n```\n~~~\n# B\n```\n# C').length, 2);
}

// parseBook
{
  const raw = [
    '---',
    'title: "Đọc chậm"',
    'author: Tác Giả',
    'translator:',
    'description: |',
    '  Dòng một.',
    '  Dòng hai.',
    'cover: data:image/webp;base64,UklGRg==',
    'source_url: https://drive.google.com/file/d/abc/view',
    '---',
    '# Chương 1',
    '> Đề từ',
    '> — Ai đó',
    '',
    'Nội dung chương một.',
    '# Chương 2',
    'Nội dung hai.',
  ].join('\n');
  const r = parseBook(raw, 'doc-cham.md');
  assert.equal(r.error, undefined);
  assert.equal(r.meta.title, 'Đọc chậm');
  assert.equal(r.meta.translator, '', 'khoá rỗng (YAML ra mảng) thành chuỗi rỗng');
  assert.equal(r.meta.description, 'Dòng một.\nDòng hai.');
  assert.equal(r.meta.source_url, 'https://drive.google.com/file/d/abc/view');
  assert.equal(r.chapters.length, 2);
  assert.equal(r.word_count, r.chapters[0].word_count + r.chapters[1].word_count);
  assert.deepEqual(r.warnings, []);
}
assert.equal(parseBook('# A\nx', 'tam-ly_hoc.md').meta.title, 'tam ly hoc', 'thiếu title thì lấy tên file');
assert.match(parseBook('---\ntitle: A\ncover: https://x/a.jpg\n---\n# A').error, /Bìa/);
assert.match(parseBook('---\ntitle: A\nsource_url: drive.google.com/x\n---\n# A').error, /source_url/);
assert.match(parseBook('---\ntitle: ""\n---\n# A', '').error, /Thiếu tên/);
{
  const onlyCover = parseBook('---\ntitle: Sách scan\n---\n');
  assert.equal(onlyCover.chapters.length, 0);
  assert.match(onlyCover.warnings[0], /link bản gốc/);
  const big = parseBook(`---\ntitle: A\n---\n# Nặng\n${'x'.repeat(5000001)}`);
  assert.match(big.error, /quá nặng/);
}

// bookKey bỏ dấu, không phân biệt hoa thường
assert.equal(bookKey('Đắc Nhân Tâm', 'Dale'), bookKey('dac nhan tam', 'DALE'));

// bookUpdatePatch: cập nhật thông tin + bìa theo file; file không có link bản gốc thì không xoá link đang gắn
{
  const { meta } = parseBook('---\ntitle: Sách\ndescription: Mới\ncover: data:image/webp;base64,AAAA\n---\n# Một\nchữ');
  const patch = bookUpdatePatch(meta);
  assert.equal('source_url' in patch, false);
  assert.equal(patch.description, 'Mới');
  assert.equal(patch.cover, 'data:image/webp;base64,AAAA');
  assert.equal(bookUpdatePatch({ ...meta, source_url: 'https://drive.google.com/x' }).source_url, 'https://drive.google.com/x');
  assert.equal('review' in patch, false); // cập nhật theo file sách không đụng review nhập ở trang sách
}

// parseReview: file kiểu bài Knowledge → review (bỏ mục Bài liên quan) + link audio; Markdown trơn cũng được
{
  const audio = 'https://drive.google.com/file/d/abc123/view?usp=drivesdk';
  const file = [
    '---', 'title: Bài review', 'topic: Tâm lý & Con người', 'tags: [tam-ly, doc-sach]', `audio: ${audio}`, 'notes: Ý chính', '---',
    '- **Dùng khi:** muốn hiểu mình', '', '> **Tóm tắt:**', '> - Một', '', '---', '',
    '## Câu chuyện', 'Đoạn kể.', '', '### Ý nhỏ', 'Chữ.', '', '## Câu hỏi suy ngẫm', '- Hỏi?', '',
    '## Bài liên quan', '[[Bài A]]', '', '[[Bài B]]', '',
  ].join('\r\n');
  const r = parseReview(file);
  assert.equal(r.review_audio, audio);
  assert.ok(r.review.startsWith('- **Dùng khi:** muốn hiểu mình'));
  assert.ok(r.review.endsWith('## Câu hỏi suy ngẫm\n- Hỏi?'));
  assert.ok(!r.review.includes('[[') && !r.review.includes('\r') && !/^title:/m.test(r.review));

  // Bài liên quan ở giữa: chỉ bỏ tới tên ## kế tiếp (### bên trong cũng bỏ); không phân biệt hoa thường
  const mid = parseReview('Mở\n\n## BÀI LIÊN QUAN\n[[X]]\n### Phụ\n[[Y]]\n\n## Kết\nHết');
  assert.deepEqual(mid, { review: 'Mở\n\n## Kết\nHết', review_audio: null, notes: [] });

  assert.deepEqual(parseReview('Chỉ có chữ.'), { review: 'Chỉ có chữ.', review_audio: null, notes: [] });
  // notes: (hoặc note: một câu) → Ghi chép, không lẫn vào review
  const withNotes = parseReview('---\nnotes:\n  - "Câu một."\n  - "Câu hai."\n---\n\nThân review.');
  assert.deepEqual(withNotes, { review: 'Thân review.', review_audio: null, notes: ['Câu một.', 'Câu hai.'] });
  assert.deepEqual(parseReview('---\nnote: Một câu\n---\nChữ').notes, ['Một câu']);
  assert.ok(parseReview('---\naudio: drive.google.com/x\n---\nChữ').error);
  assert.ok(parseReview('---\ntitle: Rỗng\n---\n\n## Bài liên quan\n[[A]]').error);
  assert.ok(parseReview('a'.repeat(BOOK_LIMITS.review + 1)).error);
}

// reviewMarkdown: ngược parseReview, đọc lại ra đúng review + audio (round-trip)
{
  const withAudio = { review: 'Chữ review.\n\nĐoạn hai.', review_audio: 'https://drive.google.com/file/d/x/view' };
  assert.deepEqual(parseReview(reviewMarkdown(withAudio)), { ...withAudio, notes: [] });
  const noAudio = { review: 'Chỉ có chữ.', review_audio: null };
  assert.deepEqual(parseReview(reviewMarkdown(noAudio)), { ...noAudio, notes: [] });
}

// shelfOf: suy ra từ thời điểm
assert.equal(shelfOf({ finished_at: '2026-12-01', last_read_at: '2026-12-01' }), 'done');
assert.equal(shelfOf({ finished_at: null, last_read_at: '2026-12-01' }), 'reading');
assert.equal(shelfOf({ finished_at: null, last_read_at: null }), 'unread');

// filterBooks: không dấu, nhiều từ, tìm cả tác giả / người dịch
{
  const books = [
    { id: 1, title: 'Tư duy nhanh và chậm', author: 'Daniel Kahneman' },
    { id: 2, title: 'Nhà giả kim', author: 'Paulo Coelho', translator: 'Lê Chu Cầu' },
  ];
  assert.deepEqual(filterBooks(books, 'tu duy').map(b => b.id), [1]);
  assert.deepEqual(filterBooks(books, 'kahneman cham').map(b => b.id), [1]);
  assert.deepEqual(filterBooks(books, 'chu cau').map(b => b.id), [2]);
  assert.equal(filterBooks(books, '  ').length, 2);
}

// sortBooks
{
  const books = [
    { id: 'a', title: 'Ă', created_at: '2026-12-01T00:00:00Z', last_read_at: null },
    { id: 'b', title: 'B', created_at: '2026-12-03T00:00:00Z', last_read_at: '2026-12-05T00:00:00Z' },
    { id: 'c', title: 'A', created_at: '2026-12-02T00:00:00Z', last_read_at: '2026-12-10T00:00:00Z' },
  ];
  assert.deepEqual(sortBooks(books, 'recent').map(b => b.id), ['c', 'b', 'a']);
  assert.deepEqual(sortBooks(books, 'added').map(b => b.id), ['b', 'c', 'a']);
  assert.deepEqual(sortBooks(books, 'title').map(b => b.id), ['c', 'a', 'b'], 'A < Ă < B theo tiếng Việt');
  assert.equal(books[0].id, 'a', 'không sửa mảng gốc');
}

// Tiến độ theo số chữ; locateProgress là phép ngược
{
  const toc = [{ word_count: 100 }, { word_count: 0 }, { word_count: 300 }];
  assert.equal(bookProgress(toc, 0, 0), 0);
  assert.equal(bookProgress(toc, 2, 1), 1);
  assert.equal(bookProgress(toc, 2, 0), 101 / 401, 'trang Phần trống nặng 1');
  assert.equal(bookProgress([], 0, 0.5), 0);
  assert.deepEqual(locateProgress(toc, 0), { chapter: 0, ratio: 0 });
  assert.deepEqual(locateProgress(toc, 1), { chapter: 2, ratio: 1 });
  const mid = locateProgress(toc, bookProgress(toc, 2, 0.5));
  assert.equal(mid.chapter, 2);
  assert.ok(Math.abs(mid.ratio - 0.5) < 1e-9);
}

// Thời gian đọc
assert.equal(minutesFor(2300), 10);
assert.equal(formatMinutes(0), 'dưới 1 phút');
assert.equal(formatMinutes(45), '45 phút');
assert.equal(formatMinutes(120), '2 giờ');
assert.equal(formatMinutes(135), '2 giờ 15 phút');

// splitChapterTitle: tách nhãn "Chương / Phần n" khỏi tên chương
assert.deepEqual(splitChapterTitle('Chương 1: Đọc chậm lại'), { label: 'Chương 1', title: 'Đọc chậm lại' });
assert.deepEqual(splitChapterTitle('CHƯƠNG IV - Kẻ cuồng bom'), { label: 'CHƯƠNG IV', title: 'Kẻ cuồng bom' });
assert.deepEqual(splitChapterTitle('Phần 2. Kỹ năng lập hồ sơ'), { label: 'Phần 2', title: 'Kỹ năng lập hồ sơ' });
assert.deepEqual(splitChapterTitle('Chapter 3 — The Mind'), { label: 'Chapter 3', title: 'The Mind' });
assert.deepEqual(splitChapterTitle('Lời nói đầu'), { label: '', title: 'Lời nói đầu' });
assert.deepEqual(splitChapterTitle('Chương 5'), { label: '', title: 'Chương 5' }, 'không có tên thì giữ nguyên');

// guessLang
assert.equal(guessLang('The quick brown fox jumps over the lazy dog. '.repeat(10)), 'en');
assert.equal(guessLang('Người ta thường nói rằng đọc sách là cách đi xa nhất. '.repeat(10)), 'vi');
assert.equal(guessLang('Short'), 'vi', 'quá ít chữ thì giữ mặc định');

// bookQuote: đoạn bôi đen → câu chính một dòng (ô tiêu đề Knowledge bỏ xuống dòng), nguồn bỏ phần trống
assert.deepEqual(
  bookQuote('  Đọc chậm\n\nđể   hiểu.\n', { title: 'Sách  hay', author: ' Tác giả ' }, 'Chương 2: Đọc chậm'),
  { title: 'Đọc chậm để hiểu.', body: '— *Sách hay* · Tác giả · Chương 2: Đọc chậm' },
);
assert.equal(bookQuote('Câu', { title: 'Sách', author: null }, '').body, '— *Sách*', 'không tác giả, chương Mở đầu');

// chunkBySize: gom theo kích thước, chương to đi một mình
{
  const c = (n, size) => ({ title: '', body: 'x'.repeat(size), n });
  const parts = chunkBySize([c(0, 40), c(1, 40), c(2, 150), c(3, 10)], 100);
  assert.deepEqual(parts.map(p => p.map(x => x.n)), [[0, 1], [2], [3]]);
}

// Trang: màn cuối, khôi phục theo tỉ lệ
assert.equal(lastStart(1, 2), 0);
assert.equal(lastStart(5, 2), 4);
assert.equal(lastStart(6, 2), 4);
assert.equal(lastStart(6, 1), 5);
assert.equal(pageFromRatio(0.5, 10, 2), 4);
assert.equal(pageFromRatio(0.5, 10, 1), 5);
assert.equal(pageFromRatio(1, 10, 2), 8, 'không vượt màn cuối');
assert.equal(pageFromRatio(0.7, 10, 1), 7, 'không lệch vì sai số dấu phẩy động');

// stepView: lật trong chương, qua chương, bìa trước / bìa sau, chương trước chưa dàn trang
{
  const counts = { 0: 3, 1: 4 };
  const pagesOf = c => counts[c] ?? null;
  assert.deepEqual(stepView({ c: 0, p: 0 }, 1, pagesOf, 2, 3), { c: 0, p: 2 });
  assert.deepEqual(stepView({ c: 0, p: 2 }, 1, pagesOf, 2, 3), { c: 1, p: 0 });
  assert.deepEqual(stepView({ c: 1, p: 0 }, -1, pagesOf, 2, 3), { c: 0, p: 2 });
  assert.deepEqual(stepView({ c: 2, p: 0 }, -1, pagesOf, 2, 3), { c: 1, p: 2 });
  assert.deepEqual(stepView({ c: 0, p: 0 }, -1, pagesOf, 2, 3), { c: -1, p: 0 }, 'trang đầu → bìa trước');
  assert.deepEqual(stepView({ c: 2, p: 0 }, 1, () => 1, 1, 3), { c: 3, p: 0 }, 'màn cuối → bìa sau');
  assert.deepEqual(stepView({ c: -1, p: 0 }, 1, pagesOf, 2, 3), { c: 0, p: 0 }, 'mở bìa trước');
  assert.deepEqual(stepView({ c: -1, p: 0 }, -1, pagesOf, 2, 3), null);
  assert.deepEqual(stepView({ c: 3, p: 0 }, 1, () => 5, 2, 3), null, 'bìa sau là hết sách, pagesOf trả gì cũng vậy');
  assert.deepEqual(stepView({ c: 3, p: 0 }, -1, () => 5, 2, 3), { c: 2, p: 4 }, 'bìa sau → màn cuối chương cuối');
  assert.deepEqual(stepView({ c: 3, p: 0 }, -1, pagesOf, 2, 3), { c: 2, p: -1 }, 'chương cuối chưa dàn trang');
  assert.deepEqual(stepView({ c: 3, p: 0 }, -1, pagesOf, 1, 4), { c: 2, p: -1 });
}

console.log('bookUtils tests passed');
