import { useMemo, useState } from 'react';
import AppIcon from '../AppIcon';
import ActionMenu from '../ActionMenu';
import { useConfirm } from '../ConfirmModal';
import PlacesLayer from './PlacesLayer';
import TripPrep from './TripPrep';
import TripOptionSheet from './TripOptionSheet';
import TripChooseDialog from './TripChooseDialog';
import AddPlacesSheet from './AddPlacesSheet';
import { kindOf } from './placesData';
import {
  sortOptions, optionLetter, pickedOption, nextSortOrder, tripEstimate, groupTripPlaces, formatTripRange, countdown,
  pastTripHint, tripDayCount, TRIP_STATUS_LABEL,
} from '../../utils/tripLogic';
import { placeState, shortDay } from '../../utils/placeLogic';
import { formatVND } from '../../utils/currencyUtils';

const ROWS = [
  ['price', 'Giá / người'],
  ['schedule', 'Lịch'],
  ['includes', 'Gồm'],
  ['excludes', 'Chưa gồm'],
  ['source', 'Nguồn'],
  ['pros', 'Ưu'],
  ['cons', 'Nhược'],
  ['my_note', 'Ghi chú của tôi'],
];

const hostOf = (url) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return 'link'; } };

/** Năm sao chọn được (sau chuyến). */
function Stars({ value, onChange, label }) {
  return (
    <div className="places-stars places-stars--sm" role="radiogroup" aria-label={label}>
      {[1, 2, 3, 4, 5].map(n => (
        <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} sao`}
          className={`places-star${value != null && n <= value ? ' is-on' : ''}`} onClick={() => onChange(value === n ? null : n)}>
          <AppIcon name="star" size={20} weight={value != null && n <= value ? 'fill' : 'regular'} />
        </button>
      ))}
    </div>
  );
}

/** Ô của bảng so sánh theo dòng. */
function Cell({ row, o, cheapest }) {
  switch (row) {
    case 'price':
      return o.price_per_person ? (
        <>
          <span className="places-cmp__big">{formatVND(o.price_per_person)}</span>
          {(o.price_note || cheapest) && (
            <span className="places-cmp__sub">{[o.price_note, cheapest && 'rẻ nhất'].filter(Boolean).join(' · ')}</span>
          )}
        </>
      ) : <span className="places-cmp__none">Chưa có giá</span>;
    case 'schedule':
      return o.schedule || o.schedule_note ? (
        <>
          {o.schedule && <span>{o.schedule}</span>}
          {o.schedule_note && <span className="places-cmp__sub">{o.schedule_note}</span>}
        </>
      ) : <span className="places-cmp__none">—</span>;
    case 'includes':
    case 'excludes': {
      const list = o[row] || [];
      return list.length ? (
        <ul className={`places-cmp__list places-cmp__list--${row}`}>
          {list.map(it => <li key={it}><AppIcon name={row === 'includes' ? 'check' : 'x'} size={14} weight="bold" />{it}</li>)}
        </ul>
      ) : <span className="places-cmp__none">—</span>;
    }
    case 'source':
      return o.source_url || o.source_note ? (
        <>
          {o.source_url && (
            <a className="places-link" href={o.source_url} target="_blank" rel="noopener noreferrer">
              <AppIcon name="external" size={12} />{hostOf(o.source_url)}
            </a>
          )}
          {o.source_note && <span className="places-cmp__sub">{o.source_note}</span>}
        </>
      ) : <span className="places-cmp__none">—</span>;
    case 'pros':
    case 'cons':
      return o[row] ? (
        <span className={`places-cmp__point places-cmp__point--${row}`}>
          <AppIcon name={row === 'pros' ? 'plusCircle' : 'minusCircle'} size={15} />{o[row]}
        </span>
      ) : <span className="places-cmp__none">—</span>;
    case 'my_note':
      return o.my_note ? <span className="places-cmp__quote">“{o.my_note}”</span> : <span className="places-cmp__none">Chưa có</span>;
    default:
      return null;
  }
}

/**
 * Chuyến đi (mockup 2E, máy tính; điện thoại xếp dọc, bảng so sánh cuộn ngang trong khung):
 * gợi ý lần trước · bảng so sánh lựa chọn (cùng thứ tự dòng, Chốt) · các chỗ theo ngày (đánh dấu đã đến ngay tại đó) ·
 * chuẩn bị (đẩy sang Nhiệm vụ) · ước tính · sau chuyến (chấm điểm).
 */
export default function TripView({
  trip, trips, places, today, api, finCats, onBack, onEdit, onTrash, onShare, onOpenTrip, onOpenPlace, onVisitPlace, onToast,
}) {
  const [optSheet, setOptSheet] = useState(null);    // { option?, quote? }
  const [choosing, setChoosing] = useState(null);    // option
  const [adding, setAdding] = useState(false);
  const [menu, setMenu] = useState(null);            // { at, items, label }
  const [review, setReview] = useState(trip.review || '');
  const { confirm, ConfirmModal } = useConfirm();

  const options = useMemo(() => sortOptions(trip.trip_options), [trip.trip_options]);
  const letterOf = id => optionLetter(options.findIndex(o => o.id === id));
  const picked = pickedOption(trip);
  const est = tripEstimate(trip, picked);
  const placeById = useMemo(() => new Map(places.map(p => [p.id, p])), [places]);
  const grouped = groupTripPlaces(trip, placeById);
  const allTripPlaces = [...grouped.days.flatMap(d => d.places), ...grouped.unscheduled];
  const visitedCount = allTripPlaces.filter(p => placeState(p).state === 'visited').length;
  const hint = pastTripHint(trips, trip);
  const dest = trip.place_id ? placeById.get(trip.place_id) : null;
  const priced = options.filter(o => o.price_per_person > 0);
  const cheapestId = priced.length > 1 ? priced.reduce((m, o) => (o.price_per_person < m.price_per_person ? o : m)).id : null;
  const nDays = tripDayCount(trip);
  const left = countdown(trip, today);
  const tripOver = trip.status === 'done' || (trip.end_date && trip.end_date < today);

  const report = r => { if (r?.error) onToast(r.error); return !r?.error; };

  const saveOption = async (fields) => {
    if (optSheet?.option) return report(await api.updateOption(trip.id, optSheet.option.id, fields));
    return report(await api.addOption(trip.id, fields, nextSortOrder(options)));
  };

  const removeOption = async (o) => {
    const ok = await confirm({
      title: `Xoá lựa chọn “${o.name}”?`,
      message: 'Giá, lịch và ghi chú của lựa chọn này mất hẳn, không khôi phục được.'
        + (o.pick === 'chosen' && trip.finance_tx_id ? ' Giao dịch đã ghi bên Tài chính vẫn giữ.' : ''),
      confirmLabel: 'Xoá',
      danger: true,
    });
    if (ok) report(await api.deleteOption(trip.id, o.id));
  };

  const openOptionMenu = (o, e) => {
    const r = e.currentTarget.getBoundingClientRect();
    setMenu({
      at: { x: Math.max(8, r.right - 210), y: r.bottom + 4 },
      label: `Thao tác với lựa chọn ${letterOf(o.id)}`,
      items: [
        { key: 'edit', icon: 'pencil', label: 'Sửa', onSelect: () => setOptSheet({ option: o }) },
        o.pick === 'chosen' ? null : {
          key: 'lean', icon: 'flag', label: o.pick === 'leaning' ? 'Bỏ “đang nghiêng về”' : 'Đang nghiêng về',
          onSelect: async () => report(await api.setLeaning(trip.id, o.pick === 'leaning' ? null : o.id)),
        },
        { key: 'del', icon: 'trash', label: 'Xoá lựa chọn', danger: true, divider: true, onSelect: () => removeOption(o) },
      ].filter(Boolean),
    });
  };

  const openTripMenu = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const setStatus = status => async () => report(await api.updateTrip(trip.id, { status }));
    setMenu({
      at: { x: Math.max(8, r.right - 220), y: r.bottom + 4 },
      label: 'Thao tác với chuyến đi',
      items: [
        { key: 'edit', icon: 'pencil', label: 'Sửa chuyến', onSelect: onEdit },
        trip.status !== 'done' && { key: 'done', icon: 'checkCircle', label: 'Đánh dấu đã đi', onSelect: setStatus('done') },
        trip.status !== 'planning' && { key: 'plan', icon: 'refresh', label: 'Quay lại đang chọn', onSelect: setStatus('planning') },
        trip.status !== 'cancelled' && { key: 'cancel', icon: 'prohibit', label: 'Huỷ chuyến', onSelect: setStatus('cancelled') },
        { key: 'trash', icon: 'trash', label: 'Bỏ vào thùng rác', danger: true, divider: true, onSelect: onTrash },
      ].filter(Boolean),
    });
  };

  const placeRow = (p) => {
    const k = kindOf(p.kind);
    const visited = placeState(p).state === 'visited';
    const row = (trip.trip_places || []).find(r => r.place_id === p.id);
    return (
      <li key={p.id} className="places-day__place">
        <button type="button" className={`places-visited-mini${visited ? ' is-visited' : ''}`} onClick={() => onVisitPlace(p)}
          aria-label={visited ? `Ghi thêm một lần đến ${p.name}` : `Đánh dấu đã đến ${p.name}`}>
          <AppIcon name="checkCircle" size={17} weight={visited ? 'fill' : 'regular'} />
        </button>
        <button type="button" className="places-day__name" onClick={() => onOpenPlace(p)}>
          <span className={`places-day__kind places-kind--${k.id}`} aria-hidden="true"><AppIcon name={k.icon} size={13} /></span>
          {p.name}
        </button>
        <select className="places-day__move" value={row?.day_index || ''} aria-label={`Đổi ngày của ${p.name}`}
          onChange={async e => report(await api.moveTripPlace(trip.id, p.id, e.target.value ? Number(e.target.value) : null))}>
          <option value="">–</option>
          {Array.from({ length: nDays || Math.max(4, grouped.days.length + 1) }, (_, i) => i + 1).map(d => <option key={d} value={d}>N{d}</option>)}
        </select>
        <button type="button" className="places-icon-btn places-icon-btn--sm" aria-label={`Bỏ ${p.name} khỏi chuyến`}
          onClick={async () => report(await api.removeTripPlace(trip.id, p.id))}>
          <AppIcon name="x" size={13} />
        </button>
      </li>
    );
  };

  return (
    <div className="places-trip">
      <header className="places-trip__head">
        <div className="places-trip__titles">
          <button type="button" className="places-link places-trip__back" onClick={onBack}>
            <AppIcon name="caretLeft" size={14} />Chuyến đi{trip.region ? ` · ${trip.region}` : ''}
          </button>
          <h1 className="places-trip__title">
            {trip.title}{trip.tagline && <> <em>{trip.tagline}</em></>}
          </h1>
          <div className="places-chips">
            <span className="places-pill"><AppIcon name="calendar" size={13} />{formatTripRange(trip)}</span>
            <span className="places-pill"><AppIcon name="users" size={13} />{trip.people} người</span>
            <span className={`places-pill places-pill--status is-${trip.status}`}><i aria-hidden="true" />{TRIP_STATUS_LABEL[trip.status]}{left ? ` · ${left}` : ''}</span>
            {dest && (
              <button type="button" className="places-pill places-pill--link" onClick={() => onOpenPlace(dest)}>
                <AppIcon name="mapPin" size={13} />{dest.name}
              </button>
            )}
          </div>
        </div>
        <div className="places-trip__actions">
          <button type="button" className="places-btn places-btn--ghost" onClick={onShare}><AppIcon name="share" size={16} />Rủ bạn đi cùng</button>
          <button type="button" className="places-icon-btn places-icon-btn--box" aria-label="Thao tác với chuyến đi" onClick={openTripMenu}>
            <AppIcon name="dots" size={18} weight="bold" />
          </button>
        </div>
      </header>

      <div className="places-trip__grid">
        <div className="places-trip__main">
          {hint && (
            <div className="places-hint-card">
              <span className="places-hint-card__icon" aria-hidden="true"><AppIcon name="history" size={18} /></span>
              <p>
                Lần trước ở <strong>{hint.trip.region || hint.trip.title}{hint.trip.start_date ? ` · ${hint.trip.start_date.slice(5, 7)}/${hint.trip.start_date.slice(0, 4)}` : ''}</strong>
                {hint.option ? ` bạn chọn ${hint.option.name.toLowerCase()}` : ''}
                {hint.rating != null ? `, chấm ${hint.rating}/5` : ''}
                {hint.review ? <>: <em>“{hint.review}”</em></> : '.'}
              </p>
              <button type="button" className="places-link" onClick={() => onOpenTrip(hint.trip)}>Xem chuyến cũ</button>
            </div>
          )}

          <section className="places-trip-cmp" aria-labelledby="places-cmp-h">
            <div className="places-sec-head places-sec-head--wrap">
              <div>
                <h2 id="places-cmp-h" className="places-h2">So sánh lựa chọn</h2>
                <p className="places-faint places-m0">{options.length ? `${options.length} lựa chọn · cùng thứ tự dòng để so bằng mắt` : 'Thêm các tour / cách đi bạn đang cân nhắc'}</p>
              </div>
              <div className="places-sec-actions">
                <button type="button" className="places-btn places-btn--ghost places-btn--sm" onClick={() => setOptSheet({ quote: true })}>
                  <AppIcon name="clipboard" size={14} />Dán báo giá
                </button>
                <button type="button" className="places-btn places-btn--soft places-btn--sm" onClick={() => setOptSheet({})}>
                  <AppIcon name="plus" size={14} />Thêm lựa chọn
                </button>
              </div>
            </div>

            {options.length === 0 ? (
              <div className="places-empty places-empty--tight">
                <p>Chưa có lựa chọn nào.</p>
                <p className="places-faint">Dán báo giá của nhà tour, hoặc thêm “Tự túc” để so.</p>
              </div>
            ) : (
              <div className="places-cmp-scroll" tabIndex={0} role="region" aria-label="Bảng so sánh lựa chọn, cuộn ngang được">
                <table className="places-cmp" style={{ '--cols': options.length }}>
                  <thead>
                    <tr>
                      <th scope="col" className="places-cmp__rowh"><span className="places-sr">Tiêu chí</span></th>
                      {options.map((o, i) => (
                        <th key={o.id} scope="col" className={`places-cmp__col${o.pick ? ` is-${o.pick}` : ''}`}>
                          {o.pick === 'leaning' && <span className="places-cmp__flag">Đang nghiêng về</span>}
                          {o.pick === 'chosen' && <span className="places-cmp__flag is-chosen"><AppIcon name="check" size={11} weight="bold" />Đã chốt</span>}
                          <span className="places-cmp__name">
                            <span className="places-cmp__letter" aria-hidden="true">{optionLetter(i)}</span>
                            <span>{o.name}</span>
                            <button type="button" className="places-icon-btn places-icon-btn--sm places-cmp__more"
                              aria-label={`Thao tác với lựa chọn ${optionLetter(i)}`} onClick={e => openOptionMenu(o, e)}>
                              <AppIcon name="dots" size={15} weight="bold" />
                            </button>
                          </span>
                          {o.provider && <span className="places-cmp__sub">{o.provider}</span>}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {ROWS.map(([row, label]) => (
                      <tr key={row}>
                        <th scope="row" className="places-cmp__rowh">{label}</th>
                        {options.map(o => (
                          <td key={o.id} className={`places-cmp__cell places-cmp__cell--${row}${o.pick ? ` is-${o.pick}` : ''}`}>
                            <Cell row={row} o={o} cheapest={o.id === cheapestId} />
                          </td>
                        ))}
                      </tr>
                    ))}
                    <tr className="places-cmp__foot">
                      <th scope="row" className="places-cmp__rowh">{tripOver ? 'Chấm sau chuyến' : <span className="places-sr">Chốt</span>}</th>
                      {options.map((o, i) => (
                        <td key={o.id} className={`places-cmp__cell${o.pick ? ` is-${o.pick}` : ''}`}>
                          {tripOver && o.pick === 'chosen' ? (
                            <Stars value={o.rating ?? null} label={`Chấm lựa chọn ${optionLetter(i)}`}
                              onChange={async v => report(await api.updateOption(trip.id, o.id, { rating: v }))} />
                          ) : o.pick === 'chosen' ? (
                            <span className="places-cmp__chosen"><AppIcon name="checkCircle" size={16} weight="fill" />Đã chốt {optionLetter(i)}</span>
                          ) : (
                            <button type="button" className={`places-btn places-btn--sm ${o.pick === 'leaning' ? 'places-btn--accent' : 'places-btn--outline'}`}
                              onClick={() => setChoosing(o)}>
                              Chốt lựa chọn {optionLetter(i)}
                            </button>
                          )}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {tripOver && (
            <section className="places-trip-box" aria-labelledby="places-after-h">
              <h2 id="places-after-h" className="places-h2">Sau chuyến</h2>
              {trip.status !== 'done' && (
                <p className="places-hint">Chuyến đã qua ngày về.{' '}
                  <button type="button" className="places-link" onClick={async () => report(await api.updateTrip(trip.id, { status: 'done' }))}>Đánh dấu đã đi</button>
                </p>
              )}
              <div className="places-after">
                <span className="places-field__label">Cả chuyến</span>
                <Stars value={trip.rating ?? null} label="Chấm cả chuyến"
                  onChange={async v => report(await api.updateTrip(trip.id, { rating: v }))} />
              </div>
              <textarea className="places-input places-textarea" rows={3} value={review} maxLength={4000}
                onChange={e => setReview(e.target.value)} aria-label="Nhận xét sau chuyến"
                placeholder="Lần sau nên đi tour hay tự túc, mùa nào đẹp, nhớ mang gì…" />
              <button type="button" className="places-btn places-btn--soft places-btn--sm places-self-start"
                disabled={review === (trip.review || '')}
                onClick={async () => { if (report(await api.updateTrip(trip.id, { review: review.trim() }))) onToast('Đã lưu nhận xét — lần sau lên chuyến cùng vùng sẽ thấy lại.'); }}>
                Lưu nhận xét
              </button>
              <p className="places-faint places-m0">Bấm dấu tích cạnh từng chỗ ở cột bên để ghi cảm nhận riêng.</p>
            </section>
          )}
        </div>

        <aside className="places-trip__side" aria-label="Kế hoạch chuyến">
          <section className="places-trip-box" aria-labelledby="places-days-h">
            <div className="places-sec-head">
              <h2 id="places-days-h" className="places-h2">Các chỗ trong chuyến</h2>
              <span className="places-faint">
                {allTripPlaces.length ? `${allTripPlaces.length} chỗ · ${visitedCount ? `đã đến ${visitedCount}` : 'chưa đến chỗ nào'}` : ''}
              </span>
            </div>
            {grouped.days.length > 0 && (
              <ol className="places-days">
                {grouped.days.map(d => (
                  <li key={d.day} className={`places-day${d.places.length ? '' : ' is-empty'}`}>
                    <p className="places-day__label">Ngày {d.day}{d.date ? ` · ${shortDay(d.date)}` : ''}</p>
                    {d.places.length ? <ul className="places-day__list">{d.places.map(placeRow)}</ul> : <p className="places-faint places-m0">Chưa có chỗ nào</p>}
                  </li>
                ))}
              </ol>
            )}
            {grouped.unscheduled.length > 0 && (
              <div className="places-day">
                <p className="places-day__label">Chưa xếp ngày</p>
                <ul className="places-day__list">{grouped.unscheduled.map(placeRow)}</ul>
              </div>
            )}
            <button type="button" className="places-btn places-btn--dashed places-btn--sm places-self-start" onClick={() => setAdding(true)}>
              <AppIcon name="plus" size={14} />Thêm từ Muốn đến
            </button>
          </section>

          <TripPrep trip={trip} today={today} onUpdateTrip={(patch, extra) => api.updateTrip(trip.id, patch, extra)} onToast={onToast} />

          <section className="places-trip-box" aria-labelledby="places-est-h">
            <h2 id="places-est-h" className="places-h2">Ước tính · {trip.people} người</h2>
            {est.lines.length ? (
              <dl className="places-est">
                {est.lines.map((l, i) => (
                  <div key={i} className="places-est__row"><dt>{l.label}</dt><dd>{formatVND(l.amount)}</dd></div>
                ))}
                <div className="places-est__row places-est__total"><dt>Tổng</dt><dd>≈ {formatVND(est.total)}</dd></div>
              </dl>
            ) : (
              <p className="places-faint places-m0">Chọn “đang nghiêng về” một lựa chọn có giá, hoặc thêm chi phí khác trong Sửa chuyến.</p>
            )}
            {est.hasUnknown && picked && <p className="places-hint">Lựa chọn {letterOf(picked.id)} chưa có giá — tổng chỉ gồm phần đã biết.</p>}
            <p className="places-faint places-m0">
              {trip.finance_tx_id ? 'Đã ghi vào Tài chính · Du lịch khi chốt.' : 'Chốt một lựa chọn để ghi vào Tài chính · Du lịch.'}
            </p>
            <button type="button" className="places-link places-self-start" onClick={onEdit}>Sửa chi phí khác</button>
          </section>
        </aside>
      </div>

      {(optSheet || choosing || adding || menu || ConfirmModal) && (
        <PlacesLayer>
          {ConfirmModal}
          {menu && <ActionMenu at={menu.at} items={menu.items} label={menu.label} onClose={() => setMenu(null)} />}
          {optSheet && (
            <TripOptionSheet
              option={optSheet.option || null}
              letter={optSheet.option ? letterOf(optSheet.option.id) : optionLetter(options.length)}
              startWithQuote={!!optSheet.quote}
              onSave={saveOption}
              onClose={() => setOptSheet(null)}
            />
          )}
          {choosing && (
            <TripChooseDialog
              trip={trip}
              option={choosing}
              letter={letterOf(choosing.id)}
              finCats={finCats}
              onConfirm={async (finance) => {
                const ok = report(await api.chooseOption(trip.id, choosing.id, finance));
                if (ok) onToast(finance ? `Đã chốt ${choosing.name} · ghi ${formatVND(finance.amount)} vào Tài chính` : `Đã chốt ${choosing.name}`);
                return ok;
              }}
              onClose={() => setChoosing(null)}
            />
          )}
          {adding && (
            <AddPlacesSheet
              trip={trip}
              places={places}
              onAdd={async (ids, day) => {
                const base = (trip.trip_places || []).reduce((m, r) => Math.max(m, r.sort_order ?? 0), 0);
                return report(await api.addTripPlaces(trip.id, ids.map((place_id, i) => ({ place_id, day_index: day, sort_order: base + i + 1 }))));
              }}
              onClose={() => setAdding(false)}
            />
          )}
        </PlacesLayer>
      )}
    </div>
  );
}
