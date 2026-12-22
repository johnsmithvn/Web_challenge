/**
 * kbImportUtils.test.js — Self-check for Knowledge Markdown bulk-import utilities.
 *
 * Run: node src/__tests__/core/kbImportUtils.test.js
 */
import assert from 'node:assert/strict';
import {
  normalizeMatchKey,
  toSlugKey,
  parseFrontMatter,
  parseMarkdownImport,
  matchTopicByName,
  prepareImportItems,
  duplicateUpdate,
  parseBulkLinkRows,
  matchBulkLinksToArticles,
  articleToMarkdown,
  buildKnowledgeBackupEntries,
  buildStoreZipBytes,
} from '../../utils/kbImportUtils.js';

const TOPICS = [
  { id: 't1', name: 'Công nghệ & AI' },
  { id: 't2', name: 'Tâm lý & Con người' },
  { id: 't3', name: 'Ngôn ngữ & Giao tiếp' },
];

/* ── normalizeMatchKey ─────────────────────────────────────── */
{
  const nfd = 'Co\u0302ng nghe\u0323̂ & AI'.normalize('NFD');
  const nfc = 'Công nghệ & AI'.normalize('NFC');
  assert.equal(normalizeMatchKey(`  ${nfd}  `), normalizeMatchKey(nfc));
  assert.equal(normalizeMatchKey('A   B'), 'a b');
  console.log('normalizeMatchKey: OK');
}

/* ── parseFrontMatter ──────────────────────────────────────── */
{
  // BOM + CRLF + scalar + inline array + quoted string
  const raw = '\uFEFF---\r\ntitle: "Bài học: Deep Work"\r\ntopic: Học tập\r\ntags: [productivity, #Focus, focus]\r\ntype: quote\r\n---\r\n\r\nNội dung chính ở đây.';
  const { data, body } = parseFrontMatter(raw);
  assert.equal(data.title, 'Bài học: Deep Work');
  assert.equal(data.topic, 'Học tập');
  assert.deepEqual(data.tags, ['productivity', '#Focus', 'focus']);
  assert.equal(data.type, 'quote');
  assert.equal(body.trim(), 'Nội dung chính ở đây.');

  // Multi-line YAML list & multiline note
  const raw2 = `---
title: Ghi chú họp
tags:
  - ai
  - "web dev"
note: |
  Ý 1 quan trọng
  Ý 2 cần nhớ
---
Thân bài [[Bài liên quan]]`;
  const r2 = parseFrontMatter(raw2);
  assert.deepEqual(r2.data.tags, ['ai', 'web dev']);
  assert.equal(r2.data.note, 'Ý 1 quan trọng\nÝ 2 cần nhớ');
  assert.equal(r2.body, 'Thân bài [[Bài liên quan]]');

  // File without front matter
  const raw3 = '# Chỉ có tiêu đề markdown\n\nĐoạn văn';
  const r3 = parseFrontMatter(raw3);
  assert.deepEqual(r3.data, {});
  assert.equal(r3.body, raw3);

  console.log('parseFrontMatter: OK');
}

/* ── parseMarkdownImport ───────────────────────────────────── */
{
  // Priority: audio HTTP URL wins over url; tags normalized lowercase + deduped; wikiLinks & plain text computed
  const md = `---
title: Shadowing Practice
topic: ngôn ngữ & giao tiếp
tags: English, #listening, english
url: https://example.com/article
audio: https://drive.google.com/file/d/abc123/view
note: Nghe 2 lần mỗi sáng
type: note
---

## Bước 1
Luyện cùng [[Kỹ thuật Pomodoro]] và **[[Ghi chú nhanh]]**.`;

  const parsed = parseMarkdownImport(md, 'shadowing.md');
  assert.equal(parsed.title, 'Shadowing Practice');
  assert.equal(parsed.url, 'https://drive.google.com/file/d/abc123/view');
  assert.equal(parsed.sourceUrl, 'https://example.com/article');
  assert.equal(parsed.localAudioRef, '');
  assert.deepEqual(parsed.tags, ['english', 'listening']);
  assert.deepEqual(parsed.notes, ['Nghe 2 lần mỗi sáng']);
  assert.equal(parsed.type, 'note');
  assert.deepEqual(parsed.wikiLinks, ['Kỹ thuật Pomodoro', 'Ghi chú nhanh']);
  assert.ok(parsed.word_count > 0);

  // Local .mp3 filename in `audio` (not an HTTP URL) is flagged as localAudioRef and falls back to `url`
  const mdLocalAudio = `---
title: Podcast tập 1
url: https://youtube.com/watch?v=dQw4w9WgXcQ
audio: tap-1.mp3
---
Tóm tắt tập 1.`;
  const parsedLocal = parseMarkdownImport(mdLocalAudio, 'tap-1.md');
  assert.equal(parsedLocal.url, 'https://youtube.com/watch?v=dQw4w9WgXcQ');
  assert.equal(parsedLocal.localAudioRef, 'tap-1.mp3');

  // Missing title falls back to filename without extension
  const noFront = 'Nội dung bài viết không có YAML.';
  const parsedFallback = parseMarkdownImport(noFront, 'Ghi chú từ Obsidian.markdown');
  assert.equal(parsedFallback.title, 'Ghi chú từ Obsidian');
  assert.equal(parsedFallback.type, 'note');
  assert.deepEqual(parsedFallback.tags, []);
  assert.deepEqual(parsedFallback.notes, []);

  console.log('parseMarkdownImport: OK');
}

