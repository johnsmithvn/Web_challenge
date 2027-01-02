import { useCallback, useEffect, useMemo, useRef, useState, lazy, Suspense } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { usePlaces } from '../hooks/usePlaces';
import { useTrips } from '../hooks/useTrips';
import { useCollections } from '../hooks/useCollections';
import { useIsMobile } from '../hooks/useIsMobile';
import { useConfirm } from '../components/ConfirmModal';
import SkyBackground from '../components/SkyBackground';
import SkeletonList from '../components/SkeletonList';
import AppIcon from '../components/AppIcon';
import ActionMenu from '../components/ActionMenu';
import PlaceCard from '../components/places/PlaceCard';
import PlaceCaptureSheet from '../components/places/PlaceCaptureSheet';
import PlaceVisitSheet from '../components/places/PlaceVisitSheet';
import PlaceDetail from '../components/places/PlaceDetail';
import PlacesMap from '../components/places/PlacesMap';
import PlacesLayer from '../components/places/PlacesLayer';
import TripCard from '../components/places/TripCard';
import TripSheet from '../components/places/TripSheet';
import { KINDS, OCCASIONS, kindOf, DEFAULT_FINANCE_CATS } from '../components/places/placesData';
import { mergeCategoryOverrides } from '../utils/financeLogic';
import { formatTripRange } from '../utils/tripLogic';
import {
  filterPlaces, sortPlaces, placeState, areaOptions, nearbyClusters, formatDistance, directionsUrl, timeAgo,
} from '../utils/placeLogic';
import { toDateStr } from '../utils/dateUtils';
import '../styles/places.css';

// Hộp Hẹn ngày và trang Chuyến đi kéo useUserTasks → chỉ tải khi mở. Thư viện Leaflet do PlacesMap tự tải lười.
const PlacePlanDialog = lazy(() => import('../components/places/PlacePlanDialog'));
const TripView = lazy(() => import('../components/places/TripView'));

/** Form Lưu chỗ điền sẵn từ Chia sẻ Android (?share=1&title=&text=&url=), hoặc null. */
const shareFromQuery = (search) => {
  const qs = new URLSearchParams(search);
  if (!qs.get('share')) return null;
  const text = qs.get('text') || '';
  const urlInText = text.match(/https?:\/\/\S+/)?.[0] || '';
  const url = qs.get('url') || urlInText;
  const quote = [qs.get('title'), text.replace(urlInText, '')].filter(Boolean).join(' ').trim();
  return { prefill: { url, quote, name: '' } };
};

const isTyping = el => el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);

/**
 * Places — nơi muốn đến & nơi đã qua (docs/FEATURES.md §8b, mockup 2A–2D). Auth-only.
 * Route /places (danh sách + bản đồ), /places/:placeId (chi tiết, Back của điện thoại chạy đúng) và
 * /places/trip/:tripId (Chuyến đi, mockup 2E). Lớp nổi render qua PlacesLayer (portal) để không bị tab đáy che.
 * Chia sẻ Android (manifest share_target) mở /places?share=1&title=&text=&url= → form Lưu chỗ điền sẵn.
 */
