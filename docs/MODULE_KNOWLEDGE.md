# Module Knowledge (Kiến Thức)

> Tài liệu duy nhất của module Knowledge (`/collect`), mô tả code đang chạy. Cập nhật 2026-12-23 (v6.45.0 — bài gắn sách `book_id`: trích dẫn của Tủ sách hiện ở Knowledge, ghi chép thì không).
> Lịch sử thay đổi nằm ở `CHANGELOG.md`; bản tóm tắt cho người dùng ở `docs/FEATURES.md` §5.

## Mục lục

1. [Tổng quan](#1-tổng-quan) · 2. [Quy chuẩn phân loại](#2-quy-chuẩn-phân-loại) · 3. [Dữ liệu](#3-dữ-liệu) ·
4. [Màn hình](#4-màn-hình) (§4.11 Sổ lệnh, §4.12 Tiếp lửa) · 5. [Tìm lại và gợi lại](#5-tìm-lại-và-gợi-lại) · 6. [Media](#6-media) ·
7. [Ghi chú cá nhân](#7-ghi-chú-cá-nhân) · 8. [Thẻ](#8-thẻ) · 9. [Liên kết module khác](#9-liên-kết-module-khác) ·
10. [Logic thuần và test](#10-logic-thuần-và-test) · 11. [Quyết định thiết kế](#11-quyết-định-thiết-kế) ·
12. [Nợ đã biết](#12-nợ-đã-biết) · 13. [Để sau](#13-để-sau) · 14. [Checklist test tay](#14-checklist-test-tay)

---

## 1. Tổng quan

| Thuộc tính | Giá trị |
|---|---|
| Route | `/collect`, lazy chunk `CollectPage` (`src/App.jsx`) |
| Đăng nhập | Bắt buộc. Chưa đăng nhập → "Đăng nhập để xem Kho Kiến Thức" |
| Mục đích | Nơi **cất, xem và đọc lại** kiến thức. Không có quy trình đọc / thực hành / lưu trữ (§11) |
| Giao diện | Kiểu **"Cực quang"**: trời đêm + nhấn mint `--kb-accent` `#6EF2C7`, tiêu đề chữ có chân Spectral (`--kb-display`) với phần nhấn in nghiêng `.kb-em` ("Kho Tàng *Kiến Thức*", tên bạn ở lời chào; màu chủ đề nếu có, không thì vàng đồng `--kb-gold`), chữ Be Vietnam Pro (`--kb-font`), mono chỉ cho phím tắt / code. Bản sáng = trời bình minh / hoàng hôn, nhấn violet. Token `src/styles/kb-tokens.css`; style `src/styles/collect.css`. Nền trời động dùng chung `SkyBackground` bản `calm` (không vật bay, không bụi sao theo chuột) |
| Media | Chỉ là link ngoài (YouTube, Google Drive, file âm thanh / video). Không dùng Supabase Storage |

### 1.1. Bản đồ file

| Vai trò | File |
|---|---|
| Trang, điều phối view, phím tắt | `src/pages/CollectPage.jsx` |
| Cột trái (tìm, viết bài, kiểu xem, chủ đề) | `src/components/kb/KBSidebar.jsx` |
| Nền trời (dùng chung với Nhiệm vụ, Body, Tài khoản, FX Lab; nền gốc `--sky-base`) | `src/components/SkyBackground.jsx` + `src/styles/sky.css` |
| Tổng quan | `src/components/kb/KBOverview.jsx` |
| Danh sách | `src/components/kb/KBListView.jsx` |
| Gallery / Sơ đồ / Canvas | `KBGalleryView.jsx`, `KBGraphView.jsx`, `KBCanvasView.jsx` |
| Trang đọc | `src/components/kb/KBReaderView.jsx` (+ `KBCodeBlock.jsx`: khối code tô màu, nhãn ngôn ngữ, Copy) |
| Sổ lệnh | `src/components/kb/KBSnippetsView.jsx` + `src/hooks/useSnippets.js` + `src/utils/snippetUtils.js` |
| Tiếp lửa (lời nhắc ngắn = bài Trích dẫn) | `src/components/kb/KBFireView.jsx` |
| Trình soạn thảo | `src/components/kb/KBEditorView.jsx` (+ `TiptapEditor.jsx`, `SlashCommand.jsx`, `extensions/MediaNode.jsx`) |
| Chọn chủ đề / Quản lý chủ đề | `KBTopicPicker.jsx`, `KBTopicModal.jsx` |
| Nối `[[ ]]`, quản lý thẻ, nhập `.md`, phím tắt | `KBLinkModal.jsx`, `KBTagModal.jsx`, `KBImportModal.jsx`, `KBShortcutsModal.jsx` |
| Dữ liệu bài / chủ đề / ghi chú / thẻ | `useCollections.js`, `useCollectionTopics.js`, `useCollectionNotes.js`, `useTags.js` |
| Logic thuần | `src/utils/kbDeriveUtils.js`, `src/utils/kbImportUtils.js`, `src/utils/mediaUtils.js` |
| Media | `MediaPreview.jsx`, `CustomAudioPlayer.jsx`, `UrlInputPopover.jsx` |
| Podcast nổi toàn app | `GlobalAudioPlayer.jsx` + `useRandomPodcast.js` |
| API | `api/upload.js` (upload lên Google Drive), `api/stream.js` (proxy phát file Drive) |
| Migration chủ đề | `supabase/migrations/20261025000000_knowledge_topics_v6_32_0.sql` |

---

## 2. Quy chuẩn phân loại

Mỗi bài có **một quyết định duy nhất là Chủ đề**, để trống được. Còn lại máy tự lo.

| Trục | Câu hỏi | Ai quyết |
|---|---|---|
| **Chủ đề** | Nó thuộc mảng nào trong đời mình? | Người dùng, một lần, để trống được (Chưa xếp) |
| **Loại** | Nó là cái gì? | Máy tự nhận từ link (`contentKind`) |
| **Kiểu** | Có phải trích dẫn không? | Người dùng, nút bật / tắt "Trích dẫn" trong trình soạn thảo (tắt = bài thường); chỉ cho thứ link không nói được (trích dẫn). Trích dẫn là **lời nhắc** của góc Tiếp lửa (§4.12), không hiện ở các màn khác của thư viện. Podcast = bài có link âm thanh, tự nhận |

### 2.1. Chủ đề

Bộ khởi đầu (nguồn duy nhất: hàm SQL `seed_starter_collection_topics`):

| # | Chủ đề | Định nghĩa | Màu |
|---|---|---|---|
| 1 | Công nghệ & AI | Repo, công cụ AI, lập trình, web, tự động hoá | `#60a5fa` |
| 2 | Tâm lý & Con người | Hành vi, cảm xúc, giao tiếp, động lực, các mối quan hệ | `#a78bfa` |
| 3 | Học tập & Năng suất | Phương pháp học, ghi nhớ, tập trung, quản lý thời gian, thói quen | `#f59e0b` |
| 4 | Ngôn ngữ & Giao tiếp | Tiếng Anh, từ vựng, nghe nói, phát âm, cách diễn đạt | `#34d399` |
| 5 | Ý tưởng & Thiết kế | UX/UI, ý tưởng sản phẩm, cảm hứng thiết kế, tính năng muốn thử | `#f472b6` |
| 6 | Góc nhìn & Cảm hứng | Quan điểm sống, trích dẫn, bài học cá nhân | `#22d3ee` |
| 7 | Giải trí | Đọc, xem cho vui: truyện hài, hội thoại hay | `#f87171` |

**Luật:**
1. Mỗi bài thuộc đúng một chủ đề, hoặc Chưa xếp.
2. Phân vân giữa hai chủ đề → chọn **chỗ lần sau mình sẽ đi tìm nó**.
3. Chủ đề đủ rộng để chứa nhiều dạng nội dung; không tạo "AI Videos", "AI Repos" (dạng đã có trục Loại).
4. Chủ đề là mảng quan tâm lâu dài, không phải dự án hay việc cần làm (thuộc Tasks).
5. Chỉ tạo chủ đề mới khi có ≥ 5 bài mà không chủ đề nào hợp.
6. **Tối đa 8.** Đủ 8 thì phải gộp bớt; app và DB cùng chặn.
7. Tên 1–4 chữ, không trùng nghĩa; mỗi chủ đề có một dòng định nghĩa.
8. Câu nói gắn với một mảng thì về mảng đó; thứ chỉ để vui → Giải trí.

### 2.2. Loại (`contentKind`)

| Điều kiện | Loại |
|---|---|
| Kiểu Trích dẫn | Trích dẫn |
| `github.com/<owner>/<repo>` (trừ `/topics`, `/orgs`…) | Repo |
| YouTube; Drive có `#video` | Video |
| `facebook.com`, `fb.watch`, `m.facebook.com` | Bài FB |
| Link âm thanh; Drive không có `#video` | Âm thanh |
| Link khác | Bài viết |
| Không có link | Ghi chú |

---

## 3. Dữ liệu

### 3.1. `collections`

| Cột | Vai trò |
|---|---|
| `type` | `CHECK IN ('inbox','note','quote','learn','idea','ai','entertainment','podcast')`, `DEFAULT 'inbox'`. App ghi `note` / `quote`; bài cũ mang `podcast/learn/idea/ai/entertainment` được coi là Bài viết (lưu lại thì thành `note`). `inbox` không còn dùng (Inbox đã gộp vào Tasks) |
| `topic_id` | Chủ đề; NULL = Chưa xếp. FK `(user_id, topic_id) → collection_topics (user_id, id) ON DELETE SET NULL (topic_id)` — bài và chủ đề luôn cùng chủ, xoá chủ đề thì bài về Chưa xếp |
| `book_id` | Cuốn trong Tủ sách mà bài viết cho (v6.45.0); NULL = không thuộc sách nào. FK `(book_id, user_id) → books (id, user_id) ON DELETE SET NULL (book_id)`. Ghi từ mục Ghi chép ở trang sách (`type note`, tiêu đề "Ghi chép · <tên sách>") và Lưu trích dẫn trong trình đọc; `/collect` không sửa cột này. Ghi chép (`book_id` + `note`) chỉ thuộc trang sách: mọi truy vấn Knowledge lọc bỏ (`useCollections.js:KB_ROWS`: danh sách, Thùng rác, số đếm Trang chủ, bộ chọn bài của task); trích dẫn từ sách vẫn là bài Knowledge. Xoá sách → `book_id` NULL → ghi chép hiện ở Chưa xếp |
| `title` | Bắt buộc. Với trích dẫn (lời nhắc): câu chính, hiện to trên thẻ Tiếp lửa |
| `url` | Link nguồn; hậu tố `#audio` / `#video` ép cách hiển thị |
| `body`, `body_text`, `word_count`, `content_format` | Markdown thô **hoặc** JSON Tiptap; `body_text` là chữ trơn cho trích đoạn và tìm kiếm |
| `status` | `unread / read / archived` theo CHECK. UI lưu bài mới là `read`; `archived` = **Thùng rác** (Xoá đổi sang `archived`, Khôi phục về `read`; `updated_at` do trigger dùng làm ngày bỏ). Bài `archived` cũ (từ Inbox) cũng nằm trong Thùng rác |

Bảng phụ: `collection_tags`, `task_collections` (RLS kiểm cả hai phía), `collection_notes` (cascade khi xoá bài).

### 3.2. `collection_topics`

`id, user_id, name (1–40 ký tự), description, color, sort_order, created_at, updated_at` · `UNIQUE (user_id, id)` ·
tên không trùng theo user (không phân biệt hoa thường) · RLS 4 policy theo `auth.uid()` · trigger `updated_at` ·
trigger **tối đa 8 chủ đề** (advisory lock theo user).

**Hàm** (đều `SECURITY INVOKER`, chỉ `authenticated` được gọi):

| Hàm | Làm gì |
|---|---|
| `seed_starter_collection_topics(p_user)` | Chèn bộ 7 chủ đề, chỉ khi user chưa có chủ đề nào (không hồi sinh chủ đề đã xoá) |
| `merge_collection_topics(p_from, p_to)` | Chuyển bài sang chủ đề đích rồi xoá chủ đề nguồn, một transaction |

Migration `20261025000000_knowledge_topics_v6_32_0.sql`: yêu cầu Postgres 15+ (tự từ chối nếu thấp hơn), tạo bộ
chủ đề cho user đang có bài, gán chủ đề theo `type` cũ (`ai` → Công nghệ & AI, `entertainment` → Giải trí,
`learn` → Học tập & Năng suất, `idea` → Ý tưởng & Thiết kế) mà không đổi `updated_at`, có verify và rollback.

### 3.3. Hook trả về

- `useCollections`: một query, tối đa 500 bài mới nhất (tính cả Thùng rác), join thẻ / id task đã nối / nội dung ghi chú,
  tách thành `items` (không `archived`) và `trash` (`archived`, bỏ gần nhất trước). Mỗi bài có `_tags`, `_linkedTaskIds`,
  `_linkedTaskCount`, `_notes`, `_noteCount`. Hàng loạt một request: `updateItems(ids, updates)`, `moveToTrash(items)`,
  `restoreFromTrash(items)` (chuyển ngay giữa hai danh sách, không tải lại), `deleteForever(ids)`.
- `useCollectionTopics`: `topics` (theo `sort_order`), `addTopic`, `updateTopic`, `reorderTopics(ids)` (ghi lại `sort_order` các dòng đổi chỗ, song song; lỗi thì tải lại), `deleteTopic`,
  `mergeTopics`, `seedStarterTopics`; `MAX_TOPICS = 8`. Danh sách gắn với user nên phản hồi trễ của user trước không lọt vào.
- `CollectPage` gắn thêm `_topic` và `_linkedTasks` (task chưa xong) cho mỗi bài.

---

## 4. Màn hình

### 4.1. Cột trái (`KBSidebar`)

- Trên xuống: "Kho Tàng Kiến Thức" + `N bài · M liên kết` (không đếm lời nhắc) · ô tìm (`/`) · **Viết bài mới** · **Chế độ xem** (Tổng quan ·
  Danh sách · Gallery · Sơ đồ · Canvas; rê chuột hiện phím `G` + chữ) · **Góc riêng** (Tiếp lửa · số lời nhắc, icon lửa vàng, luôn hiện) ·
  **Chủ đề** (Tất cả bài · Chưa xếp (chỉ khi có) ·
  từng chủ đề với chấm màu + số bài, chủ đề 0 bài mờ đi · **Thùng rác** (khi có bài)) · "Quản lý" / "＋ Tạo". Không có nút Phím tắt (bảng
  mở bằng `?`; menu tài khoản đã có mục Phím tắt).
- Chủ đề lọc mọi kiểu xem. Chọn chủ đề khi đang ở Tổng quan / Tiếp lửa thì sang Danh sách. Bài mới viết mặc định vào chủ đề đang xem.
- Ẩn khi đang đọc hoặc soạn. Mở Knowledge vào **Tổng quan**; đọc / soạn xong, nút quay lại và `Esc` về đúng kiểu xem trước đó.

### 4.2. Tổng quan (`KBOverview`)

| Khối | Hiện khi | Nội dung |
|---|---|---|
| **Lời chào** | Luôn | Ngày, "Chào buổi sáng/trưa/chiều/tối, <tên>", câu "Bầu trời của bạn có N ngôi sao và M đường nối…"; "Bắt đầu xếp", "Mở bầu trời ↗". Không có bầu trời nhỏ đóng khung (bỏ ở v6.34.0, đã có nút Mở bầu trời) |
| **Một câu cho hôm nay** | Có lời nhắc | Dải nhấn vàng: một lời nhắc cố định cả ngày (`pickOfDay`), tâm trạng đầu tiên của nó; bấm câu → Tiếp lửa mở sẵn lời nhắc đó, **Nghe** (khi có audio) → mở lời nhắc có sẵn trình phát, **Vào Tiếp lửa** → tường |
| **Xếp nhanh** | Có bài chưa có chủ đề lưu trong 30 ngày (`quickSortQueue`) | Đếm `k / N` + vạch tiến độ; từng bài: loại · nguồn · tuổi, tiêu đề (bấm để mở), trích; "Để sau →". Bên phải lưới chủ đề có số phím `1`–`8`, gợi ý (`suggestTopic`), "+ Chủ đề mới" |
| **Các chủ đề · n/8** | Luôn | Thẻ mỗi chủ đề (quầng màu chủ đề, 0 bài thì mờ): tên, số bài, định nghĩa, 2 bài mới nhất; "Quản lý" |
| **Gặp lại hôm nay** | Có bài phù hợp | 3 bài cũ hơn 30 ngày không có link hoặc có ghi chú (`pickResurface`), cố định trong ngày |
| **Gần đây** | Có lịch sử | 5 bài mở gần nhất trên máy này: tiêu đề · loại · chủ đề · ngày |

Bài chưa xếp cũ hơn 30 ngày không hiện ở đây (xếp hàng loạt từ Danh sách). Kho trống → "Bầu trời còn trống" + Viết bài mới.
Mọi khối ở đây (và Danh sách, Gallery, Sơ đồ, Canvas, hàng thẻ, số đếm) chỉ thấy bài thường: lời nhắc tách ra một chỗ ở
`CollectPage` (`library` / `reminders`).
Đang gõ tìm thì hiện kết quả như Danh sách.

### 4.3. Danh sách (`KBListView`)

- **Đầu danh sách** (luôn có, dải mở không đóng khung: chỉ quầng màu chủ đề, không vạch dưới, không quả cầu nên không thụt): tên in nghiêng
  (màu chủ đề; Tất cả / Chưa xếp màu vàng đồng) + số bài +
  định nghĩa của phạm vi đang xem (một chủ đề · Chưa xếp · Tất cả bài). Nút **Xếp nhanh** (Chưa xếp)
  hoặc **Quản lý chủ đề**. Hàng **thẻ** (không nhãn "Thẻ" — dấu # đã nói rõ) để lọc (AND) và "Quản lý thẻ": thẻ đếm trong **phạm vi** (`scopeTagCounts` ở
  `CollectPage`), không theo bộ lọc, nên lọc không làm hàng thẻ biến mất và cả danh sách nhảy. Thu gọn: 10 thẻ nhiều
  bài nhất + thẻ đang bật, "+N thẻ" mở hết / "Thu gọn" (không nhớ qua lần tải trang).
- **Thanh lọc (một hàng, cùng kiểu chữ trơn `.kb-seg--quiet`):** **Nhóm theo** Tháng / Chủ đề / Không · **Bộ lọc** (nút phễu,
  sáng khi có lọc, mở `ActionMenu`: Có liên kết `[[ ]]` (đi hoặc được trỏ về) · Có nhiệm vụ · Có ghi chú — bật / tắt, AND;
  Thời gian lưu 7 / 30 / 90 ngày qua / Cũ hơn 90 ngày — chọn một; menu không đóng khi tick) · "N kết quả · Xoá lọc" · sắp xếp Mới nhất / Cũ nhất / Dài nhất · Chọn. Nút bật / tắt giữ nguyên chữ (trạng thái bằng màu)
  để các nút cạnh không bị đẩy.
- **Không có lọc Loại** (bỏ ở v6.33.0): Loại tự suy từ link nên với kho thiên về ghi chú gần như không tách được gì, và
  trùng vai với Chủ đề. Loại vẫn hiện ở biểu tượng + meta từng bài, Gallery, Tổng quan.
- **Nhóm** thu gọn được (mũi tên). Nhóm do `CollectPage` tính (`groupArticles`) nên `J`/`K` và ↑ ↓ ở trang đọc đi
  đúng thứ tự đang hiện.
- **Thẻ bài:** biểu tượng loại; meta (chủ đề khi xem Tất cả) · loại · tên miền · ngày · phút đọc · #thẻ;
  tiêu đề; một dòng trích; nhãn ↔ liên kết, ◇ nhiệm vụ, ✎ ghi chú; rê chuột hiện Sửa / Xoá.
- **Chọn nhiều:** thanh nổi dính đáy: "Đã chọn N" · Chọn tất cả / Bỏ chọn hết · **Gán chủ đề** (bảng chọn bật lên) · Xoá · ✕.
- **Trống:** chủ đề chưa có bài → "Chưa có bài nào trong X", "Xếp nhanh · N bài chờ", "Viết bài mới"; lọc không ra → "Xoá lọc".

### 4.4. Gallery, Sơ đồ, Canvas

- **Gallery:** lưới so le (CSS columns): loại · ngày, nguồn (chữ cái đầu tên miền), tiêu đề, trích tối đa 4 dòng, chân thẻ là chủ đề + số liên kết.
- **Sơ đồ ("bầu trời"):** đồ thị lực; mỗi bài là một ngôi sao (to theo số nối, sáng màu chủ đề, bài chưa nối mờ), cạnh `[[ ]]` liền màu nhấn. Thẻ có ở ≥ 2 bài là một sao-thẻ (hình thoi vàng `#tên`), mỗi bài của thẻ nối vào nó bằng nét đứt vàng — k bài là k đường (không nối từng cặp: một thẻ ở 58 bài từng ra ~1.650 đường và dồn thành cục); chế độ `[[wiki]]` ẩn sao-thẻ. Sao-thẻ luôn hiện tên; tên bài chỉ hiện ở sao đang chọn và sao nối với nó (tên đè lên tên đã vẽ thì ẩn). Bấm sao → chọn sao gần con trỏ nhất (vòng violet, cạnh của nó đổi màu), bấm lần nữa bỏ chọn; mô phỏng không chạy lại khi chọn. Cột phải: sao đang chọn (bài: "Mở bài ↗", "Nối với · N" gồm bài và sao-thẻ; sao-thẻ: "Bài · N") hoặc giới thiệu; luôn có "Sao sáng nhất" (chỉ bài). Điện thoại: cột phải xuống dưới.
- **Canvas:** bảng kéo thả node và nối cạnh; không thanh header — ba nút "＋ Thẻ trắng", "＋ Từ thư viện", "⟷ Nối" nổi góc phải, nền trong suốt; `localStorage` `kb_canvas_nodes`, `kb_canvas_edges`. Màu node lấy theo loại lúc vẽ (node cũ còn lưu màu bảng cũ).
- Sơ đồ và Canvas chỉ lọc theo chủ đề (không theo chữ tìm / thẻ).

### 4.5. Trang đọc (`KBReaderView`)

- **Thanh trên:** trong suốt, hai cụm viên nổi để trời và trăng hiện phía sau — trái: ← Kiến thức · ↑ ↓; phải: **viên chủ đề**
  (`KBTopicSelect` = SearchSelect dùng chung, chấm màu từng chủ đề, đổi một lần chọn; "+ Gán chủ đề" mở thẳng nó) · Liên kết · Tập trung (`F`, ẩn cột phải) · Sửa (`E`) · Xoá. Không có đường dẫn
  (tiêu đề đã ở H1, chủ đề ở viên). Vạch tiến độ cuộn trang (scaleX). Điện thoại (≤640px): nút về chỉ còn mũi tên, ẩn nút
  Tập trung (cột phải đã nằm dưới bài).
- **Nội dung:** meta (loại · nguồn · ngày · phút đọc), tiêu đề Spectral, "+ Gán chủ đề" (khi Chưa xếp, mở thẳng select) + #thẻ, media preview, thân bài, **Ghi chú của bạn**.
- **Khối code** (bài Markdown lẫn Visual, `KBCodeBlock.jsx`): tô màu cú pháp (lowlight, 37 ngôn ngữ phổ biến; Markdown ghi
  ` ```js `, không ghi thì tự đoán), thanh trên có nhãn ngôn ngữ + nút **Copy** (lỗi clipboard → toast nhắc bôi đen + Ctrl+C).
  Trình soạn thảo chưa tô màu (chỉ trang đọc).
- **Cột phải:** độ dài / ngày tạo / nguồn · **Lân cận** (sơ đồ sao nhỏ, "Mở bầu trời ↗") · **Xung quanh** (§5.2, mỗi dòng ghi cùng chủ đề / cùng nguồn / cất cùng lúc) · Mục lục (Markdown) · Trỏ tới · Được trỏ về · **Nhiệm vụ liên kết** (§9).
- Bài đang đọc / soạn chỉ giữ **id**; nội dung lấy từ dữ liệu sống nên đổi chủ đề, link, `[[ ]]` hiện ngay. Thêm / xoá ghi chú → tải lại danh sách.
- **Trang đọc (`KBReaderView`)**: hỗ trợ bấm `[[Tên bài]]` trong đoạn văn, danh sách (`li`), trích dẫn (`blockquote`), bảng và khi đi kèm chữ **in đậm** / *nghiêng*.
- **Nhập hàng loạt, gắn link & sao lưu (`KBImportModal`)**: nút **"Nhập .md"** ở cột trái (`KBSidebar`, ẩn ở Sổ lệnh) mở modal 3 tab: (1) **Nhập .md** kéo thả nhiều file Markdown, tuỳ chọn *"Cập nhật bài trùng"* ghi đè nội dung + kiểu, còn link / chủ đề chỉ đổi khi file có ghi (file chỉ ghi tên mp3 trên máy thì link audio đang có được giữ), thẻ mới trong file được thêm (không gỡ thẻ cũ), ghi chú và liên kết việc giữ nguyên (`duplicateUpdate`); chọn chủ đề bằng `SearchSelect`; (2) **Gắn link hàng loạt** dán bảng `Ten file | Link` (từ Apps Script) để tự khớp không dấu theo `slug` tiêu đề và cập nhật `collections.url`; (3) **Sao lưu (.zip)** đóng gói offline toàn bộ bài viết `.md` kèm `drive-audio-map.csv`.

### 4.6. Trình soạn thảo (`KBEditorView`)

- Markdown / Visual (chỉ chọn khi tạo mới), thống kê chữ, nút nối `[[ ]]`, Lưu (`Ctrl+S`).
- Tiêu đề · hàng **chủ đề** (gợi ý: viền đứt + chữ "gợi ý"; có Chưa xếp) · nút bật / tắt **Trích dẫn** (`.kb-chip`) · thẻ · URL.
- Bật Trích dẫn = lời nhắc: ô tiêu đề gợi "Câu chính của lời nhắc"; lưu xong về **Tiếp lửa** mở đúng lời nhắc đó (bài thường
  thì mở trang đọc). Sửa từ cột đọc Tiếp lửa: huỷ / `Esc` cũng về lại Tiếp lửa.
- Rời ô URL khi tiêu đề trống → tự điền tiêu đề đoán từ link (`guessTitle`: repo → `owner/repo`, YouTube → "Video YouTube", Facebook → "Bài Facebook", còn lại → tên miền).
- Visual: khối media (`MediaNode`, liền khối không gõ vào được) có thanh sửa phía trên — ô link (`Enter` / rời ô là đổi) + nút xoá khối. Trang đọc không có thanh này.
- Lưu thất bại → báo lỗi và ở lại trình soạn thảo.

### 4.7. Quản lý chủ đề (`KBTopicModal`)

Đầu hộp "Quản lý chủ đề" + "n / 8". Mỗi dòng: tay cầm ⋮⋮ **kéo để đổi thứ tự** (pointer events, chạy cả cảm ứng; khi tay cầm
đang được chọn thì ↑ ↓) · quả cầu màu (bấm mở bảng màu, lưu khi rời) · tên / định nghĩa sửa tại chỗ (lưu khi rời ô, Enter) ·
"Đang xem" · số bài · "Gộp vào…" (RPC merge) + Xoá hiện khi rê chuột (cảm ứng: bấm ⋯). Gộp và xoá có xác nhận. Chân hộp:
"Thêm chủ đề · còn N chỗ" với 7 ô màu (mặc định màu chưa dùng), tên, định nghĩa. Đủ 8 thì đổi thành lời nhắc gộp bớt.
Chưa có chủ đề nào → "Dùng bộ 7 chủ đề gợi ý".

### 4.8. Phím tắt

`/` tìm · `N` bài mới (ở Sổ lệnh: thêm lệnh) · `V` chọn nhiều · `J`/`K` di chuyển · `Enter` mở · `E` sửa · `F` đọc tập trung · `Backspace` xoá · `⌘Z` hoàn tác xoá
(không chạy khi đang gõ) · `G` rồi `T`/`L`/`G`/`C`/`Q`/`S` = Tổng quan / Danh sách / Sơ đồ / Canvas / Gallery / Sổ lệnh · `?` bảng phím
tắt · `Esc` lùi từng lớp (Sơ đồ, Canvas, Thùng rác → Tổng quan; Tiếp lửa: đóng cột đọc, lần nữa → Tổng quan) ·
Tổng quan: `1`–`8` xếp bài vào chủ đề, `→` để sau. Ở Tiếp lửa chỉ có `N` (bài mới); `J`/`K`, `E`, `V`, `Backspace` không chạy.
Phím tắt trang không chạy khi đang mở hộp thoại.

### 4.9. Xoá, hoàn tác và Thùng rác (`KBTrashView`)

- **Xoá** (trang đọc, rê chuột ở Danh sách, `Backspace`, chọn nhiều, cột đọc Tiếp lửa) = bỏ vào Thùng rác, không hỏi vì lấy lại được.
  Toast "Hoàn tác" hoặc `⌘Z` trả bài về nguyên vẹn (cùng id, thẻ, ghi chú, liên kết task, ngày tạo).
- **Thùng rác** (cột trái / viên chủ đề trên điện thoại, chỉ hiện khi có bài): đầu trang "Thùng rác · N bài" + **Dọn sạch**;
  mỗi dòng loại · tên miền · "Xoá <ngày>" · tiêu đề · **Khôi phục** · thùng rác đỏ (Xoá vĩnh viễn). Không mở đọc được —
  muốn đọc thì Khôi phục. Xoá vĩnh viễn / Dọn sạch có xác nhận; ghi chú, thẻ gắn, liên kết task đi theo (cascade).
- Bài trong Thùng rác không hiện ở bất cứ đâu khác (danh sách, tìm, Tổng quan, Sơ đồ, `[[ ]]`, podcast ngẫu nhiên).

### 4.10. Điện thoại

**Điện thoại (≤768px, đã đăng nhập)** — như Finance: thanh Life Hub + tab đáy chung của app ẩn ở `/collect`
(`body.in-knowledge-workspace` do `CollectPage` gắn; `Navbar` không vẽ hai thanh đó). `KBSidebar` (`isMobile`) vẽ:
- **Hàng trên trong suốt** (trời hiện phía sau): ô tìm · **viên chủ đề** (`KBTopicSelect`: Tất cả bài / Chưa xếp / từng chủ đề /
  Tiếp lửa / Thùng rác; chọn chủ đề ở Tổng quan / Tiếp lửa thì sang Danh sách) · nút **＋** Viết bài mới.
- **Tab đáy riêng**: Home (về Life Hub, nơi có đổi sáng / tối, tài khoản) · Tổng quan · Danh sách · Gallery · Sơ đồ · Canvas.
- Trang đọc / soạn: không có hai thanh này (thanh của trang đọc có nút về). Chưa đăng nhập: giữ thanh chung để còn nút đăng nhập.
- Nút tròn QuickCapture ẩn ở `/collect` (đã có Viết bài mới; trên điện thoại sẽ đè tab đáy).

**769–860px** (máy tính bảng hẹp, còn sidebar của app): cột trái thành thanh trên — ô tìm + Viết bài mới,
rồi hai hàng viên cuộn ngang (kiểu xem, chủ đề). Tổng quan, Xếp nhanh, hai khối cuối xuống một cột; dưới 1000px trang đọc
đưa cột phải xuống dưới, Sơ đồ đưa cột phải xuống dưới.

### 4.11. Sổ lệnh (`KBSnippetsView`)

Nơi cất lệnh / đoạn code ngắn ("muốn làm A thì chạy lệnh này"): một trang, gõ tìm, bấm Copy. Không phải bài viết — bảng
riêng `snippets`, không chủ đề, không thẻ, không `[[ ]]`.

- **Vào:** kiểu xem thứ 6 ở cột trái (`G` `S`); tab "Lệnh" trên điện thoại. Chọn chủ đề ở cột trái thì sang Danh sách.
- **Một lệnh:** tên theo việc cần làm (bắt buộc) · lệnh (bắt buộc, giữ thụt lề) · nhóm · công cụ (viết thường) · ghi chú
  (nhiều dòng, giữ xuống dòng khi hiện — vd liệt kê chỗ cần sửa) · cảnh báo. Giải thích từng dòng của lệnh thì viết comment
  ngay trong code (`REM`, `#`, `'`), không có UI chú thích riêng. Nhóm và công cụ là **chữ tự do** có gợi ý (`<datalist>` các giá trị đã dùng): gõ tên mới là có nhóm mới, không
  có màn quản lý nhóm. Đổi tên nhóm = sửa từng lệnh.
- **Hàng gọn** (~48px): ⚠ nếu có cảnh báo · tên · dòng đầu của lệnh (mono, cắt bớt, "+N dòng") · nhóm (khi tìm / Hay dùng) ·
  công cụ · **Copy** (đổi thành "Đã copy" 1,2 giây; copy hỏng → toast). Bấm hàng mở tại chỗ: cả lệnh (cuộn khi quá 420px),
  ghi chú, cảnh báo đỏ, Sửa (form tại chỗ) và Xoá (hỏi xác nhận, xoá hẳn).
- **Không tìm:** đầu trang "Sổ lệnh · N lệnh" + chip công cụ (đếm trên cả sổ, nên chip không nhảy) · **Hay dùng** (5 lệnh
  `copy_count` cao nhất, ẩn khi lọc công cụ) · các nhóm theo tên, "Chưa xếp" cuối, bấm tiêu đề để thu gọn (nhớ ở
  `vl_kb_snippet_closed`). **Đang tìm** (ô tìm của cột trái, placeholder đổi sang "Tìm lệnh…"): kết quả phẳng kèm tên nhóm.
- **Thêm:** nút ＋ của cột trái / thanh trên điện thoại (đổi chữ thành "Thêm lệnh") hoặc `N` mở form trên đầu trang; điền sẵn
  nhóm + công cụ của lệnh vừa lưu (hoặc công cụ đang lọc). `Ctrl+Enter` lưu, `Esc` đóng. Rời Sổ lệnh thì form đóng.
- Phím của bài (`J`/`K`, `E`, `V`, `⌫`, `Enter`) không chạy ở Sổ lệnh. `Esc` về Tổng quan.
- **Dữ liệu:** `useSnippets` tải một lần khi mở Sổ lệnh (không chờ bài Knowledge). Sửa / xoá optimistic, lỗi thì trả lại;
  mỗi lần Copy tăng `copy_count` (lỗi chỉ trả số cũ). Logic thuần `snippetUtils.js` (`cleanSnippet`, `filterSnippets`,
  `groupSnippets`, `topSnippets`, `countTools`), test `src/__tests__/core/snippetUtils.test.js`.
- Migration `20261108000000_knowledge_snippets_v6_36_0.sql` (user tự chạy).

### 4.12. Tiếp lửa (`KBFireView`)

Góc riêng cho **lời nhắc**: câu ngắn truyền cảm hứng, không đáng thành bài. Lời nhắc = bài kiểu Trích dẫn (`type = 'quote'`),
**mỗi lời nhắc một bài / một file `.md`** (`title` = câu chính, `type: quote`, `tags` tâm trạng, `audio` link Drive nếu có).
Không đổi database. Trình đọc Tủ sách cũng tạo lời nhắc (bôi đen → Lưu trích dẫn, FEATURES §4b): `title` = đoạn chọn,
thân bài = nguồn `— *Tên sách* · tác giả · chương`, chưa thẻ / chủ đề / audio (`bookUtils.js:bookQuote`, ghi qua `useCollections.addItem`),
kèm `book_id` nên cũng hiện ở mục Ghi chép của trang sách.

- **Tâm trạng** = 4 thẻ cố định (`MOODS`): `bo-cuoc` Khi muốn bỏ cuộc · `tri-hoan` Khi lười & trì hoãn · `tu-ti` Khi tự ti ·
  `lac-loi` Khi lạc lối. Khớp tên thẻ như importer ghi (bỏ `#`, không phân biệt hoa thường; `itemMoods`). Thẻ khác vẫn giữ,
  chỉ không thành chip.
- **Tường:** "Tiếp lửa" · hàng chip Tất cả N / từng tâm trạng N (đếm trên mọi lời nhắc, không theo ô tìm;
  tâm trạng 0 lời nhắc ẩn, trừ chip đang chọn; không lời nhắc nào có tâm trạng thì không có hàng chip) · lưới thẻ mới trước:
  câu chính tối đa 3 dòng, 2 dòng đầu thân bài, "Nghe" (có audio, `hasAudio`) / "Chỉ chữ", "N phút đọc" (`readTime`).
  Lưới 3 → 2 → 1 cột theo bề rộng tường (container query). Ô tìm của cột trái lọc lời nhắc (`filterArticles`).
- **Cột đọc** (bấm thẻ; 432px bên phải, tường tự bớt cột): tâm trạng · vị trí `k / N` · Sửa (trình soạn) · Xoá (Thùng rác,
  có Hoàn tác) · Đóng (`Esc`) · câu chính · audio (`MediaPreview`, không tiêu đề) · thân bài cuộn riêng
  (Markdown hoặc Visual) · chân ghim: **Câu sau**.
- **Phát:** cùng `MediaPreview` với trang đọc: link Drive → khung Drive khi server không stream được, trình phát của app khi
  stream được; file âm thanh trực tiếp → trình phát của app. Không tự phát, không tự chuyển câu (khung Drive không báo lúc
  hết bài). **Câu sau** theo thứ tự trên tường, hết thì quay lại đầu (`nextInLoop`). Đổi câu / đóng cột đọc / rời trang là dừng.
- **Trạng thái** `fire = { id, mood }` ở `CollectPage`: Sửa / huỷ sửa về lại đúng lời nhắc + tâm trạng;
  vào từ cột trái là tường mới. Không lưu gì vào máy.
- **Điện thoại:** một cột, chip tâm trạng cao 44px cuộn ngang; bấm thẻ mở trang đọc che cả màn hình (trên cả hàng trên và
  tab đáy), nút play 52px, không thanh âm lượng, nút Câu sau cao 48px ghim đáy.
- **Lời nhắc chỉ ở đây và dải "Một câu cho hôm nay"** (Tổng quan): không vào Tổng quan / Danh sách / Gallery / Sơ đồ /
  Canvas, hàng thẻ, số "N bài", `[[ ]]` gợi ý. Vẫn vào Thùng rác như bài thường; tìm thấy khi nhập trùng tiêu đề.
- Trống: "Chưa có lời nhắc nào" + Nhập .md / Viết bài mới.

---

## 5. Tìm lại và gợi lại

### 5.1. Tìm kiếm (`filterArticles`)

Không cần dấu ("tam ly" ra "Tâm lý"), nhiều từ cùng lúc (mọi từ phải khớp), trên tiêu đề, chữ của bài (`body_text`,
không phải JSON thô), link, tên chủ đề, tên thẻ, nội dung ghi chú. `#tên` lọc theo thẻ. Hàm còn hỗ trợ lọc loại /
thời gian (`kind`, `time`) và `linked` (Set id bài có liên kết `[[ ]]`). Danh sách dùng `linked`; `kind`, `time` UI chưa dùng.

Cách tìm (v6.49.6), hàng **Tìm trong** trên toolbar Danh sách, chỉ hiện khi đang gõ chữ tìm (không hiện với `#thẻ`):

- `searchIn`: `all` (mọi trường trên) · `title` · `body` (`itemPlainText`, không gồm ghi chú) · `source` (`url`).
- `match`: `fuzzy` (mặc định, như trên: mọi từ, bỏ dấu) · `exact` (đúng cụm, giữ dấu, không phân biệt hoa thường, gộp
  khoảng trắng / xuống dòng; không khớp vắt qua hai trường).
- `#tên` bỏ qua cả hai. Lưu `localStorage` `vl_kb_search` (`CollectPage`). Gallery dùng chung kết quả nên theo cùng
  lựa chọn; Tiếp lửa (`KBFireView`) vẫn tìm Tất cả + Gần đúng.

### 5.2. Xung quanh (`findNeighbors`)

Ba nhóm, không bài nào lặp: **Cùng chủ đề** (mới trước) · **Cùng nguồn** (`sourceKey`: chủ repo GitHub, trang / nhóm
Facebook, tên miền; YouTube không tính) · gạch đứt · **Lưu gần thời điểm** (±7 ngày, khác chủ đề, chú thích "có thể khác chủ đề").

### 5.3. Gợi ý chủ đề (`suggestTopic`)

Cùng nguồn đã xếp ≥ 2 lần (≥ 50%) → cùng loại dồn về một chủ đề (≥ 3 bài, ≥ 60%; bỏ qua Ghi chú / Bài viết) → tên chủ
đề (phần tách bởi `&`, ≥ 4 ký tự) xuất hiện trong tiêu đề / nội dung và khớp đúng một chủ đề → không gợi ý. Chỉ gợi ý,
không tự xếp.

### 5.4. Gặp lại hôm nay và Mở gần đây

- `pickResurface`: bài > 30 ngày không có link hoặc có ghi chú; chọn theo hash ngày nên cả ngày ra cùng 3 bài. `pickOfDay`
  (câu hôm nay của Tiếp lửa) dùng chung thứ tự hash ngày đó.
- `pushRecent`: tối đa 10 id, lưu `localStorage` `vl_kb_recent` (tiện ích trên máy, đọc / ghi trong try/catch).

---

## 6. Media

`getMediaType(url)` (`mediaUtils.js`), dừng ở điều kiện khớp đầu tiên:

| Kết quả | Điều kiện | Hiển thị |
|---|---|---|
| `youtube` | `watch?v=`, `youtu.be/`, `/embed/`, `/shorts/` | iframe `youtube-nocookie.com` |
| `drive` | link Google Drive | mặc định trình phát audio qua `/api/stream`; có `#video` → iframe Drive |
| `audio` | `#audio` / `#podcast`, `type=audio`, `mime=audio/*`, đuôi âm thanh | `CustomAudioPlayer` |
| `video` | `#video`, `type=video`, `mime=video/*`, đuôi video | `<video>` |
| `link` | còn lại | không nhúng |

- Hậu tố `#audio` / `#video` được lưu thẳng vào URL.
- `/api/stream?id=` chỉ phục vụ file trong thư mục Drive của app, có rate limit, hỗ trợ `Range`.
- `/api/upload` cần JWT Supabase, giới hạn 4 MB, upload lên Google Drive; dùng khi dán / thả ảnh vào Visual editor hoặc nút upload trong `UrlInputPopover`.

## 7. Ghi chú cá nhân

`useCollectionNotes`: thêm / sửa / xoá ghi chú của một bài (optimistic), sắp theo `created_at`. Ở trang đọc: sửa tại
chỗ, `Ctrl+Enter` lưu, `Esc` huỷ. Bỏ bài vào Thùng rác thì ghi chú vẫn còn; xoá vĩnh viễn thì ghi chú bị xoá theo (cascade).
Bài có ghi chú có thể hiện ở "Gặp lại hôm nay".

## 8. Thẻ

`useTags` dùng chung cho Finance, Knowledge, Tasks (junction riêng mỗi module). Hàng lọc ở Danh sách chỉ hiện thẻ bài
Knowledge đang dùng; hộp quản lý thẻ (`KBTagModal`) làm việc trên mọi thẻ của user, như ở Cài đặt.

## 9. Liên kết module khác

| Module | Cơ chế |
|---|---|
| Tasks → Knowledge | Mục "Bài viết" trong ngăn chi tiết việc (`TaskDetailDrawer`): `LinkPicker` gắn / bỏ bài (junction `task_collections` qua `useUserTasks.linkCollection` / `unlinkCollection`, ghi activity log), gợi ý `suggestByTitle`; icon theo `KIND_META`. "Viết bài mới cho việc này" → `/collect` với `state.newArticleForTask`, lưu xong tự gắn. Bấm thẻ bài → `state.openArticleId` |
| Knowledge hiển thị task | Cột phải trang đọc "Nhiệm vụ liên kết": trạng thái + hạn, bấm → `/tasks` với `state.openTaskId` (mở ngăn việc). "Gắn vào việc" (cùng `LinkPicker`), "Tạo việc từ bài này". Gắn / bỏ ở đây vá `_linkedTaskIds` tại chỗ (`useCollections.setLinkedTask`). Số nhiệm vụ ở dòng bài |
| Trang chủ | `useCollections.fetchStats` đếm bài |
| Podcast nổi | `useRandomPodcast` bốc ngẫu nhiên bài có link âm thanh (`contentKind` = `audio`, gồm link Drive không có `#video`), trừ Thùng rác |
| Cài đặt | Quản lý thẻ |

Knowledge không tạo task; nối bài với task làm từ phía Tasks.

## 10. Logic thuần và test

`src/utils/kbDeriveUtils.js`, test `src/__tests__/core/kbDeriveUtils.test.js` (trong `npm test`):
wiki link (`parseWikiLinks`, `findBacklinks`, `getOutboundLinks`, `extractContext`), `deriveGraph`, `filterArticles`, `groupArticles`
(nhóm theo tháng / chủ đề / không, giữ thứ tự danh sách),
`normalizeVi`, `itemPlainText`, `ageDays`, `KIND_META`, `contentKind`, `sourceKey`, `guessTitle`,
`quickSortQueue`, `findNeighbors`, `suggestTopic`, `pickResurface`, `pushRecent`, `readTime`, `markdownToPlainText`,
Tiếp lửa (`MOODS`, `itemMoods`, `hasAudio`, `pickOfDay`, `nextInLoop`),
`extractHeadings`, `isTiptapBody`, `tiptapToPlainText`, `isThemeBreakingColor` + `migrateTiptapDoc` (gỡ màu chữ inline
xám / đen / trắng / quá tối / quá sáng khi nạp bài Visual, đổi `audioBlock` → `mediaBlock`; `TiptapEditor` và
`TiptapReadOnly` cùng gọi).
`src/utils/kbImportUtils.js`, test `src/__tests__/core/kbImportUtils.test.js` (trong `npm test`): parse YAML front matter (`parseFrontMatter`, `parseMarkdownImport`), chuẩn hoá khớp chủ đề (`normalizeMatchKey`, `matchTopicByName`), chuẩn bị danh sách xem trước và phát hiện trùng tiêu đề (`prepareImportItems`), phần ghi khi "Cập nhật bài trùng" (`duplicateUpdate`), tab Gắn link hàng loạt (`toSlugKey`, `parseBulkLinkRows`, `matchBulkLinksToArticles`), tab Sao lưu `.zip` (`articleToMarkdown`, `buildKnowledgeBackupEntries`, `buildStoreZipBytes`; file zip tạo ngay trong trình duyệt).

Contract test thẻ / ghi chú: `src/__tests__/core/tagsAndKnowledgeContract.test.js`. Code gọi Supabase / React test tay.

## 11. Quyết định thiết kế

| Ý | Kết luận | Lý do |
|---|---|---|
| Gỡ giao diện cũ, làm lại | Không — nâng cấp tại chỗ | Chức năng cũ vẫn dùng tốt, chỉ thiếu |
| 7 loại phân loại | Thay bằng Chủ đề | 7 loại trộn chủ đề / định dạng / mục đích nên khó chọn |
| Trục "Muốn học / Tra cứu" | Không làm | Bắt đoán trước, thấy bị xé nhỏ |
| Trạng thái đọc (Đọc xong, Đọc dở, Tiến độ 5 bước) | **Đã làm rồi bỏ (2026-10-25)** | Knowledge để xem và đọc, không cần thao tác quy trình |
| Nút tạo task từ bài ("Thực hành") | **Bỏ (2026-10-25)** | Như trên; nối bài với task từ phía Tasks |
| Lưu trữ | **Bỏ (2026-10-25)**, rồi làm lại thành **Thùng rác (2026-10-28)**: Xoá = bỏ vào thùng rác, xoá vĩnh viễn ở đó | Xoá thật + "Hoàn tác" chèn lại bài mới làm mất ghi chú, thẻ, liên kết task, ngày tạo |
| "Ghi chú của tôi" (bài không link + bài có ghi chú) | **Bỏ (2026-10-28)** | Không phân biệt được bài tự viết với bài copy dán không kèm link |
| Hộp "Cất vào" nhanh, share từ app khác, thư viện ngoài, upload mới | Không làm | Tự copy link / chữ là đủ; Supabase bản free |
| Màn "Inbox" riêng | Không làm | Inbox đã gộp vào Tasks; thay bằng Xếp nhanh |
| Tách module con theo loại (GitHub, Video…) | Không làm | Nhân bản câu hỏi "bỏ vào đâu" |
| Trang tổng hợp tự viết (hub) | Để sau | Phải tự nối từng nguồn |
| Giao diện | **v6.33.0: "Cực quang"** (bản thiết kế "Kiến Thức Redesign" 1a/2a; Danh sách 4a, Quản lý chủ đề 4b). Thay "Thư phòng" vàng đồng | Cùng bầu trời với Nhiệm vụ; liên kết giữa bài thành "chòm sao" |
| Nền trời Knowledge | `SkyBackground calm`: sao, cực quang, sao băng; không vật bay, không bụi sao theo chuột | Trang để đọc, nền không được giành chú ý |
| Ô "Lọc trong mục này" thứ hai của bản thiết kế | Không làm | Đã có ô tìm ở cột trái |
| Bộ lọc tiến độ của bản thiết kế | Bỏ, không thay bằng gì | Không có trạng thái đọc (xem trên). Từng thử lọc **Loại** thay vào, bỏ vì gần như không tách được gì và trùng vai Chủ đề |
| Bề rộng Danh sách / Tổng quan / Gallery | Chung `max-width: 1280px` (bằng Gallery cũ, rộng nhất) + lề, `.kb-content` `scrollbar-gutter: stable` | Đổi kiểu xem hoặc lọc ra danh sách ngắn không làm nội dung co giãn, dịch ngang |
| Bộ chủ đề khởi đầu | Chỉ định nghĩa trong SQL | Một nguồn sự thật cho migration và user mới |
| Câu ngắn truyền cảm hứng (lời nhắc) | **v6.42.0:** bài Trích dẫn, mỗi câu một bài / một file `.md`, xem ở góc Tiếp lửa, không lẫn vào thư viện; không bảng mới | Gộp nhiều câu một bài thì không lọc / phát / chuyển từng câu được; để chung thư viện thì loãng danh sách |

## 12. Nợ đã biết

| # | Vấn đề |
|---|---|
| 1 | Chọn nhiều chưa gắn thẻ hàng loạt (nút "Gắn thẻ" cũ chỉ mở hộp quản lý thẻ nên đã bỏ) |
| 2 | `KBLinkModal`, `KBTagModal` gọi setState trong effect khi mở (cảnh báo lint) |
| 3 | Thùng rác tính chung giới hạn 500 bài của `useCollections`; không tự dọn sau N ngày |
| 4 | Kiểu xem / bài đang đọc không có URL riêng: F5 về Tổng quan, Back rời trang |
| 5 | `useRandomPodcast` không lọc `user_id`, dựa hoàn toàn vào RLS |
| 6 | `collection_notes.sort_order` có trong schema nhưng không dùng |
| 7 | Mở bài từ Tổng quan / Xung quanh khi bài không nằm trong danh sách đang lọc thì ↑ ↓ đi theo danh sách lọc |
| 8 | `J`/`K` vẫn đi qua bài trong nhóm đang thu gọn |

## 13. Để sau

- Thu gọn `type` còn `note/quote`, bỏ `'inbox'` khỏi CHECK, đổi `DEFAULT 'inbox'` → `'note'` (có bảng sao lưu).
- Dọn cột `status` (giờ chỉ còn `read` + `archived` = Thùng rác; `unread` là dữ liệu cũ).
- Nhóm nhỏ trong chủ đề khi một chủ đề > ~15 bài (dùng lại `tags`).
- Lọc thời gian cho ô tìm (logic đã có trong `filterArticles`).
- Trang tổng hợp tự viết; lấy tiêu đề / ảnh thật qua API.
- Tiếp lửa: "Giữ lại", thời lượng audio trên thẻ, "Nghe 3 câu", trình phát chung toàn app (nghe tiếp khi rời trang),
  nhớ chip tâm trạng.

## 14. Checklist test tay

Cần đăng nhập.

- [ ] Sổ lệnh (sau khi chạy migration v6.36.0): thêm lệnh bằng ＋ và `N`, `Ctrl+Enter` / `Esc`; lệnh nhiều dòng giữ thụt lề;
  Copy dán ra đúng; copy vài lần → lên Hay dùng; nhóm mới gõ tay hiện thành nhóm, thu gọn nhóm rồi F5 vẫn nhớ; tìm "doi duoi"
  ra lệnh; chip công cụ lọc; Sửa / Xoá; điện thoại: tab "Lệnh", nút Copy chỉ còn icon.

- [ ] Soạn Markdown / Visual, media YouTube / Drive, `[[ ]]`, backlink, Sơ đồ, Canvas, Gallery, chọn nhiều, thẻ, J/K, ⌘Z.
- [ ] Bài mới dán link GitHub, tiêu đề trống → tự `owner/repo`; chọn chủ đề và Kiểu; bỏ trống chủ đề → Chưa xếp.
- [ ] Chủ đề ở cột trái lọc đúng Danh sách / Gallery / Sơ đồ / Canvas; Chưa xếp + Chọn nhiều + Gán chủ đề chuyển cả loạt.
- [ ] Danh sách: Nhóm theo Tháng / Chủ đề / Không, Bộ lọc (liên kết / nhiệm vụ / ghi chú / thời gian lưu), thu gọn nhóm; bật lọc không làm đầu danh sách / nút nhảy; `J`/`K` đi đúng thứ tự đang hiện.
- [ ] Tổng quan: Xếp nhanh chỉ bài 30 ngày, phím `1`–`8`, `→`; thẻ chủ đề mở đúng danh sách; Gặp lại; Mở gần đây.
- [ ] Xoá → bài vào Thùng rác, Hoàn tác / `⌘Z` trả về còn đủ thẻ, ghi chú, liên kết task; Thùng rác: Khôi phục, Xoá vĩnh viễn, Dọn sạch (có xác nhận).
- [ ] Trang đọc: đổi chủ đề bằng select hiện ngay; Xung quanh 3 nhóm không lặp; thêm ghi chú → số ghi chú ở danh sách cập nhật.
- [ ] Quản lý chủ đề: kéo ⋮⋮ đổi thứ tự (cả trên điện thoại), ↑ ↓ khi tay cầm được chọn; đổi tên / màu; chủ đề thứ 9 bị chặn; gộp chuyển hết bài; xoá → bài về Chưa xếp.
- [ ] Trang đọc: `F` ẩn / hiện cột phải; "+ Gán chủ đề" mở select. Sơ đồ: bấm sao không làm cả bầu trời chạy lại.
- [ ] Gõ "tam ly" ra bài Tâm lý; `#thẻ` vẫn chạy; hàng thẻ không có thẻ Finance / Tasks.
- [ ] Điện thoại và chế độ sáng: phần mới đọc rõ, không tràn.
- [ ] Nhập hàng loạt `.md`: bấm "Nhập .md" ở cột trái, kéo thả nhiều file `.md` (có YAML `title, topic, tags, url, audio, note, type`); bài trùng tiêu đề tự bỏ tick kèm nhãn "Đã có" (tick tay vẫn tạo mới được); topic không khớp về "Chưa xếp" và đổi lại được ngay; nhập xong hiện đủ bài, thẻ, ghi chú và nối `[[ ]]` trên Sơ đồ sao.
- [ ] Trang đọc: `[[Tên bài]]` nằm trong danh sách (`- [[...]]`), blockquote hoặc đi kèm `**in đậm**` bấm nhảy bài được.
- [ ] Podcast nổi phát bài có link âm thanh (mp3, Drive audio), không bốc bài video / bài không link.
- [ ] Tiếp lửa: nhập vài `.md` `type: quote` có thẻ `bo-cuoc` / `tu-ti` + link Drive audio. Lời nhắc không còn ở Tổng quan / Danh sách / Gallery / Sơ đồ, "N bài" không đếm chúng; cột trái "Tiếp lửa · N" mở tường; chip tâm trạng lọc đúng, ô tìm lọc được.
- [ ] Tiếp lửa: bấm thẻ → cột đọc, tường bớt cột; audio Drive hiện khung Drive, bấm phát nghe được; "Câu sau" đổi đúng audio; Đóng / `Esc` dừng tiếng; `Esc` lần nữa về Tổng quan.
- [ ] Tiếp lửa: Sửa → lưu (hoặc huỷ) về lại đúng lời nhắc; Xoá → Hoàn tác trả về; tắt Trích dẫn khi sửa → thành bài thường, mở trang đọc.
- [ ] Tủ sách → Tiếp lửa: bôi đen một đoạn trong trình đọc (Lật trang, Cuộn dọc, điện thoại), bấm "Lưu trích dẫn" → Tiếp lửa có lời nhắc mới: câu chính là đoạn chọn trên một dòng, dưới là "— Tên sách · tác giả · chương".
- [ ] Tổng quan: dải "Một câu cho hôm nay" cùng một câu cả ngày; Nghe → sang Tiếp lửa mở đúng câu; Vào Tiếp lửa → tường.
- [ ] Nhập lại file trùng có `audio: ten-file.mp3` với "Cập nhật bài trùng": nội dung đổi, link Drive audio đang có còn nguyên, chủ đề không mất, thẻ mới được thêm.
- [ ] Điện thoại: Tiếp lửa trong viên chủ đề; trang đọc che cả màn hình, nút Câu sau ở đáy bấm dễ; chế độ sáng đọc rõ.
