import { createPortal } from 'react-dom';

/**
 * Đưa lớp nổi của Places (sheet, ngăn chi tiết, menu, hộp xác nhận) ra <body>.
 * `.places-page` có `isolation: isolate` (để trời nằm dưới nội dung) nên mọi z-index bên trong bị nhốt dưới
 * thanh Life Hub / tab đáy của app — trên điện thoại nút ở chân sheet bị tab đáy che. `.places-layer` mang
 * cùng token `--places-*` (places.css) nên giao diện không đổi.
 */
export default function PlacesLayer({ children }) {
  if (typeof document === 'undefined') return null;
  return createPortal(<div className="places-layer">{children}</div>, document.body);
}
