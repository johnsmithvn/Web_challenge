import { useRef, useState } from 'react';
import AppIcon from './AppIcon';
import { usePopoverShell } from '../hooks/usePopoverShell';
import { PRIORITY_LABELS } from '../utils/taskNlpParser';
import { STATUS_META, ksStyle, taskCardModel } from '../utils/kanbanUtils';
import { toDateStr } from '../utils/dateUtils';
import { solarToLunar, lunarLabel } from '../utils/lunarUtils';
import { datePickDraft, datePickPatch, datePickClick, parseHHMM } from '../utils/calendarTimeUtils';
import '../styles/date-popover.css';

/**
 * TaskFloatingPopovers — Tập hợp các floating popovers xuất hiện tại chỗ khi click thẻ:
 * 1. Date/Time Picker (có Âm lịch)
 * 2. Priority Picker
 * 3. Status Picker
 * 4. Date Range Picker
 */

/** Menu chọn 1 mục (Chuyển sang / Ưu tiên) — khung 220px như mockup. */
function PickList({ head, items, current, onSelect, onClose, style }) {
  const ref = useRef(null);
  usePopoverShell(ref, onClose);
  return (
    <div ref={ref} className="tk-popover tk-picklist" style={style} onClick={(e) => e.stopPropagation()}>
      <span className="tk-picklist__head">{head}</span>
      {items.map((it) => (
        <button
          key={it.key}
          type="button"
          className={`tk-picklist__item${current === it.key ? ' is-on' : ''}`}
          onClick={() => {
            onSelect(it.key);
            onClose();
          }}
        >
          <AppIcon name={it.icon} size={16} weight={it.weight || 'regular'} style={{ color: it.color, flex: 'none' }} />
          {it.label}
          {current === it.key && <AppIcon name="check" size={14} style={{ marginLeft: 'auto', color: 'var(--tk-accent)' }} />}
        </button>
      ))}
    </div>
  );
}

export function StatusPopover({ currentStatus, onSelect, onClose, style }) {
  const current = currentStatus === 'completed' ? 'done' : currentStatus || 'todo';
  return (
    <PickList
      head="Chuyển sang"
      items={Object.entries(STATUS_META).map(([key, m]) => ({ key, ...m }))}
      current={current}
      onSelect={onSelect}
      onClose={onClose}
      style={style}
    />
  );
}

export function PriorityPopover({ currentPriority = 0, onSelect, onClose, style }) {
  return (
    <PickList
      head="Ưu tiên"
      items={[5, 4, 3, 2, 1, 0].map((lvl) => ({
        key: lvl,
        label: PRIORITY_LABELS[lvl].label,
        icon: PRIORITY_LABELS[lvl].icon,
        weight: lvl === 5 ? 'fill' : 'regular',
        color: PRIORITY_LABELS[lvl].color,
      }))}
      current={Number(currentPriority) || 0}
      onSelect={onSelect}
      onClose={onClose}
      style={style}
    />
  );
}

const DOW_SHORT = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const DOW_FULL = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const shiftStr = (base, n) => {
  const [y, m, d] = base.split('-').map(Number);
  return toDateStr(new Date(y, m - 1, d + n));
};
const shortDM = (v) => `${Number(v.slice(8, 10))}/${Number(v.slice(5, 7))}`;
const monthOf = (v) => new Date(Number(v.slice(0, 4)), Number(v.slice(5, 7)) - 1, 1);

/**
 * Lưới tháng (CN đầu tuần) có ngày âm dưới mỗi ô. `cellState(v)` → { sel, inRange, edge: 'a'|'b', off }
 * (off = ngày không chọn được, vd sau mốc `max`).
 * Thanh tháng: ‹ Tháng › (tên tháng giữa, 2 nút hai bên).
 * joined: ô trong khoảng nối liền (bo 2 đầu khoảng) — popover đổi hạn.
 * onHover(v | null): ngày đang rê chuột, để xem trước khoảng.
 */