/* ── matchTopicByName & prepareImportItems ─────────────────── */
{
  assert.equal(matchTopicByName('  công   nghệ & ai ', TOPICS), 't1');
  assert.equal(matchTopicByName('Chủ đề lạ', TOPICS), null);
  assert.equal(matchTopicByName('', TOPICS), null);

  const existing = [{ id: 'a1', title: 'Shadowing Practice', url: 'https://drive.google.com/file/d/old1/view' }];
  const items = prepareImportItems([
    parseMarkdownImport('---\ntitle: shadowing practice\ntopic: Tâm lý & Con người\n---\nBody 1', 'f1.md'),
    parseMarkdownImport('---\ntitle: Bài hoàn toàn mới\ntopic: Chủ đề chưa tạo\n---\nBody 2', 'f2.md'),
  ], existing, TOPICS);

  assert.equal(items[0].isDuplicate, true);
  assert.equal(items[0].existingId, 'a1');
  assert.equal(items[0].existingUrl, 'https://drive.google.com/file/d/old1/view');
  assert.equal(items[0].selected, false); // Default unchecked when duplicate
  assert.equal(items[0].topic_id, 't2');
  assert.equal(items[0].topicUnmatched, false);

  assert.equal(items[1].isDuplicate, false);
  assert.equal(items[1].existingId, null);
  assert.equal(items[1].selected, true);
  assert.equal(items[1].topic_id, null); // Unmatched -> Chưa xếp
  assert.equal(items[1].topicUnmatched, true);

  console.log('matchTopicByName & prepareImportItems: OK');
}

/* ── duplicateUpdate ("Cập nhật bài trùng") ───────────────── */
{
  const existing = {
    id: 'a1', url: 'https://drive.google.com/file/d/old1/view', topic_id: 't9',
    _tags: [{ id: 'g1', name: 'dong-luc' }, { id: 'g2', name: '#Bo-Cuoc' }],
  };

  // File chỉ ghi tên mp3 trên máy + không có chủ đề: giữ link audio và chủ đề đang có
  const local = parseMarkdownImport('---\ntitle: A\ntype: quote\naudio: a-01.mp3\ntags: [bo-cuoc, tu-ti, dong-luc]\n---\nThân mới', 'a.md');
  const { patch, addTags } = duplicateUpdate(local, existing);
  assert.equal(patch.body, 'Thân mới');
  assert.equal(patch.type, 'quote');
  assert.equal(patch.content_format, 'markdown');
  assert.equal('url' in patch, false, 'không xoá link audio đang có');
  assert.equal('topic_id' in patch, false, 'không xoá chủ đề đang có');
  assert.deepEqual(addTags, ['tu-ti'], 'chỉ thêm thẻ còn thiếu (so tên bỏ #, không phân biệt hoa thường)');

  // File có link http + chủ đề: ghi đè
  const withLink = { ...local, url: 'https://drive.google.com/file/d/new2/view', topic_id: 't1' };
  const updated = duplicateUpdate(withLink, existing).patch;
  assert.equal(updated.url, 'https://drive.google.com/file/d/new2/view');
  assert.equal(updated.topic_id, 't1');

  // Không tìm thấy bài cũ: thêm đủ thẻ của file
  assert.deepEqual(duplicateUpdate(local, null).addTags, ['bo-cuoc', 'tu-ti', 'dong-luc']);
  console.log('duplicateUpdate: OK');
}

