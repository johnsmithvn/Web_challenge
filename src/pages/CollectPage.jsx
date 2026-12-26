import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useCollections } from '../hooks/useCollections';
import { useCollectionTopics } from '../hooks/useCollectionTopics';
import { useUserTasks } from '../hooks/useUserTasks';
import { useTags } from '../hooks/useTags';
import { useCollectionNotes } from '../hooks/useCollectionNotes';
import { useAuth } from '../contexts/AuthContext';
import { useConfirm } from '../components/ConfirmModal';
import SkeletonList from '../components/SkeletonList';
import { useToast } from '../contexts/ToastContext';
import SkyBackground from '../components/SkyBackground';
import { useIsMobile } from '../hooks/useIsMobile';
import '../styles/collect.css';

// Sub-components
import KBSidebar from '../components/kb/KBSidebar';
import KBListView from '../components/kb/KBListView';
import KBGalleryView from '../components/kb/KBGalleryView';
import KBGraphView from '../components/kb/KBGraphView';
import KBCanvasView from '../components/kb/KBCanvasView';
import KBReaderView from '../components/kb/KBReaderView';
import KBEditorView from '../components/kb/KBEditorView';
import KBShortcutsModal from '../components/kb/KBShortcutsModal';
import KBLinkModal from '../components/kb/KBLinkModal';
import KBTagModal from '../components/kb/KBTagModal';
import KBTopicModal from '../components/kb/KBTopicModal';
import KBImportModal from '../components/kb/KBImportModal';
import KBOverview from '../components/kb/KBOverview';
import KBTrashView from '../components/kb/KBTrashView';
import KBSnippetsView from '../components/kb/KBSnippetsView';
import KBFireView from '../components/kb/KBFireView';

import { filterArticles, pushRecent, deriveGraph, groupArticles, toggleWikiLink } from '../utils/kbDeriveUtils';

// "Mở gần đây" — per-device convenience, so localStorage (RULES §4: new keys use vl_).
const RECENT_KEY = 'vl_kb_recent';
const readRecent = () => {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY)) || []; } catch { return []; }
};
// Cách tìm của ô tìm (Tìm trong · Gần đúng / Chính xác): tuỳ chọn trên máy, như trên
const SEARCH_OPTS_KEY = 'vl_kb_search';
const DEFAULT_SEARCH_OPTS = { searchIn: 'all', match: 'fuzzy' };
const readSearchOpts = () => {
  try { return { ...DEFAULT_SEARCH_OPTS, ...JSON.parse(localStorage.getItem(SEARCH_OPTS_KEY)) }; } catch { return DEFAULT_SEARCH_OPTS; }
};

// Views Esc / "← Thư viện" can return to.
const LIBRARY_VIEWS = ['overview', 'list', 'gallery', 'graph', 'canvas', 'fire'];

const UNSORTED_HEADING = { kind: 'none', name: 'Chưa xếp', description: 'Bài chưa vào chủ đề nào. Xếp nhanh từng bài ở Tổng quan, hoặc bấm Chọn để gán nhiều bài một lần.' };
const ALL_HEADING = { kind: 'all', name: 'Tất cả bài' };
// Menu "Bộ lọc" của Danh sách: time '' | '7' | '30' | '90' | 'old' (như filterArticles)
const NO_LIST_FILTERS = { linked: false, tasks: false, notes: false, time: '' };
// Tiếp lửa: lời nhắc mở ở cột đọc, tâm trạng đang lọc
const NO_FIRE = { id: null, mood: '' };

// Toast / hộp xác nhận thùng rác: tên bài khi một bài, "N bài" khi nhiều
const countLabel = list => (list.length === 1 ? `"${list[0].title}"` : `${list.length} bài`);

