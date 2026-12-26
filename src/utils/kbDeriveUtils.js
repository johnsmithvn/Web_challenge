/**
 * kbDeriveUtils.js — Pure utility functions for Knowledge Base.
 *
 * Wiki-link parsing, graph derivation, backlink extraction, filtering,
 * content kind / source, neighbors, topic suggestion, resurfacing.
 * No Supabase, no React — testable with node:assert.
 */
import { getMediaType, normalizeHttpUrl } from './mediaUtils.js';

const DAY_MS = 86400000;

/* ── Wiki-link parsing ─────────────────────────────────────── */
const WIKI_RE = /\[\[([^\]]+)\]\]/g;

/**
 * Extract all [[wiki-link]] titles from markdown text.
 * @param {string} md - Markdown content
 * @returns {string[]} Array of linked titles (deduped)
 */
export function parseWikiLinks(md = '') {
  const links = [];
  let m;
  while ((m = WIKI_RE.exec(md)) !== null) {
    const title = m[1].trim();
    if (title && !links.includes(title)) links.push(title);
  }
  return links;
}

const RELATED = 'Liên quan: ';

/**
 * Nối / gỡ `[[title]]` trong thân bài (hộp "Liên kết bài viết").
 * Nối: thêm dòng "Liên quan: [[title]]" cuối bài. Gỡ: bỏ dòng đó; chỗ khác trong bài còn `[[title]]` thì giữ chữ, bỏ ngoặc.
 * Thân bài là JSON doc Tiptap (bài Trực quan) thì sửa trên cây node — nối chuỗi thô vào JSON sẽ làm hỏng bài.
 * @returns {string} thân bài mới
 */
export function toggleWikiLink(body = '', title) {
  const marker = `[[${title}]]`;
  const line = RELATED + marker;
  let doc = null;
  try { doc = JSON.parse(body); } catch { /* không phải JSON → markdown */ }

  if (doc?.type === 'doc') {
    const texts = [];
    const walk = (n) => { if (typeof n.text === 'string') texts.push(n); n.content?.forEach(walk); };
    walk(doc);
    if (!texts.some((n) => n.text.includes(marker))) {
      doc.content = [...(doc.content || []), { type: 'paragraph', content: [{ type: 'text', text: line }] }];
    } else {
      const paraText = (n) => (n.content || []).map((c) => c.text || '').join('').trim();
      doc.content = doc.content.filter((n) => !(n.type === 'paragraph' && paraText(n) === line));
      for (const n of texts) n.text = n.text.replaceAll(marker, title);
    }
    return JSON.stringify(doc);
  }

  if (!body.includes(marker)) return body.trimEnd() ? `${body.trimEnd()}\n\n${line}` : line;
  return body.split('\n').filter((l) => l.trim() !== line).join('\n').replaceAll(marker, title).trimEnd();
}

/* ── Slugify (Vietnamese-safe) ─────────────────────────────── */
/**
 * Slug hóa giữ ký tự tiếng Việt.
 * @param {string} text
 * @returns {string}
 */
