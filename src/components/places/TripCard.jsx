import AppIcon from '../AppIcon';
import PlaceKindArt from './PlaceKindArt';
import { formatTripRange, countdown, pickedOption, tripEstimate, TRIP_STATUS_LABEL } from '../../utils/tripLogic';
import { formatVND } from '../../utils/currencyUtils';

/** Thẻ chuyến đi ở tab Chuyến đi: tên + dòng nhấn, ngày, đếm ngược, trạng thái, lựa chọn đang dùng + ước tính. */
export default function TripCard({ trip, today, onOpen }) {
  const opts = trip.trip_options || [];
  const picked = pickedOption(trip);
  const est = tripEstimate(trip, picked);
  const left = countdown(trip, today);
  const nPlaces = (trip.trip_places || []).length;

  return (
    <article className={`places-card places-trip-card is-${trip.status}`}>
      <div className="places-card__art places-kind--travel">
        <PlaceKindArt kind="travel" />
        <span className={`places-card__src places-pill--status is-${trip.status}`}><i aria-hidden="true" />{TRIP_STATUS_LABEL[trip.status]}</span>
      </div>
      <div className="places-card__body">
        <p className="places-card__kind places-kind--travel">
          <AppIcon name="flag" size={14} />Chuyến đi{trip.region && <span className="places-card__area">· {trip.region}</span>}
        </p>
        <h3 className="places-card__name">
          <button type="button" className="places-card__open" onClick={() => onOpen(trip)}>
            {trip.title}{trip.tagline && <em className="places-trip-card__tag"> {trip.tagline}</em>}
          </button>
        </h3>
        <p className="places-card__quote places-card__quote--plain">
          {formatTripRange(trip)}{left ? ` · ${left}` : ''} · {trip.people} người
        </p>
        <p className="places-card__meta">
          <span className="places-card__when">
            {picked
              ? `${picked.pick === 'chosen' ? 'Đã chốt' : 'Nghiêng về'} ${picked.name}${est.total ? ` · ≈ ${formatVND(est.total)}` : ''}`
              : opts.length ? `${opts.length} lựa chọn đang so` : 'Chưa có lựa chọn'}
          </span>
          {nPlaces > 0 && <span className="places-card__dist"><AppIcon name="mapPin" size={12} />{nPlaces} chỗ</span>}
        </p>
      </div>
    </article>
  );
}