export default function PlacesPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const { confirm, ConfirmModal } = useConfirm();
  const isMobile = useIsMobile();
  const navigate = useNavigate();
  const location = useLocation();
  const { placeId, tripId } = useParams();
  const today = toDateStr();

  const {
    places, trash, isLoading, loadError, fetchPlaces, addPlace, updatePlace, archivePlace, restorePlace, deletePlace,
    addSource, deleteSource, visitPlace, updateVisit, deleteVisit, setPlanTask, fetchCategoryOverrides,
  } = usePlaces();
  const tripApi = useTrips();
  const { trips, tripTrash, tripsLoading, tripsError, fetchTrips, addTrip, updateTrip, archiveTrip, restoreTrip, deleteTrip } = tripApi;
  const { addItem: addArticle, fetchLinkOptions } = useCollections();

  // ── Lọc / xem ──
  const [tab, setTab] = useState('want');            // want | visited | trips | map (bản đồ to) | trash
  const [kind, setKind] = useState('');
  const [area, setArea] = useState('');
  const [occasion, setOccasion] = useState('');
  const [query, setQuery] = useState('');
  const [near, setNear] = useState(false);
  const [origin, setOrigin] = useState(null);
  const [locating, setLocating] = useState(false);
  const [mapLayer, setMapLayer] = useState('want');
  const [mapFocus, setMapFocus] = useState(null);
  const [hoveredId, setHoveredId] = useState(null);
  const searchRef = useRef(null);

  // ── Hộp thoại ──
  const [capture, setCapture] = useState(() => shareFromQuery(location.search)); // { place?, prefill? }
  const [visiting, setVisiting] = useState(null);    // place
  const [editingVisit, setEditingVisit] = useState(null); // { place, visit }
  const [planning, setPlanning] = useState(null);    // place
  const [menu, setMenu] = useState(null);            // { place, at }
  const [tripSheet, setTripSheet] = useState(null);  // { trip?, prefill? }

  useEffect(() => { if (user) { fetchPlaces(); fetchTrips(); } }, [user, fetchPlaces, fetchTrips]);

  // Điện thoại: Places có thanh trên + tab đáy riêng → ẩn thanh Life Hub + tab đáy chung (như Knowledge / Body).
  // Chưa đăng nhập thì giữ thanh chung để còn nút đăng nhập.
  useEffect(() => {
    if (!user) return undefined;
    document.body.classList.add('in-places-workspace');
    return () => document.body.classList.remove('in-places-workspace');
  }, [user]);
  const [searchOpen, setSearchOpen] = useState(false);   // điện thoại: ô tìm mở dưới thanh trên
  const [filterMenu, setFilterMenu] = useState(null);    // menu chọn Khu vực / Dịp ({ type, at })
  const [topMenu, setTopMenu] = useState(null);          // điện thoại: menu ⋯ của thanh trên ({ at })

  // Danh mục Tài chính theo tuỳ chỉnh của user (tên, mức cần thiết) cho Đánh dấu đã đến / Chốt chuyến
  const [finCats, setFinCats] = useState(DEFAULT_FINANCE_CATS);
  useEffect(() => {
    if (!user) return undefined;
    let alive = true;
    fetchCategoryOverrides().then(rows => { if (alive) setFinCats(mergeCategoryOverrides(DEFAULT_FINANCE_CATS, rows)); });
    return () => { alive = false; };
  }, [user, fetchCategoryOverrides]);

  // Chia sẻ từ Android: form đã mở sẵn lúc vào trang (shareFromQuery); xoá query để tải lại không mở lại.
  useEffect(() => {
    if (new URLSearchParams(location.search).get('share')) navigate(location.pathname, { replace: true });
  }, [location.search, location.pathname, navigate]);

  const list = useMemo(() => {
    if (tab === 'trash' || tab === 'trips') return [];
    const visible = filterPlaces(places, { tab: tab === 'map' ? 'all' : tab, kind, area, occasion, query });
    return sortPlaces(visible, near && origin ? 'near' : 'recent', origin);
  }, [places, tab, kind, area, occasion, query, near, origin]);
  const counts = useMemo(() => {
    let want = 0, visited = 0;
    for (const p of places) placeState(p).state === 'visited' ? visited++ : want++;
    return { want, visited };
  }, [places]);
  const kindCounts = useMemo(() => {
    const scope = filterPlaces(places, { tab: tab === 'visited' ? 'visited' : 'want' });
    const m = {};
    scope.forEach(p => { m[p.kind] = (m[p.kind] || 0) + 1; });
    return m;
  }, [places, tab]);
  const areas = useMemo(() => areaOptions(places), [places]);
  const cluster = useMemo(() => nearbyClusters(filterPlaces(places, { tab: 'want' }))[0] || null, [places]);
  const mapPlaces = useMemo(
    () => (isMobile ? list : filterPlaces(places, { tab: mapLayer, kind, area, occasion, query })),
    [isMobile, list, places, mapLayer, kind, area, occasion, query],
  );
  // Chỗ mới nhất có toạ độ: tâm bản đồ khi chưa có gì khác để căn (thay vì đóng cứng một thành phố)
  const recentCenter = useMemo(() => {
    const p = places.find(x => Number.isFinite(x.lat) && Number.isFinite(x.lng));
    return p ? { lat: p.lat, lng: p.lng } : null;
  }, [places]);
  const missingCoords = useMemo(() => mapPlaces.filter(p => !Number.isFinite(p.lat)).length, [mapPlaces]);
  const detail = placeId ? (places.find(p => p.id === placeId) || null) : null;
  const openTrip = tripId ? (trips.find(t => t.id === tripId) || null) : null;
  // Điểm đến → chuyến (thẻ "Hà Giang loop" có link sang chuyến của nó)
  const tripByPlace = useMemo(() => {
    const m = new Map();
    trips.forEach(t => { if (t.place_id && !m.has(t.place_id)) m.set(t.place_id, t); });
    return m;
  }, [trips]);
  const sortedTrips = useMemo(() => {
    const rank = { planning: 0, booked: 0, done: 1, cancelled: 2 };
    return [...trips].sort((a, b) => rank[a.status] - rank[b.status]
      || (rank[a.status] === 1 ? String(b.start_date || '').localeCompare(String(a.start_date || ''))
        : String(a.start_date || '9999').localeCompare(String(b.start_date || '9999'))));
  }, [trips]);
  const hasFilter = !!(kind || area || occasion || query);

  // ── Vị trí ──
  const locate = useCallback((then) => {
    if (!navigator.geolocation) { showToast('Trình duyệt này không lấy được vị trí.', { icon: 'warning' }); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const o = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setOrigin(o);
        then?.(o);
      },
      (err) => {
        setLocating(false);
        setNear(false);
        showToast(err.code === 1
          ? 'Bạn đã chặn quyền vị trí. Bật lại trong cài đặt trang của trình duyệt để dùng Gần tôi.'
          : 'Chưa lấy được vị trí. Thử lại sau.', { icon: 'warning' });
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  }, [showToast]);

  const toggleNear = () => {
    if (near) { setNear(false); return; }
    setNear(true);
    if (!origin) locate();
  };
  const openFilterMenu = (type, e) => {
    if (filterMenu?.type === type) { setFilterMenu(null); return; }
    const r = e.currentTarget.getBoundingClientRect();
    setFilterMenu({ type, at: { x: r.left, y: r.bottom + 6 } });
  };

  // ── Thao tác ──
  // Mở chi tiết nhớ trang đang đứng (vd trang chuyến) để Đóng quay về đúng chỗ; chi tiết → chi tiết giữ nguyên gốc.
  const openPlace = useCallback((p) => {
    // Máy tính: chi tiết nằm cạnh bản đồ → căn bản đồ vào chỗ vừa mở
    if (!isMobile && Number.isFinite(p.lat) && Number.isFinite(p.lng)) setMapFocus({ points: [p], zoom: 16, at: Date.now() });
    navigate(`/places/${p.id}`, {
      state: { from: location.state?.from || (location.pathname.startsWith('/places/trip/') ? location.pathname : '/places') },
    });
  }, [isMobile, navigate, location.pathname, location.state]);
  const closeDetail = useCallback(() => navigate(location.state?.from || '/places'), [navigate, location.state]);

  const showCluster = useCallback((pts) => {
    setMapFocus({ points: pts, at: Date.now() });
    if (isMobile) { setTab('map'); if (placeId) navigate('/places'); }
  }, [isMobile, placeId, navigate]);

  const handleSave = useCallback(async (fields, source, { plan } = {}) => {
    if (capture?.place) {
      const r = await updatePlace(capture.place.id, fields);
      if (r.error) { showToast(r.error, { icon: 'warning' }); return false; }
      showToast('Đã lưu thay đổi');
      return true;
    }
    const r = await addPlace(fields, source);
    if (r.error) { showToast(r.error, { icon: 'warning' }); return false; }
    showToast(`Đã lưu “${r.data.name}” vào Muốn đến`, { icon: 'checkCircle' });
    if (tab !== 'want' && tab !== 'map') setTab('want');
    if (plan) setPlanning(r.data);
    return true;
  }, [capture, updatePlace, addPlace, showToast, tab]);

  const handleMerge = useCallback(async (existing, source) => {
    if (!source) { showToast(`“${existing.name}” đã có trong danh sách`); openPlace(existing); return true; }
    const r = await addSource(existing.id, source);
    if (r.error) { showToast(r.error, { icon: 'warning' }); return false; }
    showToast(`Đã thêm lời giới thiệu vào “${existing.name}”`);
    openPlace(existing);
    return true;
  }, [addSource, showToast, openPlace]);

  const handleVisit = useCallback(async (visit, finance) => {
    const p = visiting;
    const r = await visitPlace(p.id, visit, finance);
    if (r.error) { showToast(r.error, { icon: 'warning' }); return false; }
    showToast(finance ? `Đã ghi lần đến “${p.name}” · ghi vào Tài chính` : `Đã ghi lần đến “${p.name}”`, { icon: 'checkCircle' });
    return true;
  }, [visiting, visitPlace, showToast]);

  const handleTrash = useCallback(async (p) => {
    const r = await archivePlace(p);
    if (r.error) { showToast(r.error, { icon: 'warning' }); return; }
    if (placeId === p.id) closeDetail();
    showToast(`Đã bỏ “${p.name}” vào thùng rác`);
  }, [archivePlace, showToast, placeId, closeDetail]);

  const handleRestore = useCallback(async (p) => {
    const r = await restorePlace(p);
    if (r.error) showToast(r.error, { icon: 'warning' });
    else showToast(`Đã khôi phục “${p.name}”`);
  }, [restorePlace, showToast]);

  const handleDeleteForever = useCallback(async (p) => {
    const ok = await confirm({
      title: `Xoá vĩnh viễn “${p.name}”?`,
      message: 'Địa điểm, lời giới thiệu và các lần ghé mất hẳn, không khôi phục được. Giao dịch đã ghi bên Tài chính vẫn giữ.',
      confirmLabel: 'Xoá vĩnh viễn',
      danger: true,
    });
    if (!ok) return;
    const r = await deletePlace(p.id);
    if (r.error) showToast(r.error, { icon: 'warning' });
  }, [confirm, deletePlace, showToast]);

  const handleEditVisit = useCallback(async (value) => {
    const { place: p, visit: v } = editingVisit;
    const r = await updateVisit(p.id, v.id, value);
    if (r.error) { showToast(r.error, { icon: 'warning' }); return false; }
    showToast('Đã lưu lần ghé');
    return true;
  }, [editingVisit, updateVisit, showToast]);

  const handleDeleteVisit = useCallback(async (p, v) => {
    const ok = await confirm({
      title: 'Xoá lần ghé này?',
      message: v.finance_tx_id
        ? 'Cảm nhận của lần ghé mất hẳn. Giao dịch đã ghi bên Tài chính KHÔNG bị xoá — xoá ở Tài chính nếu cần.'
        : 'Cảm nhận của lần ghé mất hẳn, không khôi phục được.',
      confirmLabel: 'Xoá',
      danger: true,
    });
    if (!ok) return;
    const r = await deleteVisit(p.id, v.id);
    if (r.error) showToast(r.error, { icon: 'warning' });
  }, [confirm, deleteVisit, showToast]);

  const handleDeleteSource = useCallback(async (p, s) => {
    const ok = await confirm({ title: 'Xoá lời giới thiệu này?', confirmLabel: 'Xoá', danger: true });
    if (!ok) return;
    const r = await deleteSource(p.id, s.id);
    if (r.error) showToast(r.error, { icon: 'warning' });
  }, [confirm, deleteSource, showToast]);

  const handleAddSource = useCallback(async (id, source) => {
    const r = await addSource(id, source);
    if (r.error) { showToast(r.error, { icon: 'warning' }); return false; }
    return true;
  }, [addSource, showToast]);

  const handlePlanned = useCallback(async (task) => {
    const r = await setPlanTask(planning.id, task);
    if (r.error) showToast(r.error, { icon: 'warning' });
    else showToast(task.moved ? `Đã dời “${task.title}” bên Nhiệm vụ` : `Đã thêm “${task.title}” vào Nhiệm vụ`, { icon: 'calendar' });
  }, [planning, setPlanTask, showToast]);

  const handleShare = useCallback(async (p) => {
    const text = [p.name, p.address || p.area].filter(Boolean).join(' · ');
    const url = directionsUrl(p);
    try {
      if (navigator.share) { await navigator.share({ title: p.name, text, url }); return; }
      await navigator.clipboard.writeText(`${text}\n${url}`);
      showToast('Đã chép tên + link chỉ đường để gửi bạn');
    } catch (err) {
      if (err?.name !== 'AbortError') showToast('Chưa chia sẻ được. Thử lại.', { icon: 'warning' });
    }
  }, [showToast]);

  const handleWriteArticle = useCallback(async (p) => {
    const lines = [`# ${p.name}`, ''];
    if (p.address || p.area) lines.push(`📍 ${[p.address, p.area].filter(Boolean).join(', ')}`, '');
    (p.place_sources || []).filter(s => s.quote).forEach(s => lines.push(`> ${s.quote}${s.author ? ` — ${s.author}` : ''}`, ''));
    [...(p.place_visits || [])].sort((a, b) => a.visited_on.localeCompare(b.visited_on)).forEach(v => {
      if (v.note) lines.push(`**${v.visited_on}**${v.rating ? ` · ${v.rating}/5` : ''}`, '', v.note, '');
    });
    const article = await addArticle({ title: p.name, body: lines.join('\n'), body_text: lines.join('\n'), content_format: 'markdown', status: 'read' });
    if (!article) { showToast('Chưa tạo được bài Kiến thức. Thử lại.', { icon: 'warning' }); return; }
    await addSource(p.id, { platform: 'other', url: null, author: '', quote: '', collection_id: article.id });
    navigate('/collect', { state: { openArticleId: article.id } });
  }, [addArticle, addSource, navigate, showToast]);

  const menuItems = menu ? [
    { key: 'open', icon: 'external', label: 'Mở chi tiết', onSelect: () => openPlace(menu.place) },
    { key: 'edit', icon: 'pencil', label: 'Sửa', onSelect: () => setCapture({ place: menu.place }) },
    { key: 'visit', icon: 'checkCircle', label: placeState(menu.place).state === 'visited' ? 'Ghi thêm một lần đến' : 'Đánh dấu đã đến', onSelect: () => setVisiting(menu.place) },
    { key: 'plan', icon: 'calendar', label: 'Hẹn ngày', onSelect: () => setPlanning(menu.place) },
    { key: 'dir', icon: 'navigationArrow', label: 'Chỉ đường', onSelect: () => window.open(directionsUrl(menu.place), '_blank', 'noopener,noreferrer') },
    { key: 'share', icon: 'share', label: 'Rủ bạn', onSelect: () => handleShare(menu.place) },
    { key: 'trash', icon: 'trash', label: 'Bỏ vào thùng rác', danger: true, divider: true, onSelect: () => handleTrash(menu.place) },
  ] : [];

  // Tab đáy điện thoại: đổi màn; đang ở trang chuyến / chi tiết thì về danh sách
  const goTab = useCallback((id) => {
    setTab(id);
    setSearchOpen(false);
    if (tripId || placeId) navigate('/places');
  }, [tripId, placeId, navigate]);

  // ── Chuyến đi ──
  const goTrip = useCallback(t => navigate(`/places/trip/${t.id}`), [navigate]);
  const backToTrips = useCallback(() => { setTab('trips'); navigate('/places'); }, [navigate]);

  const handleSaveTrip = useCallback(async (fields) => {
    if (tripSheet?.trip) {
      const r = await updateTrip(tripSheet.trip.id, fields);
      if (r.error) { showToast(r.error, { icon: 'warning' }); return false; }
      return true;
    }
    const r = await addTrip(fields);
    if (r.error) { showToast(r.error, { icon: 'warning' }); return false; }
    showToast(`Đã tạo chuyến “${r.data.title}”`, { icon: 'checkCircle' });
    goTrip(r.data);
    return true;
  }, [tripSheet, updateTrip, addTrip, showToast, goTrip]);

  const handleTrashTrip = useCallback(async (t) => {
    const r = await archiveTrip(t);
    if (r.error) { showToast(r.error, { icon: 'warning' }); return; }
    showToast(`Đã bỏ chuyến “${t.title}” vào thùng rác`);
    if (tripId === t.id) backToTrips();
  }, [archiveTrip, showToast, tripId, backToTrips]);

  const handleRestoreTrip = useCallback(async (t) => {
    const r = await restoreTrip(t);
    if (r.error) showToast(r.error, { icon: 'warning' });
    else showToast(`Đã khôi phục chuyến “${t.title}”`);
  }, [restoreTrip, showToast]);

  const handleDeleteTripForever = useCallback(async (t) => {
    const ok = await confirm({
      title: `Xoá vĩnh viễn chuyến “${t.title}”?`,
      message: 'Các lựa chọn tour và lịch từng ngày của chuyến mất hẳn. Các chỗ đã lưu, việc bên Nhiệm vụ và giao dịch bên Tài chính vẫn giữ.',
      confirmLabel: 'Xoá vĩnh viễn',
      danger: true,
    });
    if (!ok) return;
    const r = await deleteTrip(t.id);
    if (r.error) showToast(r.error, { icon: 'warning' });
  }, [confirm, deleteTrip, showToast]);

  const shareTrip = useCallback(async (t) => {
    const text = [`${t.title}${t.tagline ? ` — ${t.tagline}` : ''}`, formatTripRange(t), `${t.people} người`].join(' · ');
    try {
      if (navigator.share) { await navigator.share({ title: t.title, text }); return; }
      await navigator.clipboard.writeText(text);
      showToast('Đã chép thông tin chuyến để gửi bạn');
    } catch (err) {
      if (err?.name !== 'AbortError') showToast('Chưa chia sẻ được. Thử lại.', { icon: 'warning' });
    }
  }, [showToast]);

  const planTripFor = useCallback(p => setTripSheet({ prefill: { title: p.name, region: p.area, place_id: p.id } }), []);

  const anyModal = !!(capture || visiting || editingVisit || planning || menu || detail || tripSheet || tripId);

  // Phím tắt: / tìm, N lưu chỗ
  useEffect(() => {
    const onKey = (e) => {
      if (anyModal || isTyping(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === '/' && searchRef.current) { e.preventDefault(); searchRef.current.focus(); }
      else if (e.key === 'n' || e.key === 'N') { e.preventDefault(); setCapture({}); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [anyModal]);

  if (!user) {
    return (
      <div className="places-page">
        <SkyBackground isMobile={isMobile} calm />
        <div className="places-guest">
          <AppIcon name="mapPin" size={44} />
          <h1 className="places-guest__title">Places</h1>
          <p>Lưu quán ăn, quán cà phê, chỗ đi chơi bạn muốn đến. Đến rồi thì đánh dấu và ghi lại cảm nhận.</p>
          <p className="places-faint">Đăng nhập để dùng Places.</p>
        </div>
      </div>
    );
  }

  const showMapPane = (!isMobile || tab === 'map') && tab !== 'trips';
  const listTab = tab === 'map' ? null : tab;
  // Máy tính: chi tiết chỗ thay chỗ cột danh sách (bản đồ bên phải giữ nguyên); điện thoại / thùng rác: lớp nổi
  const inlineDetail = !!detail && !isMobile && showMapPane && tab !== 'trash';

  const detailView = detail && (
    <PlaceDetail
      place={detail}
      places={places}
      origin={origin}
      today={today}
      trip={tripByPlace.get(detail.id) || null}
      onOpenTrip={goTrip}
      onPlanTrip={planTripFor}
      onClose={closeDetail}
      onEdit={p => setCapture({ place: p })}
      onMenu={(p, at) => setMenu({ place: p, at })}
      onVisit={setVisiting}
      onPlan={setPlanning}
      onShare={handleShare}
      onShowCluster={showCluster}
      onOpenPlace={openPlace}
      onAddSource={handleAddSource}
      onDeleteSource={handleDeleteSource}
      onEditVisit={(p, v) => setEditingVisit({ place: p, visit: v })}
      onDeleteVisit={handleDeleteVisit}
      onWriteArticle={handleWriteArticle}
      fetchArticles={fetchLinkOptions}
      inline={inlineDetail}
    />
  );

  // Lớp nổi dùng chung cho danh sách và trang chuyến — render qua portal (PlacesLayer)
  const overlays = (
    <PlacesLayer>
      {ConfirmModal}
      {menu && <ActionMenu at={menu.at} items={menuItems} onClose={() => setMenu(null)} label={`Thao tác với ${menu.place.name}`} />}

      {placeId && !detail && !isLoading && !loadError && (
        <div className="places-detail-backdrop" onMouseDown={closeDetail}>
          <div className="places-empty places-empty--float">
            <p>Không thấy chỗ này — có thể đã vào thùng rác.</p>
            <button type="button" className="places-btn places-btn--soft" onClick={closeDetail}>Về danh sách</button>
          </div>
        </div>
      )}

      {detail && !inlineDetail && detailView}

      {capture && (
        <PlaceCaptureSheet
          place={capture.place || null}
          prefill={capture.prefill}
          places={places}
          onSave={handleSave}
          onMerge={handleMerge}
          onClose={() => setCapture(null)}
        />
      )}

      {visiting && <PlaceVisitSheet place={visiting} finCats={finCats} onSave={handleVisit} onClose={() => setVisiting(null)} />}
      {editingVisit && (
        <PlaceVisitSheet place={editingVisit.place} visit={editingVisit.visit} finCats={finCats}
          onSave={handleEditVisit} onClose={() => setEditingVisit(null)} />
      )}

      {tripSheet && (
        <TripSheet
          trip={tripSheet.trip || null}
          prefill={tripSheet.prefill}
          places={places}
          onSave={handleSaveTrip}
          onClose={() => setTripSheet(null)}
        />
      )}

      {planning && (
        <Suspense fallback={null}>
          <PlacePlanDialog
            place={planning}
            onPlanned={handlePlanned}
            onError={msg => showToast(msg, { icon: 'warning' })}
            onClose={() => setPlanning(null)}
          />
        </Suspense>
      )}
    </PlacesLayer>
  );

  if (tripId) {
    return (
      <div className="places-page">
        <SkyBackground isMobile={isMobile} calm />
        <div className="places-shell places-shell--trip">
          {openTrip ? (
            <Suspense fallback={<SkeletonList rows={3} lines={2} right={false} label="Đang tải chuyến đi" />}>
              <TripView
                key={openTrip.id}
                trip={openTrip}
                trips={trips}
                places={places}
                today={today}
                api={tripApi}
                finCats={finCats}
                onBack={backToTrips}
                onEdit={() => setTripSheet({ trip: openTrip })}
                onTrash={() => handleTrashTrip(openTrip)}
                onShare={() => shareTrip(openTrip)}
                onOpenTrip={goTrip}
                onOpenPlace={openPlace}
                onVisitPlace={setVisiting}
                onToast={msg => showToast(msg)}
              />
            </Suspense>
          ) : tripsLoading ? (
            <SkeletonList rows={3} lines={2} right={false} label="Đang tải chuyến đi" />
          ) : tripsError ? (
            <LoadError message={tripsError} onRetry={fetchTrips} />
          ) : (
            <div className="places-empty">
              <p>Không thấy chuyến này — có thể đã vào thùng rác.</p>
              <button type="button" className="places-btn places-btn--soft" onClick={backToTrips}>Về danh sách chuyến</button>
            </div>
          )}
        </div>
        {isMobile && <PlacesTabbar tab="trips" counts={counts} tripCount={trips.length} onTab={goTab} />}
        {overlays}
      </div>
    );
  }

  const onTrips = tab === 'trips';

  return (
    <div className="places-page">
      <SkyBackground isMobile={isMobile} calm />

      <div className="places-shell">
        {isMobile ? (
          <>
            <header className="places-mbar">
              <span className="places-brand__icon places-mbar__icon" aria-hidden="true"><AppIcon name="mapPin" size={18} /></span>
              <h1 className="places-mbar__title">{MOBILE_TITLES[tab] || 'Places'}</h1>
              {!onTrips && tab !== 'trash' && (
                <button type="button" className={`places-icon-btn places-mbar__btn${searchOpen || query ? ' is-on' : ''}`}
                  aria-label="Tìm chỗ" aria-pressed={searchOpen || !!query}
                  onClick={() => { if (searchOpen) { setSearchOpen(false); setQuery(''); } else setSearchOpen(true); }}>
                  <AppIcon name="search" size={19} />
                </button>
              )}
              <button type="button" className="places-icon-btn places-mbar__btn" aria-label="Thêm thao tác"
                onClick={e => { const r = e.currentTarget.getBoundingClientRect(); setTopMenu({ at: { x: Math.max(8, r.right - 220), y: r.bottom + 4 } }); }}>
                <AppIcon name="dots" size={19} weight="bold" />
              </button>
              <button type="button" className="places-btn places-btn--accent places-mbar__add"
                aria-label={onTrips ? 'Lên chuyến đi' : 'Lưu chỗ mới'} onClick={() => (onTrips ? setTripSheet({}) : setCapture({}))}>
                <AppIcon name="plus" size={18} weight="bold" />
              </button>
            </header>
            {(searchOpen || query) && !onTrips && tab !== 'trash' && (
              <label className="places-search places-search--m">
                <AppIcon name="search" size={16} />
                <input ref={searchRef} type="search" value={query} onChange={e => setQuery(e.target.value)} autoFocus
                  placeholder="Tìm quán, món, khu vực, người giới thiệu…" aria-label="Tìm chỗ" />
              </label>
            )}
          </>
        ) : (
        <>
        <header className="places-header">
          <div className="places-brand">
            <span className="places-brand__icon" aria-hidden="true"><AppIcon name="mapPin" size={23} /></span>
            <div>
              <h1 className="places-brand__title">Places</h1>
              <p className="places-brand__sub">Chỗ muốn đến <em>&amp;</em> chỗ đã đến</p>
            </div>
          </div>
          {/* Ô tìm chỉ lọc chỗ → ẩn ở Chuyến đi / Thùng rác (như điện thoại) */}
          {!onTrips && tab !== 'trash' && (
            <label className="places-search">
              <AppIcon name="search" size={17} />
              <input ref={searchRef} type="search" value={query} onChange={e => setQuery(e.target.value)}
                placeholder="Tìm quán, món, khu vực, người giới thiệu…" aria-label="Tìm chỗ" />
              <kbd>/</kbd>
            </label>
          )}
          {onTrips ? (
            <button type="button" className="places-btn places-btn--accent places-header__add" onClick={() => setTripSheet({})} aria-label="Lên chuyến đi">
              <AppIcon name="plus" size={17} weight="bold" /><span className="places-header__add-label">Lên chuyến đi</span>
            </button>
          ) : (
            <button type="button" className="places-btn places-btn--accent places-header__add" onClick={() => setCapture({})} aria-label="Lưu chỗ mới">
              <AppIcon name="plus" size={17} weight="bold" /><span className="places-header__add-label">Lưu chỗ mới</span>
            </button>
          )}
        </header>

        <div className="places-tabs" role="tablist" aria-label="Places">
          <button type="button" role="tab" aria-selected={tab === 'want'} className={`places-tab${tab === 'want' ? ' is-on' : ''}`} onClick={() => setTab('want')}>
            <AppIcon name="mapPin" size={17} />Muốn đến<span className="places-tab__count">{counts.want}</span>
          </button>
          <button type="button" role="tab" aria-selected={tab === 'visited'} className={`places-tab${tab === 'visited' ? ' is-on' : ''}`} onClick={() => setTab('visited')}>
            <AppIcon name="checkCircle" size={17} weight="fill" className="places-tab__visited" />Đã đến<span className="places-tab__count">{counts.visited}</span>
          </button>
          <button type="button" role="tab" aria-selected={onTrips} className={`places-tab${onTrips ? ' is-on' : ''}`} onClick={() => setTab('trips')}>
            <AppIcon name="flag" size={17} />Chuyến đi<span className="places-tab__count">{trips.length}</span>
          </button>
          {/* Mockup 2A: tab Bản đồ — bản đồ chiếm cả vùng dưới thanh lọc */}
          <button type="button" role="tab" aria-selected={tab === 'map'} className={`places-tab${tab === 'map' ? ' is-on' : ''}`} onClick={() => setTab('map')}>
            <AppIcon name="mapTrifold" size={17} />Bản đồ
          </button>
          <button type="button" role="tab" aria-selected={tab === 'trash'} aria-label="Thùng rác" title="Thùng rác"
            className={`places-tab places-tab--end${tab === 'trash' ? ' is-on' : ''}`} onClick={() => setTab('trash')}>
            <AppIcon name="trash" size={16} />
            {trash.length + tripTrash.length > 0 && <span className="places-tab__count">{trash.length + tripTrash.length}</span>}
          </button>
        </div>
        </>
        )}

        {tab !== 'trash' && !onTrips && (
          <div className="places-filters" role="group" aria-label="Lọc chỗ đã lưu">
            {/* Điện thoại: hàng loại chỗ cuộn ngang, hàng Khu vực / Dịp / Gần tôi bên dưới.
                Máy tính: hai nhóm display: contents = một hàng. */}
            <div className="places-filters__kinds">
              <button type="button" className={`places-chip${!kind ? ' is-on' : ''}`} aria-pressed={!kind} onClick={() => setKind('')}>Tất cả</button>
              {/* Như mockup: chỉ hiện loại đang có chỗ (loại đang chọn thì giữ) */}
              {KINDS.filter(k => kindCounts[k.id] || kind === k.id).map(k => (
                <button key={k.id} type="button" className={`places-chip places-kind--${k.id}${kind === k.id ? ' is-on' : ''}`}
                  aria-pressed={kind === k.id} onClick={() => setKind(kind === k.id ? '' : k.id)}>
                  <AppIcon name={k.icon} size={15} className="places-chip__icon" />{k.label}
                  <span className="places-chip__n">{kindCounts[k.id] || 0}</span>
                </button>
              ))}
            </div>
            <div className="places-filters__more">
            <span className="places-filters__sep" aria-hidden="true" />
            {/* Mockup 2A: Khu vực / Dịp là chip mở menu chọn (chọn rồi thì chip mang tên đã chọn) */}
            <button type="button" className={`places-chip places-chip--pick${area ? ' is-on' : ''}`} aria-haspopup="menu"
              aria-expanded={filterMenu?.type === 'area'} onClick={e => openFilterMenu('area', e)}>
              <AppIcon name="mapPin" size={15} /><span className="places-chip__text">{area || 'Khu vực'}</span><AppIcon name="caretDown" size={14} className="places-chip__caret" />
            </button>
            <button type="button" className={`places-chip places-chip--pick${occasion ? ' is-on' : ''}`} aria-haspopup="menu"
              aria-expanded={filterMenu?.type === 'occasion'} onClick={e => openFilterMenu('occasion', e)}>
              <AppIcon name="users" size={15} />{OCCASIONS.find(o => o.id === occasion)?.label || 'Dịp'}<AppIcon name="caretDown" size={14} className="places-chip__caret" />
            </button>
            <button type="button" className={`places-chip places-chip--near${near ? ' is-on' : ''}`} aria-pressed={near} onClick={toggleNear} disabled={locating}>
              <AppIcon name="crosshair" size={15} />{locating ? 'Đang tìm…' : 'Gần tôi'}
            </button>
            {hasFilter && (
              <button type="button" className="places-btn places-btn--text places-btn--sm" onClick={() => { setKind(''); setArea(''); setOccasion(''); setQuery(''); }}>
                Bỏ lọc
              </button>
            )}
            </div>
          </div>
        )}

        <div className={`places-main${tab === 'trash' || onTrips ? ' places-main--single' : ''}${tab === 'map' && !inlineDetail ? ' places-main--map' : ''}`}>
          {inlineDetail ? detailView : listTab && (
            <div className="places-list">
              {listTab === 'trash' ? (
                <TrashList
                  trash={trash}
                  tripTrash={tripTrash}
                  onRestore={handleRestore}
                  onDelete={handleDeleteForever}
                  onRestoreTrip={handleRestoreTrip}
                  onDeleteTrip={handleDeleteTripForever}
                />
              ) : onTrips ? (
                tripsLoading && trips.length === 0 ? (
                  <SkeletonList rows={3} lines={2} right={false} label="Đang tải chuyến đi" />
                ) : tripsError && trips.length === 0 ? (
                  <LoadError message={tripsError} onRetry={fetchTrips} />
                ) : trips.length === 0 ? (
                  <div className="places-empty">
                    <AppIcon name="flag" size={40} />
                    <p>Chưa có chuyến đi nào.</p>
                    <p className="places-faint">Lên chuyến để so các lựa chọn tour cạnh nhau, xếp chỗ theo ngày và chuẩn bị đồ.</p>
                    <button type="button" className="places-btn places-btn--accent" onClick={() => setTripSheet({})}>
                      <AppIcon name="plus" size={16} weight="bold" />Lên chuyến đi
                    </button>
                  </div>
                ) : (
                  <div className="places-grid places-grid--trips">
                    {sortedTrips.map(t => <TripCard key={t.id} trip={t} today={today} onOpen={goTrip} />)}
                  </div>
                )
              ) : (
                <>
                  {listTab === 'want' && cluster && !hasFilter && (
                    <div className="places-hint-card">
                      <span className="places-hint-card__icon" aria-hidden="true"><AppIcon name="navigationArrow" size={18} /></span>
                      <p>
                        {cluster.area ? `${cluster.area} có ` : 'Có '}
                        <strong>{cluster.places.length} chỗ muốn đến</strong> cách nhau dưới {formatDistance(Math.max(cluster.spanM, 100))} — đủ cho một buổi.
                      </p>
                      <button type="button" className="places-btn places-btn--outline places-btn--sm" onClick={() => showCluster(cluster.places)}>
                        Xem cụm trên bản đồ
                      </button>
                    </div>
                  )}

                  {isLoading && places.length === 0 ? (
                    <SkeletonList rows={4} lines={2} right={false} label="Đang tải danh sách" />
                  ) : loadError ? (
                    <LoadError message={loadError} onRetry={fetchPlaces} />
                  ) : list.length === 0 ? (
                    <EmptyState tab={listTab} filtered={hasFilter} onAdd={() => setCapture({})} onClear={() => { setKind(''); setArea(''); setOccasion(''); setQuery(''); }} />
                  ) : (
                    <div className="places-grid">
                      {list.map(p => (
                        <PlaceCard
                          key={p.id}
                          place={p}
                          origin={origin}
                          today={today}
                          active={hoveredId === p.id}
                          trip={tripByPlace.get(p.id) || null}
                          onOpenTrip={goTrip}
                          onOpen={openPlace}
                          onVisit={setVisiting}
                          onMenu={(place, at) => setMenu({ place, at })}
                          onHover={isMobile ? undefined : setHoveredId}
                        />
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {showMapPane && tab !== 'trash' && (
            <aside className="places-map-pane" aria-label="Bản đồ các chỗ đã lưu">
              <PlacesMap
                places={mapPlaces}
                origin={origin}
                fallbackCenter={recentCenter}
                missingCount={missingCoords}
                hoveredId={inlineDetail ? detail.id : hoveredId}
                focus={mapFocus}
                onSelect={openPlace}
                layer={isMobile ? undefined : mapLayer}
                onLayer={isMobile ? undefined : setMapLayer}
                onLocate={() => locate(o => setMapFocus({ points: [o], zoom: 15, at: Date.now() }))}
              />
            </aside>
          )}
        </div>
      </div>

      {isMobile && <PlacesTabbar tab={tab} counts={counts} tripCount={trips.length} onTab={goTab} />}
      {overlays}
      {filterMenu && (
        <PlacesLayer>
          <ActionMenu
            at={filterMenu.at}
            label={filterMenu.type === 'area' ? 'Lọc theo khu vực' : 'Lọc theo dịp'}
            onClose={() => setFilterMenu(null)}
            items={filterMenu.type === 'area'
              ? [
                { key: '', label: 'Mọi khu vực', checked: !area, onSelect: () => setArea('') },
                ...areas.map(a => ({ key: a.name, icon: 'mapPin', label: `${a.name} · ${a.count}`, checked: area === a.name, onSelect: () => setArea(a.name) })),
              ]
              : [
                { key: '', label: 'Mọi dịp', checked: !occasion, onSelect: () => setOccasion('') },
                ...OCCASIONS.map(o => ({ key: o.id, label: o.label, checked: occasion === o.id, onSelect: () => setOccasion(o.id) })),
              ]}
          />
        </PlacesLayer>
      )}
      {topMenu && (
        <PlacesLayer>
          <ActionMenu
            at={topMenu.at}
            label="Thao tác của Places"
            onClose={() => setTopMenu(null)}
            items={[
              { key: 'trip', icon: 'flag', label: 'Lên chuyến đi', onSelect: () => setTripSheet({}) },
              { key: 'trash', icon: 'trash', label: `Thùng rác${trash.length + tripTrash.length ? ` (${trash.length + tripTrash.length})` : ''}`, onSelect: () => setTab('trash') },
            ]}
          />
        </PlacesLayer>
      )}
    </div>
  );
}

const MOBILE_TITLES = { want: 'Muốn đến', visited: 'Đã đến', trips: 'Chuyến đi', map: 'Bản đồ', trash: 'Thùng rác' };

/** Tab đáy riêng của Places trên điện thoại (như .kb-tabbar của Knowledge): Về Life Hub · 4 màn. */
function PlacesTabbar({ tab, counts, tripCount, onTab }) {
  const items = [
    { id: 'want', icon: 'mapPin', label: 'Muốn đến', n: counts.want },
    { id: 'visited', icon: 'checkCircle', fill: true, label: 'Đã đến', n: counts.visited },
    { id: 'trips', icon: 'flag', label: 'Chuyến đi', n: tripCount },
    { id: 'map', icon: 'mapTrifold', label: 'Bản đồ' },
  ];
  return (
    <nav className="places-tabbar" aria-label="Màn của Places">
      <Link to="/" className="places-tabbar__item places-tabbar__item--home" aria-label="Về Life Hub" title="Về Life Hub">
        <AppIcon name="house" size={20} />
      </Link>
      {items.map(it => (
        <button key={it.id} type="button" className={`places-tabbar__item${tab === it.id ? ' is-on' : ''}`}
          aria-pressed={tab === it.id} onClick={() => onTab(it.id)}>
          <span className="places-tabbar__icon">
            <AppIcon name={it.icon} size={20} weight={it.fill || tab === it.id ? 'fill' : 'regular'} />
            {it.n > 0 && <span className="places-tabbar__n">{it.n > 99 ? '99+' : it.n}</span>}
          </span>
          <span className="places-tabbar__label">{it.label}</span>
        </button>
      ))}
    </nav>
  );
}

function LoadError({ message, onRetry }) {
  return (
    <div className="places-empty">
      <p>{message}</p>
      <button type="button" className="places-btn places-btn--soft" onClick={onRetry}>Tải lại</button>
    </div>
  );
}

function EmptyState({ tab, filtered, onAdd, onClear }) {
  if (filtered) {
    return (
      <div className="places-empty">
        <p>Không có chỗ nào khớp bộ lọc.</p>
        <button type="button" className="places-btn places-btn--soft" onClick={onClear}>Bỏ lọc</button>
      </div>
    );
  }
  if (tab === 'visited') {
    return (
      <div className="places-empty">
        <AppIcon name="checkCircle" size={40} />
        <p>Chưa đến chỗ nào.</p>
        <p className="places-faint">Đến một chỗ trong Muốn đến rồi bấm nút dấu tích để ghi lại cảm nhận.</p>
      </div>
    );
  }
  return (
    <div className="places-empty">
      <AppIcon name="mapPin" size={40} />
      <p>Lưu một chỗ bạn muốn đến.</p>
      <p className="places-faint">Thấy quán ngon trên TikTok, chỗ đẹp bạn kể — ghi tên là đủ.</p>
      <button type="button" className="places-btn places-btn--accent" onClick={onAdd}><AppIcon name="plus" size={16} weight="bold" />Lưu chỗ mới</button>
    </div>
  );
}

function TrashList({ trash, tripTrash, onRestore, onDelete, onRestoreTrip, onDeleteTrip }) {
  if (!trash.length && !tripTrash.length) {
    return <div className="places-empty"><p>Thùng rác trống.</p></div>;
  }
  return (
    <>
      {trash.length > 0 && (
        <ul className="places-trash" aria-label="Chỗ trong thùng rác">
          {trash.map(p => {
            const k = kindOf(p.kind);
            return (
              <li key={p.id} className="places-trash__row">
                <span className={`places-near__icon places-kind--${k.id}`} aria-hidden="true"><AppIcon name={k.icon} size={16} /></span>
                <span className="places-near__text">
                  <span className="places-near__name">{p.name}</span>
                  <span className="places-near__sub">{[p.area, `bỏ ${timeAgo(p.archived_at)}`].filter(Boolean).join(' · ')}</span>
                </span>
                <button type="button" className="places-btn places-btn--ghost places-btn--sm" onClick={() => onRestore(p)}>
                  <AppIcon name="refresh" size={14} />Khôi phục
                </button>
                <button type="button" className="places-icon-btn places-icon-btn--danger" aria-label={`Xoá vĩnh viễn ${p.name}`} onClick={() => onDelete(p)}>
                  <AppIcon name="trash" size={16} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {tripTrash.length > 0 && (
        <ul className="places-trash" aria-label="Chuyến đi trong thùng rác">
          {tripTrash.map(t => (
            <li key={t.id} className="places-trash__row">
              <span className="places-near__icon places-kind--travel" aria-hidden="true"><AppIcon name="flag" size={16} /></span>
              <span className="places-near__text">
                <span className="places-near__name">{t.title}</span>
                <span className="places-near__sub">{['Chuyến đi', t.region, `bỏ ${timeAgo(t.archived_at)}`].filter(Boolean).join(' · ')}</span>
              </span>
              <button type="button" className="places-btn places-btn--ghost places-btn--sm" onClick={() => onRestoreTrip(t)}>
                <AppIcon name="refresh" size={14} />Khôi phục
              </button>
              <button type="button" className="places-icon-btn places-icon-btn--danger" aria-label={`Xoá vĩnh viễn chuyến ${t.title}`} onClick={() => onDeleteTrip(t)}>
                <AppIcon name="trash" size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
