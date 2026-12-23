# Tủ sách (Books) Library & Reader
> Two-table book store, data-URL images, one hidden render per chapter shared by flip + scroll views

Data: `src/hooks/useBooks.js:useBooks()` (L32) — list without bodies (`LIST_COLUMNS` L11); `loadToc` / `loadChapter` fetch on demand; `addBook` (L88) and `fillBook` (L127, 0-chapter book gets chapters + count, cleans up sent chapters on error) share `sendChapters` (L16, batches ≤ `SEND_CHARS`)
- No status column: `src/utils/bookUtils.js:shelfOf` (`finished_at` → done, `last_read_at` → reading)
- Position = `pos_chapter` + `pos_ratio`, overall `progress` from `bookProgress`; `locateProgress` maps the scrubber back
- `.md` book format is documented at the top of `src/utils/bookUtils.js` (`parseBook`); tests `src/__tests__/core/bookUtils.test.js`

Routing: `src/pages/BooksPage.jsx:BooksPage()` (L23) serves `/books`, `/books/:bookId`, `/books/:bookId/read` (same element → state kept); `getToc` (L37) caches the toc promise per book; `?continue=1` = PWA shortcut
- Book page stays mounted under the reader overlay; BooksPage passes `<BookNotes>` as `BookDetail` children (bottom of page)

Notes (Ghi chép): `src/components/books/BookNotes.jsx:BookNotes()` = `collections` rows with `book_id` via `useCollections({ bookId })` (`fetchItems` `.eq('book_id')`); every other Knowledge read (`fetchItems` without bookId, `fetchLinkOptions`, `fetchStats`) applies `KB_ROWS` (`book_id.is.null,type.eq.quote`) so book notes never show in /collect, while reader quotes stay Knowledge posts; note delete = confirm + `deleteForever` (no Knowledge trash), quote delete = `moveToTrash`; book delete → `book_id` SET NULL → notes surface in Knowledge Chưa xếp; refetch whenever the reader closes (`reading` false, L46) to pick up quotes saved while reading
- Composer textarea is uncontrolled: `openWrap(el)` (L25) fills the đúc kết template only when empty (no setState in effects); reader end → `onWrapUp` → BooksPage `wrapFor` (L36) → `wrapUp` prop once the reader is closed → focus
- Quotes are delete-only here (edit in Knowledge). `BookMarkdown` (L20) is shared with `BookReview` (card + popup)
- CSS names `.bk-md`, `.bk-compose`, `.bk-memos` / `.bk-memo` — `.bk-note` is the reader's footnote box, don't reuse
- Import of a book already on the shelf (same `bookKey`) → `updateBook(id, bookUtils.js:bookUpdatePatch(meta))` (`BookImportModal` `run`, L62): metadata + cover only, chapters / progress / notes kept, empty `source_url` keeps the Drive link; shelf book with `chapter_count` 0 + file with chapters (`fills`) → `fillBook`

Book page layout: `BookDetail` = full-bleed `.bk-detail__band` (blurred `img.bk-detail__backdrop` of the cover, back button + hero grid inside a `.bk-wrap`) + `.bk-detail__body` (`.bk-wrap`) of `.bk-sec` blocks: BookReview, Mục lục, Quản lý, then `children` (Ghi chép)
Review block: `src/components/books/BookReview.jsx:BookReview()` (L16) = first `.bk-sec` of the body, text = `book.review || book.description`; plain text > `CLIP_CHARS` (400) → 4-line `is-clipped` teaser + "Xem thêm" popup (`GenericModal` `.bk-review-pop`, Esc listener only while open); `review_audio` → `MediaPreview` on top of the popup (Drive → `/api/stream`; its `--kb-*` tokens are mapped to `--bk-*` on `.bk-page` / `.bk-layer`)
- Import: `BookDetail` `importReview` (L64) → `src/utils/bookUtils.js:parseReview` (L144: front matter `audio:`, drops "## Bài liên quan" via `RELATED` L137, ≤ `BOOK_LIMITS.review`) → `updateBook(id, { review, review_audio })`; `removeReview` (L76) confirms then clears both
- Columns `books.review` / `review_audio` (migration `20261223010000_book_review_v6_47_0.sql`) are in `LIST_COLUMNS`; `bookUpdatePatch` never carries them, so re-importing a book file keeps the review