export default function CollectPage() {
  const { user } = useAuth();
  const {
    items, trash, isLoading, fetchItems, addItem, updateItem, updateItems, moveToTrash, restoreFromTrash, deleteForever, setLinkedTask,
  } = useCollections();
  const {
    topics, addTopic, updateTopic, reorderTopics, deleteTopic, mergeTopics, seedStarterTopics,
  } = useCollectionTopics();
  const { tasks, pendingTasks, hasLoaded: tasksLoaded, addTask, linkCollection, unlinkCollection } = useUserTasks();
  const location = useLocation();
  const navigate = useNavigate();
  const { tags: centralTags, addTag: addCentralTag, linkTag, unlinkTag, deleteTag: deleteCentralTag } = useTags();
  const notesHook = useCollectionNotes();
  const { confirm, ConfirmModal } = useConfirm();
  const { showToast } = useToast();

  // Navigation & View state
  const [view, setView] = useState('overview'); // LIBRARY_VIEWS | 'snippets' | 'reader' | 'editor' | 'trash'
  // Sổ lệnh: form Thêm lệnh mở từ nút ＋ của cột trái / phím N; rời Sổ lệnh thì đóng
  const [snipAdding, setSnipAdding] = useState(false);
  // Bài mới viết từ ngăn task ("Viết bài mới cho việc này"): { id, title } của việc — tên việc điền sẵn
  // làm tiêu đề, lưu xong thì gắn bài vào việc. Rời trình soạn là bỏ.
  const [taskForNew, setTaskForNew] = useState(null);
  // Ở đây chứ không trong KBFireView: Sửa / huỷ sửa xong về lại đúng lời nhắc, đúng tâm trạng
  const [fire, setFire] = useState(NO_FIRE);
  const patchFire = useCallback(patch => setFire(f => ({ ...f, ...patch })), []);
  const changeView = useCallback((v) => {
    setView(v);
    setSnipAdding(false);
    setTaskForNew(null);
    if (v === 'fire') setFire(NO_FIRE); // vào từ cột trái: tường mới, chưa mở lời nhắc nào
  }, []);
  // Tổng quan → Tiếp lửa mở sẵn một lời nhắc
  const openFire = useCallback((id) => {
    setFire({ ...NO_FIRE, id });
    setView('fire');
  }, []);
  // Only the id is kept; the bài itself always comes from live data (see selectedArticle below),
  // so topic / status / notes / link changes show in the reader without manual syncing.
  const [selectedId, setSelectedId] = useState(null);
  const [cursor, setCursor] = useState(0);
  const returnViewRef = useRef('overview');
  const [recentIds, setRecentIds] = useState(readRecent);

  // Filters
  const [search, setSearch] = useState('');
  const [searchOpts, setSearchOpts] = useState(readSearchOpts);
  const [topicFilter, setTopicFilter] = useState(''); // '' all · 'none' Chưa xếp · topic id
  const [activeTagIds, setActiveTagIds] = useState([]);
  const [sort, setSort] = useState('new');
  const [filterTaskId, setFilterTaskId] = useState('');
  const [listFilters, setListFilters] = useState(NO_LIST_FILTERS);
  const [groupBy, setGroupBy] = useState('month'); // month | topic | none

  const isMobile = useIsMobile();

  // Điện thoại: KB có hàng trên + tab đáy riêng → ẩn thanh Life Hub + tab đáy chung (như Finance).
  // Chưa đăng nhập thì giữ thanh chung để còn nút đăng nhập.
  useEffect(() => {
    if (!user) return undefined;
    document.body.classList.add('in-knowledge-workspace');
    return () => document.body.classList.remove('in-knowledge-workspace');
  }, [user]);

  // Bulk mode
  const [bulk, setBulk] = useState(false);
  const [picked, setPicked] = useState([]);

  // Modals & Overlays
  const [keysOpen, setKeysOpen] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const [tagsOpen, setTagsOpen] = useState(false);
  const [topicsOpen, setTopicsOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  // Bài vừa bỏ vào thùng rác — ⌘Z trả về
  const [lastTrashed, setLastTrashed] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  // G-key sequence for navigation
  const gSeqRef = useRef('');
  const gTimeoutRef = useRef(null);

  // Initial fetch
  useEffect(() => {
    if (user) fetchItems();
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  const topicById = useMemo(() => new Map(topics.map(t => [t.id, t])), [topics]);

  // Attach topic + linked tasks to items for display. Việc đã tải = chưa xong (cả Bỏ qua) + xong hôm nay;
  // việc xong từ trước không có ở đây — trang đọc đếm phần còn lại từ _linkedTaskIds.
  const articlesWithTasks = useMemo(() => {
    const topTasks = tasks.filter(t => !t.parent_task_id);
    return items.map(item => ({
      ...item,
      _topic: topicById.get(item.topic_id) || null,
      _linkedTasks: topTasks.filter(t => (item._linkedTaskIds || []).includes(t.id)),
    }));
  }, [items, tasks, topicById]);

  const selectedArticle = useMemo(
    () => (selectedId ? articlesWithTasks.find(a => a.id === selectedId) || null : null),
    [articlesWithTasks, selectedId],
  );

  // Tiếp lửa: lời nhắc (bài type 'quote') ở góc riêng. Mọi màn khác của thư viện, số đếm và hàng thẻ chỉ thấy
  // bài thường (library); articlesWithTasks giữ đủ để trình soạn / trang đọc vẫn tìm được lời nhắc.
  const { library, reminders } = useMemo(() => {
    const split = { library: [], reminders: [] };
    articlesWithTasks.forEach(a => (a.type === 'quote' ? split.reminders : split.library).push(a));
    return split;
  }, [articlesWithTasks]);
  const fireOpen = reminders.some(r => r.id === fire.id);

  // Tags used by Knowledge bài only — the filter row must not show Finance/Tasks tags (nor Tiếp lửa's moods).
  // Central tags give the current name/colour; the tag manager still works on all tags.
  const kbTags = useMemo(() => {
    const central = new Map(centralTags.map(t => [t.id, t]));
    const used = new Map();
    library.forEach(i => (i._tags || []).forEach(t => { if (t?.id) used.set(t.id, central.get(t.id) || t); }));
    return [...used.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [library, centralTags]);

  // Bài per topic for the chip row and the topic manager
  const topicCounts = useMemo(() => {
    const counts = { all: 0, none: 0 };
    library.forEach(i => {
      if (i.type === 'inbox' || i.status === 'archived') return;
      counts.all += 1;
      const key = i.topic_id || 'none';
      counts[key] = (counts[key] || 0) + 1;
    });
    return counts;
  }, [library]);

  // [[wiki]] links across the whole kho: the "N liên kết" count and the "Có liên kết" filter
  const wikiEdges = useMemo(() => deriveGraph(library, { inferTagLinks: false }).edges, [library]);
  const linkedIds = useMemo(() => new Set(wikiEdges.flatMap(e => [e.from, e.to])), [wikiEdges]);

  // Grouped for the list; the flat order (J/K, ↑↓ in the reader, Gallery) follows the groups
  const groups = useMemo(() => groupArticles(filterArticles(library, {
    q: search,
    ...searchOpts,
    tags: activeTagIds,
    sort,
    taskId: filterTaskId,
    topic: topicFilter,
    linked: listFilters.linked ? linkedIds : null,
    withTasks: listFilters.tasks,
    withNotes: listFilters.notes,
    time: listFilters.time,
  }), groupBy, { topics }), [
    library, search, searchOpts, activeTagIds, sort, filterTaskId, topicFilter, listFilters, linkedIds, groupBy, topics,
  ]);
  const filteredArticles = useMemo(() => groups.flatMap(g => g.items), [groups]);

  // Hàng thẻ đầu danh sách đếm trong phạm vi chủ đề, không theo bộ lọc —
  // lọc thì hàng thẻ vẫn đứng yên, không làm cả danh sách nhảy
  const scopeTagCounts = useMemo(() => {
    const counts = {};
    filterArticles(library, { topic: topicFilter })
      .forEach(a => (a._tags || []).forEach(t => { counts[t.id] = (counts[t.id] || 0) + 1; }));
    return counts;
  }, [library, topicFilter]);

  // Sơ đồ / Canvas: chỉ lọc theo chủ đề
  const topicArticles = useMemo(
    () => filterArticles(library, { topic: topicFilter }),
    [library, topicFilter],
  );

  // Filters inside the list ("Xoá lọc"); the topic scope is the sidebar's
  const listFiltering = !!(search || Object.values(listFilters).some(Boolean) || activeTagIds.length > 0 || filterTaskId);
  const hasFilter = listFiltering || !!topicFilter;

  const changeSearchOpts = useCallback((opts) => {
    setSearchOpts(opts);
    setCursor(0);
    try { localStorage.setItem(SEARCH_OPTS_KEY, JSON.stringify(opts)); } catch { /* storage off: lives in memory */ }
  }, []);

  const clearListFilters = useCallback(() => {
    setSearch('');
    setListFilters(NO_LIST_FILTERS);
    setActiveTagIds([]);
    setFilterTaskId('');
    setCursor(0);
  }, []);

  const clearFilters = useCallback(() => {
    clearListFilters();
    setTopicFilter('');
  }, [clearListFilters]);

  // Heading above the list: topic page, Chưa xếp, or Tất cả bài
  const currentTopic = topicById.get(topicFilter) || null;
  const listHeading = currentTopic
    ? { kind: 'topic', name: currentTopic.name, description: currentTopic.description, color: currentTopic.color, count: topicCounts[currentTopic.id] || 0 }
    : topicFilter === 'none' ? { ...UNSORTED_HEADING, count: topicCounts.none }
      : { ...ALL_HEADING, count: topicCounts.all };

  // "Xếp nhanh" lives in Tổng quan, which shows every bài
  const goQuickSort = useCallback(() => {
    setTopicFilter('');
    setView('overview');
  }, []);

  // Chip row / Tổng quan / Thùng rác / Tiếp lửa → list filtered to one topic
  const chooseTopic = useCallback((topicId) => {
    setTopicFilter(topicId);
    setCursor(0);
    if (['overview', 'trash', 'snippets', 'fire'].includes(view)) setView('list');
  }, [view]);

  const openTrash = useCallback(() => {
    setTopicFilter('');
    setView('trash');
  }, []);

  // Tag filter toggle
  const toggleTag = useCallback((tagId) => {
    setActiveTagIds(prev => prev.includes(tagId) ? prev.filter(id => id !== tagId) : [...prev, tagId]);
    setCursor(0);
  }, []);

  // Bulk handlers
  const togglePick = useCallback((id) => {
    setPicked(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  }, []);

  const selectAll = useCallback(() => {
    setPicked(filteredArticles.map(a => a.id));
  }, [filteredArticles]);

  const deselectAll = useCallback(() => {
    setPicked([]);
  }, []);

  // Khôi phục (Hoàn tác, ⌘Z, nút ở Thùng rác) — luôn xoá bộ nhớ ⌘Z
  const restoreTrashed = useCallback(async (list) => {
    setLastTrashed(null);
    if (await restoreFromTrash(list)) showToast(`Đã khôi phục ${countLabel(list)}`);
  }, [restoreFromTrash, showToast]);

  // Xoá = bỏ vào Thùng rác: lấy lại được nên không hỏi
  const trashArticles = useCallback(async (ids) => {
    const list = items.filter(i => ids.includes(i.id));
    if (!(await moveToTrash(list))) {
      showToast('Không xoá được. Thử lại.');
      return;
    }
    setLastTrashed(list);
    showToast(`Đã chuyển ${countLabel(list)} vào thùng rác`, {
      actionLabel: 'Hoàn tác (⌘Z)',
      onAction: () => restoreTrashed(list),
    });
  }, [items, moveToTrash, restoreTrashed, showToast]);

  const handleBulkDelete = useCallback(() => {
    if (picked.length === 0) return;
    trashArticles(picked);
    setPicked([]);
    setBulk(false);
  }, [picked, trashArticles]);

  const handleBulkAssign = useCallback(async (topicId) => {
    if (picked.length === 0) return;
    if (!(await updateItems(picked, { topic_id: topicId }))) {
      showToast('Không gán được chủ đề. Thử lại.');
      return;
    }
    showToast(`Đã chuyển ${picked.length} bài vào ${topicId ? topicById.get(topicId)?.name : 'Chưa xếp'}`);
    setPicked([]);
    setBulk(false);
  }, [picked, updateItems, topicById, showToast]);

  // Topic manager: confirm the destructive ones, then reload bài (their topic_id changed in the DB)
  const handleDeleteTopic = useCallback(async (topic) => {
    const n = topicCounts[topic.id] || 0;
    const ok = await confirm({
      title: `Xóa chủ đề "${topic.name}"?`,
      message: n ? `${n} bài trong chủ đề này sẽ về Chưa xếp. Bài không bị xóa.` : 'Chủ đề đang trống.',
      confirmLabel: 'Xóa chủ đề',
      danger: true,
    });
    if (!ok) return;
    if (!(await deleteTopic(topic.id))) {
      showToast('Không xóa được chủ đề. Thử lại.');
      return;
    }
    if (topicFilter === topic.id) setTopicFilter('');
    fetchItems();
  }, [topicCounts, confirm, deleteTopic, showToast, topicFilter, fetchItems]);

  const handleMergeTopic = useCallback(async (from, to) => {
    const n = topicCounts[from.id] || 0;
    const ok = await confirm({
      title: `Gộp "${from.name}" vào "${to.name}"?`,
      message: `${n} bài sẽ chuyển sang ${to.name}, rồi chủ đề ${from.name} bị xóa.`,
      confirmLabel: 'Gộp',
    });
    if (!ok) return;
    if (!(await mergeTopics(from.id, to.id))) {
      showToast('Không gộp được chủ đề. Thử lại.');
      return;
    }
    if (topicFilter === from.id) setTopicFilter(to.id);
    showToast(`Đã gộp vào ${to.name}`);
    fetchItems();
  }, [topicCounts, confirm, mergeTopics, showToast, topicFilter, fetchItems]);

  // Navigation handlers — reader/editor remember which library view to go back to
  const rememberReturn = useCallback(() => {
    if (LIBRARY_VIEWS.includes(view)) returnViewRef.current = view;
  }, [view]);

  const openReader = useCallback((article) => {
    const idx = filteredArticles.findIndex(a => a.id === article.id);
    if (idx >= 0) setCursor(idx);
    rememberReturn();
    setSelectedId(article.id);
    setView('reader');

    const next = pushRecent(recentIds, article.id);
    setRecentIds(next);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(next)); } catch { /* storage off: list lives in memory */ }
  }, [filteredArticles, rememberReturn, recentIds]);

  const openEditor = useCallback((article = null) => {
    rememberReturn();
    setSelectedId(article?.id ?? null);
    setView('editor');
  }, [rememberReturn]);

  const goLibrary = useCallback(() => {
    setView(returnViewRef.current);
    setSelectedId(null);
    setTaskForNew(null);
  }, []);

  // ── Liên kết task ↔ bài từ trang đọc ──
  // DB + danh sách việc qua useUserTasks; _linkedTaskIds của bài trong kho sửa tại chỗ (setLinkedTask)
  const handleLinkTask = useCallback(async (article, task, linked) => {
    const ok = linked ? await linkCollection(task.id, article) : await unlinkCollection(task.id, article);
    if (ok) setLinkedTask(article.id, task.id, linked);
    else showToast('Không lưu được liên kết. Thử lại.');
    return ok;
  }, [linkCollection, unlinkCollection, setLinkedTask, showToast]);

  const openTask = useCallback(task => navigate('/tasks', { state: { openTaskId: task.id } }), [navigate]);

  const handleCreateTaskFromArticle = useCallback(async (article) => {
    const task = await addTask({ title: article.title, status: 'todo' });
    if (!task?.id) {
      showToast('Không tạo được việc. Thử lại.');
      return;
    }
    if (await handleLinkTask(article, task, true)) {
      showToast(`Đã tạo việc "${article.title}"`, { actionLabel: 'Mở', onAction: () => openTask(task) });
    }
  }, [addTask, handleLinkTask, showToast, openTask]);

  // Đến từ trang Nhiệm vụ: mở một bài (thẻ bài trong ngăn task) hoặc viết bài mới cho một việc.
  // Đợi kho tải xong để tìm được bài; xong thì xoá state để quay lại / tải lại không mở lần nữa.
  const routeState = location.state;
  useEffect(() => {
    if (!routeState || isLoading) return;
    if (routeState.newArticleForTask) {
      rememberReturn();
      setSelectedId(null);
      setTaskForNew(routeState.newArticleForTask);
      setView('editor');
    } else if (routeState.openArticleId) {
      const article = articlesWithTasks.find(a => a.id === routeState.openArticleId);
      if (article) openReader(article);
      else showToast('Không thấy bài này. Có thể bài đã ở thùng rác.');
    }
    navigate(location.pathname, { replace: true, state: null });
  }, [routeState, isLoading, articlesWithTasks, openReader, rememberReturn, showToast, navigate, location.pathname]);

  const handleDeleteArticle = useCallback((article) => {
    if (view === 'reader') goLibrary();
    trashArticles([article.id]);
  }, [view, goLibrary, trashArticles]);

  // ⌘Z — trả lại lần bỏ vào thùng rác gần nhất
  const handleUndo = useCallback(() => {
    if (lastTrashed) restoreTrashed(lastTrashed);
  }, [lastTrashed, restoreTrashed]);

  const handleDeleteForever = useCallback(async (list) => {
    const ok = await confirm({
      title: `Xoá vĩnh viễn ${countLabel(list)}?`,
      message: 'Bài và ghi chú của bài mất hẳn, không khôi phục được.',
      confirmLabel: 'Xoá vĩnh viễn',
      danger: true,
    });
    if (!ok) return;
    setLastTrashed(null); // ⌘Z không được trả về bài đã xoá hẳn
    if (!(await deleteForever(list.map(i => i.id)))) showToast('Không xoá được. Thử lại.');
  }, [confirm, deleteForever, showToast]);

  const handleAssignTopic = useCallback((article, topicId) => updateItem(article.id, { topic_id: topicId }), [updateItem]);

  // Save Article
  const handleSaveArticle = useCallback(async (draft) => {
    setIsSaving(true);
    try {
      const payload = {
        title:          draft.title,
        body:           draft.body,
        body_text:      draft.body_text || '',
        word_count:     draft.word_count || 0,
        content_format: draft.content_format || 'markdown',
        type:           draft.type,
        topic_id:       draft.topic_id || null,
        url:            draft.url || null,
      };

      let savedId;
      if (selectedArticle?.id) {
        if (await updateItem(selectedArticle.id, payload)) savedId = selectedArticle.id;
      } else {
        const created = await addItem({ ...payload, status: 'read' });
        savedId = created?.id;
      }
      if (!savedId) {
        showToast('Không lưu được bài. Thử lại.');
        return;
      }
      // Bài viết từ ngăn task: gắn vào việc đó (fetchItems bên dưới tải lại _linkedTaskIds)
      const linkTask = !selectedArticle?.id && taskForNew;
      const linked = !!linkTask && await linkCollection(linkTask.id, { ...payload, id: savedId });

      // Sync tags via junction table
      if (draft.tags) {
        const draftTagNames = draft.tags.map(t => typeof t === 'string' ? t : t.name);
        const existingTags = selectedArticle?._tags || [];
        const existingNames = existingTags.map(t => t.name);

        // Tags to add
        for (const t of draft.tags) {
          const name = typeof t === 'string' ? t : t.name;
          if (!existingNames.includes(name)) {
            const tagObj = await addCentralTag(name, typeof t === 'string' ? '#8b5cf6' : (t.color || '#8b5cf6'));
            if (tagObj) await linkTag(savedId, tagObj.id, 'collection');
          }
        }

        // Tags to remove
        for (const t of existingTags) {
          if (!draftTagNames.includes(t.name)) {
            await unlinkTag(savedId, t.id, 'collection');
          }
        }
      }

      await fetchItems();
      showToast(linked ? `Đã lưu "${draft.title}" và gắn vào việc "${linkTask.title}"` : `Đã lưu "${draft.title}"`);

      // Lời nhắc (Trích dẫn) về lại Tiếp lửa, mở đúng lời nhắc đó; bài thường mở trang đọc
      setTaskForNew(null);
      if (draft.type === 'quote') {
        setFire(f => ({ ...f, id: savedId }));
        setSelectedId(null);
        setView('fire');
      } else {
        setSelectedId(savedId);
        setView('reader');
      }
    } finally {
      setIsSaving(false);
    }
  }, [selectedArticle, taskForNew, updateItem, addItem, addCentralTag, linkTag, unlinkTag, linkCollection, fetchItems, showToast]);

  // Toggle wiki link in article
  // (trình soạn tự giữ hộp này trên bản nháp — xem KBEditorView)
  const handleToggleWikiLink = useCallback(async (targetArticle) => {
    const body = selectedArticle.body || '';
    showToast(body.includes(`[[${targetArticle.title}]]`)
      ? `Đã gỡ liên kết tới "${targetArticle.title}"`
      : `Đã nối tới "${targetArticle.title}"`);
    await updateItem(selectedArticle.id, { body: toggleWikiLink(body, targetArticle.title) });
  }, [selectedArticle, updateItem, showToast]);

  // Keyboard Shortcuts Handler (Global)
  useEffect(() => {
    const handleKeyDown = (e) => {
      const isTyping = ['INPUT', 'TEXTAREA'].includes(e.target.tagName) || e.target.isContentEditable;
      const mod = e.metaKey || e.ctrlKey;

      // ⌘Z — Undo delete (not while typing: there ⌘Z undoes text)
      if (mod && e.key.toLowerCase() === 'z' && lastTrashed && !isTyping) {
        e.preventDefault();
        handleUndo();
        return;
      }

      const modalOpen = keysOpen || linkOpen || tagsOpen || topicsOpen || importOpen;

      // Escape key priority chain
      if (e.key === 'Escape') {
        if (modalOpen) {
          setKeysOpen(false);
          setLinkOpen(false);
          setTagsOpen(false);
          setTopicsOpen(false);
          setImportOpen(false);
          return;
        }
        if (isTyping) {
          e.target.blur();
          return;
        }
        if (view === 'reader' || view === 'editor') {
          goLibrary();
          return;
        }
        if (view === 'fire') {
          if (fireOpen) patchFire({ id: null });
          else changeView('overview');
          return;
        }
        if (view === 'graph' || view === 'canvas' || view === 'trash' || view === 'snippets') {
          changeView('overview');
          return;
        }
        if (bulk) {
          setBulk(false);
          setPicked([]);
          return;
        }
        if (hasFilter) {
          clearFilters();
          return;
        }
        return;
      }

      // Page shortcuts never act behind an open dialog
      if (isTyping || modalOpen) return;

      const k = e.key.toLowerCase();

      // G-sequence navigation
      if (gSeqRef.current === 'g') {
        gSeqRef.current = '';
        clearTimeout(gTimeoutRef.current);
        const target = { t: 'overview', l: 'list', g: 'graph', c: 'canvas', q: 'gallery', s: 'snippets' }[k];
        if (target) { changeView(target); return; }
      }
      if (k === 'g') {
        gSeqRef.current = 'g';
        clearTimeout(gTimeoutRef.current);
        gTimeoutRef.current = setTimeout(() => { gSeqRef.current = ''; }, 1200);
        return;
      }

      // Single-key shortcuts
      if (k === '?') { e.preventDefault(); setKeysOpen(true); return; }

      // Sổ lệnh: N thêm lệnh; phím của bài (J/K, E, V, ⌫…) không chạy ở đây
      if (view === 'snippets') {
        if (k === 'n') { e.preventDefault(); setSnipAdding(true); }
        return;
      }
      // Tiếp lửa: N viết bài mới; phím của danh sách (J/K, E, V, ⌫…) không chạy ở đây
      if (view === 'fire') {
        if (k === 'n') { e.preventDefault(); openEditor(null); }
        return;
      }
      if (k === 'n') { e.preventDefault(); openEditor(null); return; }
      if (k === 'v') { setBulk(b => !b); setPicked([]); return; }

      // Cursor movement (J/K)
      if (k === 'j') {
        e.preventDefault();
        if (view === 'reader') {
          const nextIdx = Math.min(filteredArticles.length - 1, cursor + 1);
          setCursor(nextIdx);
          if (filteredArticles[nextIdx]) setSelectedId(filteredArticles[nextIdx].id);
        } else {
          setCursor(c => Math.min(filteredArticles.length - 1, c + 1));
        }
        return;
      }
      if (k === 'k') {
        e.preventDefault();
        if (view === 'reader') {
          const prevIdx = Math.max(0, cursor - 1);
          setCursor(prevIdx);
          if (filteredArticles[prevIdx]) setSelectedId(filteredArticles[prevIdx].id);
        } else {
          setCursor(c => Math.max(0, c - 1));
        }
        return;
      }

      // Enter to open cursor article
      if (e.key === 'Enter' && view === 'list' && filteredArticles[cursor]) {
        e.preventDefault();
        openReader(filteredArticles[cursor]);
        return;
      }

      // E to edit current or cursor article
      if (k === 'e') {
        const target = view === 'reader' ? selectedArticle : filteredArticles[cursor];
        if (target) {
          e.preventDefault();
          openEditor(target);
        }
        return;
      }

      // Delete cursor article
      if (e.key === 'Backspace' && view === 'list' && filteredArticles[cursor]) {
        e.preventDefault();
        handleDeleteArticle(filteredArticles[cursor]);
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [keysOpen, linkOpen, tagsOpen, topicsOpen, importOpen, view, bulk, hasFilter, lastTrashed, cursor, filteredArticles, selectedArticle, openEditor, openReader, goLibrary, handleDeleteArticle, handleUndo, clearFilters, changeView, fireOpen, patchFire]);

  if (!user) {
    return (
      <div className="kb-page">
        <div className="kb-empty kb-empty--page">
          <h2 className="kb-empty__title">Đăng nhập để xem Kho Kiến Thức</h2>
        </div>
      </div>
    );
  }

  const isDoc = view === 'reader' || view === 'editor';

  return (
    <div className="kb-page">
      <SkyBackground isMobile={isMobile} calm />
      {ConfirmModal}

      <div className={`kb-shell${isDoc ? ' kb-shell--doc' : ''}`}>
      {/* Cột trái — ẩn ở trang đọc / soạn để có chỗ đọc */}
      {!isDoc && (
        <KBSidebar
          isMobile={isMobile}
          view={view}
          onViewChange={changeView}
          search={search}
          onSearchChange={q => { setSearch(q); setCursor(0); }}
          articleCount={topicCounts.all}
          linkCount={wikiEdges.length}
          onNewArticle={view === 'snippets' ? () => setSnipAdding(true) : () => openEditor(null)}
          onOpenImport={() => setImportOpen(true)}
          topics={topics}
          topicFilter={topicFilter}
          onTopicFilter={chooseTopic}
          topicCounts={topicCounts}
          fireCount={reminders.length}
          trashCount={trash.length}
          trashOpen={view === 'trash'}
          onOpenTrash={openTrash}
          onManageTopics={() => setTopicsOpen(true)}
        />
      )}

      {/* Content views */}
      <main className="kb-content">
        {view === 'snippets' ? (
          // Bảng riêng, không chờ bài Knowledge tải xong
          <KBSnippetsView search={search} adding={snipAdding} onAddingChange={setSnipAdding} />
        ) : isLoading ? (
          <SkeletonList rows={6} gap="6px" label="Đang tải kho kiến thức" />
        ) : view === 'trash' ? (
          <KBTrashView
            items={trash}
            onRestore={item => restoreTrashed([item])}
            onDelete={item => handleDeleteForever([item])}
            onEmpty={() => handleDeleteForever(trash)}
          />
        ) : view === 'fire' ? (
          <KBFireView
            reminders={reminders}
            search={search}
            fire={fire}
            onFire={patchFire}
            onEdit={openEditor}
            onDelete={r => { patchFire({ id: null }); trashArticles([r.id]); }}
            onOpenImport={() => setImportOpen(true)}
            onNew={() => openEditor(null)}
          />
        ) : view === 'overview' && !search.trim() ? (
          <KBOverview
            articles={library}
            reminders={reminders}
            onOpenFire={openFire}
            topics={topics}
            topicCounts={topicCounts}
            recentIds={recentIds}
            keysDisabled={keysOpen || linkOpen || tagsOpen || topicsOpen || importOpen}
            onOpenReader={openReader}
            onOpenTopic={chooseTopic}
            onManageTopics={() => setTopicsOpen(true)}
            onNewArticle={() => openEditor(null)}
            onAssign={handleAssignTopic}
            linkCount={wikiEdges.length}
            onOpenGraph={() => setView('graph')}
          />
        ) : view === 'list' || view === 'overview' ? (
          // Tổng quan + đang gõ tìm → kết quả hiện như Danh sách
          <KBListView
            groups={groups}
            total={filteredArticles.length}
            scopeTags={kbTags}
            tagCounts={scopeTagCounts}
            topics={topics}
            heading={listHeading}
            unsortedCount={topicCounts.none}
            onManageTopics={() => setTopicsOpen(true)}
            onManageTags={() => setTagsOpen(true)}
            onQuickSort={goQuickSort}
            onNewArticle={() => openEditor(null)}
            cursorId={filteredArticles[cursor]?.id}
            activeTagIds={activeTagIds}
            onToggleTag={toggleTag}
            filters={listFilters}
            onFilters={f => { setListFilters(f); setCursor(0); }}
            groupBy={groupBy}
            onGroupBy={g => { setGroupBy(g); setCursor(0); }}
            sort={sort}
            onSort={setSort}
            bulk={bulk}
            onToggleBulk={() => { setBulk(b => !b); setPicked([]); }}
            picked={picked}
            onTogglePick={togglePick}
            onSelectAll={selectAll}
            onDeselectAll={deselectAll}
            onBulkAssign={handleBulkAssign}
            onBulkDelete={handleBulkDelete}
            onOpenReader={openReader}
            onOpenEditor={openEditor}
            onDelete={handleDeleteArticle}
            onAssignTopic={handleAssignTopic}
            onCreateTask={handleCreateTaskFromArticle}
            pickTasks={pendingTasks}
            onLinkTask={handleLinkTask}
            filtering={listFiltering}
            onClearFilter={clearListFilters}
            // Hàng "Tìm trong" chỉ hiện khi đang gõ chữ tìm; '#thẻ' luôn tìm theo tên thẻ
            searchOpts={search.trim() && !search.trim().startsWith('#') ? searchOpts : null}
            onSearchOpts={changeSearchOpts}
          />
        ) : view === 'gallery' ? (
          <KBGalleryView
            articles={filteredArticles}
            onOpenReader={openReader}
          />
        ) : view === 'graph' ? (
          <KBGraphView
            articles={topicArticles}
            topics={topics}
            onOpenReader={openReader}
          />
        ) : view === 'canvas' ? (
          <KBCanvasView
            articles={topicArticles}
            onOpenReader={openReader}
          />
        ) : view === 'reader' && selectedArticle ? (
          <KBReaderView
            article={selectedArticle}
            allArticles={library}
            topics={topics}
            onBack={goLibrary}
            onPrev={cursor > 0 ? () => {
              const idx = cursor - 1;
              setCursor(idx);
              setSelectedId(filteredArticles[idx].id);
            } : null}
            onNext={cursor < filteredArticles.length - 1 ? () => {
              const idx = cursor + 1;
              setCursor(idx);
              setSelectedId(filteredArticles[idx].id);
            } : null}
            onEdit={() => openEditor(selectedArticle)}
            onDelete={() => handleDeleteArticle(selectedArticle)}
            onAssignTopic={topicId => handleAssignTopic(selectedArticle, topicId)}
            onNotesChange={() => fetchItems()}
            notesHook={notesHook}
            onOpenArticle={openReader}
            onOpenGraph={() => setView('graph')}
            onOpenLinkModal={() => setLinkOpen(true)}
            onUpdateUrl={url => updateItem(selectedArticle.id, { url })}
            pickTasks={pendingTasks}
            tasksLoaded={tasksLoaded}
            onLinkTask={(task, linked) => handleLinkTask(selectedArticle, task, linked)}
            onCreateTask={() => handleCreateTaskFromArticle(selectedArticle)}
            onOpenTask={openTask}
          />
        ) : view === 'editor' ? (
          <KBEditorView
            initial={selectedArticle || (taskForNew && { title: taskForNew.title })}
            onSave={handleSaveArticle}
            onCancel={goLibrary}
            isSaving={isSaving}
            topics={topics}
            allArticles={library}
            isNew={!selectedArticle}
            defaultTopicId={currentTopic?.id ?? null}
            linkOpen={linkOpen}
            onOpenLinkModal={() => setLinkOpen(true)}
            onCloseLinkModal={() => setLinkOpen(false)}
          />
        ) : null}
      </main>
      </div>

      {/* Modals & Overlays */}
      <KBShortcutsModal
        open={keysOpen}
        onClose={() => setKeysOpen(false)}
      />

      <KBLinkModal
        open={linkOpen && view === 'reader'}
        onClose={() => setLinkOpen(false)}
        currentArticle={selectedArticle}
        allArticles={library}
        onToggleLink={handleToggleWikiLink}
      />

      <KBTagModal
        open={tagsOpen}
        onClose={() => setTagsOpen(false)}
        tags={centralTags}
        onAddTag={async (name) => {
          await addCentralTag(name, '#8b5cf6');
          showToast(`Đã thêm thẻ #${name}`);
        }}
        onDeleteTag={async (tag) => {
          if (tag.id) {
            await deleteCentralTag(tag.id);
            showToast(`Đã xóa thẻ #${tag.name}`);
            fetchItems();
          }
        }}
      />

      {topicsOpen && (
        <KBTopicModal
          onClose={() => setTopicsOpen(false)}
          topics={topics}
          counts={topicCounts}
          currentId={topicFilter}
          onSeed={seedStarterTopics}
          onAdd={addTopic}
          onUpdate={updateTopic}
          onReorder={reorderTopics}
          onMerge={handleMergeTopic}
          onDelete={handleDeleteTopic}
        />
      )}

      {importOpen && (
        <KBImportModal
          onClose={() => setImportOpen(false)}
          topics={topics}
          existingArticles={items}
          centralTags={centralTags}
          addItem={addItem}
          updateItem={updateItem}
          addCentralTag={addCentralTag}
          linkTag={linkTag}
          addNote={notesHook.addNote}
          onImported={async ({ successCount, updatedCount = 0, errorCount, mode }) => {
            if (successCount > 0 || updatedCount > 0) await fetchItems();
            if (mode === 'links') {
              if (errorCount > 0) {
                showToast(`Đã gắn ${updatedCount} link · ${errorCount} lỗi`);
              } else if (updatedCount > 0) {
                showToast(`Đã gắn link audio cho ${updatedCount} bài viết`);
              }
              return;
            }
            const totalOk = successCount + updatedCount;
            if (errorCount > 0) {
              showToast(`Đã xử lý ${totalOk} bài · ${errorCount} bài lỗi`);
            } else if (totalOk > 0) {
              const parts = [];
              if (successCount > 0) parts.push(`nhập ${successCount}`);
              if (updatedCount > 0) parts.push(`cập nhật ${updatedCount}`);
              showToast(`Đã ${parts.join(' và ')} bài vào Kho Kiến Thức`);
            }
          }}
        />
      )}
    </div>
  );
}
