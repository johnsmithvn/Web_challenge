import { useEffect, useRef, useState } from 'react';
import AppIcon from './AppIcon';
import { ElfBloom, ElfCardVine, ElfCardFireflies, ElfLateNest } from './TaskElfDecor';
import { useTheme } from '../contexts/ThemeContext';
import useSubtaskReorder from '../hooks/useSubtaskReorder';
import { STATUS_META, ksStyle, statusKeyOf, taskCardModel } from '../utils/kanbanUtils';
import { subtaskDueInfo } from '../utils/subtaskUtils';
import { PRIORITY_LABELS } from '../utils/taskNlpParser';

/*
 * TaskCard — thẻ việc dùng chung theo mockup "Nhiệm vụ · Kanban tối & sáng".
 *   variant="card"   : thẻ Kanban desktop (nhãn ngày + ưu tiên ở đầu, tên, mô tả, meta)
 *   variant="row"    : dòng Danh sách desktop (một hàng, chip dồn bên phải)
 *   variant="mobile" : thẻ mobile (vùng chạm trạng thái 40px, tên 2 dòng, hàng chip)
 * Màu theo tình trạng thời gian lấy từ token --tk-ks-<k>-* (xem tasks-aurora.css).
 */

const SUB_LIMIT = 10;

/**
 * Nút ưu tiên của 1 việc con (thẻ + ngăn chi tiết): có mức → icon màu (ngăn chi tiết kèm nhãn),
 * chưa có → icon mờ, chỉ hiện khi rê chuột (thiết bị cảm ứng luôn hiện mờ). Bấm mở PriorityPopover.
 */
export function SubtaskPriorityBtn({ sub, withLabel = false, onClick }) {
  const lvl = Number(sub.priority) || 0;
  const pr = PRIORITY_LABELS[lvl] || PRIORITY_LABELS[0];
  return (
    <button
      type="button"
      className={`tk-sub-pr${lvl ? '' : ' is-unset'}`}
      style={lvl ? { color: pr.color } : undefined}
      title={lvl ? `Ưu tiên: ${pr.label} · bấm để đổi` : 'Đặt ưu tiên'}
      aria-label={`${lvl ? `Ưu tiên ${pr.label}` : 'Đặt ưu tiên'}: ${sub.title}`}
      onClick={onClick}
    >
      <AppIcon name={lvl ? pr.icon : 'signalMedium'} size={13} weight={lvl === 5 ? 'fill' : 'regular'} />
      {withLabel && lvl > 0 && <span className="tk-sub-btn__label">{pr.label}</span>}
    </button>
  );
}

/**
 * Nút "Đang làm" của 1 việc con (v6.30.0): ▶ bắt đầu / ⏸ dừng (về Chưa làm). Việc đang làm luôn hiện
 * (ngăn chi tiết kèm chữ), việc khác chỉ hiện khi rê chuột (cảm ứng luôn hiện mờ). Xong / bỏ qua → ẩn.
 */
export function SubtaskFocusBtn({ sub, withLabel = false, onClick }) {
  const key = statusKeyOf(sub);
  if (key === 'done' || key === 'skip') return null;
  const on = key === 'doing';
  return (
    <button
      type="button"
      className={`tk-sub-focus${on ? ' is-on' : ''}`}
      title={on ? 'Đang làm · bấm để dừng' : 'Bắt đầu làm việc này'}
      aria-label={`${on ? 'Dừng' : 'Bắt đầu làm'}: ${sub.title}`}
      aria-pressed={on}
      onClick={onClick}
    >
      <AppIcon name={on ? 'pause' : 'play'} size={12} weight="fill" />
      {withLabel && on && <span className="tk-sub-btn__label">Đang làm</span>}
    </button>
  );
}

/** Chip nhắc hạn việc con (subtaskDueInfo): chỉ khi có giờ / hạn khác task cha; màu theo độ gấp. */
export function SubtaskDueChip({ sub, parentDue }) {
  const due = subtaskDueInfo(sub, parentDue);
  if (!due) return null;
  return (
    <span className={`tk-sub-due tk-sub-due--${due.tone}`} title={due.title}>
      <AppIcon name={due.tone === 'late' || due.tone === 'soon' ? 'warning' : 'clock'} size={11} />
      {due.label}
    </span>
  );
}

/**
 * Tay nắm kéo thả việc con (props từ useSubtaskReorder.handleProps). Là span thay vì <button>:
 * Firefox không cho <button> làm nguồn kéo HTML5 → không chặn được việc kéo cả thẻ Kanban.
 */
