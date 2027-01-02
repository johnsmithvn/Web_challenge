import { useMemo, useRef, useState } from 'react';
import AppIcon from '../AppIcon';
import PlacesSheet from './PlacesSheet';
import DatePickerPopover from '../DatePickerPopover';
import UrlInputPopover from '../UrlInputPopover';
import { REVISITS, financeFor, popoverAt } from './placesData';
import {
  cleanVisit, cleanList, dishMentions, placeState, ratingLabel, shortDay, photoSrc, MAX_DISHES, MAX_PHOTOS,
} from '../../utils/placeLogic';
import { normalizeHttpUrl } from '../../utils/mediaUtils';
import { parseCurrencyInput, formatVND } from '../../utils/currencyUtils';
import { toDateStr } from '../../utils/dateUtils';

/**
 * Ghi một lần đến + cảm nhận (mockup 2D) — hoặc Sửa một lần ghé khi có `visit`.
 * Ngày đến (mặc định hôm nay, đổi được), 5 sao + nhãn, Sẽ quay lại / Có thể / Một lần thôi, Món đã gọi (chip từ
 * món nên thử, chạm = ngon ♥), cảm nhận, số người, ảnh (dán link hoặc tải lên Drive qua UrlInputPopover dùng chung),
 * chi phí + công tắc ghi vào Tài chính. "Để sau" đóng không lưu.
 * Ghi mới: RPC light_place (một transaction). Sửa: chỉ sửa lần ghé — giao dịch Tài chính đã ghi (nếu có) giữ nguyên,
 * sửa số tiền ở Tài chính.
 *
 * @param {object|null} visit — có = Sửa lần ghé
 * @param {(visit, finance|null) => Promise<boolean>} onSave — finance luôn null khi sửa
 */