/* ── toSlugKey, parseBulkLinkRows & matchBulkLinksToArticles ─ */
{
  assert.equal(toSlugKey('Đừng Tự Làm Suy Yếu Mình.mp3'), 'dung-tu-lam-suy-yeu-minh');
  assert.equal(toSlugKey('5-meo-tam-ly-hoc.md'), '5-meo-tam-ly-hoc');

  const rawSheet = [
    'Ten file\tLink',
    '5-meo-tam-ly-hoc.mp3\thttps://drive.google.com/file/d/1ABC/view?usp=drivesdk',
    'dung-tu-lam-suy-yeu-minh.mp3,https://drive.google.com/file/d/2DEF/view',
    'already-linked.mp3 | https://drive.google.com/file/d/SAME/view',
    'unrelated-random-clip.mp3\thttps://drive.google.com/file/d/9XYZ/view',
    'invalid line without url',
  ].join('\n');

  const rows = parseBulkLinkRows(rawSheet);
  assert.equal(rows.length, 4);
  assert.equal(rows[0].slugKey, '5-meo-tam-ly-hoc');
  assert.equal(rows[1].url, 'https://drive.google.com/file/d/2DEF/view');

  const articles = [
    { id: 'art-1', title: '5 mẹo tâm lý học khiến người khác quý mến', url: '' },
    { id: 'art-2', title: 'Đừng Tự Làm Suy Yếu Mình: 4 Cái Bẫy', url: 'https://drive.google.com/file/d/OLD/view' },
    { id: 'art-3', title: 'Already Linked', url: 'https://drive.google.com/file/d/SAME/view' },
  ];

  const matched = matchBulkLinksToArticles(rows, articles);
  assert.equal(matched[0].targetId, 'art-1'); // Prefix match
  assert.equal(matched[0].selected, true);
  assert.equal(matched[1].targetId, 'art-2'); // Prefix match with diacritics
  assert.equal(matched[1].selected, true);
  assert.equal(matched[2].targetId, 'art-3');
  assert.equal(matched[2].alreadySameUrl, true);
  assert.equal(matched[2].selected, false); // Already same URL -> unchecked
  assert.equal(matched[3].targetId, '');
  assert.equal(matched[3].matchKind, 'none');
  assert.equal(matched[3].selected, false);

  console.log('parseBulkLinkRows & matchBulkLinksToArticles: OK');
}

/* ── Backup Export & ZIP round-trip ────────────────────────── */
{
  const articles = [
    {
      id: 'id-1',
      title: 'Cách nhớ 3 bước: "Hồi hải mã"',
      topic_id: 't2',
      type: 'note',
      content_format: 'markdown',
      url: 'https://drive.google.com/file/d/1ABC/view',
      body: 'Nội dung chi tiết [[Bài khác]].',
      _tags: [{ name: 'tu-duy' }, { name: 'nang-suat' }],
      _notes: [{ content: 'Công thức 2 tối + 3 sáng' }],
    },
    {
      id: 'id-2',
      title: 'Cách nhớ 3 bước: "Hồi hải mã"', // Intentional title collision
      topic_id: null,
      type: 'quote',
      content_format: 'tiptap',
      url: 'https://example.com/post',
      body_text: 'Trích dẫn hay.',
      _tags: [],
      _notes: [],
    },
  ];

  const entries = buildKnowledgeBackupEntries(articles, TOPICS);
  assert.equal(entries.length, 3);
  assert.equal(entries[0].name, 'cach-nho-3-buoc-hoi-hai-ma.md');
  assert.equal(entries[1].name, 'cach-nho-3-buoc-hoi-hai-ma-2.md');
  assert.equal(entries[2].name, 'drive-audio-map.csv');
  assert.ok(entries[2].content.startsWith('\uFEFFSlug,Title,Topic,URL'));

  // Round-trip exported Markdown back through parseMarkdownImport
  const reparsed = parseMarkdownImport(entries[0].content, entries[0].name);
  assert.equal(reparsed.title, 'Cách nhớ 3 bước: "Hồi hải mã"');
  assert.equal(reparsed.topicName, 'Tâm lý & Con người');
  assert.deepEqual(reparsed.tags, ['tu-duy', 'nang-suat']);
  assert.equal(reparsed.url, 'https://drive.google.com/file/d/1ABC/view');
  assert.deepEqual(reparsed.notes, ['Công thức 2 tối + 3 sáng']);
  assert.equal(reparsed.body, 'Nội dung chi tiết [[Bài khác]].');

  // Direct articleToMarkdown quote check
  const quoteMd = articleToMarkdown(articles[1], new Map());
  const reparsedQuote = parseMarkdownImport(quoteMd, 'q.md');
  assert.equal(reparsedQuote.type, 'quote');
  assert.equal(reparsedQuote.sourceUrl, 'https://example.com/post');

  // ZIP binary structure check (Local Header + EOCD count)
  const zipBytes = buildStoreZipBytes(entries);
  const view = new DataView(zipBytes.buffer);
  assert.equal(view.getUint32(0, true), 0x04034B50); // Local file header signature
  const eocdOffset = zipBytes.length - 22;
  assert.equal(view.getUint32(eocdOffset, true), 0x06054B50); // EOCD signature
  assert.equal(view.getUint16(eocdOffset + 8, true), 3); // 3 files in archive

  console.log('Backup Export & ZIP round-trip: OK');
}