export function SubtaskGrip({ title, size = 14, ...props }) {
  return (
    <span
      role="button"
      tabIndex={0}
      className="tk-sub-grip"
      aria-label={`Kéo để sắp xếp: ${title} (Alt + mũi tên lên/xuống)`}
      title="Kéo để sắp xếp"
      {...props}
    >
      <AppIcon name="dotsSix" size={size} />
    </span>
  );
}

function SubtaskPanel({ variant, subtasks, parentDue, focusAdd, onToggleSub, onOpenSub, onAddSub, onOpenMore, onReorderSub, onPrioritySub, onFocusSub }) {
  const [val, setVal] = useState('');
  // "Thêm việc con" từ menu ⋯: focusAdd là số đếm, mỗi lần tăng thì focus ô thêm
  const addRef = useRef(null);
  useEffect(() => {
    if (focusAdd) addRef.current?.focus();
  }, [focusAdd]);
  const shown = subtasks.slice(0, SUB_LIMIT);
  const { rowProps, handleProps } = useSubtaskReorder(subtasks, (next) => onReorderSub?.(next));
  return (
    <div className={`tk-subs tk-subs--${variant}`} onClick={(e) => e.stopPropagation()}>
      {shown.map((s, i) => {
        const key = statusKeyOf(s);
        const done = key === 'done';
        return (
          <div key={s.id} className={`tk-subs__row${key === 'doing' ? ' is-doing' : ''}`} {...(onReorderSub ? rowProps(i) : {})}>
            {onReorderSub && <SubtaskGrip title={s.title} size={variant === 'mobile' ? 16 : 13} {...handleProps(i)} />}
            <button type="button" className="tk-subs__check" title={done ? 'Bỏ đánh dấu xong' : 'Đánh dấu xong'} onClick={() => onToggleSub?.(s)}>
              <AppIcon
                name={done ? 'checkSquare' : 'square'}
                size={variant === 'mobile' ? 18 : 15}
                weight={done ? 'fill' : 'regular'}
                style={{ color: done ? 'var(--tk-st-done)' : 'var(--tk-text-mute)' }}
              />
            </button>
            <button type="button" className={`tk-subs__title${done ? ' is-done' : ''}`} title="Mở việc con" onClick={() => onOpenSub?.(s)}>
              {s.title}
            </button>
            <SubtaskDueChip sub={s} parentDue={parentDue} />
            {onPrioritySub && <SubtaskPriorityBtn sub={s} onClick={(e) => onPrioritySub(s, e)} />}
            {onFocusSub && <SubtaskFocusBtn sub={s} onClick={() => onFocusSub(s)} />}
          </div>
        );
      })}
      {subtasks.length > SUB_LIMIT && (
        <button type="button" className="tk-subs__more" onClick={onOpenMore}>
          <AppIcon name="dots" size={14} />
          Xem thêm {subtasks.length - SUB_LIMIT} việc con
        </button>
      )}
      <label className="tk-subs__add">
        <span className="tk-subs__add-icon"><AppIcon name="plus" size={13} /></span>
        <input
          ref={addRef}
          value={val}
          placeholder={variant === 'mobile' ? 'Thêm việc con' : 'Thêm việc con, Enter'}
          onChange={(e) => setVal(e.target.value)}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === 'Enter' && val.trim()) {
              onAddSub?.(val.trim());
              setVal('');
            }
          }}
        />
      </label>
    </div>
  );
}

