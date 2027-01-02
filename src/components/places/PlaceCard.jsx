import { memo } from 'react';
import AppIcon from '../AppIcon';
import PlaceKindArt from './PlaceKindArt';
import { kindOf, PLATFORM } from './placesData';
import { placeState, planBadge, timeAgo, distanceM, formatDistance, hasCoords } from '../../utils/placeLogic';

/**
 * Thẻ chỗ (mockup 2A): hình theo loại + nhãn nguồn, nút dấu tích góc phải, loại · khu vực, tên, lời trích,
 * ngày lưu · khoảng cách. Đã đến: dấu tích đặc + sao. Có hẹn: viên hẹn.
 * Bấm thẻ = mở chi tiết; nút dấu tích = đánh dấu đã đến; ⋯ / chuột phải = menu thao tác.
 */
function PlaceCard({ place, origin, today, active, trip = null, onOpenTrip, onOpen, onVisit, onMenu, onHover }) {
  const kind = kindOf(place.kind);
  const st = placeState(place);
  const visited = st.state === 'visited';
  const firstSource = (place.place_sources || [])[0];
  const quoteSource = (place.place_sources || []).find(s => s.quote);
  const platform = firstSource ? PLATFORM[firstSource.platform] : null;
  const badge = planBadge(place.plan_task, today);
  const dist = origin && hasCoords(place) ? formatDistance(distanceM(origin, place)) : '';
  const lastNote = st.lastVisit?.note;

  return (
    <article
      className={`places-card${visited ? ' is-visited' : ''}${active ? ' is-active' : ''}`}
      onMouseEnter={() => onHover?.(place.id)}
      onMouseLeave={() => onHover?.(null)}
      onContextMenu={e => { e.preventDefault(); onMenu(place, { x: e.clientX, y: e.clientY }); }}
    >
      <div className={`places-card__art places-kind--${kind.id}`}>
        <PlaceKindArt kind={kind.id} />
        {platform && firstSource.platform !== 'other' && (
          <span className="places-card__src">
            {platform.video && <AppIcon name="play" size={10} weight="fill" />}
            {platform.label}
          </span>
        )}
        <button
          type="button"
          className={`places-visited-btn${visited ? ' is-visited' : ''}`}
          onClick={() => onVisit(place)}
          aria-label={visited ? `Ghi thêm một lần đến ${place.name}` : `Đánh dấu đã đến ${place.name}`}
          title={visited ? 'Ghi thêm một lần đến' : 'Đánh dấu đã đến'}
        >
          <AppIcon name="checkCircle" size={18} weight={visited ? 'fill' : 'regular'} />
        </button>
      </div>

      <div className="places-card__body">
        <p className={`places-card__kind places-kind--${kind.id}`}>
          <AppIcon name={kind.icon} size={14} />
          {kind.label}
          {place.area && <span className="places-card__area" title={place.area}>· {place.area}</span>}
        </p>
        {/* Nút phủ cả thẻ để mở chi tiết — tên là nhãn truy cập */}
        <h3 className="places-card__name">
          <button type="button" className="places-card__open" onClick={() => onOpen(place)}>{place.name}</button>
        </h3>
        {visited ? (
          <p className="places-card__visit">
            {st.rating != null && (
              <span className="places-stars-mini" aria-label={`${st.rating} sao`}>
                <AppIcon name="star" size={13} weight="fill" />{st.rating}
              </span>
            )}
            {st.lastVisit?.revisit === 'yes' && <span>Sẽ quay lại</span>}
            {st.visitCount > 1 && <span>{st.visitCount} lần</span>}
          </p>
        ) : null}
        {visited && lastNote ? (
          <p className="places-card__quote">“{lastNote}”</p>
        ) : quoteSource ? (
          <p className="places-card__quote">
            “{quoteSource.quote}”{quoteSource.author && <span className="places-card__by"> — {quoteSource.author}</span>}
          </p>
        ) : place.note ? (
          <p className="places-card__quote places-card__quote--plain">{place.note}</p>
        ) : null}
        {trip && (
          <button type="button" className="places-link places-card__trip" onClick={() => onOpenTrip(trip)}>
            <AppIcon name="flag" size={13} />
            Chuyến đi · {(trip.trip_options || []).length ? `${trip.trip_options.length} lựa chọn tour` : trip.title}
          </button>
        )}
        <p className="places-card__meta">
          <span className="places-card__when">
            {visited ? `đến ${timeAgo(`${st.lastVisit.visited_on}T12:00:00`)}` : `lưu ${timeAgo(place.created_at)}`}
          </span>
          {badge && (
            <span className={`places-pill places-pill--plan${badge.overdue ? ' is-overdue' : ''}`}>
              <AppIcon name="calendar" size={12} />{badge.label}
            </span>
          )}
          {dist && <span className="places-card__dist"><AppIcon name="navigationArrow" size={12} />{dist}</span>}
        </p>
      </div>

      <button
        type="button"
        className="places-icon-btn places-card__more"
        aria-label={`Thao tác với ${place.name}`}
        onClick={e => { const r = e.currentTarget.getBoundingClientRect(); onMenu(place, { x: r.right - 200, y: r.bottom + 4 }); }}
      >
        <AppIcon name="dots" size={18} weight="bold" />
      </button>
    </article>
  );
}

export default memo(PlaceCard);
