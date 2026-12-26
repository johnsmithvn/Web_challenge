/**
 * kbImportUtils.js — Pure helpers for batch-importing Markdown (.md) articles into Knowledge.
 *
 * No Supabase, no React — testable with node:assert/strict.
 */
import { normalizeHttpUrl } from './mediaUtils.js';
import { markdownToPlainText, parseWikiLinks, guessTitle } from './kbDeriveUtils.js';

/** Normalize text for case-, whitespace-, and Unicode-form-insensitive matching. */
export function normalizeMatchKey(text = '') {
  return String(text)
    .normalize('NFC')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

const KNOWN_FILE_EXT_RE = /\.(mp3|mp4|m4a|wav|ogg|aac|flac|webm|md|markdown)$/i;

/** Convert Vietnamese title or filename into a diacritic-free hyphenated slug key. */
export function toSlugKey(text = '') {
  return String(text)
    .trim()
    .replace(KNOWN_FILE_EXT_RE, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function stripQuotes(raw = '') {
  const s = String(raw).trim();
  if (s.length >= 2) {
    if (s.startsWith('"') && s.endsWith('"')) {
      return s.slice(1, -1).replace(/\\"/g, '"').replace(/\\n/g, '\n');
    }
    if (s.startsWith("'") && s.endsWith("'")) {
      return s.slice(1, -1).replace(/''/g, "'");
    }
  }
  return s;
}

function scalarString(val) {
  if (Array.isArray(val)) return val.map(v => String(v || '').trim()).filter(Boolean).join(', ');
  if (val == null) return '';
  return String(val).trim();
}

function parseListValue(raw) {
  const s = String(raw).trim();
  if (!s) return [];
  const inner = (s.startsWith('[') && s.endsWith(']')) ? s.slice(1, -1) : s;
  return inner
    .split(',')
    .map(part => stripQuotes(part))
    .filter(Boolean);
}

/**
 * Parse YAML front matter (`--- ... ---`) at the top of a Markdown file.
 * Supports scalars, quoted strings, inline arrays (`[a, b]`), dash lists (`- item`),
 * and multiline block scalars (`|` / `>`).
 * @param {string} rawText
 * @returns {{ data: Record<string, string | string[]>, body: string }}
 */
export function parseFrontMatter(rawText = '') {
  const text = String(rawText).replace(/^\uFEFF/, '');
  const open = text.match(/^---[ \t]*\r?\n/);
  if (!open) return { data: {}, body: text };

  const rest = text.slice(open[0].length);
  // Empty front matter: `---\n---`
  const immediateClose = rest.match(/^---[ \t]*(?:\r?\n|$)/);
  if (immediateClose) {
    return { data: {}, body: rest.slice(immediateClose[0].length) };
  }

  const closeMatch = rest.match(/\r?\n---[ \t]*(?:\r?\n|$)/);
  if (!closeMatch) return { data: {}, body: text };

  const yamlBlock = rest.slice(0, closeMatch.index);
  const body = rest.slice(closeMatch.index + closeMatch[0].length);
  const data = {};
  const lines = yamlBlock.split(/\r?\n/);

  let activeKey = null;
  let blockMode = null; // null | 'list' | 'literal' | 'folded'
  let blockLines = [];

  const flushBlock = () => {
    if (!activeKey) return;
    if (blockMode === 'literal') {
      data[activeKey] = blockLines.join('\n').trim();
    } else if (blockMode === 'folded') {
      data[activeKey] = blockLines.map(l => l.trim()).filter(Boolean).join(' ').trim();
    }
    activeKey = null;
    blockMode = null;
    blockLines = [];
  };

  for (const line of lines) {
    if (!line.trim() || line.trimStart().startsWith('#')) {
      if (blockMode === 'literal' || blockMode === 'folded') blockLines.push('');
      continue;
    }

    // Continuation line for active list or block scalar
    if (activeKey && /^[ \t]+/.test(line)) {
      const trimmed = line.trim();
      if (blockMode === 'list' || (blockMode === null && trimmed.startsWith('- '))) {
        blockMode = 'list';
        if (!Array.isArray(data[activeKey])) data[activeKey] = [];
        const item = trimmed.replace(/^-\s*/, '');
        const clean = stripQuotes(item);
        if (clean) data[activeKey].push(clean);
        continue;
      }
      if (blockMode === 'literal' || blockMode === 'folded') {
        blockLines.push(trimmed);
        continue;
      }
    }

    flushBlock();

    const kv = line.match(/^([A-Za-z0-9_-]+)[ \t]*:[ \t]*(.*)$/);
    if (!kv) continue;
    const key = kv[1].toLowerCase();
    const val = kv[2].trim();

    if (val === '|' || val === '|-') {
      activeKey = key;
      blockMode = 'literal';
      blockLines = [];
    } else if (val === '>' || val === '>-') {
      activeKey = key;
      blockMode = 'folded';
      blockLines = [];
    } else if (val === '') {
      activeKey = key;
      blockMode = 'list';
      data[key] = [];
    } else if (val.startsWith('[') && val.endsWith(']')) {
      data[key] = parseListValue(val);
    } else {
      data[key] = stripQuotes(val);
    }
  }

  flushBlock();
  return { data, body };
}

function normalizeTags(rawTags) {
  const list = Array.isArray(rawTags) ? rawTags : parseListValue(rawTags || '');
  const seen = new Set();
  const out = [];
  for (const t of list) {
    const clean = String(t).trim().replace(/^#/, '').toLowerCase();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    out.push(clean);
  }
  return out;
}

/** `note:` / `notes:` của front matter → mảng chữ (dùng chung: Nhập .md Knowledge, Nhập review Tủ sách). */
export function normalizeNotes(rawNote, rawNotes) {
  const source = rawNotes !== undefined ? rawNotes : rawNote;
  if (source == null) return [];
  const list = Array.isArray(source) ? source : [source];
  return list.map(n => String(n || '').trim()).filter(Boolean);
}

/**
 * Parse one Markdown file into a structured import candidate.
 * Prioritizes `audio` (when it's a valid HTTP URL) over `url` as `collections.url`.
 * @param {string} rawText
 * @param {string} filename
 */
export function parseMarkdownImport(rawText, filename = '') {
  const { data, body } = parseFrontMatter(rawText);
  const baseName = String(filename).replace(/\.(md|markdown)$/i, '').trim();

  const rawUrl = scalarString(data.url);
  const rawAudio = scalarString(data.audio);
  const audioUrl = /^https?:\/\//i.test(rawAudio) ? (normalizeHttpUrl(rawAudio) || '') : '';
  const sourceUrl = normalizeHttpUrl(rawUrl) || '';
  const localAudioRef = !audioUrl && rawAudio ? rawAudio : '';
  const effectiveUrl = audioUrl || sourceUrl || null;

  const rawType = scalarString(data.type).toLowerCase();
  const type = rawType === 'quote' ? 'quote' : 'note';
  const title = scalarString(data.title) || baseName || (effectiveUrl ? guessTitle(effectiveUrl) : '') || 'Không có tiêu đề';
  const topicName = scalarString(data.topic);
  const tags = normalizeTags(data.tags);
  const notes = normalizeNotes(data.note, data.notes);

  const cleanBody = body.replace(/^(?:\s*\r?\n)+/, '').trimEnd();
  const bodyText = markdownToPlainText(cleanBody);
  const wordCount = bodyText ? bodyText.split(/\s+/).filter(Boolean).length : 0;
  const wikiLinks = parseWikiLinks(cleanBody);

  return {
    filename,
    title,
    topicName,
    tags,
    notes,
    type,
    url: effectiveUrl,
    sourceUrl: sourceUrl || null,
    audioUrl: audioUrl || null,
    localAudioRef,
    body: cleanBody,
    body_text: bodyText,
    word_count: wordCount,
    wikiLinks,
  };
}

/**
 * Match a YAML `topic` name to an existing `collection_topics` row.
 * Never auto-creates topics (app & DB enforce MAX_TOPICS = 8).
 * @returns {string | null}
 */
export function matchTopicByName(topicName, topics = []) {
  const key = normalizeMatchKey(topicName);
  if (!key) return null;
  const found = topics.find(t => normalizeMatchKey(t.name) === key);
  return found ? found.id : null;
}

/**
 * Enrich parsed Markdown candidates with duplicate detection and topic matching for preview.
 */
export function prepareImportItems(parsedFiles = [], existingArticles = [], topics = []) {
  const existingByTitle = new Map();
  for (const a of existingArticles) {
    const key = normalizeMatchKey(a.title);
    if (key && !existingByTitle.has(key)) existingByTitle.set(key, a);
  }

  return parsedFiles.map((item, index) => {
    const matched = existingByTitle.get(normalizeMatchKey(item.title)) || null;
    const isDuplicate = Boolean(matched);
    const topicId = matchTopicByName(item.topicName, topics);
    const topicUnmatched = Boolean(item.topicName && !topicId);

    return {
      ...item,
      key: `${index}-${item.filename || item.title}`,
      topic_id: topicId,
      topicUnmatched,
      isDuplicate,
      existingId: matched?.id || null,
      existingUrl: matched?.url || '',
      selected: !isDuplicate,
      status: 'pending', // 'pending' | 'importing' | 'done' | 'error'
      error: '',
    };
  });
}

/**
 * "Cập nhật bài trùng": what to write onto the existing bài. Content comes from the file; a link or topic the
 * file leaves out keeps the bài's own (audio linked in the app survives an .md whose `audio:` is a local file);
 * tags are only added, never removed. Notes are not touched.
 * @returns {{ patch: Object, addTags: string[] }}
 */
export function duplicateUpdate(row, existing = null) {
  const patch = {
    title: row.title,
    body: row.body,
    body_text: row.body_text,
    word_count: row.word_count,
    content_format: 'markdown',
    type: row.type,
  };
  if (row.url) patch.url = row.url;
  if (row.topic_id) patch.topic_id = row.topic_id;
  const have = new Set((existing?._tags || []).map(t => String(t?.name || '').trim().replace(/^#/, '').toLowerCase()));
  return { patch, addTags: (row.tags || []).filter(t => !have.has(t)) };
}

/* ── Bulk Audio / Drive Link Matching ──────────────────────── */

/**
 * Parse lines pasted from Google Sheets (`Ten file\tLink`), CSV, pipe `|`, or space-separated `name url`.
 * Skips blank lines and header rows without a valid HTTP(S) URL.
 */
export function parseBulkLinkRows(rawText = '') {
  const lines = String(rawText || '').split(/\r?\n/);
  const rows = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    // Extract URL near the end (supports tab, comma, pipe, or whitespace separator)
    const urlMatch = line.match(/(https?:\/\/\S+)\s*$/i);
    if (!urlMatch) continue;

    const cleanUrl = normalizeHttpUrl(urlMatch[1].replace(/^["']|["',;]+$/g, ''));
    if (!cleanUrl) continue;

    const beforeUrl = line.slice(0, urlMatch.index).replace(/[\t,|;]+$/g, '').trim();
    const rawName = stripQuotes(beforeUrl);

    rows.push({
      index: rows.length,
      rawName,
      slugKey: toSlugKey(rawName),
      url: cleanUrl,
    });
  }

  return rows;
}

function scoreSlugMatch(rowSlug, articleSlug) {
  if (!rowSlug || !articleSlug) return 0;
  if (rowSlug === articleSlug) return 100;
  if (rowSlug.length >= 6 && (articleSlug.startsWith(rowSlug) || rowSlug.startsWith(articleSlug))) return 85;
  if (rowSlug.length >= 8 && (articleSlug.includes(rowSlug) || rowSlug.includes(articleSlug))) return 78;

  const rowTokens = new Set(rowSlug.split('-').filter(t => t.length >= 2));
  const artTokens = new Set(articleSlug.split('-').filter(t => t.length >= 2));
  if (rowTokens.size === 0 || artTokens.size === 0) return 0;

  let shared = 0;
  for (const t of rowTokens) {
    if (artTokens.has(t)) shared += 1;
  }
  const minSize = Math.min(rowTokens.size, artTokens.size);
  if (shared >= 2 && shared / minSize >= 0.6) {
    return 60 + Math.round((shared / Math.max(rowTokens.size, artTokens.size)) * 18);
  }
  return 0;
}

/**
 * Match parsed `Ten file | Link` rows against existing Knowledge articles by normalized slug.
 */
export function matchBulkLinksToArticles(linkRows = [], articles = []) {
  const candidates = articles.map(a => ({
    article: a,
    slug: toSlugKey(a.title || ''),
  }));

  return linkRows.map((row, idx) => {
    let best = null;
    let bestScore = 0;
    for (const c of candidates) {
      const score = scoreSlugMatch(row.slugKey, c.slug);
      if (score > bestScore) {
        bestScore = score;
        best = c.article;
      }
    }

    const matchedId = bestScore >= 60 ? best.id : '';
    const existingCleanUrl = best ? (normalizeHttpUrl(best.url) || '') : '';
    const alreadySameUrl = Boolean(matchedId && existingCleanUrl === row.url);

    return {
      key: `link-${idx}-${row.slugKey || idx}`,
      rawName: row.rawName || row.url,
      slugKey: row.slugKey,
      url: row.url,
      targetId: matchedId,
      matchKind: matchedId ? 'auto' : 'none',
      score: bestScore,
      alreadySameUrl,
      selected: Boolean(matchedId && !alreadySameUrl),
      status: 'pending',
      error: '',
    };
  });
}

/* ── Export Knowledge Backup (.md + drive-audio-map.csv ZIP) ─ */

function quoteYamlScalar(val = '') {
  const s = String(val).replace(/\r?\n/g, ' ').trim();
  if (!s) return '""';
  return `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

function isDriveOrAudioUrl(url = '') {
  const u = String(url).toLowerCase();
  return u.includes('drive.google.com')
    || u.includes('googleusercontent.com')
    || u.includes('#audio')
    || /\.(mp3|m4a|ogg|wav|aac|flac|webm)(\?|$)/i.test(u);
}

/**
 * Serialize one Knowledge collection item into Markdown with YAML front matter
 * round-trippable back into `parseMarkdownImport`.
 */
export function articleToMarkdown(article, topicNameById = new Map()) {
  const lines = ['---'];
  lines.push(`title: ${quoteYamlScalar(article.title || 'Không có tiêu đề')}`);

  const topicName = article.topic_id ? topicNameById.get(article.topic_id) : '';
  if (topicName) lines.push(`topic: ${topicName}`);

  const tags = (article._tags || []).map(t => t?.name).filter(Boolean);
  if (tags.length > 0) lines.push(`tags: [${tags.join(', ')}]`);

  if (article.url) {
    const field = isDriveOrAudioUrl(article.url) ? 'audio' : 'url';
    lines.push(`${field}: ${article.url}`);
  }
  if (article.type === 'quote') lines.push('type: quote');

  const notes = (article._notes || []).map(n => String(n?.content || '').trim()).filter(Boolean);
  if (notes.length > 0) {
    lines.push('notes:');
    for (const note of notes) {
      lines.push(`  - ${quoteYamlScalar(note)}`);
    }
  }
  lines.push('---', '');

  const rawBody = article.content_format === 'tiptap'
    ? (article.body_text || '')
    : (article.body || article.body_text || '');

  return `${lines.join('\n')}${String(rawBody).trimEnd()}\n`;
}

function csvCell(val = '') {
  const s = String(val ?? '');
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/**
 * Build backup files: `<slug>.md` for every article + `drive-audio-map.csv` mapping index.
 */
export function buildKnowledgeBackupEntries(articles = [], topics = []) {
  const topicNameById = new Map((topics || []).map(t => [t.id, t.name]));
  const usedNames = new Set();
  const entries = [];
  const csvRows = ['Slug,Title,Topic,URL'];

  for (const article of articles) {
    const base = toSlugKey(article.title || '') || `bai-${article.id?.slice(0, 8) || entries.length + 1}`;
    let slug = base;
    let suffix = 2;
    while (usedNames.has(`${slug}.md`)) {
      slug = `${base}-${suffix}`;
      suffix += 1;
    }
    usedNames.add(`${slug}.md`);

    entries.push({
      name: `${slug}.md`,
      content: articleToMarkdown(article, topicNameById),
    });

    const topicName = article.topic_id ? (topicNameById.get(article.topic_id) || '') : '';
    csvRows.push([
      csvCell(slug),
      csvCell(article.title || ''),
      csvCell(topicName),
      csvCell(article.url || ''),
    ].join(','));
  }

  entries.push({
    name: 'drive-audio-map.csv',
    content: `\uFEFF${csvRows.join('\r\n')}\r\n`,
  });

  return entries;
}

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    }
    t[i] = c >>> 0;
  }
  return t;
})();

function crc32(bytes) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < bytes.length; i += 1) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
  }
  return (c ^ 0xFFFFFFFF) >>> 0;
}

/**
 * Create a standard uncompressed (Store mode) ZIP byte buffer with UTF-8 filenames.
 * Zero external dependencies.
 * @param {Array<{ name: string, content: string | Uint8Array }>} files
 * @returns {Uint8Array}
 */
export function buildStoreZipBytes(files = []) {
  const enc = new TextEncoder();
  const now = new Date();
  const dosTime = ((now.getHours() & 0x1F) << 11) | ((now.getMinutes() & 0x3F) << 5) | ((now.getSeconds() >> 1) & 0x1F);
  const dosDate = (((Math.max(1980, now.getFullYear()) - 1980) & 0x7F) << 9) | (((now.getMonth() + 1) & 0x0F) << 5) | (now.getDate() & 0x1F);

  const localChunks = [];
  const centralChunks = [];
  let offset = 0;

  for (const f of files) {
    const nameBytes = enc.encode(f.name);
    const dataBytes = f.content instanceof Uint8Array ? f.content : enc.encode(f.content || '');
    const crc = crc32(dataBytes);

    const local = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034B50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true); // UTF-8 flag
    lv.setUint16(8, 0, true); // Store (no compression)
    lv.setUint16(10, dosTime, true);
    lv.setUint16(12, dosDate, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, dataBytes.length, true);
    lv.setUint32(22, dataBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    local.set(nameBytes, 30);

    const central = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014B50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, dosTime, true);
    cv.setUint16(14, dosDate, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, dataBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    central.set(nameBytes, 46);

    localChunks.push(local, dataBytes);
    centralChunks.push(central);
    offset += local.length + dataBytes.length;
  }

  let centralSize = 0;
  for (const c of centralChunks) centralSize += c.length;

  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054B50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalSize = offset + centralSize + eocd.length;
  const out = new Uint8Array(totalSize);
  let pos = 0;
  for (const chunk of localChunks) {
    out.set(chunk, pos);
    pos += chunk.length;
  }
  for (const chunk of centralChunks) {
    out.set(chunk, pos);
    pos += chunk.length;
  }
  out.set(eocd, pos);
  return out;
}
