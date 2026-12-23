# Tủ sách (Books) Library & Reader
> Two-table book store, data-URL images, one hidden render per chapter shared by flip + scroll views

Data: `src/hooks/useBooks.js:useBooks()` (L15) — list without bodies (`LIST_COLUMNS` L11); `loadToc` / `loadChapter` fetch on demand; `addBook` sends chapters in batches ≤ `SEND_CHARS` (L13)
- No status column: `src/utils/bookUtils.js:shelfOf` (`finished_at` → done, `last_read_at` → reading)
- Position = `pos_chapter` + `pos_ratio`, overall `progress` from `bookProgress`; `locateProgress` maps the scrubber back
- `.md` book format is documented at the top of `src/utils/bookUtils.js` (`parseBook`); tests `src/__tests__/core/bookUtils.test.js`

Routing: `src/pages/BooksPage.jsx:BooksPage()` (L23) serves `/books`, `/books/:bookId`, `/books/:bookId/read` (same element → state kept); `getToc` (L37) caches the toc promise per book; `?continue=1` = PWA shortcut

Reader: `src/components/books/BookReader.jsx:BookReader()` (L191)
- `ChapterSource` (L68) renders react-markdown once, waits `img.decode()`, writes natural width/height, hands HTML to both views via `onHtml`
- `withBlobImages` (L52) turns base64 data URLs into blob URLs; `urlTransform` (L27) lets `blob:` through for `src` only
- `ensure` (L250) loads a chapter + guesses lang once; `onMove` (L293) debounced save + auto `finished_at`; `onContentClick` (L315) image zoom / footnotes
- Quote → Knowledge: `readSelection` (L151) text + visible lines of the selection (spread: end point remapped into the left page's copy — both pages hold the whole chapter html); `selectionchange` effect (L354) debounced 180ms, never hides at once on collapse (phone tap on the button may clear the selection first); `saveQuote` (L430) → `useCollections().addItem` type `quote` with `bookUtils.js:bookQuote` (L217)

Flip view: `src/components/books/BookFlipView.jsx` — `geometry` (L15) spread/single/phone; CSS multicol pages measured by `Measure` (L34); `commit` (L118) page-turn; `pageAt` (L248) loading / error / blank states
- Selection: only `.bk-pg__body` is `user-select: text`; `onPointerDown` (L175) marks mouse-on-text (drag / edge click select, no leaf, no turn; `release` L207) + "had selection" (tap only dismisses); effect at L103 clears the selection when a flip starts / page changes
Scroll view: `src/components/books/BookScrollView.jsx:BookScrollView()` (L8) one chapter at a time, ratio = scrollTop / scrollHeight

Extractor (local only, `npm run book:extract -- "<pdf|folder>" [--out dir] [--only text]`): `scripts/books/extract.js:main()` (L1024)
- `extractBook` (L872) samples 16 pages via `readPageLight` (L989) → cover-only for no text layer / garbled text (incl. diacritic-less OCR) / TCVN3 (`.Vn*`) and VNI fonts (no table yet); then `readPage` (L278) per page (spans → lines, images via `getObj` L144 which waits for pdfjs to send the decoded image, `findFigures` L246 vector tables rendered + cropped)
- Hidden OCR layer over page scans (`ctx.ocrText`) is used when not garbled: per-word sizes / baselines are noisy, so `readPage` sets sizes < 1.6× the page median to the median, `groupLines` (L231) widens tolerance 0.42 → 0.55, `stripRunning` treats all lines as small + drops first / last lines matching a numbered running header fuzzily; full-page images skipped (plates lost)
- `stripRunning` (L367) drops headers / footers / watermarks / printed TOC + vnthuquan chapter preamble (title / author / "Dịch giả:"), marks the next line `brk`
- chapters: `outlineMarks` (L480) from the PDF outline, else `detectMarks` (L516) ("Chương n", brk lines, size tiers; repeated part labels once); a mark = open chapter's title + "(tt)" or + page number continues it; `chapterMd` (L773) → Markdown; `infoPage` (L807) skips "thông tin ebook" pages
- Per-font text fixes via `textOf` (L109): `fixGlyphs` (L99) vnthuquan fonts with broken ToUnicode (Cyrillic look-alikes; regular font also swaps à→Ơ, â→ơ, decided per font); `fromAvn` (L107) `AVn*` fonts (AVnPalatino2 / AVnGiovanni / AVnSwiss, e.g. Hạt giống tâm hồn): composite Latin-1 encoding, letters with mũ / râu, đ and toned i are one char, tone marks separate chars after the vowel (3 position sets) → combining marks + NFC. Glyph table made by drawing `font.data` glyphs via `toFontChar`
- Output `<pdf dir>/da-tach/<name>.md`; overrides in `da-tach/books-meta.json` ({ "<file>.pdf": { title, author, translator, publisher, description, source_url, cover, skip } }; `cover` = image file path relative to da-tach → `coverFile`, else PDF page 1/2 with a big image → `coverOf`); each file is re-checked with the app's `parseBook`
- Known limits: same-size endnotes stay inline with superscript numbers; acronyms in ALL-CAPS titles become lowercase; scans without a text layer stay cover-only (OCR not added)

Gotchas: `.bk-page` must not create a stacking context (GenericModal renders inside); fonts gate needs Vietnamese sample text in `document.fonts.load`; reduce motion via `useTheme().reduceMotion` only

Updated: 2026-12-23
