import { useEffect, useState } from 'react';
import AppIcon from '../AppIcon';
import GenericModal from '../GenericModal';
import MediaPreview from '../MediaPreview';
import { BookMarkdown } from './BookNotes';
import { markdownToPlainText } from '../../utils/kbDeriveUtils';

const CLIP_CHARS = 400; // dài hơn: thẻ chỉ hiện vài dòng đầu (mờ dần), đọc hết trong popup

/**
 * BookReview — thẻ đầu trang sách: review nhập từ file (Quản lý → Nhập review), chưa có thì giới thiệu theo file sách.
 * "Xem thêm" mở popup đọc hết (máy tính: hộp giữa màn hình, điện thoại: tấm trượt từ đáy); review có audio
 * (`review_audio`, thường là Google Drive) thì thanh phát nằm trên cùng popup, cuộn đọc vẫn nghe.
 */
export default function BookReview({ book }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = e => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const text = book.review || book.description;
  if (!text) return null;
  const label = book.review ? 'Review' : 'Giới thiệu';
  const audio = book.review ? book.review_audio : null;
  const clip = markdownToPlainText(text).length > CLIP_CHARS;

  return (
    <section className="bk-review">
      <div className="bk-review__head">
        <h2 className="bk-review__label">{label}</h2>
        {audio && <span className="bk-review__audio"><AppIcon name="headphones" size={14} /> Có audio</span>}
      </div>
      <div className={`bk-review__teaser bk-md${clip ? ' is-clipped' : ''}`}><BookMarkdown>{text}</BookMarkdown></div>
      {(clip || audio) && (
        <button type="button" className="bk-review__more" onClick={() => setOpen(true)}>
          Xem thêm <AppIcon name="arrowRight" size={14} />
        </button>
      )}
      {open && (
        <GenericModal className="bk-review-pop" onClose={() => setOpen(false)} title={<><small>{label}</small>{book.title}</>}>
          {audio && <div className="bk-review-pop__audio"><MediaPreview url={audio} /></div>}
          <div className="bk-review-pop__body bk-md"><BookMarkdown>{text}</BookMarkdown></div>
        </GenericModal>
      )}
    </section>
  );
}
