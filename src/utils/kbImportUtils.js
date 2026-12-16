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

function normalizeNotes(rawNote, rawNotes) {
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
  const existingTitles = new Set(
    existingArticles.map(a => normalizeMatchKey(a.title)).filter(Boolean),
  );

  return parsedFiles.map((item, index) => {
    const isDuplicate = existingTitles.has(normalizeMatchKey(item.title));
    const topicId = matchTopicByName(item.topicName, topics);
    const topicUnmatched = Boolean(item.topicName && !topicId);

    return {
      ...item,
      key: `${index}-${item.filename || item.title}`,
      topic_id: topicId,
      topicUnmatched,
      isDuplicate,
      selected: !isDuplicate,
      status: 'pending', // 'pending' | 'importing' | 'done' | 'error'
      error: '',
    };
  });
}
