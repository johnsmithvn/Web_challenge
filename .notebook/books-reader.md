# Tủ sách (Books) Library & Reader
> Two-table book store, data-URL images, one hidden render per chapter shared by flip + scroll views

Data: `src/hooks/useBooks.js:useBooks()` (L15) — list without bodies (`LIST_COLUMNS` L11); `loadToc` / `loadChapter` fetch on demand; `addBook` sends chapters in batches ≤ `SEND_CHARS` (L13)
- No status column: `src/utils/bookUtils.js:shelfOf` (`finished_at` → done, `last_read_at` → reading)
- Position = `pos_chapter` + `pos_ratio`, overall `progress` from `bookProgress`; `locateProgress` maps the scrubber back
- `.md` book format is documented at the top of `src/utils/bookUtils.js` (`parseBook`); tests `src/__tests__/core/bookUtils.test.js`

Routing: `src/pages/BooksPage.jsx:BooksPage()` (L23) serves `/books`, `/books/:bookId`, `/books/:bookId/read` (same element → state kept); `getToc` (L37) caches the toc promise per book; `?continue=1` = PWA shortcut

Reader: `src/components/books/BookReader.jsx:BookReader()` (L143)
- `ChapterSource` (L65) renders react-markdown once, waits `img.decode()`, writes natural width/height, hands HTML to both views via `onHtml`
- `withBlobImages` (L49) turns base64 data URLs into blob URLs; `urlTransform` (L24) lets `blob:` through for `src` only
- `ensure` (L200) loads a chapter + guesses lang once; `onMove` (L243) debounced save + auto `finished_at`; `onContentClick` (L265) image zoom / footnotes

Flip view: `src/components/books/BookFlipView.jsx` — `geometry` (L15) spread/single/phone; CSS multicol pages measured by `Measure` (L34); `commit` (L114) page-turn; `pageAt` (L238) loading / error / blank states
Scroll view: `src/components/books/BookScrollView.jsx:BookScrollView()` (L8) one chapter at a time, ratio = scrollTop / scrollHeight

Extractor (local only, `npm run book:extract -- "<pdf|folder>" [--out dir] [--only text]`): `scripts/books/extract.js:main()` (L1002)
- `extractBook` (L850) samples 16 pages via `readPageLight` (L967) → cover-only for no text layer / page scans with hidden OCR text / garbled text / TCVN3-VNI fonts; then `readPage` (L267) per page (spans → lines, images, `findFigures` L235 vector tables rendered + cropped)
- `stripRunning` (L352) drops headers / footers / watermarks / printed TOC + vnthuquan chapter preamble (title / author / "Dịch giả:"), marks the next line `brk`
- chapters: `outlineMarks` (L458) from the PDF outline, else `detectMarks` (L494) ("Chương n", brk lines, size tiers; repeated part labels once); `chapterMd` (L751) → Markdown; `infoPage` (L785) skips "thông tin ebook" pages
- `fixGlyphs` (L99): vnthuquan fonts with broken ToUnicode (Cyrillic look-alikes; regular font also swaps à→Ơ, â→ơ, decided per font)
- Output `<pdf dir>/da-tach/<name>.md`; overrides in `da-tach/books-meta.json` ({ "<file>.pdf": { title, author, translator, publisher, description, source_url, skip } }); each file is re-checked with the app's `parseBook`
- Known limits: same-size endnotes stay inline with superscript numbers; acronyms in ALL-CAPS titles become lowercase

Gotchas: `.bk-page` must not create a stacking context (GenericModal renders inside); fonts gate needs Vietnamese sample text in `document.fonts.load`; reduce motion via `useTheme().reduceMotion` only

Updated: 2026-12-23