function MonthGrid({ month, setMonth, cellState, onPick, onHover, joined = false }) {
  const todayStr = toDateStr();
  const Y = month.getFullYear();
  const M = month.getMonth();
  const first = new Date(Y, M, 1).getDay();
  const nd = new Date(Y, M + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < first; i++) cells.push(null);
  for (let d = 1; d <= nd; d++) cells.push(d);
  return (
    <>
      <div className="tk-dp-nav">
        <button type="button" className="tk-dp-navbtn" onClick={() => setMonth(new Date(Y, M - 1, 1))} aria-label="Tháng trước">
          <AppIcon name="caretLeft" size={14} />
        </button>
        <span className="tk-dp-title">Tháng {M + 1}, {Y}</span>
        <button type="button" className="tk-dp-navbtn" onClick={() => setMonth(new Date(Y, M + 1, 1))} aria-label="Tháng sau">
          <AppIcon name="caretRight" size={14} />
        </button>
      </div>
      <div className={`tk-dp-grid${joined ? ' is-joined' : ''}`} onMouseLeave={onHover && (() => onHover(null))}>
        {DOW_SHORT.map((d, i) => (
          <span key={d} className={`tk-dp-dow${i === 0 ? ' is-sun' : ''}`}>{d}</span>
        ))}
        {cells.map((d, i) => {
          if (!d) return <span key={`e${i}`} />;
          const v = toDateStr(new Date(Y, M, d));
          const { sel, inRange, edge, off } = cellState(v);
          const cls = [
            'tk-cal-cell',
            sel ? 'is-sel' : inRange ? 'is-range' : '',
            joined && edge ? `is-edge-${edge}` : '',
            v === todayStr && !sel ? 'is-today' : '',
            (first + d - 1) % 7 === 0 ? 'is-sun' : '',
          ].filter(Boolean).join(' ');
          return (
            <button key={v} type="button" onClick={() => onPick(v)} onMouseEnter={onHover && (() => onHover(v))} className={cls} disabled={off}>
              <span className="tk-cal-cell__n">{d}</span>
              <span className="tk-cal-cell__l">{lunarLabel(solarToLunar(d, M + 1, Y))}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}

const dayLabel = (v) => {
  const d = new Date(`${v}T00:00:00`);
  return `${DOW_SHORT[d.getDay()]}, ${d.getDate()} thg ${d.getMonth() + 1}`;
};

/**
 * Chọn MỘT ngày (ô ngày của Finance): cùng khung 256px + lịch âm với popover đổi hạn, bấm ngày là
 * chọn luôn — không cần Lưu. `max` khóa các ngày sau mốc. Escape chỉ đóng lịch, không lọt ra hộp
 * thoại bọc ngoài (form Thêm/Sửa bắt Escape để đóng chính nó). Thường được portal ra ngoài khung
 * cuộn → chặn mousedown để popover bọc ngoài (bộ lọc, InfoTip…) không tưởng là bấm ra ngoài.
 */
export function DatePopover({ value, max, onPick, onClose, style, className = '' }) {
  const ref = useRef(null);
  usePopoverShell(ref, onClose);
  const todayStr = toDateStr();
  const [month, setMonth] = useState(() => monthOf(value || todayStr));
  const pick = (v) => {
    onPick(v);
    onClose();
  };

  return (
    <div
      ref={ref}
      className={`tk-popover tk-datepick ${className}`}
      style={style}
      onClick={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        if (e.key !== 'Escape') return;
        e.stopPropagation();
        onClose();
      }}
    >
      <MonthGrid
        month={month}
        setMonth={setMonth}
        cellState={(v) => ({ sel: v === value, off: Boolean(max && v > max) })}
        onPick={pick}
      />
      <div className="tk-dp-foot">
        {value && (
          <button type="button" className="tk-dp-btn" onClick={() => pick('')}>
            <AppIcon name="x" size={12} />
            Bỏ ngày
          </button>
        )}
        <button type="button" className="tk-dp-btn tk-dp-cancel" onClick={onClose}>Huỷ</button>
        <button type="button" className="tk-dp-save" disabled={Boolean(max && todayStr > max)} onClick={() => pick(todayStr)}>
          Hôm nay
        </button>
      </div>
    </div>
  );
}

/**
 * Đổi ngày giờ của việc (mockup): ô Bắt đầu + Kết thúc (tuỳ chọn), lịch có ngày âm, dòng giờ bắt đầu → kết thúc.
 * Bấm ngày kiểu ClickUp: Bắt đầu xong tự nhảy sang Kết thúc (`datePickClick`), rê chuột xem trước khoảng;
 * bấm lại chính ngày Bắt đầu = Kết thúc cùng ngày. Nút ◎ "Hôm nay" điền hôm nay vào ô đang chọn.
 * ✕ "Bỏ hạn" xoá hết, ✕ "Bỏ ngày kết thúc" chỉ bỏ ngày cuối.
 * Chỉ lưu khi bấm Lưu (mờ khi chưa đổi); onSave nhận patch { start_date, start_time, due_date, due_time }.
 */
export function TaskDatePickerPopover({ task, onSave, onClose, style }) {
  const ref = useRef(null);
  usePopoverShell(ref, onClose);

  const [dr, setDr] = useState(() => datePickDraft(task));
  const [field, setField] = useState('a');
  const [timeOn, setTimeOn] = useState(() => !!(dr.ta || dr.tb));
  const [month, setMonth] = useState(() => monthOf(dr.a || toDateStr()));
  const [hover, setHover] = useState(null);
  const B = dr.a && dr.b && dr.b >= dr.a ? dr.b : null;
  // Ngày cuối của khoảng tô: đang chờ ngày cuối thì là ngày rê chuột (sau Bắt đầu); cùng ngày thì không tô khoảng
  const P = field === 'b' && dr.a && hover > dr.a ? hover : B !== dr.a ? B : null;

  const pick = (v) => {
    const r = datePickClick(dr, field, v);
    setDr(r.dr);
    setField(r.field);
  };
  const pickToday = () => {
    const t = toDateStr();
    pick(t);
    setMonth(monthOf(t));
  };
  const clearA = (e) => {
    e.stopPropagation();
    setDr({ a: null, b: null, ta: null, tb: null });
    setTimeOn(false);
    setField('a');
  };
  const clearB = (e) => {
    e.stopPropagation();
    setDr((d) => ({ ...d, b: null }));
    setField('a');
  };
  const addTime = () => {
    setTimeOn(true);
    setDr((d) => ({ ...d, a: d.a || toDateStr(), ta: d.ta || '09:00' }));
  };
  const noTime = () => {
    setTimeOn(false);
    setDr((d) => ({ ...d, ta: null, tb: null }));
  };

  const patch = datePickPatch({ ...dr, b: B });
  // So với nháp lúc mở (đã quy về dạng popover lưu), không so với task gốc: task dạng popover không biểu diễn
  // được (vd chỉ có Bắt đầu) sẽ không tự sáng Lưu và không bị đổi khi người dùng chưa chỉnh gì.
  const [base] = useState(() => datePickPatch(datePickDraft(task)));
  const dirty = Object.keys(patch).some((k) => patch[k] !== base[k]);
  const save = () => {
    if (dirty) onSave(patch);
    onClose();
  };

  // Ô giờ 24h gõ tay ("1830", "18h30"…), chốt khi rời ô / Enter. Không dùng type="time": máy locale tiếng Anh
  // hiện AM/PM + 3 ô con, ô hẹp cắt mất "PM". key theo giá trị → giá trị đổi từ ngoài thì ô nạp lại.
  const timeBox = (k, label, set) => (
    <input
      key={`${k}${dr[k] || ''}`}
      type="text"
      inputMode="numeric"
      maxLength={5}
      placeholder="--:--"
      aria-label={label}
      defaultValue={dr[k] || ''}
      onBlur={(e) => {
        const v = parseHHMM(e.target.value);
        e.target.value = v || '';
        set(v);
      }}
      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
    />
  );

  const fields = [
    { k: 'a', label: 'Bắt đầu', val: dr.a, empty: 'Không hạn', clear: clearA, clearTip: 'Bỏ hạn' },
    { k: 'b', label: 'Kết thúc', val: B, empty: 'Tuỳ chọn', clear: clearB, clearTip: 'Bỏ ngày kết thúc' },
  ];

  return (
    <div ref={ref} className="tk-popover tk-datepick" style={style} onClick={(e) => e.stopPropagation()}>
      <div className="tk-dp-fields">
        {fields.map((f) => (
          <div
            key={f.k}
            role="button"
            tabIndex={0}
            className={`tk-dp-field${field === f.k ? ' is-on' : ''}`}
            onClick={() => setField(f.k)}
            onKeyDown={(e) => e.key === 'Enter' && setField(f.k)}
          >
            <span className="tk-dp-field__text">
              <span className="tk-dp-field__lbl">{f.label}</span>
              <span className={`tk-dp-field__val${f.val ? '' : ' is-empty'}`}>{f.val ? dayLabel(f.val) : f.empty}</span>
            </span>
            {f.val && (
              <button type="button" className="tk-dp-x" title={f.clearTip} aria-label={f.clearTip} onClick={f.clear}>
                <AppIcon name="x" size={11} />
              </button>
            )}
          </div>
        ))}
      </div>

      <MonthGrid
        month={month}
        setMonth={setMonth}
        joined
        cellState={(v) => ({
          sel: v === dr.a || (v === B && P === B),
          inRange: !!(P && v > dr.a && v <= P),
          edge: P && v === dr.a ? 'a' : P && v === P ? 'b' : null,
        })}
        onPick={pick}
        onHover={setHover}
      />

      {timeOn && (
        <div className="tk-dp-timerow">
          <AppIcon name="clock" size={13} className="tk-dp-timerow__ic" />
          {timeBox('ta', 'Giờ bắt đầu', (v) => setDr((d) => ({ ...d, a: d.a || toDateStr(), ta: v })))}
          <AppIcon name="arrowRight" size={11} className="tk-dp-timerow__arrow" />
          {timeBox('tb', 'Giờ kết thúc', (v) => setDr((d) => ({ ...d, tb: v })))}
          <button type="button" className="tk-dp-x" title="Bỏ giờ" aria-label="Bỏ giờ" onClick={noTime}>
            <AppIcon name="x" size={11} />
          </button>
        </div>
      )}

      <div className="tk-dp-foot">
        {!timeOn && (
          <button type="button" className="tk-dp-btn" onClick={addTime}>
            <AppIcon name="clock" size={13} />
            Thêm giờ
          </button>
        )}
        <button type="button" className="tk-dp-btn" title="Hôm nay" aria-label="Hôm nay" onClick={pickToday}>
          <AppIcon name="target" size={13} />
        </button>
        <button type="button" className="tk-dp-btn tk-dp-cancel" onClick={onClose}>Huỷ</button>
        <button type="button" className={`tk-dp-save${dirty ? '' : ' is-idle'}`} onClick={save}>
          <AppIcon name="check" size={12} />
          Lưu
        </button>
      </div>
    </div>
  );
}

/** Lọc theo khoảng ngày: cột khoảng nhanh bên trái (mobile: hàng cuộn ngang trên đầu) · nhãn khoảng · lịch có ngày âm. */
export function DateRangePopover({ initialFrom, initialTo, onApply, onClose, style }) {
  const ref = useRef(null);
  usePopoverShell(ref, onClose);

  const todayStr = toDateStr();
  const [rg, setRg] = useState({ a: initialFrom || null, b: initialTo || null });
  const [month, setMonth] = useState(() => monthOf(initialFrom || todayStr));

  const now = new Date();
  const dow = now.getDay();
  const Y = now.getFullYear();
  const M = now.getMonth();
  const day = (n) => shiftStr(todayStr, n);
  const ymd = (y, m, d) => toDateStr(new Date(y, m, d));
  const quick = [
    ['Today', todayStr, todayStr],
    ['Yesterday', day(-1), day(-1)],
    ['This week', day(-dow), day(6 - dow)],
    ['Last week', day(-dow - 7), day(-dow - 1)],
    ['Next week', day(7 - dow), day(13 - dow)],
    ['This month', ymd(Y, M, 1), ymd(Y, M + 1, 0)],
    ['Last month', ymd(Y, M - 1, 1), ymd(Y, M, 0)],
    ['Next month', ymd(Y, M + 1, 1), ymd(Y, M + 2, 0)],
    ['Last 30 days', day(-29), todayStr],
    ['This year', ymd(Y, 0, 1), ymd(Y, 11, 31)],
  ].map(([label, a, b]) => ({ label, a, b }));

  const pick = (v) => {
    if (!rg.a || rg.b) setRg({ a: v, b: null });
    else setRg(v < rg.a ? { a: v, b: rg.a } : { a: rg.a, b: v });
  };
  const label = !rg.a
    ? 'Pick a range'
    : !rg.b
    ? `${shortDM(rg.a)} → …`
    : rg.a === rg.b
    ? shortDM(rg.a)
    : `${shortDM(rg.a)} → ${shortDM(rg.b)}`;
  const apply = () => {
    if (!rg.a) return;
    onApply(rg.a, rg.b || rg.a);
    onClose();
  };

  return (
    <div ref={ref} className="tk-popover tk-datepick tk-rangepick" style={style} onClick={(e) => e.stopPropagation()}>
      <div className="tk-rp-quick">
        {quick.map((q) => (
          <button
            key={q.label}
            type="button"
            title={`${shortDM(q.a)} – ${shortDM(q.b)}`}
            className={`tk-rp-chip${rg.a === q.a && rg.b === q.b ? ' is-on' : ''}`}
            onClick={() => {
              setRg({ a: q.a, b: q.b });
              setMonth(monthOf(q.a));
            }}
          >
            {q.label}
          </button>
        ))}
      </div>
      <div className="tk-rp-main">
        <div className="tk-rp-head">
          <AppIcon name="calendar" size={13} className="tk-rp-head__ic" />
          <span className="tk-rp-head__lbl">{label}</span>
        </div>
        <MonthGrid
          month={month}
          setMonth={setMonth}
          cellState={(v) => ({ sel: v === rg.a || v === rg.b, inRange: !!(rg.a && rg.b && v > rg.a && v < rg.b) })}
          onPick={pick}
        />
        <div className="tk-dp-foot">
          <button type="button" className="tk-dp-btn tk-dp-cancel" onClick={onClose}>Cancel</button>
          <button type="button" className={`tk-dp-save${rg.a ? '' : ' is-idle'}`} onClick={apply}>
            <AppIcon name="check" size={12} />
            Apply
          </button>
        </div>
      </div>
    </div>
  );
}

export function RecurrencePopover({ currentRule, onSelect, onClose, style }) {
  const ref = useRef(null);

  usePopoverShell(ref, onClose);

  const options = [
    { label: 'Không lặp', rule: null, icon: 'minus' },
    { label: 'Hằng ngày', rule: { type: 'interval', days: 1 }, icon: 'repeat' },
    { label: 'Mỗi 2 ngày', rule: { type: 'interval', days: 2 }, icon: 'repeat' },
    { label: 'Hàng tuần', rule: { type: 'weekly', weekday: new Date().getDay() }, icon: 'calendar' },
    { label: 'Hàng tháng', rule: { type: 'monthly', day: new Date().getDate() }, icon: 'calendar' },
  ];

  return (
    <div
      ref={ref}
      className="tk-popover"
      style={{
        minWidth: '180px',
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
        ...style,
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--tk-text-mute)', padding: '4px 8px' }}>
        Chu kỳ lặp lại
      </div>
      {options.map((opt, idx) => {
        const isSelected = (!currentRule && !opt.rule) || (currentRule && opt.rule && currentRule.type === opt.rule.type);
        return (
          <button
            key={idx}
            type="button"
            onClick={() => {
              onSelect(opt.rule);
              onClose();
            }}
            style={{
              height: '32px',
              borderRadius: '8px',
              border: 'none',
              background: isSelected ? 'var(--tk-accent-soft)' : 'transparent',
              color: isSelected ? 'var(--tk-accent, #5EF2C2)' : 'var(--tk-text-main)',
              fontSize: '12.5px',
              fontWeight: isSelected ? 600 : 400,
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '0 8px',
              cursor: 'pointer',
              textAlign: 'left',
            }}
          >
            <AppIcon name={opt.icon} size={14} color={isSelected ? 'var(--tk-accent, #5EF2C2)' : 'var(--tk-text-sub)'} />
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Popover "Ngày" (mockup): sự kiện + việc của ngày, bấm việc để mở chi tiết,
 * ô gõ nhanh "Thêm việc cho ngày này, Enter" (mặc định hạn = ngày đó, giờ = ô vừa bấm).
 */
export function TaskDayPopover({ dateStr, time, holidays = [], tasks = [], onOpenTask, onCreate, onClose, style }) {
  const ref = useRef(null);
  usePopoverShell(ref, onClose);
  const [val, setVal] = useState('');
  const today = toDateStr();
  const d = new Date(`${dateStr}T00:00:00`);
  const lunar = solarToLunar(d.getDate(), d.getMonth() + 1, d.getFullYear());
  return (
    <div ref={ref} className="tk-popover tk-daypop" style={style} onClick={(e) => e.stopPropagation()}>
      <div className="tk-daypop__head">
        <span className="tk-daypop__title">
          {DOW_FULL[d.getDay()]}, {d.getDate()}/{d.getMonth() + 1}{time ? ` · ${time}` : ''}
        </span>
        <span className="tk-daypop__lunar">Âm {lunar.day}/{lunar.month}</span>
        <button type="button" className="tk-icon-btn" onClick={onClose} aria-label="Đóng">
          <AppIcon name="x" size={13} />
        </button>
      </div>
      {holidays.map((h) => (
        <span key={h} className="tk-daypop__ev">
          <AppIcon name="star" size={11} weight="fill" />
          {h}
        </span>
      ))}
      <div className="tk-daypop__list">
        {tasks.map((t) => {
          const m = taskCardModel(t, today);
          const st = STATUS_META[m.st];
          return (
            <button key={t.id} type="button" className="tk-daypop__item" style={ksStyle(m.k)} onClick={() => onOpenTask(t)}>
              <AppIcon name={st.icon} size={14} weight={st.weight} style={{ color: st.color, flex: 'none' }} />
              <span className={`tk-daypop__t${m.done ? ' is-done' : ''}`}>{t.title}</span>
              {t.due_date === dateStr && t.due_time && <span className="tk-daypop__tm">{t.due_time.slice(0, 5)}</span>}
            </button>
          );
        })}
        {tasks.length === 0 && <span className="tk-daypop__empty">Chưa có việc nào trong ngày.</span>}
      </div>
      <label className="tk-daypop__add">
        <AppIcon name="plus" size={13} />
        <input
          autoFocus
          value={val}
          placeholder="Thêm việc cho ngày này, Enter"
          onChange={(e) => setVal(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && val.trim()) {
              onCreate(val.trim());
              setVal('');
            }
          }}
        />
      </label>
    </div>
  );
}