export function slugifyVi(text) {
  return String(text)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u00c0-\u1ef9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/* ── Graph derivation ──────────────────────────────────────── */
/**
 * Build a graph from articles: nodes = articles (+ one node per shared tag), edges = wiki + tag links.
 * A tag on ≥ 2 articles becomes a hub node `{ id: 'tag:<name>', title: '#<name>', isTag: true }` and each of
 * its articles links to it — k edges for k articles (linking every pair made k²/2 and a hairball).
 * @param {Array} articles - Array of article objects with id, title, body/_tags
 * @param {Object} opts
 * @param {boolean} opts.inferTagLinks - also add shared-tag hubs and their edges
 * @returns {{ nodes: Array, edges: Array }}
 */
export function deriveGraph(articles, { inferTagLinks = true } = {}) {
  const titleMap = new Map(); // title → id
  articles.forEach(a => titleMap.set(a.title, a.id));

  const nodes = articles.map(a => ({
    id: a.id,
    title: a.title,
    topic_id: a.topic_id || null,
    degree: 0,
  }));

  const edgeSet = new Set();
  const edges = [];

  const addEdge = (from, to, kind) => {
    const key = from < to ? `${from}|${to}` : `${to}|${from}`;
    if (edgeSet.has(key)) return;
    edgeSet.add(key);
    edges.push({ from, to, kind });
  };

  // Wiki edges: parse [[…]] from body/md
  articles.forEach(a => {
    const body = a.body || '';
    const links = parseWikiLinks(body);
    links.forEach(linkTitle => {
      const targetId = titleMap.get(linkTitle);
      if (targetId && targetId !== a.id) {
        addEdge(a.id, targetId, 'wiki');
      }
    });
  });

  // Tag hubs: a tag shared by ≥ 2 articles; a tag on one article links nothing
  if (inferTagLinks) {
    const byTag = new Map(); // name → article ids
    articles.forEach(a => (a._tags || []).forEach(t => {
      const name = typeof t === 'string' ? t : t.name;
      if (!byTag.has(name)) byTag.set(name, []);
      byTag.get(name).push(a.id);
    }));
    byTag.forEach((ids, name) => {
      if (ids.length < 2) return;
      const id = `tag:${name}`;
      nodes.push({ id, title: `#${name}`, topic_id: null, isTag: true, degree: 0 });
      ids.forEach(articleId => addEdge(articleId, id, 'tag'));
    });
  }

  // Compute degree
  const degreeMap = {};
  edges.forEach(e => {
    degreeMap[e.from] = (degreeMap[e.from] || 0) + 1;
    degreeMap[e.to] = (degreeMap[e.to] || 0) + 1;
  });
  nodes.forEach(n => { n.degree = degreeMap[n.id] || 0; });

  return { nodes, edges };
}

/* ── Backlinks ─────────────────────────────────────────────── */
/**
 * Find all articles that contain [[title]] pointing to the given article.
 * @param {string} articleTitle - Title of the target article
 * @param {Array} allArticles - All articles to search
 * @returns {Array<{ article: Object, context: string }>}
 */
export function findBacklinks(articleTitle, allArticles) {
  if (!articleTitle) return [];
  const result = [];
  const searchTerm = `[[${articleTitle}]]`;

  allArticles.forEach(a => {
    const body = a.body || '';
    if (body.includes(searchTerm)) {
      result.push({
        article: a,
        context: extractContext(body, articleTitle),
      });
    }
  });

  return result;
}

/**
 * Extract ~120 chars of context around the first [[linkTitle]] occurrence.
 * @param {string} md
 * @param {string} linkTitle
 * @returns {string}
 */
export function extractContext(md, linkTitle) {
  const marker = `[[${linkTitle}]]`;
  const idx = md.indexOf(marker);
  if (idx < 0) return '';

  const start = Math.max(0, idx - 50);
  const end = Math.min(md.length, idx + marker.length + 70);
  let ctx = md.slice(start, end).replace(/\n+/g, ' ').trim();
  if (start > 0) ctx = '…' + ctx;
  if (end < md.length) ctx = ctx + '…';
  return ctx;
}

/* ── Outbound links ────────────────────────────────────────── */
/**
 * Get outbound wiki-links for an article, resolved to article objects.
 * @param {Object} article
 * @param {Array} allArticles
 * @returns {Array<Object>} linked articles
 */
export function getOutboundLinks(article, allArticles) {
  const links = parseWikiLinks(article.body || '');
  const titleMap = new Map(allArticles.map(a => [a.title, a]));
  return links.map(t => titleMap.get(t)).filter(Boolean);
}

/* ── Vietnamese-insensitive text ───────────────────────────── */
/**
 * Bỏ dấu tiếng Việt + chữ thường, để "tam ly" khớp "Tâm Lý".
 * @param {string} s
 * @returns {string}
 */
export function normalizeVi(s = '') {
  return String(s)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase();
}

/** Plain text of an item: body_text if saved, else derived from Tiptap JSON / Markdown. */
export function itemPlainText(item) {
  if (item.body_text) return item.body_text;
  return isTiptapBody(item) ? tiptapToPlainText(item.body) : markdownToPlainText(item.body || '');
}

/** Whole days since `created_at` (0 = today). */
export function ageDays(item, now = Date.now()) {
  return Math.floor((now - Date.parse(item.created_at)) / DAY_MS);
}

/* ── Filter & sort ─────────────────────────────────────────── */
// Ô tìm "Tìm trong": trường được tìm của từng phạm vi
const SEARCH_FIELDS = {
  all: a => [
    a.title,
    itemPlainText(a),
    a.url,
    a._topic?.name,
    ...(a._tags || []).map(t => (typeof t === 'string' ? t : t.name)),
    ...(a._notes || []).map(n => n.content),
  ],
  title: a => [a.title],
  body: a => [itemPlainText(a)],
  source: a => [a.url],
};
// Khớp chính xác: giữ dấu, bỏ hoa / thường, gộp khoảng trắng (body_text có xuống dòng)
const foldExact = s => String(s).normalize('NFC').toLowerCase().replace(/\s+/g, ' ');

/**
 * Filter and sort articles.
 * @param {Array} articles
 * @param {Object} params
 * @param {string} params.q - search query; '#x' searches tag names (ignores searchIn / match)
 * @param {string} params.searchIn - 'all' | 'title' | 'body' | 'source' (url)
 * @param {string} params.match - 'fuzzy': every word, accent-insensitive · 'exact': whole phrase, accents kept, case-insensitive
 * @param {string} params.type - type filter or 'all'
 * @param {string[]} params.tags - tag ids (AND logic)
 * @param {string} params.sort - 'new' | 'old' | 'long'
 * @param {string} params.taskId - filter by linked task
 * @param {string} params.topic - '' = all, 'none' = no topic, else topic id
 * @param {string} params.kind - contentKind() value, '' = all
 * @param {string} params.time - '' | '7' | '30' | '90' (saved within N days) | 'old' (> 90 days)
 * @param {Set<string>|null} params.linked - keep only these ids ("Có liên kết"), null = no filter
 * @param {boolean} params.withTasks - only bài gắn ít nhất 1 việc ("Có nhiệm vụ")
 * @param {boolean} params.withNotes - only bài có ghi chú ("Có ghi chú")
 * @param {number} params.now - clock for `time` (ms)
 * @returns {Array}
 */
export function filterArticles(articles, {
  q = '', searchIn = 'all', match = 'fuzzy', type = 'all', tags = [], sort = 'new', taskId = '',
  topic = '', kind = '', time = '', linked = null, withTasks = false, withNotes = false, now = Date.now(),
} = {}) {
  let list = articles.filter(a => a.type !== 'inbox' && a.status !== 'archived');

  if (linked) list = list.filter(a => linked.has(a.id));
  if (withTasks) list = list.filter(a => a._linkedTaskCount > 0);
  if (withNotes) list = list.filter(a => a._noteCount > 0);

  // Type filter
  if (type && type !== 'all') {
    list = list.filter(a => a.type === type);
  }

  // Topic filter
  if (topic === 'none') list = list.filter(a => !a.topic_id);
  else if (topic) list = list.filter(a => a.topic_id === topic);

  // Kind filter
  if (kind) list = list.filter(a => contentKind(a) === kind);

  // Time filter
  if (time === 'old') list = list.filter(a => ageDays(a, now) > 90);
  else if (time) list = list.filter(a => ageDays(a, now) <= Number(time));

  // Tag filter (AND)
  if (tags.length > 0) {
    list = list.filter(a => {
      const aTags = (a._tags || []).map(t => typeof t === 'string' ? t : t.id);
      return tags.every(tagId => aTags.includes(tagId));
    });
  }

  // Task filter
  if (taskId) {
    list = list.filter(a => (a._linkedTaskIds || []).includes(taskId));
  }

  // Search
  const query = q.trim();
  if (query.startsWith('#')) {
    const tagQ = normalizeVi(query.slice(1));
    list = list.filter(a =>
      (a._tags || []).some(t => normalizeVi(typeof t === 'string' ? t : t.name).includes(tagQ))
    );
  } else if (query) {
    const fields = SEARCH_FIELDS[searchIn] || SEARCH_FIELDS.all;
    if (match === 'exact') {
      // Đúng cụm, đúng dấu; không vắt qua hai trường (cuối tiêu đề + đầu nội dung)
      const phrase = foldExact(query);
      list = list.filter(a => fields(a).some(f => f && foldExact(f).includes(phrase)));
    } else {
      const words = normalizeVi(query).split(/\s+/);
      list = list.filter(a => {
        const hay = normalizeVi(fields(a).filter(Boolean).join(' '));
        return words.every(w => hay.includes(w));
      });
    }
  }

  // Sort
  const sorted = [...list];
  if (sort === 'new' || sort === 'newest') {
    sorted.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  } else if (sort === 'old' || sort === 'oldest') {
    sorted.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
  } else if (sort === 'long' || sort === 'longest') {
    sorted.sort((a, b) => (b.word_count || 0) - (a.word_count || 0));
  }

  return sorted;
}

/* ── Group (Danh sách "Nhóm theo") ─────────────────────────── */
const monthKey = a => {
  const d = new Date(a.created_at);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

/**
 * Split an already sorted list into display groups; items keep their order inside a group.
 * month: local month of created_at, in list order · topic: topic order, "Chưa xếp" last ·
 * none: one group without a label.
 * @returns {Array<{ key: string, label: string, color?: string, items: Array }>}
 */
export function groupArticles(articles, by, { topics = [], now = Date.now() } = {}) {
  if (!by || by === 'none') return [{ key: 'all', label: '', items: articles }];
  const keyOf = by === 'month' ? monthKey : a => a.topic_id || 'none';
  const groups = new Map();
  articles.forEach(a => {
    const k = keyOf(a);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(a);
  });

  if (by === 'month') {
    const year = new Date(now).getFullYear();
    return [...groups].map(([key, items]) => {
      const [y, m] = key.split('-').map(Number);
      return { key, label: y === year ? `Tháng ${m}` : `Tháng ${m}/${y}`, items };
    });
  }
  const byId = new Map(topics.map(t => [t.id, t]));
  const order = [...topics.map(t => t.id), 'none'];
  const rank = k => (order.includes(k) ? order.indexOf(k) : order.length);
  return [...groups]
    .sort(([a], [b]) => rank(a) - rank(b))
    .map(([key, items]) => ({ key, label: byId.get(key)?.name || 'Chưa xếp', color: byId.get(key)?.color, items }));
}

/* ── Read time ─────────────────────────────────────────────── */
export function readTime(text = '') {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 220));
}

