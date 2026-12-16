/**
 * kbImportUtils.test.js — Self-check for Knowledge Markdown bulk-import utilities.
 *
 * Run: node src/__tests__/core/kbImportUtils.test.js
 */
import assert from 'node:assert/strict';
import {
  normalizeMatchKey,
  parseFrontMatter,
  parseMarkdownImport,
  matchTopicByName,
  prepareImportItems,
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

  const existing = [{ id: 'a1', title: 'Shadowing Practice' }];
  const items = prepareImportItems([
    parseMarkdownImport('---\ntitle: shadowing practice\ntopic: Tâm lý & Con người\n---\nBody 1', 'f1.md'),
    parseMarkdownImport('---\ntitle: Bài hoàn toàn mới\ntopic: Chủ đề chưa tạo\n---\nBody 2', 'f2.md'),
  ], existing, TOPICS);

  assert.equal(items[0].isDuplicate, true);
  assert.equal(items[0].selected, false); // Default unchecked when duplicate
  assert.equal(items[0].topic_id, 't2');
  assert.equal(items[0].topicUnmatched, false);

  assert.equal(items[1].isDuplicate, false);
  assert.equal(items[1].selected, true);
  assert.equal(items[1].topic_id, null); // Unmatched -> Chưa xếp
  assert.equal(items[1].topicUnmatched, true);

  console.log('matchTopicByName & prepareImportItems: OK');
}
