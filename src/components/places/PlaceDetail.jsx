import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import AppIcon from '../AppIcon';
import SearchSelect from '../SearchSelect';
import PlaceKindArt from './PlaceKindArt';
import { kindOf, PLATFORM, OCCASION, REVISITS } from './placesData';
import {
  placeState, sortedVisits, dishMentions, nearbyWant, directionsUrl, distanceM, formatDistance, hasCoords,
  formatPriceShort, planBadge, ratingLabel, shortDay, ddmm, cleanSource, photoSrc, parseHours, formatHours,
} from '../../utils/placeLogic';
import { formatVND } from '../../utils/currencyUtils';

const REVISIT = Object.fromEntries(REVISITS.map(r => [r.id, r.label]));

/**
 * Chi tiết chỗ (mockup 2C). Máy tính (`inline`): thay chỗ cột danh sách, bản đồ bên phải giữ nguyên;
 * điện thoại: toàn màn (route /places/:placeId nên Back chạy đúng).
 * Ai giới thiệu (gộp nhiều lần lưu, thêm / xoá, chọn bài Kiến thức), Món nên thử (đếm số lần nhắc),
 * Gần đây cũng muốn đến (+ Gom một tối), Lịch sử ghé, nút đáy Đánh dấu đã đến.
 */
export default function PlaceDetail({
  place, places, origin, today, trip = null, onOpenTrip, onPlanTrip,
  onClose, onEdit, onMenu, onVisit, onPlan, onShare, onShowCluster, onOpenPlace,
  onAddSource, onDeleteSource, onEditVisit, onDeleteVisit, onWriteArticle, fetchArticles, inline = false,
}) {
  const kind = kindOf(place.kind);
  const st = placeState(place);
  const visits = sortedVisits(place);
  const dishes = useMemo(() => dishMentions(place), [place]);
  const near = useMemo(() => nearbyWant(place, places), [place, places]);
  const badge = planBadge(place.plan_task, today);
  const hoursParts = parseHours(place.hours_note);
  const hours = { range: formatHours({ open: hoursParts.open, close: hoursParts.close }), off: hoursParts.off };
  const dist = origin && hasCoords(place) ? formatDistance(distanceM(origin, place)) : '';
  const sources = place.place_sources || [];

  const [adding, setAdding] = useState(false);
  const [src, setSrc] = useState({ url: '', author: '', quote: '', collection_id: '' });
  const [srcErr, setSrcErr] = useState('');
  const [articles, setArticles] = useState(null);

  useEffect(() => {
    if (!adding || articles) return;
    fetchArticles().then(list => setArticles(list || []));
  }, [adding, articles, fetchArticles]);

  const articleTitle = id => articles?.find(a => a.id === id)?.title;

  const saveSource = async () => {
    const r = cleanSource({ ...src, collection_id: src.collection_id || null });
    if (r.error) { setSrcErr(r.error); return; }
    if (!r.value) { setSrcErr('Ghi link, người giới thiệu, lời trích hoặc chọn một bài Kiến thức.'); return; }
    if (await onAddSource(place.id, r.value)) {
      setAdding(false);
      setSrc({ url: '', author: '', quote: '', collection_id: '' });
      setSrcErr('');
    }
  };

  const panel = (
      <aside className={`places-detail${inline ? ' places-detail--inline' : ''}`} aria-label={`Chi tiết ${place.name}`}>
        <div className={`places-detail__hero places-kind--${kind.id}`}>
          <PlaceKindArt kind={kind.id} size={150} />
          <div className="places-detail__bar">
            <button type="button" className="places-round-btn" onClick={onClose} aria-label="Quay lại"><AppIcon name="caretLeft" size={20} /></button>
            <div className="places-round-group">
              <button type="button" className="places-round-btn places-round-btn--flat" onClick={() => onEdit(place)} aria-label="Sửa"><AppIcon name="pencil" size={17} /></button>
              <button type="button" className="places-round-btn places-round-btn--flat" aria-label="Thêm thao tác"
                onClick={e => { const r = e.currentTarget.getBoundingClientRect(); onMenu(place, { x: r.right - 210, y: r.bottom + 4 }); }}>
                <AppIcon name="dots" size={17} weight="bold" />
              </button>
            </div>
          </div>
          <span className={`places-detail__state${st.state === 'visited' ? ' is-visited' : ''}`}>
            <AppIcon name={st.state === 'visited' ? 'checkCircle' : 'mapPin'} size={14} weight={st.state === 'visited' ? 'fill' : 'regular'} />
            {st.state === 'visited'
              ? `Đã đến · ${st.visitCount} lần · gần nhất ${ddmm(st.lastVisit.visited_on)}`
              : `Muốn đến · lưu ${ddmm(place.created_at)}`}
          </span>
        </div>

        <div className="places-detail__body">
          {/* main / more: màn hẹp là một cột (display: contents); chi tiết inline đủ rộng thì chia hai cột */}
          <div className="places-detail__main">
          <div className="places-detail__head">
            <p className={`places-card__kind places-kind--${kind.id}`}>
              <AppIcon name={kind.icon} size={15} />{kind.label}
              {dishes.length > 0 && <span className="places-card__area">· {dishes.slice(0, 2).map(d => d.name.toLowerCase()).join(' · ')}</span>}
            </p>
            <h1 className="places-detail__name">{place.name}</h1>
            {(place.address || place.area || dist) && (
              <p className="places-detail__addr">{[place.address || place.area, dist && `cách ${dist}`].filter(Boolean).join(' · ')}</p>
            )}
          </div>

          {(place.hours_note || place.price_per_person || place.occasions?.length > 0 || badge) && (
            <div className="places-chips">
              {badge && (
                <span className={`places-pill places-pill--plan${badge.overdue ? ' is-overdue' : ''}`}>
                  <AppIcon name="calendar" size={13} />{badge.label}
                </span>
              )}
              {/* Mockup 2C: giờ và ngày nghỉ là hai viên riêng */}
              {hours.range && <span className="places-pill"><AppIcon name="clock" size={13} />{hours.range}</span>}
              {hours.off && <span className="places-pill">{hours.off}</span>}
              {place.price_per_person > 0 && <span className="places-pill"><AppIcon name="wallet" size={13} />~{formatPriceShort(place.price_per_person)}/người</span>}
              {(place.occasions || []).map(o => <span key={o} className="places-pill">{OCCASION[o]?.label}</span>)}
            </div>
          )}

          <div className="places-detail__actions">
            <a className="places-btn places-btn--soft" href={directionsUrl(place)} target="_blank" rel="noopener noreferrer">
              <AppIcon name="navigationArrow" size={16} />Chỉ đường
            </a>
            <button type="button" className="places-btn places-btn--ghost" onClick={() => onPlan(place)}>
              <AppIcon name="calendar" size={16} />Hẹn ngày
            </button>
            <button type="button" className="places-btn places-btn--ghost" onClick={() => onShare(place)}>
              <AppIcon name="share" size={16} />Rủ bạn
            </button>
          </div>

          {/* Điểm đến của một chuyến (vd "Hà Giang loop") ↔ trang Chuyến đi */}
          {trip ? (
            <button type="button" className="places-trip-link" onClick={() => onOpenTrip(trip)}>
              <span className="places-near__icon places-kind--travel" aria-hidden="true"><AppIcon name="flag" size={16} /></span>
              <span className="places-near__text">
                <span className="places-near__name">Chuyến đi · {trip.title}</span>
                <span className="places-near__sub">{(trip.trip_options || []).length} lựa chọn tour · {(trip.trip_places || []).length} chỗ</span>
              </span>
              <AppIcon name="caretRight" size={16} />
            </button>
          ) : (place.kind === 'travel' || place.kind === 'stay') && (
            <button type="button" className="places-btn places-btn--dashed places-btn--sm places-self-start" onClick={() => onPlanTrip(place)}>
              <AppIcon name="flag" size={14} />Lên chuyến đi tới đây
            </button>
          )}

          {place.note && <p className="places-detail__note">{place.note}</p>}
          </div>

          <div className="places-detail__more">

          {visits.length > 0 && (
            <section className="places-detail__sec">
              <h2 className="places-h2">Những lần ghé <span className="places-h2__count">{visits.length}</span></h2>
              <ol className="places-visits">
                {visits.map(v => (
                  <li key={v.id} className="places-visit">
                    <div className="places-visit__head">
                      <span className="places-visit__day">{shortDay(v.visited_on)}{v.visited_on.slice(0, 4) !== today.slice(0, 4) ? `/${v.visited_on.slice(0, 4)}` : ''}</span>
                      {v.rating != null && (
                        <span className="places-stars-mini" aria-label={`${v.rating} sao`}><AppIcon name="star" size={13} weight="fill" />{v.rating} · {ratingLabel(v.rating)}</span>
                      )}
                      {v.revisit && <span className="places-visit__tag">{REVISIT[v.revisit]}</span>}
                      <span className="places-visit__tools">
                        <button type="button" className="places-icon-btn places-icon-btn--sm" aria-label={`Sửa lần ghé ${shortDay(v.visited_on)}`}
                          onClick={() => onEditVisit(place, v)}>
                          <AppIcon name="pencil" size={14} />
                        </button>
                        <button type="button" className="places-icon-btn places-icon-btn--sm" aria-label={`Xoá lần ghé ${shortDay(v.visited_on)}`}
                          onClick={() => onDeleteVisit(place, v)}>
                          <AppIcon name="trash" size={14} />
                        </button>
                      </span>
                    </div>
                    {v.note && <p className="places-visit__note">“{v.note}”</p>}
                    {v.photos?.length > 0 && (
                      <ul className="places-photos places-photos--view" aria-label="Ảnh của lần ghé">
                        {v.photos.map(url => (
                          <li key={url} className="places-photo">
                            <a href={url} target="_blank" rel="noopener noreferrer" aria-label="Mở ảnh cỡ lớn">
                              <img src={photoSrc(url)} alt="" loading="lazy" />
                            </a>
                          </li>
                        ))}
                      </ul>
                    )}
                    <p className="places-visit__meta">
                      {v.liked_dishes?.length > 0 && <span><AppIcon name="heart" size={12} weight="fill" />{v.liked_dishes.join(', ')}</span>}
                      {v.party_size && <span><AppIcon name="users" size={12} />{v.party_size} người</span>}
                      {v.spent > 0 && (
                        <span>
                          <AppIcon name="wallet" size={12} />{formatVND(v.spent)}
                          {v.finance_tx_id && <Link to="/finance/list" className="places-link"> · đã ghi Tài chính</Link>}
                        </span>
                      )}
                    </p>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <section className="places-detail__sec">
            <div className="places-sec-head">
              <h2 className="places-h2">Ai giới thiệu <span className="places-h2__count">{sources.length}</span></h2>
              {sources.length > 1 && <span className="places-faint">đã gộp {sources.length} lần lưu</span>}
            </div>
            {sources.length > 0 && (
              <div className="places-quotes">
                {sources.map(s => {
                  const pf = PLATFORM[s.platform];
                  return (
                    <article key={s.id} className="places-quote">
                      <p className="places-quote__meta">
                        <span className="places-pill places-pill--sm">{pf?.video && <AppIcon name="play" size={9} weight="fill" />}{pf?.label || 'Nguồn'}</span>
                        <span className="places-quote__who">{[s.author, ddmm(s.created_at)].filter(Boolean).join(' · ')}</span>
                        <button type="button" className="places-icon-btn places-icon-btn--sm" aria-label="Xoá lời giới thiệu này" onClick={() => onDeleteSource(place, s)}>
                          <AppIcon name="x" size={13} />
                        </button>
                      </p>
                      {s.quote && <p className="places-quote__text">“{s.quote}”</p>}
                      <p className="places-quote__links">
                        {s.url && <a href={s.url} target="_blank" rel="noopener noreferrer" className="places-link"><AppIcon name="external" size={12} />Mở link</a>}
                        {s.collection_id && <Link to="/collect" state={{ openArticleId: s.collection_id }} className="places-link"><AppIcon name="book" size={12} />Bài Kiến thức</Link>}
                      </p>
                    </article>
                  );
                })}
              </div>
            )}
            {adding ? (
              <div className="places-panel places-form places-form--tight">
                <input className="places-input" value={src.url} onChange={e => setSrc(s => ({ ...s, url: e.target.value }))}
                  placeholder="Link TikTok, Facebook…" aria-label="Link giới thiệu" inputMode="url" data-autofocus />
                <input className="places-input" value={src.author} onChange={e => setSrc(s => ({ ...s, author: e.target.value }))}
                  placeholder="Ai giới thiệu" aria-label="Người giới thiệu" maxLength={80} />
                <textarea className="places-input places-textarea" rows={2} value={src.quote} maxLength={500}
                  onChange={e => setSrc(s => ({ ...s, quote: e.target.value }))} placeholder="Lời giới thiệu" aria-label="Lời giới thiệu" />
                <SearchSelect
                  options={(articles || []).map(a => ({ value: a.id, label: a.title || 'Bài không tên' }))}
                  value={src.collection_id}
                  onChange={v => setSrc(s => ({ ...s, collection_id: v || '' }))}
                  placeholder={articles ? 'Hoặc chọn một bài Kiến thức (tuỳ chọn)' : 'Đang tải bài Kiến thức…'}
                  clearable
                  ariaLabel="Bài Kiến thức làm nguồn"
                  renderSelected={o => o?.label || articleTitle(src.collection_id)}
                />
                {srcErr && <p className="places-error" role="alert">{srcErr}</p>}
                <div className="places-form__row-end">
                  <button type="button" className="places-btn places-btn--text places-btn--sm" onClick={() => { setAdding(false); setSrcErr(''); }}>Huỷ</button>
                  <button type="button" className="places-btn places-btn--soft places-btn--sm" onClick={saveSource}>Thêm</button>
                </div>
              </div>
            ) : (
              <div className="places-sec-actions">
                <button type="button" className="places-btn places-btn--dashed places-btn--sm" onClick={() => setAdding(true)}>
                  <AppIcon name="plus" size={14} />Thêm lời giới thiệu
                </button>
                <button type="button" className="places-btn places-btn--text places-btn--sm" onClick={() => onWriteArticle(place)}>
                  <AppIcon name="note" size={14} />Viết thành bài Kiến thức
                </button>
              </div>
            )}
          </section>

          {dishes.length > 0 && (
            <section className="places-detail__sec">
              <h2 className="places-h2">Món nên thử</h2>
              <div className="places-chips places-chips--scroll">
                {dishes.map(d => (
                  <span key={d.name} className="places-chip places-chip--dish is-on places-chip--static">
                    {d.liked && <AppIcon name="heart" size={13} weight="fill" className="places-heart is-on" />}
                    {d.name}
                    {d.count > 1 && <span className="places-chip__count" aria-label={`${d.count} lần được nhắc`}>{d.count}</span>}
                  </span>
                ))}
              </div>
            </section>
          )}

          {near.length > 0 && (
            <section className="places-detail__sec">
              <div className="places-sec-head">
                <h2 className="places-h2">Gần đây cũng muốn đến</h2>
                <button type="button" className="places-btn places-btn--text places-btn--sm" onClick={() => onShowCluster([place, ...near.map(n => n.place)])}>
                  <AppIcon name="path" size={15} />Gom một tối
                </button>
              </div>
              <ul className="places-near">
                {near.map(({ place: p, distance }) => {
                  const k = kindOf(p.kind);
                  return (
                    <li key={p.id}>
                      <button type="button" className="places-near__row" onClick={() => onOpenPlace(p)}>
                        <span className={`places-near__icon places-kind--${k.id}`} aria-hidden="true"><AppIcon name={k.icon} size={16} /></span>
                        <span className="places-near__text">
                          <span className="places-near__name">{p.name}</span>
                          <span className="places-near__sub">cách {formatDistance(distance)}{p.hours_note ? ` · ${p.hours_note}` : ''}</span>
                        </span>
                        <AppIcon name="caretRight" size={16} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {!sources.length && !visits.length && !dishes.length && !place.note && (
            <p className="places-faint places-detail__empty">Chưa có gì thêm. Thêm lời giới thiệu, món nên thử hoặc đánh dấu khi đã đến.</p>
          )}
          </div>
        </div>

        <div className="places-detail__cta">
          <button type="button" className="places-btn places-btn--accent places-btn--grow places-btn--lg" onClick={() => onVisit(place)}>
            <AppIcon name="checkCircle" size={19} weight={st.state === 'visited' ? 'fill' : 'regular'} />
            {st.state === 'visited' ? 'Ghi thêm một lần đến' : 'Đánh dấu đã đến'}
          </button>
        </div>
      </aside>
  );
  if (inline) return panel;
  return (
    <div className="places-detail-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      {panel}
    </div>
  );
}

