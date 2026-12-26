/**
 * kbDeriveUtils.test.js — Self-check for KB pure utilities.
 *
 * Run: node src/__tests__/core/kbDeriveUtils.test.js
 */
import assert from 'node:assert/strict';
import {
  parseWikiLinks,
  toggleWikiLink,
  slugifyVi,
  deriveGraph,
  findBacklinks,
  extractContext,
  filterArticles,
  readTime,
  markdownToPlainText,
  extractHeadings,
  isTiptapBody,
  normalizeVi,
  contentKind,
  sourceKey,
  guessTitle,
  findNeighbors,
  suggestTopic,
  pickResurface,
  MOODS,
  itemMoods,
  hasAudio,
  pickOfDay,
  nextInLoop,
  pushRecent,
  quickSortQueue,
  groupArticles,
  isThemeBreakingColor,
  migrateTiptapDoc,
  suggestByTitle,
} from '../../utils/kbDeriveUtils.js';

const NOW = Date.parse('2026-10-24T12:00:00Z');
const daysAgo = d => new Date(NOW - d * 86400000).toISOString();

/* ── parseWikiLinks ────────────────────────────────────────── */
{
  const r1 = parseWikiLinks('Hello [[World]] and [[Test]]');
  assert.deepEqual(r1, ['World', 'Test']);

  // Dedup
  const r2 = parseWikiLinks('[[A]] then [[A]] again');
  assert.deepEqual(r2, ['A']);

  // Empty
  assert.deepEqual(parseWikiLinks(''), []);
  assert.deepEqual(parseWikiLinks('no links here'), []);

  // Nested brackets — should NOT match
  assert.deepEqual(parseWikiLinks('[not a link]'), []);

  // Trims whitespace
  const r3 = parseWikiLinks('[[ Spaced Title ]]');
  assert.deepEqual(r3, ['Spaced Title']);

  console.log('parseWikiLinks: OK');
}

/* ── slugifyVi ─────────────────────────────────────────────── */
{
  assert.equal(slugifyVi('Xin Chào Thế Giới'), 'xin-chào-thế-giới');
  assert.equal(slugifyVi('Hello World!'), 'hello-world');
  assert.equal(slugifyVi('  leading and trailing  '), 'leading-and-trailing');
  assert.equal(slugifyVi('Phần Mềm & Công Nghệ'), 'phần-mềm--công-nghệ'.replace('--', '-'));
  console.log('slugifyVi: OK');
}

/* ── deriveGraph ───────────────────────────────────────────── */
{
  const arts = [
    { id: '1', title: 'Alpha', type: 'note', body: 'Intro to [[Beta]]', _tags: [{ name: 'learn', id: 't1' }] },
    { id: '2', title: 'Beta', type: 'note', body: 'About [[Alpha]]', _tags: [{ name: 'learn', id: 't1' }] },
    { id: '3', title: 'Gamma', type: 'quote', body: 'Standalone', _tags: [{ name: 'other', id: 't2' }] },
  ];

  const g = deriveGraph(arts, { inferTagLinks: true });
  // 3 articles + hub '#learn' ('other' is on one article only: no hub)
  assert.equal(g.nodes.length, 4);
  const hub = g.nodes.find(n => n.isTag);
  assert.deepEqual([hub.id, hub.title, hub.degree], ['tag:learn', '#learn', 2]);
  // Wiki edge: Alpha ↔ Beta (deduped to 1)
  const wikiEdges = g.edges.filter(e => e.kind === 'wiki');
  assert.equal(wikiEdges.length, 1);
  // Tag edges go article → hub, alongside the wiki edge
  const tagEdges = g.edges.filter(e => e.kind === 'tag');
  assert.deepEqual(tagEdges.map(e => e.from).sort(), ['1', '2']);
  assert.ok(tagEdges.every(e => e.to === 'tag:learn'));
  assert.equal(g.nodes.find(n => n.id === '1').degree, 2);

  // Gamma should have degree 0
  const gamma = g.nodes.find(n => n.id === '3');
  assert.equal(gamma.degree, 0);

  // Without tag links: no hubs, no tag edges
  const g2 = deriveGraph(arts, { inferTagLinks: false });
  assert.equal(g2.nodes.length, 3);
  assert.equal(g2.edges.filter(e => e.kind === 'tag').length, 0);

  // One tag on 30 articles: 30 edges to its hub, not 435 pairs
  const many = Array.from({ length: 30 }, (_, i) => ({ id: `m${i}`, title: `M${i}`, body: '', _tags: ['dong-luc'] }));
  assert.equal(deriveGraph(many).edges.length, 30);

  console.log('deriveGraph: OK');
}