export default function TaskCard({
  task,
  today,
  variant = 'card',
  selected = false,
  showDesc = true,
  subtasks = [],
  expanded = false,
  onToggleExpand,
  onOpen,
  onStatus,
  onDate,
  onPriority,
  onToggleSub,
  onOpenSub,
  onAddSub,
  onReorderSub,
  onPrioritySub,
  onFocusSub,
  onMenu,        // ({ x, y, toggle }) — menu ⋯ / chuột phải (TaskActionMenu do view vẽ)
  menuOpen = false,
  focusAddSub = 0,
  dragProps,
  dragging = false,       // đang bị kéo đi (thẻ nguồn) → hiệu ứng "nhấc" mờ + thu nhỏ
  dropEdge = null,        // 'before' | 'after' — vạch báo vị trí thả khi kéo thẻ khác ngang qua
}) {
  const { taskStyle } = useTheme();
  const m = taskCardModel(task, today);
  const st = STATUS_META[m.st];
  const pr = PRIORITY_LABELS[m.priority] || PRIORITY_LABELS[0];
  const subDone = subtasks.filter((s) => statusKeyOf(s) === 'done').length;
  const subPct = subtasks.length ? Math.round((subDone / subtasks.length) * 100) : 0;
  const stop = (fn) => (e) => {
    e.stopPropagation();
    fn?.(e);
  };

  const style = ksStyle(m.k);
  // Rừng tiên: thẻ trễ có dây leo, thẻ xong dây leo nở hoa, thẻ đang làm có đom đóm lượn
  const elfDeco = taskStyle === 'elf' && (
    <>
      {(m.k === 'late' || m.done) && <ElfCardVine bloom={m.done} />}
      {m.st === 'doing' && <ElfCardFireflies />}
      {m.k === 'late' && m.lateDays >= 3 && <ElfLateNest days={m.lateDays} />}
    </>
  );

  const statusBtn = (
    <button type="button" className="tk-st-btn" title="Đổi trạng thái" onClick={stop(onStatus)} style={{ color: st.color }}>
      <AppIcon name={st.icon} size={variant === 'mobile' ? 20 : 17} weight={st.weight} />
    </button>
  );

  const badge = () => (
    <button
      type="button"
      className={`tk-due-badge${m.badge.dashed ? ' is-dashed' : ''}`}
      onClick={m.done ? (e) => e.stopPropagation() : stop(onDate)}
      title={m.badge.card !== m.badge.text ? m.badge.text : m.done ? undefined : 'Đổi hạn'}
    >
      <AppIcon name={m.badge.icon} size={12} />
      {m.badge.card}
    </button>
  );

  const prChip = m.hasPriority && (
    <button type="button" className="tk-pr-chip" style={{ color: pr.color }} onClick={stop(onPriority)} title="Đổi ưu tiên">
      <AppIcon name={pr.icon} size={12.5} weight={m.priority === 5 ? 'fill' : 'regular'} />
      {pr.label}
    </button>
  );

  const subsBtn = subtasks.length > 0 && (
    <button type="button" className="tk-subs-btn" onClick={stop(onToggleExpand)} title="Xem việc con">
      <AppIcon name="listChecks" size={13} />
      {subDone}/{subtasks.length}
      {variant !== 'mobile' && <span className="tk-subs-btn__bar"><span style={{ width: `${subPct}%` }} /></span>}
      <AppIcon name={expanded ? 'caretUp' : 'caretDown'} size={variant === 'mobile' ? 10 : 11} />
    </button>
  );

  const runChip = m.run && (
    <span className="tk-run" title={task.started_at ? `Bắt đầu ${new Date(task.started_at).toLocaleString('vi-VN')}` : undefined}>
      <AppIcon name={m.run.icon} size={11.5} />
      {m.run.text}
    </span>
  );

  const tags = m.tags.map((t) => <span key={t} className="tk-tag-text">#{t}</span>);

  // Bài viết gắn kèm (Kiến thức): số bài, rê chuột thấy tên; mở thẻ để đọc
  const docs = task._collections || [];
  const docsChip = docs.length > 0 && (
    <span className="tk-docs-chip" title={docs.map((c) => c.title).filter(Boolean).join('\n')} aria-label={`${docs.length} bài viết`}>
      <AppIcon name="file" size={12} />
      {docs.length}
    </span>
  );

  // Việc con đang làm: 1 dòng trên mặt thẻ khi danh sách đang thu gọn (mở ra thì hàng đó tự nổi bật)
  const doingSub = !expanded && !m.done && subtasks.find((s) => statusKeyOf(s) === 'doing');
  const focusLine = doingSub && (
    <button type="button" className="tk-focus-line" title="Việc con đang làm · bấm để mở" onClick={stop(() => onOpenSub?.(doingSub))}>
      <span className="tk-focus-line__dot" aria-hidden="true" />
      <span className="tk-focus-line__label">Đang làm</span>
      <span className="tk-focus-line__title">{doingSub.title}</span>
    </button>
  );

  // Menu thao tác: nút ⋯ (hiện khi rê, luôn hiện trên màn cảm ứng) và chuột phải vào thẻ
  const moreBtn = onMenu && (
    <button
      type="button"
      className="tk-more-btn"
      title="Thao tác"
      aria-label={`Thao tác với ${task.title}`}
      aria-haspopup="menu"
      aria-expanded={menuOpen}
      // Không cho pointerdown tới window: menu đang mở thì bấm lại ⋯ là đóng (không đóng rồi mở lại)
      onPointerDown={(e) => e.stopPropagation()}
      onClick={stop((e) => {
        const r = e.currentTarget.getBoundingClientRect();
        onMenu({ x: r.left, y: r.bottom + 4, toggle: true });
      })}
    >
      <AppIcon name="dots" size={16} weight="bold" />
    </button>
  );
  const onContextMenu = onMenu && ((e) => {
    e.preventDefault();
    onMenu({ x: e.clientX, y: e.clientY });
  });

  const subsPanel = expanded && (
    <SubtaskPanel
      variant={variant}
      subtasks={subtasks}
      parentDue={task.due_date}
      focusAdd={focusAddSub}
      onFocusSub={onFocusSub}
      onToggleSub={onToggleSub}
      onOpenSub={onOpenSub}
      onAddSub={onAddSub}
      onReorderSub={onReorderSub}
      onPrioritySub={onPrioritySub}
      onOpenMore={stop(onOpen)}
    />
  );

  if (variant === 'row') {
    return (
      <div className="tk-row-wrap">
        <div className={`tk-row${selected ? ' is-selected' : ''}${menuOpen ? ' is-menu' : ''}`} style={style} onClick={() => onOpen?.(task)} onContextMenu={onContextMenu} {...dragProps}>
          <span className="tk-k-bar" />
          {statusBtn}
          <div className="tk-row__text">
            <span className={`tk-row__title${m.done ? ' is-done' : m.skip ? ' is-skip' : ''}`}>{task.title}</span>
            {focusLine}
            {showDesc && task.description && <span className="tk-row__desc">{task.description}</span>}
          </div>
          <div className="tk-row__aside">
            {runChip}
            {subsBtn}
            {docsChip}
            {tags}
            {prChip}
            {badge()}
            {m.late && <span className="tk-late tk-late--fixed">{m.late}</span>}
            {moreBtn}
          </div>
        </div>
        {subsPanel}
      </div>
    );
  }

  if (variant === 'mobile') {
    return (
      <div className={`tk-mcard${selected ? ' is-selected' : ''}${menuOpen ? ' is-menu' : ''}`} style={style} onClick={() => onOpen?.(task)} onContextMenu={onContextMenu} {...dragProps}>
        <span className="tk-k-bar tk-k-bar--3" />
        {elfDeco}
        {statusBtn}
        <div className="tk-mcard__body">
          <span className={`tk-mcard__title${m.done ? ' is-done' : m.skip ? ' is-skip' : ''}`}>{task.title}</span>
          {focusLine}
          <div className="tk-mcard__chips">
            {badge()}
            {prChip}
            {subsBtn}
            {runChip}
            {docsChip}
            {tags}
          </div>
          {subsPanel}
        </div>
        {moreBtn}
      </div>
    );
  }

  // variant === 'card' (Kanban desktop)
  const hasMeta = !!(m.run || subtasks.length || m.repeat || m.tags.length || docs.length);
  return (
    <div
      className={`tk-card${selected ? ' is-selected' : ''}${menuOpen ? ' is-menu' : ''}${dragging ? ' is-dragging' : ''}${dropEdge ? ` is-drop-${dropEdge}` : ''}`}
      style={{ ...style, '--tk-vt': `tkc-${task.id}` }}
      onClick={() => onOpen?.(task)}
      onContextMenu={onContextMenu}
      {...dragProps}
    >
      <span className="tk-k-bar" />
      {elfDeco}
      {taskStyle === 'elf' && m.done && <ElfBloom />}
      <div className="tk-card__top">
        {badge()}
        {prChip}
        {m.canSetPriority && (
          <button type="button" className="tk-pr-set" title="Đặt ưu tiên" onClick={stop(onPriority)}>
            <AppIcon name="signalMedium" size={12} />
          </button>
        )}
        {m.late && <span className="tk-late">{m.late}</span>}
        {moreBtn}
      </div>
      <div className="tk-card__main">
        {statusBtn}
        <span className={`tk-card__title${m.done ? ' is-done' : m.skip ? ' is-skip' : ''}`}>{task.title}</span>
      </div>
      {focusLine}
      {showDesc && task.description && <div className="tk-card__desc">{task.description}</div>}
      {hasMeta && (
        <div className="tk-card__meta">
          {runChip}
          {subsBtn}
          {docsChip}
          {m.repeat && <AppIcon name="repeat" size={13} style={{ color: 'var(--tk-text-sub)' }} title="Lặp lại" />}
          {tags}
        </div>
      )}
      {subsPanel}
    </div>
  );
}