export default function PlaceVisitSheet({ place, visit = null, finCats, onSave, onClose }) {
  const editing = !!visit;
  const today = toDateStr();
  const st = placeState(place);
  const fin = useMemo(() => financeFor(place.kind, finCats), [place.kind, finCats]);
  const suggested = useMemo(() => dishMentions(place).map(d => d.name).slice(0, 12), [place]);

  const [visitedOn, setVisitedOn] = useState(visit?.visited_on || today);
  const [datePop, setDatePop] = useState(null);         // style của lịch khi đang mở
  const [rating, setRating] = useState(visit?.rating ?? null);
  const [revisit, setRevisit] = useState(visit?.revisit ?? null);
  const [dishes, setDishes] = useState(() => cleanList([...(visit?.dishes || []), ...suggested], MAX_DISHES));
  const [ordered, setOrdered] = useState(visit?.dishes || []);      // đã gọi
  const [liked, setLiked] = useState(visit?.liked_dishes || []);    // ngon (luôn nằm trong đã gọi)
  const [dish, setDish] = useState('');
  const [note, setNote] = useState(visit?.note || '');
  const [party, setParty] = useState(visit?.party_size ? String(visit.party_size) : '');
  const [spent, setSpent] = useState(visit?.spent ? String(visit.spent) : '');
  const [toFinance, setToFinance] = useState(true);
  const [photos, setPhotos] = useState(visit?.photos || []);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const photoBtnRef = useRef(null);

  const spentNum = spent ? parseCurrencyInput(spent) : 0;
  const writeFinance = !editing && toFinance && spentNum > 0;

  // Chạm món: chưa gọi → đã gọi + ngon; ngon → chỉ đã gọi; đã gọi → bỏ.
  const cycleDish = (d) => {
    const isOrdered = ordered.includes(d);
    const isLiked = liked.includes(d);
    if (!isOrdered) { setOrdered(o => [...o, d]); setLiked(l => [...l, d]); }
    else if (isLiked) setLiked(l => l.filter(x => x !== d));
    else setOrdered(o => o.filter(x => x !== d));
  };
  const addDish = () => {
    const name = dish.trim();
    if (!name) return;
    const next = cleanList([...dishes, name], MAX_DISHES);
    const added = next.find(x => x.toLowerCase() === name.toLowerCase()) || name;
    setDishes(next);
    if (!ordered.includes(added)) { setOrdered(o => [...o, added]); setLiked(l => [...l, added]); }
    setDish('');
  };

  const addPhoto = (raw) => {
    const url = normalizeHttpUrl(raw);
    if (!url) { setError('Link ảnh không hợp lệ.'); return; }
    setError('');
    setPhotos(p => (p.includes(url) ? p : [...p, url].slice(0, MAX_PHOTOS)));
  };

  const submit = async () => {
    if (busy) return;
    const res = cleanVisit({
      visited_on: visitedOn, rating, revisit, dishes: ordered, liked_dishes: liked,
      party_size: party, note, spent: spentNum || null, photos,
    }, today);
    if (res.error) { setError(res.error); return; }
    setError('');
    setBusy(true);
    const ok = await onSave(res.value, writeFinance ? fin : null);
    setBusy(false);
    if (ok) onClose();
  };

  const dayLabel = visitedOn === today ? 'hôm nay' : shortDay(visitedOn);
  const nth = editing ? 'sửa lần ghé' : st.visitCount === 0 ? 'lần đầu' : `lần thứ ${st.visitCount + 1}`;

  return (
    <PlacesSheet
      hideHeader
      label={editing ? `Sửa lần ghé ${place.name}` : `Đã đến ${place.name}`}
      title={place.name}
      onClose={onClose}
      draft={[visitedOn, rating, revisit, ordered, liked, dish, note, party, spent, photos]}
      error={error}
      size="sm"
      className="places-visit-form"
      footer={(
        <button type="button" className="places-btn places-btn--accent places-btn--grow places-btn--lg" onClick={submit} disabled={busy}>
          <AppIcon name="check" size={18} weight="bold" />{editing ? 'Lưu thay đổi' : 'Lưu cảm nhận'}
        </button>
      )}
    >
      {requestClose => <>
      <div className="places-visit-form__top">
        <button type="button" className="places-icon-btn" onClick={requestClose} aria-label="Đóng"><AppIcon name="x" size={18} /></button>
        <button type="button" className="places-btn places-btn--text" onClick={requestClose}>{editing ? 'Huỷ' : 'Để sau'}</button>
      </div>

      <div className="places-visit-form__hero">
        <span className="places-visit-form__glow" aria-hidden="true" />
        <span className="places-visit-form__mark" aria-hidden="true"><AppIcon name="checkCircle" size={60} weight="fill" /></span>
        <h2 className="places-visit-form__name">{place.name}</h2>
        <p className="places-visit-form__when">
          Đã đến {dayLabel} · {nth} ·{' '}
          <button type="button" className="places-link" aria-expanded={!!datePop}
            onClick={e => setDatePop(datePop ? null : popoverAt(e.currentTarget))}>
            Đổi ngày
          </button>
        </p>
        {datePop && (
          <DatePickerPopover
            value={visitedOn}
            onChange={d => d && setVisitedOn(d > today ? today : d)}
            onClose={() => setDatePop(null)}
            hideTime
            max={today}
            label="Ngày đến"
            style={datePop}
          />
        )}
      </div>

      <div className="places-visit-form__body">
        <div className="places-panel">
          <div className="places-visit-form__rate">
            <div className="places-stars" role="radiogroup" aria-label="Chấm điểm">
              {[1, 2, 3, 4, 5].map(n => (
                <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} sao`}
                  className={`places-star${rating != null && n <= rating ? ' is-on' : ''}`}
                  onClick={() => setRating(rating === n ? null : n)}>
                  <AppIcon name="star" size={26} weight={rating != null && n <= rating ? 'fill' : 'regular'} />
                </button>
              ))}
            </div>
            <span className="places-visit-form__rlabel" aria-live="polite">{ratingLabel(rating)}</span>
          </div>
          <div className="places-seg places-seg--full" role="radiogroup" aria-label="Có quay lại không">
            {REVISITS.map(r => (
              <button key={r.id} type="button" role="radio" aria-checked={revisit === r.id}
                className={`places-seg__btn${revisit === r.id ? ' is-on is-solid' : ''}`}
                onClick={() => setRevisit(revisit === r.id ? null : r.id)}>
                {r.id === 'yes' && <AppIcon name="refresh" size={14} />}{r.label}
              </button>
            ))}
          </div>
        </div>

        <section className="places-field">
          <p className="places-field__label">Món đã gọi <span className="places-field__opt">· chạm một lần = ngon, lần nữa = gọi thường</span></p>
          <div className="places-chips">
            {dishes.map(d => {
              const isOrdered = ordered.includes(d);
              const isLiked = liked.includes(d);
              return (
                <button key={d} type="button" className={`places-chip places-chip--dish${isOrdered ? ' is-on' : ''}`}
                  aria-pressed={isOrdered} aria-label={`${d}${isLiked ? ', ngon' : isOrdered ? ', đã gọi' : ''}`}
                  onClick={() => cycleDish(d)}>
                  <AppIcon name="heart" size={14} weight={isLiked ? 'fill' : 'regular'} className={isLiked ? 'places-heart is-on' : 'places-heart'} />
                  {d}
                </button>
              );
            })}
            <input className="places-input places-input--chip" value={dish} onChange={e => setDish(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addDish(); } }}
              onBlur={addDish} placeholder="+ Thêm món" aria-label="Thêm món đã gọi" maxLength={60} />
          </div>
        </section>

        <section className="places-field">
          <label className="places-field__label" htmlFor="places-visit-note">Cảm nhận</label>
          <div className="places-note-box">
            <textarea id="places-visit-note" className="places-input places-textarea places-input--bare" rows={3} maxLength={4000}
              value={note} onChange={e => setNote(e.target.value)} data-autofocus
              placeholder="Ngon gì, dở gì, mẹo cho lần sau…" />
            {photos.length > 0 && (
              <ul className="places-photos" aria-label="Ảnh của lần ghé">
                {photos.map(url => (
                  <li key={url} className="places-photo">
                    <img src={photoSrc(url)} alt="" loading="lazy" />
                    <button type="button" className="places-photo__x" aria-label="Bỏ ảnh này" onClick={() => setPhotos(p => p.filter(x => x !== url))}>
                      <AppIcon name="x" size={12} weight="bold" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div className="places-note-box__tools">
              {photos.length < MAX_PHOTOS && (
                <button type="button" ref={photoBtnRef} className="places-mini-field places-mini-field--btn" onClick={() => setPhotoOpen(v => !v)}
                  aria-expanded={photoOpen}>
                  <AppIcon name="camera" size={14} />Thêm ảnh{photos.length ? ` (${photos.length}/${MAX_PHOTOS})` : ''}
                </button>
              )}
              <label className="places-mini-field">
                <AppIcon name="users" size={14} />
                Đi
                <input className="places-input places-input--tiny" value={party} onChange={e => setParty(e.target.value.replace(/\D/g, '').slice(0, 2))}
                  inputMode="numeric" aria-label="Số người đi cùng" placeholder="–" />
                người
              </label>
            </div>
          </div>
          <UrlInputPopover
            open={photoOpen}
            onClose={() => setPhotoOpen(false)}
            onSubmit={addPhoto}
            label="Ảnh"
            placeholder="Dán link ảnh hoặc tải lên"
            icon="image"
            allowUpload
            accept="image/*"
            anchorRef={photoBtnRef}
          />
        </section>

        <div className="places-panel places-spend">
          <span className="places-spend__icon" aria-hidden="true"><AppIcon name="wallet" size={17} /></span>
          <div className="places-spend__main">
            <input className="places-input places-input--bare places-spend__input" value={spent} onChange={e => setSpent(e.target.value)}
              inputMode="decimal" placeholder="Chi phí: 360k" aria-label="Chi phí" />
            <span className="places-spend__hint">
              {spentNum > 0 ? formatVND(spentNum) : 'Tổng cả nhóm, gõ 360k hoặc 360.000'}
              {editing
                ? (visit.finance_tx_id ? ' · đã ghi Tài chính lúc lưu — sửa số tiền bên Tài chính' : ' · chỉ lưu ở lần ghé')
                : writeFinance ? ` · sẽ ghi vào Tài chính · ${fin.label}` : spentNum > 0 ? ' · không ghi Tài chính' : ''}
            </span>
          </div>
          {!editing && (
            <button type="button" role="switch" aria-checked={toFinance} aria-label="Ghi vào Tài chính"
              className={`places-switch${toFinance ? ' is-on' : ''}`} onClick={() => setToFinance(v => !v)}>
              <span aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
      </>}
    </PlacesSheet>
  );
}