/* ── Markdown → plain text ─────────────────────────────────── */
export function markdownToPlainText(md = '') {
  return md
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`[^`]+`/g, '')
    .replace(/!\[.*?\]\(.*?\)/g, '')
    .replace(/\[(.+?)\]\(.*?\)/g, '$1')
    .replace(/\[\[([^\]]+)\]\]/g, '$1') // wiki-links → plain text
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[*_~>|]/g, '')
    .replace(/\n+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/* ── Safe hostname ─────────────────────────────────────────── */
export function safeHostname(url) {
  try { return new URL(url).hostname; }
  catch { return url.replace(/^https?:\/\//, '').split('/')[0] || url; }
}

/* ── Extract headings (for TOC) ────────────────────────────── */
export function extractHeadings(text) {
  const lines = (text || '').split('\n');
  const result = [];
  let inCode = false;
  for (const line of lines) {
    if (line.startsWith('```')) { inCode = !inCode; continue; }
    if (inCode) continue;
    const m = line.match(/^(#{1,3})\s+(.+)/);
    if (m) result.push({ level: m[1].length, text: m[2], id: slugifyVi(m[2]) });
  }
  return result;
}

/* ── Detect Tiptap JSON body ───────────────────────────────── */
export function isTiptapBody(item) {
  if (item.content_format === 'tiptap') return true;
  if (item.content_format === 'markdown') return false;
  const b = (item.body || '').trimStart();
  return b.startsWith('{"type":"doc"');
}

