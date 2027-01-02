import { useMemo, useState } from 'react';
import AppIcon from '../AppIcon';
import PlacesSheet from './PlacesSheet';
import PlacesMap from './PlacesMap';
import PlaceKindArt from './PlaceKindArt';
import { KINDS, OCCASIONS, PLATFORMS, kindOf } from './placesData';
import {
  cleanPlace, cleanSource, parseHours, formatHours, parseMapsUrl, detectPlatform, findDuplicatePlace, cleanList, looksLikeAddress, splitAddress, MAX_MUST_TRY,
} from '../../utils/placeLogic';
import { parseCurrencyInput } from '../../utils/currencyUtils';

/**
 * Một ô "Ở đâu" (địa chỉ đầy đủ hoặc chỉ khu vực). Khu vực ngắn để lọc + hiện trên thẻ tự tách ra:
 * "136 Nguyễn Lương Bằng, Đống Đa, Hà Nội" → "Đống Đa"; "Đà Lạt" → "Đà Lạt". Tìm kiếm đọc cả địa chỉ.
 */
const autoArea = (where) => {
  const s = String(where ?? '').trim();
  return looksLikeAddress(s) ? splitAddress(s).area : s.slice(0, 60);
};

const toForm = (place, prefill = {}) => {
  const where = place?.address || place?.area || '';
  return {
    name: place?.name ?? prefill.name ?? '',
    kind: place?.kind ?? 'food',
    where,
    area: place?.area ?? '',
    // Khu vực đã lưu khác bản tự tách (user đã sửa tay) → giữ nguyên, không tự đè
    // Chỗ lưu từ bản hai ô cũ có thể mang cả địa chỉ trong cột khu vực → coi như chưa sửa tay, tự tách lại
    areaTouched: !!place && (place.area || '') !== autoArea(where) && !looksLikeAddress(place.area || ''),
    ...restOf(place),
  };
};

const restOf = (place) => ({
  lat: place?.lat ?? null,
  lng: place?.lng ?? null,
  maps_url: place?.maps_url ?? '',
  price: place?.price_per_person ? String(place.price_per_person) : '',
  hours: parseHours(place?.hours_note),
  must_try: place?.must_try ?? [],
  occasions: place?.occasions ?? [],
  note: place?.note ?? '',
});

/**
 * Lưu chỗ / Sửa chỗ (mockup 2B). Thứ tự như mockup: khối nguồn (tên, lời giới thiệu, ai giới thiệu) → Ở đâu
 * (bản đồ nhỏ + thanh địa chỉ) → Loại → Món nên thử → Hợp với; giờ / giá / ghi chú gập dưới "Thêm…". Dán link Google Maps đầy đủ → tự điền toạ độ (và tên nếu trống).
 * Trùng tên + khu vực với chỗ có sẵn → gợi ý thêm lời giới thiệu vào chỗ đó thay vì tạo mới.
 * Ctrl+Enter lưu, Esc đóng.
 *
 * @param {object|null} place — có = Sửa (không hiện phần nguồn: nguồn sửa ở trang chi tiết)
 * @param {{ name?, url?, quote? }} prefill — từ Chia sẻ Android
 * @param {(fields, source, { plan }) => Promise<boolean>} onSave
 * @param {(existing, source) => Promise<boolean>} onMerge
 */