/* ── findBacklinks + extractContext ─────────────────────────── */
{
  const arts = [
    { id: '1', title: 'Target', body: 'I am the target' },
    { id: '2', title: 'Source', body: 'Look at [[Target]] for more info' },
    { id: '3', title: 'Other', body: 'Nothing relevant' },
  ];

  const bl = findBacklinks('Target', arts);
  assert.equal(bl.length, 1);
  assert.equal(bl[0].article.id, '2');
  assert.ok(bl[0].context.includes('[[Target]]'));

  // No backlinks
  assert.deepEqual(findBacklinks('Nonexistent', arts), []);

  // extractContext
  const ctx = extractContext('prefix text [[Link]] suffix text', 'Link');
  assert.ok(ctx.includes('[[Link]]'));

  console.log('findBacklinks + extractContext: OK');
}

/* ── filterArticles ────────────────────────────────────────── */
{
  const arts = [
    { id: '1', title: 'Learn React', type: 'learn', status: 'unread', body: 'React hooks', created_at: '2026-01-02', word_count: 500, _tags: [{ id: 't1', name: 'code' }], _linkedTaskIds: [] },
    { id: '2', title: 'Quote of day', type: 'quote', status: 'read', body: 'Be kind', created_at: '2026-01-01', word_count: 10, _tags: [{ id: 't2', name: 'wisdom' }], _linkedTaskIds: [] },
    { id: '3', title: 'Inbox item', type: 'inbox', status: 'inbox', body: '', created_at: '2026-01-03', word_count: 0, _tags: [], _linkedTaskIds: [] },
    { id: '4', title: 'Archived', type: 'note', status: 'archived', body: '', created_at: '2026-01-04', word_count: 0, _tags: [], _linkedTaskIds: [] },
  ];

  // Default: exclude inbox + archived
  const all = filterArticles(arts);
  assert.equal(all.length, 2);

  // Type filter
  const quotes = filterArticles(arts, { type: 'quote' });
  assert.equal(quotes.length, 1);
  assert.equal(quotes[0].id, '2');

  // Search
  const search = filterArticles(arts, { q: 'react' });
  assert.equal(search.length, 1);
  assert.equal(search[0].id, '1');

  // Tag search with #
  const tagSearch = filterArticles(arts, { q: '#wis' });
  assert.equal(tagSearch.length, 1);

  // "Có liên kết": only ids in the set; null = no filter
  assert.deepEqual(filterArticles(arts, { linked: new Set(['2', '3']) }).map(a => a.id), ['2']);
  assert.equal(filterArticles(arts, { linked: null }).length, 2);

  // "Có nhiệm vụ" / "Có ghi chú": thiếu số đếm coi như 0; bật cả hai là AND
  const counted = [
    { id: 'a', title: 'A', _linkedTaskCount: 2, _noteCount: 0 },
    { id: 'b', title: 'B', _linkedTaskCount: 1, _noteCount: 3 },
    { id: 'c', title: 'C' },
  ];
  const ids = p => filterArticles(counted, { sort: 'old', ...p }).map(a => a.id).sort().join(',');
  assert.equal(ids({ withTasks: true }), 'a,b');
  assert.equal(ids({ withNotes: true }), 'b');
  assert.equal(ids({ withTasks: true, withNotes: true }), 'b');
  assert.equal(ids({}), 'a,b,c');

  // Sort newest
  const newest = filterArticles(arts, { sort: 'new' });
  assert.equal(newest[0].id, '1');

  // Sort oldest
  const oldest = filterArticles(arts, { sort: 'old' });
  assert.equal(oldest[0].id, '2');

  // Sort longest
  const longest = filterArticles(arts, { sort: 'long' });
  assert.equal(longest[0].id, '1');

  console.log('filterArticles: OK');
}

/* ── readTime ──────────────────────────────────────────────── */
{
  assert.equal(readTime(''), 1);
  assert.equal(readTime('word '.repeat(220)), 1);
  assert.equal(readTime('word '.repeat(440)), 2);
  console.log('readTime: OK');
}

/* ── markdownToPlainText ───────────────────────────────────── */
{
  const md = '# Title\n\n**Bold** and *italic*\n\n[[Wiki Link]]\n\n```\ncode\n```';
  const plain = markdownToPlainText(md);
  assert.ok(!plain.includes('#'));
  assert.ok(!plain.includes('**'));
  assert.ok(!plain.includes('[['));
  assert.ok(plain.includes('Wiki Link'));
  console.log('markdownToPlainText: OK');
}

