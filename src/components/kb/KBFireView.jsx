import { useCallback, useMemo, useState, lazy, Suspense } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import AppIcon from '../AppIcon';
import CustomAudioPlayer from '../CustomAudioPlayer';
import {
  MOODS, itemMoods, audioSrc, filterArticles, itemPlainText, readTime, isTiptapBody, shuffle, nextInLoop,
} from '../../utils/kbDeriveUtils';

const TiptapReadOnly = lazy(() => import('../TiptapEditor').then(m => ({ default: m.TiptapReadOnly })));
const REMARK_PLUGINS = [remarkGfm];

/**
 * KBFireView — "Tiếp lửa": tường lời nhắc ngắn (bài type 'quote'), lọc theo tâm trạng (thẻ trong MOODS).
 * Bấm thẻ mở cột đọc 432px (điện thoại: trang che cả màn hình): audio, Tự chuyển bài, Câu sau.
 * Nghe liền xáo các lời nhắc có audio đang hiện trên tường rồi phát lần lượt.
 * `fire` ({ id, play, mood }) nằm ở CollectPage để Sửa xong về lại đúng lời nhắc; hàng đợi và
 * Tự chuyển bài chỉ sống trong lần mở trang này.
 */
export default function KBFireView({ reminders, search, fire, onFire, onEdit, onDelete, onOpenImport, onNew }) {
  const [queue, setQueue] = useState(null); // id của Nghe liền; null = theo thứ tự trên tường
  const [autoNext, setAutoNext] = useState(false);
  const [playing, setPlaying] = useState(false);

  const byId = useMemo(() => new Map(reminders.map(r => [r.id, r])), [reminders]);
  // Đếm trên mọi lời nhắc, không theo ô tìm — hàng chip đứng yên khi gõ
  const moods = useMemo(() => MOODS
    .map(m => ({ ...m, count: reminders.filter(r => itemMoods(r).some(x => x.tag === m.tag)).length }))
    .filter(m => m.count > 0 || m.tag === fire.mood), [reminders, fire.mood]);
  const wall = useMemo(() => {
    const list = filterArticles(reminders, { q: search, sort: 'new' });
    return fire.mood ? list.filter(r => itemMoods(r).some(m => m.tag === fire.mood)) : list;
  }, [reminders, search, fire.mood]);

  const open = byId.get(fire.id) || null;
  const order = useMemo(() => (queue || wall.map(r => r.id)).filter(id => byId.has(id)), [queue, wall, byId]);
  const canListen = wall.some(r => audioSrc(r.url));

  const go = useCallback((id, play) => {
    setPlaying(false);
    onFire({ id, play });
  }, [onFire]);

  const listenAll = () => {
    const ids = shuffle(wall.filter(r => audioSrc(r.url)).map(r => r.id));
    if (!ids.length) return;
    // Câu đang mở mà đứng đầu thì src không đổi → audio không tự phát: cho nó xuống cuối
    if (ids[0] === fire.id && ids.length > 1) ids.push(ids.shift());
    setQueue(ids);
    setAutoNext(true);
    go(ids[0], true);
  };

  const openCard = (id) => {
    if (id === fire.id) return;
    setQueue(null);
    go(id, autoNext);
  };

  // Hết bài: Tự chuyển bài thì sang câu kế có audio, hết hàng thì quay lại đầu
  const handleEnded = useCallback(() => {
    if (!autoNext) return;
    const id = nextInLoop(order, fire.id, x => !!audioSrc(byId.get(x)?.url));
    if (id) go(id, true);
  }, [autoNext, order, fire.id, byId, go]);

  if (reminders.length === 0) {
    return (
      <div className="kb-fire">
        <div className="kb-fire__wall">
          <div className="kb-empty kb-empty--page">
            <AppIcon name="fire" size={30} className="kb-fire__empty-icon" />
            <h2 className="kb-empty__title">Chưa có lời nhắc nào</h2>
            <p className="kb-empty__desc">
              Lời nhắc là bài kiểu Trích dẫn: câu chính làm tiêu đề, thêm thẻ tâm trạng
              (bo-cuoc, tri-hoan, tu-ti, lac-loi) và link audio nếu có.
            </p>
            <div className="kb-empty__btns">
              <button type="button" className="kb-btn-primary" onClick={onOpenImport}>Nhập .md</button>
              <button type="button" className="kb-btn-ghost" onClick={onNew}>Viết bài mới</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const pos = order.indexOf(fire.id);
  const nextId = open ? nextInLoop(order, fire.id) : null;
  const openMood = open && (itemMoods(open).find(m => m.tag === fire.mood) || itemMoods(open)[0]);
  const kicker = [openMood?.label, pos >= 0 && `${pos + 1} / ${order.length}`].filter(Boolean).join(' · ');
  const src = open ? audioSrc(open.url) : null;

  return (
    <div className={`kb-fire${open ? ' is-reading' : ''}`}>
      <div className="kb-fire__wall">
        <div className="kb-fire__inner">
          <header className="kb-view-head">
            <h1 className="kb-view-head__title">Tiếp lửa</h1>
            <span className="kb-spacer" />
            <button
              type="button"
              className="kb-btn-primary"
              onClick={listenAll}
              disabled={!canListen}
              title={canListen ? 'Xáo các lời nhắc có audio đang hiện rồi phát lần lượt' : 'Chưa có lời nhắc nào có audio'}
            >
              <AppIcon name="headphones" size={16} />
              Nghe liền
            </button>
          </header>

          {moods.length > 0 && (
            <div className="kb-fire__moods" role="group" aria-label="Tâm trạng">
              <button
                type="button"
                className={`kb-chip${!fire.mood ? ' kb-chip--active' : ''}`}
                aria-pressed={!fire.mood}
                onClick={() => onFire({ mood: '' })}
              >
                Tất cả <span className="kb-fire__count">{reminders.length}</span>
              </button>
              {moods.map(m => (
                <button
                  key={m.tag}
                  type="button"
                  className={`kb-chip${fire.mood === m.tag ? ' kb-chip--active' : ''}`}
                  aria-pressed={fire.mood === m.tag}
                  onClick={() => onFire({ mood: fire.mood === m.tag ? '' : m.tag })}
                >
                  {m.label} <span className="kb-fire__count">{m.count}</span>
                </button>
              ))}
            </div>
          )}

          {wall.length > 0 ? (
            <div className="kb-fire__grid">
              {wall.map(r => {
                const text = itemPlainText(r);
                const hasAudio = !!audioSrc(r.url);
                const isOpen = r.id === fire.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    className={`kb-fire-card${isOpen ? ' is-open' : ''}`}
                    aria-current={isOpen || undefined}
                    onClick={() => openCard(r.id)}
                  >
                    <span className="kb-fire-card__title">{r.title}</span>
                    {text && <span className="kb-fire-card__excerpt">{text.slice(0, 240)}</span>}
                    <span className="kb-fire-card__foot">
                      <span className={`kb-fire-card__tag${hasAudio ? ' is-audio' : ''}`}>
                        {hasAudio && <AppIcon name="headphones" size={13} />}
                        {isOpen && playing ? 'Đang phát' : hasAudio ? 'Nghe' : 'Chỉ chữ'}
                      </span>
                      <span>{readTime(text)} phút đọc</span>
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="kb-fire__none">Không có lời nhắc nào khớp.</p>
          )}
        </div>
      </div>

      {open && (
        <aside className="kb-fire__pane" aria-label="Lời nhắc đang mở">
          <div className="kb-fire__pane-head">
            <span className="kb-fire__kicker">{kicker}</span>
            <button type="button" className="kb-icon-btn" onClick={() => onEdit(open)} title="Sửa" aria-label="Sửa">
              <AppIcon name="pencil" size={16} />
            </button>
            <button type="button" className="kb-icon-btn kb-icon-btn--danger" onClick={() => onDelete(open)} title="Xoá" aria-label="Xoá">
              <AppIcon name="trash" size={16} />
            </button>
            <button type="button" className="kb-icon-btn" onClick={() => go(null, false)} title="Đóng (Esc)" aria-label="Đóng">
              <AppIcon name="x" size={16} />
            </button>
          </div>

          <div className="kb-fire__pane-top">
            <h2 className="kb-fire__title">{open.title}</h2>
            {src && (
              <CustomAudioPlayer src={src} autoPlay={fire.play} onEnded={handleEnded} onPlayingChange={setPlaying} />
            )}
          </div>

          <div className="kb-prose kb-fire__text">
            {isTiptapBody(open) ? (
              <Suspense fallback={<div className="kb-loading">Đang tải nội dung...</div>}>
                <TiptapReadOnly content={open.body} />
              </Suspense>
            ) : open.body ? (
              <ReactMarkdown remarkPlugins={REMARK_PLUGINS}>{open.body}</ReactMarkdown>
            ) : null}
          </div>

          <div className="kb-fire__pane-foot">
            <button
              type="button"
              className={`kb-btn-ghost kb-fire__auto${autoNext ? ' kb-btn-ghost--active' : ''}`}
              aria-pressed={autoNext}
              onClick={() => setAutoNext(v => !v)}
              title="Hết audio thì tự sang câu kế"
            >
              <AppIcon name="repeat" size={15} />
              Tự chuyển bài
            </button>
            <button type="button" className="kb-btn-soft kb-fire__next" onClick={() => go(nextId, autoNext)} disabled={!nextId}>
              Câu sau
              <AppIcon name="arrowRight" size={15} />
            </button>
          </div>
        </aside>
      )}
    </div>
  );
}
