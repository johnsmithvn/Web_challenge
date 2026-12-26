# Knowledge & Google Drive Media Proxy
> 500-item fetch cap, max 8 topics, batch .md import, and Drive Range streaming

Entry: `src/hooks/useCollections.js:useCollections()` (L18-50), `src/utils/kbImportUtils.js` (L1-35)
- `fetchItems` queries `collections` + `collection_tags` + `task_collections` + `collection_notes` ordered desc `.limit(500)` (`src/hooks/useCollections.js` L34-39)
- `useCollectionTopics.js:MAX_TOPICS = 8` enforced in UI and DB trigger (`docs/DATABASE.md` L61)
- Pure helpers: `src/utils/kbDeriveUtils.js` (filter/group/contentKind/wiki-links/resurface) + `src/utils/kbImportUtils.js` (`.md` YAML frontmatter parser)
- Search options: `kbDeriveUtils.js:SEARCH_FIELDS` / `foldExact` + `filterArticles({ searchIn, match })`; state + `vl_kb_search` in `CollectPage.jsx` (`readSearchOpts`, `changeSearchOpts`); row `.kb-list-toolbar--search` in `KBListView.jsx` (only while typing non-`#` query). `KBFireView` calls `filterArticles` without them
- Tiếp lửa: `src/pages/CollectPage.jsx` splits `library` / `reminders` (type `'quote'`) once (L160-166) — library views, tags, counts and `allArticles` use `library`; `KBImportModal` keeps all `items` for duplicate matching. `src/components/kb/KBFireView.jsx` plays audio through `MediaPreview` like the reader (Drive iframe when `/api/stream` is not configured; no autoplay / auto-advance); helpers `MOODS`…`nextInLoop` in `kbDeriveUtils.js` (L665-695)

Media upload & stream:
- `api/upload.js`: verifies Supabase JWT via `api/_lib/verifyAuth.js:verifyAuth()`, uploads multipart into `DRIVE_FOLDER_ID`
- `api/stream.js:handler()` (L139-255): `?meta=1` returns `{ mimeType, streamable }` (`L167-172`); file bytes check `isFileAuthorized()` (`DRIVE_FOLDER_ID` scope) then proxy Range 206 (`L174-248`)
- `api/_lib/driveToken.js:getDriveToken()` (L28-58): signs SA JWT for `DRIVE_SCOPE_RW` or `DRIVE_SCOPE_RO`, cached 3500s

Updated: 2026-12-26