/* ── Extract plain text from Tiptap JSON ───────────────────── */
export function tiptapToPlainText(body) {
  try {
    const json = typeof body === 'string' ? JSON.parse(body) : body;
    const walk = (node) => {
      if (!node) return '';
      if (node.text) return node.text;
      if (node.content) return node.content.map(walk).join(' ');
      return '';
    };
    return walk(json).trim();
  } catch { return ''; }
}

/* ── Inline text colour that breaks light/dark theme ───────── */
const NAMED_RGB = { black: [0, 0, 0], white: [255, 255, 255], gray: [128, 128, 128], grey: [128, 128, 128] };

function parseCssRgb(color) {
  const c = String(color).trim().toLowerCase();
  if (NAMED_RGB[c]) return NAMED_RGB[c];
  let m = c.match(/^#([0-9a-f]+)$/);
  if (m) {
    let h = m[1];
    if (![3, 4, 6, 8].includes(h.length)) return null;
    if (h.length < 6) h = [...h.slice(0, 3)].map(x => x + x).join('');
    return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
  }
  m = c.match(/^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/);
  return m ? [m[1], m[2], m[3]].map(Number) : null;
}

// Màu dán từ web/Docs: xám/đen/trắng hoặc quá tối/quá sáng → chìm trên một trong hai nền.
// Màu nhấn (tím, đỏ…) giữ; màu không đọc được (hsl, var…) giữ nguyên.
export function isThemeBreakingColor(color) {
  if (!color) return false;
  const rgb = parseCssRgb(color);
  if (!rgb) return false;
  const [r, g, b] = rgb;
  if (Math.max(r, g, b) - Math.min(r, g, b) <= 40) return true;
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return lum < 0.22 || lum > 0.9;
}

/* ── Tiptap JSON migrations (không sửa input) ─────────────────
   audioBlock → mediaBlock; bỏ màu chữ inline làm hỏng theme. */
export function migrateTiptapDoc(node) {
  if (Array.isArray(node)) return node.map(migrateTiptapDoc);
  if (!node || typeof node !== 'object') return node;
  const out = { ...node };
  if (out.type === 'audioBlock') out.type = 'mediaBlock';
  if (Array.isArray(out.marks)) {
    out.marks = out.marks.flatMap(mark => {
      if (mark.type !== 'textStyle' || !isThemeBreakingColor(mark.attrs?.color)) return [mark];
      const rest = { ...mark.attrs };
      delete rest.color;
      return Object.values(rest).some(v => v != null) ? [{ ...mark, attrs: rest }] : [];
    });
  }
  if (out.content) out.content = migrateTiptapDoc(out.content);
  return out;
}

/* ── Content kind (derived from url + type) ────────────────── */
// glyph: text mark inside Knowledge; icon: AppIcon name for app-wide UI (e.g. bài cards in TaskDetailDrawer).
export const KIND_META = {
  repo:    { label: 'Repo',      glyph: '{ }', icon: 'code' },
  video:   { label: 'Video',     glyph: '▶',   icon: 'play' },
  fb:      { label: 'Bài FB',    glyph: 'f',   icon: 'users' },
  audio:   { label: 'Âm thanh',  glyph: '♪',   icon: 'headphones' },
  article: { label: 'Bài viết',  glyph: '≡',   icon: 'link' },
  note:    { label: 'Ghi chú',   glyph: '✎',   icon: 'pencil' },
  quote:   { label: 'Trích dẫn', glyph: '❝',   icon: 'quote' },
};

// Path segments on github.com that are not `<owner>/<repo>`.
const GITHUB_NON_OWNERS = new Set(['orgs', 'topics', 'collections', 'marketplace', 'sponsors', 'settings', 'features', 'trending', 'search', 'explore', 'login']);
// facebook.com/<segment> that is not a page or person.
const FB_NON_OWNERS = new Set(['share', 'watch', 'reel', 'photo', 'photo.php', 'story.php', 'permalink.php', 'events', 'marketplace']);

function parseLink(url) {
  const href = normalizeHttpUrl(url);
  if (!href) return null;
  const u = new URL(href);
  return {
    host: u.hostname.replace(/^(www|m|mobile)\./, '').toLowerCase(),
    segs: u.pathname.split('/').filter(Boolean),
  };
}

function githubRepo(link) {
  if (!link || link.host !== 'github.com' || link.segs.length < 2) return null;
  const [owner, repo] = link.segs;
  return GITHUB_NON_OWNERS.has(owner.toLowerCase()) ? null : `${owner}/${repo.replace(/\.git$/, '')}`;
}

const isFacebookHost = host => host === 'facebook.com' || host === 'fb.com' || host === 'fb.watch';

/**
 * What an item is, for icons and the "Loại" filter.
 * `quote` wins over the url; Drive links: audio unless #video — a guess, MediaPreview asks
 * /api/stream?meta=1 for the real type, so a Drive video without #video shows as a player but counts as audio here.
 * @returns {'repo'|'video'|'fb'|'audio'|'article'|'note'|'quote'}
 */
export function contentKind(item) {
  if (item.type === 'quote') return 'quote';
  const link = parseLink(item.url);
  if (!link) return 'note';
  if (githubRepo(link)) return 'repo';
  const media = getMediaType(item.url);
  if (media === 'youtube' || media === 'video') return 'video';
  if (media === 'drive') return /#video/i.test(item.url) ? 'video' : 'audio';
  if (media === 'audio') return 'audio';
  if (isFacebookHost(link.host)) return 'fb';
  return 'article';
}

/**
 * Key for "Cùng nguồn": repo owner, Facebook page/group, else hostname.
 * YouTube returns null — a video URL carries no channel, and "all of YouTube" is not a source.
 * @param {string} url
 * @returns {string|null}
 */
export function sourceKey(url) {
  const link = parseLink(url);
  if (!link || link.host === 'youtube.com' || link.host === 'youtu.be') return null;
  const [first, second] = link.segs;
  if (link.host === 'github.com') {
    return first && !GITHUB_NON_OWNERS.has(first.toLowerCase()) ? `github.com/${first.toLowerCase()}` : null;
  }
  if (isFacebookHost(link.host)) {
    if (first === 'groups' && second) return `facebook.com/groups/${second}`;
    return first && !FB_NON_OWNERS.has(first) ? `facebook.com/${first.toLowerCase()}` : null;
  }
  return link.host;
}

/**
 * Title guessed from a pasted link, used only when the title box is empty.
 * @param {string} url
 * @returns {string} '' when the link is not usable
 */
export function guessTitle(url) {
  const link = parseLink(url);
  if (!link) return '';
  const repo = githubRepo(link);
  if (repo) return repo;
  const media = getMediaType(url);
  if (media === 'youtube') return 'Video YouTube';
  if (isFacebookHost(link.host)) return 'Bài Facebook';
  return link.host;
}

/**
 * "Xếp nhanh" queue: bài with no topic saved in the last `days` days, newest first.
 * Older unsorted bài stay out of Tổng quan (sorted in bulk from the list instead).
 */
export function quickSortQueue(items, now = Date.now(), days = 30) {
  return items
    .filter(a => a.type !== 'inbox' && a.status !== 'archived' && !a.topic_id && ageDays(a, now) <= days)
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
}

/* ── Neighbors ("Xung quanh") ──────────────────────────────── */
/**
 * Three groups, no item repeated across groups:
 * same topic (newest first) → same source → saved within ±nearDays in another topic (closest first).
 */
export function findNeighbors(item, all, { limit = 3, nearDays = 7 } = {}) {
  const others = all.filter(a => a.id !== item.id && a.type !== 'inbox' && a.status !== 'archived');
  const taken = new Set();
  const take = list => {
    const picked = list.slice(0, limit);
    picked.forEach(a => taken.add(a.id));
    return picked;
  };
  const byNewest = (a, b) => Date.parse(b.created_at) - Date.parse(a.created_at);

  const sameTopic = take(item.topic_id ? others.filter(a => a.topic_id === item.topic_id).sort(byNewest) : []);

  const key = sourceKey(item.url);
  const sameSource = take(key ? others.filter(a => !taken.has(a.id) && sourceKey(a.url) === key).sort(byNewest) : []);

  const t0 = Date.parse(item.created_at);
  const gap = a => Math.abs(Date.parse(a.created_at) - t0);
  const nearTime = take(others
    .filter(a => !taken.has(a.id) && (!item.topic_id || a.topic_id !== item.topic_id) && gap(a) <= nearDays * DAY_MS)
    .sort((a, b) => gap(a) - gap(b)));

  return { sameTopic, sameSource, nearTime };
}

/* ── Topic suggestion ──────────────────────────────────────── */
function dominantTopic(items, minCount, minShare) {
  const counts = new Map();
  items.forEach(a => { if (a.topic_id) counts.set(a.topic_id, (counts.get(a.topic_id) || 0) + 1); });
  const total = [...counts.values()].reduce((s, n) => s + n, 0);
  let best = null;
  counts.forEach((n, id) => { if (!best || n > best.n) best = { id, n }; });
  return best && best.n >= minCount && best.n / total >= minShare ? best.id : null;
}

/**
 * Suggest a topic id, or null when the evidence is thin — a wrong guess costs more than no guess.
 * 1. same source already filed somewhere ≥ 2 times
 * 2. same kind clearly concentrated in one topic (≥ 3 items, ≥ 60%) — e.g. repos
 * 3. a topic name phrase ("tâm lý", "giải trí"…) appears in the title/text, one topic only
 * @param {Object} item - title, url, type, body/body_text
 * @param {Array} all - items already saved (with topic_id)
 * @param {Array<{id,name}>} topics
 */
export function suggestTopic(item, all, topics) {
  const others = all.filter(a => a.id !== item.id);

  const key = sourceKey(item.url);
  if (key) {
    const bySource = dominantTopic(others.filter(a => sourceKey(a.url) === key), 2, 0.5);
    if (bySource) return bySource;
  }

  const kind = contentKind(item);
  if (kind !== 'note' && kind !== 'article') {
    const byKind = dominantTopic(others.filter(a => contentKind(a) === kind), 3, 0.6);
    if (byKind) return byKind;
  }

  const text = ` ${normalizeVi(`${item.title || ''} ${itemPlainText(item)}`).replace(/[^a-z0-9]+/g, ' ')} `;
  const hits = topics.filter(t =>
    normalizeVi(t.name).split('&').map(p => p.trim()).some(p => p.length >= 4 && text.includes(` ${p} `))
  );
  return hits.length === 1 ? hits[0].id : null;
}

/* ── Resurfacing ("Gặp lại hôm nay") ───────────────────────── */
function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Same `dateStr` → same order all day (Gặp lại hôm nay, câu hôm nay của Tiếp lửa). */
function dayOrder(items, dateStr) {
  return items
    .map(a => ({ a, h: hashStr(`${dateStr}|${a.id}`) }))
    .sort((x, y) => x.h - y.h)
    .map(x => x.a);
}

/**
 * Up to `n` items older than 30 days worth rereading: has notes, or your own note
 * (no bare links). Same `dateStr` → same picks all day.
 */
export function pickResurface(items, dateStr, n = 3, now = Date.now()) {
  const worth = items
    .filter(a => a.type !== 'inbox' && a.status !== 'archived' && ageDays(a, now) > 30)
    .filter(a => !a.url || (a._noteCount || 0) > 0);
  return dayOrder(worth, dateStr).slice(0, n);
}

/* ── Tiếp lửa (lời nhắc = bài type 'quote') ────────────────── */
// Tâm trạng = thẻ cố định trên lời nhắc (file .md: `tags: [bo-cuoc]`); nhãn chỉ để hiện.
export const MOODS = [
  { tag: 'bo-cuoc',  label: 'Khi muốn bỏ cuộc' },
  { tag: 'tri-hoan', label: 'Khi lười & trì hoãn' },
  { tag: 'tu-ti',    label: 'Khi tự ti' },
  { tag: 'lac-loi',  label: 'Khi lạc lối' },
];

/** Moods an item carries, in MOODS order. Tag names match the way the importer writes them (no #, any case). */
export function itemMoods(item) {
  const names = new Set((item._tags || []).map(t => (
    String(typeof t === 'string' ? t : t?.name || '').trim().replace(/^#/, '').toLowerCase()
  )));
  return MOODS.filter(m => names.has(m.tag));
}

/** Lời nhắc có gì để nghe: link Drive hoặc file âm thanh trực tiếp (MediaPreview phát). */
export const hasAudio = url => ['drive', 'audio'].includes(getMediaType(url));

/** Câu hôm nay: one item, the same all day; null when there is none. */
export const pickOfDay = (items, dateStr) => dayOrder(items, dateStr)[0] || null;

/** The id after `id` in `ids`, wrapping to the start; `id` not in the list → the first. null when there is no other. */
export function nextInLoop(ids, id) {
  const next = ids[(ids.indexOf(id) + 1) % ids.length];
  return next === undefined || next === id ? null : next;
}

/** "Mở gần đây": put `id` first, drop duplicates, keep at most `max`. */
export function pushRecent(ids, id, max = 10) {
  return [id, ...ids.filter(x => x !== id)].slice(0, max);
}

/* ── Gợi ý khi gắn task ↔ bài (LinkPicker) ─────────────────── */
// Từ nối / động từ chung không nói lên chủ đề ("Làm …", "… cho …")
const TITLE_STOPWORDS = new Set(['va', 'cua', 'cho', 'cac', 'nhung', 'mot', 'la', 'co', 'khong', 'de', 'voi', 'tu', 'trong', 'nay', 'lam', 've', 'the', 'and', 'for', 'to', 'of', 'in']);
const titleWords = s => new Set(normalizeVi(s).split(/[^a-z0-9]+/).filter(w => w.length >= 2 && !TITLE_STOPWORDS.has(w)));

/**
 * Items whose title shares words with `title` (no diacritics, stopwords dropped), most shared words
 * first; ties keep input order. Used both ways: bài for a task, task for a bài.
 * ponytail: plain shared-word count; rank by rarity (TF-IDF) if suggestions get noisy.
 */
export function suggestByTitle(title, items, limit = 3) {
  const want = titleWords(title);
  if (!want.size) return [];
  return items
    .map(it => ({ it, n: [...titleWords(it.title)].filter(w => want.has(w)).length }))
    .filter(x => x.n > 0)
    .sort((a, b) => b.n - a.n)
    .slice(0, limit)
    .map(x => x.it);
}
