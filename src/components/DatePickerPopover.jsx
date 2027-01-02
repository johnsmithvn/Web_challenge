import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import '../styles/datepicker.css';
import { toDateStr } from '../utils/dateUtils';
import { isStartAfterDue } from '../utils/calendarTimeUtils';
import AppIcon from './AppIcon';

// ── Date helpers ──────────────────────────────────────────
const nowHHMM = () => { const n = new Date(); return `${String(n.getHours()).padStart(2,'0')}:${String(n.getMinutes()).padStart(2,'0')}`; };

const WEEKDAY_LABELS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const MONTH_NAMES = ['Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6',
  'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'];

function addDays(d, n) {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

function nextWeekday(target) {
  // target: 0=Sun..6=Sat — returns next occurrence (not today)
  const d = new Date();
  let diff = target - d.getDay();
  if (diff <= 0) diff += 7;
  return addDays(d, diff);
}

function fmtShortDay(d) {
  return WEEKDAY_LABELS[d.getDay()];
}

function fmtShortDate(d) {
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
}

// ── Range presets (mode="range") ──────────────────────────
// Cột shortcut ở chế độ khoảng nhìn LÙI (lịch sử), khác hẳn cột mặc định nhìn
// TỚI (hạn chót). setMonth() tự tràn khi ngày đích không tồn tại (31/8 lùi 6
// tháng → 3/3) — chấp nhận vì đây là cận dưới của bộ lọc.
const RANGE_SHORTCUTS = [
  { label: 'Hôm nay', days: 0 },
  { label: 'Hôm qua', days: 1, single: true },
  { label: '7 ngày',  days: 6 },
  { label: '2 tuần',  days: 13 },
  { label: '3 tháng', months: 3 },
  { label: '6 tháng', months: 6 },
  { label: '1 năm',   months: 12 },
];

export function rangeFromPreset(p) {
  const start = new Date();
  const end = new Date();
  if (p.single) { start.setDate(start.getDate() - p.days); end.setDate(end.getDate() - p.days); }
  else if (p.months) start.setMonth(start.getMonth() - p.months);
  else start.setDate(start.getDate() - p.days);
  return { from: toDateStr(start), to: toDateStr(end) };
}

// ── Calendar grid builder ─────────────────────────────────
function buildCalendar(year, month) {
  const firstDay = new Date(year, month, 1);
  const startOffset = firstDay.getDay(); // 0=Sun
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells = [];

  // Previous month fill
  const prevDays = new Date(year, month, 0).getDate();
  for (let i = startOffset - 1; i >= 0; i--) {
    const d = new Date(year, month - 1, prevDays - i);
    cells.push({ date: d, other: true });
  }

  // Current month
  for (let i = 1; i <= daysInMonth; i++) {
    cells.push({ date: new Date(year, month, i), other: false });
  }

  // Next month fill (to complete 6 rows)
  const remaining = 42 - cells.length;
  for (let i = 1; i <= remaining; i++) {
    cells.push({ date: new Date(year, month + 1, i), other: true });
  }

  return cells;
}

/**
 * DatePickerPopover — ClickUp-style date picker
 *
 * Uses internal draft state. User selects a date (highlight),
 * then clicks Save to confirm, or X to cancel.
 *
 * Props:
 *   value        — current date string (YYYY-MM-DD) or ''
 *   onChange      — (dateStr) => void — called on Save
 *   onClose       — () => void — called on Cancel/X
 *   timeValue    — current time string (HH:MM) or '' (= không đặt giờ)
 *   onTimeChange  — (timeStr) => void — called on Save with time; '' = không đặt giờ
 *   label        — nhãn tab đầu popover (mặc định "Bắt đầu lúc"), vd "Hạn"
 *   hideTime     — if true, hide time input (for quick date-only pickers)
 *   style        — optional positioning styles for the popover
 *
 * ── mode="range" (v6.1.0) ────────────────────────────────────────────────
 * Cùng 1 component, chọn KHOẢNG thay vì 1 ngày. Khác biệt:
 *   value    — { from, to } thay cho chuỗi ngày
 *   onChange — nhận { from, to } (to luôn >= from)
 *   cột shortcut đổi sang preset nhìn lùi (Hôm nay/Hôm qua/7 ngày/…)
 *   ô giờ luôn ẩn (khoảng ngày không có giờ)
 * Click 1: đặt mốc đầu. Click 2: đặt mốc cuối (click trước mốc đầu thì tự
 * đảo). Click 3: bắt đầu khoảng mới.
 *
 * ── mode="task" (v6.21.0) ────────────────────────────────────────────────
 * Bắt đầu → Hạn của task trong 1 popover (kiểu Plane/ClickUp):
 *   value    — { startDate, startTime, dueDate, dueTime } ('' / null = không đặt)
 *   onChange — nhận cùng dạng khi Lưu ('' = không đặt)
 *   2 ô trên cùng: ô đang chọn nhận lần bấm lịch/phím tắt kế tiếp (mặc định Hạn);
 *   vừa đặt Bắt đầu thì tự chuyển sang Hạn. Lịch tô khoảng giữa 2 ngày. Giờ ẩn sau
 *   nút "Thêm giờ". Bắt đầu sau Hạn → báo lỗi, khoá Lưu (khớp CHECK DB).
 *
 * MỌI nút trong đây PHẢI có `type="button"`. Popover được render inline (không
 * portal) nên ở màn Hóa đơn nó nằm ngay trong `<form>` sửa quy tắc — thiếu attribute
 * đó thì button mặc định là `type="submit"`: bấm "8 tuần" hay một ô lịch là submit
 * form, lưu bản ghi với ngày CŨ rồi đóng popover. Rất khó đoán vì trông như popover
 * tự đóng.
 */
export default function DatePickerPopover({ value, onChange, onClose, timeValue, onTimeChange, hideTime, mode = 'single', max, style, label = 'Bắt đầu lúc' }) {
  const isRange = mode === 'range';
  const isTask = mode === 'task';
  const today = useMemo(() => new Date(), []);
  const todayStr = useMemo(() => toDateStr(today), [today]);

  // Draft state — internal selection before Save
  const [draft, setDraft] = useState(isRange ? '' : (value || ''));
  const [rFrom, setRFrom] = useState(isRange ? (value?.from || '') : '');
  const [rTo, setRTo]     = useState(isRange ? (value?.to || '') : '');
  // Không có giờ thì để trống (task không giờ = cả ngày, v6.21.0) — "Bây giờ" để điền nhanh.
  const [draftTime, setDraftTime] = useState(timeValue || '');
  // mode="task": nháp 2 mốc + ô đang chọn + có hiện ô giờ không
  const [td, setTd] = useState(() => ({
    startDate: (isTask && value?.startDate) || '',
    startTime: (isTask && value?.startTime) || '',
    dueDate: (isTask && value?.dueDate) || '',
    dueTime: (isTask && value?.dueTime) || '',
  }));
  const [active, setActive] = useState('due');
  const [showTime, setShowTime] = useState(Boolean(td.startTime || td.dueTime));

  // Calendar view month
  const initialSeed = isRange ? (value?.from || todayStr) : isTask ? (td.dueDate || td.startDate) : value;
  const initialDate = initialSeed ? new Date(initialSeed + 'T00:00:00') : today;
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());

  const popoverRef = useRef(null);

  // Click outside = cancel
  useEffect(() => {
    const handler = (e) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        onClose();
      }
    };
    // Escape chỉ đóng lịch: bắt ở pha capture + chặn lại để hộp thoại bọc ngoài không đóng theo
    const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } };
    document.addEventListener('mousedown', handler);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('mousedown', handler);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [onClose]);

  // ── Shortcuts ──
  const shortcuts = useMemo(() => {
    const mon = nextWeekday(1);
    return [
      { label: 'Hôm nay', date: today, day: fmtShortDay(today) },
      { label: 'Ngày mai', date: addDays(today, 1), day: fmtShortDay(addDays(today, 1)) },
      { label: 'Thứ Hai', date: mon, day: fmtShortDay(mon) },
      { label: 'Tuần sau', date: addDays(today, 7), day: fmtShortDate(addDays(today, 7)) },
      { label: '2 tuần', date: addDays(today, 14), day: fmtShortDate(addDays(today, 14)) },
      { label: '4 tuần', date: addDays(today, 28), day: fmtShortDate(addDays(today, 28)) },
      { label: '8 tuần', date: addDays(today, 56), day: fmtShortDate(addDays(today, 56)) },
    ];
  }, [today]);

  // ── Calendar cells ──
  const cells = useMemo(() => buildCalendar(viewYear, viewMonth), [viewYear, viewMonth]);

  const prevMonth = () => {
    if (viewMonth === 0) { setViewYear(y => y - 1); setViewMonth(11); }
    else setViewMonth(m => m - 1);
  };

  const nextMonth = () => {
    if (viewMonth === 11) { setViewYear(y => y + 1); setViewMonth(0); }
    else setViewMonth(m => m + 1);
  };

  const goToday = () => {
    setViewYear(today.getFullYear());
    setViewMonth(today.getMonth());
  };

  // Click 1 → mốc đầu, click 2 → mốc cuối, click 3 → khoảng mới.
  const pickRange = (ds) => {
    if (!rFrom || rTo) { setRFrom(ds); setRTo(''); }
    else if (ds < rFrom) { setRTo(rFrom); setRFrom(ds); }
    else setRTo(ds);
  };

  // mode="task": điền ngày vào ô đang chọn; vừa đặt Bắt đầu → tự sang ô Hạn.
  const pickTask = (ds) => {
    setTd((prev) => ({ ...prev, [active === 'start' ? 'startDate' : 'dueDate']: ds }));
    setActive('due');
  };
  const clearTask = (key) => setTd((prev) => ({ ...prev, [`${key}Date`]: '', [`${key}Time`]: '' }));
  const taskInvalid = isTask && isStartAfterDue(td);
  const pickDate = (ds) => {
    if (isRange) pickRange(ds);
    else if (isTask) pickTask(ds);
    else setDraft(ds);
  };
  const activeDate = isTask ? td[`${active}Date`] : draft;

  // ── Save / Cancel ──
  const handleSave = useCallback(() => {
    if (isTask) {
      onChange({
        startDate: td.startDate,
        startTime: td.startDate && showTime ? td.startTime : '',
        dueDate: td.dueDate,
        dueTime: td.dueDate && showTime ? td.dueTime : '',
      });
      onClose();
      return;
    }
    if (isRange) {
      // Chưa chọn mốc cuối → coi như khoảng 1 ngày.
      onChange({ from: rFrom, to: rTo || rFrom });
      onClose();
      return;
    }
    onChange(draft);
    if (onTimeChange) onTimeChange(draftTime);
    onClose();
  }, [isTask, td, showTime, isRange, rFrom, rTo, draft, draftTime, onChange, onTimeChange, onClose]);

  const fmtLong = (ds) => new Date(ds + 'T00:00:00').toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });

  const draftLabel = draft
    ? new Date(draft + 'T00:00:00').toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'short' })
    : null;

  const hasChanges = isTask
    ? ['startDate', 'startTime', 'dueDate', 'dueTime'].some((k) => td[k] !== (value?.[k] || ''))
    : isRange
    ? (rFrom !== (value?.from || '') || (rTo || rFrom) !== (value?.to || ''))
    : (draft !== (value || '') || draftTime !== (timeValue || ''));
  const showTimeInput = !hideTime && !isRange && !isTask;
  const fmtTaskDate = (ds) => new Date(ds + 'T00:00:00').toLocaleDateString('vi-VN', { weekday: 'short', day: 'numeric', month: 'numeric' });

  return (
    <div ref={popoverRef} className="dp-popover" style={style}>
      {/* ── Header ── */}
      {isTask ? (
        <div className="dp-fields">
          {[['start', 'Bắt đầu', 'play'], ['due', 'Hạn', 'calendar']].map(([key, text, icon]) => {
            const date = td[`${key}Date`];
            const time = td[`${key}Time`];
            return (
              <div key={key} className={`dp-field${active === key ? ' dp-field--active' : ''}`}>
                <button type="button" className="dp-field__pick" onClick={() => setActive(key)} aria-pressed={active === key}>
                  <span className="dp-field__label"><AppIcon name={icon} size={12} /> {text}</span>
                  <span className={`dp-field__value${date ? '' : ' dp-field__value--empty'}`}>
                    {date ? `${fmtTaskDate(date)}${showTime && time ? ` · ${time}` : ''}` : 'Chưa đặt'}
                  </span>
                </button>
                {date && (
                  <button type="button" className="dp-header__value-clear dp-field__clear" onClick={() => clearTask(key)}
                    title={`Bỏ ${text}`} aria-label={`Bỏ ${text}`}><AppIcon name="x" size={13} /></button>
                )}
              </div>
            );
          })}
        </div>
      ) : (
      <div className="dp-header">
        {isRange ? (
          <>
            <span className={`dp-header__tab${!rTo ? ' dp-header__tab--active' : ''}`}>
              <AppIcon name="calendar" size={14} /> Từ: {rFrom ? fmtLong(rFrom) : '—'}
            </span>
            <span className={`dp-header__tab${rTo ? ' dp-header__tab--active' : ''}`}>
              <AppIcon name="calendar" size={14} /> Đến: {rTo ? fmtLong(rTo) : '—'}
            </span>
            {(rFrom || rTo) && (
              <button type="button" className="dp-header__value-clear" onClick={() => { setRFrom(''); setRTo(''); }}
                title="Xoá khoảng" aria-label="Xoá khoảng"><AppIcon name="x" size={13} /></button>
            )}
          </>
        ) : (
          <>
            <span className="dp-header__tab dp-header__tab--active"><AppIcon name="calendar" size={14} /> {label}</span>
            {draftLabel && (
              <span className="dp-header__value">
                {draftLabel}
                {draftTime && <span style={{ opacity: 0.7, display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}> · <AppIcon name="clock" size={13} /> {draftTime}</span>}
                <button type="button" className="dp-header__value-clear" onClick={() => { setDraft(''); setDraftTime(''); }} title="Xoá" aria-label="Xóa ngày"><AppIcon name="x" size={13} /></button>
              </span>
            )}
          </>
        )}
      </div>
      )}

      {/* ── Body ── */}
      <div className="dp-body">
        {/* Left: Shortcuts — mode range đổi hẳn sang preset nhìn lùi */}
        <div className="dp-shortcuts">
          {isRange ? RANGE_SHORTCUTS.map((s, i) => {
            const r = rangeFromPreset(s);
            const active = rFrom === r.from && (rTo || rFrom) === r.to;
            return (
              <button
                key={i}
                type="button"
                className={`dp-shortcut${active ? ' dp-shortcut--active' : ''}`}
                onClick={() => {
                  setRFrom(r.from); setRTo(r.to);
                  const d = new Date(r.to + 'T00:00:00');
                  setViewYear(d.getFullYear());
                  setViewMonth(d.getMonth());
                }}
              >
                <span>{s.label}</span>
                <span className="dp-shortcut__day">{fmtShortDate(new Date(r.from + 'T00:00:00'))}</span>
              </button>
            );
          }) : shortcuts.map((s, i) => (
            <button
              key={i}
              type="button"
              disabled={Boolean(max) && toDateStr(s.date) > max}
              className={`dp-shortcut${activeDate === toDateStr(s.date) ? ' dp-shortcut--active' : ''}`}
              onClick={() => {
                pickDate(toDateStr(s.date));
                setViewYear(s.date.getFullYear());
                setViewMonth(s.date.getMonth());
              }}
            >
              <span>{s.label}</span>
              <span className="dp-shortcut__day">{s.day}</span>
            </button>
          ))}
        </div>

        {/* Right: Calendar */}
        <div className="dp-calendar">
          <div className="dp-calendar__nav">
            <span className="dp-calendar__title">
              {MONTH_NAMES[viewMonth]}, {viewYear}
            </span>
            <div className="dp-calendar__nav-btns">
              <button type="button" className="dp-calendar__nav-btn dp-calendar__today-btn" onClick={goToday}>
                Hôm nay
              </button>
              <button type="button" className="dp-calendar__nav-btn" onClick={prevMonth}>‹</button>
              <button type="button" className="dp-calendar__nav-btn" onClick={nextMonth}>›</button>
            </div>
          </div>

          <div className="dp-grid">
            {/* Weekday headers */}
            {WEEKDAY_LABELS.map(d => (
              <div key={d} className="dp-grid__head">{d}</div>
            ))}

            {/* Day cells */}
            {cells.map((cell, i) => {
              const ds = toDateStr(cell.date);
              const isToday = ds === todayStr;
              let cls = 'dp-grid__cell';
              if (cell.other) cls += ' dp-grid__cell--other';
              if (isToday) cls += ' dp-grid__cell--today';
              if (isRange) {
                if (ds === rFrom || (rTo && ds === rTo)) cls += ' dp-grid__cell--selected';
                if (rTo && ds > rFrom && ds < rTo) cls += ' dp-grid__cell--in-range';
              } else if (isTask) {
                if (ds === td.startDate || ds === td.dueDate) cls += ' dp-grid__cell--selected';
                if (td.startDate && td.dueDate && ds > td.startDate && ds < td.dueDate) cls += ' dp-grid__cell--in-range';
              } else if (ds === draft) {
                cls += ' dp-grid__cell--selected';
              }

              // `max` chặn ngày tương lai cho các ô "đã xảy ra rồi" (ngày trả, ngày
              // đưa tiền) — native input làm bằng attribute max, ở đây phải tự khoá.
              const blocked = Boolean(max) && ds > max;
              return (
                <button
                  key={i}
                  type="button"
                  disabled={blocked}
                  className={cls}
                  onClick={() => {
                    pickDate(ds);
                    if (cell.other) {
                      setViewYear(cell.date.getFullYear());
                      setViewMonth(cell.date.getMonth());
                    }
                  }}
                >
                  {cell.date.getDate()}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── Time input (always visible unless hideTime) ── */}
      {showTimeInput && (
        <div className="dp-time">
          <span className="dp-time__label"><AppIcon name="clock" size={14} /> Giờ</span>
          <input
            type="time"
            className="dp-time__input"
            value={draftTime}
            onChange={(e) => setDraftTime(e.target.value)}
          />
          <button
            type="button"
            className="dp-time__now-btn"
            onClick={() => setDraftTime(nowHHMM())}
            title="Đặt giờ hiện tại"
          >Bây giờ</button>
          {draftTime && (
            <button
              type="button"
              className="dp-time__now-btn"
              onClick={() => setDraftTime('')}
              title="Không đặt giờ (cả ngày)"
            >Bỏ giờ</button>
          )}
        </div>
      )}

      {/* ── mode="task": giờ của 2 mốc (ẩn sau "Thêm giờ") ── */}
      {isTask && showTime && (
        <div className="dp-time">
          {[['start', '▶ Bắt đầu'], ['due', '⏰ Hạn']].map(([key, text]) => (
            <label key={key} className="dp-time__pair">
              <span className="dp-time__label">{text}</span>
              <input
                type="time"
                className="dp-time__input"
                value={td[`${key}Time`]}
                disabled={!td[`${key}Date`]}
                onChange={(e) => setTd((prev) => ({ ...prev, [`${key}Time`]: e.target.value }))}
              />
            </label>
          ))}
        </div>
      )}
      {taskInvalid && <div className="dp-error" role="alert">Bắt đầu phải trước Hạn.</div>}

      {/* ── Footer: Save / Close ── */}
      <div className="dp-footer">
        {isTask && (
          <button
            type="button"
            className="dp-time__now-btn dp-footer__time-toggle"
            onClick={() => {
              if (showTime) setTd((prev) => ({ ...prev, startTime: '', dueTime: '' }));
              setShowTime(!showTime);
            }}
          >
            <AppIcon name="clock" size={13} /> {showTime ? 'Bỏ giờ' : 'Thêm giờ'}
          </button>
        )}
        <button type="button" className="dp-footer__cancel" onClick={onClose} title="Huỷ">
          <AppIcon name="x" size={14} /> Huỷ
        </button>
        <button
          type="button"
          className={`dp-footer__save${hasChanges ? ' dp-footer__save--active' : ''}`}
          onClick={handleSave}
          disabled={isTask ? taskInvalid : isRange ? !rFrom : !draft}
          title="Lưu"
        >
          <AppIcon name="check" size={14} /> Lưu
        </button>
      </div>
    </div>
  );
}