/* ── extractHeadings ───────────────────────────────────────── */
{
  const md = '# Title\n## Section 1\n### Sub 1.1\n## Section 2\n```\n## Not a heading\n```';
  const h = extractHeadings(md);
  assert.equal(h.length, 4);
  assert.equal(h[0].level, 1);
  assert.equal(h[1].level, 2);
  assert.equal(h[2].level, 3);
  console.log('extractHeadings: OK');
}

/* ── isTiptapBody ──────────────────────────────────────────── */
{
  assert.equal(isTiptapBody({ content_format: 'tiptap', body: '' }), true);
  assert.equal(isTiptapBody({ content_format: 'markdown', body: '' }), false);
  assert.equal(isTiptapBody({ body: '{"type":"doc","content":[]}' }), true);
  assert.equal(isTiptapBody({ body: '## Hello' }), false);
  console.log('isTiptapBody: OK');
}

/* ── normalizeVi ───────────────────────────────────────────── */
{
  assert.equal(normalizeVi('Tâm Lý'), 'tam ly');
  assert.equal(normalizeVi('Đường đi'), 'duong di');
  assert.equal(normalizeVi('Học tập & Năng suất'), 'hoc tap & nang suat');
  assert.equal(normalizeVi(), '');
  console.log('normalizeVi: OK');
}

/* ── contentKind ───────────────────────────────────────────── */
{
  const k = (url, type = 'note') => contentKind({ url, type });
  assert.equal(k('https://github.com/browser-use/browser-use'), 'repo');
  assert.equal(k('github.com/owner/repo'), 'repo', 'link thiếu https vẫn nhận');
  assert.equal(k('https://github.com/topics/ai'), 'article', '/topics không phải repo');
  assert.equal(k('https://youtu.be/dQw4w9WgXcQ'), 'video');
  assert.equal(k('https://www.youtube.com/shorts/dQw4w9WgXcQ'), 'video');
  assert.equal(k('https://drive.google.com/file/d/XYZ/view'), 'audio', 'Drive mặc định audio như MediaPreview');
  assert.equal(k('https://drive.google.com/file/d/XYZ/view#video'), 'video');
  assert.equal(k('https://cdn.example.com/ep1.mp3'), 'audio');
  assert.equal(k('https://www.facebook.com/tuan.nguyen/posts/123'), 'fb');
  assert.equal(k('https://fb.watch/abc'), 'fb');
  assert.equal(k('https://m.facebook.com/story.php?id=1'), 'fb');
  assert.equal(k('https://spiderum.com/bai-dang/x'), 'article');
  assert.equal(k(''), 'note');
  assert.equal(k('', 'quote'), 'quote');
  assert.equal(k('https://example.com', 'quote'), 'quote', 'quote thắng url');
  console.log('contentKind: OK');
}