export default function PlaceCaptureSheet({ place = null, prefill = {}, places, onSave, onMerge, onClose }) {
  const editing = !!place;
  const [f, setF] = useState(() => toForm(place, prefill));
  const [src, setSrc] = useState({ url: prefill.url || '', author: '', quote: prefill.quote || '', platform: '' });
  const [mapsInput, setMapsInput] = useState('');
  const [mapsMsg, setMapsMsg] = useState('');
  const [areaOpen, setAreaOpen] = useState(false);
  const [mapsOpen, setMapsOpen] = useState(false);
  const area = f.areaTouched ? f.area : autoArea(f.where);
  const [dish, setDish] = useState('');
  const [more, setMore] = useState(editing);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [mergeDismissed, setMergeDismissed] = useState(false);
  const [locating, setLocating] = useState(false);

  // Tâm bản đồ nhỏ khi chưa có ghim: chỗ mới nhất có toạ độ (thường cùng thành phố) — không đóng cứng TP.HCM
  const recentCenter = useMemo(() => {
    const p = (places || []).find(x => Number.isFinite(x.lat) && Number.isFinite(x.lng));
    return p ? { lat: p.lat, lng: p.lng } : null;
  }, [places]);

  // "Tôi đang ở đây": cắm ghim ở vị trí hiện tại (đang đứng tại quán). Trình duyệt hỏi quyền lần đầu.
  const useMyLocation = () => {
    if (!navigator.geolocation) { setMapsMsg('Trình duyệt này không lấy được vị trí.'); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setF(prev => ({ ...prev, lat: pos.coords.latitude, lng: pos.coords.longitude }));
        setMapsMsg('Đã cắm ghim ở vị trí hiện tại — kéo ghim nếu lệch.');
      },
      (err) => {
        setLocating(false);
        setMapsMsg(err.code === 1 ? 'Bạn đã chặn quyền vị trí — chạm bản đồ để cắm ghim tay.' : 'Chưa lấy được vị trí, thử lại.');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  };

  const set = (k, val) => setF(prev => ({ ...prev, [k]: val }));
  const toggleIn = (k, id) => setF(prev => ({
    ...prev, [k]: prev[k].includes(id) ? prev[k].filter(x => x !== id) : [...prev[k], id],
  }));

  const duplicate = useMemo(
    () => (editing || mergeDismissed ? null : findDuplicatePlace(places, { name: f.name, area })),
    [editing, mergeDismissed, places, f.name, area],
  );
  const srcPlatform = src.platform || (src.url ? detectPlatform(src.url) : (src.author ? 'friend' : ''));
  const kindNow = kindOf(f.kind);
  const srcLabel = srcPlatform && srcPlatform !== 'other' ? PLATFORMS.find(p => p.id === srcPlatform)?.label : '';

  const applyMaps = (raw) => {
    setMapsInput(raw);
    if (!raw.trim()) { setMapsMsg(''); return; }
    const r = parseMapsUrl(raw);
    if (!r) { setMapsMsg('Không đọc được link này. Dán link Google Maps đầy đủ.'); return; }
    if (r.short) {
      setMapsMsg('Đã lưu link. Link rút gọn không có toạ độ — chạm bản đồ để cắm ghim, hoặc mở link rồi chép link đầy đủ trên thanh địa chỉ.');
      set('maps_url', raw.trim());
      return;
    }
    setF(prev => ({
      ...prev,
      maps_url: raw.trim(),
      lat: r.lat ?? prev.lat,
      lng: r.lng ?? prev.lng,
      name: prev.name.trim() ? prev.name : (r.name || prev.name),
    }));
    setMapsMsg(r.lat != null ? 'Đã lấy vị trí từ link.' : 'Đã lưu link (link này không có toạ độ).');
  };

  const addDish = () => {
    const next = cleanList([...f.must_try, dish], MAX_MUST_TRY);
    set('must_try', next);
    setDish('');
  };

  const build = () => {
    const where = f.where.trim();
    const placeRes = cleanPlace({
      ...f,
      area,
      address: where && where !== area ? where : '',   // chỉ gõ khu vực ("Đà Lạt") → không có địa chỉ riêng
      hours_note: formatHours(f.hours),
      price_per_person: f.price ? parseCurrencyInput(f.price) : '',
    });
    if (placeRes.error) return { error: placeRes.error };
    const sourceRes = editing ? { value: null } : cleanSource({ ...src, platform: src.platform || undefined });
    if (sourceRes.error) return { error: sourceRes.error };
    return { fields: placeRes.value, source: sourceRes.value };
  };

  const submit = async (opts = {}) => {
    if (busy) return;
    const b = build();
    if (b.error) { setError(b.error); return; }
    setError('');
    setBusy(true);
    const ok = await onSave(b.fields, b.source, opts);
    setBusy(false);
    if (ok) onClose();
  };

  const merge = async () => {
    const s = cleanSource({ ...src, platform: src.platform || undefined });
    if (s.error) { setError(s.error); return; }
    setBusy(true);
    const ok = await onMerge(duplicate, s.value);
    setBusy(false);
    if (ok) onClose();
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); submit(); }
  };

  const subtitle = editing ? 'Sửa thông tin đã lưu'
    : prefill.url ? <><AppIcon name="share" size={14} />Nhận từ Chia sẻ{srcPlatform && srcPlatform !== 'web' ? ` · ${PLATFORMS.find(p => p.id === srcPlatform)?.label}` : ''}</>
    : 'Nơi bạn muốn đến — ghi tên là đủ, còn lại tuỳ.';

  return (
    <PlacesSheet
      title={editing ? 'Sửa chỗ đã lưu' : 'Lưu chỗ mới'}
      subtitle={subtitle}
      onClose={onClose}
      draft={[f, src, dish]}
      error={error}
      size="md"
      footer={(
        <>
          {!editing && (
            <button type="button" className="places-btn places-btn--ghost" onClick={() => submit({ plan: true })} disabled={busy}>
              <AppIcon name="calendar" size={17} />Hẹn ngày
            </button>
          )}
          <button type="button" className="places-btn places-btn--accent places-btn--grow" onClick={() => submit()} disabled={busy}>
            <AppIcon name="mapPin" size={18} />{editing ? 'Lưu thay đổi' : 'Lưu vào Muốn đến'}
          </button>
        </>
      )}
    >
      <form className="places-form" onKeyDown={onKeyDown} onSubmit={e => { e.preventDefault(); submit(); }}>
        {/* Khối nguồn (mockup 2B): hình theo loại + nhãn nguồn | loại · khu vực, tên, lời giới thiệu, người giới thiệu.
            Mockup tự điền từ caption; chưa có bước đó nên các dòng này gõ thẳng trong khối. */}
        <div className={`places-cap-preview places-kind--${kindNow.id}`}>
          <div className="places-cap-preview__art">
            <PlaceKindArt kind={kindNow.id} size={92} />
            {srcLabel && <span className="places-cap-preview__src">{srcLabel}</span>}
          </div>
          <div className="places-cap-preview__main">
            <p className={`places-card__kind places-kind--${kindNow.id}`}>
              <AppIcon name={kindNow.icon} size={14} />{kindNow.label}
              {area && <span className="places-card__area" title={area}>· {area}</span>}
            </p>
            <input
              className="places-input places-input--preview"
              value={f.name}
              onChange={e => set('name', e.target.value)}
              placeholder="Tên chỗ"
              aria-label="Tên chỗ"
              maxLength={120}
              data-autofocus
              required
            />
            {editing ? (
              place?.note && <p className="places-cap-preview__quote">“{place.note}”</p>
            ) : (
              <>
                <textarea className="places-input places-input--bare places-cap-preview__say" rows={2} value={src.quote} maxLength={500}
                  onChange={e => setSrc(s => ({ ...s, quote: e.target.value }))}
                  placeholder="Lời giới thiệu: “Ốc hương rang muối ớt, đi nhóm 4 là vừa.”" aria-label="Lời giới thiệu" />
                <div className="places-cap-preview__by">
                  <input className="places-input places-input--bare" value={src.author} maxLength={80}
                    onChange={e => setSrc(s => ({ ...s, author: e.target.value }))}
                    placeholder="Ai giới thiệu: @angi.dau, Minh…" aria-label="Người giới thiệu" />
                  <button type="button" className={`places-chip places-chip--xs${src.platform === 'friend' ? ' is-on' : ''}`}
                    aria-pressed={src.platform === 'friend'}
                    onClick={() => setSrc(s => ({ ...s, platform: s.platform === 'friend' ? '' : 'friend' }))}>
                    Bạn kể
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
        {!editing && (
          <label className="places-input-icon">
            <AppIcon name="link" size={15} />
            <input className="places-input places-input--bare" value={src.url} onChange={e => setSrc(s => ({ ...s, url: e.target.value }))}
              placeholder="Link TikTok, Facebook, YouTube… (tuỳ chọn)" aria-label="Link giới thiệu" inputMode="url" />
            {/* Chỉ nhãn nền tảng đoán từ link — "Bạn kể" là nút riêng trong khối trên */}
            {src.url.trim() && srcPlatform && srcPlatform !== 'other' && srcPlatform !== 'friend' && (
              <span className="places-pill">{PLATFORMS.find(p => p.id === srcPlatform)?.label}</span>
            )}
          </label>
        )}

        {duplicate && (
          <div className="places-merge" role="status">
            <AppIcon name="mapPin" size={18} />
            <p>Đã có <strong>{duplicate.name}</strong>{duplicate.area ? ` · ${duplicate.area}` : ''}. Thêm lời giới thiệu này vào chỗ đó?</p>
            <div className="places-merge__actions">
              <button type="button" className="places-btn places-btn--soft places-btn--sm" onClick={merge} disabled={busy}>Gộp vào</button>
              <button type="button" className="places-btn places-btn--text places-btn--sm" onClick={() => setMergeDismissed(true)}>Vẫn tạo mới</button>
            </div>
          </div>
        )}

        {/* Ở đâu (mockup 2B): nhãn + "Dán link Google Maps" một hàng, bản đồ nhỏ có thanh địa chỉ đè ở đáy */}
        <div className="places-field">
          <div className="places-field__head">
            <span className="places-field__label">Ở đâu</span>
            <span className="places-field__tools">
              <button type="button" className="places-btn places-btn--text places-btn--sm" onClick={useMyLocation} disabled={locating}>
                <AppIcon name="crosshair" size={14} />{locating ? 'Đang lấy…' : 'Tôi đang ở đây'}
              </button>
              <button type="button" className="places-btn places-btn--text places-btn--sm" aria-expanded={mapsOpen}
                onClick={() => setMapsOpen(o => !o)}>
                <AppIcon name="link" size={14} />{f.maps_url ? 'Đổi link Google Maps' : 'Dán link Google Maps'}
              </button>
            </span>
          </div>
          {mapsOpen && (
            <label className="places-input-icon">
              <AppIcon name="link" size={15} />
              <input
                className="places-input places-input--bare"
                value={mapsInput}
                onChange={e => applyMaps(e.target.value)}
                placeholder="Dán link Google Maps để lấy vị trí"
                aria-label="Link Google Maps"
                inputMode="url"
                autoFocus
              />
            </label>
          )}
          {mapsMsg && <p className="places-hint" role="status">{mapsMsg}</p>}
          <PlacesMap
            mini
            places={[]}
            fallbackCenter={recentCenter}
            caption={(
              <input className="places-map__addr" value={f.where} onChange={e => set('where', e.target.value)}
                placeholder="Địa chỉ, hoặc chỉ khu vực: Quận 4, Đà Lạt…" aria-label="Địa chỉ" maxLength={240} />
            )}
            pin={f.lat != null ? { lat: f.lat, lng: f.lng } : null}
            onPinChange={({ lat, lng }) => setF(prev => ({ ...prev, lat, lng }))}
          />
          {/* Khu vực ngắn (lọc + nhãn thẻ) tự tách từ địa chỉ; chỉ hiện khi khác chữ đã gõ, cho sửa nếu tách sai */}
          {areaOpen ? (
            <label className="places-input-icon">
              <AppIcon name="mapPin" size={15} />
              <input className="places-input places-input--bare" value={area} autoFocus maxLength={60}
                onChange={e => setF(prev => ({ ...prev, area: e.target.value, areaTouched: true }))}
                onBlur={() => setAreaOpen(false)}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); setAreaOpen(false); } }}
                placeholder="Khu vực để lọc: Đống Đa, Quận 4…" aria-label="Khu vực để lọc" />
            </label>
          ) : (f.areaTouched || (area && area !== f.where.trim()) || f.lat != null) && (
            <p className="places-hint places-hint--row">
              <span>
                {(f.areaTouched || (area && area !== f.where.trim())) && <>
                  Khu vực để lọc: <strong>{area || '—'}</strong>
                  {' · '}<button type="button" className="places-link" onClick={() => setAreaOpen(true)}>Sửa</button>
                  {f.areaTouched && <>{' · '}<button type="button" className="places-link"
                    onClick={() => setF(prev => ({ ...prev, areaTouched: false }))}>Tự tách lại</button></>}
                </>}
              </span>
              {f.lat != null && (
                <button type="button" className="places-link" onClick={() => setF(prev => ({ ...prev, lat: null, lng: null }))}>Bỏ ghim</button>
              )}
            </p>
          )}
        </div>

        <fieldset className="places-field">
          <legend className="places-field__label">Loại</legend>
          <div className="places-kind-grid" role="radiogroup" aria-label="Loại địa điểm">
            {KINDS.filter(k => k.id !== 'other' || f.kind === 'other').map(k => (
              <button
                key={k.id}
                type="button"
                role="radio"
                aria-checked={f.kind === k.id}
                className={`places-kind-opt places-kind--${k.id}${f.kind === k.id ? ' is-on' : ''}`}
                onClick={() => set('kind', k.id)}
              >
                <AppIcon name={k.icon} size={20} />{k.label}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="places-field">
          <span className="places-field__label">Món nên thử <span className="places-field__opt">· chạm để bỏ</span></span>
          <div className="places-chips">
            {f.must_try.map(d => (
              <button key={d} type="button" className="places-chip places-chip--dish is-on"
                onClick={() => set('must_try', f.must_try.filter(x => x !== d))} aria-label={`Bỏ món ${d}`}>
                <AppIcon name="check" size={13} weight="bold" />{d}
              </button>
            ))}
            {f.must_try.length < MAX_MUST_TRY && (
              <input className="places-input places-input--chip" value={dish} onChange={e => setDish(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); addDish(); } }}
                onBlur={() => dish.trim() && addDish()}
                placeholder="+ Thêm món" aria-label="Thêm món nên thử" maxLength={60} />
            )}
          </div>
        </div>

        <fieldset className="places-field">
          <legend className="places-field__label">Hợp với</legend>
          <div className="places-chips" role="group" aria-label="Hợp với dịp nào">
            {OCCASIONS.map(o => (
              <button key={o.id} type="button" className={`places-chip${f.occasions.includes(o.id) ? ' is-on' : ''}`}
                aria-pressed={f.occasions.includes(o.id)} onClick={() => toggleIn('occasions', o.id)}>
                {o.label}
              </button>
            ))}
          </div>
        </fieldset>

        {/* Ngoài mockup: giờ / giá / ghi chú (trang chi tiết hiện chúng) — gập lại cho form gọn như 2B */}
        {!more ? (
          <button type="button" className="places-more-btn" onClick={() => setMore(true)} aria-expanded="false">
            <AppIcon name="plus" size={15} />Thêm giờ mở cửa, giá, ghi chú
          </button>
        ) : (
          <>
            <div className="places-field">
              <span className="places-field__label" id="places-hours-l">Giờ mở cửa</span>
              <div className="places-hours" role="group" aria-labelledby="places-hours-l">
                <input type="time" className="places-input" value={f.hours.open} aria-label="Giờ mở"
                  onChange={e => set('hours', { ...f.hours, open: e.target.value })} />
                <span className="places-hours__dash" aria-hidden="true">–</span>
                <input type="time" className="places-input" value={f.hours.close} aria-label="Giờ đóng"
                  onChange={e => set('hours', { ...f.hours, close: e.target.value })} />
                {(f.hours.open || f.hours.close) && (
                  <button type="button" className="places-icon-btn places-icon-btn--sm" aria-label="Bỏ giờ mở cửa"
                    onClick={() => set('hours', { ...f.hours, open: '', close: '' })}>
                    <AppIcon name="x" size={13} />
                  </button>
                )}
              </div>
            </div>

            <div className="places-row2">
              <label className="places-field">
                <span className="places-field__label">Giá / người</span>
                <input className="places-input" value={f.price} onChange={e => set('price', e.target.value)}
                  placeholder="120k" inputMode="decimal" />
              </label>
              <label className="places-field">
                <span className="places-field__label">Ngày nghỉ <span className="places-field__opt">· tuỳ chọn</span></span>
                <input className="places-input" value={f.hours.off} onChange={e => set('hours', { ...f.hours, off: e.target.value })}
                  placeholder="nghỉ thứ Hai" maxLength={60} />
              </label>
            </div>

            <label className="places-field">
              <span className="places-field__label">Ghi chú riêng</span>
              <textarea className="places-input places-textarea" rows={2} value={f.note} maxLength={2000}
                onChange={e => set('note', e.target.value)} placeholder="Nên tới sau 21h, gửi xe đầu hẻm…" />
            </label>
          </>
        )}
      </form>
    </PlacesSheet>
  );
}