Reader: `src/components/books/BookReader.jsx:BookReader()` (L191)
- `ChapterSource` (L68) renders react-markdown once, waits `img.decode()`, writes natural width/height, hands HTML to both views via `onHtml`
- `withBlobImages` (L52) turns base64 data URLs into blob URLs; `urlTransform` (L27) lets `blob:` through for `src` only
- `ensure` (L250) loads a chapter + guesses lang once; `onMove` (L293) debounced save + auto `finished_at`; `onContentClick` (L315) image zoom / footnotes
- Quote → Knowledge: `readSelection` (L151) text + visible lines of the selection (spread: end point remapped into the left page's copy — both pages hold the whole chapter html); `selectionchange` effect (L354) debounced 180ms, never hides at once on collapse (phone tap on the button may clear the selection first); `saveQuote` (L430) → `useCollections().addItem` type `quote` + `book_id` with `bookUtils.js:bookQuote` (L221); `atEnd` (L418) swaps the bottom-bar status for "Hết sách · Viết đúc kết"

Flip view: `src/components/books/BookFlipView.jsx` — `geometry` (L17) spread/single/phone; CSS multicol pages measured by `Measure` (L36); `commit` (L130) page-turn; `pageAt` (L261) loading / error / blank / cover states
Covers: positions c = -1 (front) / c = toc.length (back), p = 0, in `src/utils/bookUtils.js:stepView()` (L276); BookReader sets `target.cover` when opening at ch0 ratio 0; `coverAt` / `half` / `bookStyle` in BookFlipView slide the closed book ±half a page
- Selection: only `.bk-pg__body` is `user-select: text`; `onPointerDown` (L175) marks mouse-on-text (drag / edge click select, no leaf, no turn; `release` L207) + "had selection" (tap only dismisses); effect at L103 clears the selection when a flip starts / page changes
Scroll view: `src/components/books/BookScrollView.jsx:BookScrollView()` (L8) one chapter at a time, ratio = scrollTop / scrollHeight

Extractor (local only, `npm run book:extract -- "<pdf|folder>" [--out dir] [--only text]`): `scripts/books/extract.js:main()` (L1105)
- `extractBook` (L951) samples 16 pages via `readPageLight` (L1070) → `reason` (no text layer / garbled text incl. diacritic-less OCR / TCVN3 `.Vn*` and VNI fonts) → `ocrPages` (L377); else `readPage` (L303) per page (spans → lines, images via `getObj` L152 which waits for pdfjs to send the decoded image, `findFigures` L271 vector tables rendered + cropped)
- OCR (`ocrPages`): render ×3 (`OCR` const) → PNG → `ocrScheduler` (L366, tesseract.js scheduler, `vie` LSTM from `node_modules/@tesseract.js-data/vie/4.0.0_best_int`, `cacheMethod: 'none'` so no traineddata written to cwd; terminated in `main`'s finally or Node hangs) → one span per Tesseract line (baseline y, `rowAttributes.rowHeight` = size — noisy ±35%, so headings same size as body are invisible; conf < 50 dropped; edge "|", stray 1–2-char punctuation at line edges and misread bullets cleaned) → `linesOf` like the hidden layer; landscape page = photographed spread → the rendered image is cropped in half BEFORE OCR (whole-spread OCR joins lines across the gutter) → two page objects with the same `n` (so `destPos` / cover skip find pages by `n`, not index); no images / figures from scans
- Line `conf` (min over spans, text layer = 100) rides on lines → chapter `conf`; OCR books rename chapters with conf < `OCR.titleConf` (80, decorative fonts) to their readable "Chương n" label or "Phần n" (k-th kept chapter); `ch.renamed` stops `chapterMd` from merging the next (body) line into a label-only title
- Printed TOC page also = ≥ 3 lines ending in dot leaders + page number and ≥ 30% of lines (`stripRunning`, 2-line TOC entries)
- Hidden OCR layer over page scans (`ctx.ocrText`, also set for Tesseract pages) is used when not garbled: per-word sizes / baselines are noisy, so `linesOf` (L240) sets sizes < 1.6× the page median to the median, `groupLines` (L256) widens tolerance 0.42 → 0.55, `stripRunning` treats all lines as small + drops first / last lines matching a numbered running header fuzzily; full-page images skipped (plates lost)
- `stripRunning` (L432) drops headers / footers / watermarks / printed TOC + vnthuquan chapter preamble (title / author / "Dịch giả:"), marks the next line `brk`
- chapters: `outlineMarks` (L546) from the PDF outline, else `detectMarks` (L582) ("Chương n", brk lines, size tiers; repeated part labels once); a mark = open chapter's title + "(tt)" or + page number continues it; `chapterMd` (L839) → Markdown; `infoPage` (L874) skips "thông tin ebook" pages
- Per-font text fixes via `textOf` (L117): `fixGlyphs` (L107) vnthuquan fonts with broken ToUnicode (Cyrillic look-alikes; regular font also swaps à→Ơ, â→ơ, decided per font); `fromAvn` (L115) `AVn*` fonts (AVnPalatino2 / AVnGiovanni / AVnSwiss, e.g. Hạt giống tâm hồn): composite Latin-1 encoding, letters with mũ / râu, đ and toned i are one char, tone marks separate chars after the vowel (3 position sets) → combining marks + NFC. Glyph table made by drawing `font.data` glyphs via `toFontChar`
- Output `<pdf dir>/da-tach/<name>.md`; overrides in `da-tach/books-meta.json` ({ "<file>.pdf": { title, author, translator, publisher, description, source_url, cover, skip } }; `cover` = image file path relative to da-tach → `coverFile`, else PDF page 1/2 with a big image → `coverOf`); each file is re-checked with the app's `parseBook`
- Known limits: same-size endnotes stay inline with superscript numbers; acronyms in ALL-CAPS titles become lowercase; OCR'd scans lose plates / tables and decorative-font chapter titles come out misspelled

Gotchas: `.bk-page` must not create a stacking context (GenericModal renders inside); fonts gate needs Vietnamese sample text in `document.fonts.load`; reduce motion via `useTheme().reduceMotion` only

Updated: 2026-12-23