/* ── sourceKey ─────────────────────────────────────────────── */
{
  assert.equal(sourceKey('https://github.com/browser-use/web-ui'), 'github.com/browser-use');
  assert.equal(sourceKey('https://github.com/Browser-Use/browser-use'), 'github.com/browser-use');
  assert.equal(sourceKey('https://github.com/topics/ai'), null);
  assert.equal(sourceKey('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), null, 'YouTube không có kênh trong URL');
  assert.equal(sourceKey('https://www.facebook.com/groups/123/posts/9'), 'facebook.com/groups/123');
  assert.equal(sourceKey('https://facebook.com/share/p/xyz'), null);
  assert.equal(sourceKey('https://www.facebook.com/tuan.nguyen/posts/1'), 'facebook.com/tuan.nguyen');
  assert.equal(sourceKey('https://www.spiderum.com/a'), 'spiderum.com');
  assert.equal(sourceKey('%% not a url'), null);
  assert.equal(sourceKey(''), null);
  console.log('sourceKey: OK');
}

/* ── guessTitle ────────────────────────────────────────────── */
{
  assert.equal(guessTitle('https://github.com/browser-use/browser-use'), 'browser-use/browser-use');
  assert.equal(guessTitle('https://github.com/a/b.git'), 'a/b');
  assert.equal(guessTitle('https://youtu.be/dQw4w9WgXcQ'), 'Video YouTube');
  assert.equal(guessTitle('https://www.facebook.com/x/posts/1'), 'Bài Facebook');
  assert.equal(guessTitle('https://www.fs.blog/feynman-technique/'), 'fs.blog');
  assert.equal(guessTitle(''), '');
  console.log('guessTitle: OK');
}

/* ── filterArticles: search, topic, kind, time ─────────────── */
{
  const tiptap = JSON.stringify({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Nội dung' }] }] });
  const arts = [
    { id: 'a', title: 'Tâm lý học hành vi', type: 'note', status: 'read', body: '', created_at: daysAgo(5), topic_id: 'T1', _topic: { name: 'Tâm lý & Con người' } },
    { id: 'b', title: 'Bài Visual', type: 'note', status: 'read', body: tiptap, body_text: 'Nội dung', content_format: 'tiptap', created_at: daysAgo(8), topic_id: null },
    { id: 'c', title: 'Kỹ thuật', type: 'note', status: 'unread', url: 'https://github.com/x/y', body: '', created_at: daysAgo(100), topic_id: 'T2', _notes: [{ content: 'Giảng lại như Feynman' }] },
    { id: 'd', title: 'Đã cất', type: 'note', status: 'archived', body: '', created_at: daysAgo(3), topic_id: 'T1' },
  ];
  const ids = list => list.map(a => a.id).sort().join(',');
  const f = (opts) => ids(filterArticles(arts, { now: NOW, ...opts }));

  assert.equal(f({ q: 'tam ly' }), 'a', 'không dấu khớp có dấu');
  assert.equal(f({ q: 'TÂM hanh' }), 'a', 'nhiều từ, mọi từ phải khớp');
  assert.equal(f({ q: 'tam react' }), '', 'một từ không khớp là loại');
  assert.equal(f({ q: 'paragraph' }), '', 'không tìm trong JSON thô của bài Visual');
  assert.equal(f({ q: 'noi dung' }), 'b', 'tìm trên body_text');
  assert.equal(f({ q: 'feynman' }), 'c', 'tìm trong ghi chú cá nhân');
  assert.equal(f({ q: 'con nguoi' }), 'a', 'tìm theo tên chủ đề');
  assert.equal(f({ topic: 'T1' }), 'a', 'lọc chủ đề, bỏ bài lưu trữ');
  assert.equal(f({ topic: 'none' }), 'b');
  assert.equal(f({ kind: 'repo' }), 'c');
  assert.equal(f({ time: '7' }), 'a');
  assert.equal(f({ time: '30' }), 'a,b');
  assert.equal(f({ time: 'old' }), 'c');
  console.log('filterArticles (v2): OK');
}

/* ── filterArticles: Tìm trong (searchIn) + Gần đúng / Chính xác (match) ── */
{
  const arts = [
    { id: 't', title: 'Khi đọc xong bộ não', type: 'note', status: 'read', body_text: 'Ghi chú ngắn', created_at: daysAgo(1), _tags: [{ id: 'g1', name: 'não-bộ' }] },
    { id: 'b', title: 'Thói quen', type: 'note', status: 'read', body_text: 'Khi đọc   xong\nbộ não thấy nhẹ', created_at: daysAgo(2) },
    { id: 's', title: 'Bộ não và đọc sách', type: 'note', status: 'read', body_text: 'Xong việc khi rảnh', url: 'https://drive.google.com/x', created_at: daysAgo(3) },
    { id: 'n', title: 'Bỏ nào', type: 'note', status: 'read', body_text: '', created_at: daysAgo(4) },
  ];
  const f = (opts) => filterArticles(arts, opts).map(a => a.id).sort().join(',');
  const q = 'khi đọc xong bộ não';

  assert.equal(f({ q }), 'b,s,t', 'Gần đúng + Tất cả: từ rải rác ở tiêu đề lẫn nội dung vẫn khớp (như trước)');
  assert.equal(f({ q, searchIn: 'title' }), 't', 'Gần đúng + Tiêu đề');
  assert.equal(f({ q, searchIn: 'body' }), 'b', 'Gần đúng + Nội dung');
  assert.equal(f({ q, match: 'exact' }), 'b,t', 'Chính xác: đúng cụm, gộp khoảng trắng / xuống dòng');
  assert.equal(f({ q: 'KHI ĐỌC XONG', match: 'exact', searchIn: 'title' }), 't', 'Chính xác không phân biệt hoa / thường');
  assert.equal(f({ q: 'khi doc xong', match: 'exact' }), '', 'Chính xác giữ dấu');
  assert.equal(f({ q: 'bo nao', searchIn: 'title' }), 'n,s,t', 'Gần đúng bỏ dấu');
  assert.equal(f({ q: 'bỏ nào', match: 'exact' }), 'n', 'Chính xác phân biệt "bỏ nào" với "bộ não"');
  assert.equal(f({ q: 'não ghi', match: 'exact' }), '', 'Chính xác không vắt qua hai trường');
  assert.equal(f({ q: 'drive google', searchIn: 'source' }), 's', 'Nguồn = link');
  assert.equal(f({ q: 'drive', searchIn: 'title' }), '', 'Tiêu đề không tìm trong link');
  assert.equal(f({ q: '#não', searchIn: 'body', match: 'exact' }), 't', '#thẻ bỏ qua Tìm trong / Chính xác');
  assert.equal(f({ q, searchIn: 'rác' }), 'b,s,t', 'phạm vi lạ = Tất cả');
  console.log('filterArticles (searchIn / match): OK');
}

/* ── findNeighbors ─────────────────────────────────────────── */
{
  const all = [
    { id: 'A', topic_id: 'T1', url: 'https://github.com/x/one', created_at: daysAgo(10) },
    { id: 'B', topic_id: 'T1', url: 'https://github.com/x/two', created_at: daysAgo(9) },
    { id: 'C', topic_id: 'T2', url: 'https://github.com/x/three', created_at: daysAgo(30) },
    { id: 'D', topic_id: 'T2', url: 'https://other.com/a', created_at: daysAgo(12) },
    { id: 'E', topic_id: 'T1', url: '', created_at: daysAgo(50) },
    { id: 'F', topic_id: 'T2', url: '', created_at: daysAgo(40) },
    { id: 'G', topic_id: 'T2', url: '', created_at: daysAgo(11), status: 'archived' },
  ];
  const n = findNeighbors(all[0], all);
  assert.deepEqual(n.sameTopic.map(a => a.id), ['B', 'E'], 'cùng chủ đề, mới trước');
  assert.deepEqual(n.sameSource.map(a => a.id), ['C'], 'cùng chủ repo, trừ bài đã ở nhóm trên');
  assert.deepEqual(n.nearTime.map(a => a.id), ['D'], '±7 ngày, khác chủ đề, bỏ bài lưu trữ');

  const loose = findNeighbors({ id: 'Z', topic_id: null, url: '', created_at: daysAgo(10) }, all);
  assert.deepEqual(loose.sameTopic, []);
  assert.deepEqual(loose.nearTime.map(a => a.id), ['A', 'B', 'D'], 'bài chưa có chủ đề: gần thời điểm, gần nhất trước');
  console.log('findNeighbors: OK');
}

/* ── suggestTopic ──────────────────────────────────────────── */
{
  const topics = [
    { id: 'AI', name: 'Công nghệ & AI' },
    { id: 'TL', name: 'Tâm lý & Con người' },
    { id: 'GT', name: 'Giải trí' },
  ];
  const repo = (id, owner, topic) => ({ id, url: `https://github.com/${owner}/r${id}`, topic_id: topic, type: 'note' });

  const bySource = [repo('1', 'x', 'TL'), repo('2', 'x', 'TL'), repo('3', 'y', 'AI')];
  assert.equal(suggestTopic({ url: 'https://github.com/x/new', type: 'note' }, bySource, topics), 'TL', 'cùng nguồn thắng');

  const byKind = [repo('1', 'a', 'AI'), repo('2', 'b', 'AI'), repo('3', 'c', 'AI'), repo('4', 'd', 'TL')];
  assert.equal(suggestTopic({ url: 'https://github.com/new/thing', type: 'note' }, byKind, topics), 'AI', 'repo dồn ở một chủ đề');

  const split = [repo('1', 'a', 'AI'), repo('2', 'b', 'TL'), repo('3', 'c', 'AI'), repo('4', 'd', 'TL')];
  assert.equal(suggestTopic({ url: 'https://github.com/new/thing', type: 'note' }, split, topics), null, 'chia đều thì không đoán');

  assert.equal(suggestTopic({ title: 'Một bài tâm lý hay', type: 'note' }, [], topics), 'TL', 'tên chủ đề xuất hiện trong tiêu đề');
  assert.equal(suggestTopic({ title: 'Tâm lý khi giải trí', type: 'note' }, [], topics), null, 'khớp hai chủ đề thì không đoán');
  assert.equal(suggestTopic({ title: 'Ai cũng biết', type: 'note' }, [], topics), null, 'chữ "ai" quá ngắn, không tính');
  assert.equal(suggestTopic({ title: 'Không liên quan', type: 'note' }, [], topics), null);
  console.log('suggestTopic: OK');
}

/* ── pickResurface ─────────────────────────────────────────── */
{
  const items = [
    { id: 'own', url: '', type: 'note', created_at: daysAgo(60) },
    { id: 'bare', url: 'https://x.com', type: 'note', created_at: daysAgo(60) },
    { id: 'noted', url: 'https://x.com/2', type: 'note', _noteCount: 1, created_at: daysAgo(90) },
    { id: 'own2', url: '', type: 'note', created_at: daysAgo(45) },
    { id: 'fresh', url: '', type: 'note', created_at: daysAgo(5) },
    { id: 'gone', url: '', type: 'note', status: 'archived', created_at: daysAgo(70) },
  ];
  const day1 = pickResurface(items, '2026-10-24', 3, NOW).map(a => a.id);
  assert.deepEqual([...day1].sort(), ['noted', 'own', 'own2'], 'chỉ bài cũ đáng đọc lại, không link trơn');
  assert.deepEqual(pickResurface(items, '2026-10-24', 3, NOW).map(a => a.id), day1, 'cùng ngày cùng kết quả');
  assert.equal(pickResurface(items, '2026-10-24', 2, NOW).length, 2);
  console.log('pickResurface: OK');
}

/* ── Tiếp lửa ──────────────────────────────────────────────── */
{
  const r = (id, tags = []) => ({ id, type: 'quote', _tags: tags.map((name, i) => ({ id: `${id}${i}`, name })) });

  // Tâm trạng theo thứ tự MOODS, khớp như importer ghi thẻ (bỏ #, không phân biệt hoa thường); thẻ khác bỏ qua
  assert.deepEqual(itemMoods(r('a', ['tu-ti', '#Bo-Cuoc', 'dong-luc'])).map(m => m.tag), ['bo-cuoc', 'tu-ti']);
  assert.deepEqual(itemMoods({ id: 'b', _tags: ['lac-loi'] }).map(m => m.tag), ['lac-loi']);
  assert.deepEqual(itemMoods({ id: 'c' }), []);
  assert.equal(MOODS.length, 4);

  // Có gì để nghe: Drive, file audio trực tiếp; link khác / trống thì không
  assert.equal(hasAudio('https://drive.google.com/file/d/abc123/view'), true);
  assert.equal(hasAudio('https://cdn.example.com/a.mp3#audio'), true);
  assert.equal(hasAudio('https://example.com/post'), false);
  assert.equal(hasAudio(''), false);
  assert.equal(hasAudio(null), false);

  // Câu hôm nay: cố định cả ngày, không phụ thuộc thứ tự danh sách; trống → null
  const list = ['a', 'b', 'c', 'd', 'e'].map(id => r(id));
  const today = pickOfDay(list, '2026-12-22');
  assert.ok(list.includes(today));
  assert.equal(pickOfDay([...list].reverse(), '2026-12-22'), today);
  assert.equal(pickOfDay([], '2026-12-22'), null);

  // Câu sau: vòng lại đầu; không còn câu nào khác thì null
  const ids = ['a', 'b', 'c', 'd'];
  assert.equal(nextInLoop(ids, 'b'), 'c');
  assert.equal(nextInLoop(ids, 'd'), 'a');
  assert.equal(nextInLoop(ids, 'zz'), 'a', 'câu đang mở không trong danh sách → câu đầu');
  assert.equal(nextInLoop(['a'], 'a'), null);
  assert.equal(nextInLoop([], 'a'), null);
  console.log('Tiếp lửa helpers: OK');
}

/* ── filterArticles bỏ bài trong thùng rác ─────────────────── */
{
  const arts = [
    { id: 'r', title: 'b', type: 'note', status: 'read', url: 'https://y.com', body: '', created_at: daysAgo(3) },
    { id: 'z', title: 'd', type: 'note', status: 'archived', url: '', body: '', created_at: daysAgo(5) },
  ];
  assert.equal(filterArticles(arts).map(a => a.id).join(','), 'r', 'bài trong thùng rác không vào');
  console.log('filterArticles trash: OK');
}

/* ── quickSortQueue ────────────────────────────────────────── */
{
  const items = [
    { id: 'new', topic_id: null, created_at: daysAgo(1) },
    { id: 'edge', topic_id: null, created_at: daysAgo(30) },
    { id: 'old', topic_id: null, created_at: daysAgo(31) },
    { id: 'sorted', topic_id: 'T', created_at: daysAgo(2) },
    { id: 'gone', topic_id: null, status: 'archived', created_at: daysAgo(3) },
  ];
  assert.deepEqual(quickSortQueue(items, NOW).map(a => a.id), ['new', 'edge'], 'chỉ bài chưa xếp trong 30 ngày, mới trước');
  console.log('quickSortQueue: OK');
}

/* ── pushRecent ────────────────────────────────────────────── */
{
  assert.deepEqual(pushRecent(['a', 'b', 'c'], 'b'), ['b', 'a', 'c']);
  assert.deepEqual(pushRecent(['a', 'b'], 'z', 2), ['z', 'a']);
  assert.deepEqual(pushRecent([], 'a'), ['a']);
  console.log('pushRecent: OK');
}

/* ── groupArticles ─────────────────────────────────────────── */
{
  // Local-time timestamps so the month never shifts with the machine's timezone.
  const at = (y, m, d) => new Date(y, m - 1, d, 12).toISOString();
  const items = [
    { id: 'a', title: 'A', created_at: at(2026, 10, 20), topic_id: 't2', url: 'https://youtube.com/watch?v=1' },
    { id: 'b', title: 'B', created_at: at(2026, 10, 2), topic_id: null, body: 'ghi chú' },
    { id: 'c', title: 'C', created_at: at(2026, 9, 30), topic_id: 't1', url: 'https://example.com/x' },
    { id: 'd', title: 'D', created_at: at(2025, 12, 1), topic_id: 't2', body: 'ghi chú' },
  ];
  const topics = [{ id: 't1', name: 'Một', color: '#111' }, { id: 't2', name: 'Hai', color: '#222' }];
  const now = new Date(2026, 9, 25).getTime();
  const ids = g => g.items.map(a => a.id);

  // month: list order kept, year shown only for other years
  const byMonth = groupArticles(items, 'month', { now });
  assert.deepEqual(byMonth.map(g => g.label), ['Tháng 10', 'Tháng 9', 'Tháng 12/2025']);
  assert.deepEqual(byMonth.map(ids), [['a', 'b'], ['c'], ['d']]);

  // topic: topic order, "Chưa xếp" last, colour carried
  const byTopic = groupArticles(items, 'topic', { topics });
  assert.deepEqual(byTopic.map(g => g.label), ['Một', 'Hai', 'Chưa xếp']);
  assert.deepEqual(byTopic.map(ids), [['c'], ['a', 'd'], ['b']]);
  assert.equal(byTopic[1].color, '#222');
  assert.equal(byTopic[2].color, undefined);

  // none: one unlabeled group, same array
  const flat = groupArticles(items, 'none');
  assert.equal(flat.length, 1);
  assert.equal(flat[0].label, '');
  assert.equal(flat[0].items, items);
  assert.deepEqual(groupArticles([], 'month'), []);
  console.log('groupArticles: OK');
}

/* ── isThemeBreakingColor / migrateTiptapDoc ──────────────── */
{
  // gray / black / white / too dark / too light → stripped
  for (const c of ['#333', 'rgb(36, 41, 47)', '#1e1b4b', '#fef3c7', 'white', '#FFF', 'rgba(0,0,0,0.87)']) {
    assert.equal(isThemeBreakingColor(c), true, c);
  }
  // accents and unparseable colours → kept
  for (const c of ['#8b5cf6', '#ef4444', 'rgb(16, 185, 129)', 'hsl(0 0% 20%)', 'var(--x)', '#12345', undefined, '']) {
    assert.equal(isThemeBreakingColor(c), false, String(c));
  }

  const text = marks => ({ type: 'text', text: 'x', marks });
  const doc = {
    type: 'doc',
    content: [
      { type: 'paragraph', content: [
        text([{ type: 'textStyle', attrs: { color: '#333' } }, { type: 'bold' }]),
        text([{ type: 'textStyle', attrs: { color: '#8b5cf6' } }]),
        text([{ type: 'textStyle', attrs: { color: 'rgb(30, 30, 30)', fontFamily: 'Inter' } }]),
        text([{ type: 'textStyle', attrs: { color: '#000', fontFamily: null } }]),
      ] },
      { type: 'audioBlock', attrs: { src: 'a.mp3' } },
    ],
  };
  const before = JSON.stringify(doc);
  const out = migrateTiptapDoc(doc);
  const [p1, media] = out.content;
  assert.deepEqual(p1.content[0].marks, [{ type: 'bold' }]);
  assert.deepEqual(p1.content[1].marks, [{ type: 'textStyle', attrs: { color: '#8b5cf6' } }]);
  assert.deepEqual(p1.content[2].marks, [{ type: 'textStyle', attrs: { fontFamily: 'Inter' } }]);
  assert.deepEqual(p1.content[3].marks, []);
  assert.equal(media.type, 'mediaBlock');
  assert.equal(JSON.stringify(doc), before, 'input not mutated');
  assert.equal(migrateTiptapDoc(null), null);

  // Slice lúc dán (transformPasted): giữ openStart / openEnd, gỡ màu chữ xám nhạt copy từ trang nền tối
  const pasted = migrateTiptapDoc({
    content: [{ type: 'paragraph', content: [text([{ type: 'textStyle', attrs: { color: 'rgb(236, 236, 236)' } }])] }],
    openStart: 1,
    openEnd: 1,
  });
  assert.equal(pasted.openStart, 1);
  assert.equal(pasted.openEnd, 1);
  assert.deepEqual(pasted.content[0].content[0].marks, []);
  console.log('isThemeBreakingColor / migrateTiptapDoc: OK');
}

{
  const items = [
    { id: 'a', title: 'Ghi chú git: rebase hay merge' },
    { id: 'b', title: 'So sánh Live2D, VRM cho nhân vật AI' },
    { id: 'c', title: 'Kế hoạch AI model 3D' },
    { id: 'd', title: 'Làm bánh cho mẹ' },
  ];
  // "Làm"/"cho" là từ nối → không khớp bài "Làm bánh cho mẹ"; nhiều từ chung hơn đứng trước; không dấu vẫn khớp
  assert.deepEqual(suggestByTitle('Làm vr AI waifu, nhân vật 3d', items).map(i => i.id), ['b', 'c']);
  assert.deepEqual(suggestByTitle('lam vr ai', items).map(i => i.id), ['b', 'c']);
  assert.deepEqual(suggestByTitle('Kế hoạch AI', items, 1).map(i => i.id), ['c']);
  assert.deepEqual(suggestByTitle('làm cho', items), []);
  assert.deepEqual(suggestByTitle('', items), []);
  console.log('suggestByTitle: OK');
}

/* ── toggleWikiLink ─────────────────────────────────────────── */
{
  // Markdown: nối thêm dòng "Liên quan", gỡ bỏ dòng đó và bỏ ngoặc chỗ khác
  assert.equal(toggleWikiLink('', 'A'), 'Liên quan: [[A]]');
  assert.equal(toggleWikiLink('Mở bài\n', 'A'), 'Mở bài\n\nLiên quan: [[A]]');
  assert.equal(toggleWikiLink('Mở bài\n\nLiên quan: [[A]]', 'A'), 'Mở bài');
  assert.equal(toggleWikiLink('Xem [[A]] nhé\n\nLiên quan: [[A]]', 'A'), 'Xem A nhé');
  assert.equal(toggleWikiLink('Liên quan: [[A]]\n\nLiên quan: [[B]]', 'A'), '\nLiên quan: [[B]]');
  assert.deepEqual(parseWikiLinks(toggleWikiLink('x', 'A (b)')), ['A (b)']);

  // Tiptap: kết quả vẫn là JSON doc hợp lệ, không nối chuỗi thô
  const tdoc = JSON.stringify({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Mở "bài"' }] }] });
  const linked = toggleWikiLink(tdoc, 'A');
  const parsed = JSON.parse(linked);
  assert.equal(parsed.content.length, 2);
  assert.deepEqual(parsed.content[1], { type: 'paragraph', content: [{ type: 'text', text: 'Liên quan: [[A]]' }] });
  assert.equal(toggleWikiLink(linked, 'A'), tdoc);
  // Gỡ trong câu: giữ chữ, bỏ ngoặc
  const inline = JSON.stringify({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Xem [[A]] nhé' }] }] });
  assert.equal(JSON.parse(toggleWikiLink(inline, 'A')).content[0].content[0].text, 'Xem A nhé');
  // Doc rỗng (không có content)
  assert.equal(JSON.parse(toggleWikiLink('{"type":"doc"}', 'A')).content.length, 1);
  console.log('toggleWikiLink: OK');
}

console.log('\n✅ All kbDeriveUtils checks passed.');
