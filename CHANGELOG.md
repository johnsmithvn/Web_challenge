# CHANGELOG

## v6.50.0 — 2027-01-02

### Changed
- **Module Chốn đổi tên thành Places.** Menu, tiêu đề, icon (ghim bản đồ thay đèn lồng) và mọi chữ bên trong: "chốn" → "chỗ",
  "Thắp đèn" → "Đánh dấu đã đến" (nút dấu tích), "đèn chưa thắp" → "chưa đến chỗ nào".
  - Route `/chon…` → `/places…` (link cũ tự chuyển, giữ cả query vì app đã cài còn chia sẻ vào `/chon?share=1`);
    `manifest.json` `share_target` trỏ `/places`.
  - Code: `components/chon/` → `components/places/`, `ChonPage` → `PlacesPage`, `ChonLightSheet` → `PlaceVisitSheet`,
    `ChonTripView` → `TripView`…, `lightPlace` → `visitPlace`; `chon.css` → `places.css`, `.chon-*` / `--chon-*` →
    `.places-*` / `--places-*` (`--chon-lamp` → `--places-accent`). Bỏ icon `lantern`.
  - **Database (`20270102000000_places_rename_text_v6_50_0.sql`, cần chạy tay):** `light_place` ghi chú giao dịch
    "Places · <tên>" thay "Chốn · <tên>". Tên bảng và tên hàm giữ nguyên; giao dịch cũ giữ ghi chú cũ.
- **Places — trang chuyến đi bám bản vẽ 2E:** mỗi lựa chọn tour là một thẻ dọc tách rời, tên và giá chữ Spectral lớn, Gồm ✓ /
  Chưa gồm ✕, Ưu ⊕ / Nhược ⊖, nút Chốt rộng hết thẻ; dòng "Lần trước ở…" có link **Xem chuyến cũ**.

## v6.49.10 — 2027-01-02

### Fixed
- **Chốn — 13 lỗi sau khi soát theo Web Interface Guidelines:**
  - Form (`ChonSheet.jsx`): đang nhập dở mà bấm nền mờ / Esc / nút đóng thì hỏi "Bỏ phần đang nhập?" (prop `draft`); lỗi khi
    lưu hiện ngay trên nút ở chân (prop `error`) thay vì cuối form; Tab không chạy ra trang phía sau.
  - Esc khi mở lịch hoặc ô dán link chỉ đóng lịch / ô đó (`DatePickerPopover.jsx`, `UrlInputPopover.jsx` dùng chung, nên form
    Nhiệm vụ và trình soạn thảo cũng vậy); hộp Hẹn ngày đóng được bằng Esc.
  - Xoá lựa chọn tour phải xác nhận. Khôi phục từ thùng rác bị lỗi thì báo. Tải chuyến đi lỗi thì hiện lỗi + Tải lại, không
    còn báo "Chưa có chuyến đi nào"; tải chốn lỗi cũng không còn báo "Không thấy chốn này".
  - Ngày lưu / ngày giới thiệu theo giờ máy (`placeLogic.ddmm`): trước đây cắt thẳng mốc UTC nên lưu trước 7 giờ sáng lùi
    một ngày.
  - Ô tìm ẩn ở Chuyến đi / Thùng rác (trước đây gõ vào không lọc gì). Món, mục tour, tên khu vực dài không tràn ngang.
    Ô tích, ô Lời giới thiệu, Ai giới thiệu có dấu hiệu khi đang chọn. Enter mở được ghim lẻ trên bản đồ.

## v6.49.9 — 2027-01-01

### Fixed
- **Chốn — nền bản đồ chỉ còn chữ "API KEY REQUIRED"** (`ChonMap.jsx`): từ 25/09/2026 CARTO chỉ vẽ ô bản đồ khi có key. Thiếu
  hoặc sai key vẫn trả mã 200 kèm ô trắng in chữ, nên lần đổi sang CARTO (22/12) kiểm mã 200 mà không phát hiện. Địa chỉ ô
  nay kèm key miễn phí đọc từ biến mới `VITE_CARTO_KEY` (thêm vào `.env.local` và Vercel, xem `.env.local.example`). Kiểu
  bản đồ và bộ lọc màu tối / sáng giữ nguyên.

## v6.49.8 — 2026-12-27

### Fixed
- **Tủ sách — dạng danh sách tràn khỏi màn hình điện thoại** (`src/styles/books.css` `.bk-rows`): cột lưới mặc định nở theo
  dòng tác giả · dịch giả dài nhất (chữ không xuống dòng), kéo cả trang rộng ra, nền chỉ phủ nửa màn hình. Cột giờ là
  `minmax(0, 1fr)`, chữ dài cắt bằng "…". Bỏ cột bên phải của sách chưa đọc (`BookLibrary.jsx` `BookRow`): nó chỉ lặp lại tên
  tác giả đã có ở dòng dưới tên sách.

## v6.49.7 — 2026-12-26

### Added
- **Tủ sách — chia chương bằng tay cho sách tách sai** (`scripts/books/extract.js` `setChapters`): `books-meta.json` nhận
  thêm `"chapters": [{ "at", "title" | "titles", "drop", "above", "last" }]`. Mỗi chương mở ở đoạn khớp `at` (tìm lần lượt),
  `titles` cho nhiều chương cùng mẫu, `drop` bỏ cả một đoạn (mục lục in sẵn, bìa sau), `above` bỏ khối tên chương in sẵn
  ngay trên đoạn mở, `last` lấy lần khớp cuối. Dùng cho 38 lá thư Rockefeller (sách scan): trước đây cả 38 lá dồn vào
  "Phần 2", bìa sau OCR hỏng thành "Phần 3", mục lục in sẵn thành "Mở đầu". Giờ có Lời giới thiệu, Cuộc đời John D.
  Rockefeller và 38 chương "Lá thư thứ …", tên lấy theo mục lục và trang đầu mỗi lá, đã sửa lỗi OCR. Bỏ khoảng 1.500 chữ
  rác: tên chương OCR hỏng, số trang, mục lục, bìa sau.

### Fixed
- **Tủ sách — chữ bị cắt đôi khi tách PDF** (`scripts/books/extract.js` `joinsSyllable`): PDF của Nuôi con cắt nhiều chữ
  thành hai mẩu font, ở giữa chèn một khoảng trắng giả rộng, nên bản tách ra hơn 6.200 chữ kiểu "h ơi", "vi ệc", "M ẹ".
  Giờ mẩu mở bằng nguyên âm có dấu được nối vào chữ trước khi mẩu trước chỉ là phụ âm đầu đứng riêng, hoặc khi khe là
  khoảng trắng giả (rộng hơn 1,8 lần khoảng trắng hẹp nhất cùng font trong cuốn) và chữ trước chưa có thanh, kết bằng
  i/o/u/y/ư. Nuôi con còn vài chữ lỗi do bản PDF in sai dấu. Tách lại 28 cuốn có lớp chữ bằng cả bản cũ lẫn bản mới để so:
  ngoài Nuôi con chỉ đổi một chữ vốn đã sai chính tả trong Nhà đầu tư thông minh. Chưa chạy lại 6 cuốn sách scan.

## v6.49.6 — 2026-12-26

### Added
- **Knowledge — chọn cách tìm** (`kbDeriveUtils.filterArticles`: `searchIn`, `match`): đang gõ tìm thì Danh sách có
  hàng **Tìm trong** Tất cả / Tiêu đề / Nội dung / Nguồn (link) và **Gần đúng** / **Chính xác**. Gần đúng như cũ (mọi
  từ, bỏ dấu, ở bất kỳ đâu); Chính xác chỉ khớp đúng cụm đã gõ, giữ dấu ("bộ não" khác "bỏ nào"), không phân biệt hoa
  thường, gộp khoảng trắng / xuống dòng, không khớp vắt qua hai trường. Trước đây gõ một cụm dài ra mọi bài có đủ các
  từ rải rác ở tiêu đề lẫn nội dung. `#thẻ` vẫn tìm theo tên thẻ, không hiện hàng này. Máy nhớ lựa chọn
  (`localStorage` `vl_kb_search`); Gallery theo cùng lựa chọn, Tiếp lửa vẫn tìm Tất cả + Gần đúng.
- **Tủ sách — Nhập review thêm Ghi chép từ `notes:`** (`bookUtils.parseReview` trả `notes`, `BookNotes` `ref.addNotes`):
  file review kiểu Knowledge có `notes:` (hoặc `note:`) thì mỗi câu thành một ghi chép của cuốn, đúng thứ tự trong
  file; câu đã có trong Ghi chép thì bỏ qua (Thay review bằng cùng file không nhân đôi). Trước đây `notes:` bị bỏ khi
  nhập review. Đọc front matter dùng chung `kbImportUtils.normalizeNotes` với Nhập .md của Knowledge.

### Changed
- **Knowledge — hàng thẻ đầu Danh sách thu gọn** (`KBListView` `TopicHeader`): chỉ hiện 10 thẻ nhiều bài nhất (đếm
  theo phạm vi, nên lọc không làm thứ tự nhảy) + thẻ đang bật, nút **+N thẻ** mở hết / **Thu gọn**. Trước đây hiện
  mọi thẻ theo ABC, kho ~40 thẻ chiếm 4 dòng.

## v6.49.5 — 2026-12-24

### Changed
- **Tủ sách — Thêm sách với cuốn đã có giờ thay nội dung** (`BookImportModal`): file của cuốn đã có trong tủ (cùng tên
  và tác giả) mà có chương thì thay hết chương bằng bản trong file, như "Ghi đè nội dung" ở trang sách
  (`replaceBookContent`: chỗ đang đọc và Đã đọc về lại đầu sách; review, ghi chép, trích dẫn giữ nguyên). Trước đây chỉ
  cập nhật thông tin và bìa, nên sách tách lại bằng `npm run book:extract` không vào được app. Từng cuốn có nhãn "Thay nội
  dung" (cuốn đang chỉ có bìa: "Nạp nội dung"); file không có chương vẫn chỉ cập nhật thông tin và bìa. Bỏ `fillBook`
  (cuốn 0 chương cũng đi đường này).

### Fixed
- **Tủ sách — mục lục cũ sau khi thay nội dung:** trang sách và trình đọc nhớ mục lục theo cuốn (`BooksPage` `tocCache`)
  nên sau "Ghi đè nội dung" vẫn hiện mục lục cũ tới khi tải lại trang. Giờ thay nội dung (cả từ Thêm sách) bỏ mục lục đã
  nhớ của cuốn đó, trang sách tải mục lục mới ngay.

## v6.49.4 — 2026-12-24

### Added
- **Tủ sách — Tải review (`bookUtils.reviewMarkdown`):** nút **Tải review** cạnh Thay/Xoá review (hiện khi đã có
  review), tải về file `.md` (dòng `audio:` nếu có + nội dung) y hệt định dạng Nhập review — đọc lại qua
  `parseReview` ra đúng review ban đầu. Dùng để sao lưu review trước khi xoá sách, hoặc chuyển sang cuốn khác.
- **Tủ sách — Ghi đè nội dung (`useBooks.replaceBookContent`):** khối mới trong Quản lý, kéo thả hoặc bấm nút tải
  file `.md` (định dạng như Thêm sách) để thay hết chương của cuốn đang có — xoá chương cũ, nạp chương mới, cập nhật
  thông tin; hỏi xác nhận trước (chỗ đang đọc và Đã đọc về lại đầu sách vì cấu trúc chương có thể khác hẳn). Review,
  ghi chép, trích dẫn (`collections.book_id`) không đụng vì gắn theo cuốn, không theo chương. Lỗi giữa chừng → cuốn
  tạm về 0 chương (không mất review/ghi chép), thử lại được.

## v6.49.3 — 2026-12-24

### Changed
- **Tủ sách — công cụ tách gom chương vào Phần theo trang "PHẦN …" in sẵn** (`npm run book:extract`; sách đã tách phải
  nhập lại): mục lục trong file PDF chỉ có chương phẳng mà sách in nhãn "PHẦN I. …" đầu trang thì công cụ thêm Phần và
  xếp các chương vào trong, mục lục trong app hiện thành nhóm. Mục sau phần cuối không mang nhãn "Chương n" (Hồi kết,
  Phụ lục…) đứng riêng; sách mà mỗi Phần đã là một mục (Muôn kiếp nhân sinh) giữ nguyên. Tư duy nhanh và chậm: 42 mục
  ngang hàng → 5 phần chứa 38 chương, hết dòng tiêu đề lặp "PHẦN I… Chương 1…" ở đầu chương.

### Fixed
- **Tủ sách — mục lục PDF lồng sai cấp** (`npm run book:extract`; sách đã tách phải nhập lại): trong Phần mang nhãn
  "Phần n", mục mang nhãn "Chương n" giờ luôn là chương của Phần đó dù file PDF đặt sai cấp. Nuôi con không phải là
  cuộc chiến: file đặt Chương 7 ngang hàng các Phần và lồng Chương 8–9 vào trong nó, nên Chương 7 hiện như một nhóm;
  giờ Chương 5–9 cùng nằm trong Phần 2, các mục I–IV của Chương 7 là tiêu đề nhỏ. Chương làm nhóm khi không có Phần
  (Vô cùng tàn nhẫn, vô cùng yêu thương: Chương I–V chứa các bài) giữ nguyên.

## v6.49.2 — 2026-12-23

### Fixed
- **Tủ sách — công cụ tách sách bỏ sót chữ** (`npm run book:extract`, chạy trên máy; sách đã tách phải nhập lại):
  - Chữ nghiêng "giả" (PDF xô lệch chữ thường thay cho font nghiêng) bị coi là chữ xoay nên bị bỏ: giờ giữ và in
    nghiêng. Đời ngắn đừng ngủ dài lấy lại các danh sách, đoạn trích; Trí tuệ Do Thái hết mất chữ có dấu trong đoạn
    nghiêng (hết chữ vỡ kiểu "t ắc"); Vô cùng tàn nhẫn, vô cùng yêu thương lấy lại các đoạn trích.
  - Hội thoại "Anh: …" / "Tôi: …" ở đầu sách bị tưởng là trang thông tin sách ("Tác giả: …") và bỏ cả mục
    (Thiên tài bên trái, kẻ điên bên phải mất mục "Vấn đề nhân vật"): trang thông tin giờ chỉ tính tên mục thật
    (Tác giả, Người dịch, Nhà xuất bản…), tỉ lệ tính trên phần trước "Giới thiệu".
  - Mục lục in sẵn không có số trang (khúc dòng chỉ lặp tên mục của sách, nêu từ 3 chương trở lên, bắt đầu ở đầu trang
    hoặc ngay dưới chữ "Mục lục", trong 4 mục đầu hoặc mục cuối) giờ bỏ được cả khi tên dài xuống dòng: hết mục "Mở
    đầu" chỉ có mục lục (48 nguyên tắc chủ chốt của quyền lực, Cổ học tinh hoa), hết mục lục lẫn trong phần đầu sách
    (Đời ngắn đừng ngủ dài, Nếu biết trăm năm là hữu hạn, Thao túng tâm lý) và cuối sách (Nuôi con, Thiên tài, Muôn
    kiếp nhân sinh 2, Đời ngắn đừng ngủ dài). Danh sách tên chương viết ngay trong bài vẫn giữ.
  - Trang "Chú thích" cuối sách bị coi là chú thích chân trang rồi mất (Nếu biết trăm năm là hữu hạn): giờ giữ.
  - Lời giới thiệu, lời tựa nằm dưới "Mục lục" trong mục lục PDF bị bỏ cùng mục lục (Nuôi con không phải là cuộc
    chiến): giờ tách thành mục riêng.
  - Dấu chú thích "[8]" (có mục trong mục lục PDF, hoặc in to cuối bài) không còn thành tiêu đề.

## v6.49.1 — 2026-12-23

### Changed
- **Tủ sách — Nhập review hỗ trợ kéo thả:** khối "Review đầu trang (file .md)" trong Quản lý giờ nhận file kéo thả
  (ngoài bấm nút như trước), viền nét đứt sáng lên khi kéo file vào. Dùng chung `bookUtils.parseReview`, không đổi
  luật kiểm file hay database.

## v6.49.0 — 2026-12-23

### Fixed
- **Knowledge — Tiếp lửa bấm Phát không có tiếng:** server thiếu `DRIVE_FOLDER_ID` nên `/api/stream` trả 500, trình phát
  không báo gì. Tiếp lửa giờ dùng `MediaPreview` như trang đọc: không stream được thì hiện khung Drive.

### Removed
- **Knowledge — Tiếp lửa:** bỏ **Nghe liền**, **Tự chuyển bài** và nhãn "Đang phát" (khung Drive không báo lúc hết bài).
  **Nghe** ở Tổng quan mở lời nhắc, không tự phát.

## v6.48.0 — 2026-12-23

### Added
- **Tủ sách — Lật trang có bìa:** mở sách ở đầu cuốn (Bắt đầu đọc, Đọc từ đầu, Đọc lại, hoặc Đọc tiếp khi chưa qua
  màn đầu) thì sách đang gập, chỉ thấy bìa trước ở giữa màn; lật thì bìa mở quanh gáy, sách trượt về giữa thành hai
  trang. Lật qua màn cuối thì sách gập lại, hiện bìa sau; lật lùi từ trang đầu thì gập về bìa trước. Điện thoại (một
  trang): bìa là trang đầu / cuối, lật như trang thường. Bìa trước là ảnh bìa (trọn ảnh, khoảng thừa là nền ảnh làm
  mờ) hoặc bìa chữ; bìa sau chỉ còn nền. Đọc tiếp giữa chừng vẫn mở thẳng trang đang đọc; đứng ở bìa không lưu vị trí.

### Changed
- **Tủ sách — Trang sách tràn viền, chia khối:** dải đầu trang (nút về, bìa, thông tin, nút đọc) trải hết bề ngang,
  nền là bìa phóng to làm mờ (giao diện tối: tối đi; sáng: nhạt đi; sách bìa chữ: nền thẻ). Bên dưới, Review /
  Giới thiệu, Mục lục, Quản lý, Ghi chép là các khối bo góc riêng, rộng tối đa 1120px như thư viện (trước 920px).
  Review / Giới thiệu thành khối đầu tiên dưới dải (trước nằm dưới nút đọc); mục lục cuộn trong khối của nó, bỏ
  khung riêng; thẻ ghi chép trong khối Ghi chép đổi nền `--bk-p2` để tách khỏi nền khối.

## v6.47.0 — 2026-12-23

### Added
- **Tủ sách — Review đầu trang sách (`BookReview.jsx`):** thẻ dưới nút đọc hiện review, chưa có review thì hiện giới
  thiệu theo file sách. Dài hơn ~400 ký tự thì thẻ chỉ hiện 4 dòng đầu mờ dần, **Xem thêm** mở popup đọc hết (máy
  tính: hộp giữa màn hình; điện thoại: tấm trượt từ đáy; đóng bằng X, Esc hoặc bấm ra ngoài). Review có audio thì thẻ
  ghi "Có audio", thanh phát nằm trên cùng popup (trình phát của Knowledge, `MediaPreview`: file Google Drive phát qua
  `/api/stream`), cuộn đọc vẫn nghe.
- **Tủ sách — Nhập review từ file .md (Quản lý → Nhập review / Thay review / Xoá review):** `bookUtils.parseReview`
  đọc bài kiểu Knowledge (dòng `audio:` trong front matter = link nghe kèm) hoặc Markdown trơn, bỏ mục "Bài liên quan"
  (link `[[…]]` sang bài Knowledge), review ≤ 12 000 ký tự. Xoá review hỏi lại; thẻ quay về giới thiệu của sách.
- **Database (`supabase/migrations/20261223010000_book_review_v6_47_0.sql`):** cột `books.review` (≤ 12 000 ký tự) và
  `books.review_audio` (link http(s)). Cột riêng với `description`: "Thêm sách → Cập nhật" chỉ sửa giới thiệu, không
  ghi đè review đã nhập. Chạy trước khi deploy bản này: chưa có cột thì Tủ sách không tải được danh sách sách.

### Changed
- **Tủ sách — Mục lục ở trang sách:** cả mục lục nằm trong khung bo góc, cuộn trong khung (cao tối đa
  `min(440px, 60vh)`, máy tính và điện thoại), sách nhiều chương không còn kéo dài trang; bỏ nút "Xem cả N mục".
- **Tủ sách — Giới thiệu:** không còn mục "Giới thiệu" riêng giữa trang; giới thiệu hiện trong thẻ đầu trang (như trên).

## v6.46.0 — 2026-12-23

### Added
- **Công cụ tách sách (`scripts/books/extract.js`) — đọc chữ sách scan (OCR):** sách không có lớp chữ, chữ OCR hỏng
  hoặc bảng mã TCVN3 / VNI không còn chỉ có bìa: vẽ từng trang ×3 rồi Tesseract đọc chữ tiếng Việt (devDependencies
  `tesseract.js` + `@tesseract.js-data/vie`, dữ liệu nằm trong `node_modules`, không tải gì từ mạng; tối đa 8 luồng).
  Mỗi dòng OCR thành một mẩu chữ đi tiếp đường cũ của lớp chữ OCR ẩn (chuẩn cỡ chữ, bỏ đầu / chân trang, ghép đoạn,
  chia chương); bỏ dòng độ tin < 50, bỏ "|" do bóng gáy / viền khung và dấu lẻ (":", ".", "¡"…) ở đầu / cuối dòng,
  chấm đầu dòng đọc sai thành "•". Trang ngang (ảnh chụp hai trang sách mở) cắt ảnh đôi ở giữa rồi mới đọc (đọc cả tờ
  thì Tesseract nối dòng qua gáy). Tên chương
  độ tin < 80 (chữ trang trí) chỉ giữ nhãn "Chương n" nếu đọc ra, không thì thành "Phần n", và không ghép dòng thân bài
  kế tiếp vào tên. Hình / bảng trong trang scan bị bỏ, chữ có thể sai dấu lác đác; sách có tiêu đề mục cùng cỡ chữ thân
  bài chỉ chia được theo phần lớn.
- **Tủ sách — Thêm sách nạp nội dung cho cuốn chỉ có bìa (`useBooks.fillBook`):** file của cuốn đã có trong tủ mà
  cuốn đó đang 0 chương (sách scan tách trước bản này) thì gửi chương lên, cập nhật số chương / số chữ cùng thông tin,
  bìa; nhãn dòng "Nạp nội dung", có thanh tiến độ. Lỗi giữa chừng thì xoá các chương vừa gửi, cuốn giữ như cũ. Chỗ
  đang đọc, ghi chép không đổi.

### Changed
- **Công cụ tách sách — trang mục lục in sẵn:** ngoài luật cũ (≥ 60% dòng kết thúc bằng số trang), trang có ≥ 3 dòng
  chấm dẫn + số trang chiếm ≥ 30% số dòng cũng bị bỏ (mục lục hai dòng / mục: tên chương + dòng mô tả).

### Fixed
- **`books-meta.json` — Kế Toán Vỉa Hè:** tác giả là Darrell Mullis, Judith Orloff (The Accounting Game), Trần Thanh
  Phong dịch, không phải Mike Piper (dữ liệu người dùng, ngoài repo). Tên tác giả nằm trong khoá nhận cuốn trùng, nên
  cuốn cũ trong tủ (tác giả cũ) không khớp file mới: xoá cuốn cũ rồi thêm lại.

## v6.45.0 — 2026-12-23

### Added
- **Tủ sách — mục Ghi chép cuối trang sách (`BookNotes.jsx`):** viết nhiều ghi chú theo thời gian (Markdown, mới nhất
  trên cùng, có ngày; sửa / xoá, xoá = hỏi lại rồi xoá hẳn). Trích dẫn lưu lúc đọc cũng hiện ở đây (xoá = bỏ vào Thùng
  rác của Knowledge). Cùng bảng `collections` (cột `book_id`), nhưng ghi chú chỉ thuộc trang sách: `/collect` không tải,
  không đếm, không cho gắn task (`useCollections.js:KB_ROWS`); trích dẫn vẫn là bài Knowledge (Tiếp lửa). Xoá sách thì
  ghi chú về Knowledge (Chưa xếp). **Viết đúc kết** điền sẵn khung (Một câu tóm cả
  cuốn / Ý chính / Điều mình áp dụng / Câu đáng nhớ); đọc tới hết sách, thanh dưới trình đọc hiện **Hết sách · Viết đúc
  kết**: đóng sách rồi mở khung ở trang sách.
- **Tủ sách — Thêm sách cập nhật cuốn đã có:** file của cuốn đã có trong tủ được chọn sẵn để cập nhật tên, tác giả, giới
  thiệu, bìa (`bookUtils.js:bookUpdatePatch`); nội dung, chỗ đang đọc, ghi chép giữ nguyên, file không có link bản gốc
  thì giữ link đang gắn. Chỉ file trùng một file khác trong cùng lượt mới bị bỏ chọn sẵn.
- **Database (`supabase/migrations/20261223000000_book_notes_v6_45_0.sql`):** cột `collections.book_id`, FK hai cột
  `(book_id, user_id) → books`, xoá sách thì bài chỉ mất liên kết. Chạy trước khi deploy bản này: chưa có cột thì cả
  trang Knowledge, số đếm Trang chủ, Ghi chép và lưu trích dẫn đều lỗi (mọi truy vấn Knowledge lọc theo `book_id`).

### Changed
- **Tủ sách — Giới thiệu hiện Markdown** (đoạn, in đậm, danh sách, trích dẫn) để chứa bài review (≤ 4000 ký tự như cũ).

## v6.44.1 — 2026-12-23

### Changed
- **Công cụ tách sách (`scripts/books/extract.js`) — đọc được hai loại sách trước chỉ có bìa:** font bảng mã ghép AVn…
  (AVnPalatino2, AVnGiovanni, AVnSwiss) đổi sang Unicode theo từng font (Hạt giống tâm hồn đọc được). Sách scan có lớp
  chữ OCR ẩn còn tốt thì dùng lớp chữ đó: chuẩn hoá cỡ chữ theo trang, gom dòng rộng hơn, lọc tiêu đề chạy OCR đọc sai,
  bỏ ảnh scan cả trang (The Psychology of the Criminal đọc được). Mục chương chỉ thêm số trang sau tên chương đang mở
  được coi là phần tiếp. Sách scan không có lớp chữ, TCVN3 (.Vn…), VNI vẫn chỉ bìa.
- **Công cụ tách sách — ảnh bìa từ file:** `books-meta.json` nhận `"cover": "<file ảnh>"` (jpg / png / webp, tính từ
  `da-tach`) cho PDF không có trang bìa; ảnh được thu về rộng 480px, nén webp như bìa lấy từ PDF.

### Fixed
- **Tủ sách — bìa chữ (sách không có ảnh bìa) phình to ở cỡ nhỏ (`books.css`):** padding % tính theo khung cha nên trong
  danh sách Thêm sách ô bìa to gấp ba ảnh bìa thật; nay cỡ `xs` / `sm` không có padding.
- **Công cụ tách sách — sót hình (`extract.js` `getObj`):** hình nào pdfjs chưa giải mã xong thì bị bỏ qua, nên mỗi lần
  chạy thiếu một số hình khác nhau. Nay chờ pdfjs gửi hình về (`objs.get(id, cb, errCb)`, cả `commonObjs`); số hình ổn
  định giữa các lần chạy (The Greater Key of Solomon 65–67 → 88, Bàn tay ánh sáng 70 → 75).
- **Điều hướng — màn "Có lỗi xảy ra" kẹt lại khi bấm sang trang khác (`ErrorBoundary`, `App.jsx`):** một trang sập thì
  bấm tab nào (kể cả tab con trong Finance / Body / Chốn / Tủ sách) nội dung vẫn là màn lỗi, chỉ thoát bằng "Thử lại"
  hoặc "Về Trang Chủ". Nay mỗi lần điều hướng (`location.key` đổi) màn lỗi tự bỏ để trang mới hiện.

## v6.44.0 — 2026-12-23

### Added
- **Tủ sách → Knowledge: Lưu trích dẫn (`BookReader`, `BookFlipView`, `books.css`, `bookUtils.bookQuote` + test):** bôi
  đen một đoạn khi đọc (cả Lật trang lẫn Cuộn dọc, chuột hoặc nhấn giữ trên điện thoại, qua gáy hai trang cũng được) →
  nút **Lưu trích dẫn** hiện dưới đoạn chọn → lời nhắc mới ở **Tiếp lửa**: câu chính là đoạn đã chọn (một dòng, bỏ số
  chú thích / hình), thân bài ghi nguồn "— *Tên sách* · tác giả · chương". Tạo bài qua `useCollections.addItem` như
  `/collect`; không đổi database. Lật trang: chữ trong trang giờ chọn được; chuột kéo / nhấp trên chữ không lật nữa mà
  để bôi đen (nhấp đúp, nhấp ba chọn được), kéo / nhấp ở lề hoặc ngoài trang vẫn lật; đang có đoạn chọn thì chạm chỉ bỏ
  chọn; lật trang / `Esc` bỏ chọn.

## v6.43.1 — 2026-12-23

### Fixed
- **Nhiệm vụ — việc lặp lại có thể bị nhân đôi khi mạng chập chờn (`useUserTasks.js` `spawnRecurringTask`,
  `uncompleteTask`):** tích xong, app thử tạo kỳ sau tối đa 3 lần nhưng chỉ kiểm trùng một lần lúc đầu, nên server đã
  lưu mà rớt phản hồi thì ra thêm bản. Có 2 bản rồi thì `.maybeSingle()` trả lỗi, bị hiểu là "chưa có": tích lại đẻ bản
  thứ ba, bỏ tích không gỡ được bản nào. Nay mỗi lượt thử đều kiểm lại và ghi (upsert) theo một id cố định nên luôn là
  một dòng, đủ tag / bài / subtask; không đọc được thì không tạo; bỏ tích gỡ mọi bản kỳ sau. Không đổi database.
  `taskLogic.test.js` chạy đúng mã của hook với Supabase giả, thay cho bản chép lại logic.

## v6.43.0 — 2026-12-23

### Added
- **Tủ sách — module mới `/books` (`BooksPage`, `components/books/*`, `useBooks`, `useBookPrefs`, `bookUtils` + test,
  `books.css`):** thư viện sách cá nhân đọc như sách in. Sidebar có mục riêng dưới Knowledge, điện thoại nằm trong menu
  Thêm.
  - Thêm sách bằng file `.md` (mỗi file một cuốn, định dạng ở đầu `bookUtils.js`); cuốn trùng tên + tác giả bỏ chọn sẵn.
  - Thư viện: khối Đang đọc, kệ tự chia Đang đọc dở / Chưa đọc / Đã đọc, xem Kệ hoặc Danh sách, xếp, tìm không dấu.
  - Trang một cuốn: thông tin, Giới thiệu, Mục lục theo Phần → Chương, link bản gốc Google Drive, đánh dấu đã đọc, xoá.
  - Trình đọc toàn màn, hai kiểu: **Lật trang** (hai trang trên máy tính ngang, tờ giấy lật theo tay khi kéo / vuốt,
    phím, cuộn chuột; dòng đầu trang, số trang, đầu chương kiểu sách in với đề từ và chữ cái lớn) và **Cuộn dọc** (mỗi
    lần một chương). Nền Tự động / Giấy / Sepia / Đêm, 8 cỡ chữ, thanh kéo nhảy trang, xem hình to, chú thích cuối
    trang, Bản gốc (sách scan đọc bằng file Drive). Tự nhớ chỗ đọc, đọc hết thì vào kệ Đã đọc.
- **Database (`supabase/migrations/20261222000000_books_v6_43_0.sql`):** bảng `books` + `book_chapters`, RLS own-row,
  FK hai cột `(book_id, user_id)`. Bìa và hình là data URL trong cột chữ, không dùng Storage.
- **PWA:** lối tắt "Đọc tiếp" (`manifest.json` → `/books?continue=1`) mở thẳng cuốn đọc gần nhất.
- **Công cụ tách sách `scripts/books/extract.js` (`npm run book:extract`, devDependencies `pdfjs-dist` +
  `@napi-rs/canvas`):** chạy trên máy, đổi PDF thành `.md` cho Thêm sách: bỏ đầu / chân trang và watermark, ghép đoạn,
  chia chương theo mục lục PDF hoặc dòng "Chương n", đề từ, thơ, chú thích cuối trang, ảnh nén webp, bảng / sơ đồ vẽ
  bằng nét chụp lại; sửa font lỗi bảng mã kiểu vnthuquan. Sách scan, lớp chữ OCR, bảng mã cũ → chỉ bìa.

## v6.42.0 — 2026-12-22

### Added
- **Knowledge — góc Tiếp lửa (`KBFireView`, `CollectPage`, `KBSidebar`, helper Tiếp lửa trong `kbDeriveUtils` + test):**
  chỗ riêng cho lời nhắc ngắn truyền cảm hứng = bài kiểu Trích dẫn, mỗi câu một file `.md`. Cột trái "Góc riêng ·
  Tiếp lửa · N" (điện thoại: trong viên chủ đề). Tường thẻ 3 → 2 → 1 cột, chip 4 tâm trạng (thẻ `bo-cuoc`, `tri-hoan`,
  `tu-ti`, `lac-loi`) + ô tìm; bấm thẻ mở cột đọc 432px (điện thoại: che cả màn hình, nút ghim đáy) với audio, Sửa, Xoá,
  Tự chuyển bài, Câu sau. "Nghe liền" xáo các câu có audio rồi phát nối, hết hàng quay lại đầu. Không đổi database.
- **Knowledge — Tổng quan: dải "Một câu cho hôm nay" (`KBOverview`, `pickOfDay`):** một lời nhắc cố định cả ngày; bấm
  mở ở Tiếp lửa, Nghe thì phát luôn.
- **Tài chính — "Giao dịch trên thẻ" ở chi tiết thẻ tín dụng (`RecurringScreen`, `ListScreen`, `FinancePage`):** các
  khoản chi quẹt thẻ từ sau ngày chốt kỳ trước (kỳ vừa chốt + kỳ đang mở, đánh dấu "kỳ mới"); bấm một dòng mở thẳng
  giao dịch ở màn Giao dịch, vào luôn form sửa để đổi nguồn tiền ghi nhầm. `nav.go` truyền router state `{ txId, edit }`.

### Changed
- **Knowledge — lời nhắc không còn lẫn vào thư viện:** Tổng quan, Danh sách, Gallery, Sơ đồ, Canvas, hàng thẻ, số
  "N bài" và liên kết `[[ ]]` chỉ thấy bài thường (tách một chỗ ở `CollectPage`); Gặp lại hôm nay (`pickResurface`) bỏ
  điều kiện "là trích dẫn". Tiêu đề trích dẫn giờ là câu chính (trước: tên tác giả): bật Trích dẫn thì ô tiêu đề gợi
  "Câu chính của lời nhắc", lưu xong về Tiếp lửa.
- **Knowledge — Nhập .md "Cập nhật bài trùng" (`duplicateUpdate` + test, `KBImportModal`):** link và chủ đề chỉ đổi khi
  file có ghi; trước đây file chỉ ghi tên mp3 trên máy làm mất link Drive audio đã gắn và đưa bài về Chưa xếp. Thẻ mới
  trong file được thêm (trước: bỏ qua), thẻ cũ giữ.
- **Trình phát audio (`CustomAudioPlayer`):** tiêu đề tuỳ chọn (bỏ chữ "Audio Player" mặc định ở trang đọc); thêm
  `autoPlay`, `onEnded`, `onPlayingChange`.
- **Tài liệu — vẽ lại `docs/architecture-map.html` bằng archify (revision `1645dc6`):** Knowledge có Tiếp lửa + 3 tab
  nhập, ô bản đồ CARTO (thay chữ "CARTO (OSM)" từng sửa tay trong HTML), Supabase 44 bảng (gồm `books`,
  `book_chapters` của migration v6.43.0), số dòng nguồn mới. Kèm `MODULE_KNOWLEDGE` §10 (hàm gắn link / sao lưu),
  mô tả `KBImportModal` ở `ARCHITECTURE`, Giao dịch trên thẻ ở `FEATURES` / `DESIGN_FINANCE`.

### Removed
- **Knowledge — dấu “ lớn của trích dẫn ở Gallery** (trích dẫn không còn vào Gallery) và ghi chú cũ về `quotes.json` /
  QuoteWidget (`docs/RULES.md` §6, `docs/ARCHITECTURE.md`, `SettingsPage`).

## v6.41.0 — 2026-12-02

### Added
- **Knowledge — Nhập hàng loạt bài từ Markdown (`KBImportModal`, `kbImportUtils.js`):** nút "Nhập .md" ở cột trái (`KBSidebar`), kéo thả / chọn nhiều file `.md`, parse YAML front matter (`title, topic, tags, url, audio, note, type`), tự khớp chủ đề theo tên (không tự tạo mới để giữ giới hạn 8 chủ đề), phát hiện trùng tiêu đề (mặc định bỏ tick kèm nhãn "Đã có"), ưu tiên link `audio` HTTP hơn `url`, xem trước & chỉnh chủ đề từng bài trước khi lưu hàng loạt lên `collections`, `collection_tags`, `collection_notes` (`content_format: 'markdown'`). Kèm unit test `src/__tests__/core/kbImportUtils.test.js`.
- **PWA — nhấn giữ icon app → "Ghi khoản chi" (`manifest.json` `shortcuts`):** mở thẳng `/finance/add`. Cần cài app
  (Android, Chrome / Edge desktop); iPhone không hỗ trợ.
- **Tài chính — nhóm chi "Công việc" (`finance-categories.json`, migration
  `20261202000000_finance_work_category_v6_41_0.sql`):** tách chi vì công việc khỏi chi tự chọn cùng loại. 4 mục con:
  Du lịch · Liên hoan · Quỹ · Khác, mặc định "Phải trả". Luật
  ghi: đi vì công việc → Công việc; tự chọn → nhóm theo loại. Khoản công ty trả / hoàn lại không ghi là chi (dùng nhóm
  thu Hoàn tiền). DB nới `finance_valid_expense_category` 10 → 11 khóa, không đổi dữ liệu.

### Changed
- **Knowledge — `KBReaderView` bấm được `[[wiki-link]]` trong danh sách, trích dẫn, bảng và cạnh chữ in đậm / nghiêng** (không tác động vào `code`/`pre`/`a`).
- **Nhiệm vụ — popup lọc khoảng ngày (`DateRangePopover`, `tasks-aurora.css`):** 10 khoảng nhanh tiếng Anh (Today …
  This year) chuyển thành cột bên trái (mobile ≤480px: hàng cuộn ngang trên đầu); bấm khoảng nhanh thì lịch nhảy tới
  tháng đó; bỏ dòng gợi ý "Bấm ngày đầu, rồi ngày cuối"; Cancel / Apply. Thanh tháng của mọi lịch popover (`MonthGrid`)
  thống nhất ‹ Tháng › với nút 30px; bỏ biến thể `nav="left"`.
- **Nhiệm vụ — tooltip giải thích cột Xong chỉ tải việc xong 30 ngày gần nhất** (pill "Tất cả" và tiêu đề cột Xong Kanban).

### Fixed
- **Knowledge — Sơ đồ dồn thành cục khi nhiều bài chung thẻ (`deriveGraph`, `KBGraphView`):** trước đây cứ hai bài
  chung thẻ là một đường (một thẻ ở 58 bài ra ~1.650 đường), lực lò xo ép cả nhóm thành một khối, tên đè nhau, không
  chọn được sao. Nay mỗi thẻ có ở ≥ 2 bài là một sao-thẻ `#tên`, bài nối vào nó (k bài = k đường); tên bài chỉ hiện ở sao đang chọn và
  sao nối với nó, tên đè nhau thì ẩn; bấm chọn sao gần con trỏ nhất. Test `deriveGraph` đổi theo cách nối mới.
- **Knowledge — Canvas sập "Cannot read properties of null (reading 'nodeId')" khi kéo thẻ (`KBCanvasView`):** updater
  của `setNodes` đọc `dragRef.current` lúc render, có khi sau `pointerup` đã xoá ref. Nay tính toạ độ ngay trong sự
  kiện, bỏ `dragRef`.
- **Chốn — bản đồ trống trên mạng chặn `openstreetmap.org` (`ChonMap`):** DNS của một số mạng trả "tên miền không tồn
  tại" cho cả openstreetmap.org nên không tải được ô bản đồ nào (chỉ còn nút và dòng ghi công). Đổi nguồn ô sang CARTO
  Voyager (`basemaps.cartocdn.com`, dữ liệu vẫn là OpenStreetMap), ghi công © OpenStreetMap © CARTO; bộ lọc màu
  tối / sáng giữ nguyên.
- **Điều hướng — bấm sang module chưa tải (vd Knowledge trên điện thoại) như không ăn (`App.jsx`):** React Router 7
  đổi URL trong `startTransition`; chunk trang chưa tải thì Suspense chung (đang hiện trang cũ) giữ nguyên màn cũ, tab
  không sáng, không skeleton, tới khi tải xong mới nhảy. Nay `key` theo module đặt ở `Suspense` thay vì `div`
  `.page-transition`: mỗi module là boundary mới nên bấm là tab sáng + `PageSkeleton` hiện ngay.

### Removed
- **Tài liệu — gộp & xoá `docs/DESIGN_SYSTEM.md` và `import-markdown.md`:** quy chuẩn Workspace/Document,
  `minmax(0, 1fr)`, đệm FAB và form (`AutoFocus`, `Ctrl+Enter`, `Escape`) đã gom đủ vào `DESIGN.md` +
  `docs/RULES.md` §14; xoá file plan tạm `import-markdown.md` sau khi hoàn thành nhập `.md` Knowledge.
- **Tài liệu — `docs/PLAN_BODY_NGAN_HA.md` (904 dòng) và `docs/PLAN_CHON.md` (318 dòng):** plan của các đợt đã làm xong.
  Phần còn dùng đã chuyển sang `DESIGN.md` (Body: nguồn token là `body.css`, quy tắc `color-mix`, việc đã chốt không
  làm; Chốn: Leaflet tải lười, không `react-leaflet`), `DATABASE.md` (lý do `place_sources` không có CHECK), `TASKS.md`;
  comment trong code trỏ sang tài liệu hiện hành. Comment trong 2 migration Chốn giữ nguyên (migration bất biến).
- **Dòng hướng dẫn thao tác trong app (kèm CSS chỉ chúng dùng):** Lịch Ngày ("Kéo việc sang lịch…", "kéo vào lịch để
  dời sang hôm nay"), bảng Lịch & sự kiện, Thêm nhanh (gợi ý đã có trong placeholder), Body bản đồ cơ, Báo cáo Tài chính
  (sắp xếp thẻ), Knowledge (đồ thị sao, Quản lý chủ đề), Tài khoản (mã dự phòng, nhóm). Gợi ý phím tắt giữ nguyên.
- **Tài chính — code đoán nhóm và đường nhận từ Inbox (không còn ai gọi từ khi xóa trang Inbox 26/09):** `matchCategory`,
  `NL_DICT`, `stripAmountWords`, state `handoff` + key `lh_inbox_to_finance` ở `FinancePage` / `AddScreen` /
  `RecurringScreen`, kèm test của chúng. Cột `inbox_item_id` và dữ liệu cũ giữ nguyên.

## v6.40.0 — 2026-11-19

### Added
- **Tài chính — gợi ý tên món (`parts.jsx` `ItemNameInput`, `AddScreen.jsx`, `ListScreen.jsx`, `itemSuggestions` +
  test):** ô Tên món ở form Thêm / Sửa giao dịch gợi ý món cũ từ chi tiết món đã nhập (datalist native, mua nhiều / gần
  đây lên trước). Chọn món cũ điền luôn đơn giá lần gần nhất; gõ tên mới vẫn thêm món mới.
- **Tài chính — ô tìm giao dịch tìm cả tên món và không dấu (`ListScreen.jsx`, dùng lại `normVi`).**
- **Nhiệm vụ — chuột phải vào việc con trong ngăn chi tiết (`TaskDetailDrawer.jsx`, `TaskActionMenu.jsx`,
  `tasks-aurora.css`):** mở cùng menu thao tác của việc (Trạng thái › · Ưu tiên › · Đổi hạn… · Dời hạn › · Nhân bản ·
  Chép tên · Xoá). Việc con không có "Thêm việc con" (chỉ 1 cấp); Nhân bản ra việc con cùng task cha. Hàng đang mở menu
  được tô sáng; Esc đóng menu mà không đóng ngăn.
- **Nhiệm vụ — thu gọn cột phải ở tab Ngày (`CalendarDayView.jsx`, `tasks-aurora.css`):** nút ⇥ cạnh "Chưa xếp giờ"
  thu cột 320px (Chưa xếp giờ + giờ hoàng đạo) thành dải 44px để lưới giờ rộng ra; dải có số việc chưa xếp giờ (đỏ khi
  có quá hạn), bấm để mở lại. Nhớ lựa chọn (`vl_dv_side_closed`). Chỉ desktop.
- **Nhiệm vụ — chuột phải trên mọi view Lịch (`CalendarDayView.jsx`, `WeekCalendar.jsx`, `MonthCalendar.jsx`,
  `CalendarAgendaView.jsx`, `TasksPage.jsx`, `TaskActionMenu.jsx`):** mở menu thao tác của việc (Trạng thái › Đang làm… ·
  Ưu tiên › Khẩn… · Đổi hạn… chọn ngày + giờ · Dời hạn › · Nhân bản · Chép tên · Xoá); đổi xong lịch tải lại. Ngày:
  khối giờ, thẻ Chưa xếp giờ, việc xong ở hàng Cả ngày, việc con trong khối. Tuần: khối giờ + pill hàng Cả ngày. Tháng:
  pill trong ô. Lịch biểu: hàng việc + hàng trong banner Quá hạn. Menu do `TasksPage` giữ, view chỉ rải
  `taskMenuProps(task)`; không có "Thêm việc con" khi view không truyền `onAddSub`. Mobile không đổi (giữ lâu = kéo việc).
- **Chốn — ảnh khi thắp đèn (`ChonLightSheet.jsx`):** "Thêm ảnh" dùng lại `UrlInputPopover` (dán link hoặc tải lên Drive
  qua `/api/upload`), tối đa 10 ảnh / lần ghé (`MAX_PHOTOS`, khớp CHECK DB). Ảnh hiện ở "Những lần ghé" của chi tiết chốn;
  file Drive đi qua `/api/stream` (`photoSrc`, có test).
- **Chốn — sửa một lần ghé:** nút bút ở mỗi lần ghé mở lại màn Thắp đèn ở chế độ sửa (`updateVisit`). Giao dịch Tài
  chính đã ghi không đổi — màn sửa ghi rõ "sửa số tiền bên Tài chính".
- **Chốn — bong bóng cụm trên bản đồ (`ChonMap.jsx`, `clusterByGrid` + test):** zoom xa thì chốn gần nhau gom thành vòng
  số (cả cụm đã đến thì tô đặc), rê thẻ của chốn trong cụm thì bong bóng sáng, bấm thì phóng vừa cụm. Từ zoom 16 hiện
  từng ghim.

### Changed
- **Tài chính — ô Tên món dùng `SearchSelect` (`parts.jsx` `ItemNameInput`, `finance.css`):** bỏ `<datalist>` native
  (popup trắng do trình duyệt vẽ, lệch giao diện) sang combobox dùng chung `allowCustom`: menu theo token `--n-*`, gõ lọc
  không dấu, đơn giá hiện cạnh tên. Chọn món cũ vẫn điền đơn giá, gõ tay chỉ đổi tên. RULES §5: dropdown/gợi ý ở mọi
  module dùng SearchSelect, không thêm `<select>`/`<datalist>` native mới.
- **Nhiệm vụ — ô giờ 24h ở popover đổi ngày giờ (`TaskFloatingPopovers.jsx`, `date-popover.css`, `parseHHMM` + test):**
  thay `<input type="time">` (máy locale tiếng Anh hiện AM/PM, 3 ô con, ô hẹp cắt mất "PM" nên 18:30 trông như 06:30)
  bằng ô gõ 24h: "1830", "18:30", "18h30", "930" đều nhận, chốt khi rời ô / Enter; gõ sai thì ô về trống.
- **Chốn ghi Tài chính theo danh mục của bạn:** thắp đèn / chốt chuyến đọc `finance_category_overrides` (chỉ đọc, một bảng)
  để dùng đúng tên + mức cần thiết bạn đã chỉnh; danh mục con mặc định bạn đã bỏ thì ghi theo nhóm. Phép ghép override
  tách thành hàm thuần `mergeCategoryOverrides` (`financeLogic.js`, có test) — `useFinance` dùng chung, không đổi hành vi.

- **Chốn — so lại với thiết kế 2A–2E:** bong bóng cụm tô đặc màu đèn + **thẻ cụm** ("Quận 4 · 3 chốn trong 900 m",
  danh sách bấm mở chốn, **Mở lộ trình N điểm** = Google Maps chỉ đường qua các chốn, `routeUrl` có test, Phóng to);
  form Lưu chốn có **khối xem trước** đầu form (hình theo loại đổi ngay, nhãn nguồn, loại · khu vực, tên, lời trích),
  thứ tự Ở đâu → Loại như mockup, bản đồ nhỏ có chip "Kéo ghim cho đúng" + thanh địa chỉ; nút đáy chi tiết chốn nổi
  trên nền mờ dần.
- **Chốn — bản đồ không còn đóng cứng TP.HCM:** chưa có ghim thì căn theo vị trí của bạn (chỉ khi trình duyệt đã cho
  phép sẵn, không bật hộp hỏi quyền) → chốn mới nhất có toạ độ → toàn cảnh Việt Nam. Có dòng nhắc "N chốn chưa có vị
  trí". Form Lưu chốn có "Tôi đang ở đây" (cắm ghim ở vị trí hiện tại).

### Fixed
- **Tài chính — "Trả sớm dư nợ" thẻ tín dụng ghi được (`20261125000000_finance_card_prepay_v6_40_0.sql`,
  `RecurringScreen.jsx`, `useFinance.js`):** nút gửi kỳ vừa chốt (đã trả hết → DB báo "already paid"), còn RPC v6.0.0
  chặn mọi kỳ chưa chốt. Giờ `finance_pay_card_statement` nhận trả trước cho đúng kỳ đang mở (không vượt số đã quẹt
  trong kỳ), UI gửi kỳ của ngày chốt kế tiếp. Lỗi ghi qua RPC không còn bật banner "Không tải được dữ liệu Finance"
  (toast đã báo). Cần chạy migration mới trên Supabase.
- **Nhiệm vụ — sửa / xoá việc đã xong hiện ngay (`useUserTasks.js`, `TasksPage.jsx`, `TaskListSection.jsx`):** việc
  đã xong (trừ việc xong hôm nay) không nằm trong state nên đổi Ưu tiên ở tab Ngày / Danh sách / Kanban phải tải lại
  trang mới thấy, xoá ở Danh sách / Kanban thì dòng vẫn còn. `updateTask` / `deleteTask` thành công với việc đã xong /
  ngoài state thì tăng `doneRev`; `TasksPage` gộp nó vào key tải lại của các view (Danh sách giờ cũng nhận key này).
- **Tài chính — bấm Lưu hai lần nhanh không còn ghi trùng (`AddScreen.jsx`):** lần ghi đầu chưa xong thì lần bấm /
  Enter sau bị bỏ qua (`runOnce`); nút "Lưu khoản chi" khoá trong lúc lưu. Áp cho form khoản chi, Trả hoá đơn chờ, Ghi
  phím tắt (nút, Enter, chip số tiền gần đây).
- **Tài chính — Nhịp chi không tràn trên màn hẹp (`finance-list.css`):** lưới thẻ thống kê và ô chọn ngày của bộ lọc dùng
  `minmax(0, 1fr)`; mobile giảm đệm + cỡ số tiền thẻ thống kê để "12.345.678 ₫" không tràn khỏi thẻ ở màn 375px.
- **Chốn — bám lại mockup 2A / 2B (`ChonCaptureSheet.jsx`, `ChonPage.jsx`, `ChonMap.jsx`, `chon.css`):**
  - Form Lưu chốn theo thứ tự mockup: khối nguồn (tên chữ lớn, lời giới thiệu và người giới thiệu gõ thẳng trong khối,
    nút "Bạn kể") + ô link TikTok / FB → Ở đâu (nhãn + "Tôi đang ở đây" / "Dán link Google Maps" một hàng; ô địa chỉ là
    thanh đè dưới bản đồ nhỏ) → Loại → Món nên thử → Hợp với. Món và Hợp với luôn hiện; chỉ giờ / giá / ghi chú gập
    dưới "Thêm giờ mở cửa, giá, ghi chú". Bỏ dòng gợi ý phím tắt (Ctrl+Enter vẫn lưu).
  - Thanh lọc: Khu vực / Dịp là chip mở menu chọn (thay ô chọn có ô gõ); chip loại chỉ hiện loại đang có chốn.
  - Tab "Bản đồ" trên máy tính (bản đồ cả bề ngang, bấm ghim thì chi tiết mở bên trái); Thùng rác thu thành nút icon.
  - Chốn lưu từ bản hai ô cũ (cả địa chỉ nằm trong khu vực): mở Sửa sẽ tự tách lại khu vực.
- **Chốn — chi tiết chốn trên máy tính không còn là ngăn hẹp ở góc (`ChonPage.jsx`, `ChonPlaceDetail.jsx`, `chon.css`):**
  mở chốn thì chi tiết thay chỗ cột danh sách, bản đồ bên phải giữ nguyên và căn vào chốn đó; đủ rộng thì chia hai cột
  (thông tin + nút | ai giới thiệu, món nên thử, lần ghé). Điện thoại vẫn toàn màn. Mockup 2C chỉ có bản điện thoại.
- **Chốn — form Lưu chốn gộp Khu vực + Địa chỉ thành một ô "Ở đâu" (`ChonCaptureSheet.jsx`):** gõ địa chỉ đầy đủ
  hoặc chỉ khu vực; khu vực ngắn (bộ lọc Khu vực, nhãn thẻ) tự tách từ địa chỉ, hiện một dòng "Khu vực để lọc: … · Sửa"
  khi khác chữ đã gõ. Tìm kiếm vốn đọc cả địa chỉ. DB giữ nguyên hai cột `area` / `address`.
- **Chốn — giờ mở cửa chọn bằng ô giờ (`ChonCaptureSheet.jsx`, `ChonPlaceDetail.jsx`, `placeLogic.js`):** hai ô Mở – Đóng
  (`input type="time"`) + ô Ngày nghỉ, thay ô chữ tự gõ. Vẫn lưu vào `hours_note` dạng "17:00–02:00 · nghỉ thứ Hai"
  (`parseHours` / `formatHours`, có test); chữ cũ không đúng mẫu giữ nguyên ở ô Ngày nghỉ. Trang chi tiết tách giờ và
  ngày nghỉ thành hai viên như mockup 2C.
- **Chốn — chân form Lưu chốn trên màn hẹp:** "Hẹn ngày" không còn rớt xuống hàng riêng (chỉ chân sheet Thêm chốn vào
  chuyến mới cho xuống dòng). Tile bản đồ dùng `tile.openstreetmap.org` (OSM đã bỏ tên miền phụ a/b/c).
- **Chốn — hẹn lại ngày đi không còn đẻ việc trùng (`ChonPlanDialog.jsx`, `usePlaces.js`):** chốn đang có hẹn chưa
  xong thì hẹn lại = dời hạn (và giờ) của chính việc "Đi …" đó qua `updateTask`, thay vì tạo việc mới để lại việc cũ
  quá hạn bên Nhiệm vụ. Hộp hiện sẵn giờ đã hẹn (`plan_task` đọc thêm `due_time`). Bấm Lưu hai lần nhanh chỉ tạo một việc.
- **Chốn — giao diện điện thoại làm lại theo mẫu Knowledge / Body (plan §6) (`ChonPage.jsx`, `chon.css`, `Navbar.jsx`,
  `navbar.css`, `QuickCapture.jsx`):** trước đây chồng 5 lớp (thanh Life Hub · header Chốn · hàng 5 tab tràn ngang · 2
  hàng lọc) rồi mới tới thẻ, trang cuộn cả khối, nút ＋ QuickCapture đè lên thẻ. Giờ: ẩn thanh + tab đáy chung
  (`body.in-chon-workspace`), thanh trên gọn (đèn · tên màn · tìm · ⋯ · ＋), ô tìm mở khi cần, nội dung giữa cuộn,
  **tab đáy riêng** (Về Life Hub · Muốn đến · Đã đến · Chuyến đi · Bản đồ có huy hiệu số), bản đồ lấp đầy, Thùng rác
  trong menu ⋯; trang chuyến và chi tiết chốn chừa vùng tai thỏ (`safe-area`). Máy tính không đổi.
- **Chốn — điện thoại: menu Khu vực / Dịp bị cắt:** thanh lọc cuộn ngang (`overflow-x`) cắt menu `position: absolute`
  của SearchSelect. Tách hai hàng: loại chốn cuộn ngang, ô chọn + Gần tôi không cuộn (máy tính vẫn một hàng).
- **Chốn — menu thả xuống Khu vực / Dịp bị bản đồ đè:** lớp Leaflet (z-index 400+) nay bị nhốt trong khung bản đồ
  (`isolation`), thanh lọc nằm lớp trên. Ô tìm của menu Dịp không còn ghi "Gõ để tìm kiếm".
- **Chốn — lịch chọn ngày trong form làm khung dài ra:** lịch ở Thắp đèn và form Chuyến đi nổi cố định cạnh nút
  (`popoverAt`), không còn nằm trong vùng cuộn của sheet.

### Security
- **Vá cảnh báo `npm audit --omit=dev` (46 → 0):** `@tiptap/*` 3.22.4 → 3.30.5 (GHSA-j95f-988m-3j2f cao,
  GHSA-cp6q-959q-f8rh), kéo `prosemirror-view` 1.41.8 → 1.42.9 (GHSA-c8x8-7fp4-3x9w); `react-router-dom` /
  `react-router` 7.18.1 → 7.18.2 (GHSA-qwww-vcr4-c8h2 — lỗi ở RSC mode, app SPA không dùng nhưng vẫn nâng). Chỉ
  minor/patch, không đổi code. `@tiptap/extension-bubble-menu` / `floating-menu` (phụ thuộc tuỳ chọn của
  `@tiptap/react`) ghim 3.30.5 trong lockfile cho khớp peer `@tiptap/core`.

## v6.39.0 — 2026-11-19

### Added
- **Chốn — Chuyến đi (giai đoạn 2, mockup 2E; route `/chon/trip/:tripId`, tab Chuyến đi):** lên chuyến (tên + dòng
  nhấn, vùng, ngày đi → về, số người, chốn đích, chi phí khác); **bảng so sánh lựa chọn tour** cạnh nhau cùng thứ tự
  dòng (giá / người · lịch · gồm · chưa gồm · nguồn · ưu · nhược · ghi chú), đánh dấu "rẻ nhất", "Đang nghiêng về",
  **Chốt** (RPC `choose_trip_option`: chuyến sang Đã chốt + tuỳ chọn ghi giao dịch Tài chính · Du lịch trong một
  transaction); **Dán báo giá** tự tách giá + gồm / chưa gồm (`parseQuote`, không gọi server); **chốn theo ngày** (thêm
  từ Muốn đến, đổi ngày, thắp đèn ngay tại chỗ); **Chuẩn bị** (danh sách trong chuyến → "Đẩy sang Nhiệm vụ" thành việc
  cha + việc con, sau đó tiến độ đọc từ Nhiệm vụ); **ước tính** (lựa chọn × số người + chi phí khác); **sau chuyến**
  (chấm cả chuyến, chấm lựa chọn đã chốt, nhận xét) và gợi ý "Lần trước ở … bạn chọn …, chấm …/5" khi lên chuyến mới
  (ưu tiên cùng vùng). Thẻ chốn đích có link "Chuyến đi · N lựa chọn tour"; chốn Du lịch / Lưu trú có "Lên chuyến đi
  tới đây". Thùng rác gồm cả chuyến đi.
  - **Database (`supabase/migrations/20261119010000_trips_v6_39_0.sql`):** `trips`, `trip_options`, `trip_places`, RPC
    `choose_trip_option`, `places_check_refs` thêm nhánh `trips`.
  - **Code:** `useTrips.js`, `tripLogic.js` (+ test `tripLogic.test.js`), `ChonTripView`, `ChonTripPrep`, `ChonTripSheet`,
    `ChonOptionSheet`, `ChonChooseDialog`, `ChonAddPlacesSheet`, `ChonTripCard`.

### Fixed
- **Chốn — nút ở chân sheet bị tab đáy của app che trên điện thoại:** sheet, ngăn chi tiết, menu, hộp xác nhận render
  qua portal (`ChonLayer.jsx`) ra `<body>`; `.chon-page` có `isolation: isolate` nên z-index bên trong không vượt được
  thanh / tab đáy chung. Token `--chon-*` áp cho cả `.chon-layer`.

## v6.38.0 — 2026-11-19

### Added
- **Module mới Chốn — nơi muốn đến & nơi đã qua (`/chon`, `/chon/:placeId`; plan `docs/PLAN_CHON.md`, giai đoạn 1):**
  lưu quán ăn, cà phê, chỗ đi chơi, du lịch, chỗ ở mình muốn đến; tới nơi thì **thắp đèn** (đã đến) và ghi cảm nhận.
  Màn Muốn đến / Đã đến dạng thẻ có hình minh hoạ theo loại + bản đồ cột phải; lọc loại / khu vực / dịp / Gần tôi,
  tìm không dấu (tên, món, khu vực, người giới thiệu); gợi ý cụm "3 chốn cách nhau dưới 1 km". Form Lưu chốn (nhập
  tay, phần chi tiết gập sẵn), dán link Google Maps đầy đủ tự lấy toạ độ, gợi ý gộp khi trùng tên + khu vực. Chi
  tiết chốn: Ai giới thiệu (nhiều nguồn), Món nên thử, Gần đây cũng muốn đến, Những lần ghé. Thắp đèn: sao, có quay
  lại không, món đã gọi / món ngon, cảm nhận, số người, chi phí. Thùng rác. Phím `N` lưu chốn, `/` tìm.
  - **Nối module khác:** Hẹn ngày → tạo việc "Đi <tên chốn>" bên Nhiệm vụ (`places.plan_task_id`); chi phí khi thắp
    đèn → giao dịch chi bên Tài chính (nơi chi = tên chốn, danh mục theo loại chốn) trong cùng transaction với lần
    ghé (RPC `light_place`); nguồn giới thiệu trỏ được tới bài Kiến thức, "Viết thành bài Kiến thức" tạo bài từ
    các cảm nhận; Chỉ đường mở Google Maps; Rủ bạn dùng Chia sẻ của máy; Android: Chia sẻ một link → Life Hub mở
    form Lưu chốn điền sẵn (`manifest.json` `share_target`).
  - **Database (`supabase/migrations/20261119000000_places_v6_38_0.sql`, Postgres 15+):** bảng `places`,
    `place_sources`, `place_visits`, trigger `places_check_refs`, RPC `light_place`. Additive, không sửa bảng module khác.
  - **Code:** `usePlaces.js`, `placeLogic.js` (+ test `placeLogic.test.js`), `place-kinds.json`, `ChonPage.jsx`,
    `components/chon/*`, `chon.css` (token `--chon-*`, tối + sáng), icon đèn lồng trong `AppIcon.jsx`, mục Chốn ở
    sidebar (điện thoại: menu Thêm).
  - **Dependency mới:** `leaflet` 1.9.4 (bản đồ, tile OpenStreetMap, chỉ tải khi bản đồ hiện).

### Fixed
- **Chốn — lưu chốn có lời giới thiệu / thắp đèn báo "Chưa lưu được" (400) (`20261119005000_places_check_refs_fix_v6_38_1.sql`):**
  trigger `places_check_refs` đọc cột của bảng khác trong cùng một biểu thức → lỗi 42703. Viết lại bằng IF lồng nhau.
  Câu báo lỗi của `usePlaces` không còn đổ cho "mạng" khi máy chủ đã trả lời (hiện mã lỗi).
- **Chốn — link `share.google/…` (nút Chia sẻ của Google Maps bản mới)** được nhận là link Maps rút gọn: lưu link, nhắc
  cắm ghim tay, thay vì báo "không đọc được".
- **Chốn — viền ô nhập:** ô trong khung có icon không còn vẽ vòng focus riêng lồng trong khung; mọi ô nhập dùng chung
  một vòng sáng màu đèn. Viên "Bạn kể" không còn hiện hai lần. `manifest.json` `share_target` ghi rõ `enctype`.

## v6.37.0 — 2026-11-10

### Added
- **Nhiệm vụ — menu ⋯ / chuột phải cho từng việc (`TaskActionMenu.jsx` mới, `TaskCard.jsx`, `TaskListSection.jsx`, `TaskKanbanView.jsx`, `kanbanUtils.js`, `tasks-aurora.css`):** thẻ Kanban, hàng Danh sách và thẻ mobile có nút ⋯ (hiện khi rê, luôn hiện trên cảm ứng); chuột phải vào việc mở cùng menu thay menu trình duyệt. Mục: Trạng thái › · Ưu tiên › (chọn ngay trong menu) · Đổi hạn… (mở lịch tại chỗ) · Dời hạn › Hôm nay / Ngày mai / Thứ Hai tuần sau (`nextMondayStr`, có test) · Thêm việc con (mở bảng việc con + focus ô thêm) · Nhân bản (kèm thẻ) · Chép tên việc · Xoá (hỏi lại). Việc đã xong ẩn Đổi / Dời hạn. Token `--am-*` map sang `--tk-popover-*` để menu theo theme trang Nhiệm vụ.
- **Menu thao tác dùng chung `ActionMenu` + menu ⋯ / chuột phải cho bài trong Danh sách Kiến thức (`ActionMenu.jsx` + `action-menu.css` + `usePopoverShell.js` mới, `KBListView.jsx`, `CollectPage.jsx`, `collect.css`, `TaskFloatingPopovers.jsx`):** hai nút Sửa / Xoá hiện khi rê vào thẻ bài thay bằng nút ⋯ mở menu: Sửa · Chuyển chủ đề › (chọn chủ đề ngay trong menu) · Gắn vào việc… · Tạo việc từ bài · Chép [[liên kết]] · Xoá. Chuột phải vào thẻ mở cùng menu tại con trỏ thay cho menu của trình duyệt. Màn cảm ứng luôn hiện nút ⋯. Hook đóng-khi-bấm-ngoài / Esc / đẩy vào màn hình tách khỏi `TaskFloatingPopovers.jsx` thành `usePopoverShell` để popover Nhiệm vụ và `ActionMenu` dùng chung. Bộ chọn việc của trang đọc tách thành `KBTaskPicker.jsx` (mới) để menu ⋯ dùng chung; `taskDue` chuyển sang `kanbanUtils.js`. Sửa kèm: nhấn Enter trên nút trong thẻ bài không còn mở luôn trang đọc.
- **Kiến thức — khối code trang đọc tô màu cú pháp (`KBCodeBlock.jsx` mới, `KBReaderView.jsx`, `TiptapEditor.jsx`, `kb-tokens.css`):** bài Markdown (rehype-highlight) và bài Visual (CodeBlockLowlight) cùng một kiểu: khung có nhãn ngôn ngữ + nút Copy, màu theo token Kiến thức (thêm `--kb-syn-fn` cho tên hàm), tự đoán ngôn ngữ khi không ghi. Dependency mới: `lowlight`, `rehype-highlight`, `@tiptap/extension-code-block-lowlight` (bộ 37 ngôn ngữ ~52 KB nén, chỉ tải ở trang Kiến thức).
- **Tiptap thôi nằm trong bundle chính (`ShortcutsModal.jsx` mới, `Navbar.jsx`, `TiptapEditor.jsx`):** bảng phím tắt của Navbar tách khỏi `TiptapEditor.jsx`. Trước đây Navbar import tĩnh nó nên cả Tiptap (StarterKit, bảng, ảnh, YouTube, MediaNode…) tải ở mọi trang dù trình soạn / trang đọc đã `lazy()`. Giờ Tiptap chỉ tải khi mở trình soạn hoặc bài Visual. `tiptap.css` vẫn ở bundle chính (ShortcutsModal import) nên thứ tự CSS không đổi; chỉ `url-input-popover.css` (selector riêng) chuyển theo trình soạn.
- **Gắn bài viết Kiến thức vào việc, từ cả hai phía (`LinkPicker.jsx` + `link-picker.css` mới, `TaskDetailDrawer.jsx`, `TaskCard.jsx`, `KBReaderView.jsx`, `CollectPage.jsx`, `TasksPage.jsx`, `useUserTasks.js`, `useCollections.js`, `kbDeriveUtils.js`):** trước đây không có chỗ nào trong app để gắn (modal cũ không được mở ở đâu). Ngăn chi tiết việc có mục **Bài viết**: thẻ bài (chủ đề · loại · phút đọc, bấm mở trang đọc, X bỏ gắn), nút "Gắn bài viết" mở bộ chọn, "Viết bài mới cho việc này" mở trình soạn với tên việc, lưu xong tự gắn. Thẻ Kanban / hàng danh sách có chip số bài. Trang đọc: cột phải **Nhiệm vụ liên kết** hiện trạng thái + hạn từng việc (bấm mở ngăn việc đó ở Nhiệm vụ), "Gắn vào việc" và "Tạo việc từ bài này". Bộ chọn dùng chung: ô tìm không dấu, nhóm Đã gắn / Gợi ý (trùng chữ với tên — `suggestByTitle`, có test) / Gần đây, `↑↓` `Enter` `Esc`. Hai trang chuyển nhau qua `location.state` (`openTaskId`, `openArticleId`, `newArticleForTask`). `linkCollection` / `unlinkCollection` nhận object bài thay cho id + tên.
- **Body — chi tiết mới của giao diện Ngân hà:** nút trạng thái hôm nay trên header (Buổi dở / Bắt đầu / Đã tập / Mở lộ trình), Chòm sao tuần + Quỹ đạo hôm nay ở Tổng quan, biểu đồ kcal 7 ngày ở Dinh dưỡng (`sumKcalByDay`, có test), đồng hồ BMI theo vùng, màn xong buổi "Sao {thứ} đã sáng" có pháo sao (RNG hạt cố định, tắt khi bật Giảm chuyển động), thanh đoạn tiến độ theo bài ở màn tập.

### Changed
- **Kiến thức — modal "Liên kết bài viết" chọn được nhiều bài (`KBLinkModal.jsx`):** bấm một bài trước đây nối xong là đóng modal; giờ modal giữ mở, bấm từng dòng để nối / gỡ, nhãn "đã nối" đổi ngay; đóng bằng Esc hoặc bấm nền.
- **Kiến thức — Danh sách gom bộ lọc vào nút "Bộ lọc" (`KBListView.jsx`, `CollectPage.jsx`, `kbDeriveUtils.js`, `ActionMenu.jsx`):** nút viền "↔ Có liên kết" đứng đầu hàng thay bằng nút phễu chữ trơn (`.kb-seg--quiet`) sau cụm Nhóm theo, mở menu: Có liên kết `[[ ]]` · Có nhiệm vụ · Có ghi chú (MỚI, `filterArticles` thêm `withTasks` / `withNotes`, có test) · Thời gian lưu 7 / 30 / 90 ngày qua / Cũ hơn 90 ngày (tham số `time` có sẵn, trước chưa có giao diện). State lọc gộp thành `listFilters`; "Xoá lọc" xoá cả bộ lọc trong menu. `ActionMenu` thêm nhãn nhóm (`heading`) và mục bật / tắt (`checked` → `menuitemcheckbox`). Quầng màu sau tên chủ đề (`collect.css` `.kb-topic-head::before`) thôi đặt tâm ở góc khung — trước lộ cạnh trên / trái thẳng thành góc vuông — giờ tâm nằm sau tên và mờ hết trước mép.
- **Finance — Cho vay và Khoản vay có thanh thời hạn (`RecurringScreen.jsx` `LendDetail`, `LoanDetail`):** panel chi tiết thêm khung "Thời hạn N ngày" (cùng `ProgressBox` với thanh kỳ hạn của sổ): % ngày đã trôi tới mốc. Cho vay: "Cho mượn …" → "Hẹn …", lùi hẹn thì tính tới hẹn mới; khoản không hẹn ngày hoặc đã thu xong thì không hiện. Khoản vay: "Vay …" → "Tất toán …", cần đủ Ngày vay + ngày tất toán, đã tất toán thì không hiện; khung "Kỳ x / y" bên dưới đổi đầu phải thành "Còn N kỳ" (ngày tất toán đã ở khung thời hạn). Quá mốc là 100%.
- **Finance — dòng cho vay trong danh sách Hub ghi “đã lùi hẹn N lần” (`recurringHub.js`):** khoản đã bấm *Lùi hẹn* thì dòng phụ thêm số lần lùi, và dòng xổ ra được như quỹ (`RecurringScreen.jsx`, `openFunds` → `openRows`): mỗi lần lùi là một dòng con chỉ đọc (`.fin-hub__row.is-log`) — ngày bấm, hẹn mới, hẹn cũ + lý do, số ngày lùi thêm. Mục *Lịch sử lùi hẹn* trong panel giữ nguyên (điện thoại ẩn dòng phụ nên vẫn cần).
- **Finance — mọi chỗ xổ ra thành kiểu nhánh cây (`RecurringScreen.jsx`, `ListScreen.jsx`, `ReportScreen.jsx`, `recurringHub.js`, `finance.css`, `finance-list.css`, `finance-report.css`):** dòng con trước đây trông như dòng ngang hàng, khó biết thuộc dòng nào. Giờ dòng cha đang mở đổi mũi tên sang màu loại/nhóm (Hub thêm vòng màu quanh icon) và có nhánh 2px màu đó chạy xuống, rẽ vào từng dòng con, dòng cuối bo góc — desktop lẫn điện thoại. Áp cho: Định kỳ (quỹ → sổ, cho vay → lùi hẹn, và MỚI: hóa đơn → 3 kỳ gần nhất đã trả/bỏ, `item.log` từ `buildHubItems`), Giao dịch (gom cụm → món; chip "GOM CỤM 2" thành "2 món" cùng màu nhóm, bỏ token `--nhip-cluster-*`), Báo cáo (nhóm → danh mục con, và bảng chênh lệch kỳ). Lịch sử lùi hẹn chuyển từ JSX vào `recurringHub.js` để hóa đơn và cho vay dùng chung một kiểu dòng chỉ đọc.
- **Finance — Giao dịch: món mua 1 cái không in đơn giá trùng thành tiền nữa (`ListScreen.jsx`):** chỉ hiện "2 × 22.000đ" khi mua nhiều; tên món thẳng cột tiêu đề, thành tiền thẳng cột số tiền cha.
- **Kiến thức — bỏ kiểu bài Podcast, Kiểu thành một nút (`KBEditorView.jsx`, `useRandomPodcast.js`):** hàng tab Bài viết / Trích dẫn / Podcast trong trình soạn thay bằng một nút bật / tắt "Trích dẫn" (`.kb-chip`, `aria-pressed`), tắt = bài thường. Trình phát podcast nổi tự bốc bài có link âm thanh (`contentKind` = `audio`: mp3…, link Drive không có `#video`) thay vì bài đánh dấu Podcast. Bài cũ mang `podcast` được coi là Bài viết; không đổi schema, không cần migration.
- **Kiến thức — khối rộng trang đọc thẳng lề với chữ (`collect.css`):** code, bảng và ảnh ở cấp đầu bài không còn tràn đều hai bên (lệch khỏi lề chữ, và khối code mới bọc `.kb-code` đã lọt khỏi selector cũ). Giờ thẳng lề trái với cột chữ 760px, nới sang phải hết phần trống của vùng đọc (`min(50cqw + 380px, 100cqw, 1200px)`); màn hẹp chỉ bằng cột chữ. Cột chữ giữ 760px.
- **Màn đăng nhập "Đèn pin" (`AuthModal.jsx`, `auth.css`, `public/art/auth/`):** thay popup đăng nhập cũ bằng màn phủ toàn màn hình: tranh phong cảnh + card kính 2 panel, tông xanh trời / xanh ngọc riêng, không theo theme app. Bấm nút ở cuối ô mật khẩu (chú thích "Soi mật khẩu bằng đèn pin") → trời chuyển đêm, đèn pin theo chuột, chữ mật khẩu chỉ hiện chỗ có ánh sáng; cú trên ô tên đăng nhập hiện ra và nhìn theo đèn. Đăng ký / Quên mật khẩu / Đặt lại mật khẩu dùng cùng card (bỏ thanh tab, chuyển bằng link dưới form). Logic Supabase giữ nguyên. Đóng bằng nút X hoặc `Esc`. 12 hình SVG do user cung cấp (bản thiết kế của user). Ô nhập màn đăng nhập dùng class riêng `.auth-entry`; `.auth-input` dùng chung của TaskForm / SubtaskList giữ nguyên. Tài liệu: `DESIGN.md` (Auth + ngoại lệ kính mờ).
- **Body đổi sang phong cách "Ngân hà" (`body.css`, `BodyPage.jsx`, `src/components/body/*`, `useNutrition.js`, `bodyMetrics.js`, `workoutLogic.js`):** tối là đêm sao (kính mờ trên desktop, lớp nổi nền đặc), sáng là "Bình minh" pastel; token `--body-*` mới, chip / nút chính gradient / thẻ dùng chung, màu theo ý nghĩa qua `--dc`, bỏ hex rải rác. Giữ đủ tính năng của 7 màn + màn tập. Hình cơ thể 3D (three.js) thay bằng hình 2D SVG dùng chung `MuscleAnatomy2D` + `muscleFigureFills`, nguồn hình `react-body-highlighter` v2.0.5 (MIT, https://github.com/GV79/react-body-highlighter). Thư viện bài thành lưới thẻ 2 cột + chi tiết dạng hero; modal chi tiết bài và trình phát video bỏ inline style. Màn tập phủ lớp mờ lên trời, vòng set 400px, màn nghỉ vòng 340px. Tài liệu: `DESIGN.md` (Body (Ngân hà)), `FEATURES.md`, plan `docs/PLAN_BODY_NGAN_HA.md`.

### Fixed
- **Kiến thức — "Liên kết bài viết" trong trình soạn bấm không ăn, bài Trực quan bị hỏng khi nối (`kbDeriveUtils.js`, `CollectPage.jsx`, `KBEditorView.jsx`, `TiptapEditor.jsx`):** hộp này luôn gắn với bài ĐÃ LƯU nên trong trình soạn bài mới bấm không làm gì; bài cũ thì ghi thẳng vào DB rồi bị bản nháp đè khi bấm Lưu. Nay trình soạn tự vẽ hộp và nối / gỡ trên bản nháp (hiện ngay trong khung soạn, lưu cùng bài). Nối trước đây cộng chuỗi `Liên quan: [[…]]` thẳng vào JSON của bài Trực quan (Tiptap) → thân bài hỏng; hàm thuần mới `toggleWikiLink` sửa trên cây node (Markdown giữ cách cũ), gỡ thì bỏ dòng "Liên quan" và giữ chữ ở chỗ khác trong bài (bỏ ngoặc) thay vì xoá mất chữ. Có test. Trình soạn và trang đọc Trực quan giờ vẽ lại khi thân bài đổi từ ngoài (trước chỉ đọc nội dung lúc mở). Bài đã hỏng trước bản sửa: chạy một lần `data/repair_v6.37.0_kb_tiptap_wikilink.sql` (tách JSON gốc, đưa các dòng "Liên quan" thành đoạn văn).
- **Finance — thẻ "Đáng chú ý" ở Giao dịch gán sai nhóm (`ListScreen.jsx`):** câu lấy nhóm của giao dịch ĐẦU TIÊN trong ngày chi nhiều nhất rồi gán cả tổng ngày cho nó ("Ăn uống ngày 06/11 cộng lại 9.510.000đ" dù phần lớn là khoản khác). Giờ ghi "Ngày 06/11 chi … — bằng …% cả kỳ, nhiều nhất là <nhóm> <số của nhóm>" ("toàn bộ là …" nếu cả ngày một nhóm). % tính trên tổng chi cả kỳ thay vì tổng đang lọc (có lọc thì từng vượt 100%).
- **Kiến thức — dán chữ vào trình soạn Trực quan bị mờ gần như không đọc được (`TiptapEditor.jsx`):** chữ copy từ web / Docs mang màu inline (xám, trắng, đen) và màu này được giữ khi dán; luật gỡ màu chìm (`migrateTiptapDoc`) trước chỉ chạy lúc mở bài. Nay chạy cả lúc dán (`transformPasted`), màu nhấn (tím, đỏ…) vẫn giữ. Có test.

### Removed
- **Body:** `MuscleBodyCanvas.jsx` và dependency `three`.
- **Tasks:** `LinkKBModal.jsx` (không được mở ở đâu; thay bằng `LinkPicker`).

## v6.36.0 — 2026-11-08

### Added
- **Knowledge — Sổ lệnh (`KBSnippetsView.jsx`, `useSnippets.js`, `snippetUtils.js`, `KBSidebar.jsx`, `CollectPage.jsx`, `collect.css`, migration `20261108000000_knowledge_snippets_v6_36_0.sql`):** nơi cất lệnh / đoạn code theo việc cần làm ("Đổi đuôi hàng loạt file" → `ren *.png *.jpg`), thay cho file `.txt` rải rác. Kiểu xem thứ 6 của Knowledge (`G` `S`, tab "Lệnh" trên điện thoại): hàng gọn một dòng có nút Copy, bấm hàng mở cả lệnh + ghi chú nhiều dòng (liệt kê chỗ cần sửa) + cảnh báo; nhóm tự đặt (chữ tự do, thu gọn được), chip lọc công cụ, mục Hay dùng theo số lần copy. Ô tìm của cột trái tìm không dấu trong tên / lệnh / ghi chú; nút ＋ và `N` mở form Thêm lệnh tại chỗ. Bảng mới `snippets` (RLS own-row, grant chỉ `authenticated`), không đụng bảng cũ. Có test. **Cần chạy migration** trước khi dùng.

## v6.35.0 — 2026-11-05

### Added
- **Finance — Lùi hẹn khoản cho vay có lịch sử (`RecurringScreen.jsx` `PostponeBlock` / `LendDetail`, `financeLogic.js` `postponeChoices` + `postponeLending`, migration `20261105000000_finance_lending_due_history_v6_35_0.sql`):** trước đây người vay xin khất thì chỉ có cách bấm Sửa đổi ngày — hẹn cũ mất, không biết đã khất mấy lần. Nay panel cho vay có nút **Lùi hẹn**: khối cùng khuôn `.fin-pay` (hẹn mới + chip +1 tuần / +2 tuần / +1 tháng tính từ ngày xa hơn giữa hẹn cũ và hôm nay, lý do tùy chọn, Ctrl+Enter / Esc). Một lệnh update đổi `due_on` và nối `{ from, to, reason, at }` vào cột mới `finance_lendings.due_history` (JSONB mảng, additive, idempotent). Dòng Hẹn trả ghi “đã lùi N lần”, mục xổ *Lịch sử lùi hẹn* dùng lại hộp `.fin-explain`. Có test. **Cần chạy migration** trước khi dùng.

## v6.34.0 — 2026-10-26

### Added
- **Hiệu ứng lan tròn khi đổi theme (Circular Reveal Transition):** Sử dụng View Transitions API (`document.startViewTransition`) kết hợp CSS `clip-path` và Web Animations API animate hình tròn lan tỏa từ tâm nút bấm ra toàn màn hình (`ThemeContext.jsx`, `global.css`). Tự động bỏ qua hiệu ứng khi bật cài đặt "Giảm chuyển động".
- **Nút chuyển đổi Dark/Light mode Trời Đêm ⇄ Hoàng Hôn trên desktop (`Navbar.jsx`, `navbar.css`):** Thay nút tròn đơn sắc ở thanh bên desktop bằng nút switch Day/Night sky thuần CSS sống động; nền chuyển giữa bầu trời sao đêm và mây hoàng hôn, núm trượt biến hình giữa Mặt Trăng miệng núi lửa và Mặt Trời hoàng hôn rực rỡ với hiệu ứng nảy đàn hồi. Tự động co tỉ lệ khi thu gọn sidebar thành rail 64px.
- **Cài đặt Giảm chuyển động (`SettingsPage.jsx` → Chung, `ThemeContext.jsx`):** một công tắc cho toàn app, mặc định tắt, lưu `vl_reduce_motion`; bật thì `<html data-reduce-motion>`.

- **Knowledge — sửa khối media khi soạn (`MediaNode.jsx`, `tiptap.css`):** khối media (Drive / YouTube / mp3) là một khối liền, không gõ vào được — trước đây muốn đổi link phải chọn khối bằng phím rồi xoá, dán lại. Nay trong trình soạn trên mỗi khối có một thanh: ô link (sửa rồi `Enter` / bấm ra ngoài là đổi, link Drive chuẩn hoá như nút chèn) + nút thùng rác xoá khối. Trang đọc không có thanh này.
- **Knowledge — Thùng rác (`useCollections.js`, `CollectPage.jsx`, `KBTrashView.jsx`, `KBSidebar.jsx`, `collect.css`):** Xoá (trang đọc, rê chuột ở Danh sách, `Backspace`, chọn nhiều) giờ chỉ đổi `status` sang `archived` (CHECK sẵn có, không đổi schema) — không hỏi xác nhận vì lấy lại được. Mục **Thùng rác** cuối danh sách chủ đề ở cột trái / viên chủ đề trên điện thoại (chỉ hiện khi có bài): Khôi phục, Xoá vĩnh viễn, Dọn sạch (có xác nhận). `useCollections` tải chung một query rồi tách `items` / `trash`; `moveToTrash` / `restoreFromTrash` / `deleteForever` một request, chuyển ngay giữa hai danh sách. Bài `archived` cũ (từ Inbox) cũng hiện trong Thùng rác. Podcast phát ngẫu nhiên (`useRandomPodcast`) bỏ bài trong thùng rác.

### Changed
- **Finance — Đơn giá trong "Chi tiết từng món" nhận số âm (`currencyUtils.js` `sanitizeSignedDigits` + dấu trong `parseCurrencyInput`, `AddScreen.jsx`, `ListScreen.jsx`):** gõ `-` đầu ô (vd `-350.000`) cho dòng được hoàn / chia đôi; tổng tự trừ vào Số tiền. Chỉ `-` đứng đầu mới là âm. Có test.
- **Finance — khối ghi một kỳ chuẩn hoá theo hộp thoại Sửa (`RecurringScreen.jsx` `PayBlock`, `finance.css`):** "Trả lãi kỳ này", Thanh toán hóa đơn, Trả sao kê, Tất toán gốc, Ghi khoản họ trả trước là một khối chữ nhỏ (10.5–11.5px), nút `--sm`, Nhiệm vụ chen vào hàng nút. Nay là `.fin-pay`: tiêu đề theo việc đang làm (vd "Trả lãi kỳ 11/2026") · trường `fin-sm__*` (ô tiền 44px có ₫, chip ngày / kỳ / nguồn tiền, Nhiệm vụ thành một trường, ghi chú dạng `SmNote`) · chân **Hủy / Xác nhận** nút chính giãn hết hàng. Ctrl+Enter xác nhận, Escape đóng khối. Điện thoại: khối chiếm cả sheet chi tiết (ẩn phần còn lại), thân cuộn, chân dính đáy. Gỡ CSS `.fin-payblock__grid/__dates` và chỗ dùng trong theme sáng / mobile; `.fin-payblock` chỉ còn cho máy tính lãi mất (ForfeitCalc).
- **Nhiệm vụ — popover đổi ngày giờ (`TaskFloatingPopovers.jsx`, `calendarTimeUtils.datePickClick`):** bấm lại chính ngày Bắt đầu khi đang chọn Kết thúc → ô Kết thúc hiện cùng ngày (trước đó ô bị xoá về "Tuỳ chọn", trông như bấm không ăn). Lưu vẫn như việc 1 ngày. Thêm nút ◎ "Hôm nay" ở chân popover: điền hôm nay vào ô đang chọn và nhảy lịch về tháng này. Có test.
- **Không còn theo `prefers-reduced-motion` của trình duyệt:** máy / trình duyệt báo bật là trang Nhiệm vụ mất hết vật bay, hiệu ứng sự kiện (xong việc, nước bắn, bấm trăng, rung cây) và bụi sao mà không có chỗ nào trong app giải thích. `SkyBackground.jsx`, `taskFlyersElf.js`, `FxLabPage.jsx` đọc cài đặt mới; mọi khối CSS `@media (prefers-reduced-motion)` (accounts, collect, dashboard, finance, infotip, landing, navbar, skeleton, sky, tasks, tasks-aurora) đổi thành `:root[data-reduce-motion] …`.
- Tài liệu: `RULES.md` §5, `DESIGN.md`, `ARCHITECTURE.md` (key localStorage), `FEATURES.md`.
- **Vault — field Linked item chưa có link (`AccountDetail.jsx` `LinkEditor`):** ô gõ thường + nút "+ Link an item" thành một `SearchSelect` gõ là gợi ý item (khớp tên và subtitle — gõ SĐT / email ra đúng item), chọn gợi ý thì thành link, gõ tự do vẫn giữ làm giá trị thường. Đã có link thì vẫn "+ Link another item".
- **Vault — mọi ô chọn dùng chung `SearchSelect`:** loại item, kiểu field, Brand (thay `<datalist>`), phương thức đăng nhập mới, kiểu field mới, lọc loại ở đầu danh sách và hai ô thời gian nhớ mở khoá (gom thành `TTL_OPTIONS`). Bỏ CSS `.acc-select*`, `.acc-gate__ttl-select`; kích thước theo `.acc-pick--type / --kind / --tpl / --filter`. `.acc-dialog` mở `overflow` khi menu đang mở như `.acc-panel`.
- **Knowledge — viên chủ đề (`KBTopicSelect` trong `KBTopicPicker.jsx`):** ô Đổi chủ đề ở trang đọc và viên chủ đề hàng trên điện thoại bỏ `<select>` native (menu do trình duyệt vẽ, lệch hẳn giao diện "Cực quang") sang SearchSelect: viên tròn theo màu chủ đề, menu nền đặc có chấm màu từng chủ đề, gõ để lọc. SearchSelect trong `.kb-page` map token sang `--kb-*` (`collect.css`).
- **Knowledge — trang đọc rộng hơn mà chữ vẫn dễ đọc (`collect.css`):** cột chữ giữ 760px; code / sơ đồ ASCII, bảng và ảnh ở cấp đầu bài tràn đều hai bên tới 960px (không quá vùng đọc — `.kb-reader__main` là container, đo bằng `cqw`); cột phải 320 → 360px cho mục lục và sơ đồ Lân cận khỏi chật.
- **Body, Tài khoản, Tài chính và trang chủ dùng chung nền trời của Kiến thức (`BodyPage.jsx`, `AccountsPage.jsx`, `FinancePage.jsx`, `HomeDashboard.jsx`, `body.css`, `accounts.css`, `finance*.css`, `dashboard.css`):** `<SkyBackground calm />` (không vật bay) sau mọi màn; Tài khoản bọc cả màn mở khoá trong `.acc-page`. Header (Body desktop + điện thoại, Tài khoản) trong suốt, bỏ vạch dưới, như Kiến thức; thẻ, cột nhóm, panel giữ nền đặc của từng module nên chữ vẫn rõ; màn đang tập của Body vẫn nền đặc. Thanh trên Tài khoản bỏ chữ "Keyplate / Vault 01" (màn mở khoá vẫn giữ tên), ô tìm gọn 260px lên đầu thanh, cụm nút bên phải, khoảng giữa để lộ trăng + chữ âm lịch; ô tìm nền trong mờ để trên điện thoại trăng sáng xuyên qua. Tài chính cũng dùng nền trời này ở mọi tab và màn chưa đăng nhập (`FinancePage.jsx`, `finance.css`); header `.fin-header` trong suốt, bỏ vạch dưới + kính mờ; Tổng quan (`finance-report.css`) và Giao dịch (`finance-list.css`) bỏ "tấm" nền đặc + viền, header / thanh lọc / biểu đồ nằm thẳng trên trời, nút, ô tìm, thẻ vẫn nền đặc. Trang chủ (Tổng quan Life Hub) cũng trên nền trời, header trong suốt bỏ vạch dưới, bỏ token `--dash-bg`. Nền gốc thành một token `--sky-base` trong `sky.css` (thay `--kb-sky` của Kiến thức). Hook `useIsMobile` thay đoạn `matchMedia` chép tay ở `CollectPage`.
- **Nhiệm vụ — gỡ hai hiệu ứng thiên nhiên "Hồ phát sáng" (`lake`) và "Rêu phát sáng" (`moss`) (`taskNatureFx.js`):** user thấy lạc lõng. Xoá hàm, khỏi `NATURE_TYPES` / `NATURE_POOL`, nhãn FX Lab, keyframe `tkf-nfxTw` chỉ hồ dùng, mục trong `TASK_EFFECTS_SCENARIOS.md` (+ bản tiếng Việt), `FEATURES.md`, `DESIGN.md`. Rêu rủ trên cây của nền Rừng tiên là thứ khác, giữ nguyên.
- **Knowledge — media Google Drive tự nhận audio / video (`MediaPreview.jsx`, `api/stream.js`, `CustomAudioPlayer.jsx`, `tiptap.css`):** `/api/stream?id=…&meta=1` trả `{ mimeType, streamable }` (một lần gọi Drive API như bước kiểm folder sẵn có, không trả nội dung, nên không giới hạn folder). File trong folder app → thanh audio hoặc `<video>` đúng tỉ lệ file (hết khung đen 360px thừa); ngoài folder nhưng chia sẻ bằng link → iframe Drive cỡ theo loại (audio 160px thay 80px bị cắt, còn lại 16:9). Chỉ file riêng tư (hoặc `npm run dev` không có `api/`) mới còn nút chọn tay, gọn thành `.kb-seg` "Audio | Video", bỏ nhãn "Định dạng:". Link `.mp3/.mp4` trực tiếp theo đuôi file, không còn nút chọn. Thanh audio dùng token `--kb-*` (theme sáng có lại vạch thời gian), bỏ class `.card` (nhảy khi rê chuột + `backdrop-filter`) và nhánh iframe dự phòng màu đỏ; xoá CSS `.kb-media-toggle-*`, `.kb-audio-player--iframe-fallback`.
- **Knowledge — bỏ "Ghi chú của tôi" (`CollectPage.jsx`, `KBSidebar.jsx`, `KBOverview.jsx`, `KBListView.jsx`, `kbDeriveUtils.js`):** tiêu chí "bài không có link" không phân biệt được bài tự viết với bài copy dán không kèm link. Bỏ mục ở cột trái, lựa chọn trong viên chủ đề điện thoại, thẻ ở Tổng quan, tham số `mine` của `filterArticles`, `isMine` (điều kiện "Gặp lại hôm nay" viết thẳng trong `pickResurface`), CSS `.kb-side__mine-icon`, `.kb-ov-card--mine`, `.kb-ov-card__quote`. Chỗ đó giờ là Thùng rác.
- **Knowledge — bớt khung trên trời (`KBOverview.jsx`, `KBListView.jsx`, `KBCanvasView.jsx`, `collect.css`):** bỏ bầu trời nhỏ đóng khung ở Tổng quan (đã có "Mở bầu trời ↗"); đầu danh sách bỏ vạch dưới và nhãn "Thẻ"; Canvas bỏ thanh header (chữ "Canvas" + nền mờ), ba nút nổi góc phải trong suốt.

### Fixed
- **Finance desktop — khối ghi kỳ đè biểu đồ "3 kỳ gần nhất" + bảng, nút Xác nhận trôi khỏi màn (`finance.css` `.fin-pay`):** `.fin-pay` có `min-height: 0` trong panel chi tiết (flex cột, cố định cao, tự cuộn) nên bị co còn mỗi tiêu đề, thân form tràn đè các khối dưới; và form dài đẩy Hủy / Xác nhận xuống dưới màn, phải cuộn cả panel mới thấy. Nay desktop dùng chung cách của điện thoại: đang ghi kỳ thì panel chỉ còn đầu + khối trả sát mép, thân cuộn, chân ghim đáy panel. Các rule `:has(> .fin-pay)` ra khỏi khối ≤768px, gộp vào `.fin-pay` gốc (bỏ viền / bo 12px).
- **Finance điện thoại — hộp thoại chồng lên sheet bị giật / nháy (`RecurringScreen.jsx`, `ListScreen.jsx`, `AnalyzeScreen.jsx`, `finance.css`, `finance-list.css`):** (1) Định kỳ & Quỹ: bấm Sửa / Thêm sổ trên sheet chi tiết, hộp thoại (sheet 94dvh) chạy animation chung của `GenericModal` — nhích 12px + phóng 0.97 với overshoot — đúng lúc ô tên tự focus bật bàn phím, iOS cuộn để lộ ô → cả sheet giật. Nay hộp thoại Thêm/Sửa và sổ trượt thẳng từ đáy (`fin-sheet-up`, cùng đường cong với sheet); ô nhập trong hộp thoại Sửa, khối ghi kỳ, form sổ / góp-rút / đáo hạn không tự focus trên điện thoại (`useIsMobile`). (2) Giao dịch: bấm "Sửa khoản này" gỡ sheet chi tiết ra (lớp tối tắt) rồi mở ngăn sửa trượt ngang từ phải (lớp tối bật lại) → nháy + giạt; Hủy thì sheet trượt lên lại từ đầu. Nay sheet ở lại dưới (`suspended` để Escape chỉ đóng form sửa), form sửa là sheet đáy 94dvh trượt lên đè, có thanh kéo; lớp phủ sửa z 1010 ở ≤900px để nằm trên sheet (z 1000). (3) Sheet / thân hộp thoại `overscroll-behavior: contain`, lớp tối `touch-action: none` — cuộn tới mép không kéo trang phía sau; sheet Giao dịch 88vh → 92dvh (iOS không còn cắt mép trên) + chừa safe-area đáy.
- **Vault — dòng phụ của item rỗng khi email đăng nhập là link (`vaultLogic.itemSubtitle`):** "Email address" link tới hộp thư Gmail thì value rỗng nên danh sách, gợi ý Linked item và chip link không hiện email nào (hai item cùng tên không phân biệt được). Nay field nhận diện là link thì lấy dòng phụ (hoặc tiêu đề) của item được link, một cấp. Có test.
- **Knowledge — link YouTube có `&list=…&index=…` (`MediaNode.jsx`, `tiptap.css`):** regex dán link dừng ở 11 ký tự ID nên đuôi `&list=…` sót lại thành dòng link riêng dưới khối video → regex ăn trọn link. Khung `.kb-video-embed` chưa có CSS nên iframe giữ cỡ mặc định 300×150 → 16:9 full cột. Bài đã lưu trước còn dòng thừa phải xoá tay.
- **Knowledge — Hoàn tác xoá làm mất dữ liệu của bài (`CollectPage.jsx`):** xoá cũ là xoá thật rồi "Hoàn tác" chèn lại một bài mới — mất ghi chú (cascade), thẻ, liên kết task, id và ngày tạo thành hôm nay; xoá hàng loạt gọi xoá từng bài tuần tự. Nay Xoá / Hoàn tác chỉ đổi `status` (một request cho cả loạt).
- **Knowledge — chọn Audio / Video ghi sai chỗ (`CollectPage.jsx`, `KBReaderView.jsx`, `MediaNode.jsx`):** ở media đầu bài, `onUpdateUrl(oldUrl, newUrl)` bị gọi một tham số nên ghi `url: undefined`; ở link Drive trong thân bài Markdown thì ghi đè link chính của bài. Nay `onUpdateUrl(url)` chỉ cho link chính; nút chọn chỉ hiện ở nơi lưu được (media đầu bài, khối media khi đang soạn).
- **Knowledge — ô URL trong trình soạn bị cụt (`collect.css`):** `.kb-editor__url` cố định 180px nên link Drive / YouTube chỉ thấy `https://drive.google.com/fi`; nay giãn hết phần còn lại của hàng.
- **Hiệu ứng chuyển trang không chạy lại khi đổi trang (`App.jsx`):** commit `999b253` xoá mất `useLocation()` nên `AppShell` đọc nhầm `window.location` và không re-render khi điều hướng → key `.page-transition` đứng yên. Dùng lại `useLocation()`.
- **Hiệu năng tải nhẹ (`App.jsx`, `LandingPage.jsx`, `useWorkouts.js`, `index.html`, `sw.js`):** `HomeDashboard` thành chunk lazy (khách không tải hook của mọi domain); `GlobalAudioPlayer` chỉ mount khi đã đăng nhập (khách không còn query `collections`); `useWorkouts` bắn routines / sessions / sets / custom exercises cùng lúc (`Promise.all`) thay vì 5 lượt nối đuôi; `PageMeta` gán title trong `useEffect`; xoá `favicon.svg` 129 KB (chỉ bọc một PNG base64, không phải vector) — dùng `favicon.png` sẵn có.

## v6.33.0 — 2026-10-25

### Added
- **Nền trời dùng chung (`SkyBackground.jsx`, `sky.css`):** `TaskSkyBackground` đổi tên thành `SkyBackground` và tách CSS nền ra `sky.css` để module khác import được (Nhiệm vụ, Kiến thức, FX Lab). Prop `calm` tắt vật bay và bụi sao theo chuột. Sao băng đổi sang vệt sáng mint của bản thiết kế Kiến Thức (góc 32°).
- **Knowledge — cột trái (`KBSidebar.jsx`, thay `KBSubHeader.jsx`):** tìm, Viết bài mới, 5 kiểu xem (rê chuột hiện phím), danh sách chủ đề có số bài (0 bài thì mờ, Chưa xếp chỉ hiện khi có), **Ghi chú của tôi**. Bảng phím tắt mở bằng `?` (không thêm nút, menu tài khoản đã có Phím tắt). Máy tính bảng hẹp (769–860px): thanh trên với hai hàng viên cuộn ngang.
- **Knowledge — điện thoại một header (`KBSidebar` `isMobile`, `Navbar.jsx`, `navbar.css`, `QuickCapture.jsx`):** như Finance, ẩn thanh Life Hub + tab đáy chung ở `/collect` khi đã đăng nhập (`body.in-knowledge-workspace`). Trên là một hàng trong suốt: ô tìm · viên chủ đề (select native thay hai hàng viên kiểu xem / chủ đề) · nút ＋ Viết bài mới. Đáy là tab riêng: Home · Tổng quan · Danh sách · Gallery · Sơ đồ · Canvas. Nút tròn QuickCapture ẩn ở `/collect`. Viên chọn chủ đề `kb-reader__topic` đổi tên `kb-topic-select`, dùng chung trang đọc và hàng trên.
- **Knowledge — Danh sách 4a (`KBListView.jsx`, `kbDeriveUtils.groupArticles`):** đầu danh sách luôn có (tên in nghiêng theo màu chủ đề, số bài, định nghĩa, Xếp nhanh / Quản lý chủ đề, hàng thẻ + Quản lý thẻ) là dải mở không đóng khung như bản thiết kế; một hàng **↔ Có liên kết** (`filterArticles` nhận `linked`) · **Nhóm theo** Tháng / Chủ đề / Không · sắp xếp · Chọn, nhóm thu gọn được; thanh chọn nhiều nổi dính đáy; trạng thái trống của chủ đề có "Xếp nhanh · N bài chờ". Nhóm tính ở `CollectPage` nên `J`/`K` và ↑ ↓ ở trang đọc đi đúng thứ tự đang hiện.
- **Knowledge — Quản lý chủ đề 4b (`KBTopicModal.jsx`, `useCollectionTopics.reorderTopics`):** kéo ⋮⋮ đổi thứ tự (pointer events, chạy cả cảm ứng; ↑ ↓ khi tay cầm được chọn), quả cầu màu mở bảng màu, sửa tên / định nghĩa tại chỗ, nhãn "Đang xem", Gộp / Xoá hiện khi rê (cảm ứng: ⋯); ô thêm có 7 màu, mặc định màu chưa dùng.
- **Knowledge — Tổng quan 1a:** lời chào theo giờ + bầu trời nhỏ (bài có liên kết sáng và nối thành chòm, bấm → Sơ đồ); Xếp nhanh có vạch tiến độ và lưới chủ đề có phím số; Gần đây 5 bài có loại · chủ đề · ngày.
- **Knowledge — trang đọc:** phím `F` đọc tập trung giờ chạy thật (trước chỉ có chữ trên nút); thanh trên trong suốt với hai cụm viên nổi (trời và trăng hiện phía sau, bỏ đường dẫn vì tiêu đề đã ở H1 và chủ đề ở viên; điện thoại một hàng); "+ Gán chủ đề" mở thẳng ô chọn; cột phải thêm **Lân cận** (sơ đồ sao nhỏ) và nhãn cùng chủ đề / cùng nguồn / cất cùng lúc ở Xung quanh.
- Bài mới viết khi đang xem một chủ đề thì mặc định vào chủ đề đó.

### Changed
- **Knowledge — giao diện "Cực quang"** (bản thiết kế "Kiến Thức Redesign" 1a/2a): token `kb-tokens.css` viết lại (trời đêm, nhấn mint `#6EF2C7`, phụ violet / vàng; bản sáng là trời bình minh / hoàng hôn, nhấn violet), tiêu đề Spectral có chân với phần nhấn in nghiêng tô màu ("Kho Tàng *Kiến Thức*", tên bạn ở lời chào, tên chủ đề theo màu chủ đề) — Unbounded của bản thiết kế trông thô nên không dùng; `--kb-gold` ấm hơn (`#E3AC64`), chữ Be Vietnam Pro, bỏ nhãn mono viết hoa; `collect.css` viết lại toàn bộ. Không `backdrop-filter` (trời phía sau chuyển động), hộp thoại nền đặc.
- **Knowledge — Sơ đồ thành "bầu trời":** sao to theo số nối và sáng màu chủ đề, cạnh `[[ ]]` liền / cạnh thẻ chung đứt vàng, sao đang chọn có vòng violet; bấm sao không còn làm mô phỏng chạy lại từ đầu; cột phải có "Sao sáng nhất". Điện thoại: cột phải xuống dưới thay vì bị ẩn.
- **Knowledge — Gallery:** thẻ so le, tiêu đề lên đầu, trích tối đa 4 dòng, chân thẻ là chủ đề + số liên kết. **Canvas:** đổi màu theo bảng mới, màu node lấy theo loại lúc vẽ (node cũ còn lưu màu cũ).
- **Icon Kiến thức** đổi thành quyển sách mở (Navbar, Trang chủ, Landing); bỏ icon `brain` khỏi `AppIcon`.
- `useCollectionTopics`: `moveTopic(id, dir)` thay bằng `reorderTopics(ids)`.
- Tài liệu: `MODULE_KNOWLEDGE.md`, `FEATURES.md`, `DESIGN.md` (contract Knowledge, nền trời), `ARCHITECTURE.md`, `RULES.md` #15.

### Fixed
- **Knowledge — danh sách nhảy khi lọc / đổi kiểu xem:** hàng thẻ ở đầu danh sách đếm theo kết quả lọc nên bật Loại / Có liên kết là hàng thẻ biến mất, cả danh sách giật lên; nay đếm theo phạm vi (`scopeTagCounts`). "Có liên kết ✓" / "Thôi chọn" đổi chữ đẩy nút cạnh → giữ nguyên chữ, trạng thái bằng màu. Danh sách / Tổng quan / Gallery rộng khác nhau (1040 / 1120 / 1280px) → chung 1280px (bằng Gallery, rộng nhất); `scrollbar-gutter: stable` để danh sách ngắn không dịch ngang.
- **Bài Visual chữ chìm trên nền tối (`kbDeriveUtils.migrateTiptapDoc`, `TiptapEditor.jsx`):** màu chữ dán từ web / Docs (xám, đen, xanh than…) lọt qua danh sách trắng cũ nên thân bài gần như không đọc được. Nay gỡ mọi màu inline xám / đen / trắng / quá tối / quá sáng khi nạp bài (đọc và sửa), giữ màu nhấn; bỏ `isMonochromeColor` và 19 rule CSS `span[style*=color]` trong `kb-tokens.css`. Có test.

### Removed
- **Knowledge — lọc Loại ở Danh sách** (tab Tất cả / Âm thanh / Ghi chú… và Nhóm theo Loại): Loại tự suy từ link, với kho thiên về ghi chú gần như không tách được gì và trùng vai Chủ đề; Loại vẫn hiện ở từng bài. Nút "Phím tắt" cuối cột trái (`kb-side__keys-btn`); bỏ `kb-seg__count`, `kb-list-toolbar__row`.
- **Knowledge:** nút `?` nổi góc phải (vào bảng phím tắt bằng `?` hoặc nút ở cột trái); nút "Gắn thẻ" trong chọn nhiều (chỉ mở hộp quản lý thẻ, giờ vào bằng "Quản lý thẻ" ở đầu danh sách); hàng chip chủ đề dưới tiêu đề; các class / token cũ (`--kb-brass`, `--kb-serif`, `kb-subheader*`, `kb-help-btn`, `kb-rail-card*`, `kb-mode-*`, `kb-format-badge`, `kb-crumbs*`, `kb-reader__nav`, `kb-icon-btn--box`…).

### Notes
- Không có migration. Đổi nền trời (sao băng) cần xem trên `/fx-lab` trước khi commit.

## v6.32.0 — 2026-10-25

### Added
- **Knowledge — Chủ đề thay 7 loại (`20261025000000_knowledge_topics_v6_32_0.sql`, `useCollectionTopics.js`, `KBTopicPicker.jsx`, `KBTopicModal.jsx`, `KBSubHeader.jsx`, `CollectPage.jsx`):** bảng `collection_topics` (tối đa 8/user, trigger chặn), cột `collections.topic_id` với FK hai cột `(user_id, topic_id)` `ON DELETE SET NULL (topic_id)` (cần Postgres 15+). Bộ 7 chủ đề khởi đầu định nghĩa một chỗ trong RPC `seed_starter_collection_topics`; gộp chủ đề qua RPC `merge_collection_topics` (một transaction). Migration tạo bộ chủ đề cho user đang có bài và gán theo `type` cũ (`ai` / `entertainment` / `learn` / `idea`) mà không đổi `updated_at`. UI: hàng chip chủ đề dưới tiêu đề lọc mọi kiểu xem; Quản lý chủ đề (đổi tên / định nghĩa / màu / thứ tự / gộp / xoá); chọn chủ đề trong trình soạn thảo có gợi ý; đổi chủ đề ở trang đọc; **Gán chủ đề** hàng loạt (`useCollections.updateItems`, một request); lọc một chủ đề = trang chủ đề có tiêu đề + định nghĩa.
- **Knowledge — tab Tổng quan, màn mở đầu (`KBOverview.jsx`):** Xếp nhanh từng bài chưa có chủ đề trong 30 ngày (chip có phím `1`–`8`, `→` để sau), thẻ các chủ đề, thẻ Ghi chú của tôi, Gặp lại hôm nay (3 bài cũ, cố định trong ngày), Mở gần đây (`localStorage` `vl_kb_recent`). `G` rồi `T` về Tổng quan.
- **Knowledge — Xung quanh ở trang đọc:** cùng chủ đề · cùng nguồn (chủ repo GitHub, trang / nhóm Facebook, tên miền) · lưu gần thời điểm (±7 ngày, khác chủ đề).
- **Knowledge — loại bài tự nhận từ link** (Repo, Video, Bài FB, Âm thanh, Bài viết, Ghi chú, Trích dẫn) cho icon và meta; tiêu đề tự điền từ link khi trống (`guessTitle`). Trình soạn thảo chọn **Kiểu** Bài viết / Trích dẫn / Podcast.
- **`kbDeriveUtils.js`:** `normalizeVi`, `itemPlainText`, `isMine`, `ageDays`, `KIND_META`, `contentKind`, `sourceKey`, `guessTitle`, `quickSortQueue`, `findNeighbors`, `suggestTopic`, `pickResurface`, `pushRecent`, kèm self-check trong `kbDeriveUtils.test.js`.

### Changed
- **Knowledge — tìm kiếm:** không cần dấu, nhiều từ (mọi từ phải khớp), tìm trên `body_text` thay vì JSON thô của bài Visual (gõ "paragraph" không còn khớp mọi bài), trong cả ghi chú cá nhân và tên chủ đề.
- **Knowledge — Danh sách:** bỏ hàng chip 7 loại; dòng meta hiện chủ đề · loại; hàng lọc thẻ chỉ còn thẻ đang được bài Knowledge dùng (trước lẫn thẻ Finance / Tasks); số ghi chú ở dòng bài giờ đúng (trước luôn 0 vì không join).
- **Knowledge — điều hướng:** đọc / soạn xong quay về đúng kiểu xem trước đó; `Esc` ở Sơ đồ / Canvas về Tổng quan; phím tắt trang không chạy khi đang mở hộp thoại; `⌘Z` không cướp hoàn tác chữ khi đang gõ. Bài đang đọc / soạn giữ bằng id, nội dung lấy từ dữ liệu sống (bỏ các chỗ đồng bộ tay). Lưu bài thất bại thì báo và ở lại trình soạn thảo.
- **Knowledge — màu** theo chủ đề ở Gallery / Sơ đồ / trang đọc; `LinkKBModal` dùng icon theo loại bài.
- **`useCollections`:** một query thay chuỗi fallback 3 tầng cho schema trước v4.5; join `collection_notes(content)`.
- **Tài liệu:** gộp `DESIGN_KNOWLEDGE_TOPICS.md` vào `docs/MODULE_KNOWLEDGE.md` (viết lại theo code hiện tại); cập nhật `FEATURES.md`, `DATABASE.md`, `ARCHITECTURE.md`, `DESIGN.md` (contract Knowledge).

### Removed
- **Knowledge:** nút ◇ Nhiệm vụ ở trang đọc (nối bài với task làm từ phía Tasks); hằng `TYPE_GLYPHS` và token `--kb-hue-*`; `src/data/knowledge.json` (không còn ai import từ khi bỏ Inbox). Lớp trạng thái đọc (Đọc xong, Đọc dở, Tiến độ) và Lưu trữ đã thử trong lúc làm v6.32.0 rồi bỏ: Knowledge để xem và đọc, không thêm thao tác quy trình.

### Notes
- Chạy `20261025000000_knowledge_topics_v6_32_0.sql` **trước** khi deploy: lưu bài ghi cột `topic_id`, chưa có cột thì lưu lỗi.

## v6.31.0 — 2026-10-24

### Added
- **Finance — gói Tích lũy An Gia (`migration_v6.31.0_finance_angia_default_fund.sql`, `financeLogic.js` `anGiaPlan`, `recurringHub.js`, `AnalyzeScreen.jsx`, `RecurringScreen.jsx`):** loại nơi gửi thứ 4: gửi lần đầu X (`initial_amount`), góp cố định Y mỗi tháng (`monthly_amount`, ngày góp = ngày gửi), kỳ hạn nhập theo năm (lưu `term` = năm × 12 nên `matures_at` không đổi). Lãi dự kiến = lãi đơn trả cuối kỳ của từng khoản góp tới đáo hạn. Hub đưa kỳ góp tháng này lên dòng quỹ (đủ hay chưa xét `amount` ≥ X + Y × kỳ đã tới hạn); sổ báo "thiếu … tiền góp"; panel sổ có Góp tiền điền sẵn số còn thiếu; đáo hạn chỉ cho rút về. Thêm sổ An Gia mở từ trước thì số đang gửi lấy theo lịch (coi như đã góp đủ tới hôm nay).
- **Finance — quỹ Tích lũy chung (`finance_saving_goals.is_default`, `AnalyzeScreen.jsx`):** "Không gắn mục tiêu (Tích lũy chung)" trước đây lặng lẽ nhét nơi gửi vào quỹ tạo gần nhất (`fin.goals[0]`, kể cả quỹ đã đóng) và khi sửa sổ không gỡ được. Giờ ô quỹ mặc định là **Tích lũy chung** — quỹ riêng, tạo khi lưu lần đầu, mỗi user tối đa một quỹ mặc định đang mở; quỹ cũ giữ nguyên. Ô chỉ liệt kê quỹ đang mở.
- **Vault — nhóm theo mục đích (`vaultLogic.js`, `useAccounts.js`, `AccountsPage.jsx`, `AccountDetail.jsx`, `accounts.css`, `account-templates.json`):** cột nhóm bên trái thay thanh lọc Types/Tags 2 hàng (14/18 item cùng loại ACC nên lọc theo loại gần như không chia được gì). Item có `group` dạng đường dẫn 2 cấp (`Tài chính/Ngân hàng`) trong encrypted payload, không đổi schema; item cũ ở Ungrouped. Gõ nhóm ở chế độ Edit (datalist gợi ý nhóm đã có), đổi nhóm ghi History, tạo item khi đang mở nhóm thì điền sẵn nhóm, tìm kiếm khớp tên nhóm. Icon nhóm suy theo từ khoá (`groupIcons`), màu theo hue của nhóm cha. Vault ≥1180px là cột có chữ, 900–1179px rail icon, <900px dải chip cuộn ngang. Lọc loại thành select ở đầu danh sách, chỉ liệt kê loại đang có item.
- **Vault — "Depends on this" thay "Linked from" (`vaultLogic.js` `dependentsOf`, `AccountDetail.jsx`):** ngoài link thật, ghép theo giá trị — username ngân hàng trùng SĐT của Identity / của item có tiêu đề là SĐT đó thì tính là phụ thuộc (không cần link tay); đi tiếp tới cấp 3 dạng cây (Gmail → ngân hàng → thẻ), BFS chống vòng. Dòng tóm tắt số item bị kéo theo, cảnh báo khi item chỉ đăng nhập bằng mật khẩu. Self-check mới trong `vaultLogic.test.js` (chuẩn hoá nhóm, cây nhóm, +84 ≡ 0, VIB/BIDV cùng username không ghép nhau, vòng link, maxDepth).
- **Vault — màn Roots, bản đồ gốc định danh (`RootMap.jsx` mới, `vaultLogic.js` `rootsOf` / `upstreamOf` / `chainTo` / `untrackedIdentifiers` / `rootKind`, `AccountsPage.jsx`, `useAccounts.js`, `accounts.css`):** mục "Roots" trong cột nhóm → cột giữa là danh sách gốc (Gmail, SĐT, Identity) sắp theo số item phụ thuộc, cột phải là bản đồ: dải số liệu, CHAIN từ gốc phía trên xuống item đang trỏ, *Protected by* → gốc → *Depends on this* (gom theo field), cảnh báo mất gốc. "Not in vault yet": email/SĐT là giá trị của ≥2 item mà chưa có item riêng (secret không bao giờ được quét) — "Add as item" tạo Account có tiêu đề + Username điền sẵn (`createItem` nhận thêm `title`, `values`). Mobile: danh sách gốc → bản đồ xếp dọc. `dependentsOf` trả thêm `parentId`. Self-check mới cho cả 5 hàm.
- **Vault — tách liên kết đăng nhập và liên kết tiền + màn Money links (`vaultLogic.js` `guessLinkKind` / `linkKind` / `moneyLinksOf` / `moneySourcesOf` / `moneyReach` / `moneyMatrix`, `MoneyLinks.jsx` mới, `RootMap.jsx`, `AccountDetail.jsx`, `AccountsPage.jsx`, `accounts.css`):** field *Linked item* có `kind` (`signin` | `money`) trong payload mã hoá, chưa có thì đoán theo nhãn — không migration. Ví liên kết ngân hàng là rủi ro đi NGƯỢC chiều (mất ví → mất tiền ở ngân hàng), trước đây bị tính là "ví phụ thuộc ngân hàng" nên cây Roots sai chiều và bản đồ Email B dừng ở ZaloPay. Giờ `dependentsOf` chỉ đi theo liên kết đăng nhập; bản đồ gốc thêm "Money reachable" + chỉ số Money reach, chain vẽ bước tiền bằng ⇒; trang chi tiết thêm "Can move money out of this" và nhãn → Sign-in / ⇒ Money ở field link; Edit có hai chip → Sign-in / ⇒ Money kèm một dòng chú thích (chỉ hiện khi đã link). Màn Money links: ma trận ví/thẻ × tài khoản, đếm nguồn trên mỗi tài khoản, panel hàng/cột. **Thay đổi hành vi:** field "Bank login" của thẻ giờ là liên kết tiền → thẻ không còn nằm trong cây Depends on this của ngân hàng (chuyển sang Money); test cây 2 cấp đổi fixture sang "Owner account".
- **Vault — loại Email account (EML) + dòng phụ Identity hiện SĐT (`account-templates.json`, `vaultLogic.js` `identifiersOf` / `rootKind` / `mailboxTitle` / `SUBTITLE_LABELS`, `useAccounts.js`, `AccountsPage.jsx`, `RootMap.jsx`, `AccountDetail.jsx`):** template mới Email account (Email address, Password, Recovery email, Recovery phone). Roots nhận hộp thư làm gốc theo field email đầu tiên của EML nên tiêu đề đặt tự do ("Gmail", "Gmail công việc") — trước đây phải đặt tiêu đề là chính địa chỉ; luật cũ vẫn giữ cho item đang có. Recovery phone khớp Identity giữ số đó → hộp thư phụ thuộc SĐT. "Add as item" ở Roots: email → EML tiêu đề theo tên miền (`mailboxTitle`: Gmail / Outlook / Yahoo Mail / iCloud Mail / Proton Mail, lạ thì tên miền) + địa chỉ điền sẵn; SĐT → Identity "Phone · <số>" với Phone numbers điền sẵn (`createItem` điền được field multi). Danh sách gốc và bản đồ hiện địa chỉ thật khi tiêu đề không phải địa chỉ. Identity chỉ có SĐT giờ hiện số ở dòng phụ thay vì chữ "Identity"; thanh copy mobile nhận "Email address".
- **Vault — chuyển nhóm hàng loạt + "+ New group" (`AccountsPage.jsx`, `accounts.css`):** nút **Select** ở đầu danh sách bật chế độ chọn (mỗi dòng thành `<label>` bọc checkbox thật, "Select all N" theo bộ lọc đang xem); thanh **Move to group** dính đáy danh sách (mobile: ghim đáy vault) với ô nhóm có gợi ý — gõ tên mới là tạo nhóm, để trống là về Ungrouped. Ghi tuần tự từng item qua `saveItem` (mỗi item một lần ghi ciphertext có CAS, History ghi "Group changed"), bỏ qua item đã ở đúng nhóm, báo số item lỗi nếu có, xong mở nhóm đích. "+ New group" ở cột nhóm mở chế độ chọn ở All items và đặt con trỏ vào ô tên nhóm (nhóm suy ra từ item nên không có nhóm rỗng).
- **Vault — thời hạn lưu phiên mở khóa (Session TTL) (`vaultCrypto.js`, `useAccounts.js`, `AccountsPage.jsx`, `accounts.css`):** tuỳ chọn ghi nhớ mở khóa có thời hạn trên thiết bị cá nhân (15 phút, 1 giờ, 8 giờ, 1 ngày, 7 ngày, 30 ngày) thay vì bắt buộc gõ lại passphrase dài mỗi lần reload trang. Khóa DEK được lưu tạm có hạn trong `localStorage` (`vl_vault_session_<userId>`), tự động mở két khi F5; tự hủy và yêu cầu gõ lại passphrase khi hết hạn hoặc khi bấm Khóa két / Đăng xuất. Header có nút theo dõi và điều chỉnh thời hạn phiên.
- **Vault — gợi ý tiêu đề + tự điền nhóm (`account-templates.json` `titlePresets`, `vaultLogic.js` `titleSuggestions`, `AccountDetail.jsx`):** ô tiêu đề ở chế độ Edit có danh sách xổ (`<datalist>`, vẫn gõ tên tuỳ ý): tên hộp thư suy từ địa chỉ (Email account) → tên đã dùng trong vault → ~60 dịch vụ hay dùng ở Việt Nam (ngân hàng, ví, email, mạng xã hội, mua sắm, giải trí, nền tảng, VNeID) kèm nhóm. Chọn đúng một tên khi item chưa có nhóm thì nhóm được điền theo (VIB → Tài chính/Ngân hàng). Thêm icon nhóm cho "Mua sắm", "Giải trí". Gợi ý lọc theo loại item theo một quy chuẩn tên: đặt tên Email account chỉ xổ tên hộp thư (Gmail, Outlook…), mục loại khác chỉ xổ tên công ty (Google, Microsoft…) — trước đó xổ cả hai nên dễ có "Gmail" và "Google" cho cùng một loại hộp thư. Đặt tên Email account không còn gợi ý tiêu đề của hộp thư khác (đó là đường "Google" lọt vào): đã có địa chỉ thì chỉ gợi ý đúng tên nhà cung cấp (`@gmail.com` → Gmail), chưa có thì liệt kê nhà cung cấp; để trống tiêu đề hoặc còn "New email account" thì lúc lưu tự đặt theo địa chỉ.
- **Vault — bộ nhóm chuẩn (`account-templates.json` `groupPresets` + `group` trên template, `vaultLogic.js` `groupSuggestions`, `AccountDetail.jsx`, `AccountsPage.jsx`, `useAccounts.js`):** 8 nhóm tên đọc là hiểu: Tài chính (Ngân hàng · Ví điện tử · Thẻ · Đầu tư), Email, Công nghệ (Apple ID, Microsoft, GitHub, ChatGPT…), Mạng xã hội, Mua sắm & giải trí, Công việc, Giấy tờ & SĐT, Wi-Fi & thiết bị. Chọn nhóm bằng một ô chọn cạnh ô loại item (`GroupPicker` trong `AccountDetail.jsx`, dùng chung cho chế độ Edit và thanh Move to group; nhóm có nhóm con gom thành mục Tài chính › Ngân hàng / Thẻ…, New group… để gõ nhóm khác, nhóm đã dùng trong vault đứng trước) thay ô gợi ý `<datalist>` của trình duyệt (hẹp, cắt chữ). Tạo item không đứng trong nhóm nào thì vào nhóm chuẩn của loại (Thẻ → Tài chính/Thẻ, Email account → Email, Identity → Giấy tờ & SĐT, Wi-Fi → Wi-Fi & thiết bị, Server/Database/API key → Công việc). Thêm gợi ý tiêu đề cho Đầu tư và Công việc. Test khoá: mọi nhóm của gợi ý tiêu đề và của template phải nằm trong bộ chuẩn.

### Fixed
- **Vault — ô nhập hiện lịch sử cũ và Chrome đòi lưu secret vào Google Password Manager (`vaultLogic.js` `NO_AUTOFILL`, `AccountDetail.jsx`, `AccountsPage.jsx`, `accounts.css`):** mọi ô nội dung vault có `autoComplete="off"` + cờ bỏ qua cho 1Password / LastPass / Bitwarden / Dashlane; ô secret khi sửa không còn `type="password"` mà che bằng `-webkit-text-security` (`.acc-input--masked`) — Chrome coi ô password biến mất sau khi gõ (bấm Save) là vừa đăng nhập nên đòi lưu, tức chép secret ra kho thứ hai. Ô passphrase mở khoá / đổi passphrase giữ nguyên.
- **Vault — khung không kéo hết chiều cao khi danh sách ngắn (`accounts.css`):** sau khi bỏ thanh lọc, body rơi vào hàng `auto` của lưới `.acc-vault` nên co theo nội dung (Password only 11 mục → nửa dưới màn hình trống). Lưới còn `auto auto minmax(0, 1fr)`, `.acc-body` khai `grid-row: 3` tường minh.
- **Vault — Email account đổi loại từ Account mất vai trò gốc khi đổi tiêu đề (`vaultLogic.js` `identifiersOf`):** đổi loại không thêm field nên địa chỉ vẫn ở "Username" kiểu text, mà luật EML chỉ đọc field kiểu email → đặt tiêu đề "Gmail" là hộp thư hết là gốc. Giờ không có field kiểu email thì lấy field không-secret đầu tiên có giá trị là email (field link không bao giờ tính).

### Changed
- **Vault — giao diện "Ops console" thay bộ Keyplate tím (`accounts.css`, `index.html`, `AccountsPage.jsx`, `AccountDetail.jsx`):** bộ cũ (tím `#7c5cff` + glow, nút pill, bo 18px, bóng mềm, chữ in hoa giãn khắp nơi) trông như landing page SaaS. Bộ mới: nền graphite / trắng, IBM Plex Sans + IBM Plex Mono cho mọi giá trị, số đếm, mã, giờ; góc 4px (`--r`), không glow, không bóng mềm, không nhấc nút khi hover. Cyan chỉ cho hành động và chọn (bản sáng: xanh thép `#0a7bbf`), vàng/đỏ chỉ cho rủi ro (`--warn*`, `--danger*`, `--ok*`). Nút nhỏ (`.acc-act`) thành nút viền chữ thường, Delete item đỏ. Thêm dải số liệu dưới tiêu đề (Dependents · Depth · Sign-in · Updated) và cờ "PWD only" màu vàng ở dòng danh sách cho item chỉ đăng nhập bằng mật khẩu. Cả bản tối và sáng.
- **Vault mobile — bố cục riêng thay vì bản desktop co lại (`AccountsPage.jsx`, `AccountDetail.jsx`, `accounts.css`, `QuickCapture.jsx`):** dưới 900px đi sâu từng màn `home → list → detail` (`.acc-vault[data-screen]`). Màn Vault: danh sách nhóm cả màn, dòng 50px có ›, header chỉ còn brand + Lock + "+" (sửa luôn lỗi hàng nút header tràn ngang ở 390px), "Đổi mật khẩu Vault" xuống cuối màn. Màn nhóm: header thành "‹ Vault · Email 3" + "+", ô tìm kiếm ở lại header nên gõ ở màn Vault (tìm toàn vault) không mất bàn phím khi chuyển màn. Màn chi tiết: back · ☆ · Edit cùng một hàng, dải số liệu 2×2, thanh Copy username / Copy password ghim đáy; chế độ sửa ghim Cancel · Save ở đáy. Thêm mục "Password only" dưới Favourites (cả desktop). QuickCapture ẩn ở `/accounts`. Lock giờ xoá cả bộ lọc + chuỗi tìm kiếm.
- **Vault — field Linked item chỉ còn chọn item (`AccountDetail.jsx` `LinkEditor` / `LinkKindPicker`, `vaultLogic.js` `linkableValues`, `accounts.css`):** bỏ ô thứ hai "— whole item — / Website: … / Primary email: …" (mượn một field của item đích): link luôn trỏ cả item, chế độ xem hiện dòng phụ của item đích (email / SĐT) thay giá trị mượn. Hai thẻ to chọn loại liên kết thành hai chip → Sign-in / ⇒ Money trên một dòng, chỉ hiện khi đã link. Link cũ có giá trị mượn vẫn mở được, History vẫn ghi giá trị đó; `linkableValues` bỏ phần tử "— whole item —" (test cập nhật theo).
- **Popover "Đổi ngày giờ" — chọn khoảng kiểu ClickUp (`calendarTimeUtils.js` `datePickClick`, `TaskFloatingPopovers.jsx`):** trước phải bấm ô Kết thúc rồi mới chọn được ngày cuối. Giờ bấm ngày đầu vào Bắt đầu rồi tự nhảy sang Kết thúc, bấm tiếp là ngày cuối (xong quay về Bắt đầu); rê chuột xem trước khoảng; bấm trước Bắt đầu = Bắt đầu mới, bấm trùng = 1 ngày. Bấm ô Bắt đầu / Kết thúc để sửa riêng một đầu vẫn như cũ.

### Notes
- Chạy `migration_v6.31.0_finance_angia_default_fund.sql` **trước** khi deploy: form nơi gửi mới ghi `monthly_amount` / `initial_amount` mỗi lần lưu (kể cả sổ thường, giá trị NULL) và tạo quỹ với `is_default` — chưa có cột thì mọi lần thêm/sửa nơi gửi báo lỗi.
- Tab / PWA còn chạy bản cũ mà lưu một item sẽ làm mất `group` của item đó (`cleanItem` cũ không biết key này) — reload sau khi deploy.

## v6.30.8 — 2026-10-23

### Changed
- **Tổng quan mobile — bớt lề hai bên (`finance-report.css`, `OverviewScreen.jsx`):** thân báo cáo lùi thêm 18px mỗi bên trên lề 12px của `.fin-screen` nên thẻ cách mép 30px. Mobile bỏ lớp lề + nền riêng của báo cáo: thẻ rộng thêm 36px (366px ở màn 390). Nhịp chi trong kỳ rộng theo (vẽ theo bề rộng thật), lề phải dành cho nhãn cuối 65 → 54px khi khung hẹp.
- **Kỳ này với kỳ trước mobile (`ReportScreen.jsx`, `finance-report.css`):** bỏ chấm màu nhóm (thanh mini dưới tên đã mang màu); độ rộng cột chuyển từ style inline sang CSS, mobile cột NHÓM 46% — tên nhóm một dòng ở màn 390 (360px còn tên dài nhất xuống dòng).

## v6.30.7 — 2026-10-23

### Changed
- **Finance mobile — bỏ topbar của module (`FinancePage.jsx`, `finance.css`):** dòng "Finance · <màn> · + Thêm · sáng/tối · avatar" chiếm 52px mà chỉ có nút về Hub là duy nhất ("+ Thêm" trùng tab Nhập nhanh, avatar không bấm được, sáng/tối có ở topbar chung của app). Về Hub bằng ô Home (icon, 40px) đầu tab đáy. Nhãn tab không bẻ dòng ở 360px.
- **Báo cáo (Tổng quan) mobile — header gọn 2 hàng (`ReportScreen.jsx`, `finance-report.css`):** bỏ tiêu đề "Báo cáo chi tiêu"; `‹ kỳ ›` · `▦ 13` (icon + số thẻ) · `⤓` (Xuất CSV thành icon) một hàng, `Tháng | Quý | Năm` trải hàng dưới. Trước là 3–4 hàng (tiêu đề 2 dòng + kỳ, chế độ + thẻ, CSV). Desktop giữ tiêu đề và chữ, CSV thêm icon.

### Fixed
- **Báo cáo kẹt nền sáng ở dark mode (`finance-report.css`, `ReportScreen.jsx`):** `finance-report.css` chỉ có màu bản sáng. Thêm khối `[data-theme="dark"] .fin-report` map sang token Nocturne `--n-*` (thẻ, nút, viền, chữ 3 mức, rãnh, badge, lịch chi, vùng tô sparkline theo màu nhóm); màu trung tính inline (lưới biểu đồ, chữ trục, cột Phải trả/Tùy chọn, chú thích…) đổi sang `var(--rp-*, <hex sáng>)` nên bản sáng không đổi.

## v6.30.6 — 2026-10-23

### Changed
- **Finance mobile — form gọn hơn (`finance.css`, `ListScreen.jsx`):** Nhập nhanh: "Hôm nay · Hôm qua · ô ngày" chung một hàng — ô ngày lấp phần còn lại thay vì giữ bề rộng mặc định của `<input>` (~220px) rồi rớt xuống hàng riêng; Phân loại (Phải trả / Tùy chọn) trải đủ hàng. Form ngắn đi ~50px. Sửa giao dịch ≤600px: Số tiền + Ngày chung một hàng (`fin-edit-field--pair`, cùng cao 44px), các ô khác giữ một cột.

## v6.30.5 — 2026-10-23

### Fixed
- **Finance mobile — Sửa giao dịch không thấy / không bấm được nút Lưu (`finance.css`, `ListScreen.jsx`):** lớp sửa có `z-index: 99`, `top: 64px` (rule của `finance.css` thắng bản `finance-list.css` vì nạp sau) nên thanh tab đáy (`z-index: 100`) che mất chân Hủy / Lưu. ≤768px lớp sửa phủ cả màn (`top: 0`, `z-index: 110` — vẫn dưới lịch nổi `.fin-datepop`), chân chừa safe-area, 2 nút chia đôi, bỏ gợi ý phím "(Esc)" / "(Ctrl+Enter)" trên mobile.
- **Finance mode sáng — ô nhập bị tô đen trên điện thoại bật "web tối" (`finance.css`, `finance-list.css`, `date-popover.css`):** `[data-theme="light"]` chặn Auto Dark Mode bằng `color-scheme: only light`, nhưng ô nhập/select của form sửa, bộ lọc, chọn ngày… đặt lại `color-scheme: light` (thiếu `only`) nên trình duyệt tô đen riêng các ô đó. Đổi hết sang `only light`; ô ngày ở khối trả nợ và select năm của bộ chọn kỳ trước ép `dark` cả ở mode sáng → thêm override sáng.
- **Giao dịch — dòng phụ in lộ `` ` · $Tiền có sẵn` `` (`ListScreen.jsx`):** template literal viết thẳng trong JSX text thay vì trong `{}`.
- **Giao dịch mobile — header và thanh lọc tràn mép phải (`finance-list.css`):** ≤640px tên + số khoản một hàng, "Xuất CSV" / "Ghi một khoản" chia đôi hàng dưới; kỳ + Lọc chung hàng, bỏ vạch ngăn treo, tab nhanh trải đủ ngang.
- **Topbar Finance mobile:** nhãn màn dài ("· Định kỳ & Quỹ") cắt "…" thay vì bẻ 2 dòng (`FinancePage.jsx`).

## v6.30.4 — 2026-10-22

### Added
- **FX Lab `/fx-lab` (`FxLabPage.jsx`, `fx-lab.css`; mục FX Lab ở nhóm Khác của sidebar / menu Thêm trên mobile):** một trang gom toàn bộ hiệu ứng nền trang Nhiệm vụ, chạy đúng code thật. Chọn Kiểu (Mặc định / Rừng tiên), Ngày/Đêm (đổi thật, rời trang trả lại), khung Desktop / Mobile 390 (iframe), bật/tắt tự thả ngẫu nhiên. Tab Kịch bản liệt kê mọi cảnh trong bể của 4 chế độ + thiên nhiên + ngoài bể (nguyệt thực), bấm là chạy, cảnh khác chế độ tự chuyển; tự chạy nốt chuỗi cú cháy lông → chữa lành, độc dược → mèo khổng lồ. Tab Tương tác: xong việc, xong hết, nước bắn, Thỏ ngọc. Tab Thí nghiệm nhúng trang tĩnh trong `public/fx-experiments/`: "So sánh đại bàng" (`public/fx-experiments/animals.html` — hình hiện tại vs vẽ bằng code (bộ xương thủ tục, `animals/creatures.js`); các con khác đã chốt và gỡ khỏi thí nghiệm). Đã thử Lottie / Rive miễn phí rồi bỏ: file có nền vẽ sẵn, chuyển động quá ít, mỗi bản quay một hướng.
- **Bể kịch bản export + ép chạy (`taskFlyersAurora.js` `AURORA_POOL`, `taskFlyersElf.js` `ELF_POOL`):** `spawnAuroraFlyer` / `spawnElfFlyer` nhận thêm `force`; trọng số 0 = bản nháp (app không bốc, lab chạy được). `TaskSkyBackground` thêm prop `autoFly`.
- **2 rồng mới ở Rừng tiên · Đêm (user duyệt giữ cả 3 rồng, bốc ngẫu nhiên — trọng số 1,5 mỗi con):** `dragon_east` rồng xanh phương Đông và `dragon_west` rồng châu Âu vẽ bằng code (`utils/creatureArt.js` mới — hàm thuần, self-check `creatureArt.test.js`; trang vẽ lại path mỗi khung bằng rAF qua `liveArt` trong `taskFlyersElf.js`), cùng đường bay + hắt xì như rồng nhỏ `dragon` (giữ nguyên).
- **Cảnh `catfight` 2 mèo đánh nhau ở Rừng tiên · Đêm (user duyệt, trọng số 1,5):** dùng hình mèo hiện tại (`EN.CAT`): khè + nghiêng người, nhảy vồ, cuộn bụi có móng / sao thò ra, văng ra xoay vòng, sao choáng quay trên đầu. Bản mèo vẽ từng khớp trong thí nghiệm bị loại và đã gỡ.
- **Rule mới (CLAUDE.md, RULES #15):** thêm / sửa hiệu ứng phải cho user xem trên `/fx-lab` trước khi bật vào app; thay xong thì xoá bản cũ cả trong app lẫn preview.
- **Rule cấu trúc tài nguyên (CLAUDE.md, RULES #16, cây thư mục ARCHITECTURE.md):** gốc `public/` chỉ giữ vỏ app; ảnh app dùng → `public/art/<tính-năng>/`; thí nghiệm → `public/fx-experiments/`; bản gốc thiết kế → `design/` (không deploy); quy ước tên + WebP; file không dùng thì xoá. Đã sắp lại theo rule: ảnh Chị Hằng → `public/art/tasks/`; gốc `public/` giờ chỉ còn vỏ app.

### Changed
- **Hồ ly 9 đuôi vẽ lại (`utils/creatureArt.js` `FOX_9TAIL`; `taskFlyersElf.js` cảnh `kitsune`, `foxlant`):** thay hình cáo SVG cũ (`EN.FOX`, chân lắc bằng CSS) bằng cáo trắng ánh băng vẽ bằng code — phi nước đại, chân 2–3 khớp giải IK, lưng co duỗi, 9 đuôi xoè lên lượn trễ pha (quạt đuôi giữ trên mặt đất, self-check `creatureArt.test.js`); nhịp phi tự khớp tốc độ chạy để chân không trượt; "giật đèn lồng" đặt miệng cáo đúng chỗ đèn lúc nhảy. Module `dragonArt.js` đổi thành `creatureArt.js` (2 rồng + hồ ly dùng chung hình học).
- **Cá koi Rừng tiên đêm vẽ lại (`utils/koiArt.js` mới; `taskFlyersElf.js` cảnh `koi`, `koistar`, koi nhảy khi bấm nước):** thay koi SVG nghiêng (thân cứng, chỉ đuôi lắc) bằng koi Kohaku nhìn từ trên — thân uốn sóng đầu → đuôi, vây ngực quạt so le, đuôi gợn, mảng đỏ uốn theo thân, mỗi con lệch pha riêng. Hình học sinh thủ tục thành SVG + SMIL (`<animate attributeName="d">`), không thêm thư viện. Xoá koi SVG cũ, koi mini cũ và trang thí nghiệm koi Lottie (`public/fx-experiments/`).
- **Nâng cấp hình tượng Chị Hằng bay lượn ban đêm (`taskFlyersAurora.js`, `public/art/tasks/hang-nga-*.webp`):** thay thế toàn bộ nét vẽ vector SVG thô sơ cũ bằng 2 bản Game Sprite HD trong suốt bóc tách từ tranh vẽ nghệ thuật gốc — Bản 1 (Chibi Tiên Nữ mắt to, cài trâm hoa quế vàng, ôm thỏ ngọc trắng) và Bản 3 (Anime Dạ Nguyệt tóc tím ánh trăng, dải lụa thiên hà phát sáng) xuất hiện ngẫu nhiên 50/50 mỗi lần xuất hiện từ cung trăng. Bổ sung hào quang ánh trăng kép (`glow drop-shadow`), vệt bụi sao băng và câu thoại chúc ngủ ngon / nhắc nhở task sinh động.

### Removed
- **Cảnh UFO đêm `nufo` (`taskFlyersAurora.js`, kèm helper `ufoP` / `beamS` chỉ nó dùng):** code chết — từ lúc port mockup chưa từng nằm trong bể bốc ngẫu nhiên nên app không bao giờ chạy; trùng ý với UFO bắt cóc (`abduct`) và UFO mái vòm (`dome`). FX Lab phát hiện, user duyệt xoá.
- **Ảnh không dùng:** 9 phương án logo cực quang `public/icons/aurora/aurora-1…9.png` (912 KB, không chỗ nào gọi nhưng vẫn bị deploy) và đồ thừa mẫu Vite `public/icons.svg`, `src/assets/hero.png`. User duyệt xoá; git giữ lịch sử nếu cần lấy lại.
- **Trang thử Chị Hằng (`preview-hang-nga.html` + ảnh gốc `ban-1-chibi.jpg`, `ban-3-anime.jpg`, 2 bản sao webp):** sprite đã vào app nên xoá theo RULES #15 (thay xong thì xoá bản cũ cả trong preview), kèm mục "Chị Hằng sprite" ở tab Thí nghiệm của `/fx-lab`. Các file này chưa từng commit nên không lấy lại được từ git.
- **Hình cáo cũ `EN.FOX`** (`taskFlyersElf.js`) sau khi thay bằng hồ ly vẽ bằng code; tab Hồ ly + Kỳ lân và 2 con vẽ bằng code tương ứng khỏi thí nghiệm "So sánh con vật" (kỳ lân vẽ lại bị loại: trông đô, đáng sợ — app giữ kỳ lân hiện tại).

### Fixed
- **Không đóng được hộp đăng nhập (`AuthModal.jsx`):** nút X và bấm ra ngoài gọi `setIsRecoveringPassword` nhưng hàm chưa lấy từ `useAuth()` → ReferenceError, hộp kẹt lại. Lấy thêm setter từ `useAuth()` (AuthContext đã cung cấp sẵn).
- **`npm run lint` hết lỗi (14 → 0):** xoá biến / import khai báo mà không dùng ở 6 file test (`kbDeriveUtils`, `taskLogic`, `taskScreensContract`, `taskUiContract`, `vaultCrypto`, `vaultScreensContract`) và 5 component (`BankSelect` prop `allowCustom`, `ListScreen` `totals` + import `periodTotals`, `KBEditorView` prop `suggestions`, `KBGraphView` import `useCallback`, `KBReaderView` `hue`/`nMeta`). Không đổi hành vi; 42 cảnh báo react-hooks (mức warn) giữ nguyên.

## v6.30.3 — 2026-10-21

### Changed
- **Mở rộng sidepanel chi tiết nhiệm vụ desktop (`tasks-aurora.css`, `DESIGN.md`):** tăng chiều rộng ngăn `.tk-drawer` từ 448px lên 560px (màn hình lớn ≥1600px tự động mở rộng lên 600px), giúp tiêu đề, thuộc tính, hàng việc con và khu vực Markdown rộng rãi hơn, tránh gãy dòng chật chội. Cập nhật `padding-right` của `.tasks-workspace.has-peek` sang `calc(var(--tk-drawer-width, 560px) + 28px)` để chế độ Danh sách/Lịch chừa đủ khoảng trống tương ứng.
- **Cầu vồng lớn vắt ngang trời (`taskNatureFx.js` `bigRainbowArc`, `FX.rainbow`, `FX.moonbow`; `taskFlyersElf.js` `rainbow_slide`):** thay 3 cầu vồng nhỏ (760–820px, nhạt) bằng 1 cung dùng chung: phủ gần hết bề ngang, đỉnh lộ ở vùng tiêu đề, 2 chân mờ dần xuống đất, dải 6 màu + cầu vồng phụ mờ màu đảo + lòng cung sáng nhẹ; chỉ gradient, không blur. Ban đêm là cầu vồng trăng (nhạt, ngả trắng); sóc Rừng tiên trượt dọc cung lớn. Kiểu Mặc định ban ngày thêm cầu vồng sau mưa (trước chỉ Rừng tiên có).

### Removed
- Chữ chú thích của cầu vồng: "Cầu vồng trăng" và bong bóng "Vui quá đi~ 🌈✨" của sóc.

## v6.30.2 — 2026-10-21

### Removed
- **Cực quang ngẫu nhiên ban đêm (`taskNatureFx.js` `FX.aurora`, `taskFlyersElf.js` `bigCelebrate`, keyframe `tkf-nfxWave`):** dải màu lớn hiện lên – uốn lượn – tắt (nhìn như nhấp nháy), kể cả bản "rực" khi xong hết việc ban đêm. Bỏ theo phản hồi user (xấu); đồng thời bớt 1 hiệu ứng nặng (SVG rộng cả màn hình blur 32px, animate trên luồng chính). Ánh nền tĩnh `.task-aurora-glow` giữ nguyên.

## v6.30.1 — 2026-10-21

### Fixed
- **Giờ 00:00 / 23:59 bị coi là "không giờ" (`calendarTimeUtils.js` `hasExplicitTime`):** quy ước cũ (dữ liệu đã được migration v6.21.0 đổi về NULL) làm việc đặt "0h", hoặc khối giờ kết thúc 23:59 (kéo thả / form chặn ở 23:59), rơi vào "Chưa xếp giờ", không được nhắc giờ, không tính quá hạn trong ngày. Giờ mọi giờ hợp lệ đều là giờ thật; chỉ NULL là không giờ. 4 assertion cũ trong `weekCalendarLogic.test.js` khẳng định quy ước cũ được đổi theo luật mới (đã được user đồng ý).
- **Kéo thả làm mất giờ không có đường lui (`TasksPage.jsx` `handleRescheduleTask`):** thả việc có giờ vào "Cả ngày" / "Chưa xếp giờ" (Ngày, Tuần) giờ hiện toast "Đã bỏ giờ …" + **Hoàn tác** (trả đúng ngày giờ cũ).
- **Tab Ngày — kéo một thẻ trong "Chưa xếp giờ" rồi thả lại chỗ cũ (`CalendarDayView.jsx`):** việc quá hạn bị dời sang hôm nay và mất giờ dù không kéo đi đâu → giờ bỏ qua (cả chuột lẫn giữ-kéo mobile).
- **Kéo khối giờ lên hơi quá tay là thả trúng hàng "Cả ngày" (bỏ giờ) (`tasks-aurora.css`):** hàng này nằm sát mép trên lưới giờ. Khi kéo qua, hàng "Cả ngày" (Ngày + Tuần) hiện rõ "Thả vào đây = bỏ giờ". Nhật ký một việc mất giờ lúc 11:02 (xoá cả giờ bắt đầu lẫn giờ hạn, ngày giữ nguyên) khớp đúng thao tác này; Kanban không có đường nào ghi giờ.

## v6.30.0 — 2026-10-21

### Added
- **Việc con "Đang làm" (`TaskCard.jsx` `SubtaskFocusBtn`, `TaskDetailDrawer.jsx`, `useUserTasks.js` `focusSubtask`, `subtaskUtils.js` `subtaskFocusChanges`):** nút ▶ trên hàng việc con chuyển sang Đang làm (⏸ = dừng), không cần đặt giờ. Mỗi task cha 1 việc con đang làm; task cha còn Cần làm thì tự sang Đang làm. Hàng đang làm nổi màu + lên đầu; mặt thẻ Kanban/Danh sách/mobile có dòng "● Đang làm: <tên>" khi thu gọn (bấm mở việc con). Tab Ngày tô hàng đang làm.
- **Chip nhắc hạn việc con (`subtaskDueInfo`, `SubtaskDueChip`):** chỉ khi có giờ hạn hoặc hạn khác task cha — quá hạn/trễ giờ đỏ, còn ≤ 60 phút "còn 25p" vàng đậm (icon nhấp nháy, tắt khi giảm chuyển động), hôm nay vàng, sắp tới xanh. Thẻ, ngăn chi tiết, tab Ngày.

### Changed
- **Thứ tự việc con:** đang làm lên đầu, xong / bỏ qua tự xuống cuối; trong nhóm vẫn ưu tiên → kéo thả. Kéo thả kẹp trong nhóm trạng thái + ưu tiên. Bản copy cho kỳ lặp sau giữ thứ tự tự xếp (không theo trạng thái kỳ cũ). Test `mergeSubtasks` đổi kỳ vọng theo luật mới (việc xong xuống cuối).
- **Tab Ngày — khung "Chưa xếp giờ" tách nhóm "Quá hạn" (`CalendarDayView.jsx`):** việc hạn từ hôm trước (kể cả có giờ) trước đây trộn chung nên trông như "đặt giờ mà bị xếp vào Chưa xếp giờ"; giờ ở nhóm riêng, nhãn đủ ngày giờ cũ ("Hôm qua, 15:00"), số đếm Chưa xếp giờ không tính việc quá hạn.
- **Mobile — hàng việc con:** lưới cột cố định, chip hạn nằm dưới tên (không ép tên còn 1 cột chữ); thẻ ẩn nút ưu tiên chưa đặt (đặt trong ngăn chi tiết), ngăn chi tiết chỉ hiện icon.

### Fixed
- **Popover "Đổi ngày giờ" làm mất giờ (`datePickPatch`):** xoá giờ bắt đầu, chỉ nhập giờ kết thúc → Lưu ra việc không giờ (rơi vào "Chưa xếp giờ"). Giờ kết thúc được giữ làm giờ Hạn.
- **Gõ nhanh "3h chiều" ra 03:00 (`taskNlpParser.js`):** hiểu buổi sau giờ — chiều/tối +12h, đêm (6–11h) +12h, trưa (<6h) +12h, sáng giữ; chữ buổi không còn dính vào tên việc.

## v6.29.1 — 2026-10-21

### Fixed
- **Rừng tiên — hiệu ứng ăn mừng khi xong việc bị văng giữa chừng (`taskFlyersElf.js` `celebrate`):** dùng `R` mà không lấy từ `flyKit` → `ReferenceError: R is not defined` ngay sau đốm sáng đầu: không ra bướm, vệt sáng, và màn "Xong hết việc hôm nay!" (`bigCelebrate`) không bao giờ chạy. Đã kiểm trên trình duyệt: code cũ văng lỗi, code mới dựng đủ hiệu ứng.
- **Trình phát podcast nổi (`useRandomPodcast.js`):** không cấu hình Supabase thì văng `Cannot read properties of null (reading 'from')` ở mọi trang; chỉ lấy `id, title, url` thay vì kéo cả `body` (nội dung dài) của mọi podcast mỗi lần mở app.
- **Không thấy nút thu gọn sidebar trên desktop (`navbar.css`):** nút `opacity: 0`, chỉ hiện khi rê chuột vào sidebar (máy không có hover thì không bao giờ hiện) → luôn hiện mờ 0.6, rê chuột vào thì rõ.

### Changed — hiệu năng render
- **Nền trang Nhiệm vụ (`tasks-aurora.css`, `tasks-elf.css`, `TaskForestBackground.jsx`):** bỏ `filter: blur()` trên các lớp dải màu chuyển cỡ lớn (cực quang, Ngân Hà, quầng trăng/mặt trời, mây, tia nắng, sương, tán lá — gradient vốn đã mềm, ảnh trước/sau gần như trùng), bỏ animation `filter: hue-rotate` của cực quang (lọc lại ~1 triệu px mỗi khung). `.task-cosmos-bg` thêm `contain: strict`; đom đóm Rừng tiên lượn bằng `transform` + `cqw/cqh` thay `left/top` (hết tính layout cả trang mỗi khung). Vệt bụi sao theo chuột nằm trong một lớp phủ cô lập thay vì gắn thẳng vào `body`.
- **Popup không kính mờ:** ngăn chi tiết, popover, bảng Lịch & sự kiện, sheet/hộp việc con, Quick Capture, ConfirmModal, GenericModal, modal đăng nhập, menu người dùng, dropdown tab dưới, trình phát podcast, scrim Vault/Body/Finance/KB/Tiptap → nền đặc, bỏ `backdrop-filter`. Bản sáng tăng độ đục ngăn chi tiết 0.93→0.97, bảng tiện ích 0.88→0.96; trình phát podcast tối dùng `--bg-secondary` (trước 4% đục, phải nhờ blur mới đọc được).
- **Thẻ Kanban Rừng tiên desktop bỏ kính mờ riêng:** nằm trong cột đã kính mờ nên blur thẻ chỉ làm nhoè nền cột; thẻ mobile giữ.
- Đo bằng Chromium headless (không GPU, 1440×900, 6s): Mặc định tối 8,6 → 16,2 FPS · sáng 6,8 → 14,8 · Rừng tiên tối 7,0 → 14,1 · sáng 6,1 → 11,2; mobile 390×844 ~40 → ~60 FPS. Số tuyệt đối trên máy thật có GPU sẽ khác (chưa đo trên máy thật).

## v6.29.0 — 2026-10-21

### Added
- **Việc con — kéo thả + ưu tiên ngay trên hàng (`TaskCard.jsx`, `TaskDetailDrawer.jsx`, `hooks/useSubtaskReorder.js`, `subtaskUtils.js` `reorderByDrag`/`dropIndexAt`):** tay nắm `⠿` trên thẻ Kanban/Danh sách và trong ngăn chi tiết, kéo bằng Pointer Events nên chạy cả chuột lẫn cảm ứng mobile (HTML5 drag cũ không chạy trên điện thoại); bàn phím Alt + ↑/↓. Nút ưu tiên trên từng hàng mở `PriorityPopover`. Tay nắm là nguồn kéo HTML5 bị huỷ ngay nên không kéo nhầm cả thẻ sang cột khác; chạm tay nắm không kích hoạt vuốt đổi cột Kanban mobile.
- **Tab Ngày — khối giờ dài hiện việc con (`CalendarDayView.jsx`):** khối ≥96px dồn nội dung lên đầu (trước treo tên giữa khối trống), nền nhạt dần + viền mảnh; hiện việc con tick được / bấm tên mở hộp việc con, vừa đủ chiều cao khối, thiếu chỗ thì "+N việc con"; dòng trạng thái thêm tiến độ `☑ 2/4` (mobile cũng hiện ở khối dài).

### Changed
- **Thứ tự việc con theo ưu tiên (`sortSubtasks`):** Khẩn → Không, cùng mức mới xét thứ tự kéo thả. Kéo thả chỉ đổi chỗ trong cùng mức (kéo vượt nhóm thì dừng ở đầu/cuối nhóm, vạch thả hiện đúng chỗ rơi); `SubtaskList` (popup Chi tiết ở trang chủ) cũng theo luật này.
- **Kanban — ngăn chi tiết nổi đè lên bảng (`tasks-aurora.css`):** ≥1280px không còn chừa `padding-right: 476px` làm 4 cột co lại khi bấm thẻ; Danh sách / Lịch giữ nguyên. Mobile vẫn là sheet dưới có phủ mờ.

## v6.28.1 — 2026-10-19

### Fixed
- **Finance Tổng quan mobile — cả trang cuộn ngang, 3 biểu đồ tràn khung (`finance-report.css`, `ReportScreen.jsx`, `OverviewScreen.jsx`, `finance.css`):** hàng "Kỳ này với kỳ trước" + "Khoản lớn bất thường" dùng `1fr` (= `minmax(auto, 1fr)`) nên bảng kéo cột rộng theo min-content (~550px ở màn 360px) → đổi `minmax(0, 1fr)`. Bảng trên ≤768px vừa khung: tên nhóm xuống dòng, thanh mini nằm dưới tên, badge chênh lệch tách 2 dòng số tiền / % (desktop vẫn "+2tr · +61%"). "Nhịp chi trong kỳ" bỏ `min-width: 480px` + cuộn ngang trong thẻ: khung hẹp hơn 720px vẽ SVG đúng pixel (`useElementWidth`), nhãn ngày giãn theo bề rộng (≥24px) nên kỳ Năm cũng không chồng chữ. Cụm nút Tháng/Quý/Năm · Thẻ hiển thị · Xuất CSV được xuống dòng thay vì đẩy trang rộng ra.

## v6.28.0 — 2026-10-15

### Changed
- **Định kỳ & Quỹ — gom màn Quỹ tiết kiệm vào hub (`RecurringScreen.jsx`, `recurringHub.js` `depositItem`/`savingsSummary`, `AnalyzeScreen.jsx`):** bỏ màn "Tiền gửi & Quỹ mục tiêu" (`SavingsWorkspace`, `GoalForm`). Bấm dòng quỹ để xổ các sổ con; panel quỹ có Góp tiền / Rút ra (dùng lại `SavingMoveForm`, khóa kỳ hạn vẫn chờ 48 giờ), Thêm sổ, Xóa quỹ (báo trước nếu còn giao dịch góp/rút), lãi khi đáo hạn, lãi bình quân, sổ gần đáo hạn, phân bổ. Panel sổ có Xử lý đáo hạn (`MaturityForm`), Sửa/Xóa sổ (`DepositForm` trong hộp thoại), Mở lại sổ đã tất toán (mục lưu trữ "Sổ đã tất toán"). Lọc Quỹ hiện dải tổng mọi sổ. Hộp thoại Thêm/Sửa quỹ thêm khóa khi rút + ngày mở khóa + "tiền còn ở tài khoản thường". Cảnh báo sổ đáo hạn ở trang chủ chọn sẵn sổ đáo hạn sớm nhất. Gỡ ~80 rule CSS chết của màn cũ.
- **Finance — ô ngày dùng lịch gọn của Task (`parts.jsx` `DateField`, `TaskFloatingPopovers.jsx` `DatePopover`, `date-popover.css`):** thay lịch 380px có cột phím tắt bằng lịch 256px như popover "Đổi ngày giờ" của Task (ngày âm, bấm ngày là chọn, chân Bỏ ngày / Huỷ / Hôm nay; ngày sau `max` mờ và khóa). Lịch nổi (`fixed`) portal vào `.finance-module` nên không còn bị hộp thoại Thêm/Sửa cắt mép và đẻ thanh cuộn ngang; dưới hết chỗ thì lật lên, tràn mép thì tự đẩy vào. CSS khung + lịch tháng tách từ `tasks-aurora.css` ra `date-popover.css` dùng chung (Task không đổi); Finance map token `--tk-*` sang Nocturne ở `.fin-datepop`.

## v6.27.1 — 2026-10-14

### Fixed
- **Cảnh báo sổ đáo hạn bấm "Xử lý" không tới được nút Xử lý (`RecurringScreen.jsx`):** trước chỉ mở danh sách Định kỳ lọc Quỹ, phải bấm thêm quỹ → Mở quản lý quỹ mới thấy bảng nơi gửi. Giờ cảnh báo từ trang chủ (`recurringSeg: 'saving'` qua navigation state) mở thẳng bảng nơi gửi. Panel chi tiết quỹ trong hub báo tên sổ đã đáo hạn và nút chính đổi thành "Xử lý sổ đáo hạn · mở quản lý quỹ".
- **Định kỳ — khoản cho vay chưa thu đồng nào lại nằm ở "Đã xong tháng này" với chữ "Đã đưa 06/10" (`recurringHub.js`, `RecurringScreen.jsx`):** mốc của cho vay giờ là **ngày hẹn thu** (trước là ngày đưa tiền, luôn coi là xong). Hẹn trong tháng → nhóm Tuần này/Tuần sau/Cuối tháng "23/10 · còn 9 ngày"; hẹn đã qua mà chưa thu đủ → Quá hạn; hẹn tháng sau → Không có kỳ trong tháng. Dòng phụ "hẹn 2026-10-29" (ISO, lặp lại) → "cho mượn 06/10/2026". Tiền sắp thu không cộng vào "còn phải chi" / "kỳ cần trả" / tổng nhóm ở danh sách chung (tab Cho vay vẫn tổng tiền phải thu); chip lịch ghi "hẹn thu" thay cho "cần trả".
- **Tiền gửi — sổ đã đáo hạn treo mãi không có bước tiếp theo (`AnalyzeScreen.jsx` `MaturityForm`, `financeLogic.js` `maturityInterest`/`settleMaturity`):** dòng sổ đáo hạn có nút **Xử lý** → Rút về / Gửi lại chỉ gốc / Gửi lại gốc + lãi. Sổ cũ luôn đóng (`closed_on`) và vào mục gập "Lịch sử sổ đã tất toán" (có nút Mở lại); gửi lại mở một dòng sổ mới từ ngày gửi lại; lãi thực nhận (điền sẵn, sửa được) ghi thành Thu › Đầu tư › Lãi tiết kiệm. Toast có **Hoàn tác** gỡ cả 3 lệnh ghi. Nhãn bảng "Đáo hạn hôm nay" cho sổ đã quá hạn → "Đã đáo hạn N ngày"; cảnh báo dashboard sổ đã đáo hạn đổi nút thành "Xử lý".
- **Popover "Đổi ngày giờ" làm rơi giờ Hạn (`calendarTimeUtils.js` `datePickDraft`, `TaskFloatingPopovers.jsx`):** việc có Bắt đầu = Hạn cùng ngày mà chỉ có 1 giờ thì giờ đó thành giờ chính (trước: chỉ có giờ Hạn → dòng giờ ẩn, Lưu xoá mất giờ). Lưu chỉ sáng khi đã chỉnh so với lúc mở (trước so với task gốc nên việc chỉ có Bắt đầu / cùng ngày 1 giờ sáng Lưu sẵn và bị đổi khi bấm). Khoảng nhiều ngày chỉ có giờ kết thúc giờ hiện dòng giờ.
- **Body — tải lại trang giữa buổi rồi Lưu / Hủy bị đẩy về Lộ trình (`BodyPage.jsx`):** ghim buổi đang tập trước khi ghi, để màn tập không bị gỡ lúc status đổi (optimistic) mà mạng chưa xong. Lưu lỗi thì vẫn ở màn kết quả để thử lại, không mất các mục tăng tiến đã duyệt.
- **Body — "Bắt đầu tập hôm nay" ở Tổng quan mở màn tập trống "Không có bài tập theo lịch hôm nay" (`OverviewScreen.jsx`):** nút truyền mảng bài thay vì dayInfo `{ weekday, day, name }` như Lộ trình → buổi tạo ra không có thứ, tên "Tập luyện", màn tập lọc ra 0 bài.
- **Body — thẻ "Buổi tập hôm nay" mobile khi có buổi dở (`OverviewScreen.jsx`):** nhãn "Đang tập dở" + nút "Tiếp tục buổi tập" như desktop (trước vẫn là "Bắt đầu tập hôm nay", bấm thì đòi hủy buổi đang dở).
- **Desktop màn thấp — Kanban / list Định kỳ bị phần đầu trang chiếm gần hết (`tasks-aurora.css`, `finance.css`):** khi cao ≤760px header, dải "Hôm nay", thanh lọc (Tasks) và 6 ô + "Lịch chi tháng" (Finance) co lại; ≤560px ẩn dải "Hôm nay" và lưới ngày của lịch chi. Ở 1226×~450 (Remote Desktop 250%) vùng thẻ Kanban ~120px → ~250px, list Định kỳ ~55px → ~250px (ước tính từ CSS).
- **Rừng tiên tối — bỏ vòm nhọn đầu cột Kanban (`TaskElfDecor.jsx`, `tasks-elf.css`):** đầu cột cao thêm 58px chỉ để vẽ vòm, chiếm chỗ thẻ nhất là màn thấp. Cột tối giờ cùng khung với bản sáng (nền kính, viền vàng nhạt từ token, đầu cột `16px 12px 8px 18px`), giữ dây leo + hoa văn dưới tên cột.
- **Finance — "Xử lý đáo hạn" / "Gửi thêm · Rút" không bấm Xác nhận được khi số ≥ 1.000 (`AnalyzeScreen.jsx`, `ListScreen.jsx`):** ô tiền hiện số có dấu chấm (`groupDigits`) nhưng `pattern="[0-9]*"` → trình duyệt chặn submit "Vui lòng khớp với định dạng được yêu cầu". Đổi thành `[0-9.]*` như các ô tiền khác (ô sửa số tiền giao dịch cùng lỗi nhưng không nằm trong form nên chưa lộ).
- **`useWorkouts` rollback buổi tập:** `abandonSession` lỗi thì trả buổi về trạng thái cũ (trước UI vẫn coi là đã hủy); `updateSession` lỗi chỉ trả lại đúng trường vừa sửa thay vì ghi đè cả mảng `sessions` bằng snapshot cũ.

## v6.27.0 — 2026-10-14

### Added
- **Nhiệm vụ — hiệu ứng thiên nhiên ban đêm (`utils/taskNatureFx.js`, port `nature-fx.js` của mockup):** trộn vào lượt hình bay đêm của cả Mặc định lẫn Rừng tiên: cực quang, sao ước nguyện (bấm trúng → nổ sáng + thẻ điều ước), chòm Thợ Săn, cầu vồng trăng, dải Ngân Hà, hồ phát sáng, sương rơi, lá bạc, bồ công anh phát sáng, rêu phát sáng; 1/40 lượt đêm là nguyệt thực (trăng máu). Keyframe `tkf-nfx*` trong `tasks-aurora.css`.
- **Rừng tiên — 12 cảnh đêm mới (`taskFlyersElf.js`):** hồ ly lửa ma trơi, kỳ lân, đốm ma trơi, phù thuỷ bay ngang trăng, mèo đen, tiên ngủ, người cây, hồ ly cướp đèn lồng, ma trơi + cú + cá voi, cá voi húc rơi chổi phù thuỷ, mèo vồ hụt ma trơi; cú bị cháy lông thì ~10s sau kỳ lân tới chữa lành. Xong hết việc hôm nay ban đêm thêm cực quang rực.

### Changed
- **Hình bay bám mốc thật trên trang:** Hằng Nga, cú, nguyệt thực, phù thuỷ xuất phát / bay ngang đúng chỗ vẽ trăng; UFO đáp đúng mép chân trời hành tinh ở mọi chiều cao màn hình (trước dùng toạ độ khung mockup 1440×900 nên lệch 64px / lệch khi trang thấp hơn 900px). Mobile: con vật đi dưới đất (ếch, chú lùn, ong, hồ ly…) tính cách đáy trang thay cho toạ độ tuyệt đối của khung 844px.
- **Rừng tiên — nấm + đom đóm bấm được bám theo %:** trước chốt px lúc mở trang nên lơ lửng / lệch vùng bấm / lượn ra ngoài khi trang đổi cao (thanh địa chỉ mobile ẩn hiện, đổi cỡ cửa sổ). Lượt hình bay đầu tiên của Rừng tiên chờ 1,5–3,5s như mockup.
- **Bảng "Lịch & sự kiện" làm lại theo mockup (`CalendarWidgetPanel.jsx`, `tasks-aurora.css`, `tasks-elf.css`):** tab Lịch vạn niên (dương | âm hôm nay + can chi + tiết khí, "Hôm nay có" + "N việc đến hạn hôm nay →", 12 ô giờ hoàng đạo + giờ tốt kế tiếp, lịch tháng nhỏ có ngày âm và chấm, bật/tắt "Lịch hiển thị trên bảng") và tab "Sự kiện · N" (lọc theo lịch, nhóm Hôm nay / 7 ngày tới / Sau đó, Tạo việc). Giữ form thêm/xoá ngày kỷ niệm riêng. Màu qua token `--tk-ut-*` (đủ sáng/tối/Rừng tiên). Bỏ `calendar-widget.css` (1.092 dòng, chỉ bảng cũ dùng).
- **Popover đổi ngày giờ / lọc khoảng ngày theo mockup (`TaskFloatingPopovers.jsx`, `calendarTimeUtils.js` `datePickDraft`/`datePickPatch`):** khung 256px, ô lịch 29px nối liền khoảng ngày; ô đang chọn nhận lần bấm (bỏ tự nhảy sang Kết thúc); ✕ "Bỏ hạn" xoá hết, ✕ "Bỏ ngày kết thúc"; dòng giờ bắt đầu → kết thúc (1 ngày có 2 giờ = khối giờ cùng ngày; giờ kết thúc không sau giờ bắt đầu thì bỏ); Lưu mờ khi chưa đổi. Lọc khoảng ngày: nhãn khoảng, 4 khoảng nhanh 1 hàng, "Bấm ngày đầu, rồi ngày cuối" + Huỷ / Áp dụng.
- **Lịch biểu:** bấm giờ của việc chưa xong → popover "Đổi ngày giờ" (trước chỉ mở ngăn chi tiết).
- **Phụ đề hàng điều hướng Tuần / Tháng:** thêm số liệu như mockup — "Bính Ngọ · N việc có giờ, M cả ngày" / "Bính Ngọ · N việc có hạn".
- Chữ theo mockup: gợi ý ô thêm nhanh Kanban "↵ thêm · esc"; lịch tháng mobile "Không có việc nào trong ngày.".
- `lunarUtils`: thêm `getSolarTerm` (24 tiết khí, cùng công thức kinh độ Mặt Trời) và `moonPhaseName` (dùng chung với trăng trên nền).

## v6.26.0 — 2026-10-14

### Changed
- **Body — header & điều hướng (`BodyPage.jsx`, `AppIcon.jsx`, `body.css`):** desktop: tiêu đề + dải tab 7 màn + viên "Buổi dở" (tên buổi · số set đã xong · Tiếp tục); ≤1360px ẩn dòng phụ và đuôi " · Sức Khỏe & Thể Hình", ≤1180px tab chỉ còn icon (tab đang mở giữ chữ). Mobile: header mới (về Life Hub, tiêu đề + dòng phụ, nút + theo màn, đổi theme) + dải chip 7 màn cuộn ngang, tự cuộn tới chip đang mở. **Bỏ bottom nav và hàng 3 viên cũ**; CTA Lộ trình ghim sát đáy. Đang tập thì ẩn sidebar Life Hub.
- **Body — Tiến bộ v2 (`WorkoutHistoryScreen.jsx`, viết lại):** theo mockup "Tiến bộ v2". Danh sách bài đã tập + biểu đồ cột mỗi set qua các buổi (gradient, đường mục tiêu, cột mờ "Buổi tới", huy hiệu PR, trục chia đẹp), KPI cao nhất / buổi tới / số buổi / so với buổi đầu, bảng từng buổi. Lịch tháng: vạch màu theo loại buổi (nhiều buổi một ngày → nhiều vạch), ngày có lịch sắp tới viền tròn, chú thích. Thẻ ngày: buổi đã tập kèm số từng set / Dự kiến / Bỏ lỡ (nút mở Lộ trình) / Nghỉ. Mobile: lịch → thẻ ngày → thẻ tiến bộ.
- **Body — Cơ thể v2 (`BiometricsScreen.jsx`, viết lại):** theo mockup "Cơ thể v2". 3 tab Phân tích / Lịch sử / Hồ sơ. Phân tích: gauge BMI nửa vòng (kim theo BMI, chip phân loại, điểm cơ thể), xu hướng đường cong mượt có đường mục tiêu (tuần / tháng / 3 tháng / năm, trung bình theo ngày), 9 thẻ chỉ số có thanh dải chuẩn, donut thành phần cơ thể, thẻ nguồn khoa học (mở thước dây). Lịch sử: thống kê, nhóm theo ngày, ô chi tiết (mobile: bottom sheet), xóa có xác nhận. Hồ sơ: BMR/TDEE, tiến độ mục tiêu cân, form. Thêm cân đo: chỉ bắt buộc cân nặng, chọn buổi sáng/tối, Ctrl+Enter.
- **Body — Thư viện bài v2 (`ExerciseLibraryScreen.jsx`, viết lại):** theo mockup "Thư viện bài v2". Lọc dụng cụ (thêm Máy tập) + vùng cơ, tìm không dấu; mức độ dạng cột, chip cảnh báo. Chi tiết 4 tab: Tổng quan (video, mức tác động từng nhóm cơ, nhịp thở, tempo), Kỹ thuật, An toàn (rủi ro, chống chỉ định, bài thay thế, lưu ý), Biến thể (bậc thang dọc, dễ hơn / khó hơn). Thêm vào kế hoạch: chọn thứ (hiện số bài đã có / nghỉ), stepper hiệp + mục tiêu. Mobile: chi tiết toàn màn + thanh nút đáy.

### Added
- **Buổi tập — sửa số khi kết thúc (`LiveSessionScreen.jsx`):** bấm hàng "Hôm nay"/"Sửa" của một bài mở sheet: − / + hoặc gõ số rep/giây từng set, ghi lại set đã bỏ, bỏ set, thêm set ngoài mục tiêu. Tổng rep, gợi ý buổi sau và PR tính lại ngay.
- **`useWorkouts.updateSetValue(setId, val, { isPR })`:** cập nhật luôn `is_pr` khi sửa set, để PR không kẹt ở set cũ.
- **`workoutLogic.js`:** `pickSessionPR`, `buildExerciseHistory`, `summarizeTrainedExercises`, `niceAxis`, `nextTargetFor`; **`bodyMetrics.js`:** `dailyAverageSeries`, `trendDomain`, `bmiGaugeAngle`, `smoothPath`; **`hooks/useElementWidth.js`** (đo bề rộng cho biểu đồ SVG). Có test.

### Fixed
- **Lưu buổi tập xong bị đẩy về Lộ trình thay vì Tiến bộ (`BodyPage.jsx`):** điều hướng của React Router 7 chạy như transition nên effect "không còn buổi → về Lộ trình" chạy trước. Thêm cờ `leavingSessionRef` khi lưu / hủy / tạm rời buổi.
- **Ô thêm bài của Lộ trình thiếu bài tự tạo (`RoutineScreen.jsx`):** dùng `exerciseMap` (gồm bài tự tạo) thay vì chỉ bộ bài gốc. Id xem trước dùng `crypto.randomUUID()` thay `Math.random`.
- **Mobile Lộ trình:** header thẻ tràn viền, CTA ghim đáy có chừa safe-area; thời lượng "Đã tập" làm tròn tối thiểu 1 phút như ở Tiến bộ.

### Removed
- `useWorkouts.createRoutineFromTemplate` (không còn ai gọi); tiêu đề "Cơ thể" lặp trong màn Cơ thể; 82 rule CSS không còn class nào dùng trong `body.css`.

## v6.25.0 — 2026-10-13

### Changed
- **Body — Lộ trình v2 (`RoutineScreen.jsx`, `body.css`):** theo mockup "Lộ trình v2". Tên lộ trình là nút đổi lộ trình (popover desktop / bottom sheet mobile: lộ trình của tôi · mẫu có sẵn → xem trước · tạo mới), thay dropdown và cột mẫu bên trái. Thanh trên gom tiến độ tuần + Đã tập / Đúng lịch / Kỷ lục, nút sửa + menu ⋯. Lịch tuần thành danh sách dọc có ngày tháng, chuyển tuần ‹ ›; ngày đã tập ✓ (theo `planned_weekday`, tập bù vẫn gắn đúng thứ), buổi đang dở hiện ngay trên ngày đó kèm số set đã xong. Chi tiết ngày: Bắt đầu / Tiếp tục / Tập buổi này hôm nay / Đã tập → Xem kết quả; ngày check-in có nút Ghi cân đo (sang Cơ thể). Thêm bài mở ngăn phải (mobile: bottom sheet) có tìm không dấu, lọc nhóm cơ + dụng cụ, thêm nhiều bài liền. Mobile: header thẻ + dải 7 ngày, bài thu gọn bấm mở để sửa, thanh hành động ghim ngay trên bottom nav.
- **Body — Buổi tập v2 (`LiveSessionScreen.jsx`, `BodyPage.jsx`, `body.css`):** theo mockup "Buổi tập v2". Màn tập tách khỏi điều hướng Body (ẩn header/tab, topbar, bottom nav), header riêng: ‹ về Lộ trình (buổi vẫn giữ), thanh tiến độ gom theo bài, Tạm dừng/Tiếp tục tại chỗ (dừng cả đồng hồ buổi và đồng hồ nghỉ), Kết thúc. Desktop: cột trái chọn cách tập (tự chốt khi ghi set đầu) + thứ tự bài với từng ô set; hướng dẫn 2 cột (cách làm · nhịp thở/tempo · lỗi hay gặp | video + nhóm cơ); màn nghỉ nền tối; kết quả dạng bảng Hôm nay / Lần trước / Buổi sau (vẫn sửa được số từng set). "Quá khó? Đổi sang X" mở hướng dẫn bài X. Màn kết quả: Tập tiếp (về set còn trống) + Hủy buổi (có xác nhận) thay cho "Tập lại từ đầu". Mobile: toàn màn hình, nội dung cuộn riêng, thanh nút đáy nằm ngoài vùng cuộn.

### Added
- **Lộ trình — kéo ⋮⋮ đổi thứ tự bài, bấm rep/giây đổi kiểu mục tiêu (`useWorkouts.js` `reorderRoutineItems`, `updateRoutineUnit`):** ghi cột `position` / `unit` + `target_val` có sẵn, optimistic + rollback; mảng bài sắp lại theo `(weekday, position)` để màn tập và Tổng quan thấy đúng thứ tự.
- **Buổi tập — quay lại sửa set:** màn nghỉ có "Sửa set vừa ghi"; hướng dẫn/ghi set có "‹ Set trước"; bấm ô set (cột trái desktop, dải S1/S2… ở màn ghi set) để nhảy tới set đó. Ghi lại set đã có thì cập nhật bản ghi cũ (`onUpdateSet`), không tạo bản ghi trùng, rồi sang set còn trống kế tiếp.
- **`workoutLogic.js`:** `getWeekDays`, `mapWeekSessions`, `splitExerciseName`, `splitDayName`, `splitTempo`, `DAY_TAG_COLORS` + test.

## v6.24.0 — 2026-10-12

### Added
- **Nhiệm vụ — vật bay ngẫu nhiên qua trời (`utils/taskFlyersAurora.js`, `utils/taskFlyersElf.js`, `TaskSkyBackground.jsx`, `tasks-aurora.css`, `tasks-elf.css`):** port gần nguyên văn `flySpawn` của 2 mockup. Cứ 2,5–7,5s (mobile 4–10s) thả 1 cảnh, tối đa 5 (mobile 3) cùng lúc; tắt khi tab ẩn hoặc máy bật giảm chuyển động. Mặc định ngày: phản lực, biểu diễn, trực thăng, tên lửa, đàn chim, đại bàng, khinh khí cầu, máy bay giấy, băng rôn, UFO; đêm: cú, dơi, máy bay đêm, ISS, phi hành gia, mưa sao băng, đèn trời, cá voi, Hằng Nga, UFO. Rừng tiên có bộ riêng (rồng, ếch, chú lùn, sóc, nai, cá koi, linh hồn rừng…). Keyframe mang tiền tố `tkf-`.
- **Nhiệm vụ — nút "Ngắm cảnh" / "Ngắm rừng" (`TasksPage.jsx`, `tasks-aurora.css`):** ẩn toàn bộ giao diện để xem nền, bấm lại hiện dần. Desktop: viên nhỏ giữa đáy; mobile: nút tròn góc trái dưới.
- **Mặc định — trời đêm (`TaskSkyBackground.jsx`):** bóng chú Cuội ngồi gốc cây đa trên mặt trăng; mobile tối có trăng, sao sáng, chòm sao (không tên); đom đóm lơ lửng nửa dưới trang; mây màu nước bản sáng nhấp nhô.
- **Rừng tiên — tương tác & trang trí (`taskFlyersElf.js`, `TaskSkyBackground.jsx`, `TaskElfDecor.jsx`, `TaskCard.jsx`, `TasksPage.jsx`):** bấm nấm sát đáy → nấm nảy "boing!"; bấm đom đóm → nó bay theo con trỏ 6s; bấm nền → lá rơi + chim/bướm đêm bay ra; sương tan quanh con trỏ. Đánh dấu xong 1 việc → đom đóm bay lên từ chỗ vừa bấm; xong hết việc hôm nay → trái tim đom đóm + "Xong hết việc hôm nay!". Thẻ trễ có dây leo, thẻ xong dây leo nở hoa, thẻ đang làm có đom đóm lượn. Cây chuỗi ngày góc trái dưới (desktop): lớn thêm mỗi ngày làm xong hết việc, đủ 7 ngày nở hoa (`computeDoneStreak` — ngày không có việc bỏ qua, hôm nay còn dở chưa tính).
- **Rừng tiên — rừng đêm mobile:** trăng to hơn, thêm Ngân Hà, lớp sao thứ 4, 6 sao sáng và chòm sao.

### Changed
- **Nhãn hạn trên thẻ gọn hơn (`kanbanUtils.js` `badge.card`, `TaskCard.jsx`, Lịch biểu, Ngày):** thẻ trễ chỉ hiện "15/9", thẻ sắp tới "11/10 09:00"; câu đầy đủ ("Quá hạn · 15 thg 9, 09:00") chuyển vào tooltip. "trễ N ngày" trên thẻ bản tối dùng Be Vietnam Pro như bản sáng.
- **Cột Kanban co theo số thẻ (`TaskKanbanView.jsx`, `tasks-aurora.css`):** hộp cột không còn kéo cao hết trang (lộ nền phía dưới); khung `.tk-col-slot` vẫn cao hết để thả thẻ vào vùng trống.
- **Chip âm lịch bỏ "· Trăng non / Trăng rằm"** (đã có trăng + nhãn pha trên nền).

## v6.23.1 — 2026-10-12

### Added
- **Nhiệm vụ — tạo việc bằng ngăn chi tiết (`TaskDetailDrawer.jsx`, `TasksPage.jsx`, `TaskKanbanView.jsx`, `TaskQuickAdd.jsx`, `AppIcon.jsx`, `tasks-aurora.css`):** theo mockup Rừng tiên. Nút "+ Việc mới" trên header desktop, nút "Chi tiết" ở ô thêm nhanh đầu cột Kanban và cạnh "Thêm việc" trong sheet mobile mở ngăn chi tiết ở chế độ tạo mới: đầu ngăn "VIỆC MỚI · <cột>", chữ đã gõ điền sẵn tên/hạn/giờ/ưu tiên/nhãn, ẩn Thực tế + tab Hoạt động/Ghi chú, chân "Bản nháp" + Huỷ / Tạo việc (⌘↵, mờ khi chưa có tên). Sửa trên bản nháp cục bộ, chỉ ghi DB khi bấm Tạo việc (việc → nhãn → việc con); X/Huỷ/Esc bỏ nháp. Thay `TaskCreateModal` ở trang Nhiệm vụ (file còn lại nhưng không ai import). Dưới 1600px "Việc mới" và "Lịch & sự kiện" chỉ còn icon để header 1440 không cao lên.
- **Sidebar kính lá theo mockup Rừng tiên — dùng chung mọi trang (`Navbar.jsx`, `navbar.css`):** sidebar luôn có `.sidebar--elf` (không phụ thuộc trang hay kiểu Elf/Aurora): nền kính lá (sáng trắng-lục / tối rêu thẫm), logo gradient xanh lá→vàng đồng (tối: mint), mục đang mở là ô trắng nổi (tối: nền + viền mint), chữ/vạch chia/mục con Finance/nút thu gọn theo màu rừng. Rail thu gọn 64px khớp mockup; bản mở rộng dùng cùng bảng màu.
- **Rừng tiên — sương mù ngẫu nhiên (`TaskForestBackground.jsx`, `tasks-elf.css`):** 2 lớp sương trên nền rừng sáng (desktop + mobile), lúc dày lúc mỏng lúc quang theo chu kỳ riêng 38–64s; tan hết thì mảng sương đổi chỗ ngẫu nhiên. Mobile ít mảng hơn, không blur.

### Fixed
- **Mobile — cuộn xuống đáy bị đẩy lên một khoảng trắng (`navbar.css`):** `#root` `min-height: 100vh` cộng padding topbar 52px + tab dưới 60px ở `body` làm trang dư 112px. Trên mobile `#root` trừ chiều cao 2 thanh (trừ Body/Finance vốn ẩn 2 thanh).
- **Hộp chi tiết việc con tràn màn hình trên mobile (`tasks-aurora.css`):** lớp phủ dùng grid `place-items: center` nên track `auto` giãn theo 520px của hộp, `max-width: 100%` vô tác dụng. Đổi sang flex; mobile rộng = màn − 24px, bo 28px; hộp cao quá màn thì phần thân cuộn trong.

## v6.23.0 — 2026-10-10

### Added
- **Hub Định kỳ & Quỹ hợp nhất (Unified Recurring & Funds Hub) (`RecurringScreen.jsx`, `recurringHub.js`, `recurringHub.test.js`, `finance.css`):**
  - **Hợp nhất 5 nguồn dữ liệu nghĩa vụ tài chính:** Gom toàn bộ Hóa đơn định kỳ (`bills`), Thẻ tín dụng (`cards`), Khoản vay (`loans`), Quỹ tiết kiệm (`goals`), và Cho vay (`lendings`) vào 1 màn hình quản lý tập trung duy nhất, thay thế hoàn toàn tab phân mảnh cũ.
  - **Bố cục Hub 2 cột thích ứng (Desktop & Mobile):**
    - Desktop: Cột trái danh sách theo dòng thời gian (Timeline) cuộn độc lập; Cột phải panel chi tiết sticky (`top: 16px`) hiển thị chi tiết nghiệp vụ, breakdown số kỳ, lãi suất float, inline thanh toán.
    - Mobile: Layout 1 cột với Bottom Sheet modal trượt từ dưới lên kèm backdrop và nút đóng khi chọn một nghĩa vụ.
  - **6 thẻ KPI tổng quan (Filter Strips):** Cho phép lọc và thống kê số lượng + tổng tiền theo: Tất cả (`all`), Hóa đơn (`bill`), Thẻ TD (`card`), Khoản vay (`loan`), Tiết kiệm (`save`), Cho vay (`lend`).
  - **Dải lịch mini trực quan 28–31 ngày:** Hiển thị trực quan phân bổ nghĩa vụ theo các ngày trong tháng, đánh dấu ngày hôm nay (`.is-today`), dot/chip nghĩa vụ tới hạn, hỗ trợ click nhảy nhanh tới nghĩa vụ trong ngày.
  - **Phân nhóm Timeline tự động 5 giai đoạn:** Quá hạn (`overdue`), Tuần này (`thisWeek`), Tuần tới (`nextWeek`), Sau đó (`later`), Mục tiêu quỹ / Không hạn (`none`), và nhóm Đã hoàn tất (`done`) dạng collapsible toggle.
  - **Pure utility & test suite riêng (`recurringHub.js`, `recurringHub.test.js`):** Xây dựng các hàm thuần túy `buildHubItems`, `weekBounds`, `groupHubItems`, `hubTotals`, `calendarDays` với 12 test assertions tự động trong `npm test` đạt 100% test pass.
  - **Sửa sau review (giữ nguyên hành vi cũ):** `RuleForm`, `PayBlock`, `ForfeitCalc`, `TermProgress`, `RuleProgress`, `dmy` trả về bản gốc — bản viết lại làm mất field (icon, ghi chú, kiểu số tiền, ngày bắt đầu kỳ, kiểu vay, phí thẻ, lãi cho vay…) và gửi `NULL` vào cột `NOT NULL` (`term_offset`, `rate`, `credit_limit`, `annual_fee`, `cash_advance_fee`, `min_pct`) nên không thêm được hóa đơn/thẻ/khoản không lãi. Panel chi tiết port lại đủ cảnh báo thẻ, tách gốc/lãi vay, lãi cho vay, lịch sử lần trả, giải thích kỳ. `recurringHub`: tiến độ quỹ đọc `fund_id` (trước luôn 0%), vay chỉ-trả-lãi chờ tất toán gốc không còn biến mất, hạn tháng sau không rơi vào "Cuối tháng", ngày 31 về ngày cuối tháng. Sheet mobile có nút đóng/backdrop/Escape và nằm trên tab dưới + FAB. Bỏ header trùng của FinancePage ở màn này.
  - **Theo bản chốt mới (bỏ thanh tiêu đề, hộp thoại chung):** tháng + nút Thêm chuyển lên thẻ Lịch chi; 6 ô KPI đọc đúng số của từng loại (vay = dư nợ gốc, quỹ = đang gửi, cho vay = còn phải thu — trước hiện 0đ); panel chi tiết có khối tiến độ, biểu đồ 6 kỳ + trung bình (`periodHistory`), bỏ dải "Float đang kiếm" (ước lượng đó chuyển vào ô giải thích cạnh số sao kê). `RuleForm` thành `SourceModal` 680px dùng chung Thêm/Sửa, giữ nguyên validation/payload, thêm tạo/sửa quỹ. Mobile: dòng danh sách bỏ cột ngày, lịch thành chấm, panel và hộp thoại là sheet; không thêm FAB riêng (đè FAB QuickCapture).
  - **Hệ thống Design tokens `--n-kind-*`:** Chuẩn hóa bảng màu 5 loại nghĩa vụ tương thích hoàn hảo cả Dark mode và Light mode của Nocturne Design System.

### Removed
- **Dọn code chết (không đổi hành vi):** xoá component không còn được import — `OnboardingModal`, `QuoteWidget` (+ `src/data/quotes.json`), `SubAlert` cùng CSS riêng (`onboarding.css`, `quote-widget.css`, `widgets.css`), `CustomSelect` (CSS `.kb-sort-*` đã mất từ trước; bỏ khỏi RULES §4 + DESIGN.md); xoá export không ai dùng: `RhythmBars` + CSS `.fin-rhythm__bars/col/bar/lbl/avg/cap`, `EXPENSE_BY_KEY`, `INCOME_BY_KEY` (finance `parts.jsx`), `detectAudioUrl` (`kbDeriveUtils.js`), `RECOVERY_LABELS`, `RECOVERY_COLORS`, `DAY_TYPE_SOFTS` (`workoutLogic.js`).

### Fixed
- **Hết chớp màn rỗng khi mở trang (`App.jsx`, `useBiometrics.js`, `useNutrition.js`, `useTags.js`, `useCollections.js`, `BodyPage.jsx`, body `OverviewScreen`/`BiometricsScreen`/`NutritionScreen`, `TaskListSection.jsx`, `CollectPage.jsx`):** App chờ khôi phục session xong mới vẽ page (trước đó user = null nên mọi hook tưởng là guest và vẽ màn rỗng). Body thêm `hasLoaded` cho số đo/dinh dưỡng, các màn hiện `SkeletonList` tới khi dữ liệu về. Tasks, tag ở Settings và Knowledge không còn hiện "chưa có gì" ở frame đầu; Knowledge đổi dòng chữ chờ sang skeleton.
- **Knowledge (`CollectPage.jsx`):** bỏ prop chết `onOpenPalette={() => setPaletteOpen(true)}` — `setPaletteOpen` chưa từng tồn tại và `KBSubHeader` không nhận prop này (ESLint `no-undef`).

## v6.22.0 — 2026-10-08

### Added
- **Trang chủ Trung tâm Điều khiển (Command Center / Home Dashboard) & Tầng Cảnh báo Toàn diện (Zero-Blindspots Alert Layer) (`HomeDashboard.jsx`, `dashboardAlerts.js`, `dashboardAlerts.test.js`, `dashboard.css`, `LandingPage.jsx`, `App.jsx`, `Navbar.jsx`):**
  - **Tầng 1 (🚨 Cần xử lý ngay):** Bảng tổng hợp các nghĩa vụ và công việc quá hạn/đến hạn hôm nay không bỏ sót bất kỳ hạng mục nào: Task quá hạn, Hóa đơn quá hạn/đến hạn, Sao kê thẻ tín dụng quá hạn/đến hạn, Khoản nợ vay ngân hàng quá hạn/đến hạn, Nợ gốc đến kỳ tất toán, Người khác nợ tiền quá hẹn trả; nút thao tác trực tiếp 1-chạm (Xong task, Dời hôm nay, Trả hóa đơn, Bỏ kỳ, Trả sao kê, Ghi trả nợ, Thu nợ).
  - **Tầng 2 (🎯 Tiêu điểm hôm nay):** Lưới an toàn 3 cột: Checklist nhiệm vụ hôm nay kèm thêm việc nhanh, Thể hình & Sức khỏe (bài tập theo lộ trình đang kích hoạt hoặc trạng thái nghỉ ngơi Rest day), Nhắc nhở sắp tới hạn 1–3 ngày (sổ tiết kiệm đáo hạn, phí thường niên thẻ, hóa đơn sắp tới).
  - **Tầng 3 (📊 Bức tranh nhịp sống):** Thanh tiến độ ngân sách chi tiêu tháng đang chạy vs hạn mức, cùng lối tắt truy cập nhanh 5 phân hệ cốt lõi (Nhiệm Vụ, Tài Chính, Body, Knowledge, Vault).
  - **Dọn dẹp hệ thống:** Loại bỏ modal `OnboardingModal` vô dụng và gỡ bỏ widget `SubAlert` ở chân Sidebar giúp giao diện thoáng đãng, chống lỗi vỡ layout trên desktop.
- **Ra mắt phân hệ Body — Thể Hình & Sức Khỏe (`/body`, 3 migration Supabase, 3 hooks, 8 màn hình, Three.js 3D Canvas, 21 bài tập, 14 nhóm cơ; `supabase/migrations/20261008000000_body_workout_v6_22_0.sql`, `supabase/migrations/20261008000001_body_biometrics_v6_22_0.sql`, `supabase/migrations/20261008000002_body_nutrition_checkin_v6_22_0.sql`, kèm 3 bản sao `data/migration_v6.22.0_body_*.sql`, `useWorkouts.js`, `useBiometrics.js`, `useNutrition.js`, `workoutLogic.js`, `bodyMetrics.js`, `BodyPage.jsx`, `MuscleBodyCanvas.jsx`, `MuscleMapScreen.jsx`, `LiveSessionScreen.jsx`, `RoutineScreen.jsx`, `WorkoutHistoryScreen.jsx`, `BiometricsScreen.jsx`, `NutritionScreen.jsx`, `OverviewScreen.jsx`, `ExerciseLibraryScreen.jsx`):**
  - **Lộ trình theo thứ trong tuần (D1):** Khung kế hoạch gán bài theo T2..CN. Bỏ buổi không dời lệch tuần; hỗ trợ tập bù buổi đã bỏ bất kỳ lúc nào.
  - **Auto-progression (D2):** Sau buổi tập hoàn thành $\ge$ mục tiêu, hệ thống gợi ý tăng $+1\text{ rep}$ ($+5\text{s}$), người dùng duyệt để cập nhật thẳng vào lộ trình gốc.
  - **Phòng tập trực tiếp (Live Session):** Straight sets, Circuit (20s/90s), Superset (15s/75s). Khóa đổi chế độ khi buổi tập đã bắt đầu; đồng hồ delta timestamp chống lệch giờ khi khóa màn hình; chuông beep Web Audio API OscillatorNode báo hết giờ nghỉ độc lập mạng; ghi log từng set và phát hiện PR tự động (1RM Epley). Tự động dọn dẹp các phiên dở dang (`abandoned`) trước khi mở phiên mới, tuân thủ ràng buộc unique index PostgreSQL.
  - **Bản đồ cơ 3D (D5):** Đóng gói thư viện `three` từ npm, render 14 nhóm cơ giải phẫu từ khối cầu toán học; xoay 360°, cuộn zoom, tooltip tiếng Việt; 3 chế độ tô màu: Nhóm cơ, Tải 7 ngày (heat map tính từ set thật), Phục hồi 3 trạng thái tính động; giải phóng triệt để WebGL context & bộ nhớ khi unmount; fallback 2D mượt mà.
  - **Sinh trắc học & Năng lượng (M2):** Tính toán BMI WHO châu Á kèm kim đồng hồ gauge động, BMR Mifflin-St Jeor, TDEE và Body Score (0–100) trên dữ liệu thực tế. Đánh dấu lần cân lệch giờ (outlier), bộ lọc sparkline 7d/30d/90d.
  - **Dinh dưỡng tối giản & Check-in tuần (M3, D6):** Ghi nhận 4 bữa ăn kèm macro calo/đạm/carb/béo tự cân đối theo TDEE, lưu món mẫu chọn nhanh 1 chạm, theo dõi 8 ly nước (2.000ml) theo múi giờ địa phương GMT+7 (`toDateStr`). Check-in tuần đánh giá thể trạng 4 tiêu chí 1–5 sao tính số tuần theo ISO-8601.
  - Bộ test thuần `workoutLogic.test.js`, `bodyMetrics.test.js`, `bodyContract.test.js` đạt 100% độ bao phủ hợp đồng.

### Fixed
- **Body Live Session — mất nút trên mobile (`LiveSessionScreen.jsx`, `body.css`):** nút "Bắt đầu Set" / "Hoàn thành Set" bị bottom nav 64px che, không cuộn tới được (root `height:100%` làm nội dung tràn nên `padding-bottom` của vùng cuộn mất tác dụng). Đổi sang `min-height`; trên mobile thanh hành động thành action bar full-width ở đáy card (không sticky để khỏi đè chữ khi cuộn).
- **Body Live Session — bài tính giây tự chạy (`LiveSessionScreen.jsx`):** đồng hồ đếm ngược thay vì đếm lên; hết nghỉ tự vào set kế (kể cả set 1 của bài mới) và tự bật đồng hồ sau khoảng đếm ngược chuẩn bị (Tắt/5/10/15s, chọn trước set đầu của buổi, nhớ bằng `localStorage`); về 0 thì bíp, tự ghi đủ mục tiêu và sang nghỉ. Vào "Hướng dẫn" giữa chừng sẽ tạm dừng đồng hồ.
- **Body Live Session — sửa số set ở màn kết quả (`LiveSessionScreen.jsx`, `useWorkouts.js`, `BodyPage.jsx`):** mỗi ô set là ô nhập sửa trực tiếp (để trống = bỏ set), lưu qua `updateSetValue`; set mới có id do client tạo để sửa được ngay. Chưa tính lại cờ PR sau khi sửa.
- **Body Live Session — gọn giao diện:** thanh trên chỉ còn đồng hồ + vị trí + nút `⋯` (Kết thúc / Tạm dừng / Hủy); chọn chế độ thành 3 nút gọn kèm số phút, bỏ dòng "Thứ tự"; thở/tempo/lỗi hay gặp/cảnh báo chấn thương/video gộp vào mục "Chi tiết kỹ thuật & video" thu gọn; bỏ các nhãn thừa ("BÀI x/y", "MỤC TIÊU", "Cách thực hiện chuẩn", "Chế độ: … cố định", "Nhập số rep…", "Hít thở đều").
- **Trang chủ — cảnh báo bị sót/báo sai, bug hiển thị và theme (`dashboardAlerts.js`, `financeLogic.js`, `HomeDashboard.jsx`, `dashboard.css`, `RecurringScreen.jsx`, `FinancePage.jsx`, `useUserTasks.js`, `dashboardAlerts.test.js`, `financeLogic.test.js`):**
  - **Không còn "biến mất" khi sang kỳ:** `billCycle` bám kỳ tháng trước chưa trả cho cả hóa đơn hằng tháng; `loanCycle` mới cho khoản vay (đếm số kỳ, bỏ kỳ trước `opened_at`, null khi đủ số kỳ) — dùng chung cho Trang chủ và màn Khoản vay; `cardCarryOver` mới giữ nợ sao kê kỳ trước (FIFO, không tra nhãn kỳ) và hiện ở màn Thẻ. Sổ tiết kiệm đã đáo hạn chưa tất toán vào nhóm cần xử lý.
  - **Không còn báo sai:** khoản vay đã đủ kỳ / mới mở không báo quá hạn; vượt ngân sách dùng tên danh mục và tách khỏi "Sắp tới hạn"; nhãn ưu tiên theo thang của app (Urgent…) thay cho "P5".
  - **Trang chủ:** không báo "đúng hạn" khi đang tải hoặc Finance lỗi (thêm `hasLoaded` cho `useUserTasks`, banner lỗi + Tải lại); task hôm nay không còn hiện 2 lần; card Body hiện đúng tên bài (`exerciseMap`) và bỏ qua buổi dở của hôm trước; % ngân sách không bị chặn 100%; cảnh báo mở đúng tab Định kỳ; "Sắp tới hạn" bấm được, có số tiền, có "Xem thêm"; "Bỏ kỳ" hỏi xác nhận; toast báo đúng khi thao tác lỗi; lời chào lấy tên ở `profiles`; ngày tự cập nhật khi mở qua đêm.
  - **Theme:** `dashboard.css` dùng các biến không tồn tại (`--card-bg`, `--border`, `--text`, `--bg`) nên card mất nền/viền ở cả hai theme — chuyển sang token thật + alias `--dash-*`, bỏ ~70 màu cứng và style inline, hỗ trợ light mode, `prefers-reduced-motion`, focus bàn phím cho hàng bấm được.
- **Trang chủ — giao diện theo bản thiết kế chạy bằng dữ liệu thật, sửa lỗi sau merge (`HomeDashboard.jsx`, `dashboard.css`, `dashboardMetrics.js` mới + `dashboardMetrics.test.js`, `useCollections.js`, `AppIcon.jsx`, `TaskDetailModal.jsx`, finance `OverviewScreen.jsx`):**
  - **Bỏ toàn bộ số mẫu** (hạn mức 18tr, đường chi hình sin, lịch "Viettel/Netflix", radar "Internet FPT", ô module "41 việc / 765k / 64,95 kg / 214 ghi chú / 86 mục", tuần tập và nhóm cơ cố định). Thay bằng `dashboardMetrics.js` thuần: chi cộng dồn + dự kiến cuối tháng, 4 danh mục theo `budgetBreakdown`, lịch thanh toán (hóa đơn tới kỳ, sao kê thẻ, kỳ vay, phí thường niên; trạng thái đọc từ giao dịch, 35/42 ô không mất ngày cuối tháng), sắp tới hạn nhóm theo ngày đến hạn thật, tuần tập T2→CN, phục hồi cơ theo `calculateRecoveryMetrics`, ô Nhiệm vụ (14 ngày, % đúng hạn), Tài chính (chi TB/ngày, tháng trước), Body (cân nặng → mục tiêu), Knowledge (`fetchStats` chỉ đếm + ngày tạo). Vault không mở khóa thì không bịa số mục.
  - **Sửa lỗi:** crash `cats.map` khi có ngân sách; nhãn ưu tiên P1–P5 suy đúng từ thang 0–5 (Urgent = P1, không ưu tiên thì không hiện); việc hôm nay đã xong vẫn hiện để bỏ tick; icon `arrowUpRight` thiếu (hiện thành hộp); comment `dashboard.css` bị hỏng mã hóa khi merge + BOM.
  - **"Đã trả" tại chỗ** cho hóa đơn số tiền cố định, sao kê thẻ và kỳ vay (hỏi xác nhận, ghi hôm nay); khoản khác mở đúng tab Định kỳ. Tên khoản/việc là nút bấm được bằng bàn phím.
  - Tổng quan Finance hiện nợ sao kê kỳ cũ (`cardCarryOver`) và bỏ thẻ đã đóng; xóa nhiệm vụ từ popup chi tiết hỏi xác nhận ở mọi màn.
  - **Dự kiến cuối tháng tách cố định / biến đổi** (`budgetForecast`): cố định đã trả (`is_fixed`) + cố định còn đến hạn trong tháng (lịch thanh toán: hóa đơn, phí thường niên, phần lãi của kỳ vay; sao kê thẻ không tính vì đã chi lúc quẹt) + chi biến đổi ngoại suy theo nhịp. Trước đây ngoại suy cả tổng nên lãi vay/tiền nhà trả đầu tháng bị nhân ~3 lần (ví dụ 9,9tr sau 9 ngày → 34tr thay vì ~22tr).
  - Khối "Cần xử lý ngay": cột không còn mục thì ẩn, cột còn lại giãn hết chiều ngang, trạng thái cột ẩn thành nhãn ở góc tiêu đề ("Tài chính: đã xử lý hết" / "Nhiệm vụ: không còn quá hạn"; Finance lỗi thì nhãn vàng "chưa kiểm tra được").
  - "Nhiệm vụ hôm nay" trống: gợi ý tối đa 3 việc có hạn trong 7 ngày tới, nút "+ Hôm nay" và "Thêm cả N" (kéo cả ngày bắt đầu về khi cần để không vi phạm CHECK `user_tasks_start_before_due`); ẩn thanh tiến độ khi trống; nút cao 36px trên mobile.
- **Đồng nhất Header & Điều hướng phân hệ Body:** Ẩn hoàn toàn header mặc định (`topbar`) và thanh bottom tabs của Life Hub khi truy cập `/body`, chỉ hiển thị 1 header và bottom nav chuyên biệt của Body; xóa bỏ đè giao diện và padding thừa trên mobile.
- **Tương tác Bản đồ cơ 3D (`MuscleMapScreen`):** Bổ sung nút đóng (✕), thanh kéo thu gọn thành pill 48px và nút bật/tắt (eye/eyeSlash) trên floating toolbar, giải phóng toàn bộ vùng hiển thị và raycast sự kiện chạm cho chi dưới (đùi trước, đùi sau, bắp chân, bàn chân); chạm cơ trên mô hình 3D tự động bung mở lại bảng chi tiết tương ứng.
- **PostgreSQL 15+ Composite Foreign Key:** Sửa lỗi cú pháp `ON DELETE SET NULL (routine_id)` và `ON DELETE SET NULL (routine_item_id)` trên các khóa ngoại composite có `user_id NOT NULL`.
- **An toàn phiên tập & Unique Constraint:** Xử lý `idx_body_sessions_one_in_progress` ngăn ngừa crash khi có buổi tập dở dang từ trước; đổi `logSet` sang `upsert` trên composite key `(id, user_id)` tránh duplicate key vi phạm.
- **Loại bỏ dữ liệu giả:** Toàn bộ thành tích bài tập, lịch sử tập, tải cơ và trạng thái phục hồi được tính toán động từ `recentSets` và `body_routine_items` thực tế của người dùng, không còn số liệu ngụy tạo.
- **Body — rà soát toàn bộ module (`workoutLogic.js`, `bodyMetrics.js`, `useWorkouts.js`, `BodyPage.jsx`, `LiveSessionScreen.jsx`, `OverviewScreen.jsx`, `RoutineScreen.jsx`, `NutritionScreen.jsx`, `BiometricsScreen.jsx`, `MuscleMapScreen.jsx`, `WorkoutHistoryScreen.jsx`, `ExerciseLibraryScreen.jsx`, `ExerciseVideoPlayer.jsx`, `AppIcon.jsx`, `body.css`, `body-exercises.json`, test `workoutLogic`/`bodyMetrics`/`bodyContract`):**
  - **Live:** tải lại trang tiếp tục đúng set đang dở (slot `routine_item:set_no`, nhảy tới slot còn trống), giữ chế độ tập (`mode` lưu vào phiên khi ghi set đầu) và thời gian đã tập (`duration_seconds` lưu khi tạm dừng); nghỉ theo loại (giữa set / vòng / chuyển bài), superset không nghỉ giữa 2 bài trong cặp (theo thiết kế, trước là 15s); "Lần trước" theo buổi trước gần nhất; nút "Bỏ bài"; ring đếm giờ cho bài theo giây. Bắt đầu buổi mới khi còn buổi dở → hỏi xác nhận; buổi tự do/tập lẻ không gắn vào lộ trình.
  - **PR:** mốc riêng cho bodyweight và có tạ (e1RM Epley), lần đầu tập một bài chỉ là mốc, tối đa 1 PR/bài/buổi. **Auto-progression trước đây không bao giờ kích hoạt** (truyền record camelCase) — đã sửa.
  - **Phục hồi cơ (D4):** chỉ 3 trạng thái Cần nghỉ / Đang hồi / Sẵn sàng kèm số giờ, bỏ hiển thị %; test 6.1 đổi từ % sang trạng thái theo D4.
  - **Bỏ số bịa khi thiếu dữ liệu:** Tổng quan đọc đúng cột (`goal_weight_kg`, `start_date`/`weeks`, số set từ `recentSets`, `exercise_key`/`target_val`); Lộ trình hiện tỉ lệ bám lịch thật thay "100%"; Cơ thể bỏ cân/điểm/xu hướng/số đo vòng/mục tiêu mỡ-cơ/bệnh lý mặc định, khoảng cân chuẩn theo chiều cao thật; mục tiêu macro dùng chung `calculateMacroTargets` cho Tổng quan và Dinh dưỡng; Lịch sử không mặc định 40 phút.
  - **Cơ thể:** thêm Giới tính, Năm sinh, mức "Rất nặng" vào hồ sơ (cần cho BMR/TDEE); đo thước dây hiện tỉ lệ eo/cao thay mỡ nội tạng đoán, **sửa lỗi không lưu được** (`source: 'navy_tape'` vi phạm CHECK).
  - Xóa lộ trình và gỡ video dùng `ConfirmModal` (bỏ `window.confirm`); bỏ nhãn "Nguồn" y khoa, thêm lưu ý tham khảo; sửa tên icon sai (hiện thành hộp), thêm `ruler`/`clipboard`; thêm `.body-btn-ghost`; gỡ 2 link video hỏng (chin-up 404, box-squat sai ID).
- **Body — link video tự gắn lưu trên Supabase thay localStorage (`supabase/migrations/20261009000000_body_exercise_videos_v6_22_0.sql` + bản sao `data/migration_v6.22.0_body_exercise_videos.sql`, `useExerciseVideo.js`, `ExerciseVideoPlayer.jsx`, `mediaUtils.js`):** bảng `body_exercise_videos` (1 link/bài, RLS own-row, chỉ nhận `http(s)://`). Link cũ trong localStorage tự chuyển lên DB một lần rồi xóa key; guest chỉ giữ trong bộ nhớ. `normalizeHttpUrl` thêm `https://` khi thiếu và chặn `javascript:`/`data:`. Gỡ link tự gắn → quay về video mặc định.

### Removed
- **Hạn mức (ngân sách) và Thu định kỳ ("Sẽ nhận") gỡ hẳn khỏi app (`useFinance.js`, `financeLogic.js`, `dashboardAlerts.js`, `dashboardMetrics.js`, `HomeDashboard.jsx`, `dashboard.css`, `RecurringScreen.jsx`, `FinancePage.jsx`, `CatsScreen.jsx`, `AddScreen.jsx`, test `financeLogic`/`dashboardAlerts`/`dashboardMetrics`/`financeMigration`/`financeScreensContract`):**
  - Hạn mức: UI đặt hạn mức đã gỡ từ 01/09/2026 nhưng Trang chủ vẫn đọc `finance_budgets` (chữ "chưa đặt hạn mức", cảnh báo "Vượt ngân sách" không sửa được). Nay `useFinance` không tải bảng này, bỏ `upsertBudget`, `budgetBreakdown`, `suggestedDailySpend` và cảnh báo vượt ngân sách. Card Trang chủ đổi thành **"Chi tiêu tháng X"**: đường cộng dồn bậc thang so với đường tháng trước, % so cùng kỳ, dự kiến cuối tháng so tổng tháng trước, 4 nhóm chi nhiều nhất kèm % trong tổng và ▲/▼ so cùng kỳ.
  - Thu định kỳ: bỏ tab "Sẽ nhận" (danh sách, form, nút Đã nhận, 1 nút xóa), `incomeRules`/`addIncomeRule`/`updateIncomeRule`/`deleteIncomeRule`/`receiveIncome`, `'in'` khỏi `RECURRING_SEGS` (handoff cũ `kind:'in'` bị bỏ qua an toàn), mục schema tương ứng ở màn Danh mục. Form Nhập nhanh vẫn chỉ ghi khoản chi — Finance chỉ theo dõi chi.
  - **Database (user đồng ý xóa, user tự chạy): `migration_v6.22.0_finance_drop_income_budgets.sql`** + bản local `20261009100000_finance_drop_income_budgets_v6_22_0.sql` — drop `finance_income_rules`, `finance_budgets`, RPC `finance_receive_income`, hàm `finance_refresh_income_progress` và 2 index; viết lại `finance_validate_transaction_references` / `finance_sync_transaction_rule_progress` bỏ nhánh thu định kỳ; gỡ liên kết giao dịch thu cũ (`income_rule_id` → NULL, giữ `income_period`, giao dịch không mất) và thêm CHECK `finance_tx_income_rule_retired`. Không CASCADE, không drop cột (tránh Postgres âm thầm xóa CHECK nhiều cột của bill/loan/card/saving), giữ `finance_valid_income_category`. Một transaction, in số dòng sắp mất, tự verify, idempotent. **Deploy frontend trước rồi mới chạy.** `reset_user_data.sql` bỏ 2 lệnh `DELETE` tương ứng; test hợp đồng khóa thứ tự và các điểm trên.
  - Test hợp đồng cập nhật theo việc gỡ: số luồng xóa có xác nhận 9 → 8 (mất nút xóa khoản thu), `useFinance` không còn gọi `finance_receive_income` / tải hai bảng trên.
- **"Nhịp chi trong kỳ" (Finance › Tổng quan, `OverviewScreen.jsx`, `finance.css`):** tính bằng `spendingRhythm` chung thay vì tự lọc giao dịch (không còn rủi ro lệch với tổng chi); màu cứng (`#6949E8`, `#15161A`…) đổi sang token Nocturne `--n-*` nên đọc được ở giao diện tối.

## v6.21.0 — 2026-10-06

### Changed
- **Thời gian task = 2 mốc tuỳ chọn: Bắt đầu + Hạn — thay "Khung giờ làm" Từ–đến của v6.17.0 (Bước A + B; `data/migration_v6.21.0_task_start_deadline.sql` + bản local `supabase/migrations/20261006020000_task_start_deadline_v6_21_0.sql`, `useUserTasks.js`, `calendarTimeUtils.js`, `kanbanUtils.js`, `subtaskUtils.js`, `taskFields.js`, `TaskForm.jsx`, `DatePickerPopover.jsx`, `TaskCreateModal.jsx`, `TaskListSection.jsx`, `TaskKanbanView.jsx`, `TaskDetailModal.jsx`, `SubtaskList.jsx`, `CalendarAgendaView.jsx`, `QuickCapture.jsx`, `TasksPage.jsx`, `tasks.css`):**
  - Form: 1 dòng **Thời gian** (`▶ T2, 5/10 · 09:00 → 📅 T5, 8/10`, ✕ bỏ cả hai) mở `DatePickerPopover` **`mode="task"`** (kiểu Plane/ClickUp, `datepicker.css`, `DESIGN.md`): 2 ô Bắt đầu / Hạn — ô đang chọn (mặc định Hạn) nhận lần bấm lịch/phím tắt, đặt Bắt đầu xong tự sang Hạn; lịch tô khoảng giữa; giờ ẩn sau nút **Thêm giờ**; Bắt đầu sau Hạn → báo lỗi, khoá Lưu (`isStartAfterDue`, dùng chung với TaskForm). Kết thúc = Hạn — khung 9–10h = Bắt đầu 9:00, Hạn 10:00; bấm ô giờ trên lịch Ngày/Tuần điền sẵn như vậy. Bắt đầu sau Hạn → không cho lưu (khớp CHECK DB). Task lặp bắt buộc có Hạn.
  - **Task không ngày**: task mới mặc định không ngày (QuickCapture, nút thêm Kanban, form Danh sách); tạo từ Lịch thì điền sẵn ngày. Danh sách có nhóm **Không hạn**; Kanban chỉ hiện task không hạn ở bộ lọc Tất cả (xếp cuối cột); Lịch không hiện.
  - Bỏ quy ước "23:59 = Hết ngày": không giờ = NULL. Hết nhắc lúc 23:59; DatePickerPopover không tự điền giờ hiện tại, có nút **Bỏ giờ**, nhãn header theo prop `label`.
  - **Giờ bắt đầu làm thật** (`started_at`): `updateTask`/`uncompleteTask` ghi khi task sang Doing **lần đầu** (mọi đường: kéo thẻ, nút nhanh, popup; tạo thẳng vào cột Doing cũng ghi). Không đè kế hoạch Bắt đầu, không copy sang kỳ lặp sau, không sinh dòng log riêng. Thẻ Kanban Doing hiện `▶ từ 14:05`; popup Chi tiết hiện Bắt đầu làm + "mất 2h25p" khi xong (`formatSpent`).
  - Nhắc giờ: "Đến giờ làm" lúc Bắt đầu (bỏ qua nếu task đã ở Doing; `until` = giờ Hạn cùng ngày), "Đến hạn" chỉ khi Hạn có giờ.
  - **Lịch (Bước B — `CalendarDayView.jsx`, `WeekCalendar.jsx`, `MonthCalendar.jsx`, `CalendarAgendaView.jsx`, `week-calendar.css`):** task nằm ở MỌI ngày từ Bắt đầu đến Hạn (`taskSpan` / `bucketTasksByDay`, vòng lặp cắt theo khoảng đang xem). Lưới Ngày/Tuần (`computeDayLayout(tasks, dateStr, …)`): Bắt đầu + Hạn cùng ngày, cả hai có giờ → khối; ngày Hạn có giờ → mốc ⏰; ngày Bắt đầu có giờ → mốc ▶ (`kind: 'start'`, không vẽ khối tới nửa đêm); ngày giữa / không giờ → hàng Cả ngày. Chip cả ngày, chip Tháng mang ký hiệu ▶ / ↔ / ⏰ của task nhiều ngày (`taskDayMark`); Lịch biểu hiện `▶ 09:00`, `⏰ 17:00`, "↔ Nhiều ngày". `getCompletedTasksRange` option `byDueDate` → `byPlan`: lấy task đã xong có khoảng Bắt đầu→Hạn giao khoảng xem. Class `.week-cal__event--deadline` → `--marker` (dùng cho cả 2 loại mốc). `MonthCalendar`: `pad` ra module scope.
  - Task lặp: kỳ sau dời Bắt đầu cùng khoảng với Hạn; subtask copy dời cả Bắt đầu.
  - Test cập nhật theo mô hình mới (`weekCalendarLogic`, `kanbanLogic`, `subtaskUtils`, `taskFields`): fixture khối giờ chuyển từ `start_time/end_time` sang `start_date+start_time → due_date+due_time`, giữ nguyên khoảng giờ; `computeDayLayout` nhận thêm `dateStr`; thêm case mốc ▶, task nhiều ngày, gom theo ngày qua tháng.

### Notes
- **Migration v6.21.0 sửa dữ liệu (user đã đồng ý):** giờ hạn 23:59/00:00 → NULL; khung giờ cũ → Bắt đầu = ngày hạn + giờ bắt đầu, giờ Hạn = giờ kết thúc (nếu chưa có giờ hạn hợp lệ); **xoá cột `end_time`**; `due_date` bỏ NOT NULL; thêm `start_date`, `started_at` và 3 CHECK. Chạy trên Supabase SQL Editor **trước** khi deploy (code mới gửi `due_date = null` / `started_at`, DB cũ sẽ từ chối).

## v6.20.0 — 2026-10-06

### Changed
- **Subtask = task đầy đủ chi tiết, chỉ sống bên trong task cha — thay checklist JSONB (`data/migration_v6.20.0_subtask_order.sql` + bản local `supabase/migrations/20261006010000_subtask_order_v6_20_0.sql`, `SubtaskList.jsx` viết lại, `subtaskUtils.js` viết lại, `useUserTasks.js`, `TaskForm.jsx`, `TaskDetailModal.jsx`, `TaskKanbanView.jsx`, `TaskListSection.jsx`, `TaskCreateModal.jsx`, `TasksPage.jsx`, `taskFields.js`, `tasks.css`, `task-detail.css`, `kanban.css`):**
  - Subtask là row `user_tasks` có `parent_task_id` (v6.19.0) → bấm tên mở đúng popup Chi tiết (mô tả, hạn, giờ, ưu tiên, tag, ghi chú, lịch sử). Nhưng **ẩn khỏi mọi view bên ngoài**: hook loại subtask khỏi `pendingTasks`/`skippedTasks`/`completedToday`/các nhóm Danh sách, `getCompletedTasksRange` lọc ở client → Kanban, Danh sách, 4 view Lịch, số đếm, bộ chọn task Finance/Knowledge không thấy subtask. Bỏ chip `↳`/badge task con ngoài thẻ của v6.19.0.
  - `fetchTasks` tải thêm mọi subtask của các task cha đã tải (lô 100 id) để badge `☑ x/y` đúng cả subtask đã xong ngày cũ.
  - `SubtaskList` (mode `edit`: popup Chi tiết + form sửa; mode `tick`: thẻ Kanban, hàng Danh sách mở rộng): tick = complete/uncomplete, bấm tên = mở popup, kéo thả (+ Alt+↑/↓) ghi `sort_order` qua `reorderSubtasks` (ghi thẳng, không sinh activity log, có rollback), xoá có xác nhận, Enter = thêm. Form tạo task: subtask nháp, tạo cùng task cha qua `addSubtasks`.
  - Migration v6.20.0: cột `sort_order`, FK task cha đổi `SET NULL` → **`ON DELETE CASCADE`** (xoá task cha xoá subtask; `deleteTask` gỡ subtask khỏi state).
  - Subtask **vẫn được nhắc giờ**; **không cộng XP**. Task cha lặp → kỳ sau copy subtask (chưa xong, hạn dời theo, không mang recurrence riêng — `subtaskCopiesForNextOccurrence`).
  - Cột `subtasks` JSONB (v6.18.0) không còn dùng (không có dữ liệu thật); giữ trong DB, chưa xoá. Bỏ code checklist: `summarizeSubtaskChange`, diff field `subtasks`, `convertSubtaskToTask`; xoá `ChildTaskList.jsx`.
  - Test `subtaskUtils.test.js` viết lại theo mô hình mới (sắp xếp, gộp DB+state, tiến độ, kéo thả chỉ ghi phần đổi, copy kỳ lặp).
- **Popup Chi tiết: khu Hoạt động & Ghi chú thu gọn mặc định** (`TaskDetailModal.jsx`, `task-detail.css`) — nút hiện số dòng, bấm để mở tab.

### Fixed
- **Service worker trả code cũ ở dev server (`public/sw.js` v1.3.0, cache `lh-pwa-v1.4.0`):** SW đăng ký cả khi `npm run dev` và cache-first MỌI file cùng domain — kể cả module không hash của Vite (`/src/…`) → sửa code, reload vẫn thấy giao diện cũ. Nay cache-first chỉ cho `/assets/…` (file build có hash) + icon precache; đổi tên cache để bản cũ bị xoá khi SW mới kích hoạt.

### Notes
- **Thứ tự:** chạy `data/migration_v6.20.0_subtask_order.sql` trên Supabase SQL Editor **sau** v6.19.0 và **trước** khi deploy.

## v6.19.0 — 2026-10-06

### Added
- **Task con liên kết — kiểu ClickUp/Asana, hay dán link card vào checklist Trello (`data/migration_v6.19.0_task_parent.sql` + bản local `supabase/migrations/20261006000000_task_parent_v6_19_0.sql`, `ChildTaskList.jsx` mới, `TaskDetailModal.jsx`, `TaskKanbanView.jsx`, `TaskListSection.jsx`, `TasksPage.jsx`, `SubtaskList.jsx`, `useUserTasks.js`, `subtaskUtils.js`, `taskFields.js`, `tasks.css`, `task-detail.css`, `kanban.css`):**
  - Cột `user_tasks.parent_task_id` + FK composite `(parent_task_id, user_id) → (id, user_id)` (ép task cha cùng chủ — FK bỏ qua RLS) `ON DELETE SET NULL (parent_task_id)` (Postgres 15+, migration tự từ chối nếu thấp hơn), CHECK không tự trỏ, index partial.
  - Task con là row `user_tasks` thật → mở đúng popup Chi tiết, có đủ field/nhắc/XP/lịch sử; hiện ở mọi view với chip `↳ Task cha`, task cha có badge số task con chưa xong.
  - Popup Chi tiết task cha: khu **Task con** (tick = complete/uncomplete, bấm tên = mở task con, Enter = tạo). Dữ liệu = `getChildTasks` (DB, đủ task con xong ngày cũ) gộp state bằng `mergeChildTasks` (có test).
  - Checklist: nút ↗ đổi thành **Chuyển thành task con** (giữ liên kết thay vì tạo task độc lập).
  - Hook: `addTask({ parentTaskId })` (chỉ gửi khi có), `getChildTasks`, `deleteTask` gỡ `parent_task_id` của task con trong state, `spawnRecurringTask` giữ `parent_task_id`.
  - Activity log: `parent_task_id` hiện "Gắn vào / Gỡ khỏi task cha" thay vì uuid.

### Fixed
- Kanban nhận `refreshKey` → cột Done tải lại khi đóng popup Chi tiết (trước đây task hoàn thành trong popup, và badge checklist của thẻ Done sửa qua popup, chỉ cập nhật sau khi đổi bộ lọc/reload).
- Popup Chi tiết mount lại theo `key={task.id}` khi chuyển giữa task cha ↔ task con (không lẫn log/tab của task trước).

### Notes
- **Thứ tự:** chạy `data/migration_v6.19.0_task_parent.sql` trên Supabase SQL Editor **trước** khi deploy (sau v6.17.0 và v6.18.0 nếu chưa chạy).

## v6.18.0 — 2026-10-05

### Added
- **Tasks GĐ5 — Việc con / checklist kiểu Trello (`data/migration_v6.18.0_task_subtasks.sql` + bản local `supabase/migrations/20261005010000_task_subtasks_v6_18_0.sql`, `SubtaskList.jsx` mới, `subtaskUtils.js` mới, `TaskForm.jsx`, `TaskDetailModal.jsx`, `TaskKanbanView.jsx`, `TaskListSection.jsx`, `TaskCreateModal.jsx`, `TasksPage.jsx`, `useUserTasks.js`, `taskFields.js`, `tasks.css`, `task-detail.css`, `kanban.css`):**
  - Cột `user_tasks.subtasks JSONB NOT NULL DEFAULT '[]'` (CHECK là mảng); phần tử `{id, title, done, due_date}`. Chọn JSONB thay vì row con `parent_id` để không đụng Lịch/Kanban/recurrence/XP (6 chỗ vỡ của `parent_id` ghi ở Notes v4.28.0).
  - `SubtaskList` 2 chế độ: `edit` (popup Chi tiết + TaskForm: thêm Enter-thêm-tiếp, tick, đổi tên, hạn riêng, kéo thả + Alt+↑/↓, xoá, chuyển thành task) và `tick` (thẻ Kanban, hàng Danh sách mở rộng). `SubtaskBadge` `☑ 2/4`.
  - `useUserTasks.convertSubtaskToTask` — tạo task trước rồi mới gỡ việc con (lỗi giữa chừng không mất dữ liệu).
  - Task lặp: kỳ sau mang checklist, bỏ tick hết, hạn riêng dời theo `daysBetween(due cũ, due mới)`.
  - Activity log: `diffTaskFields` ghi 1 câu tóm tắt (`summarizeSubtaskChange`) thay cho 2 cục JSON; mảng rỗng ↔ chưa có cột không sinh log.
  - Payload chỉ chạm cột `subtasks` khi task dùng checklist → task thường vẫn tạo/sửa được khi DB chưa chạy migration.
  - Test mới `src/__tests__/tasks/subtaskUtils.test.js` (wire vào `npm test`); `taskFields.test.js` thêm case diff checklist.

### Removed
- Kanban không còn đọc dòng `- [ ]`/`- [x]` trong mô tả để hiện checklist chỉ-xem (thay bằng cột `subtasks`); CSS `.kanban-subtask-item` bỏ.

### Notes
- **Thứ tự:** chạy `data/migration_v6.18.0_task_subtasks.sql` trên Supabase SQL Editor **trước** khi deploy (sau v6.17.0 nếu chưa chạy).
- Kéo thả việc con dùng HTML5 drag & drop → chạy trên chuột; màn cảm ứng chưa kéo được (bàn phím Alt+↑/↓ vẫn dùng được).

## v6.17.0 — 2026-10-05

### Added
- **Tasks GĐ3 — Khung giờ làm (`data/migration_v6.17.0_task_time_block.sql` + bản local `supabase/migrations/20261005000000_task_time_block_v6_17_0.sql`, `TaskForm.jsx`, `useUserTasks.js`, `calendarTimeUtils.js`, `taskFields.js`, `CalendarDayView.jsx`, `WeekCalendar.jsx`, `CalendarAgendaView.jsx`, `TaskListSection.jsx`, `TaskKanbanView.jsx`, `TaskDetailModal.jsx`, `tasks.css`, `week-calendar.css`):**
  - Cột mới `user_tasks.start_time`/`end_time` (TIME, tuỳ chọn) = khung giờ làm trong cùng ngày `due_date`; CHECK cả hai NULL hoặc `end_time > start_time`. `due_time` giữ nghĩa giờ HẠN.
  - Form: nút **⏱ Khung giờ làm** (input giờ native, chặn lưu khi kết thúc ≤ bắt đầu). Payload chỉ chạm 2 cột mới khi task dùng khung giờ — task thường vẫn tạo/sửa được khi DB chưa chạy migration.
  - Lịch Ngày/Tuần: khối thật `start→end`; task chỉ có giờ hạn thành **mốc ngắn ⏰** tại giờ hạn (trước là khối 45 phút giả bắt đầu từ giờ hạn; code còn đọc cột `duration` đã xoá từ v4.9).
  - Hiện khung giờ ở Danh sách, Kanban, Lịch biểu, popup Chi tiết. Kanban không còn hiện đồng hồ `23:59` cho task không đặt giờ.
  - Task lặp copy khung giờ sang kỳ sau. Field-diff chuẩn hoá `HH:MM:SS`/`HH:MM` cho 2 cột mới (không đẻ log giả).
  - Test: fixture `weekCalendarLogic` đổi từ `duration` (cột không tồn tại) sang `start_time`/`end_time` cùng khoảng thời gian; thêm case khối vs mốc giờ hạn; `taskFields` thêm case cột TIME mới.
- **Click ô giờ trống kiểu Google Calendar (`TasksPage.jsx`, `CalendarDayView.jsx`, `WeekCalendar.jsx`, `TaskCreateModal.jsx`, `TaskForm.jsx`):** click 9:00 trên lưới Ngày/Tuần → modal tạo task có sẵn khung giờ làm 9:00–10:00 (giờ hạn để mặc định, chặn 23:59). Header ngày, Lịch biểu, Lịch tháng và Kanban vẫn tạo task thường.
- **Nhắc lúc bắt đầu khung giờ (`public/sw.js` v1.2.0, `useUserTasks.js`, `calendarTimeUtils.js`):** main thread dựng danh sách nhắc bằng hàm thuần `buildTodayReminders` (có test) và gửi `SYNC_REMINDERS` (thay `SYNC_TASKS`). Mỗi task hôm nay có tối đa 2 nhắc: "⏱ Đến giờ làm" lúc `start_time` (bỏ qua nếu khung đã kết thúc) và "📌 Nhiệm Vụ Đến Hạn" lúc `due_time` (giữ quy tắc cũ: bỏ `00:00`). SW nhớ tag đã nhắc trong ngày → không nhắc lại mỗi lần app đồng bộ.

### Changed
- **Tasks GĐ4 — trạng thái "Bỏ qua" (`useUserTasks.js`, `calendarTimeUtils.js`, `TaskKanbanView.jsx`):** task `status = 'skip'` không còn là việc cần làm. `pendingTasks` loại nó ra (→ không vào Quá hạn/Hôm nay/Sắp tới, số đếm toolbar, 4 view Lịch, bộ chọn task của Finance/Knowledge); `buildTodayReminders` không nhắc. Hook trả thêm `skippedTasks` chỉ để Kanban dựng cột Skip.
- **Bỏ qua task lặp = bỏ qua KỲ NÀY, chuỗi lặp vẫn chạy (`useUserTasks.js`):** trước đây chỉ hoàn thành mới sinh kỳ sau nên Bỏ qua task "mỗi ngày" là chuỗi dừng hẳn. Nay `updateTask` (task đang mở → Skip) sinh kỳ sau; `uncompleteTask(…, 'skip')` (Done → Skip) **giữ** kỳ sau thay vì xoá như bỏ tích thường. Không cộng XP; `spawnRecurringTask` tự chống sinh trùng.
- **Kỳ lặp mới hiện ngay**: `spawnRecurringTask` đưa row vừa insert vào state (trước đây phải reload mới thấy kỳ sau — áp dụng cả khi hoàn thành).
- **Kanban: logic chia cột tách ra `src/utils/kanbanUtils.js`** (`getKanbanRange`, `groupKanbanColumns`). `kanbanLogic.test.js` viết lại để test đúng hàm component gọi — bản cũ test một bản copy logic định nghĩa ngay trong file test.

### Fixed
- **Kanban cột Done lọc "Hôm nay"/khoảng ngày lẫn task xong hôm trước/hôm sau** (query `completed_at` đệm ±1 ngày mà không lọc lại — cùng lỗi Lịch Ngày ở GĐ1). `groupKanbanColumns` lọc lại theo ngày hoàn thành địa phương.
- **`TaskKanbanView.jsx` — 5 lỗi ESLint có sẵn:** bỏ `todayTasks`/`overdueTasks`/`futureTasks`/`priorityOpt` không dùng (kèm import `PRIORITY_OPTIONS`), `catch {}` rỗng có comment.

### Notes
- **Thứ tự:** chạy `data/migration_v6.17.0_task_time_block.sql` trên Supabase SQL Editor **trước** khi deploy. Additive nên chạy trước là an toàn với code cũ.

## v6.16.4 — 2026-09-27

### Added
- **Chi tiết Danh mục con (Subcategories Breakdown) trong Báo cáo (`ReportScreen.jsx`, `finance-report.css`, `AppIcon.jsx`):**
  - **Mở rộng/Thu gọn theo nhóm**: Cho phép người dùng nhấp vào từng nhóm trong bảng Xếp hạng nhóm để xem chi tiết bên trong nhóm đó đã chi tiêu cho những danh mục con nào.
  - **Thông số chi tiết**: Mỗi danh mục con hiển thị tên, số tiền (monospace), % tỷ trọng trong nhóm cha và thanh mini track trực quan.
- **Tính năng Thu Gọn Cột Kanban Phong Cách Trello (`TaskKanbanView.jsx`, `kanban.css`):**
  - **Collapse / Expand linh hoạt**: Cho phép người dùng thu gọn bất kỳ cột nào trên bảng Kanban với nút bấm thu gọn ở đầu cột hoặc click mở lại ở thanh cột thu gọn. Cột thu gọn hiển thị xoay dọc gọn gàng (46px) kèm badge đếm số lượng task.
  - **Mặc định thu gọn `Done` & `Skip`**: Mặc định 2 cột hoàn thành và bỏ qua được thu gọn sang mép phải, nhường toàn bộ diện tích (`flex: 1`) để 2 cột hoạt động chính `To Do` và `Doing` dãn rộng, hiển thị nội dung thẻ to rõ, thoáng đãng.
  - **Lưu trạng thái & tương thích Mobile**: Ghi nhớ trạng thái thu gọn vào `localStorage` (`vl_kanban_collapsed_cols`); trên giao diện điện thoại, khi chuyển tab sang cột đang bị thu gọn, hệ thống tự động mở bung cột đó.

### Changed
- **Tái cấu trúc bố cục Tổng quan & Báo cáo chi tiêu (`FinancePage.jsx`, `OverviewScreen.jsx`, `ReportScreen.jsx`, `finance-report.css`):**
  - **Gộp và tinh gọn Header**: Ẩn header cũ của FinancePage ("Hôm nay tiêu gì?", dòng mô tả phụ và nút "+ Thêm chi tiêu") trên màn Tổng quan; đưa thanh điều khiển báo cáo (chọn Tháng/Quý/Năm, Stepper, Thẻ hiển thị, Xuất CSV) lên đầu trang.
  - **Thẻ đen Tổng chi tháng lên đầu**: Thẻ Hero (Tổng chi trong kỳ + Vòng cơ cấu donut + Top 3 nhóm) hiển thị ngay dưới thanh điều khiển.
  - **Bố cục thẻ thông số & Sparklines**: Loại bỏ 2 thẻ trùng lặp/dư thừa ("Đã chi" và "Trung bình mỗi ngày"); đưa dải Sparkline 6 nhóm lên ngay dưới thẻ Hero; đưa 2 chỉ số còn lại ("So với kỳ trước" và "Phần cố định") vào cột trái lưới Tổng quan để xếp cạnh "Xếp hạng nhóm".
  - **Đẩy Nhịp chi xuống dưới Quỹ tiết kiệm**: Thẻ "Nhịp chi theo ngày/tháng" được đưa xuống phía dưới thẻ "Quỹ tiết kiệm" và dãn full hàng, giúp biểu đồ các cột ngày rộng rãi, không bị chèn ép.
  - **Thêm tùy chọn bật/tắt Chỉ số so kỳ & cố định**: Bổ sung mục "So kỳ trước & Cố định" vào menu popover *Thẻ hiển thị*.
  - **Mở rộng biểu đồ Chi 12 tháng**: Biểu đồ Chi 12 tháng dãn trọn hàng (100% width) thoáng đãng, cân đối.
  - **Điều chỉnh ngưỡng nhắc nhở**: Giảm ngưỡng cảnh báo sao kê thẻ tín dụng và khoản cho vay tới hạn từ 7 ngày xuống còn **≤ 5 ngày** (hoặc quá hạn).
- **Chuẩn Hóa Nút Thao Tác & Tinh Gọn Thẻ Task Kanban (`TaskKanbanView.jsx`):**
  - **Bỏ icon chấm tròn (`kanban-checkbox`)**: Loại bỏ nút tròn ở đầu tiêu đề công việc, tránh xung đột UX với hàng nút chuyển trạng thái ở chân thẻ và nhường không gian tiêu đề thẳng thắn từ lề trái.
  - **Đồng nhất nút chuyển trạng thái tiếng Anh 100%**: Thay thế toàn bộ các nhãn hỗn hợp trước đây ("Về To Do", "Sang Doing", "Xong ✓", "Bỏ qua", "↺ Làm lại") thành các nút ngắn gọn, chuẩn mực: `To Do`, `Doing`, `Done`, `Skip` (loại bỏ sạch các tiền tố "về", "sang", mũi tên). Mỗi thẻ luôn cung cấp đầy đủ 3 nút tương ứng với 3 cột còn lại.
- **Nâng cấp Thẻ Xếp Hạng Nhóm Báo Cáo (`ReportScreen.jsx`, `finance-report.css`):**
  - **Khắc phục tình trạng thiếu nhóm**: Bỏ giới hạn cứng Top 6 trước đây (`.slice(0, 6)`); hiển thị đầy đủ mọi nhóm có phát sinh chi tiêu trong kỳ, đảm bảo tổng tiền các nhóm khớp 100% với tổng chi đầu trang.
  - **Nút xem thêm thông minh**: Nếu có trên 6 nhóm chi tiêu, mặc định hiển thị Top 6 kèm nút *"Xem thêm N nhóm khác (kèm số tiền)"* / *"Thu gọn về Top 6"* giữ bố cục hài hòa với biểu đồ Chi 12 tháng bên cạnh.
- **Tinh gọn Sidebar Điều Hướng Phân Hệ Finance (`Navbar.jsx`, `FinancePage.jsx`):**
  - **Bỏ tab "Báo cáo" độc lập trên Sidebar**: Loại bỏ mục `/finance/report` khỏi `FINANCE_NAV` trong Sidebar desktop và thanh subtabs mobile để tránh dư thừa và phân mảnh điều hướng. Sidebar Finance chỉ còn 5 mục chính mạch lạc: *Tổng quan, Nhập nhanh, Giao dịch, Định kỳ & Quỹ, Danh mục*.
  - **Gom toàn bộ phân tích/báo cáo vào "Tổng quan"**: Giữ nguyên tab "Báo cáo" (`?view=stats`) trong thanh Segmented Control trên đầu màn hình Tổng quan (`OverviewScreen`). Khi cần xem báo cáo chi tiêu 12 tháng, xếp hạng và nhịp chi, người dùng chỉ cần chuyển tab ngay trong Tổng quan.
  - **Tương thích ngược & chuyển hướng mượt mà**: Người dùng truy cập liên kết cũ `/finance/report` hoặc bookmark sẽ được tự động chuyển hướng an toàn về `/finance/overview?view=stats`.
- **Tasks GĐ2 — gộp 4 form Task thành 1 (`TaskForm.jsx` mới, `TaskListSection.jsx`, `TasksPage.jsx`, `TaskCreateModal.jsx`, `tasks.css`):**
  - Trước đây form tạo/sửa bị copy 4 lần (thêm + sửa trong Danh sách, `TaskEditForm` trong TasksPage, `TaskCreateModal`), mỗi bản tự dựng lại phần Lặp lại và recurrence rule. Nay chỉ còn `TaskForm` — field mới (khung giờ, subtask) chỉ thêm 1 chỗ. Vị trí form giữ nguyên.
  - `TaskForm` không tự ghi DB: trả payload snake_case + tagIds, nơi gọi chọn `addTask`/`updateTask`.
  - Thêm nhanh: tiêu đề tự focus ở mọi nơi (form thêm của Danh sách trước đây không focus), **Enter ở ô tiêu đề là lưu**, `Ctrl/Cmd + Enter` lưu từ bất kỳ ô nào; form thêm của Danh sách có nút Huỷ.
  - Task không đặt giờ tạo từ Danh sách giờ lưu `23:59` như các nơi khác (trước là `00:00`) — cả hai đều được hiểu là "không đặt giờ".
  - Giao diện lấy theo form sửa trong popup (thiết kế v6.16.4); inline style chuyển thành class `.task-form*` trong `tasks.css`.

### Fixed
- **Khắc phục Lỗi Popup Sửa Nhiệm Vụ & Dropdown Nhãn Dán (`TagPicker.jsx`, `TasksPage.jsx`, `TaskListSection.jsx`, `tasks.css`):**
  - **Smart Dropup & React Portal cho `TagPicker`**: Khắc phục triệt để lỗi khi người dùng mở dropdown chọn nhãn dán ở cuối form, menu rơi xuống che kín hoàn toàn các nút hành động (Lưu, Huỷ) và tràn qua mép dưới của popup. Dropdown nay render qua React Portal với cơ chế smart positioning: tự động lật lên trên (dropup) khi ở gần đáy modal, đóng êm khi nhấn Escape mà không tắt nhầm modal cha, và thoát hoàn toàn khỏi hiện tượng overflow clipping.
  - **Tái thiết kế Form Sửa Task trong Popup**: Bỏ khung viền tím lồng chật chội ("hộp trong hộp"); mở rộng ô mô tả/ghi chú dễ đọc; sắp xếp hàng nút Lưu / Huỷ chuẩn UX nổi bật ở chân form kèm đường phân cách nhẹ; bổ sung phím tắt `Ctrl + Enter` (hoặc `Cmd + Enter`) để lưu nhanh.
- **Tasks GĐ1 — sửa lỗi Lịch & Kanban (`useUserTasks.js`, `calendarTimeUtils.js`, `TasksPage.jsx`, `CalendarAgendaView.jsx`, `CalendarDayView.jsx`, `WeekCalendar.jsx`, `MonthCalendar.jsx`, `calendar-widget.css`):**
  - **Task đã xong nằm ở ngày kế hoạch**: 4 view Lịch tải task đã xong theo `due_date` (`getCompletedTasksRange(..., { byDueDate: true })`) thay vì `completed_at` — bấm hoàn thành muộn không còn làm task nhảy sang ngày bấm. Danh sách "Đã xong" và Kanban vẫn lọc theo `completed_at`.
  - **Lịch biểu**: trước đây đọc cột không tồn tại `completed_date` nên không bao giờ hiện task đã xong; giờ hiện `HH:MM` thay vì `23:59:00`; màu độ ưu tiên dùng `PRIORITY_OPTIONS` (trước dùng quy ước Todoist p1=đỏ nên bị ngược: Lowest hiện đỏ, Urgent không màu).
  - **Lịch Ngày**: không còn lẫn task xong của ngày bên cạnh (query cũ đệm ±1 ngày mà view không lọc lại); chip "Cả ngày" dùng chung style với Lịch Tuần (class cũ không có CSS).
  - **Giờ giả `23:59`/`00:00` = không đặt giờ** (`hasExplicitTime`): lưới Ngày/Tuần đưa vào hàng "Cả ngày" thay vì vẽ khối 45 phút ở 23:59; task `00:00` hạn hôm nay không còn bị tô "quá hạn" cả ngày.
  - **Lịch tải lại sau thao tác ở modal** (hoàn thành/xoá/sửa) — trước đây task vừa hoàn thành biến mất khỏi lịch tới khi đổi trang.
  - **Kanban**: `uncompleteTask` trả `true/false` (trước luôn `undefined` → Kanban tưởng lỗi, nhét lại task vào cột Done → card hiện 2 cột); nút "Thêm việc" trên toolbar mở modal tạo task (trước bấm không có tác dụng ở Kanban).

## v6.16.3 — 2026-09-26

### Added
- **Tái thiết kế Độ ưu tiên (Priority) phong cách Linear/ClickUp (`PriorityPicker.jsx`, `priority-picker.css`, `taskFields.js`):**
  - **Tên tiếng Anh chuẩn hóa**: Chuyển nhãn độ ưu tiên sang tiếng Anh gồm `Urgent` (5 - Đỏ), `High` (4 - Cam), `Medium` (3 - Vàng), `Low` (2 - Xanh dương), `Lowest` (1 - Xám xanh), `None` (0 - Mờ), đồng thời giữ nguyên thang giá trị số nguyên `0..5` trong DB đảm bảo tương thích tuyệt đối với queries và sắp xếp multi-criteria.
  - **Component `PriorityPicker`**: Dropdown popover badge pill nhỏ gọn, dùng React Portal thoát khỏi overflow clipping trong modal, hỗ trợ smart positioning tự động dropup khi sát đáy, phím tắt Escape, và bảng màu highlight tinh tế.
  - **Đổi nhanh 1-click ở mọi nơi**: Tích hợp picker trực tiếp trên thẻ Kanban (`TaskKanbanView.jsx`), danh sách nhiệm vụ (`TaskListSection.jsx`), form tạo nhanh (`TaskCreateModal.jsx`), modal chi tiết (`TaskDetailModal.jsx`) và form chỉnh sửa (`TasksPage.jsx`).
- **Nâng cấp UX Kanban phong cách Trello (`TaskKanbanView.jsx`, `TaskCreateModal.jsx`, `kanban.css`):**
  - **Double-click vào vùng trống**: Nhấp đúp vào bất kỳ vùng trống nào trong cột Kanban (To Do, Doing, Done, Skip) sẽ tự động mở form tạo nhanh nhiệm vụ mới cho đúng cột đó.
  - **Nút "+ Thêm việc mới..." ở đáy cột**: Tương tự Trello, dưới cùng mỗi danh sách thẻ luôn có nút bấm tạo việc tiện lợi và trực quan.
  - **Chuẩn hóa thời hạn & ô mô tả**: Sửa giờ mặc định khi tạo mới thành 23:59 (cuối ngày) tránh báo đỏ Quá hạn oan lúc 9h sáng; tăng kích thước ô mô tả/ghi chú rộng rãi gấp đôi.

### Changed
- **Giao diện Task Hoàn Thành (`kanban.css`, `task-detail.css`, `week-calendar.css`, `calendar.css`):**
  - **Bỏ gạch ngang (line-through)**: Tiêu đề công việc đã hoàn thành không còn bị gạch bỏ và làm mờ xám.
  - **Highlight màu xanh lá (Green)**: Tiêu đề chuyển sang màu xanh lá `#10B981` (hoặc `#059669` ở Light mode) rõ nét, dễ đọc và đẹp mắt trên toàn bộ thẻ Kanban, Lịch tuần, Lịch tháng và Modal chi tiết.

### Fixed
- **Bổ sung Optimistic Updates toàn diện cho Bảng Kanban (`TaskKanbanView.jsx`):**
  - **Sửa lỗi xoá task nhưng vẫn hiển thị**: Trước đây các task đã hoàn thành được nạp vào state cục bộ `completedRangeTasks`. Khi bấm xoá, `deleteTask` chỉ lọc state `tasks` của hook mà bỏ quên `completedRangeTasks`, khiến task đã xoá vẫn hiển thị (phải tải lại trang mới biến mất).
  - **Đồng bộ tức thì mọi thao tác**: Bổ sung cập nhật state tức thời (optimistic) cho cả xoá task, đánh dấu hoàn thành, bỏ hoàn thành (quay lại To Do / Doing), kéo thả chuyển cột và đổi độ ưu tiên.

## v6.16.2 — 2026-09-26

### Changed
- **Quy hoạch lại Danh mục & Danh mục con Finance (`finance-categories.json`, `parts.jsx`, `20260926010000_merge_family_parents_and_move_learning_to_personal.sql`):**
  - **Gộp Chi cho bố mẹ vào Chi cho người thân**: Bỏ `family.parents`, gộp chung vào `family.helper` ("Chi cho người thân"). Thêm fallback an toàn trong `subLabel()`.
  - **Chuyển Học tập sang Cá nhân**: Di chuyển 3 danh mục con `family.course` ("Khóa học"), `family.tuition` ("Học phí"), `family.books` ("Sách & tài liệu") từ nhóm *Gia đình* sang nhóm *Cá nhân & Giải trí* (`personal`).
  - **Tinh gọn nhóm Gia đình**: Đổi tên nhóm `family` thành "Gia đình" với biểu tượng `users`.
  - **Migration Database**: Tạo file migration SQL `20260926010000_merge_family_parents_and_move_learning_to_personal.sql` cập nhật các giao dịch cũ sang `family.helper` và nhóm `personal`.

## v6.16.1 — 2026-09-26

### Removed
- **Dọn dẹp triệt để Module Inbox & Migrate dữ liệu sang Nhiệm Vụ (`InboxPage.jsx`, `inbox.css`, `useCollections.js`, `App.jsx`, `20260926000000_migrate_inbox_to_tasks.sql`):**
  - **Migration SQL (`20260926000000_migrate_inbox_to_tasks.sql`)**: Chuyển toàn bộ các ghi chú cũ có `type = 'inbox'` trong bảng `collections` sang `user_tasks` với trạng thái `status = 'todo'`, hạn chót `due_date = CURRENT_DATE` và giờ `09:00`, sau đó dọn sạch các dòng inbox cũ khỏi `collections`.
  - **Xoá Dead Code Frontend**: Xoá file `InboxPage.jsx` (~788 dòng) và `inbox.css` (~485 dòng); loại bỏ lazy-import trong `App.jsx`.
  - **Dọn sạch `useCollections.js`**: Loại bỏ các hàm chết không còn dùng (`snoozeItem`, `getSnoozedCount`, `fetchSnoozedItems`, `classifyItem`) và logic lọc snooze; đổi fallback mặc định sang `type = 'note'`.
  - **Dọn sạch QuickCapture**: Gỡ bỏ các comment cũ liên quan đến `InboxPage`.

## v6.16.0 — 2026-09-02

### Added
- **Nâng cấp Bảng Kanban 4 Cột & Đưa Nhiệm Vụ làm trung tâm (`TaskKanbanView.jsx`, `TasksPage.jsx`, `useUserTasks.js`, `kanban.css`):**
  - **Bổ sung cột Skip (Bỏ qua / Tạm gác)**: Mở rộng Kanban thành 4 cột (*To Do* - *Doing* - *Done* - *Skip*), hỗ trợ kéo thả và nút di chuyển 1-tap chuyển trạng thái giữa tất cả các cột.
  - **Tạo task đúng cột**: Nút `+` trên header từng cột (To Do, Doing, Skip) truyền chính xác trạng thái cột tương ứng khi mở form tạo việc mới, không còn bị mặc định về To Do.
  - **Dọn dẹp hệ thống & định tuyến tinh gọn**: Gỡ bỏ Inbox khỏi thanh điều hướng chính, chuyển hướng `/inbox` sang `/tasks`; tái định tuyến nút nổi `QuickCapture` (`[+]`) để nạp thẳng việc cần làm vào cột To Do của Task.

### Fixed
- **Sửa lỗi gắn Tag trên Task mới (`TaskCreateModal.jsx`):**
  - Sửa lỗi mapping biến `tags` và kết nối hàm `linkTaskTag` từ hook `taskModel`, khắc phục triệt để lỗi không chọn được tag hoặc tạo xong task không hiển thị tag.
- **Chế độ xem Bảng Kanban 3 Cột (To Do - Doing - Done), Kéo thả, Default View & Mobile Responsive (`TasksPage.jsx`, `TaskKanbanView.jsx`, `kanban.css`):**
  - **Mặc định mở Bảng Kanban**: Đặt Kanban làm chế độ xem mặc định khi người dùng truy cập phân hệ Nhiệm vụ (`/tasks`).
  - **Trải nghiệm Responsive tối ưu trên Mobile (≤ 768px)**:
    - Thanh **Tab chuyển cột Mobile** (`To Do`, `Doing`, `Done`) hiển thị trên cùng giúp chuyển hoặc trượt mượt mà tới cột mục tiêu.
    - Cuộn vuốt ngang tự nhiên với **Horizontal Touch Snap Scroll** (`scroll-snap-type: x mandatory`).
    - Nút **1-tap thao tác nhanh** (`Sang Doing →`, `← Về To Do`, `Xong ✓`, `↺ To Do`) giúp di chuyển task trên màn hình cảm ứng điện thoại mà không cần thao tác kéo thả phức tạp.
  - Tính năng **HTML5 Drag & Drop (Kéo - Thả)**: Người dùng có thể kéo thả thẻ công việc trực tiếp giữa các cột để chuyển trạng thái tức thì.
  - Kéo thả vào cột **Done** tự động tích hoàn thành task và cộng điểm XP; đồng thời lưu giữ công việc trong cột Done theo dải thời gian lọc mà không bị ẩn/mất đi.
  - **🔒 Modal Xác nhận Xóa an toàn (`ConfirmModal`)**: Bắt buộc xác nhận trước khi xóa bất kỳ task nào trên Kanban và Danh sách, triệt tiêu nguy cơ bấm nhầm xóa mất dữ liệu.
  - **📐 Layout 3 Cột lấp đầy Canvas**: Bỏ giới hạn chiều rộng 380px cố định, 3 cột mở rộng linh hoạt trải đều 100% diện tích canvas (`flex: 1 1 0%`).
  - **🔽 Mở rộng & Tích chọn Subtask (Checklist)**: Hỗ trợ nút caret toggle danh sách việc con trực tiếp trên từng card.
  - **✏️ Sửa Tức thì**: Icon bút chì kích hoạt trực tiếp form/modal chỉnh sửa nội dung.
  - **📅 Thanh Bộ lọc Thời gian**: Tích hợp thanh lọc thời gian trên đỉnh Bảng Kanban (*Tất cả [mặc định]*, *Hôm nay*, *7 ngày*, *Chọn khoảng ngày*).
  - File migration SQL `20260913000000_task_status_v6_16_0.sql` bổ sung cột `status` vào bảng `user_tasks` kèm fallback an toàn cho Guest & DB cũ.
- **Bộ lọc theo Nguồn tiền ở màn Giao dịch (`ListScreen.jsx`):**
  - Bổ sung tùy chọn lọc theo "Nguồn tiền" vào popover bộ lọc (`FilterPop`): hỗ trợ lọc "Tiền có sẵn" hoặc theo từng thẻ tín dụng đã tạo.
  - Tích hợp tên nguồn tiền vào thanh tìm kiếm nhanh để người dùng có thể gõ tìm trực tiếp tên thẻ hoặc tiền có sẵn.
- **Redesign toàn diện màn hình Báo cáo chi tiêu (`ReportScreen.jsx`, `finance-report.css`):**
  - Tái thiết kế bám sát 100% bản thiết kế canvas chốt cho cả Desktop (1440px) và Mobile (390px).
  - Thẻ tối Hero đầu trang: Tổng chi kỳ, badge % so sánh YoY/kỳ trước, biểu đồ Donut SVG và top 3 nhóm chi tiêu lớn nhất.
  - Dải Sparklines 6 nhóm: Thống kê chi tiêu 6 tháng gần nhất, tính toán độ biến động %, đường sparkline thu nhỏ.
  - Cặp thẻ Chi 12 tháng (trend 2/3 với diện tích tím, đường trung bình nét đứt và highlight tháng hiện tại) & Xếp hạng nhóm (rank 1/3).
  - Hàng 3 thẻ: Chi theo thứ (DOW bars highlight ngày chi nhiều nhất), Bản đồ danh mục (Treemap gradient) và Pareto 80/20.
  - Thẻ tùy chọn bổ sung: Phân bố số tiền (Histogram) và Nơi chi nhiều nhất (Top nhà cung cấp).
  - Bộ quản lý Thẻ hiển thị (Desktop Popover & Mobile Bottom Sheet) lưu cấu hình vào `localStorage`.
  - Tính năng Xuất dữ liệu báo cáo chi tiêu ra file CSV (chuẩn UTF-8 BOM, RFC 4180).
  - Tích hợp điều hướng `/finance/report` vào thanh điều hướng Sidebar và các tab phân hệ Finance.

### Fixed
- **Sửa lỗi hiển thị đầy đủ tất cả ngày lễ/sự kiện trùng ngày trên Lịch Tháng & Lịch Tuần (`MonthCalendar.jsx`, `WeekCalendar.jsx`):**
  - Khắc phục tình trạng khi bật nhiều loại lịch sự kiện (Dương lịch, Âm lịch, Quốc tế, Nhật Bản, Dev/Dịp đặc biệt, Kỷ niệm cá nhân), ô ngày chỉ hiển thị 1 ngày lễ đầu tiên tìm thấy do cơ chế ngắt sớm (`if (!holiday)` / `continue`).
  - Nâng cấp thu thập mảng `holidays` đầy đủ và hiển thị toàn bộ danh sách banner ngày lễ/sự kiện xếp chồng trực quan trong ô ngày của Lịch Tháng và dải All-day của Lịch Tuần, đồng thời hiển thị chi tiết đầy đủ trong Day Detail Modal.
- **Sửa lỗi thao tác trên Modal Chi tiết Nhiệm Vụ từ các chế độ xem Lịch (`TasksPage.jsx`):**
  - Khắc phục lỗi bấm hoàn thành (done icon) hoặc xoá task trên popup chi tiết khi đang ở chế độ xem Lịch (Agenda, Ngày, Tuần, Tháng) không cập nhật dữ liệu.
  - Khắc phục lỗi bấm nút "Sửa" không hoạt động trong modal chi tiết từ giao diện Lịch bằng cách tích hợp form sửa trực tiếp tại chỗ (`TaskEditForm`) kèm đồng bộ tag và quy tắc lặp lại.
- **Hỗ trợ Dark Mode toàn diện cho màn hình Giao dịch (`finance-list.css`, `ListScreen.jsx`):**
  - Xây dựng hệ thống CSS Variables (`--nhip-*`) tự động thích ứng giữa Light và Dark mode (`data-theme="dark"` / `data-theme="light"`).
  - Khắc phục tình trạng toàn bộ màn hình Giao dịch bị chói sáng trên nền tối của ứng dụng; đồng bộ màu nền, viền hairline, văn bản, các ô input/popover, drawer sửa giao dịch và mobile sheet theo chuẩn Nocturne Finance.
- **Sửa lỗi layout chi tiết giao dịch (`ListScreen.jsx` & `finance-handoff.css`):**
  - Sửa lỗi panel chi tiết giao dịch (`.fin-list__detail`) bị đẩy xuống hàng 4 dưới đáy danh sách giao dịch và bị tràn/cắt mất các nút thao tác bên dưới.
  - Căn chỉnh `.fin-list__detail` và `.fin-timeline` cùng ở hàng 3 (grid-row 3) trên Desktop, ghim đỉnh (`top: 14px; position: sticky;`) kèm `max-height` và thanh cuộn nội bộ chống tràn màn hình.
  - Trên màn hình hẹp (≤ 1100px), hiển thị dạng bottom sheet cố định thay vì rớt xuống đáy trang.
  - Hỗ trợ phím tắt `Escape` để đóng panel chi tiết ngay lập tức ở chế độ xem.

### Changed
- **Cập nhật nhãn dải tổng quan nghĩa vụ (`RecurringScreen.jsx`):**
  - Chuyển nhãn tổng quan số tiền cần trả thành "Số tiền hóa đơn còn phải trả cho tới cuối tháng" để phản ánh chính xác tổng giá trị thực tế các hóa đơn cần thanh toán đến hết tháng hiện tại (kèm các kỳ quá hạn chưa trả).
- **Nâng cấp toàn diện Trải nghiệm Quỹ tiết kiệm & Nơi gửi tiền (`AnalyzeScreen.jsx` & `finance-handoff.css`):**
  - **Cột Lãi khi đến hạn chính xác:** Tính toán và hiển thị số tiền lãi thực tế sẽ nhận về tại ngày đáo hạn (theo đúng kỳ hạn 1T, 2T, 6T, 12T...) kèm số lãi/năm tham chiếu bên dưới.
  - **Form Thêm nơi gửi thông minh & Xem trước tiền về:** Gợi ý tự động tên sổ, nút chọn nhanh kỳ hạn (1T, 2T, 3T, 6T, 12T...), xem trước ngay lập tức *Lãi thực nhận khi đáo hạn* và *Tổng tiền nhận về (gốc + lãi)* khi đang nhập.
  - **Dải phân bổ tài sản & Ngân hàng:** Thống kê trực quan số tiền đang gửi phân mảnh tại từng ngân hàng/ví/app (`ABBANK`, `Cake`, `ZaloPay`...).
  - **Hệ thống Huy hiệu cảnh báo đáo hạn (`fin-due-badge`):** Đếm ngược trực quan ngày tiền về (Đáo hạn hôm nay, Còn X ngày) giúp kịp thời gom tiền, xoay vòng vốn và tối ưu lãi suất.
- **Chuẩn hóa quy chuẩn hiển thị ngày tháng (`dd/MM/yyyy` toàn dự án):**
  - Đồng bộ hiển thị ngày dạng `dd/MM/yyyy` (chuẩn tiếng Việt) tại form nơi gửi tiền, ngày đáo hạn sổ, cảnh báo khóa quỹ và lịch trả nợ (`AnalyzeScreen.jsx`, `RecurringScreen.jsx`, `dateUtils.js`).
- **Tối ưu UX Form sửa giao dịch Tài chính (`ListScreen.jsx`):**
  - Chuyển đổi 2 ô chọn ít tùy chọn (`Nguồn tiền` và `Mức cắt được`) từ thẻ `<select>` dropdown sang nút bấm / chip chọn nhanh 1-chạm (`fin-source-picker` & `fin-necessity-toggle`).
  - Lược bỏ tính năng gắn thẻ Tag trong giao dịch (giữ form gọn gàng, dành toàn bộ hàng cho `Nhiệm vụ liên quan`).

### Added
- **Đại tu phân hệ Sổ tay Kiến thức thành Không gian Quản trị Tri thức Cá nhân PKM (Athenaeum / Obsidian Workspace — `/collect`):**
  - **Liên kết 2 chiều (`[[Wiki-links]]`):** Cho phép trích dẫn và liên kết trực tiếp giữa các bài viết bằng cú pháp `[[Tên trang]]`, tự động resolve slug tiếng Việt và hiển thị liên kết tương tác.
  - **Biểu đồ tri thức tương tác (`KbGraphView`):** Trực quan hóa toàn bộ mạng lưới bài viết và liên kết nội bộ dưới dạng Canvas Network Graph, hỗ trợ zoom, pan, hover node và click để mở bài viết ngay lập tức.
  - **Bảng Backlinks ngữ cảnh (`KbBacklinks`):** Tự động phát hiện và trích xuất ngữ cảnh (context snippets) của tất cả các bài viết khác đang trỏ đến bài viết hiện tại.
  - **Chế độ đọc chuyên sâu (`KbReader`):** Giao diện đọc tĩnh, sạch sẽ, tự động trích xuất Mục lục (TOC / Headings navigation) và ước tính thời gian đọc (read time).
  - **Trình soạn thảo kép (Dual-mode Editor):**
    - `Split Markdown Editor` (`KbSplitEditor`): Hỗ trợ soạn thảo Markdown thuần, đồng bộ cuộn (sync scroll) và xem trước trực tiếp.
    - `Visual Editor` (`KbVisualEditor`): Trình soạn thảo trực quan dựa trên Tiptap Rich Text.
  - **Bảng Thống kê tri thức (`KbStats`) & Phím tắt (`KbShortcutsModal`):** Thống kê tổng số từ, số bài, liên kết; tra cứu toàn bộ phím tắt thao tác nhanh.
  - **Bộ Design Tokens PKM riêng biệt (`kb-tokens.css`):** Font Playfair Display tiêu đề, JetBrains Mono code/tag, Plus Jakarta Sans giao diện; hỗ trợ cả Dark và Light mode.
  - **Bộ hàm thuần & Self-check 100%:** `src/utils/kbDeriveUtils.js` với 100% test coverage tại `src/__tests__/core/kbDeriveUtils.test.js`.
  - **Tài liệu hướng dẫn module chi tiết:** Bổ sung [`docs/MODULE_KNOWLEDGE.md`](docs/MODULE_KNOWLEDGE.md).
- **Hệ thống Lịch đa chế độ & Không gian làm việc Lịch 5 chế độ (`TasksPage.jsx`):**
  - **5 Chế độ xem linh hoạt:** `list` (Danh sách), `agenda` (Lịch biểu 45 ngày), `day` (Lịch Ngày 24h với vạch thời gian thực), `week` (Lịch Tuần 7 cột tương thích CN/T2 và chia cột overlapping task), `month` (Lịch Tháng kết hợp Dương & Âm lịch).
  - **Thanh công cụ Workspace ghim đỉnh (`CalendarToolbar`):** Chuẩn Workspace Pattern `100dvh`, cuộn nội bộ, không giật trang khi chuyển đổi view.
  - **Cột tiện ích Lịch Việt & Sự kiện (`CalendarWidgetPanel`):**
    - Lịch Vạn Niên & Can Chi Năm/Tháng/Ngày.
    - 12 Khung Giờ Hoàng Đạo theo Chi của ngày, highlight giờ tốt và định vị giờ hiện tại.
    - Đếm ngược sự kiện & Bật/Tắt danh mục ngày lễ: Lễ Việt Nam (solar), Lễ Âm lịch (lunar), Lễ Quốc tế LHQ 55+ ngày (international), Lễ Nhật Bản (japan), Lễ Coder & Geek (fun).
    - **Kỷ niệm của tôi (`custom`):** Cho phép tự lưu ngày kỷ niệm cá nhân (ngày cưới, sinh nhật, giỗ chạp...) hỗ trợ cả Dương lịch & Âm lịch, tự động tính số năm trôi qua, lưu trữ an toàn trong `localStorage ('lh_custom_anniversaries')`.
  - **Modal tạo nhanh Task (`TaskCreateModal`):** Auto-focus, tự động điền sẵn ngữ cảnh ngày/giờ khi click vào ô lịch, phím tắt `Ctrl + Enter` lưu nhanh và `Escape` đóng.
  - Bộ tiện ích `src/utils/calendarTimeUtils.js`, `src/utils/lunarUtils.js` và kiểm thử `weekCalendarLogic.test.js`, `lunarUtils.test.js`.

### Removed
- **Gỡ bỏ hoàn toàn phân hệ Ươm mầm ý tưởng (Incubator):**
  - Xóa bỏ module `/incubator`, `IncubatorPage.jsx`, `incubator.css`, `useIntentions.js`.
  - Bổ sung migration dọn dẹp bảng cũ: [`data/drop_incubator_tables.sql`](data/drop_incubator_tables.sql).
  - Điều hướng toàn bộ URL `/incubator` về `/tasks`.

---

## v6.15.0 — 2026-08-31

### Added
- **Khóa khôi phục khẩn cấp Két mật mã (Vault Emergency Recovery Key):**
  - Cho phép người dùng tạo Khóa khôi phục 24 từ / base64 ngẫu nhiên trong màn hình Cài đặt Vault.
  - Khóa khôi phục được dùng để mở DEK và đặt lại quyền truy cập khi quên Mật khẩu chính (Master Passphrase).
  - Bổ sung các cột `recovery_wrapped_key`, `recovery_wrapped_nonce`, `recovery_salt` vào bảng `vault_config` (Migration `20260831020000_vault_recovery_key_v6_15_0.sql` / `data/migration_v6.15.0_vault_recovery_key.sql`).
  - Hỗ trợ xuất dữ liệu Plaintext JSON (có bước xác thực lại mật khẩu chính) và sao lưu / phục hồi Ciphertext JSON an toàn.

---

## v6.14.0 — 2026-08-31

### Added
- **Đổi mật khẩu chính Két mật mã (Vault Change Passphrase):**
  - Cho phép đổi Master Passphrase ngay trong Két mật mã mà không cần mã hóa lại toàn bộ item: giải mã DEK bằng KEK cũ, sinh KEK mới từ mật khẩu mới và salt mới, re-wrap DEK và cập nhật `vault_config`.
  - Migration `20260831010000_vault_change_passphrase_v6_14_0.sql` / `data/migration_v6.14.0_vault_change_passphrase.sql` thêm policy UPDATE cho bảng `vault_config`.
- **Phục hồi mật khẩu tài khoản đăng nhập (Forgot Password Flow):**
  - Tích hợp luồng Quên mật khẩu qua email OTP / Reset link trong `AuthModal.jsx` và `AuthContext.jsx`.

---

## v6.13.0 — 2026-08-31

### Added
- **Ghi chú nhiều dòng (`description`) cho Giao dịch Tài chính:**
  - Bổ sung cột `description TEXT` trong `finance_transactions` (Migration `20260831000000_finance_transaction_description_v6_13_0.sql` / `data/migration_v6.13.0_finance_transaction_description.sql`), tách biệt với tiêu đề ngắn `note`.
- **Drawer Sửa giao dịch 560px & Chi tiết từng món / Nơi nhận:**
  - Drawer sửa giao dịch mở rộng 560px mượt mà, hỗ trợ ô nhập *Nơi / người nhận* (`merchant`) và bảng *Chi tiết từng món* (`items`: tên món, số lượng, đơn giá, tự động tính tổng).
  - Hỗ trợ phím tắt `Ctrl + Enter` lưu nhanh và `Escape` đóng.
- **Tái cấu trúc bộ kiểm thử thành 4 Domain chuyên biệt (`src/__tests__/`):**
  - Gom toàn bộ test thành 4 thư mục: `tasks/`, `vault/`, `finance/`, `core/`, đạt 100% self-check pass (24 bài test độc lập).

---

## v6.12.0 — 2026-08-30

### Added
- **Tái cấu trúc Header phân hệ Tài chính cực kỳ tinh gọn (Phương án A):**
  - **Góc trái**: Tiêu đề trang `Hôm nay tiêu gì?` gắn liền với bộ chọn tháng gọn gàng `[ < ] [ 📅 Tháng 8/2026 ▾ 31 ngày ] [ > ]`, loại bỏ dòng subtext lặp lại ngày tháng.
  - **Ở giữa**: Cụm tab con `[ 🧭 Tổng quan ] [ 📈 Ngân sách ] [ 📊 Thống kê ]` đứng độc lập, cân đối.
  - **Góc phải**: Chỉ giữ duy nhất nút chính `[ ➕ Thêm chi tiêu ]` (và ô tìm kiếm khi ở tab Giao dịch).
  - Ẩn hoàn toàn chip *"Chưa đặt"* khi chưa cài hạn mức ngân sách và ẩn nút *"Tìm"* tĩnh dư thừa ở màn Tổng quan, giúp Header cực kỳ thoáng đãng, phân chia 3 vùng rõ ràng, đúng chuẩn SaaS cao cấp.
- **Đưa thanh Tab con Tổng quan lên Header ghim (`FinancePage.jsx` & `OverviewScreen.jsx`):**
  - Cụm chọn tab `[ 🧭 Tổng quan ] [ 📈 Ngân sách ] [ 📊 Thống kê ]` được chuyển thẳng lên
    thanh **Header ghim** của trang, đặt cạnh tiêu đề.
  - Loại bỏ hoàn toàn hàng tab trơ trọi ở đầu trang `OverviewScreen`, tiết kiệm thêm 48px chiều dọc,
    cho phép người dùng chuyển tab con bất kỳ lúc nào ngay trên header cố định.
- **Gộp hàng chọn chế độ & khoảng thời gian trong Thống kê (`AnalyzeScreen.jsx`):**
  - Đưa nhóm chọn chế độ phân tích (`Theo danh mục`, `So sánh`, `Theo hóa đơn`, `Theo thẻ`) và
    nhóm chọn khoảng thời gian (`3 tháng`, `6 tháng`, `12 tháng`) lên **cùng 1 hàng ngang cân đối** (`.fin-stats__bar`).
  - Tiết kiệm 45px chiều dọc, loại bỏ hoàn toàn khoảng trống thừa thãi, kéo các thẻ số liệu và biểu đồ lên cao hơn.
- **Tối ưu hóa bố cục & hợp nhất thanh công cụ (Unified Toolbar & Header Search):**
  - **Căn Drawer Sửa giao dịch nằm dưới Header ghim:** Đặt `.fin-drawer-overlay` với `top: 64px`,
    giúp thanh header của trang vẫn giữ nguyên ở đỉnh, còn phần đầu của Drawer (tiêu đề *Sửa giao dịch* và nút X)
    hiển thị đầy đủ, không bị che khuất.
  - **Tích hợp ô Tìm kiếm trực tiếp lên Header chính (`FinancePage.jsx`):** Khi ở màn Giao dịch,
    ô tìm kiếm hiển thị ngay trên Header của trang cạnh nút *Thêm chi tiêu*, có icon tìm và nút xóa nhanh,
    đồng bộ tự động với danh sách.
  - **Hợp nhất thành 1 hàng Toolbar duy nhất (`.fin-list__toolbar`):**
    Gộp bộ chọn kỳ (`PeriodPicker compact` với các nút `<` và `>` kẹp 2 bên dropdown tháng),
    bộ lọc chuyên sâu (`FilterPop`), các chip phân loại (`Tất cả`, `Chi`, `Thu`...) và nút `Xuất CSV`
    vào **1 Card duy nhất**, tiết kiệm hơn 80px chiều dọc màn hình, đưa danh sách giao dịch lên tầm mắt ngay lập tức.
- **Trường Ghi chú tự do (Note nhiều dòng) cho giao dịch:** Bổ sung cột `description TEXT` vào bảng
  `finance_transactions` (migration `20260831000000_finance_transaction_description_v6_13_0.sql`),
  tách biệt với tiêu đề ngắn (`note`). Cho phép người dùng ghi chú tự do nhiều dòng ở cả form **Sửa giao dịch**
  (`ListScreen.jsx`) và form **Nhập nhanh** (`AddScreen.jsx`). Hiển thị khối ghi chú trong màn xem chi tiết
  và đưa vào nội dung tìm kiếm nhanh cũng như xuất file CSV.
- **Mở rộng Sidebar thành Drawer 560px khi Sửa giao dịch (ListScreen):** Khi người dùng bấm *Sửa*,
  panel bên phải chuyển động mượt mà (transition 0.28s) mở rộng từ 342px ra 560px. Các trường được
  bố trí dạng lưới 2 cột khoa học, bảng *Chi tiết từng món* có nhãn cột rõ ràng (`Tên món`, `SL`, `Đơn giá`)
  và không gian rộng rãi không bị co giật hay cắt chữ. Hỗ trợ phím tắt `Ctrl + Enter` (hoặc `Cmd + Enter`)
  để lưu nhanh và `Escape` để hủy.
- **Chi tiết giao dịch trong form Sửa (ListScreen):** Bổ sung ô nhập *Nơi / người nhận* (`merchant`)
  và trình chỉnh sửa *Chi tiết từng món* (`items`: tên món, số lượng, đơn giá, tự động tính tổng tiền)
  vào form sửa giao dịch trong `TxDetail`.

### Fixed
- **Chống nhấp nháy màn Danh mục & Shortcut:** Thêm cờ `hasLoaded` và skeleton chờ cho `CategoryPanel`
  và shortcut list của `AddScreen`, loại bỏ hiện tượng load đè danh mục gốc rồi mới nhảy override.
- **Lưu số tiền cho shortcut template (seed):** Tự động pin seed shortcut vào database khi người dùng ghi
  lần đầu, giúp lưu mức tiền vừa ghi vào `recent_amounts` thay vì bỏ qua.
- **Đồng bộ template danh mục mặc định:** Cập nhật `finance-categories.json` theo đúng cấu trúc nhóm và danh mục con thực tế.


## v6.11.0 — 2026-08-27

### Changed
- **Taxonomy chi: 11 nhóm cha xuống 10.** `shopping` đổi key thành `personal` (nhãn **Cá nhân & Giải
  trí**, icon tay cầm), nhóm `entertainment` bỏ hẳn — sub của nó dồn sang `personal`, riêng
  `entertainment.party` sang `food` với nhãn *Liên hoan / Nhậu*, `shopping.home` sang `family`.
  - Đi kèm `data/migration_v6.11.0_finance_taxonomy.sql`: đổi `category_id` trên 5 bảng, cộng dồn hạn
    mức khi user có budget ở cả hai nhóm, và **xóa** dòng override của nhóm `entertainment` (UNIQUE
    `(user_id, category_id)` không cho hai dòng `personal`). Giao dịch và số tiền không mất gì.
  - `subcategory_id` **giữ nguyên tiền tố cũ** (`shopping.clothes`, `entertainment.game`). Đổi sub key
    là `subLabel()` trả null → giao dịch/hóa đơn cũ mất nhãn danh mục con.
  - Test mới trong `financeMigration.test.js` ép tập key của DB CHECK và `expenseGroups` phải khớp
    nhau — lệch một khóa là UI hiện nhóm mà bấm lưu mới ăn lỗi CHECK.

### Fixed
- **Input và select trong form Finance hiện chữ đen, sai font trên nền tối.** Một commit trước đó xóa
  block CSS modal editor nhưng bỏ sót dòng cuối của selector list nhiều dòng, để lại
  `.fin-field input, .fin-field select, …,` mồ côi merge vào rule `.fin-check-row` — mọi control mất
  `color`/`font: inherit` và rơi về mặc định của trình duyệt. Các control ở `CatsScreen` giờ dùng lại
  class `.fin-input` sẵn có; thêm `select.fin-input { color-scheme: dark }` để dropdown native cũng tối.
- **Mẫu hóa đơn trỏ vào nhóm đã bỏ thì select Danh mục hiện sai.** Select native không có option khớp
  sẽ hiện option đầu tiên trong khi state giữ khóa cũ — bấm Lưu là ghi một khóa chết mà người dùng
  tưởng đã chọn đúng. `RecurringScreen` giờ luôn giữ giá trị đang có làm một option (cùng luật
  `pickableSubs`), và 4 mẫu streaming trỏ lại `personal`.

### Improved
- **Chọn biểu tượng ở màn Danh mục nhìn thấy hình.** Select cũ chỉ liệt kê tên icon (`squares`,
  `dots`) — dùng lại lưới `.fin-iconpick` của form hóa đơn, màu chạy theo màu nhóm đang chọn.
- Select **Danh mục** ở form hóa đơn có icon + màu nhóm đứng cạnh.
- Thẻ "nhóm cha cố định" ở màn Danh mục đếm từ dữ liệu thay vì hardcode 11.

## v6.10.0 — 2026-08-18

### Added
- **Nút Lọc (icon phễu) ở màn Giao dịch** — lọc theo **nhóm**, **danh mục con** và **khoảng ngày**, cộng
  dồn (AND) với chip loại và ô tìm sẵn có, trong `FilterPop` mới ở `ListScreen.jsx`.
  - Danh mục con **chỉ chọn được sau khi chọn nhóm cha**, và đổi nhóm là bỏ luôn con đang chọn: key con
    mang tiền tố nhóm (`transport.parking`) nên một cặp cha–con lệch nhau chỉ cho ra list rỗng không
    lý do. Nhóm THU không có danh mục con nên ô con tự khóa và nói rõ lý do thay vì im lặng.
  - Khoảng ngày thu hẹp **trong** kỳ đang xem, không thay bộ chọn kỳ — kỳ đó dùng chung với Tổng quan
    qua `nav`, sửa từ đây là đổi số của màn khác. Chọn ngược thứ tự (đến < từ) thì ô kia được bỏ.
  - Điều kiện đang bật phải đọc được khi popover đã đóng: badge số trên nút, và dòng tổng hiện tên
    nhóm/con + khoảng ngày. Dòng tổng thêm **tổng chi của phần đang lọc** — `totals` là số của cả kỳ,
    đứng cạnh "3 khoản" nó đọc như tổng của 3 khoản đó.
  - Nút *Xóa bộ lọc* ở empty state giờ xóa **cả ba** loại điều kiện (ô tìm, chip, bộ lọc phễu); trước
    đây nó chỉ biết ô tìm và chip nên sẽ bấm xong mà list vẫn trống.
  - `DateField` nhận thêm prop `ariaLabel` (mặc định giữ nguyên chuỗi cũ): hai ô ngày cạnh nhau mà
    cùng đọc là "Ngày" thì screen reader không phân biệt được từ/đến.
  - CSS `.fin-filterpop*` theo đúng thang Nocturne: nút cùng khung `.fin-export`, panel cùng khung
    popover với `.fin-period__popover`. Không thêm token, không thêm dependency.

### Changed
- **Auto-K chỉ còn phục vụ Chi tiêu và Ươm mầm; Inbox ghi bao nhiêu thì convert đúng bấy nhiêu.**
  Ghi chú Inbox là câu người dùng đã viết ra, không phải ô nhập nhanh — "đổ xăng 5000" phải thành
  **5.000đ**, mà trước đó nó ra **5.000.000đ**.
  - Luồng Inbox → Giao dịch có **ba** chỗ parse, sửa một chỗ là không đủ: `extractAmount` ở Inbox,
    đoán-từ-câu lúc prefill form, và `parsedAmount` lúc bấm Lưu. Chỗ thứ ba là chỗ chí tử — Inbox
    parse ra đúng 5.000 rồi ô tiền **parse lại lần nữa** và nhân thêm 1.000.
  - `parseCurrencyInput(value, { autoK })` — bỏ trống thì theo preference như cũ, truyền `false` cho
    những đường mà con số ĐÃ LÀ số cuối cùng. `autoKPreview` nhận cùng option, nếu không thì dòng
    cảnh báo sẽ nói một con số mà app không hề lưu.
  - Form Nhập nhanh mở từ Inbox tắt auto-K cho **cả form** (kể cả nút bước tiền) và ghi rõ *"Số lấy
    nguyên từ Inbox — không áp Auto-K"* dưới ô tiền. Ghi xong `clearHandoff()` chạy, khoản gõ tay kế
    tiếp trở lại theo preference.
  - Ô shortcut **giữ** auto-K theo preference: nó không phải đường Inbox, và `recordShortcut` vốn
    parse theo preference — cho nút bước tiền của nó một luật khác là hai bên lệch nhau.
  - Chữ chỉ độ lớn vẫn hiểu khi tắt auto-K: `50k`, `50 nghìn`, `2 triệu` trong ghi chú Inbox ra đúng.
    Tắt auto-K không phải làm parser ngu đi.

### Fixed
- **Form SỬA không còn nhân số tiền thêm 1.000 lần.** Ô tiền trong một form sửa được điền sẵn bằng số
  ĐÃ LƯU, nhưng lúc Lưu nó `parseCurrencyInput` lại theo preference — auto-K thấy `5000 < 10000` nên
  ×1.000. Khoản 5.000đ thành 5.000.000đ, và chỉ cần mở form sửa **tiêu đề** rồi bấm Lưu cũng bị, không
  cần chạm ô tiền. Cùng lỗi auto-K-parse-hai-lần mà v6.10.0 đã sửa cho luồng Inbox; bốn chỗ này bị bỏ
  sót. Luật chung: **auto-K chỉ dành cho ô nhập mới**, form sửa là WYSIWYG.
  - `ListScreen.jsx` — panel *Sửa giao dịch*: `{ autoK: false }`.
  - `RecurringScreen.jsx` — form thêm/sửa hóa đơn · thu định kỳ · vay · thẻ · cho vay dùng chung một
    component, nên option theo `editing`: `editing ? { autoK: false } : undefined`. Không hardcode
    `autoK: true` cho nhánh thêm mới — làm vậy là ép bật auto-K kể cả khi user đã tắt trong Cài đặt.
    Cả 15 chỗ đọc số tiền của form (submit **và** các dòng xem trước lãi/gốc/`autoKPreview`) dùng cùng
    một option: xem trước một số khác số sẽ lưu còn tệ hơn là không xem trước.
  - `AnalyzeScreen.jsx` — hạn mức budget: `onBlur` là lưu, nên chỉ cần con trỏ rời ô là hạn mức cũ bị
    ×1.000 dù không gõ gì. Ô đã có hạn mức → tắt auto-K; ô trống vẫn là nhập mới → giữ preference.
  - `IncubatorPage.jsx` — ô *Chi phí dự kiến* trong detail: tắt auto-K ở cả lúc Lưu và dòng "Xem
    trước", bỏ ví dụ `50` khỏi placeholder (giờ `50` là 50đ). Form **thêm mới** giữ auto-K như cũ.
  - Chữ chỉ độ lớn (`50k`, `2 triệu`, `10$`) vẫn hiểu ở những ô nhận chữ — tắt auto-K không làm parser
    ngu đi. Riêng các ô `sanitizeDigits` (Sửa giao dịch, hạn mức, form định kỳ) vốn chỉ nhận chữ số
    nên ở đó không gõ được `k`/`triệu` — số hiện trong ô là số được lưu, không hơn không kém.
  - **Không đổi**: khối Thanh toán (`PayBlock`) và máy tính lãi mất (`ForfeitCalc`) vẫn theo preference
    — chúng là ô nhập nhanh và đã hiện sẵn dòng cảnh báo *"Sẽ ghi X ₫ · Auto-K"*, nên không âm thầm.
  - `currencyInput.test.js` thêm contract soi source cho cả bốn chỗ: chặn theo hướng *"không còn chỗ
    nào parse trần"* nên thêm một ô tiền mới mà quên option là test đỏ. Đã đối chiếu với code ở HEAD:
    cả bốn assertion đều fail trên bản chưa sửa. Regex ở `financeMigration.test.js` khớp nguyên văn
    call site nên được nới `[^)]*` — nó cần chặn ca "form không gửi cột", không phải chữ ký của call.

### Removed
- **Drop bảng `inspirational_quotes`** (`data/migration_v6.10.0_drop_inspirational_quotes.sql` — user tự
  chạy trên hosted). v6.9.0 đã xóa tab Quotes và `useQuotes.js`, nên từ đó tới giờ không còn một dòng
  code nào chạm tới bảng này. Không view, FK hay trigger nào trỏ vào nó — chỉ index của chính nó và
  FK `user_id` trỏ RA `auth.users`.
  - **Fail-closed**: migration ĐẾM trước khi drop và **từ chối chạy nếu bảng còn dù một dòng**. Quote
    là nội dung người dùng tự viết; mất là mất thật, không có đường lấy lại. Muốn giữ thì chuyển sang
    Knowledge (item `type='quote'`) rồi chạy lại. Không dùng `CASCADE`: thà để lệnh lỗi còn hơn im
    lặng kéo theo một object khác xuống.
  - Bỏ `DELETE FROM inspirational_quotes` trong `data/reset_user_data.sql` — sau khi drop, dòng đó làm
    cả script reset lỗi.
  - Dọn số đếm bảng trong `DATABASE.md` — nó **đã lệch từ trước**: phần tóm tắt ghi 28 bảng = 14 core
    + 11 Finance + 2 Vault (cộng ra 27), trong khi bảng Finance thật đã là 12 từ lúc thêm
    `finance_lendings`. Giờ đúng: **27 = 13 core + 12 Finance + 2 Vault**.

## v6.9.1 — 2026-08-17

### Added
- **Đập sổ tiết kiệm trước hạn để cho vay: app tính được tổn thất thật.** Khoản cho vay chỉ có `rate`
  (%/năm), và mọi phép tính đều nhân nó với **số ngày cho vay**. Nhưng khi phải rút một sổ tiết kiệm
  trước hạn để có tiền, tổn thất KHÔNG sinh ra trong mấy ngày đó: nó là toàn bộ lãi đã tích của sổ, mất
  một lần đúng lúc rút. Gửi 100tr kỳ 6 tháng lãi 9%/năm, đã gửi 153 ngày rồi rút để cho vay 30 ngày →
  mất **3.772.603đ** lãi sổ, trong khi lãi 30 ngày cho vay chỉ **739.726đ**. Ép cục đó vào ô %/năm thì
  phải gõ **54,9%/năm** — và sai thêm mỗi ngày người vay trả muộn.
  - Cột mới `finance_lendings.forfeited_interest` (`migration_v6.9.1_finance_lending_forfeited.sql`):
    **tiền tuyệt đối**, cộng vào tổng phải thu và không nhân với số ngày, không đổi khi dời ngày hẹn.
    Migration additive thuần — khoản cho vay cũ mang `0` và hành xử y như trước.
  - `forfeitedInterest(deposit, withdrawOn)` tính sẵn `số tiền × lãi × số ngày đã gửi / 365` từ chính
    các sổ đang mở (`finance_deposits` đã có `amount`, `rate`, `opened_at`), hiện thành hàng nút "Rút
    {tên sổ} · mất {số tiền}". **Vẫn cho sửa tay**: giấy rút của ngân hàng mới là số cuối cùng, và app
    cố tình KHÔNG trừ lãi không kỳ hạn (~0,1%/năm) — không đoán hộ mức đó của từng ngân hàng.
  - Sổ **chưa khai trong app** thì không có nút nào để bấm, mà bắt user mở máy tính cầm tay là thua.
    Nên có `ForfeitCalc`: bấm *Tự tính từ ngày gửi và lãi suất của sổ* → ba ô (số tiền đã gửi · lãi
    %/năm · ngày gửi), app đếm ngày tới **ngày đưa tiền** rồi hiện số, bấm *Dùng {số tiền}* mới điền
    vào ô. State cục bộ, không đi vào payload — nó là giấy nháp, không phải dữ liệu của khoản cho vay.
  - `lendingInterest()` trả thêm `forfeited` và `dueNow` (= lãi theo thời gian tới hôm nay + cả cục);
    nút "Trả hết" và ô "Trong đó tiền lãi" dùng `dueNow` nên tất toán một phát là đủ cả hai phần.
- **InfoTip — nút "?" chung cho mọi đoạn chú thích dài** (`src/components/InfoTip.jsx` +
  `infotip.css`). Dải tổng màn Hóa đơn có một khối chữ giải thích cách tính, để trần thì nó cao gần
  bằng phần số và lần nào mở màn cũng phải nhìn lại. Giờ nó nằm sau một nút tròn accent cạnh nhãn đầu
  tiên — chữ vẫn còn đủ cho người cần, màn hình thì gọn. Nút tô nền accent **sẵn từ đầu** (không chờ
  hover) vì chú thích bấm mới hiện thì cái nút buộc phải tự nói là bấm được. Đóng bằng click ra ngoài
  hoặc `Esc`; không dùng `title` HTML (không mở được bằng cảm ứng, không xuống dòng).

## v6.9.0 — 2026-08-16

### Added
- **Khoản cho vay giờ nói được "đáng ra tôi nhận bao nhiêu".** Form và dòng cho vay chỉ có gốc, ngày
  hẹn và lãi %/năm nhưng không bao giờ nhân ba số đó ra tiền — user phải tự tính lãi bằng máy tính.
  - `lendingInterest()` (`src/utils/financeLogic.js`) tính **lãi đơn theo NGÀY** (năm 365 ngày) trên
    **gốc còn lại**, không phải `principal * rate` một cục: mỗi lần họ trả gốc là dư nợ tụt xuống nên
    lãi từ hôm đó phải chạy trên số nhỏ hơn. Vì vậy đổi ngày hẹn hoặc ghi thêm một lần thu là con số
    tính lại ngay — nó là số **suy ra**, không lưu vào database.
  - Quá hẹn thì lãi vẫn chạy tới hôm nay (không đóng băng ở ngày hẹn); chưa hẹn ngày thì mốc là hôm
    nay. Self-check trong `financeLogic.test.js` chốt cả hai nhánh đó cùng ca trả bớt gốc giữa kỳ.
  - Ô **Trong đó tiền lãi** ở khối ghi khoản họ trả: phần gốc đi qua RPC cũ (income + excluded, gắn
    `lending_id`, thu đủ thì khoản tự đóng), phần lãi thành giao dịch **thu nhập thật** (Đầu tư · Lãi
    tiết kiệm) vì lãi đúng là thu nhập. Mặc định để **trống** — đoán sẵn rồi tách sai thì tiền vào
    nhầm loại mà không ai thấy. Hai lệnh ghi không cùng transaction nên gốc xong mà lãi lỗi thì toast
    nói thẳng số còn thiếu, không báo thành công cho một nửa.
  - Nút **dùng lãi suất gửi bình quân** cạnh ô lãi: tiền đang nằm ở ngân hàng với mức đó, rút ra cho
    vay là mất đúng mức đó — đây là chi phí cơ hội có sẵn trong app (`fin.blendedRate`), không cần
    thêm bảng hay cột nào.
  - **Chưa gắn `lending_id` vào giao dịch lãi** (constraint `finance_tx_lending_scope` chỉ cho phép
    `lending_id` đi cùng `excluded = TRUE`), nên app hiện được lãi *sẽ* nhận nhưng chưa tổng được lãi
    *đã* thu. Cần con số đó thì phải nới constraint bằng migration mới.

### Fixed
- **Bấm một ngày trong lịch = lưu bản ghi với ngày CŨ.** 10 nút trong `DatePickerPopover`
  thiếu `type="button"`, mà HTML mặc định `<button>` là `type="submit"` — popover render
  inline nên nó nằm ngay trong `<form>` sửa quy tắc ở màn Hóa đơn. Bấm "8 tuần", một ô
  lịch, mũi tên đổi tháng, thậm chí nút **Huỷ** đều submit form: bản ghi được lưu với ngày
  chưa chọn rồi form đóng, popover biến mất theo. Trông y như popover tự đóng nên rất khó
  đoán ra nguyên nhân thật.
  - Ảnh hưởng mọi ô ngày trong form Finance: ngày bắt đầu trả của hóa đơn nhiều tháng/lần,
    ngày vay và hạn tất toán, ngày thu phí thường niên, ngày đưa tiền và hẹn trả của khoản
    cho vay.
  - Quét cross-file tìm cùng lỗi: `TagPicker` (2 nút) render trong `<form>` ở
    `TaskListSection` — chọn tag trong form thêm task cũng submit. Đã sửa. Quét lại: không
    còn component nào có nút thiếu `type` mà nằm trong form. (3 nút thiếu `type` ở
    `AnalyzeScreen` là nút submit thật, đúng như vậy.)
- **Ô tiền hiện một đằng, lưu một nẻo — sai gấp 1000 lần trong im lặng.** Auto-K nhân 1.000 cho mọi
  số dưới 10.000, nên gõ `5000` (định ghi 5.000đ) thì ô vẫn hiện **"5.000 ₫"** mà giao dịch lưu
  **5.000.000₫**. Không một tín hiệu nào trước khi bấm Lưu; chỉ lộ ra lúc xem báo cáo cuối tháng.
  Nút bước tiền còn nhân tiếp: field đang `5000`, bấm `+10k` ra `5.010.000`.
  - `autoKPreview()` (`src/utils/currencyUtils.js`) trả về số **sẽ thật sự được lưu**, và chỉ khi nó
    KHÁC con số đang nhìn thấy — hiện thừa thì user học cách phớt lờ, rồi bỏ qua luôn lúc quan trọng.
  - Dòng cảnh báo màu `--n-warn` (không phải màu chú thích mờ) ở ba chỗ ghi tiền thật: ô Số tiền màn
    Nhập nhanh, ô shortcut đã bung, và ô số tiền của khối Thanh toán ở màn Hóa đơn.
  - **Không đụng vào auto-K** — nó là thứ làm việc nhập nhanh và là preference user tự bật. Chỉ bắt
    nó hiện mặt ra trước khi bấm Lưu. Self-check trong `currencyInput.test.js` chốt cả hai hướng:
    dưới 10.000 phải cảnh báo, từ 10.000 trở lên phải im, tắt auto-K thì im hẳn.

### Changed
- **Ba bậc necessity đổi nhãn: `Bắt buộc · Cần thiết · Muốn có` → `Phải trả · Cắt bớt được · Không bắt buộc`.**
  Nhãn cũ hỏi sai câu. Ba bậc này trong app chỉ dùng cho đúng một việc — `cutable` ở
  `budgetBreakdown`, tức là **"thiếu tiền thì cắt khoản nào trước"** — nhưng chữ "Muốn có" lại hỏi
  *cảm xúc lúc mua*. Mua quà cho em gái thì không ai "muốn có" gì cả, gói ăn vặt lúc đói cũng không,
  nên người dùng phải tự dịch từ câu hỏi này sang câu hỏi kia mỗi lần ghi tiền. Thêm nữa **"Bắt
  buộc" và "Cần thiết" là hai từ gần đồng nghĩa đặt cạnh nhau** — ranh giới thật không phải mức độ
  cần mà là *ai giữ quyền quyết định*: `must` người khác quyết (không trả là bị cắt điện, bị phạt),
  `need` mình quyết mức và thời điểm nhưng vẫn phải chi gì đó, `want` mình được phép chọn không chi.
  - Ba nhãn mới nằm trên **một trục duy nhất** và khớp luôn với câu app vẫn in ra ("Có thể cắt X").
    Tiêu đề khối đổi theo: *Bắt buộc đến đâu* → **Cắt được tới đâu**; tên trường *Mức cần thiết* →
    **Mức cắt được** (gồm cả cột trong CSV xuất ra).
  - **Không đổi schema.** Key trong database vẫn là `must/need/want`, ba `CHECK` constraint và toàn
    bộ `necessityByCat` giữ nguyên — đây là thay đổi chữ hiển thị, không mất một dòng dữ liệu nào.
  - Bậc thứ ba **không** dùng chữ "Bỏ được" (bản đầu đã thử): nhãn đó còn dán lên quà tặng, lì xì,
    đồ mua cho người trong nhà — đọc thành phán xét về người nhận chứ không phải về dòng tiền.
    "Không bắt buộc" nói đúng cùng một điều mà không gọi món quà là thứ bỏ đi.
  - Xóa `necessityLabels` trong `finance-categories.json`: nó là **bản sao thứ hai của nhãn mà không
    ai đọc**, để lại là có ngày hai nơi nói hai chuyện khác nhau. Giờ `NECESSITY_META` là nơi duy nhất.
  - **Cân nhắc rồi bỏ: gộp còn hai bậc** ("bắt buộc / không bắt buộc"). Nó làm sập tỉ lệ 50/30/20,
    và gộp *ăn ngoài* với *trà sữa* vào một rổ thì mất đúng chỗ tiền hay rò — tầng giữa, tầng mình
    tưởng là cần. Nếu vẫn muốn nhìn nhị phân thì gộp lúc HIỂN THỊ ở màn Phân tích, đừng đụng schema.

### Fixed
- **Tổng quan vào là thấy 0đ rồi số mới nhảy vào.** Màn này không có khung chờ nào: nó vẽ ngay
  `periodTotals` của một mảng giao dịch còn rỗng, nên trong lúc fetch bạn đọc được **"Đã chi 0đ ·
  0 khoản"** — đúng thông tin sai nhất có thể, vì nó trông y như "tháng này chưa chi gì".
  - Nguyên nhân thật không phải "quên gate `isLoading`". `fetchAll` chạy trong `useEffect`, tức là
    **sau lần paint đầu**, nên frame đầu tiên luôn có `isLoading === false` + mảng rỗng. Gate bằng
    `isLoading` chỉ đổi một cú nháy thành hai: số 0 → khung chờ → số thật.
  - Thêm cờ `hasLoaded` trong `useFinance`, bật **một lần** khi lượt fetch đầu kết thúc (kể cả khi
    lỗi). Nó phân biệt "chưa từng có dữ liệu" với "đang tải lại" — refetch sau khi xóa/sửa không
    được làm cả màn nhấp nháy.
  - `OverviewSkeleton` mượn nguyên lưới thật (`fin-metrics`, `fin-overview-grid`, donut 132px) thay
    vì dùng `SkeletonList` — hình dòng list đặt vào màn tiles + biểu đồ là sai chỗ, mà sai chỗ thì
    lúc data về vẫn giật đúng như khi không có skeleton. Một cửa duy nhất cho cả ba tab (Tổng quan ·
    Ngân sách · Thống kê) vì cả ba đều đọc `transactions`.
  - **Hai màn list cũng sửa cùng gốc.** `ListScreen`/`RecurringScreen` đang gate bằng `isLoading`
    nên vẫn kịp nháy empty state *"Chưa có giao dịch trong kỳ này"* / *"Chưa có hóa đơn"* ở frame
    đầu — nay đổi sang `hasLoaded`.
  - **Chip ngân sách ở header** hiện `sk-line` khi chưa tải xong, thay vì nói **"Chưa đặt"** (vì
    `budgets` còn rỗng) rồi mới nhảy ra số — nó nằm trên mọi màn Finance nên là thứ nói dối đầu tiên
    bạn đọc thấy.

### Removed
- **Tab Quotes trong Cài Đặt — cả một khối CRUD ghi vào hư không.** `QuoteManagerSection` thêm/sửa/
  xóa/bật-tắt bảng `inspirational_quotes`, nhưng `QuoteWidget` chưa bao giờ đọc bảng đó: nó lấy quote
  hệ thống từ `src/data/quotes.json` và quote cá nhân từ item Knowledge `type='quote'`. Nên mọi quote
  thêm ở tab này **không hiện ra ở đâu cả**, và nút bật/tắt `is_active` không điều khiển gì.
  - Xóa `QuoteManagerSection` (200 dòng), `src/hooks/useQuotes.js` và 100 dòng CSS đã thành rác
    (`.settings-quote-*`, `.settings-tag-item--muted`). Cài Đặt còn hai tab: **Chung** và **Hồ sơ**.
  - **Không nối widget vào hook** dù chỉ mất một dòng: làm vậy là có hai chỗ thêm quote song song
    (Knowledge và Cài Đặt), lần sau không nhớ mình đã thêm ở đâu. Một nơi thì không nhầm được.
  - Bảng `inspirational_quotes` **để lại trong database** (user xác nhận chưa lưu gì trong đó); drop
    cần migration riêng, để lại không tốn gì.

### Changed
- **Chỉ kéo về cửa sổ giao dịch cần dùng, thay vì cả sổ.** `fetchAll` trước đây `SELECT` toàn bộ
  `finance_transactions` không giới hạn, và mọi thao tác có gắn rule lại kéo lại từ đầu cả 11 bảng.
  Giờ cửa sổ bắt đầu từ **01/01 năm ngoái** (`fin.dataFrom`).
  - Không chọn "N tháng cố định": cửa sổ 18 tháng nghe hợp lý nhưng tới tháng 8 thì mục **"Cả năm
    trước"** — có sẵn trong danh sách mặc định — đã thiếu mất tháng 1. Mốc 01/01 năm ngoái tự co giãn
    13–24 tháng và luôn phủ đủ mọi kỳ mà bộ chọn mời user chọn.
  - Điều kiện `OR` giữ lại **toàn bộ giao dịch gắn quy tắc** bất kể cũ tới đâu. Dư nợ thẻ, số đã thu
    của khoản cho vay, lãi đã trả đều là tổng cộng dồn all-time; cắt bớt là báo động giả — một khoản
    cho vay đã tất toán từ 2024 sẽ hiện "quá hẹn" chỉ vì các lần thu rơi ngoài cửa sổ.
  - **Bộ chọn kỳ không còn mời chọn kỳ không có dữ liệu.** Trước đây nó cho lùi tới tận **2000** rồi
    hiện "chưa có giao dịch trong kỳ này" — app nói dối, vì "chưa fetch" khác "không có". Nhãn của
    mục "Tất cả" cũng đổi từ *Toàn bộ dữ liệu* thành **Từ mm/yyyy**, và CSV xuất từ state vì thế
    khớp đúng những gì nó hứa.
  - Ô "so với kỳ trước" ở Tổng quan **ẩn đi** khi kỳ liền trước nằm ngoài cửa sổ, thay vì bịa ra một
    tỉ lệ phần trăm từ dữ liệu cụt.
- **Bỏ ô "Giới thiệu" (`bio`) khỏi Hồ sơ** — không màn nào trong app hiển thị nó, nên đó là một ô bắt
  người dùng gõ 200 ký tự rồi ném vào hư không. Cột `profiles.bio` **giữ nguyên** trong database (xóa
  cột cần migration riêng); có trang hồ sơ thật thì nối lại.
- **Accessibility: các control không có tên giờ đã có.** Screen reader trước đây đọc ra "button" hoặc
  "switch" trống trơn ở: ba nút đóng form quỹ/nơi gửi/gửi-rút, công tắc bật-tắt của mọi dòng quy tắc,
  ô tìm giao dịch, ô thêm tag, và 8 ô nhập của form quỹ/nơi gửi. Nút sửa/nhân bản/xóa/ghi chú giờ
  đọc kèm **tên dòng** (`Xóa Internet`) — mười hóa đơn mà mười nút đều đọc là "Xóa" thì vô dụng.
  - Thêm `.sr-only` vào `global.css`: `AppIcon` luôn tự đặt `aria-hidden`, nên `aria-label` gắn lên
    nó **không có tác dụng gì** — chữ phải nằm ở một node thật. Chấm "có ghi chú" trên dòng hóa đơn
    là ca đó, và `<span aria-label>` ở Vault cần thêm `role="img"` vì cùng lý do.
  - 32 nút chọn icon hóa đơn có `title` là key tiếng Anh (`lightning`, `drop`); nay có `aria-label`
    tiếng Việt và `aria-pressed` — trước đó trạng thái "đang chọn" chỉ báo bằng màu.
  - Thêm 25 ô nhập chỉ có `placeholder` làm nhãn (Finance: nơi gửi · tên món · đơn giá · ô kỳ · hạn
    mức · chọn hóa đơn; ngoài Finance: Knowledge, Inbox, Ươm mầm, Cài Đặt, LinkKBModal).
    `placeholder` **biến mất khi đã gõ chữ**, nên nó không phải nhãn — chỉ là gợi ý.
  - `Toggle` nhận thêm prop `ariaLabel` tách khỏi `label`: `label` là chữ **hiện ra màn hình**, nên
    dùng nó để đặt tên cho screen reader sẽ đổi layout mọi dòng quy tắc.
- **Mô tả tỷ giá USD trong Cài Đặt nói đúng phạm vi.** Nó ghi "dùng khi nhập chi phí dạng $" ngay
  trong khối *Cấu hình tiền tệ & chi tiêu*, nhưng mọi ô tiền của Chi tiêu đều lọc sạch ký tự `$`
  trước khi parse — nơi duy nhất gõ được "10$" là ô chi phí dự kiến ở Ươm mầm.

### Fixed
- **"Failed to fetch dynamically imported module" sau mỗi lần deploy.** Tab đang mở giữ module
  graph của build cũ; deploy xong hash đổi nên `assets/AccountsPage-<hash>.js` 404, và mọi trang
  lazy bấm sau đó đều chết. Nút **Thử lại** của `ErrorBoundary` không cứu được đúng lỗi này —
  `React.lazy` cache luôn promise đã reject nên reset state là ném lại y hệt, user kẹt tới khi tự F5.
  - Bắt `vite:preloadError` (event sẵn có của Vite) trong `main.jsx` → tải lại trang trước khi
    user kịp thấy màn lỗi. `ErrorBoundary` là lớp thứ hai cho các đường event không bắn.
  - Reload **đúng một lần** (`sessionStorage`, cooldown 15s): reload xong vẫn lỗi nghĩa là nguyên
    nhân khác (mất mạng, CDN chết) — reload tiếp chỉ thành vòng lặp trắng màn hình.
  - Lỗi chunk giờ hiện đúng chuyện đang xảy ra ("Ứng dụng vừa được cập nhật… dữ liệu không mất gì")
    và nút đổi thành **Tải lại trang**; lỗi thường vẫn giữ nguyên thông điệp và nút Thử lại.
  - `isStaleChunkError` giữ cả ba cách viết của Chrome/Firefox/Safari và có self-check
    (`src/__tests__/chunkReload.test.js`) chặn hai hướng: bỏ sót biến thể, và nuốt nhầm lỗi thật
    thành reload vô tận.
- **Xóa hóa đơn/khoản vay/thẻ đã có giao dịch là thất bại hoàn toàn** (migration
  `data/migration_v6.9.0_finance_rule_detach.sql` — user tự chạy trên hosted). Hợp đồng
  `DESIGN_FINANCE` nói xóa quy tắc **không** xóa transaction, nhưng cả năm khóa ngoại
  `bill_id`, `income_rule_id`, `loan_id`, `card_id`, `source_card_id` đều là `ON DELETE RESTRICT`:
  hộp xác nhận hứa "N giao dịch vẫn được giữ lại", bấm Xóa xong database từ chối và không có gì
  xảy ra. Với khoản vay/thẻ/cho vay thì **thất bại im lặng** — UI không đọc kết quả nên không nói gì.
  - Năm FK chuyển sang `ON DELETE SET NULL`. Chỉ đổi FK là chưa đủ: CHECK cặp bắt id và cột kỳ cùng
    NULL hoặc cùng NOT NULL, nên RI action lại vi phạm CHECK và xóa vẫn hỏng. Bốn CHECK cặp được nới
    (và đặt tên: `finance_tx_bill_shape`, `finance_tx_income_shape`, `finance_tx_loan_shape`,
    `finance_tx_card_shape`) để **kỳ mồ côi được ở lại làm lịch sử**.
  - `loan_part = 'principal'` và `card_period` không phải cột thừa mà là **bằng chứng** cho phép giao
    dịch mang cờ `excluded`. Null chúng đi thì trả nợ gốc và trả sao kê đột nhiên bị tính thành chi
    tiêu — sai báo cáo còn tệ hơn bug gốc. Nên `finance_tx_excluded_scope` soi hai cột đó thay vì soi
    id; vẫn đúng ba trường hợp như trước, và cả hai cột vẫn chỉ do RPC thanh toán ghi.
  - **Vẫn chặn xóa, có lý do:** `saving_goal_id` giữ `RESTRICT` (giao dịch `type='saving'` mất quỹ là
    vô nghĩa) và **khoản cho vay** đã có lần thu — income + `excluded` chỉ hợp lệ khi còn `lending_id`,
    mà khoản cho vay không có cột kỳ nào để giữ làm bằng chứng. Hộp xác nhận của khoản cho vay giờ nói
    thẳng "phải xóa các giao dịch thu về trước" thay vì hứa giữ lại.
  - Xóa xong client `fetchAll()`: database vừa null `bill_id`/`loan_id`/`card_id` của giao dịch mà
    state không hay biết, không kéo lại thì dòng giao dịch treo id của một quy tắc đã mất.
  - Xóa thẻ: khoản đã quẹt bằng thẻ mất `source_card_id` nên `source_kind` tự về `cash` — hộp xác nhận
    nói trước điều này.

### Changed
- **Màn Ghi một khoản còn MỘT nút Lưu, và lưu xong ở lại trang.** Trước đó hai nút `Lưu` và
  `Lưu & nhập tiếp` khác nhau đúng một chỗ — nút đầu đá về Tổng quan — nên phải đọc cả hai nhãn để
  chọn. Ghi tiền hiếm khi đi một mình; sau khi lưu, thứ cần thấy là form trống sẵn sàng cho khoản kế.
  Tham số `stayOnForm` của `saveTransaction()` bỏ luôn vì không còn nhánh nào dùng.

### Added
- **Khối "Linked from" trong Vault — item đích thấy được ai đang trỏ tới mình.** Field `link` chỉ lưu
  ở item **nguồn**, nên tài khoản ngân hàng bị 5 thẻ link tới vẫn hiện ra như chẳng liên quan gì. Giờ
  quét ngược mảng `items` (đã giải mã sẵn ở `AccountsPage`, không thêm query/bảng/cột) và liệt kê chip
  `.acc-link` dẫn ngược lại. Một item link qua 2 field thì ra 2 dòng. Ẩn khi đang sửa vì bấm đi là mất
  draft.
  - **Mỗi link ngược đọc như một dòng field**, không phải chip nằm chung một rổ: cột nhãn là **ô đã
    trỏ tới đây** (`Bank login`), cột giá trị là chip item nguồn, cột phải là nút `Details`. Bấm
    Details **xổ giá trị ngay tại chỗ** (`.acc-backdetail`, dạng nhãn/giá trị) — link kiểu này hầu hết
    để liếc ("thẻ nào của bank này, hết hạn bao giờ"), nhảy sang item rồi quay lại thì mất chỗ đứng.
  - Giá trị xổ ra lấy qua `linkableValues()` — vốn đã là **nơi duy nhất** định nghĩa "cái gì được hiện
    mà không cần Reveal", nên secret (mật khẩu, CVV, PIN) không thể rò qua đường này. Hàm trả thêm key
    `field` để dựng hai cột, không phải cắt chuỗi `label` của `<option>`.
- **Hóa đơn nhiều tháng một lần** (`finance_bills.anchor_date` + `rrule.every`, migration
  `data/migration_v6.7.0_finance_bill_multi_month.sql` — user tự chạy trên hosted). Netflix trả theo
  quý, bảo hiểm theo năm: trước đó chỉ có "Mỗi tháng" nên phải nhớ ngoài app. Chu kỳ 1/2/3/6/12 tháng;
  `anchor_date` chỉ quyết định **tháng nào tới lượt**, ngày trong tháng vẫn lấy `due_day` — **ngày cố
  định thắng ngày bắt đầu**, bỏ trống ô ngày thì app lấy ngày của mốc bắt đầu.
  - `rrule.every` không cần sửa CHECK: `finance_valid_rrule` không cấm key thừa. Kỳ vẫn là `YYYY-MM`
    nên `bill_period` và `unique_finance_tx_bill_period` giữ nguyên — mỗi tháng vẫn tối đa một kỳ.
  - `billCycle()` thành **nơi duy nhất** quyết định kỳ của một hóa đơn, thay cho `today.slice(0,7)` rải
    rác. Tháng không tới lượt thì dòng ghi "kỳ sau 11/2026", Nhập nhanh không liệt kê, danh sách kỳ cũ
    trong khối trả lùi theo đúng chu kỳ (hóa đơn quý không liệt kê 6 tháng liền).

### Added
- **Trả góp: nhập tổng nợ + thanh tiến độ theo ô.** Ô *Tổng nợ · tùy chọn* chia đều cho số kỳ rồi điền
  vào ô Số tiền — **không thêm cột DB**, thứ được lưu vẫn là số mỗi kỳ để mọi phép tính (ước lượng, còn
  lại, báo cáo) chạy trên một con số duy nhất. Tiến độ đổi từ thanh liền 5px sang **mỗi kỳ một ô**
  (`TermProgress`, ≤12 kỳ; nhiều hơn thì quay về thanh liền vì ô nhỏ như hạt gạo), kèm `đã trả X · còn Y`
  — thanh liền không trả lời được câu hỏi thật của người đang trả góp là "còn mấy kỳ nữa".

### Fixed
- **Trả thêm một kỳ mà tiến độ trả góp LÙI LẠI** (`finance_bills.term_offset`, migration
  `data/migration_v6.8.0_finance_bill_term_offset.sql` — user tự chạy trên hosted). `term_done` có hai
  nguồn ghi cãi nhau: user gõ tay ô "Đã trả bao nhiêu kỳ" khi khai một khoản trả góp đang chạy dở (3/6,
  các kỳ cũ không định ghi thành giao dịch), còn trigger `finance_refresh_bill_progress()` thì ghi đè
  `term_done = COUNT(giao dịch)`. Bấm Thanh toán lần đầu là 3 bị thay bằng 1 — tiến độ lùi, số còn nợ
  vọt lên, và số user nhập mất hẳn.
  - Tách thành hai dữ liệu vốn khác nhau: `term_offset` (user nhập, app không đụng) và `term_done`
    (thuần suy ra = `term_offset + COUNT`). Ô trong form đổi nhãn thành **"Đã trả trước khi dùng app"**
    và ghi vào `term_offset`; client không còn gửi `term_done`.
  - Migration backfill `term_offset = term_done - COUNT(giao dịch)` nên số đã nhập không mất, rồi tính
    lại toàn bộ `term_done` và verify không hóa đơn nào lệch công thức trước khi COMMIT.
  - Dải ô tiến độ tô **mờ** các kỳ có từ trước (viền accent, ruột nhạt) để phân biệt với kỳ đã ghi thành
    giao dịch trong app — cùng là "đã trả" nhưng chỉ loại sau mới mở ra xem được.
- **Sửa/xóa giao dịch xong, tiến độ hóa đơn vẫn đứng số cũ tới lúc F5.** `term_done` (và tiến độ khoản
  vay, kỳ đã nhận của thu định kỳ) là số **suy ra** từ giao dịch — trigger `finance_transaction_progress_sync`
  đếm lại trong DB. Nhưng `updateTransaction`/`deleteTransaction` chỉ sửa state giao dịch, không kéo rule
  về, nên dòng hóa đơn hiện `kỳ 4/6 · còn 5.028.000đ` trong khi Lịch sử các kỳ đã trống trơn. Giờ giao
  dịch có gắn rule thì sau khi sửa/xóa/thêm sẽ `fetchAll()` cho khớp DB (RPC thanh toán vốn đã làm việc này).

### Added
- **`SkeletonList` — khung chờ dạng danh sách, áp cho toàn bộ màn list** (`src/components/SkeletonList.jsx`
  + `src/styles/skeleton.css`). Trước đó Finance không hiện gì (trang trống rồi list bật ra), sáu màn
  còn lại hiện đúng một dòng chữ "Đang tải…" — cả hai đều làm layout nhảy một cái khi data về.
  - Dòng skeleton giữ **đúng chỗ** của dòng thật (icon 34px · hai dòng chữ · khối số bên phải), bề rộng
    so le theo chu kỳ 3 để không thành khối chữ nhật đều tăm tắp.
  - **Một** vệt sáng chạy ngang cả danh sách thay vì mỗi ô tự nhấp nháy — một layer animate, và mắt đọc
    là "đang tải" chứ không phải "hỏng". Đảo màu ở light theme, `prefers-reduced-motion` tắt vệt sáng.
  - Áp tại 11 chỗ: Hóa đơn · Giao dịch · Nhiệm vụ (cả khối đã hoàn thành) · Inbox · Knowledge · Ghi chú ·
    Tài khoản · Incubator · Tag · Quote · `PageSkeleton` (Suspense của route lazy-load, viết lại để bỏ
    inline style và thẻ `<style>` nhúng).
  - **Đang tải thì không hiện empty state** — trước đây màn Giao dịch/Hóa đơn báo "chưa có gì" ngay cả
    khi data đang trên đường về. Xóa luôn `.settings-loading`, `.inbox-page__loading`,
    `.task-inline-status` đã thành CSS chết.

### Changed
- **Form sửa nhóm danh mục xếp lại cho đúng thứ tự đọc.** Bốn lỗi bố cục: ô *Tên nhóm* bị nhét xuống
  giữa form (sau cả khối thêm danh mục con) trong khi nó là danh tính của nhóm; nút **Thêm** lệch khỏi ô
  nhập vì `.fin-btn` mang sẵn `margin-top: 12px`; ba ô mặc định dùng lưới 2 cột nên ô thứ ba trơ một
  mình nửa hàng; và chú thích của ô *Ẩn nhóm này* nằm **dưới** cả nút Hủy/Xong. Giờ: tên → màu → ba ô
  mặc định (lưới `auto-fit`) → danh mục con (chip + ô thêm gộp một khối có nhãn, kèm số lượng) → ẩn/hiện
  kèm chú thích ngay dưới → Hủy/Xong sát phải một hàng riêng. Nút Thêm cũng disable khi ô trống.
- **Ô ngày gõ tay được, và popover lật lên khi dưới hết chỗ.** Trước đó chỉ bấm chọn trong lịch (chậm
  khi cần lùi vài tháng), và ô ngày nằm cuối trang thì popover mở xuống làm nút Lưu rơi ra ngoài vùng
  cuộn — coi như không bấm được. Giờ ô nhận `dd/mm/yyyy` gõ thẳng (tự chèn `/`, `parseDmy()` từ chối
  29/02 năm thường và 31/04 rồi trả ô về giá trị cũ khi rời ô), nút lịch nằm bên phải; popover đo chỗ
  trống rồi mở lên hoặc xuống.
- **Nói thẳng cơ chế "kỳ" trên giao diện** thay vì để user tự suy: chip `⟳ 3 tháng/lần` cạnh tên hóa
  đơn không chạy hằng tháng (hằng tháng cố tình không có chip — gắn cho mọi dòng thì chip vô nghĩa),
  hộp gập **"Kỳ được tính thế nào"** ở đầu tab Phải trả (4 ý: kỳ ≠ ngày trả · kỳ chạy theo ngày trả ·
  trả xong thì im tới kỳ kế, lỡ kỳ thì vẫn báo quá hạn · sửa nhầm kỳ ở đâu), và bảng schema màn Danh
  mục bổ sung `rrule.every` + `anchor_date` + cách `billCycle()` chọn kỳ.
- **Ô "Ghi vào kỳ" chạy theo ngày trả thay vì chốt cứng lúc mở khối.** Đây là nguồn gốc của cả chuỗi
  "đã trả rồi mà vẫn nhắc": khai một hóa đơn quý hôm nay rồi lùi ngày về 25/07 để ghi lại khoản đã trả
  thật, tiền vẫn bị gắn vào **kỳ sắp tới** vì kỳ chỉ được tính một lần lúc mở khối và không bao giờ nhìn
  lại ngày. `billPeriodForDate()` chọn **mốc kỳ gần ngày trả nhất** — trả muộn vài ngày vẫn thuộc kỳ vừa
  rồi (giữ đúng luật cũ "trả hóa đơn tháng 7 vào tháng 8 vẫn là kỳ 7"), trả sớm vài ngày thì thuộc kỳ
  sắp tới, hòa thì ưu tiên kỳ cũ. Bấm tay một kỳ thì khóa lại, đổi ngày không làm nó nhảy nữa; kỳ suy ra
  mà đã ghi rồi thì lùi về kỳ chưa trả thay vì để DB chặn.
- **Lịch sử các kỳ hiện `kỳ MM/YYYY · ghi dd/mm/yyyy`** thay vì mỗi ngày ghi — hai mốc này khác nhau là
  bình thường, nhưng gắn sai kỳ thì trước đây nhìn vào không tài nào thấy.
- **Giao dịch hiện và sửa được "Thuộc kỳ".** `bill_period` là thứ quyết định hóa đơn có báo quá hạn hay
  không, nhưng màn Giao dịch chưa bao giờ hiện nó — gắn nhầm kỳ là hóa đơn kêu quá hạn dù tiền đã ra
  khỏi ví, mà đường sửa duy nhất là xóa giao dịch rồi ghi lại. Giờ bảng chi tiết có dòng **Thuộc kỳ**,
  và form sửa có ô chọn kỳ (danh sách lùi theo đúng chu kỳ của hóa đơn qua `billPeriods()`, dùng chung
  với khối Thanh toán).
- **Form thêm ở màn Hóa đơn hỏi trước khi vứt nội dung đang gõ.** Đổi segment hoặc bấm Đóng/Hủy giữa
  chừng là mất sạch, không cảnh báo gì. Giờ `nav.confirmDiscard()` (dùng chung `ConfirmModal` sẵn có)
  chặn lại khi form đã có thay đổi so với lúc mở; lưu thành công thì đóng thẳng, không hỏi. "Đã gõ gì
  chưa" so bằng ảnh chụp state lúc mở form — rẻ và chắc hơn gắn cờ vào từng setter.
- **Ô `Brand` của thẻ tín dụng (Vault) gợi ý sẵn tổ chức thẻ.** `<datalist>` native trên `.acc-input`
  (Visa, Mastercard, JCB, American Express, UnionPay, Napas, Discover) — click là chọn, nhưng vẫn gõ
  tay được brand ngoài danh sách nên value cũ không mất. Không thêm field type mới.
- **Mọi ô ngày trong Finance luôn hiện dd/mm/yyyy.** 13 chỗ dùng `<input type="date">` — mà định dạng
  hiển thị của control này do **ngôn ngữ trình duyệt** quyết định (Chrome tiếng Anh ra `07/25/2027`),
  không ép được bằng HTML/CSS/JS. Thay bằng `DateField` (`parts.jsx`) bọc `DatePickerPopover` có sẵn,
  đúng RULES.md §5. `DatePickerPopover` nhận thêm prop `max` để thay attribute `max` của native input
  (ngày trả / ngày đưa tiền vẫn không chọn được tương lai). Ngày trong danh sách khoản lớn nhất và
  lịch sử kỳ cũng đổi từ `2026-08-15` sang `15/08/2026`.

### Fixed
- **Kỳ quý/năm bị lỡ thì biến mất khỏi màn hình.** `billCycle` nhảy thẳng tới kỳ kế mỗi khi tháng đang
  chạy không phải tháng kỳ, nên hóa đơn quý đến hạn 25/07 mà quên trả thì sang 01/08 là mất tăm — không
  quá hạn, không nằm trong tổng, không ai nhắc, tới tận 25/10 mới hiện lại. Giờ nó **bám lại kỳ vừa qua
  khi kỳ đó chưa trả và chưa bỏ** (`billCycle(bill, today, billSettled(bill, txs))`), chỉ khi kỳ đó xong
  mới nhảy tới. Dòng ghi `kỳ 07/2026` (quá hạn) thay vì `kỳ sau 10/2026`.
- **Dải tổng "Tháng N còn phải trả" cộng cả hóa đơn không tới lượt.** Nó hỏi "có giao dịch nào kỳ
  `2026-08` không" cho MỌI hóa đơn, nên hóa đơn quý có kỳ tháng 10 bị tính vào tháng 8. Giờ chỉ tính kỳ
  rơi vào tháng đang xem **cộng** mọi kỳ đã quá hạn. Nhập nhanh và nút Bỏ qua ở đó cũng ghi đúng kỳ của
  hóa đơn thay vì mặc định tháng đang chạy.
- **Ô Số tiền của form hóa đơn chặn luôn nút Tạo.** `pattern="[0-9]*"` còn sót trong khi giá trị hiển
  thị đã nhóm nghìn (`199.000`) → trình duyệt báo "Please match the requested format" và không submit.
  11 ô tiền khác đã là `[0-9.]*` từ trước, chỉ ô này lệch.
- **Sidebar "Sắp tới hạn" nhắc cả những khoản vừa trả xong.** `SubAlert` chỉ đọc `due_day` của hóa đơn
  và ngày đến hạn của thẻ, **không hề query `finance_transactions`** nên không biết kỳ này đã trả hay
  chưa — hóa đơn nước trả sáng nay vẫn nằm đó tới cuối tháng. Giờ widget đọc thêm giao dịch 90 ngày gần
  nhất (đủ phủ kỳ hóa đơn + một chu kỳ sao kê, không kéo cả sổ) và bỏ qua: kỳ đã trả, kỳ đã bỏ, và thẻ
  có sao kê 0đ. Thêm nhãn "Quá N ngày" vì nay số ngày có thể âm.
- **Nhắc phí thường niên của thẻ** (`finance_cards.annual_fee_on`, migration
  `data/migration_v6.6.0_finance_card_annual_fee.sql` — user tự chạy trên hosted). Trước đó app biết
  SỐ TIỀN phí nhưng không biết NGÀY thu, nên phí luôn về bất ngờ — mà đây là khoản duy nhất của thẻ
  có thể xin miễn/giảm nếu biết trước. Cột là DATE chứ không phải ngày-trong-tháng như
  `statement_day`/`due_day`: phí lặp mỗi năm nên cần cả tháng. `nextAnnualFee()` bỏ năm đã lưu và
  tính lại từ hôm nay (29/2 ở năm thường lùi về 28/2). Dòng thẻ hiện ngày thu + đếm ngược, tô cảnh
  báo khi còn ≤30 ngày; sidebar "Sắp tới hạn" nhận thêm mục này khi ≤7 ngày như các nghĩa vụ khác.
- **Segment thứ năm: Cho vay** (`finance_lendings`, migration `data/migration_v6.4.0_finance_lending.sql`
  — user tự chạy trên hosted). Tiền mình cho người khác mượn, thu về **nhiều lần** với số tiền khác nhau
  nên không nhét vào `finance_loans` được. Kèm dải tổng (đang cho vay · đã thu về · hẹn gần nhất), nút
  "Trả hết · X", lịch sử từng lần thu, và **banner ở Tổng quan** khi tới hẹn ≤7 ngày hoặc quá hẹn.
  - Cho mượn **không sinh giao dịch chi** — tiền rời ví nhưng đổi thành khoản phải thu, donut và hạn mức
    nhóm không đổi. Họ trả lại **không tính là thu nhập** (`excluded=true`), nếu tính thì tháng đó thu
    nhập vọt lên ảo và tỉ lệ tiết kiệm sai.
  - Migration sửa hai CHECK của `finance_transactions` (trước chỉ cho `excluded` với trả gốc vay và trả
    sao kê thẻ) và dựng lại chúng thành constraint **có tên** — `finance_tx_branch_shape`,
    `finance_tx_excluded_scope`, `finance_tx_lending_scope`.
  - RPC `finance_record_lending_repayment` chặn thu về quá số đã cho mượn và tự đóng khoản khi thu đủ.
- **Dải tổng cho tab Khoản vay**: tổng dư nợ gốc · lãi phải trả tháng này · hạn tất toán gần nhất, kèm
  câu giải thích vì sao lãi là chi phí còn trả gốc thì không.
- **Ghi chú cho hóa đơn** (`finance_bills.note`, migration `data/migration_v6.3.0_finance_bill_note.sql`
  — user tự chạy trên hosted). Chỗ chứa mọi thứ không đáng có trường riêng: số công tơ, ai đứng tên,
  cách chia tiền với bạn cùng phòng. Hiện trong panel khi bấm mở dòng, sửa trong form, có link
  "Thêm ghi chú" khi trống và dấu ghi chú nhỏ trên dòng. **Không sao chép xuống giao dịch** —
  `finance_pay_bill` vẫn ghi `note = bill.name`, và có assert khoá lại điều đó trong
  `financeMigration.test.js` (mỗi kỳ mang một bản sao ghi chú giống hệt thì rối màn Giao dịch và bảng lọc).
- **Sửa hóa đơn / khoản thu / vay / thẻ ngay trong dòng.** Nút bút chì trên mỗi dòng mở đúng form đã
  dùng để thêm (`RuleForm` một component, hai chế độ) — trước đó tạo xong là không sửa được gì, muốn
  đổi số tiền phải xóa rồi tạo lại, mất luôn liên kết `bill_id` của các kỳ đã ghi. Ô số tiền khi sửa
  kèm cảnh báo vàng **"Số mới áp dụng từ kỳ sau"** vì kỳ đã ghi không bị viết lại.
- **11 mẫu hóa đơn** (Điện, Nước, Internet, Netflix, Trả góp…) điền sẵn tên + nhóm + danh mục con.
  Mẫu **không bao giờ** điền số tiền: bấm qua nhanh mà lưu một con số mặc định thì sai với mọi người dùng.
- **Khối ghi một kỳ mở ngay dưới dòng** thay cho hàng input chen trong cột phải: ô số tiền có nhãn và
  được bôi đen sẵn, ngày trả có nút nhanh *Hôm nay / Hôm qua / Đúng hạn*, nguồn tiền là chip kèm dòng
  giải thích hệ quả, và nút Hủy. Trả bốn hóa đơn liền không phải rời danh sách lần nào.
- **Xóa hóa đơn nói rõ số giao dịch được giữ lại.** `nav.confirmDelete(label, message)` nhận thêm
  message; hóa đơn chỉ là quy tắc nhắc nên các kỳ đã ghi vẫn nằm nguyên ở màn Giao dịch.

### Changed
- **Form thêm dựng lại theo đúng prototype handoff** (`Chi tieu.dc.html`): khối "Chọn loại hóa đơn" với
  20 chip mẫu có icon, lưới 4 cột có nhãn, ghi chú, số tiền dạng segmented `Cố định | Thay đổi từng kỳ`,
  và checkbox "Hóa đơn này có số kỳ hữu hạn" mở ra Tổng số kỳ + Đã trả bao nhiêu kỳ. Bản trước dựng theo
  mô tả trong `HOA-DON.md` — file đó không đặc tả layout form nên nó ra khác handoff.
- **Trạng thái hóa đơn tô đúng như handoff.** Trước: mọi dòng đều có vạch trái nên không dòng nào nổi,
  và mọi mức trễ đều đỏ. Giờ theo đúng bảng màu của prototype — **chỉ ba trạng thái cần hành động** mới
  được tô, tô cả **viền thẻ** lẫn vạch trái: quá hạn ≥4 ngày đỏ · trễ 1–3 ngày vàng · đúng ngày tím.
  Đã trả/chưa tới/đang tắt dùng viền mặc định, vạch trong suốt. Đỏ mà dùng cho cả trễ một ngày thì nhìn
  mãi thành quen, tới lúc trễ thật hết tác dụng cảnh báo.
- **Bảy chi tiết còn lệch prototype ở màn Hóa đơn** (đối chiếu markup gốc, không đoán theo ảnh):
  thanh tiến độ đổi sang nhãn hai đầu (`kỳ 4/12` trái · `còn 20.000.000 đ` phải) và **ruột thanh lấy màu
  nhóm** thay vì tím cố định · khối ghi kỳ đổi sang viền trung tính + nền chìm (viền accent để dành cho
  form thêm/sửa) và có thêm **dòng giải thích theo `amount_mode`** mà bản cũ thiếu hẳn · checkbox "số kỳ
  hữu hạn" thay `input[type=checkbox]` bằng hộp 15px tự vẽ có dấu check mờ/tỏ · form thêm có vòng accent
  và đường ngăn trước mục số kỳ · `.fin-icon-btn:hover` đổi chữ sang `--n-on-accent`.
- **Nút Thanh toán** đổi sang kiểu outline accent (`.fin-btn--outline`) thay vì nút xám `--secondary`.
- **Màn Hóa đơn: bốn segment dùng chung một cấu trúc dòng** (`RuleCard`) — icon 34px, tên + phụ đề,
  số tiền + trạng thái, nút sửa/công tắc/xóa, phần mở thêm nằm dưới. Trước đó Phải trả là một layout,
  Khoản vay và Thẻ là layout khác (`fin-rule--col` + nút xóa `position: absolute` đè lên góc thẻ).
- **Sáu trạng thái phân biệt bằng vạch màu bên trái** (quá hạn đỏ · hôm nay vàng · sắp tới tím · đã trả
  xanh · tắt/kết thúc xám) thay vì chỉ đổi màu chữ. Màu không đứng một mình, luôn kèm chữ.
- **Danh sách hóa đơn sắp theo ngày trong tháng**, không theo mức khẩn: vị trí một hóa đơn không đổi từ
  ngày này sang ngày khác nên không bấm nhầm dòng bên cạnh.
- **Trả trước hạn được.** Nút Thanh toán có mặt từ đầu kỳ thay vì chỉ hiện khi `d <= 0`.
- **Khoản vay hiện đủ thông tin handoff:** thanh tiến độ kỳ, ngày trả hằng tháng, tách lãi/gốc kỳ tới,
  dư nợ gốc, và với loại chỉ-trả-lãi thì có dải cảnh báo ngày tất toán gốc.

- **Đầu form: tab Chi/Thu/Để dành sang trái, nút Lưu sang phải, bỏ dòng "Một khoản mới"** (cả trang đã
  tên "Ghi một khoản"). `.fin-seg` bỏ `margin-left: auto` — đó là thứ đẩy tab sang phải khi còn dòng chữ.

### Đã thử rồi bỏ — đừng làm lại
- **Cho shortcut tự ghi bằng `recent_amounts[0]` khi chưa gõ số.** Nghe như biến 3 động tác thành 1,
  thực tế là **bước lùi**: shortcut không còn "arm" nữa nên mất hai thứ của thiết kế cũ đang được dùng
  thật — ô nhập để ghi một mức tiền **khác** lần trước, và **danh sách các mức đã lưu** (`recent_amounts`,
  tối đa 3) mà bấm mức nào ghi mức đó. Arm biến 1 cú bấm thành 2 nhưng giữ nguyên mọi lựa chọn.
  Đã ghi cảnh báo ngay trên `recordShortcut`.
- **`ALTER TABLE finance_shortcuts ADD COLUMN default_amount`.** Viết migration xong rồi xoá: bảng đã có
  `recent_amounts` mang đủ thông tin, và kể cả có cột đó thì vẫn dính đúng bước lùi ở trên.

- **Màn Hóa đơn đồng bộ khung với bốn màn kia.** Nó đang bị `max-width: 900px` nên trên màn rộng thì
  nội dung dồn về trái còn nửa phải bỏ trống, trong khi Tổng quan/Giao dịch/Nhập nhanh/Danh mục đều
  tràn hết vùng nội dung — bỏ cap. Kèm theo: thanh tab về 12px + bóng nhẹ như `.fin-list__controls`
  (đang là 16px + bóng đậm), dòng hóa đơn về 8px không bóng như `.fin-txrow`/`.fin-category-card`
  (đang là 16px + bóng riêng cho từng dòng), empty state giống `.fin-list-empty`, và các khối mở trong
  dòng không bo to hơn dòng chứa nó. Thang khung đã ghi thành bảng trong `DESIGN_FINANCE.md` §9.
- **Số đếm trên tab** (`Phải trả 2`) chuyển sang `hint` nên hiển thị xám nhạt như tab Danh mục/Schema,
  thay vì dính liền vào nhãn.

- **Icon riêng cho từng hóa đơn** (`finance_bills.icon`, migration
  `data/migration_v6.5.0_finance_bill_icon.sql` — user tự chạy trên hosted). Trước đó icon suy từ nhóm,
  nên ba đồng hồ điện + tiền nước + internet + tiền thuê nhà đều là "Nhà ở & Hóa đơn" → **cùng một icon
  cái nhà**, quét danh sách không phân biệt được dòng nào là dòng nào. Giờ chọn trong 32 icon, bỏ chọn
  thì về icon của nhóm. **Màu icon vẫn theo nhóm**, không cho chọn riêng — để donut, danh sách và biểu
  đồ dùng chung một bảng màu. 20 mẫu hóa đơn điền sẵn icon tương ứng.
- **Nhân bản hóa đơn.** Nút copy trên mỗi dòng chép **quy tắc** sang form thêm ở đầu màn: tên (+ "(bản
  sao)"), nhà cung cấp, mã khách hàng, danh mục, kiểu/số tiền, ngày trả, số kỳ, ghi chú. **Không chép
  lịch sử** — các kỳ đã ghi là giao dịch mang `bill_id` của hóa đơn cũ nên chúng ở nguyên đó; tiến độ
  trả góp, kỳ đã bỏ và mốc kết thúc đều về mặc định. Bản sao **chưa ghi xuống DB** cho tới khi bấm Tạo
  hóa đơn, nên bấm nhầm không để lại rác. Dùng cho ca "ba đồng hồ điện": cùng nhà cung cấp, khác mã.
- **Bỏ được một mức tiền đã lưu của shortcut.** `recent_amounts` là danh sách MRU cắt còn 3, nên một số
  gõ nhầm (vd `123.123.123.123`) nằm lại tới khi ghi đủ 3 mức khác mới bị đẩy ra. Giờ mỗi chip có nút ×.

### Removed
- **115 rule CSS chết trong `finance.css` + `finance-handoff.css`** (65 class không còn JSX nào dùng):
  accordion danh mục cũ `fin-catgroup*`, editor dạng modal `fin-modal*`/`fin-sub-editor*`, bảng schema
  `fin-schema__*`, `fin-income-tile*`, `fin-ask__*`, `fin-level__*`… — tàn dư của các bản UI trước.
  Xoá bằng cách đối chiếu từng class với toàn bộ `src/**/*.jsx`, có chừa các class ghép động
  (`fin-rule__state--${tone}`, `fin-txrow__amt--${type}`, `fin-detail__amount--${type}`).

### Fixed
- **Đổi icon hóa đơn nhưng giao dịch của nó vẫn giữ icon cũ.** `ListScreen` lấy icon từ
  `catInfo(tx.category_id)`, không biết `finance_bills.icon`. Giờ giao dịch có `bill_id` sẽ tra icon
  của hóa đơn và ưu tiên dùng nó; hóa đơn bị xóa hoặc không đặt icon thì về icon nhóm như cũ. Suy lúc
  render, không sao chép icon xuống từng giao dịch.
- **Xóa hóa đơn đã có giao dịch: thất bại trong im lặng.** FK là
  `bill_id … ON DELETE RESTRICT` nên Postgres chặn (`23503`), `deleteRow` nuốt lỗi trả `false`, mà nút
  xóa lại không kiểm kết quả — bấm Xóa xong không có gì xảy ra và không có thông báo. Tệ hơn: hộp xác
  nhận đang hứa "N giao dịch vẫn được giữ lại", tức là hứa một hành vi mà DB đang cấm. Trước mắt đã
  thêm toast nói đúng lý do và lối thoát; **cách sửa thật cần migration** (xem TODO bên dưới).
- **Biểu đồ "Lịch sử các kỳ" vỡ khi hóa đơn mới có 1 kỳ.** Cột dùng `flex: 1` nên một kỳ duy nhất kéo
  rộng hết panel, và thanh cao `amount/max*72 = 72px` cộng nhãn ~14px vượt khung `height: 70px` nên nó
  **tràn ngược lên đè dòng tiêu đề**. Kẹp bề ngang cột (`flex: 0 1 44px`), hạ trần thanh còn 52px,
  khung đổi sang `min-height` + `overflow: hidden`.
- **Ô nhập tiền ở màn Hóa đơn không có dấu ngăn cách nghìn** — gõ `345345345345` phải tự đếm số 0.
  Bảy ô tiền (số tiền hóa đơn · khoản thu · gốc vay · gốc cho vay · hạn mức thẻ · phí thường niên ·
  phí rút tiền mặt) và ô "Số tiền đã trả" trong khối ghi kỳ giờ dùng `groupDigits` như màn Nhập nhanh:
  hiển thị `345.345.345.345`, lưu xuống vẫn là số nguyên.
- **"Mở form đầy đủ" từ shortcut không điền tiêu đề.** `openShortcutInForm` đặt nhóm, danh mục con,
  mức cần thiết, nguồn tiền và số tiền — nhưng bỏ sót `note`. Đường ghi nhanh thì luôn ghi
  `note: shortcut.name`, nên cùng một shortcut ra hai loại giao dịch: bấm nhanh thì có tên, mở form
  thì trống tên.
- **Bấm nhầm "Bỏ kỳ này" là cửa một chiều.** RPC `finance_skip_bill_period` chỉ THÊM kỳ vào
  `skipped_periods`, không bao giờ gỡ; đường gỡ duy nhất trong DB là `finance_pay_bill` — mà nút Thanh
  toán lại bị ẩn đúng khi kỳ đã bị bỏ (`actionable = enabled && !paid && !skipped`). Bấm nhầm là kẹt
  tới tháng sau. Thêm nút **"Bỏ đánh dấu · trả lại kỳ này"** trên dòng đã bỏ kỳ; `skipped_periods` là
  cột own-row RLS nên gỡ bằng UPDATE thẳng, không cần RPC mới và không cần migration.
- **Biểu đồ "Lịch sử các kỳ" của hóa đơn vẽ sai.** `.fin-bill-chart__col` tự tô nền tím và không có
  rule nào cho `<i>` bên trong — mà `<i>` mới là thứ mang `style={{height}}`. Kết quả: mấy khối tím
  đặc bằng nhau, chữ tháng nằm trên nền tím, chiều cao cột vô nghĩa. Giờ cột là flex-column, `<i>` là
  thanh bar thật.
- **Handoff Inbox với `kind` lạ làm trắng màn Hóa đơn.** Payload đọc từ `sessionStorage` được
  `setRecurringSeg` nhận thẳng, segment không hợp lệ thì `SEGMENTS.find(...)` trả `undefined` rồi
  `segMeta.addLabel` ném TypeError. Giờ kiểm giá trị trước khi set.
- **Hóa đơn ngày 31 đếm ngược sai ở tháng ngắn.** `new Date(y, m, 31)` trong tháng 2 tràn sang 03/03 →
  màn Hóa đơn báo "còn 21 ngày" trong khi đúng ra là 18 ngày tới 28/02. `dueDateInMonth` kẹp về ngày
  cuối tháng; `daysUntilDue` dùng nó. Cả hai là pure function, đã có self-check trong
  `src/__tests__/financeLogic.test.js`.
- **Ô "Số tiền" tràn ra ngoài thẻ.** Input `42px` có min-content rất rộng, mà grid item mặc định
  `min-width: auto` → ô tràn khỏi card, thấy rõ khi nó được focus. Thêm `min-width: 0` cho
  `.fin-amount-field > div:nth-child(2)`: chặn ở **cả hai tầng**, không chỉ ở input.
- **Convert Inbox không khớp từ điển thì im lặng thành khoản "Ăn uống".** `matchCategory` trả `null` khi
  text không khớp luật nào trong `NL_DICT` (17 luật regex), và form giữ mặc định `categoryId = 'food'` →
  "mua ổ cứng 2tr" từ Inbox thành khoản Ăn uống, sai mà không có dấu hiệu nào để nhận ra. Giờ rơi về
  `other` › `other.unclassified` ("Khác › Chưa phân loại") — nhóm này đã có sẵn trong
  `finance-categories.json`, không cần thêm gì.
- **Finance · "Ghim thành shortcut" im lặng không làm gì.** `pinCurrentShortcut` có `if (type !== 'expense')
  return;` — bấm ở tab Thu / Để dành thì không toast, không lỗi, không gì cả. Giờ báo rõ
  "Shortcut chỉ dùng cho khoản Chi".
- **Shortcut ghim ra tên vô nghĩa.** Tên tự sinh từ danh mục con, chưa chọn danh mục con thì ra **tên
  nhóm** ("Ăn uống"). Giờ lấy từ ô **Tiêu đề** bạn vừa gõ (fallback về danh mục con → nhóm) — không cần
  thêm UI đặt tên nào, vì Tiêu đề vốn đã ở đầu form.
- **Không xoá được 4 shortcut mặc định.** Nút xoá có điều kiện `!shortcut.seed`, mà `shortcutSeed` là
  JSON trong `finance-categories.json` chứ không phải row DB → không có gì để `DELETE`. Giờ nút của seed
  là **ẩn** (lưu key `category:sub` vào localStorage — vài cái key, không phải data, và là lựa chọn của
  từng máy). Kèm nút **"Hiện lại N shortcut mặc định"** ở cuối panel: ẩn mà không hiện lại được thì đó là
  cửa một chiều.

### Removed
- **Bỏ nút "Ghim thành shortcut" trùng lặp trong khối "Thông tin thêm".** Panel Shortcut đã có
  "Tạo shortcut từ form" và nó **luôn hiện**; bản trong "Thông tin thêm" nằm sau một khối đang đóng nên
  chỉ góp phần làm user tưởng tính năng không tồn tại.
- **Bỏ ô "Smart" (gõ câu tự nhiên) khỏi form thêm khoản.** Sau khi `Tiêu đề` + `Số tiền` lên đầu form,
  ô Smart bắt user gõ một câu rồi bấm "Hiểu là" **để đổ vào đúng hai ô nằm ngay bên dưới nó** — thêm một
  bước cho việc gõ thẳng còn nhanh hơn. Xoá `nl`/`nlGuess`/`applyNl` + CSS `.fin-smart-input`,
  `.fin-smart-result`.
  - **Logic đọc câu tự nhiên KHÔNG bị xoá**, chỉ dồn về chỗ duy nhất nó có giá trị: **handoff từ Inbox**.
    Text đó không do user gõ trong form nên đoán hộ mới đáng — giờ parse thẳng vào Tiêu đề + Số tiền +
    nhóm (`stripAmountWords` + `parseCurrencyInput` + `matchCategory`), không qua ô trung gian nào.
    `handoff.amount` (số Inbox đã chốt) được tin trước, không có thì mới đoán từ câu.

### Changed
- **Finance · form thêm khoản: "Ghi chú" thành "Tiêu đề" và lên đầu form, cùng nút Lưu.** Trước đây nó
  nằm gần cuối form dưới nhãn `Ghi chú · Tùy chọn` nên gần như không ai điền → dòng trong danh sách rơi
  về fallback là tên nhóm ([ListScreen:145](src/components/finance/ListScreen.jsx#L145)
  `tx.note || subLabel || catLabel`) và 20 khoản "Ăn uống" trông y hệt nhau. Đổi nhãn thôi không đủ: nó
  phải nằm ở chỗ user thấy **trước khi** bấm Lưu. Giờ đầu form là một khối gọn: `Tiêu đề` + `Số tiền`
  một hàng, dưới là nút bước tiền + `Lưu` / `Lưu & nhập tiếp`. Nhãn đổi đồng bộ ở ListScreen,
  AnalyzeScreen, CatsScreen và header CSV.
  - Đánh đổi: form dài, chọn nhóm xong phải cuộn lên mới thấy nút Lưu. Bù lại `Enter` vẫn lưu được.
- **Ô nhập tiền có dấu phân cách nghìn:** `groupDigits()` format lúc hiển thị (`45000` → `45.000`) trong
  khi state vẫn là chuỗi digit thuần, nên `parseCurrencyInput` không phải biết gì về dấu `.`. Áp cho cả
  ô số tiền chính, ô nhập nhanh của shortcut, ô đơn giá từng món và ô trả hoá đơn. **`pattern` của mấy ô
  đó phải đổi sang `[0-9.]*`** — `pattern` là constraint validation thật, để `[0-9]*` là submit bị chặn
  ở giá trị `45.000`.

### Fixed
- **"50 nghìn" chỉ đúng nhờ ăn may, và làm bẩn tiêu đề.** `parseCurrencyInput` chỉ hiểu `k`/`m`; "50
  nghìn" ra 50.000 nhờ heuristic auto-k (`val < 10000` → ×1000) — **tắt auto-k trong Cài đặt là nó lưu
  50 đồng**. Giờ có bảng `MAGNITUDE` tường minh (`k/nghìn/ngàn` = ×1000, `m/triệu/tr/củ` = ×1e6).
  Cùng bảng đó dùng cho `stripAmountWords()`, nên "xăng 50 nghìn" ra tiêu đề `xăng` chứ không phải
  `xăng nghìn` (chữ "nghìn" trước đây không bị bóc — mà đó là đúng ví dụ trong placeholder của ô Smart).
  - Lookahead `(?![\p{L}])` là phần không được bỏ: thiếu nó thì "2 cuốn sách" → `ốn sách` (khớp `cu`) và
    "1 trứng" → `ứng` (khớp `tr`). `\b` không cứu được vì chữ Việt có dấu không phải `\w`.
  - `currencyInput.test.js` stub `localStorage` để test được cả trạng thái **tắt** auto-k — chỗ bug thật.

### Added
- **Vault backup / restore (Milestone 4 bước 1):** nút `Export backup` / `Restore from backup` ở **màn
  hình khoá**, không ở header đã unlock — đây đúng là lúc cần khôi phục (máy mới → màn setup), và export
  không cần key nên không có lý do phải vào trong mới sao lưu được.
  - **Export chạy được khi Vault ĐANG KHOÁ:** nó chỉ copy `encrypted_payload` + `encryption_nonce` +
    `encryption_version` + `vault_config`. File backup **không phải plaintext** — ai lấy được vẫn cần
    passphrase gốc. Có `format` + `version` để restore từ chối shape lạ thay vì đoán.
  - **Restore CHẶN khi `backup.userId !== userId`.** AAD gắn cả wrapped key (`vault-key|v1|userId`) lẫn
    từng item (`vault-item|v1|userId|itemId`) vào user id, nên khôi phục sang account khác thì file mở
    ra bình thường mà **không giải mã được gì**. Phát hiện sau khi đã ghi chính là "recovery giả" mà
    RULES cấm → phải chặn trước khi ghi.
  - **Restore CHỈ chạy vào Vault trống**, không xoá gì → không có đường mất data, nên không cần dialog
    "bạn có chắc". Cùng pattern migration v6.2 đã dùng. Ghi đè vault đang có item là nhu cầu khác, hiếm
    hơn, để làm riêng khi cần.
  - **Restore xong thì khoá Vault lại:** key trong memory là của config CŨ. Bắt unlock lại bằng
    passphrase của bản backup cũng chính là bước tự kiểm chứng backup dùng được.
  - Không khôi phục `created_at`/`updated_at` (DB tự quản, grant least-privilege không cho ghi). Mốc
    thời gian thật nằm trong `log` bên trong payload nên không mất.
  - 4 assertion mới trong `vaultHookContract.test.js` khoá cả 4 bất biến trên.
- **Logo riêng cho từng item, lưu mã hoá trong payload:** Edit → `Choose a logo` → ảnh được **vẽ lại
  qua canvas thành PNG 48×48** rồi lưu dạng data URI trong encrypted payload. Vẽ lại nghĩa là không giữ
  một byte nào của file gốc, nên script trong SVG / EXIF / payload lạ bay hết — **bước thu nhỏ đồng thời
  là bước diệt trùng**, và vì thế tuyệt đối không lưu bytes gốc.
  - Cố ý **KHÔNG** dùng Supabase Storage hay Google Drive: URL công khai ở hai chỗ đó là tự khai user có
    tài khoản dịch vụ nào, phá mô hình threat của Vault. Đổi lại phải chịu base64 hai lần — đáng.
  - Cap **16 KB** đặt ở `cleanItem` (chỗ duy nhất mọi đường ghi đều đi qua), không chỉ ở UI. Payload
    phình là mỗi lần mở vault phải tải + giải mã lại: 50 item × ~4 KB = 200 KB/lần unlock, tức ~0.8%
    quota egress free — chi phí thật là **0.1–0.3s tốc độ load**, không phải quota.
  - `AccountAvatar` còn đúng 2 tầng: logo đã lưu → plate màu + chữ cái. **Không tầng nào gọi mạng.**

### Changed
- **Sắp xếp field: 3 icon → 1 grip.** Handle + 2 nút mũi tên ăn gần hết cột nhãn. Giờ chỉ còn một grip
  (`DotsSixVertical`) rộng 18px, là `<button>` nên tab tới được và **↑ / ↓ khi đang focus cũng đổi vị
  trí** — bỏ 2 nút mà không mất đường dùng bàn phím. Grip mờ khi nghỉ, rõ khi trỏ vào dòng. Xoá luôn
  `.acc-act--icon` (chỉ 2 nút cũ dùng, và nó phải `!important` để đè `.acc-act`).

### Fixed
- **Sheet mã dự phòng không có đường xoá:** nút ✕ ở dòng auth `Single-use codes` chỉ bỏ **phương thức**,
  còn section vẫn hiện vì `showCodes` thấy `codes.length > 0` — nên 10 mã do template `Platform account`
  cũ tự sinh không cách nào bỏ được, nằm lẫn với mã thật của provider. Thêm nút **Clear sheet** (chỉ ở
  chế độ Edit, chỉ khi còn mã) đặt cạnh Regenerate.

### Changed
- **Dọn 3 cảnh báo `react-hooks/exhaustive-deps` (36 → 33 warning, 0 error), không đổi hành vi:**
  `AuthContext` đưa `fetchProfile` vào deps (nó là `useCallback` deps rỗng nên identity không đổi);
  `useXpStore` tách `const userId = user?.id` như `useFocusTimer` đã làm — để `user` vào deps là load
  lại toàn bộ `xp_logs` mỗi lần Supabase refresh token phát ra object user mới; `SlashCommand`
  destructure `{ items, command }` ngoài hook thay vì để dep dạng `props.items`.
- **Dropdown chọn item để link hiện thêm subtitle:** trước chỉ `code · title`, nên nhiều tài khoản cùng
  một dịch vụ (5 tài khoản Google) ra mấy dòng giống hệt nhau và không chọn được — buộc user phải nhồi
  email vào title. Giờ là `ACC · Google · abc@gmail.com` qua `itemSubtitle()` đã có sẵn, nên title để
  gọn được. `itemSubtitle` chỉ đọc `SUBTITLE_LABELS` (Primary email, Username, Emails, Email, SSID,
  Service, Full name, Host, Product) nên không có đường lôi giá trị secret vào dropdown.

### Removed
- **Xoá hẳn cơ chế lấy favicon trực tiếp: Vault không còn gọi mạng ra ngoài.** Bỏ `faviconCandidates`,
  `itemUrl`, nút `Logos`, state `useFavicon` và toàn bộ đường truyền prop của nó. Lý do:
  - Mỗi lần mở vault là **N request tới N domain** → chính các domain đó biết IP này vừa mở một vault có
    tài khoản của họ. Nút toggle chỉ **trì hoãn** chuyện đó, không loại bỏ nó, và nó reset mỗi lần reload
    nên thực tế user tưởng tính năng không hoạt động.
  - Chỉ đoán được 2 đường `/apple-touch-icon.png` và `/favicon.ico` → đa số site 404, tức gọi mạng mà
    phần lớn không ra kết quả.
  - Item không có field URL (thẻ ngân hàng, giấy tờ) thì **không bao giờ** có logo.
  Logo lưu trong payload xử được cả ba. **Không dựng lại favicon aggregator** — đã ghi lý do vào
  `AccountAvatar.jsx`, `DESIGN.md` và `docs/FEATURES.md`.
- **Dọn pass đồng bộ key template:** pass ghi lại `tpl` một-lần-mỗi-unlock (v6.3.0) đã chạy xong trên
  production nên đã xoá cùng cờ transient `staleTpl` trong `fetchAll`. **Giữ lại một dòng shim** alias
  `login` → `account` trong `cleanItem`: nó là thứ duy nhất chặn trường hợp sót một item lưu key cũ —
  mất nó thì item đó rơi về kicker `Item · ···` và biến khỏi chip filter. Giá bằng 0, không dọn tiếp.

## v6.3.0 — 2026-08-11
> **Vault UX + gộp template, KHÔNG đổi schema.** Không có migration SQL nào trong bản này: mọi thay đổi
> nằm ở client và ở nội dung encrypted payload. Deploy frontend là đủ.

### Changed
- **Gộp `Website login` + `Platform account` thành một loại `Account`, template Vault còn 9:** hai
  template cũ cùng một hình dạng dữ liệu (url + username + password), chỉ khác số field điền sẵn, nên
  tách ra chỉ làm chip filter mất ý nghĩa (item chia nhóm theo "lúc tạo bấm cái nào") và sinh sẵn 10
  backup code rác cho item không dùng tới. Loại còn lại giữ key `account`, nhãn `Account · ACC`, field
  thu về bộ gọn 4 field và bỏ `codes: 10` — **không ảnh hưởng item đã tạo**, template chỉ điền sẵn lúc
  `createItem`.
- **Item cũ lưu `tpl: 'login'` được đồng bộ hai tầng:** alias trong `cleanItem` (chạy cả lúc đọc và
  lúc ghi) làm UI đúng ngay từ lần unlock đầu; thêm một pass ghi lại **một lần mỗi lần unlock** để
  ciphertext cũng mang key mới, dùng `writeItem` nên không sinh dòng History (dọn nội bộ, không phải
  thay đổi do user). Cả pass đó, cờ `staleTpl` và alias đều là **tạm** — xoá khi không còn item nào lưu
  key cũ. Hệ quả một lần: item được ghi lại sẽ có `updated_at` mới, tức "Updated hôm nay"; mốc sửa thật
  vẫn còn trong History vì mỗi dòng log có timestamp riêng.
- **`tpl` nằm trong ciphertext nên KHÔNG có cách migration bằng SQL:** Supabase không có key. Mọi
  migration nội dung Vault buộc phải chạy client-side sau unlock — ghi lại trong `_merge` của
  `account-templates.json` để lần sau không ai đi tìm file `.sql`.

### Added
- **Đổi Type của item ngay trong chế độ Edit:** select ở vị trí kicker. Đổi type KHÔNG thêm/bớt field
  (field thuộc item, template chỉ điền sẵn lúc tạo) nên là thao tác không mất dữ liệu, và có vào
  History qua `diffLog`. Trước đây tạo sai loại thì chỉ còn cách xoá và tạo lại.
- **Sắp xếp thứ tự field trong Vault:** ở chế độ Edit, kéo thả bằng handle bên trái hoặc dùng nút mũi
  tên lên/xuống. Thứ tự nằm trong encrypted payload nên lưu chung với item, không có cột `position`.
  `draggable` chỉ đặt trên handle (không trên cả row) để không cướp thao tác bôi đen text trong input,
  và `dragstart` có `setData` để Firefox chịu start drag.

### Fixed
- **Finance — nhãn "Hôm qua" lệch 1 ngày ở GMT+7:** `dayLabel` trong `ListScreen` tính ngày hôm qua
  bằng `toISOString()` (UTC) nên nhãn rơi vào hôm-trước-hôm-qua; đổi sang `toDateStr()`. Đây là chỗ
  UTC-date cuối cùng còn sót của Milestone 3.
- **Vault — logo dịch vụ không hiện trên production:** `faviconCandidates` giữ nguyên scheme user gõ,
  nên field Website dạng `http://` sinh ảnh `http://…/favicon.ico` → https prod chặn mixed-content im
  lặng (localhost http thì vẫn load, vì thế chỉ hỏng ở prod). Giờ luôn dựng origin bằng `https://`.

## v6.2.0 — 2026-08-09
> **Account Vault chuyển từ schema plaintext sang full-content encryption phía client.** Mỗi item là
> một AES-256-GCM ciphertext; production migration được bàn giao để user tự chạy và chưa được agent
> áp dụng lên hosted Supabase.

### Added
- **Envelope encryption native Web Crypto:** Vault passphrase tối thiểu 12 ký tự → PBKDF2-SHA256
  600.000 vòng → KEK; DEK 256-bit ngẫu nhiên được KEK bọc trong `vault_config`. Raw DEK chỉ tồn tại
  trong memory sau unlock; AES-GCM AAD gắn key theo user/version và item theo user/id/version.
- **Setup / unlock / manual lock:** locked state không query/hiện nội dung item; lock, sign-out,
  đổi user hoặc reload làm mất key và xóa plaintext khỏi React state.
- **CSPRNG password generator** 12–128 ký tự, bảo đảm đủ upper/lower/digit/symbol.
- **Security contracts:** test wrong passphrase, wrong user/item AAD, tamper, nonce, request epoch,
  optimistic concurrency, empty-Vault migration và least-privilege grants.

### Changed
- **Toàn bộ nội dung user nhập được mã hóa:** title, template, favorite, notes, tags, fields,
  sign-in methods, recovery codes, links và history cùng nằm trong một encrypted JSON/item.
- **Schema Vault:** `accounts` chỉ còn owner/id, timestamps, ciphertext, nonce, version;
  `vault_config` giữ KDF metadata + wrapped DEK. Các bảng plaintext `account_fields`,
  `account_auth`, `account_codes`, `account_logs`, `account_tags` bị bỏ khi Vault trống.
- **Tag Vault tách khỏi tag server:** tag item nằm trong ciphertext; `tagged_items` chỉ còn
  collection/task/finance.
- **README hợp nhất:** runbook gốc chứa local, fresh install và production handoff; README phụ trong
  `supabase/` đã được gộp và xóa.
- **Reset script:** chỉ còn table tồn tại ở schema v6.2, thêm `task_tags` và bọc transaction để lỗi
  không để database ở trạng thái reset dở dang.
- **Tài liệu hiện hành được hợp nhất theo vai trò:** PROJECT/ARCHITECTURE/DATABASE/FEATURES/RULES được
  đối chiếu lại với route, hook, browser storage và schema 27 bảng; PLAN/TASKS chỉ giữ roadmap và
  checkbox còn mở, lịch sử hoàn thành chỉ còn trong CHANGELOG.
- **Runbook an toàn hơn:** README nói rõ guest chỉ có Task/Focus, bổ sung `vault_config` vào threat
  model, cấm chạy baseline riêng trên DB v6.x và bỏ hướng dẫn có thể tạo lại bảng Finance legacy.
- **Copy/comment hiện hành:** Landing và onboarding mô tả đúng 7 loại Knowledge, Finance v6,
  phạm vi guest và quyền riêng tư; comment nguồn không còn dẫn tới Habit/Tracker/Dashboard đã xóa.

### Removed
- **Audit snapshot v4.29.1 đã hết hiệu lực:** xóa
  `docs/AUDIT_REPORT_2026-08-01_duplicate_logic.md`; cả 10 phát hiện gốc đã được xử lý từ v4.29.1 và
  phần lớn file/module được báo cáo đã không còn tồn tại.

### Security
- Migration fail-closed nếu `accounts` có bất kỳ row nào, nên giả định “Vault trống” sai không thể
  âm thầm xóa dữ liệu.
- Request cũ không được commit state sau Lock/sign-out/đổi user. Whole-row update/delete dùng
  `updated_at` làm revision; conflict giữa hai tab bị chặn thay vì ghi đè ciphertext mới hơn.
- Thiếu `vault_config` trong khi còn ciphertext là hard error; không được tạo DEK thay thế.
- Quyền `authenticated` bị revoke mặc định rộng rồi chỉ cấp CRUD cho `accounts` và
  SELECT/INSERT cho `vault_config`; favicon ngoài mạng mặc định tắt; input secret mặc định che.

### Known limits
- Chưa có export/restore, đổi passphrase, rotate DEK, inactivity auto-lock, clipboard auto-clear
  hoặc TOTP generator. Không dùng bản này làm bản sao duy nhất của secret quan trọng.

## v6.1.0 — 2026-08-08
> **`/tasks` full-bleed + khối "Đã hoàn thành" tách khung riêng.** Trang bỏ khổ đọc 900px, chiếm trọn
> cả bề ngang lẫn bề dọc body; nút Thêm lên hàng tab; header nhóm hết nhạt; khối đã xong đổi hẳn ngôn
> ngữ sang xanh lá + lọc theo khoảng ngày.

### Added
- **`TasksPage.jsx`** — nút **Thêm** đứng cùng hàng 2 tab Danh sách/Lịch nhưng dạt hẳn mép phải
  (`.tasks-viewbar__add`, `margin-left: auto`). `showForm` nâng lên TasksPage, truyền xuống
  `TaskListSection` bằng prop — đây là state DUY NHẤT được nâng.
- **Lọc "Đã hoàn thành" theo khoảng ngày A→B** — 7 preset tính lùi từ hôm nay (Hôm nay · Hôm qua ·
  7 ngày · 2 tuần · 3 tháng · 6 tháng · 1 năm) + 2 ô Từ/Đến dùng `DatePickerPopover`. Chọn ngày thủ
  công tự kẹp `from <= to`. Kết quả sắp mới nhất trước; khoảng nhiều ngày thì "Xong lúc" kèm cả ngày.
- **Bỏ tích ngay trên hàng đã xong** — bấm vòng tròn ✓ gọi `uncompleteTask` (hàm đã có sẵn trong
  `useUserTasks`, trước v6.1.0 chưa nơi nào gọi). Hover đổi đỏ để báo trước.
- **Vạch `|` ngăn** vòng tròn tick ↔ nội dung (`.task-row-sep`), dùng chung cho cả hàng chưa xong lẫn
  hàng đã xong.

### Changed
- **`tasks.css`** — `.tasks-page` bỏ `max-width: 900px`, `padding` co giãn theo `clamp()`,
  `min-height: 100dvh` (mobile trừ `--topbar-height` + `--bottom-tabs-height`); `.task-list-card`
  `flex: 1` để kéo dài hết chiều dọc. Tab Lịch cũng full-bleed (`--calendar` bỏ `1180px`).
- **Header nhóm** — Hôm nay / Sắp tới trước đây `0.75rem --text-muted` gần như tàng hình; nay cùng cỡ
  `0.85rem/700 --font-display` với Quá hạn, mỗi nhóm một màu vai trò (đỏ / tím / xám / xanh lá) + số
  đếm dạng huy hiệu. Khối Hôm nay luôn có header (trước chỉ hiện khi có task quá hạn).
- **Ô tick vuông → tròn** (`--radius-sm` → `--radius-full`).
- **Tiêu đề task gói trong 1 dòng** (`.task-title-1line`, ellipsis) — trước đây tiêu đề dài đội cao
  cả hàng.
- **Khối "Đã hoàn thành"** — chuyển ra NGOÀI card danh sách thành hộp bo góc riêng viền xanh lá
  (`.task-done-card`). Mỗi hàng: bo góc + viền xanh lá, **bỏ gạch ngang**, "Xong lúc …" thành huy hiệu
  xanh nổi bật, icon 🗑 đổi thành nút chữ **Xóa**.

### Added — vòng 2 (theo góp ý trực tiếp của user)
- **`DatePickerPopover` có `mode="range"`** — CÙNG 1 component, chọn cả khoảng. `value`/`onChange`
  đổi sang `{ from, to }`; cột shortcut đổi từ hướng tương lai (Ngày mai/Tuần sau/8 tuần) sang
  preset nhìn lùi (Hôm nay/Hôm qua/7 ngày/2 tuần/3 tháng/6 tháng/1 năm); ô giờ tự ẩn. Click 1 =
  mốc đầu, click 2 = mốc cuối (click trước mốc đầu thì tự đảo), click 3 = khoảng mới. Ngày ở giữa
  tô `.dp-grid__cell--in-range`. Bộ lọc "Đã hoàn thành" giờ chỉ còn **1 nút mở 1 picker**.
- **Nút Xem chi tiết (con mắt)** trên mỗi hàng task — mở popup Chi tiết. Đổi lại UX: **bấm vào
  thân task = bung mô tả tại chỗ** (v5.0.0 từng bỏ vì 1 click 2 nghĩa; nay hết xung đột).
- **`src/utils/lunarUtils.js` + `src/__tests__/lunarUtils.test.js`** — đổi dương → âm lịch VN
  (thuật toán Hồ Ngọc Đức / Meeus, không thêm thư viện). Test đối chiếu 1/1/2000, Tết 2025, Tết
  2026 + quét 3 năm liên tục kiểm ngày âm tăng đều.
- **`src/data/holidays.json`** — 11 lễ dương + 11 lễ âm (Rule 14). Ô lịch trúng lễ được tô vàng +
  ngôi sao; panel chi tiết ngày hiện huy hiệu **Âm lịch d/m** và **tên ngày lễ**.

### Changed — vòng 2
- **Sửa task ngay trong popup Chi tiết** — nút **Sửa** chuyển nội dung popup sang đúng form edit
  đang dùng ở `TaskListSection`; không đóng popup, không navigate về list và không tạo đường ghi DB
  thứ hai. Bấm Hủy quay lại nội dung chi tiết.
- **Danh sách hoàn thành cập nhật ngay sau khi tick** — `completedList` nhận cùng `completed_at`
  với optimistic update của task; nếu ghi DB lỗi thì rollback cả hai state. Không cần đổi filter để
  task vừa hoàn thành xuất hiện.
- **Nhãn của task lên thẳng hàng với tiêu đề** (`.task-row-line`); tiêu đề co trước, nhãn giữ
  nguyên; dưới 820px mới cho xuống dòng.
- **Nút icon hết mờ** — bỏ `opacity: 0.5–0.6` + `onMouseEnter/Leave` chỉnh opacity bằng JS, thay
  bằng `.task-act-btn` (ô 30px, `weight="bold"`, hover tím/đỏ rõ). Bỏ nốt emoji còn sót
  (`⏰` trong DatePicker, `⏳` trong MonthCalendar).
- **Ô mô tả tự cao theo nội dung** — `field-sizing: content` (native, không JS đo `scrollHeight`).
- **Lịch: ô các ngày bằng nhau** — `grid-auto-rows: 124px` + ô trống bỏ `aspect-ratio: 1`. Trước
  đây ô trống bị ép vuông theo bề rộng cột nên hàng đầu cao gấp 3 hàng khác. Ngày thường hiện tối
  đa **4 chip**; ngày lễ hiện tối đa **3 chip** để dành một dòng cho tên lễ; `+N nữa…` luôn tính
  theo giới hạn thực của ô. Chip xong (xanh) và sắp tới (tím) đứng CHUNG danh sách.
- **Tên ngày lễ hiện ngay trong ô** — nằm trong luồng bố cục dưới task, không đè lên ngày âm; màn
  hẹp cho phép tối đa 3 dòng. Panel chi tiết ngày vẫn giữ huy hiệu tên lễ đầy đủ.
- **Lịch: hôm nay** đổi từ viền cyan sang viền tím + số ngày trong viên tròn tím đặc.
- **Lịch: light mode** — nav button, khung thống kê, panel chi tiết, viền ô, ngày chưa tới, chip
  đều có cặp override `[data-theme="light"]`; trước đây toàn `rgba(255,255,255,…)` nên vô hình.
- **Số đếm ở header nhóm hiện lại** — badge cũ dùng `background: currentColor` + `color` khác nên
  `currentColor` lấy chính màu chữ MỚI → chữ trùng nền, số biến mất. Nay viền + chữ cùng
  `currentColor`, nền trong suốt.
- **Khối Quá hạn hết 2 lớp viền** — bỏ hộp nền đỏ bao ngoài, từng hàng vốn đã có viền + nền đỏ.

### Files Modified
- `src/pages/TasksPage.jsx`, `src/components/TaskListSection.jsx`, `src/components/TaskDetailModal.jsx`,
  `src/components/DatePickerPopover.jsx`, `src/components/MonthCalendar.jsx`, `src/hooks/useUserTasks.js`
- `src/styles/tasks.css`, `src/styles/datepicker.css`, `src/styles/calendar.css`
- `src/utils/lunarUtils.js`, `src/__tests__/lunarUtils.test.js`, `src/__tests__/taskUiContract.test.js`,
  `src/data/holidays.json`
- `DESIGN.md`, `docs/FEATURES.md`, `docs/TASKS.md`, `docs/ARCHITECTURE.md`, `CHANGELOG.md`, `package.json`

## v6.0.0 — 2026-08-08
> **Module chi tiêu (`/finance`) làm lại từ đầu theo thiết kế Nocturne (handoff).** Thay HẲN Finance
> cũ (expenses + subscriptions). Triết lý: **app không tính số dư** (thu vẫn ghi nhưng không bao giờ
> là mẫu số của tỉ lệ nào); **một bảng giao dịch, mọi báo cáo = đếm lại lọc theo `occurred_at`**;
> **app không trả hộ — chỉ nhắc, tới ngày user bấm ghi ra một giao dịch mang FK trỏ về quy tắc**.
> 6 màn trong một **child sidebar** lồng trong app: Tổng quan · Nhập nhanh (phím N) · Giao dịch ·
> Danh mục · Hóa đơn (4 segment: phải trả/sẽ nhận/vay/thẻ) · Phân tích (ngân sách 50/30/20 + thống
> kê 3/6/12 tháng). Giao dịch **liên kết Task** (FK `task_id`) và **Inbox** (2 chiều). Design system
> Nocturne dark-only scoped. MAJOR theo RULES §9 (đổi schema breaking: drop 2 bảng, kiến trúc mới).
>
> ⚠️ **Mất dữ liệu:** migration DROP `expenses` + `subscriptions` + dữ liệu thật (lựa chọn "drop
> sạch, làm lại từ đầu" của user 2026-08-08). Không có nhánh migrate.
>
> 🔜 Hoãn (đã chốt): tự sinh task nhắc từ nghĩa vụ quá hạn/tới hạn/đáo hạn; sửa cấu trúc danh mục từ
> UI; ghi activity_logs khi thanh toán; icon Phosphor (v1 dùng emoji).

### Added
- **`data/migration_v6.0.0_finance.sql`** — user tự chạy trên Supabase. Idempotent. DROP module cũ
  rồi tạo 9 bảng + 1 junction + view:
  - `finance_transactions` — bảng DUY NHẤT. `type` CHECK(expense/income/saving); `excluded` (trả gốc
    vay + trả sao kê thẻ, ngoài mọi tổng chi); `necessity` CHECK(must/need/want); `is_fixed`;
    `source_card_id`/`card_id`; FK `bill_id`+`bill_period` (UNIQUE chặn trả trùng kỳ), `loan_id`,
    `saving_goal_id`+`saving_dir`, `shortcut_id`, **`inbox_item_id`** (→collections), **`task_id`**
    (→user_tasks).
  - `finance_bills` (amount_mode fixed/ask, trả góp term_done/term_total), `finance_loans`
    (kind interest/amort), `finance_cards` (statement_day≠due_day, grace, float), `finance_saving_goals`
    (KHÔNG cột số dư), `finance_deposits`, `finance_income_rules` (received_periods), `finance_shortcuts`
    (KHÔNG cột số tiền), `finance_budgets` (hạn mức đứng — cơ sở 50/30/20).
  - `finance_transaction_tags` + `tagged_items` recreate (bỏ expense/subscription, thêm `kind='finance'`).
- **`src/utils/financeLogic.js`** + test — logic thuần (không import JSON): `periodTotals` (nơi tính
  tổng duy nhất), `comparePeriods` (3 nhánh), `deriveNecessity`, `matchCategory` (NL_DICT 15 luật),
  `budgetBreakdown` (50/30/20), `cardCycle`/`floatInterest` (stoozing), `loanSchedule` (annuity/lãi),
  `fundBalance`/`blendedRate`, `spendingRhythm`, `listPeriodOptions`. 11 self-check `node:assert`.
- **`src/hooks/useFinance.js`** — hook duy nhất sở hữu 9 bảng + action; fetch 1 lần, lọc kỳ
  client-side; helper thanh toán (`payBill`/`receiveIncome`/`payLoanInterest`/`payLoanPrincipal`/
  `payCardStatement`/`moveSaving`). Auth-gated, dual-mode; cờ `autoFetch` cho nơi chỉ ghi.
- **`src/data/finance-categories.json`** — 11 nhóm chi + danh mục con + necessity, 7 nhóm thu, seed shortcut.
- **`src/pages/FinancePage.jsx`** (module shell + child sidebar) + **`src/components/finance/`** (6 màn
  + parts). **`src/styles/finance.css`** — Nocturne dark scoped + animation `riseIn`.

### Changed
- **`src/hooks/useTags.js`** — junction `finance` (finance_transaction_tags) thay expense/subscription.
- **`src/pages/InboxPage.jsx`** — nút Inbox→Giao dịch (handoff `lh_inbox_to_finance` kind `tx`, mang
  `inbox_item_id`) và Inbox→Hóa đơn (kind `out`); bỏ modal chi tiêu cũ + `useExpenses`.
- **`src/pages/IncubatorPage.jsx`** — "Ấp trứng → chi tiêu" dùng `useFinance().addTransaction`.
- **`src/components/SubAlert.jsx`** — nhắc nghĩa vụ sắp tới hạn từ `finance_bills`/`finance_cards`.
- **`src/pages/SettingsPage.jsx`** — nhãn tag `finance` thay expense/subscription.

### Removed
- **`src/hooks/useExpenses.js`, `src/hooks/useSubscriptions.js`, `src/components/CashflowBar.jsx`,
  `src/data/expense-categories.json`** — module chi tiêu cũ.
- Bảng `expenses`, `subscriptions`, `expense_tags`, `subscription_tags` (DROP trong migration).

## v5.2.0 — 2026-08-05
> **Vault (`/accounts`) làm lại từ đầu theo bản thiết kế Keyplate** — một item = mọi thứ về một tài
> khoản: field **theo loại** (10 loại), giá trị nhiều phần (`multi`), **nhiều liên kết** tới item
> khác trong một field (`link`), **phương thức đăng nhập** (9 kiểu, một cái primary), **sheet mã dự
> phòng dùng 1 lần** (dán từ nhà cung cấp), và **lịch sử thay đổi từng field**. Sửa **inline** ngay
> trong pane chi tiết; Lưu tự diff ra log. MINOR theo RULES §9 (làm lại module chưa từng release).
>
> Thay hẳn bản Account Vault Phase A1 của v5.1.0 (chưa từng deploy — schema chưa chạy trên Supabase,
> nên gỡ luôn cho gọn thay vì giữ như một lớp lịch sử chết). Mất so với v5.1.0: trạng thái tài khoản
> (active/rarely/closed), nhắc hạn đăng nhập lại (`required_cycle_days`), gom theo dịch vụ, favicon
> avatar, nhân bản, 20 mẫu dịch vụ VN. Quyết định của user 2026-08-05: bám sát bản thiết kế.
>
> ⚠️ VẪN CHƯA MÃ HOÁ. `account_fields.value` là plaintext trong Supabase; type `password`/`secret`
> chỉ mask trên UI. Banner cảnh báo cố ý không tắt được — chỉ gỡ khi xong envelope encryption.

### Added
- **`data/migration_v5.2.0_vault.sql`** — user tự chạy trên Supabase. Idempotent. 6 bảng:
  - `accounts` — `service_name` (= title), `tpl` (key template, **không CHECK** — template là
    content), `favorite`, `notes`, `updated_at` + trigger tái dùng `update_updated_at()`.
  - `account_fields` — `type` CHECK(10 loại) thay cờ `is_secret` cũ; `multi_values` jsonb (loại
    `multi`); `links` jsonb `[{id,itemId,value}]` (loại `link`, **nhiều link/field**).
  - `account_auth` — phương thức đăng nhập; `state` CHECK(primary/on/off); partial UNIQUE ép
    **đúng ≤1 primary/item** (đổi primary = hạ cũ trước, nâng mới sau).
  - `account_codes` — mã dự phòng dùng 1 lần (`code`, `used`).
  - `account_logs` — lịch sử; **append-only ép bằng RLS** (chỉ có policy SELECT + INSERT, không
    UPDATE/DELETE); `logged_at` (tránh từ khoá `AT`), hook map → `at`.
  - `account_tags` + `tagged_items` (`kind='account'`) — giữ nguyên từ trước.
- **`/accounts` — layout Keyplate:** header (brand + search + New item) · banner chưa-mã-hoá ·
  filter bar (chip TYPES theo template + chip #TAGS, mỗi cell khai `grid-column`/`grid-row` tường
  minh vì nút Clear có điều kiện) · body 2 pane cuộn độc lập. Breakpoint **900px** xử lý hoàn toàn
  bằng CSS (`.acc-body[data-screen]`), React chỉ giữ `selectedId` + `screen` — **không** hook đo bề
  rộng, **không** resize listener.
- **Pane chi tiết — 9 khối theo thứ tự đặc tả:** tiêu đề (kicker `<template> · <CODE>`) → card
  preview (chỉ item card, số thẻ mask tới khi reveal) → fields → add-custom-field (chỉ sửa) →
  sign-in methods → single-use codes + paste import (chỉ sửa) → notes → history → footer meta.
- **Sửa inline:** "Edit" clone item vào draft cục bộ, mọi thao tác sửa draft, "Save changes" đẩy
  draft lên. `diffLog` chạy **trong hook** (`useAccounts.saveItem`) — không tồn tại đường lưu mà
  không ghi log. Mask secret trong log = `•` × min(len,24), **không bao giờ ghi giá trị thật**.
- **`src/utils/vaultLogic.js`** (thuần, không React) + **`src/__tests__/vaultLogic.test.js`**:
  `TYPES`/`TYPE_HINT`, `isSecretType`, `maskValue`, `scorePassword`, `parseCodes` (giữ khoảng trắng
  trong mã kiểu Google `1234 5678`), `codeSheet` (dùng `crypto.getRandomValues`), `linkableValues`
  (secret không bao giờ được chào làm giá trị link), `matchesQuery` (secret loại khỏi tìm kiếm),
  `itemSubtitle`, `diffLog`, `formatStamp`/`relativeUpdated`. Đã wire vào `npm test`.
- **`src/data/account-templates.json`** — 10 template Keyplate (LGN/ACC/CRD/IDN/NTE/API/WIF/DBS/SRV/
  LIC) + 9 `authKinds` + `filterIcons`. Chữ giữ **tiếng Anh** đúng bản thiết kế.
- **Bộ token Keyplate riêng scope trong `.acc-vault`** (`accounts.css`): #7c5cff, Plus Jakarta Sans,
  radius 18px, `--lift-*`, đủ bộ dark (mặc định) + light override. Không rò biến ra phần còn lại app.
- **`src/components/AccountAvatar.jsx` — logo dịch vụ ở dòng danh sách** (lệch handoff có chủ ý:
  prototype để mã 3 chữ ở ô này, 20 item cùng template thành y hệt nhau, không quét được bằng mắt).
  2 tầng: favicon của chính dịch vụ (`/apple-touch-icon.png` → `/favicon.ico`) → plate màu + chữ
  cái (`avatarHue` trả HUE, CSS chọn lightness theo theme). URL suy từ field `type='url'` đầu tiên,
  **không thêm cột**. **Không lưu ảnh** — CORS chặn đọc byte ảnh cross-origin nên client không cache
  được favicon; hotlink lúc render là đường duy nhất không cần route server.
  **Cố ý KHÔNG dùng dịch vụ favicon bên thứ ba** — gửi cả danh sách domain mình có tài khoản cho một
  bên là tự khai mình dùng dịch vụ nào (test khoá lại điều này). Nút **Logos** ở header tắt hẳn
  (`vl_acc_favicon`). Mã 3 chữ giữ lại thành badge `.acc-row__code`.
- **`normalizeUrl`/`urlHost`/`itemUrl`/`faviconCandidates`/`avatarHue`/`avatarLetter`** vào
  `vaultLogic.js` + test. `normalizeUrl` chặn `javascript:`/`data:`/`file:` — chuỗi này đi thẳng vào
  `href` của field `url` VÀ dùng để dựng origin favicon, nên lọc scheme ở tầng util.

### Changed
- **UX của luồng tạo item** (5 chỗ user báo, 2026-08-05):
  - Danh sách sắp theo **`updated_at` giảm dần** thay vì tên dịch vụ → item vừa tạo/vừa sửa nằm đầu.
    Đây cũng là lý do mỗi dòng có cột thời gian bên phải; tìm theo tên thì dùng search/chip.
  - Dialog template **ở nguyên trong lúc tạo**, card được bấm hiện "Creating…", card khác disable
    (chặn double-click sinh 2 item). Trước đây dialog đóng ngay rồi im lặng vài giây → tưởng lỗi.
  - Tạo xong **vào thẳng chế độ sửa** (`autoEdit`) và **chọn sẵn tiêu đề tạm** để gõ đè, thay vì
    phải tự đi tìm item rồi bấm Edit.
  - `createItem` bỏ 4 round-trip vô ích: `replaceChildren(..., { fresh: true })` bỏ 3 lệnh DELETE
    trên row vừa INSERT, `appendLogs(..., { touch: false })` bỏ lệnh chạm `updated_at` dư.
  - **Chỗ add tag**: thay `TagPicker` dùng chung bằng `TagEditor` — hàng chip bật/tắt liệt kê toàn
    bộ tag hệ thống + ô tạo tag mới, dùng `.acc-chip` sẵn có. `TagPicker` render trigger là chữ
    "+ Tag" 11px `opacity .7` không viền và **style toàn bộ inline** nên CSS vault đè không được →
    trên nền vault gần như vô hình, đó là lý do "không có chỗ add tag". (`TagPicker` vẫn dùng ở
    FinancePage + TaskListSection, không thành file chết.) Hàng **Tags** ở filter bar giữ nguyên
    chỉ-tag-đang-dùng nhưng đổi message thành câu chỉ đường thay vì "No tags yet".
- **`AccountDetail.jsx`** viết lại: view + edit + 9 khối, props-driven, không gọi supabase. Dùng
  `<select>` native (style bằng token vault) thay CustomSelect để giữ fidelity — ghi rõ ngoại lệ
  RULES §4 trong file. Password generator render nhưng **disable** tới khi có mã hoá.
- **`useAccounts.js`** viết lại: fetch 6 bảng (5 query) ghép thành shape đặc tả; `saveItem`/
  `createItem`/`deleteItem`/`toggleFavorite`/`setAuthState`/`setCodeUsed`. Không guest mode.
- **`AccountsPage.jsx`** viết lại. **`App.jsx`** — `ROUTE_META['/accounts']` cập nhật mô tả.
- **`index.html`** — Plus Jakarta Sans thêm weight 400 (Keyplate cần cho body + chip).
- **`DESIGN.md`** — mục `.acc-*` viết lại (ngoại lệ token có chủ ý). **`DESIGN_ACCOUNT_VAULT.md`**
  làm gọn: bỏ phần thiết kế Phase A cũ (lỗi thời), giữ phần envelope encryption (việc tương lai).

### Removed
- `data/migration_v5.1.0_accounts.sql`, `src/components/AccountForm.jsx`,
  `src/components/AccountAvatar.jsx`, `src/utils/accountLinks.js`,
  `src/__tests__/accountLinks.test.js` — thuộc bản v5.1.0 chưa release, bị thay hoàn toàn.
- 8 cột không còn dùng trong thiết kế mới (chưa từng lên Supabase nên chỉ là gỡ khỏi file SQL).

### Files Added
- `data/migration_v5.2.0_vault.sql`, `src/utils/vaultLogic.js`, `src/__tests__/vaultLogic.test.js`
- `src/components/AccountAvatar.jsx`

### Files Modified
- `src/pages/AccountsPage.jsx`, `src/components/AccountDetail.jsx`, `src/hooks/useAccounts.js`,
  `src/styles/accounts.css`, `src/data/account-templates.json`, `src/App.jsx`, `index.html`
- `package.json` (5.2.0 + test script), `DESIGN.md`, `docs/DATABASE.md`, `docs/ARCHITECTURE.md`,
  `docs/FEATURES.md`, `docs/TASKS.md`, `docs/PLAN.md`, `docs/DESIGN_ACCOUNT_VAULT.md`

## v5.0.0 — 2026-08-02
> **BREAKING (DB).** Dựng lại bảng `activity_logs` thành **lịch sử thay đổi + ghi chú cá nhân của
> từng Task**, kèm Task Detail Modal mới — chỗ đọc lịch sử đó. Đồng thời **gỡ hẳn Life Log**:
> heatmap chỉ COUNT số dòng chứ không đọc nội dung, nên nó là người dùng duy nhất của các dòng
> "sự kiện rời rạc"; gỡ nó thì 12 điểm ghi log rải khắp app cũng thành vô dụng và bị xoá theo.
> MAJOR theo RULES §9 (database schema breaking change).

### Added
- **`data/migration_v5.0.0_activity_logs_v2.sql`** — user tự chạy trên Supabase. 2 phần:
  - Phần 1 (an toàn, idempotent): `user_tasks.updated_at` + trigger `user_tasks_updated_at` tái dùng
    hàm chung `update_updated_at()` có sẵn. Task cũ backfill `updated_at = created_at` (không để
    `DEFAULT NOW()` ngay từ đầu — sẽ gán dấu thời gian sai cho mọi task cũ).
  - Phần 2 (**BREAKING, chỉ chạy 1 lần**): `DROP` + `CREATE` `activity_logs` schema v2 —
    `task_id` FK → `user_tasks` ON DELETE CASCADE (mọi dòng đều gắn task), `action`, `field`,
    `old_value`, `new_value`, `note`. Bỏ `label`/`amount`/`meta`. 1 index cho truy vấn đọc duy nhất,
    4 RLS policy, GRANT tường minh + `GRANT UPDATE (note)` cấp cột.
- **Trang chủ `/` viết lại** (`src/pages/LandingPage.jsx` + `src/styles/landing.css` mới) — thay
  landing marketing cũ (923 dòng JSX qua 7 section + 822 dòng CSS) quảng cáo sản phẩm "Thử Thách
  Vượt Lười 21 ngày" không còn tồn tại, kèm testimonial bịa và bảng giá cho app không bán. Bản mới
  làm đúng 2 việc: cửa đăng nhập (`AuthModal` + nút đổi theme riêng, vì `Navbar` tự ẩn ở `/` khi
  chưa đăng nhập) và bản đồ 6 module có thật (Inbox, Nhiệm Vụ, Knowledge, Finance, Incubator,
  Focus) với mô tả đúng tính năng hiện tại. **Net −1.545 dòng.** Cố ý không liệt kê Habit / Lộ
  Trình / Quiz / BXH — đang chờ gỡ ở đợt 3-4.
- **Task Detail Modal** (`src/components/TaskDetailModal.jsx` + `src/styles/task-detail.css`) —
  chỉ đọc field + 2 tab: **🕘 Hoạt động** (lịch sử đổi field kiểu Jira, mỗi dòng 1 field với giá trị
  cũ → mới, nhóm theo ngày, xoá được từng dòng) và **📝 Ghi chú** (ghi chú cá nhân theo thời gian,
  thêm/sửa/xoá). Dựng trên `GenericModal`, tab tái dùng `.tasks-viewbar__tab`, bottom-sheet ≤520px.
- **`src/utils/taskFields.js`** — logic thuần dùng chung cho cả phía ghi lẫn phía đọc: `ACTIONS`,
  `TASK_FIELD_LABELS`, `diffTaskFields()`, `formatTaskFieldValue()`, `describeActivity()`,
  `describeRecurrence()`. Kèm `src/__tests__/taskFields.test.js` (`npm test`).
- **Log mọi thay đổi của task** qua 5 cửa ghi (không phải 1): `addTask`/`spawnRecurringTask` →
  `task_created`; `completeTask` → `task_completed`; `uncompleteTask` → `task_uncompleted`;
  `updateTask` → 1 dòng `task_update` cho **mỗi field đổi**; 4 hàm link/unlink tag & KB →
  `task_tag_*` / `task_link_*`. Diff là **generic** (duyệt key trong payload, không có danh sách
  field cứng) nên cột thêm sau này tự động được log.

### Changed
- **XP đổi nguồn sang Task.** `XP_REWARDS` còn 2 mục: `task_done` (+10, dedup theo `taskId`) và
  `focus_session` (+15). `useUserTasks.completeTask` gọi `addXp`, `uncompleteTask` gọi `removeXp`.
  Đây là **đảo lại quyết định cũ** ("Task cố ý không tính XP" — FEATURES §16) vì 4 nguồn XP cũ đều
  thuộc Habit/Quiz/Challenge. Dòng `xp_logs` cũ giữ nguyên (append-only) → tổng XP không tụt.
- **Focus Timer tách khỏi Habit** — bỏ picker chọn habit, breakdown theo habit, auto-tick habit
  (`CustomEvent focus:habit-tick`), và 2 cột `focus_sessions.habit_id` / `journey_id`.
- **`MonthCalendar` bỏ hẳn "habit mode"** (prop `habitData` + `skipLog`) — người gọi duy nhất là
  `TrackerPage`. Component giờ chỉ còn 1 chế độ, không có prop cấu hình nào phải dọn.
- **`IncubatorPage` bỏ nhánh "Execute → tạo Habit"** — 2 lựa chọn còn lại (Khoản chi / Nhiệm vụ).
  Incubator giữ nguyên, Inbox core không bị đụng.
- **`OnboardingModal` viết lại 3 bước** — nội dung cũ hướng dẫn MVA, streak, trang Habits, Daily
  Challenge; cả 4 đều không còn tồn tại. Bản mới: Chào mừng → Ghi trước phân loại sau → 6 module.
- **`useActivityLog` thu gọn về đúng 1 việc** — chỉ còn `logTaskEvent`/`logFieldChanges`/
  `logTaskRelation`/`addNote`/`updateNote`/`getTaskLogs`/`deleteLog`. Bỏ `logActivity`,
  `getHeatmapData`, `getTodayCount`. Hằng số `ACTIONS` chỉ còn 9 giá trị, tất cả gắn với Task
  (chống gõ sai, vì cột `action` cố ý không có CHECK constraint — mọi lệnh ghi đều fire-and-forget
  nuốt lỗi nên constraint bị vi phạm sẽ làm log biến mất âm thầm).
- **`PRIORITY_OPTIONS` + `WEEKDAYS`** dời từ `TaskListSection.jsx` sang `src/utils/taskFields.js` để
  Detail Modal dùng chung mà không tạo vòng tròn import.
- **`LinkKBModal`** — `onLink`/`onUnlink` nhận thêm tham số `title` để log ghi được TÊN bài viết thay
  vì uuid (sau khi bài viết bị xoá thì không còn nguồn nào tra ngược tên).
- **`docs/DATABASE.md`** — đoạn chê pattern polymorphic viết lại: `activity_logs` không còn là ví dụ
  của bệnh đó nữa (đã dùng FK thật thay `entity_type`/`entity_id`).

### Removed
- **Life Log gỡ hẳn** — route `/life-log`, `src/pages/LifeLogPage.jsx`,
  `src/components/ActivityHeatmap.jsx`, `src/styles/lifelog.css`, mục Navbar, và KPI
  "🔥 Hoạt động hôm nay" + khối heatmap trên Dashboard. Lấy lại được từ git history.
- **12 điểm ghi sự kiện rời rạc** — 11 call site `logActivity` (InboxPage ×8, FinancePage ×2,
  DailyChallenge ×1) + insert trực tiếp trong `useFocusTimer`. Heatmap là người đọc duy nhất của
  chúng; giữ lại sau khi gỡ Life Log thì thành ghi-mà-không-ai-đọc, đúng bệnh của schema v1.
  Không mất dữ liệu nghiệp vụ: chi tiêu ở `expenses`, subscription ở `subscriptions`, focus ở
  `focus_sessions`, XP ở `xp_logs`.
- **`TrackerPage` ngừng ghi activity log khi tick habit** — Habit tracker đang chờ gỡ hẳn
  (xem `docs/TASKS.md` § Backlog). XP không đổi (vẫn qua `addXp`/`removeXp` → `xp_logs`).
- **Habit tracker + Lộ Trình 21 ngày + Dashboard gỡ hẳn** (đợt 4 — đợt lớn nhất). Phải làm cùng
  một lần: `JourneyContext` bọc toàn App và bị 4 hook import (`useCustomHabits`, `useHabitLogs`,
  `useFocusTimer`, `useJourney`), `useXpStore` bị 6 nơi import — gỡ 1 thứ mà giữ phần còn lại là
  vỡ import ngay. Route `/tracker`, `/habits`, `/dashboard`, `/journey` giờ redirect `/tasks`.
  SQL: DROP 8 bảng (`progress`, `habits`, `habit_logs`, `programs`, `program_habits`,
  `user_journeys`, `journey_habits`, `skip_reasons`), bỏ seed 5 lộ trình mẫu, bỏ `progress` +
  `habits` khỏi realtime publication.
- **Đợt 5 — DROP 3 bảng chết còn lại:** `notification_settings` (chưa hook nào từng đọc/ghi;
  `useNotifications` lưu ở localStorage), `friendships` (archived từ v3.0.0), `fitness_logs`
  (feature gỡ v4.26.0, bảng bị bỏ quên). Trigger `handle_new_user()` bỏ luôn INSERT vào
  `notification_settings`. **Schema 30 → 18 bảng, không còn bảng nào không có hook dùng.**
- **Quiz + Bảng Xếp Hạng gỡ hẳn** (đợt 3 của kế hoạch dọn module) — route `/quiz`, `/leaderboard`,
  2 mục Navbar, `XP_REWARDS.quiz_complete`. BXH là tính năng **xã hội** trong app 1 người dùng →
  giá trị 0. SQL đi kèm: `DROP FUNCTION get_leaderboard()` + `DROP TABLE streaks` + gỡ INSERT
  `streaks` khỏi trigger `handle_new_user()`. Bảng `streaks` vốn đã chết từ lâu — chỉ INSERT đúng
  1 lần lúc signup, không nơi nào UPDATE, nên `current_streak`/`longest_streak` luôn = 0 với mọi
  user; streak hiển thị trên UI vốn tính runtime từ `progress`/`habit_logs`. Số bảng 30 → 29.
- **`LoginNudgeModal` sửa lời hứa sai** — 2/3 gạch đầu dòng quảng cáo tính năng không còn tồn tại
  (Team Mode xoá từ v3.0.0, Leaderboard xoá ở đây). Thay bằng lợi ích thật của việc đăng nhập.
- **Hành Trình Cuộc Đời gỡ hẳn** (đợt 1 của kế hoạch dọn module) — route `/life-journey`,
  `LifeJourneyPage.jsx`, `useLifeJourney.js`, `life-journey.css`, mục Navbar. Cô lập hoàn toàn:
  0 phụ thuộc chéo, 0 bảng Supabase. Dữ liệu cột mốc nằm ở localStorage `vl_life_journey_events`
  + `vl_journey_title` — **xoá code KHÔNG xoá localStorage**, dữ liệu vẫn trong trình duyệt nhưng
  không còn đường vào. Nhờ đó `docs/RULES.md` không còn "legacy exception" localStorage nào.
- **Expand mô tả ▸/▾ trên task card** (cả pending lẫn đã hoàn thành) — thay bằng Detail Modal, giữ cả
  hai thì 1 click có 2 nghĩa. Xoá 2 state `expandedTask` / `expandedCompletedId`.

### Files Removed
- `src/pages/LifeLogPage.jsx`, `src/components/ActivityHeatmap.jsx`, `src/styles/lifelog.css`
- `src/pages/LifeJourneyPage.jsx`, `src/hooks/useLifeJourney.js`, `src/styles/life-journey.css`
- Landing cũ (11 file): `HeroSection.jsx`, `ContentSections.jsx`, `RoadmapSection.jsx`,
  `TrackerSection.jsx`, `ReverseSection.jsx`, `TestimonialsSection.jsx`, `PricingSection.jsx`,
  `styles/hero.css`, `styles/sections.css`, `styles/testimonials.css`, `data/testimonials.json`
- Quiz + BXH (5 file): `QuizPage.jsx`, `LeaderboardPage.jsx`, `styles/quiz.css`,
  `styles/leaderboard.css`, `data/quiz.json`
- Habit + Lộ Trình + Dashboard (25 file, đợt 4): `TrackerPage.jsx`, `HabitManager.jsx`,
  `useHabitStore.js`, `useCustomHabits.js`, `useHabitLogs.js`, `JourneyPage.jsx`,
  `JourneyDetailPage.jsx`, `useJourney.js`, `JourneyContext.jsx`, `components/journey/*` (5),
  `DashboardPage.jsx`, `DailyChallenge.jsx`, `CompletionModal.jsx`, `LoginNudgeModal.jsx`,
  `NotificationSettings.jsx`, `useNotifications.js`, `useMoodSkip.js`, `tracker.css`,
  `journey.css`, `daily.css`, `completion.css`, `dashboard.css`, `data/habits.json`,
  `data/programs.json`, `data/challenges.json`

### Files Added
- `data/migration_v5.0.0_activity_logs_v2.sql`
- `src/components/TaskDetailModal.jsx`
- `src/styles/task-detail.css`
- `src/utils/taskFields.js`
- `src/__tests__/taskFields.test.js`

### Files Modified
- `src/hooks/useActivityLog.js` (viết lại), `src/hooks/useUserTasks.js`, `src/hooks/useFocusTimer.js`
- `src/components/TaskListSection.jsx`, `src/components/LinkKBModal.jsx`, `src/components/DailyChallenge.jsx`
- `src/pages/InboxPage.jsx`, `src/pages/FinancePage.jsx`, `src/pages/TrackerPage.jsx`,
  `src/pages/DashboardPage.jsx`, `src/App.jsx`, `src/components/Navbar.jsx`,
  `src/components/MonthCalendar.jsx`
- `data/schema_v4.24.0.sql`, `DESIGN.md`, `docs/DATABASE.md`, `docs/FEATURES.md`,
  `docs/ARCHITECTURE.md`, `docs/PROJECT.md`, `docs/TASKS.md`, `package.json`

- **`data/schema_v4.24.0.sql`** — gộp v5.0.0 vào master schema (user cho phép tường minh, RULES §3).
  Master giữ tính **idempotent**: dùng `CREATE TABLE IF NOT EXISTS` + `ALTER ADD/DROP COLUMN` thay vì
  `DROP TABLE` như file migration. Nghĩa là có **2 đường tới cùng 1 schema cuối** — chạy master thì
  GIỮ lịch sử `activity_logs` cũ (chỉ purge 3 action đã quyết), chạy `migration_v5.0.0_*.sql` thì
  XOÁ SẠCH. Chọn một, đừng chạy cả hai.

### Known
- Xoá 1 task là **mất luôn lịch sử + ghi chú của nó** (FK CASCADE). Đánh đổi đã chốt khi chọn FK
  thật thay polymorphic — đổi lại DB tự dọn, không bao giờ có dòng mồ côi.
- `activity_logs` giờ chỉ phục vụ Task. Muốn log lại thứ khác thì phải có NGƯỜI ĐỌC trước.

---

## v4.31.0 — 2026-08-02
> Task module: xem/xoá task đã hoàn thành (List + Calendar), confirm/toast dùng chung toàn app,
> `task_tags` UI hoàn thiện, chuỗi task lặp lại (`recurrence_parent_id` — quy tắc sửa/xoá/bỏ tích)
> kèm unit test đầu tiên của repo. Dọn 3 file SQL migration standalone trùng lặp với RUNBOOK.sql.

### Added
- **Xem/xoá task đã hoàn thành:** section "✅ Đã hoàn thành" trong Danh sách (collapsed mặc định,
  lọc theo ngày qua `getCompletedTasksRange`); panel chi tiết ngày trong Lịch gộp chung 1 danh sách
  (task xong + task sắp tới), có nút xoá. Lịch giờ hiện cả task sắp tới (chip tím) không chỉ task
  đã xong (chip xanh).
- **`ToastContext`** (`src/contexts/ToastContext.jsx`) — Toast toàn cục, mount 1 lần ở App root,
  gọi được từ bất kỳ đâu kể cả trong hook (không cần mỗi page tự quản lý). Toast dời sang góc phải
  dưới. Dọn bản Toast tự chế trùng lặp trong `TiptapEditor.jsx`.
- **`useConfirm()` áp dụng cho toàn bộ nút xoá task** — pending (view mode + overflow mobile),
  đã hoàn thành (List + Calendar) — gộp chung 1 `handleDeleteTask()`, không lặp code.
- **`task_tags` UI** — `TagPicker` trên form Thêm/Sửa task, badge `🏷` trên card. `useTags.js` thêm
  entity `task` vào `ENTITY_CONFIG` + `getTagUsageBreakdown(tagId)` (đếm riêng theo loại thay vì
  tổng gộp — dùng cho confirm xoá tag ở Settings, hiện rõ "gỡ liên kết", không xoá bảng cha).
- **Chuỗi task lặp lại (`user_tasks.recurrence_parent_id`, self-FK `ON DELETE CASCADE`)** — quy tắc:
  sửa task không đụng row khác đã tồn tại; xoá task **gốc** chỉ xoá đúng nó; xoá task **không phải
  gốc** cascade xoá hết hậu duệ; bỏ tích tự xoá occurrence đã sinh (chống trùng khi tích/bỏ tích
  nhanh). `ON DELETE CASCADE` thuần không tự làm được rule bất đối xứng này — app tự "cắt dây" con
  của task gốc trước khi xoá nó (`useUserTasks.deleteTask`).
- **`src/data/ui-strings.json`** — text tập trung cho ConfirmModal + Toast (bắt đầu nhỏ, không
  migrate toàn app).
- **`src/__tests__/`** — thư mục unit test mới (khác pattern colocated cũ), `node:assert/strict`
  thường, không framework. `recurrenceUtils.test.js` là bài test đầu tiên trong repo cho logic
  không phải CRUD đơn giản.

### Fixed
- **`deleteTask` no-op cho task lịch sử:** gate cũ `if (isAuth && backup)` bỏ qua Supabase delete
  thật nếu task không có trong state `tasks` cục bộ (vd task hoàn thành từ ngày trước, fetch qua
  `getCompletedTasksRange`) — xoá trên UI nhưng KHÔNG xoá dưới DB. Sửa: luôn gọi Supabase khi đã
  auth, `backup` chỉ dùng cho rollback lỗi.
- **Recurring task mất tag + link KB khi sinh occurrence tiếp theo** — gap phát sinh từ việc thêm
  `task_tags` (tag chưa tồn tại lúc code gốc viết). `spawnRecurringTask` giờ copy cả 2.
  Chống sinh trùng: kiểm tra đã có occurrence tiếp theo chưa trước khi insert. Sinh lỗi hẳn sau
  retry → báo qua toast (trước chỉ log console, user không biết chuỗi lặp đã chết).
- **`nextMonthDay` tràn tháng sai** — ngày lặp không tồn tại ở tháng đích (vd "ngày 31" nhưng tháng
  chỉ có 30 ngày) trước để JS tự tràn sang đầu tháng kế tiếp nữa; giờ clamp về ngày cuối tháng đích.

### Removed
- **3 file migration SQL standalone** (`migration_v4.28.0_tags_rls_indexes.sql`,
  `migration_v4.30.0_merge_knowledge_groups_into_tags.sql`,
  `migration_v5.0.0_cleanup_dead_columns.sql`) — nội dung trùng lặp 100% với `RUNBOOK.sql` (đã
  chạy Phần 1+2), giữ cả 2 nơi gây nhầm lẫn khi chạy tay (dán nhầm file cũ vào Supabase SQL editor
  bị auto-correct `--`→`—` gây lỗi syntax). SQL gốc từng version vẫn xem qua `git log`.

### Changed
- **`RUNBOOK.sql` viết lại thuần ASCII** — bỏ hết ký tự Unicode trang trí (box-drawing, em-dash)
  từng gây lỗi copy-paste; cập nhật trạng thái thật đã xác nhận 2026-08-02: **6 cột chết
  (`collections.resolved/course_name/duration_min/reviewed_at/priority`,
  `user_tasks.collection_id`) đều không tồn tại trên DB** — Phần 3 DROP COLUMN giờ chỉ là no-op
  an toàn, chỉ còn DROP TABLE `knowledge_groups`/`collection_groups` + cột `tags.emoji`/`description`
  là quyết định thật cần cân nhắc.
- **2026-08-02, cùng ngày — RUNBOOK.sql Phần 3 đã chạy trên prod:** `DROP TABLE knowledge_groups,
  collection_groups`, `DROP COLUMN tags.emoji/description`, `DROP COLUMN` 2 cột chết còn lại +
  chuẩn hoá `collections.status`. Bỏ bước 3a (backfill `user_tasks.collection_id`) khỏi khối chạy
  vì cột đó đã xác nhận không tồn tại trên DB này — chạy sẽ lỗi `column does not exist` (transaction
  tự rollback, không mất gì). Verify 4 câu sau khi chạy đều trả 0 dòng — thành công hoàn toàn.
- **2026-08-02, cùng ngày — B6: hợp nhất `RUNBOOK.sql` vào `data/schema_v4.24.0.sql`** (theo yêu
  cầu tường minh, RULES §3). `schema_v4.24.0.sql` giờ phản ánh đúng trạng thái cuối: bỏ
  `user_tasks.collection_id` + 5 cột chết `collections`; thêm `user_tasks.recurrence_parent_id`
  (v4.31.0), `task_tags` junction + VIEW `tagged_items` (v4.28.0); RLS 4 junction tag kiểm ownership
  cả 2 phía (v4.28.0 P0-2); `chk_collections_type` có `podcast` thay `emotion`; `chk_collections_status`
  mới (unread/read/archived); xoá hẳn `knowledge_groups`/`collection_groups` khỏi fresh-install
  (chỉ còn `DROP TABLE IF EXISTS` dọn DB cũ). Bảng đếm 31→30 CREATE TABLE. `RUNBOOK.sql` giữ lại
  làm hồ sơ lịch sử, không cần chạy lại trên DB đã update.

---

## v4.30.0 — 2026-08-01
> Quyết định sản phẩm P2-7: `knowledge_groups` (taxonomy M:N thứ 3 trên `collections`) trùng việc
> với `tags`. Sau thảo luận, chốt **bỏ hẳn tính năng "Nhóm" khỏi giao diện** Knowledge Base — không
> gộp hiển thị (tag+emoji) như phương án đầu, mà đơn giản hoá về chỉ còn tag thường. Dữ liệu nhóm cũ
> migrate thành tag thường (không mất liên kết bài viết, chỉ mất hiển thị "folder"). Code xong, SQL
> còn 1 bước breaking chờ user tự chạy (agent không kết nối Supabase) — xem `docs/TASKS.md` v4.30.0.

### Removed
- **Tính năng "Nhóm"/folder trong Knowledge Base** — bỏ hẳn khỏi UI: tab 📁 Nhóm, `GroupPicker`,
  drill-down view, group list, badge folder trên `ArticleCard`. Chỉ còn tag thường (`#tag`)
- **`src/hooks/useKnowledgeGroups.js`** — không còn ai import

### Changed
- **`data/migration_v4.30.0_merge_knowledge_groups_into_tags.sql`** — Phase 1 (đã chạy: thêm cột
  `tags.emoji`/`description`, copy data từ `knowledge_groups`/`collection_groups`), Phase 2 breaking
  (comment sẵn): `DROP TABLE knowledge_groups, collection_groups` **+ `DROP COLUMN tags.emoji,
  tags.description`** (không còn UI nào đọc 2 cột này sau khi bỏ tính năng Nhóm)
- **`data/RUNBOOK.sql`** — gộp 3 migration rời (`v4.28.0`, `v5.0.0`, `v4.30.0`) thành 1 file chạy
  tuần tự cho đỡ rối, giữ nguyên 3 file gốc làm hồ sơ lịch sử

### Fixed (phát hiện qua verify đối kháng khi còn ở phương án "gộp hiển thị", trước khi đổi hướng)
- **SQL:** `INSERT...SELECT...ON CONFLICT DO UPDATE` copy `knowledge_groups→tags` có thể crash
  "cannot affect row a second time" nếu 1 user có ≥2 nhóm cũ trùng tên (không hoa/thường) — code cũ
  chưa từng chặn tạo nhóm trùng tên. Thêm `DISTINCT ON` trước khi insert (vẫn áp dụng dù đổi hướng)
- **`docs/DATABASE.md`** tự mâu thuẫn — dòng tổng kết đã sửa "27 active" nhưng heading
  `### Table Inventory` cách đó vài dòng vẫn ghi "(29 active)"

---

## v4.29.1 — 2026-08-01
> Audit duplicate-logic: 10 phát hiện, tất cả đã fix. Báo cáo snapshot từng nằm tại
> `docs/AUDIT_REPORT_2026-08-01_duplicate_logic.md` và được xóa ở v6.2 khi toàn bộ nội dung đã hết
> hiệu lực. Chủ đề chung: một sự thật từng được giữ độc lập ở nhiều nơi.

### Fixed
- **Lệch ngày UTC (66 chỗ, 21 file)** — `new Date().toISOString().split('T')[0]` bị thay bằng `toDateStr()` (local) ở mọi nơi tính "hôm nay" cho logic nghiệp vụ (`useUserTasks`, `useSubscriptions`, `useJourney`, `useHabitLogs`, `useCollections`, `useHabitStore`, `FinancePage`). Trước đây từ 00:00–06:59 giờ VN, task "Hôm nay" có thể biến mất khỏi list, subscription auto-advance sai
- **`data/reset_user_data.sql`** thiếu `DELETE FROM knowledge_groups` + `inspirational_quotes` — script tự khai "reset toàn bộ, không hoàn tác" nhưng để sót 2 bảng
- **`DashboardPage` biểu đồ chi tiêu luôn ra màu xám** — `CAT_COLORS` tự hardcode keyed theo label tiếng Việt, trong khi data lưu key tiếng Anh → lookup luôn miss. Nay build từ `expense-categories.json` theo `key`, giống `FinancePage`
- **`window.alert()` thứ 2** ở `IncubatorPage.jsx` (guard "Thực thi") — thay bằng state lỗi inline
- **`useUserTasks.spawnRecurringTask`** — thêm `logger.error` khi `recurrence_rule.type` không khớp branch nào, trước đó `return false` âm thầm làm task lặp lại biến mất không dấu vết

### Added
- **`src/components/Toast.jsx`** (`useToast()`) — thay `window.alert()`, cùng pattern với `useConfirm()`/`ConfirmModal`. Áp dụng cho `CollectPage.jsx` (tạo task từ bài KB)
- **`SUBSCRIPTION_CYCLES`/`advanceByCycle`/`monthlyCostForCycle`** (`currencyUtils.js`) — 1 nguồn cho chu kỳ subscription, thay 5 bản viết tay độc lập ở `FinancePage.jsx` + `useSubscriptions.js`
- **`mondayIndex`/`getWeekStart`/`getWeekDates`** (`dateUtils.js`) — 1 nguồn cho công thức "tuần bắt đầu Thứ Hai", thay 5 bản (`useHabitStore`, `TrackerPage`, `DashboardPage` x2, `MonthCalendar`)
- **`useHabitStore.calcStreak`/`getLongestStreak`** giờ export — `TrackerPage.effectiveStreak`/`effectiveLongest` gọi lại thay vì có bản copy riêng

### Changed
- **6 modal tay → `GenericModal`**: `IncubatorPage` (Defer + Execute modal), `InboxPage` (expense modal), `TrackerPage` (Skip Reason), `JourneyDetailPage` (DayDetailModal), `ProgramBrowser` (switch mode), `CustomJourneyModal`. Xoá CSS wrapper chết theo (`incubator-modal*`, `inbox-expense-modal*`, `journey-modal*`, `modal-backdrop`/`auth-modal` copy ở 3 nơi)
- **`FinancePage`** — input ngày gia hạn subscription: native `<input type="date">` → `DatePickerPopover` (đúng RULES.md, đồng bộ với `TaskListSection`)

### Docs
- **Audit snapshot duplicate-logic** — tại thời điểm release có báo cáo đầy đủ 10 phát hiện; file được
  xóa trong đợt dọn tài liệu v6.2 sau khi không còn phản ánh source hiện tại.
- **`docs/TASKS.md`, `docs/PLAN.md`** — rút gọn ~1140 dòng lịch sử đã trùng với CHANGELOG.md thành pointer 1 dòng (verify riêng: không mất task/decision nào đang mở)
- **`project_analysis.md`** (root) — xoá, đã lỗi thời (v4.22.0) và trùng nội dung với `PROJECT.md`/`docs/AUDIT_REPORT_2026-06-27.md`

---

## v4.29.0 — 2026-07-29
> Làm `/tasks` rõ ràng + thêm view Lịch. Ponytail **ultra**: mọi thứ dưới đây
> dùng token/component đã có, **không thêm dependency, không migration, không token mới**.

### Added
- **Hero cho `/tasks`** — số việc cần làm (quá hạn + hôm nay) ở display scale với `.gradient-text` clip `--grad-hero`, kèm 3 tile Quá hạn / Hôm nay / Sắp tới. **Độ nổi mã hoá độ gấp**, không phải bảng màu: quá hạn nền đỏ-alpha, hôm nay tím, sắp tới `opacity 0.6`. Trước đó cả trang cùng cỡ `0.8rem` → không có điểm nhìn
- **Tab 📋 Danh sách / 📅 Lịch** — pill switcher `role="tablist"` + `aria-selected`, dùng lại đúng formula của `.inbox-filter-chip`
- **`MonthCalendar` task mode** — không truyền `habitData` thì ô ngày cao `76px` và hiện **chip tên task** (tối đa 2 + `+N nữa`) thay 1 dấu dot. Đây là thứ làm calendar trông giống Google Calendar
- **Dải màu priority** — `3px border-left` trên `.task-item`, màu lấy từ `PRIORITY_OPTIONS` đã có. Inline chứ không tạo 5 class cho 5 màu
- **Animation tick** — `✓` là `::after`, `:hover` hé mờ, `:active` `scale(1.35)` + `--shadow-green`. **Zero state React, zero DOM thêm.** Kèm escape `prefers-reduced-motion`
- **Empty state** có icon disc + tiêu đề + hint, thay dòng text trơn

### Fixed — lỗi hiển thị lịch (phát hiện khi user gửi screenshot)
- **🔴 `grid-template-columns: repeat(7, 1fr)` làm lệch cả 7 cột.** `1fr` = `minmax(auto, 1fr)`, nên chip task (`white-space: nowrap`) **đẩy cột rộng ra**: trong screenshot ô ngày 28 rộng ~2.5× ô ngày 29. Đây là nguyên nhân thật của "trông như lỗi", không phải padding. Sửa thành `repeat(7, minmax(0, 1fr))` + `min-width: 0` trên `.cal-cell--tasks` và `.cal-cell__chips`. Đo lại: **7 cột đều 147px**, chip nằm trong ô và ellipsis đúng
- **Ô ngày không có viền** → lưới không đọc ra là lưới, chỉ là số trôi lơ lửng. Thêm hairline `1px var(--bg-glass-border)` + fill `--bg-card` theo DESIGN.md ("the 1px hairline that defines every glass edge")
- **Ô "done" tô xanh + chip cũng xanh = khối xanh nặng.** Task mode bỏ fill xanh của ô (`--bg-card`), chỉ đậm viền lên `rgba(0,255,136,0.28)` — màu do chip mang
- **Ô cao 76px mà trống hoác** → `62px` min, padding chặt hơn, số ngày `opacity 0.75`
- **Progress bar vô nghĩa trong task mode** — nó vẽ `% ngày có task`, hiện ra thanh 6% trong track rộng, nhìn như đang lỗi. Bỏ bar ở task mode, giữ con số
- **Khoảng trống hai bên trên màn rộng** — `.tasks-page` nới `900px → 1180px` khi ở view lịch (`.tasks-page--calendar`); view danh sách giữ 900px vì đó là khổ đọc tốt
- Ngày chưa tới ở task mode: viền `dashed` + `opacity 0.45` — giữ ô để lưới liền mạch thay vì biến mất

### Changed
- **`getCompletedTasks(dateStr)` → `getCompletedTasksRange(start, end)`** — calendar cần chip trên **mọi** ô, cách cũ là 1 query/ngày = **30 query/tháng**. Nay 1 query/tháng, group ở client. Đệm ±1 ngày vì `completed_at` là timestamptz so sánh theo **UTC** còn ta group theo ngày **địa phương**
  - **Sửa kèm 1 bug lệch ngày:** cách cũ bucket theo UTC, nên task xong lúc 00:00–07:00 giờ VN rơi vào ô ngày **hôm trước**. Nay group bằng `toDateStr()` (local) → đúng ngày
  - `MonthCalendar` bỏ luôn `loadingTasks` + handler async: click ngày chỉ là filter mảng đã fetch
- **`MonthCalendar`** — `todayStr` đổi từ `toISOString().split('T')[0]` (UTC) sang `toDateStr()` (local). Đây là 1 trong 5 chỗ đã ghi nợ ở v4.26.1

### Removed
- **Block "✅ Đã hoàn thành hôm nay"** khỏi `TaskListSection` (~45 dòng, cả nút ↩ uncomplete + 🗑). Task xong giờ xem ở tab 📅 Lịch — theo đúng yêu cầu. Kéo theo bỏ `completedToday` + `uncompleteTask` khỏi destructure và `totalCount`
- **Tiêu đề + badge đếm** trong card `TaskListSection` — đã có ở hero, để lại là trùng
- Lint: **64 → 62 warning** nhờ code bị xoá

### Notes
- **Cố ý KHÔNG làm week/day time-grid kiểu Google Calendar.** `due_time` mặc định `23:59` nên mọi task sẽ dồn vào 1 hàng đáy — nhìn như hỏng. Phần đắt nhất của GCal (cột giờ, thuật toán xếp event chồng nhau, drag-resize, vạch giờ hiện tại) không đem lại gì cho dữ liệu all-day
- **Cố ý KHÔNG làm** Board view, Gantt, assignee, sprint, custom field, custom status (xem `docs/TASKS.md` § "Cố ý KHÔNG làm")
- `habitData` là **prop optional**, không phải flag cấu hình. Khi cắt feature habit thì xoá nhánh `habitMode` là xong. `/tracker` + `/life-log` giữ nguyên hành vi cũ, **không regression**
- **Chưa verify được bằng browser:** chip task trong ô lịch cần đăng nhập (session browser của agent là guest). Đã verify: route, hero (60px, gradient clip), 3 tile, tab switch, guest gate, CSS `.cal-chip`/`.cal-cell--tasks`/`.cal-cell--empty`/`.task-checkbox-btn::after` đều load, không scroll ngang. **Mày tự mở `/tasks` → tab 📅 Lịch để xem chip.**
- `npm run build` 0 lỗi · `npm run lint` 0 error / 62 warning · `npm test` 3/3

### Files Added
- (không có)

### Files Modified
- `src/pages/TasksPage.jsx` (hero + view switcher), `src/components/TaskListSection.jsx`, `src/components/MonthCalendar.jsx`, `src/hooks/useUserTasks.js`
- `src/pages/TrackerPage.jsx`, `src/pages/LifeLogPage.jsx` (đổi tên prop)
- `src/styles/tasks.css`, `src/styles/calendar.css`
- `DESIGN.md` (2 section mới: Tasks page atoms, Calendar task mode), `docs/FEATURES.md` (§9 viết lại 2 mode, §16, §24), `docs/ARCHITECTURE.md`, `docs/TASKS.md`, `PROJECT.md`, `CHANGELOG.md`, `package.json`

## v4.28.0 — 2026-07-29
> Audit thiết kế DB cho trục **Inbox — Knowledge — Task — Tags**. Tìm được 7 lỗ hổng.
> 2 file migration **user tự chạy trên Supabase** (agent không kết nối được).

### Fixed — code (ship TRƯỚC khi chạy `migration_v5.0.0`)
- **`CollectPage.onCreateTask` link bị mất từ v4.5.0.** Nó truyền `collectionId` vào `addTask()` → ghi vào `user_tasks.collection_id`, cột **deprecated từ v4.5.0 và không được đọc ở đâu**. Kết quả: task tạo từ bài Knowledge **không hiện badge `🔗 N bài`** và **không xuất hiện trong filter `📌 Task`** ở Knowledge. Nay gọi `linkCollection(result.id, item.id)` → vào junction `task_collections`
- **`useUserTasks.addTask`** — bỏ tham số `collectionId` + cột `collection_id`. Hai đường link song song cho cùng 1 quan hệ đã hết
- **`IncubatorPage`** — bỏ `durationEst` truyền vào `addTask`. Tham số này **không tồn tại** trong signature (cột `duration_est` DROP ở v4.9.0) nên đang bị bỏ qua im lặng, để lại chỉ gây tưởng `estimated_time` được mang sang task
- **`useCollections.addItem`** — bỏ ghi `priority` (cột chết); `status` default `'inbox'` → `'unread'`
- **`useCollections.classifyItem`** — `status` luôn `'unread'`, bỏ giá trị `'inbox'` (trùng nghĩa với `type='inbox'`, không query nào filter theo nó)

### Added — `data/migration_v4.28.0_tags_rls_indexes.sql` (AN TOÀN, chạy được ngay)
- **P0-1 · `chk_collections_type` sai.** CHECK có `'emotion'` (grep `src/` = 0 hit) và **thiếu `'podcast'`** (có trong `knowledge.json`, UI cho chọn) → nếu constraint đã áp trên prod thì classify sang 🎧 Podcast **fail constraint violation**. Nếu chưa áp thì đây là **schema drift** (file ≠ prod). Migration `UPDATE ... SET type='note' WHERE type='emotion'` trước rồi áp CHECK mới
- **P0-2 · 4 junction RLS chỉ kiểm ownership 1 phía.** `task_collections` chỉ kiểm `task_id`; 3 bảng `*_tags` chỉ kiểm entity, **không kiểm `tag_id`**. Ghi được row trỏ sang collection/tag của user khác. **Không leak khi đọc** (RLS bảng đích chặn) nhưng tạo rác render thành link trắng. Nay `USING` + `WITH CHECK` kiểm cả 2 phía
- **P1-3 · Thiếu index chiều ngược.** `expense_tags` và `subscription_tags` chỉ có index theo entity, **không có `tag_id`** → query "mọi expense có tag X" full scan. (`collection_tags` đã có đủ 2 chiều.) Thêm 2 index
- **`task_tags` junction** — Task trước đây **không có tag nào**. Composite PK + CASCADE + RLS 2 phía. Chỉ index `tag_id`, **không** tạo index `task_id` vì PK đã index nó làm cột dẫn đầu (3 junction cũ tạo index trùng PK — dư thừa, không copy)
- **VIEW `tagged_items`** — `UNION ALL` 4 junction → 1 query cho "mọi thứ có tag X" thay vì 4 query + ghép client. Dùng **`WITH (security_invoker = true)`**, bắt buộc: view mặc định chạy bằng quyền OWNER và **bỏ qua RLS** → sẽ leak data mọi user

### Added — `data/migration_v5.0.0_cleanup_dead_columns.sql` (🚨 BREAKING, CHƯA CHẠY)
- DROP 5 cột chết trên `collections`: `resolved`, `course_name`, `duration_min`, `reviewed_at`, `priority` (grep 0 hit; `priority` chỉ passthrough INSERT)
- DROP `user_tasks.collection_id` + FK + index, kèm backfill nốt vào junction trước khi xoá
- Chuẩn hoá `collections.status` → CHECK `(unread, read, archived)`. **Giữ `archived`** — đó là
  soft-delete đang dùng thật trong `CollectPage.jsx` và `useCollections.js`; chuẩn hoá về
  `unread|read` như dự định ban đầu **sẽ xoá mất chức năng archive**
- File có mục "KIỂM TRƯỚC" (6 câu SELECT phải = 0), điều kiện tiên quyết, và smoke test 5 bước

### Notes
- **Không** đụng `data/schema_v4.24.0.sql` (RULES §3 + §15 — master schema chỉ sửa khi có chỉ thị rõ ràng). Sau khi chạy 2 migration, master schema sẽ lệch với prod cho tới lần hợp nhất tiếp theo
- **Thứ tự bắt buộc:** deploy code v4.28.0 → chạy `migration_v4.28.0` → (backup) → chạy `migration_v5.0.0`. Chạy v5.0.0 trước khi deploy code sẽ làm mọi INSERT `collections`/`user_tasks` fail
- **Tag KHÔNG bị thừa bảng** — đã có 1 bảng `tags` trung tâm, không có cột `tags TEXT[]` nào lặp. N junction là giá của FK integrity; cố ý **không** làm `taggables` polymorphic vì `entity_id` không FK được → rác vĩnh viễn (đúng bệnh `activity_logs`)
- **Chưa làm:** `parent_id` subtask — có **6 chỗ vỡ ở tầng list** (subtask render 2 lần, nesting đứt ngang section do `due_date NOT NULL`, LinkKBModal trả null, recurring mất checklist, delete để lại rác UI, calendar/notification ồn). Cố ý không trộn với refactor DB. Xem `docs/TASKS.md`
- Còn 1 vi phạm RULES chưa sửa: `alert()` ở `CollectPage.onCreateTask` (RULES cấm `window.alert`). Cần component toast — ngoài scope đợt này
- `npm run build` 0 lỗi · `npm run lint` 64 warning = baseline · `npm test` 3/3 OK

### Files Added
- `data/migration_v4.28.0_tags_rls_indexes.sql`, `data/migration_v5.0.0_cleanup_dead_columns.sql`

### Files Modified
- `src/hooks/useCollections.js`, `src/hooks/useUserTasks.js`, `src/pages/CollectPage.jsx`, `src/pages/IncubatorPage.jsx`
- `docs/DATABASE.md` (thêm `task_tags`, section Views, section Kiến trúc Tag, sửa CHECK + deprecated columns), `docs/TASKS.md`, `CHANGELOG.md`, `package.json`

## v4.27.0 — 2026-07-29
### Added
- **Route `/tasks` — Task thành module độc lập.** Trước đây `TaskListSection` **chỉ** render bên trong
  `TrackerPage` tab "⚡ Hôm Nay"; file lịch sử đó đã bị xóa. Module Task từng bị ràng cứng vào trang
  habit nên không thể cắt habit mà không mất Task. Nay:
  - `src/pages/TasksPage.jsx` — container mỏng, lazy-loaded. **Không** thêm `<h1>` vì card của `TaskListSection` đã có header (tiêu đề + đếm + nút "+ Thêm") — thêm nữa là trùng tiêu đề
  - `src/styles/tasks.css` — tách 105 dòng CSS task (`.task-item`, `.task-checkbox-btn`, `.task-option-btn`, `.task-form-rec-panel`, `.task-desc-box` + light-mode overrides) khỏi `tracker.css`, `TaskListSection` tự import (theo tiền lệ `TrackerSection.jsx`). Lý do tách: `tracker.css` sẽ bị xoá khi cắt feature habit
  - `ROUTE_META['/tasks']` cho SEO title/description

### Changed
- **`Navbar` — `📌 Nhiệm Vụ` vào PRIMARY_NAV, `Life Log` xuống SECONDARY_NAV.** Bottom-tabs mobile đang 6 link + nút "Thêm" = 7; thêm Tasks mà không dời gì sẽ thành 8 tab, quá chật. Life Log là trang xem heatmap (drill-down còn chưa có — xem v4.26.2), phù hợp SECONDARY hơn
- **`TrackerPage`** — xoá `<TaskListSection />` + import. TrackerPage giờ chỉ còn habit/mood/challenge/insight/notification
- **Bonus code-splitting:** main chunk **906.48 kB → 876.53 kB (−30 kB)**. `TaskListSection` (30.42 kB) trước đây nằm trong main chunk vì `TrackerPage` là eager-loaded; nay đi theo chunk `TasksPage` lazy

### Notes
- `.task-list-card`, `.task-actions--desktop/mobile`, `.task-overflow-menu/item` **vẫn ở `global.css`** — cố ý không dời: `global.css` luôn được load nên không có nguy cơ mất khi `tracker.css` bị xoá. Hệ quả: CSS của Task hiện nằm ở 2 file
- **Chưa làm** (cần migration SQL user tự chạy): subtask `parent_id`, junction `task_tags`, inline quick-add theo từng nhóm. Xem `docs/TASKS.md`
- Verify: `npm run build` 0 lỗi · `npm run lint` 64 warning = baseline · `/tasks` render + `tasks.css` áp đúng (`.tasks-page` max-width 900px, `.task-option-btn` padding 4.8/10.4px, `.task-form-rec-panel` bg `rgba(6,182,212,0.04)`) · `/tracker` không còn `.task-list-card` và vẫn render bình thường · 0 console error

### Files Added
- `src/pages/TasksPage.jsx`, `src/styles/tasks.css`

### Files Modified
- `src/App.jsx` (lazy import + route + ROUTE_META), `src/components/Navbar.jsx`, `src/components/TaskListSection.jsx` (thêm import CSS), `src/pages/TrackerPage.jsx`, `src/styles/tracker.css`
- `docs/FEATURES.md` §16, `docs/ARCHITECTURE.md`, `docs/TASKS.md`, `PROJECT.md`, `CHANGELOG.md`, `package.json`

## v4.26.2 — 2026-07-29
### Removed
- **`useActivityLog.getTimelineByDate()`** (31 dòng) — dead code. JSDoc ghi *"for DailyTimeline component"*, nhưng component đó chưa bao giờ tồn tại. Grep toàn `src/`: **0 caller**. Hàm được export nên trông như API sẵn có, thực chất là lời hứa chưa thực hiện. Hook nay còn 3 hàm: `logActivity`, `getHeatmapData`, `getTodayCount`

### Fixed (tài liệu sai — không đổi hành vi runtime)
- **JSDoc `useActivityLog`** khai **6/13 `action` không có caller nào**: `task_add`, `collect_add`, `mood_set`, `xp_earned`, `journey_start`, `journey_complete`. Đồng thời **thiếu 5 action đang ghi thật**: `subscription_add`, `inbox_snooze`, `inbox_classify`, `inbox_bulk_delete`, `inbox_bulk_classify`. Thay bằng bảng 11 action verify từ call site, kèm cột "Written by"
- **`docs/FEATURES.md` §24** mô tả *"Daily drill-down: Click ngày → vertical timeline với action icons, timestamps, labels, XP amounts"* — feature này **không tồn tại**: `handleHeatmapClick` trong `LifeLogPage.jsx:40` là no-op (`() => {}`). Xoá bullet, thêm dòng MonthCalendar (thứ thực sự đang render), sửa list action 7 → 11

### Notes
- ⚠️ **Không** xoá/thêm call site `logActivity` nào (12 chỗ) — heatmap `/life-log` + KPI "Hoạt động" `/dashboard` vẫn chạy nguyên
- Ghi lại 3 giới hạn đã phát hiện vào JSDoc + `docs/TASKS.md` (không giấu TODO chỉ trong code — RULES §"General Practices"):
  - `amount` nhồi **4 đơn vị** vào 1 cột: XP (`habit_done`) / VNĐ (`expense_add`) / số ngày (`inbox_snooze`) / số item (`inbox_bulk_*`), không có cột unit → không SUM/so sánh được
  - Read-side **chỉ COUNT row**. `action`, `label`, `amount`, `meta` ghi vào DB nhưng **chưa được đọc ở đâu**
  - Coverage lệch: `useUserTasks.completeTask` (cách hoàn thành task bình thường) **không log gì** — chỉ Inbox quick-done phát `task_done`
- Cố ý **chưa** thiết kế lại schema: read-side hiện chỉ là 1 con số đếm, chưa biết cần query gì thì thiết kế event schema sẽ lặp lại đúng sai lầm cũ. Chờ xong feature
- `npm run build` 0 lỗi · `npm run lint` 64 warning = baseline · `npm test` 3/3 OK

### Files Modified
- `src/hooks/useActivityLog.js` (−31 dòng logic, JSDoc viết lại)
- `docs/FEATURES.md` §24, `docs/TASKS.md`, `CHANGELOG.md`, `package.json`

## v4.26.1 — 2026-07-28
### Added
- **`npm test`** — chạy cả 3 self-check: `api/_lib/smoke.test.js`, `src/utils/dateUtils.test.js`, `src/utils/mediaUtils.test.js`. Không thêm test framework nào, chỉ `node:assert` + `node <file>`
- **`src/utils/dateUtils.test.js`** — khoá hợp đồng "`toDateStr` phải theo giờ **địa phương**". Case 00:30 sáng sẽ fail ngay nếu ai đó đổi lại thành `toISOString()`. Đã chạy pass ở TZ `Asia/Ho_Chi_Minh`, `UTC`, `America/New_York`
- **`src/utils/mediaUtils.test.js`** — 30 case khoá hành vi trước khi gộp `isAudioUrl`/`isVideoUrl`, gồm các chỗ 2 hàm cũ lệch nhau: `#podcast` chỉ tính audio, `.webm`/`.ogg` khớp cả hai, URL không parse được thì chỉ dựa vào đuôi file

### Changed (Refactor P2 — tầng data, không đổi hành vi)
- **`useUserTasks` / `useIntentions` / `useTags`** — bỏ singleton `getSb()` + `await import('../lib/supabase')` (8 dòng/file), dùng `import { supabase, isSupabaseEnabled }` như 17 hook còn lại. Lazy-import này vốn không tiết kiệm gì: `AuthContext` (provider gốc) đã import tĩnh `supabase`, nên module luôn nằm trong main chunk. Xoá **29 cặp** `const sb = await getSb()` + `if (!sb) return …`; lớp bảo vệ chuyển vào `const isAuth = isSupabaseEnabled && !!user` — mọi hàm DB trong 3 hook đều đã gate bằng `isAuth`, nên không mất guard nào
- **`useCollections`** — `getSnoozedCount` và `fetchSnoozedItems` dùng chung `snoozedFilter()`. Trước đây định nghĩa "snoozed là gì" (3 điều kiện `.eq/.eq/.gt`) bị copy ở 2 nơi, đổi rule phải sửa 2 chỗ
- **`mediaUtils`** — `isAudioUrl` + `isVideoUrl` giống nhau ~90% (mỗi hàm lặp regex đuôi file 2 lần: 1 trong `try`, 1 trong `catch`) → gộp về `isMediaUrl(url, kind, extRe)`, 2 export thành wrapper 1 dòng
- **`dateUtils`: thêm `toDateStr(date?)`** — gộp **4 bản copy y hệt** của hàm sinh chuỗi `yyyy-MM-dd` theo giờ local: `todayStr` (TaskListSection), IIFE `_today` (useIntentions), `localDateStr` (IncubatorPage), `toStr` (DatePickerPopover). 17 callsite đổi tên, hành vi không đổi (cả 4 bản đều là local)

### Notes
- ⚠️ **Còn 5 chỗ dùng `toISOString().split('T')[0]` (UTC) làm "hôm nay"** — `useUserTasks`, `useSubscriptions`, `DashboardPage`, `CashflowBar`, `MonthCalendar`. Ở GMT+7 từ 00:00–06:59 chúng hiểu là *ngày hôm qua*. Đây là **bug timezone**, không phải over-engineering, và sửa nó đổi cách chốt ngày của task/subscription/calendar → cố ý KHÔNG gộp vào đợt refactor này. `TODO: decision needed`
- **Chưa làm** 2 mục còn lại của P2 vì đang chờ quyết định: (a) xoá 2 thang fallback migration ở `useCollections`/`useUserTasks` — cần biết migration `task_collections`/`collection_tags` đã chạy trên prod chưa; (b) bỏ retry của `spawnRecurringTask` — RULES §7 đang liệt kê nó là pattern bắt buộc
- `npm run build` 0 lỗi · `npm run lint` 64 warning = baseline · `npm test` 3/3 OK

### Files Added
- `src/utils/dateUtils.test.js`, `src/utils/mediaUtils.test.js`

### Files Modified
- `src/hooks/useUserTasks.js`, `src/hooks/useIntentions.js`, `src/hooks/useTags.js`, `src/hooks/useCollections.js`
- `src/utils/dateUtils.js`, `src/utils/mediaUtils.js`
- `src/components/TaskListSection.jsx`, `src/components/DatePickerPopover.jsx`, `src/pages/IncubatorPage.jsx`
- `package.json` (script `test` + version), `CHANGELOG.md`, `docs/TASKS.md`, `docs/PLAN.md`, `docs/ARCHITECTURE.md`, `README.md`, `PROJECT.md`

## v4.26.0 — 2026-07-28
### Removed
- **Feature Fitness Log / 🏋️ Sức Khỏe (tab 5 của `/tracker`)** — xoá toàn bộ code frontend:
  - `src/hooks/useFitnessLog.js` (203 dòng) — xoá file
  - `src/pages/TrackerPage.jsx` — xoá tab `fitness` (209 dòng JSX: form nhập, list hôm nay, inline edit, week summary), 5 state `fit*` + `editFit`, entry `{ key: 'fitness' }` trong `TABS`, import hook. **TrackerPage nay còn 4 tab**: ⚡ Hôm Nay · 📅 Lịch · 📊 Tuần · ⚙️ Quản Lý
  - `src/pages/DashboardPage.jsx` — xoá section "🏋️ Sức Khỏe" + card "Tuần Này" (29 dòng), hook `useFitnessLog`, import
  - XP `fitness_done` (+10/buổi) và `logActivity('fitness_done')` biến mất cùng tab — không có chỗ nào khác gọi
- Tổng: **-455 dòng** code

### Notes
- **Bảng `fitness_logs` KHÔNG bị DROP.** `data/schema_v4.24.0.sql` là master schema, RULES §3 cấm sửa khi không có chỉ thị rõ ràng. Bảng vẫn tồn tại trên production, không hook/page nào dùng → an toàn để DROP khi bạn muốn. Ghi nhận trong `docs/DATABASE.md` như bảng archived (giống tiền lệ `friendships`). `TODO: decision needed` — có DROP bảng + data không?
- **Row `activity_logs` cũ với `action = 'fitness_done'` vẫn còn** và vẫn được tính vào heatmap Life Log. Đây là bảng append-only audit (RULES: no UPDATE/DELETE) nên cố ý không xoá. Không gây lỗi render: LifeLogPage không map `action` → label, chỉ đếm.
- **`tpl-fitness` trong `src/data/programs.json` KHÔNG bị xoá** — đó là journey template "Kỷ Luật Thể Chất" (21 ngày: tập luyện / uống nước / ngủ sớm) thuộc feature Journey (§14), không liên quan tới Fitness Log. Xoá nó sẽ mất 1 trong 5 template hệ thống và phá journey đang chạy của user.
- `npm run build` 0 lỗi · `npm run lint` 64 warning = baseline · `node api/_lib/smoke.test.js` OK

### Files Removed
- `src/hooks/useFitnessLog.js`

### Files Modified
- `src/pages/TrackerPage.jsx`, `src/pages/DashboardPage.jsx`, `package.json`
- `docs/FEATURES.md` — xoá §22, **đánh số lại §23–§28 → §22–§27** (header khai báo "§1–§27 đang chạy, số duy nhất và tăng dần"), bỏ dòng XP Fitness, bỏ dòng Data Architecture, sửa "5 tabs" → "4 tabs", thêm dòng vào bảng **Archived / Removed**
- `docs/DATABASE.md` — `fitness_logs` chuyển xuống nhóm archived, **đánh số lại inventory 23–30 → 22–29**, table count `30 active + 1 archived` → `29 active + 2 archived`, bỏ `fitness_logs` khỏi Entity Overview, bỏ dòng XP Fitness
- `docs/ARCHITECTURE.md` — bỏ domain `Fitness`, thêm `fitness_logs` vào `Archived`, `hooks/ (21)` → `(20)`, sửa số bảng active
- `docs/RULES.md` — bỏ dòng `Fitness Log +10` khỏi bảng XP §16
- `PROJECT.md` — module map `/tracker`: `5 tab` → `4 tab`, bỏ `useFitnessLog` + `fitness_logs`; sửa `§1–§28` → `§1–§27`
- `docs/PLAN.md`, `docs/TASKS.md` — ghi nhận việc xoá
- Entry lịch sử của v4.0.0 / v4.0.3 trong `PLAN.md`, `TASKS.md`, `README.md`, CHANGELOG cũ **giữ nguyên** — là log quá khứ, không phải mô tả trạng thái hiện tại

## v4.25.1 — 2026-07-28
### Added
- **`api/_lib/driveToken.js`** — Helper ký JWT Service Account + đổi access token, dùng chung cho `/api/upload` và `/api/stream` (trước đó mỗi file 1 bản copy). Cache token **theo scope** (`Map` scope → token): upload cần `/auth/drive` (ghi), stream chỉ cần `/auth/drive.readonly`. Nếu cache chung 1 biến thì upload có thể nhận token readonly → 403 khó hiểu, nên key theo scope là bắt buộc chứ không phải tùy chọn
- **`api/_lib/smoke.test.js`** — Self-check chạy bằng `node api/_lib/smoke.test.js`, phủ 3 điều `npm run build` không kiểm được: (1) `base64url` cho ra đúng chuỗi như chain `.replace()` cũ (sai là JWT chết âm thầm), (2) format tên file upload không đổi, (3) sign/verify RS256 round-trip với key thật. Đặt trong `_lib/` nên Vercel không route thành endpoint

### Changed
- **`api/upload.js` + `api/stream.js`** — Bỏ 2 bản `getDriveToken` trùng nhau (~27 dòng/file), import từ `_lib/driveToken.js`. Upload nay **cũng cache token** (trước không cache, mỗi request ký JWT mới) — hệ quả: đổi Service Account key thì token cũ còn sống tối đa ~58 phút, giống hành vi `/api/stream` vốn có
- **`api/_lib/*.js`** — 6 chuỗi `.toString('base64').replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_')` → `.toString('base64url')` (native Node)
- **`api/_lib/verifyAuth.js`** — Bỏ `createClient()` + helper `withTimeout` tự viết (10 dòng `Promise.race`), thay bằng 1 `fetch` tới `/auth/v1/user` với `AbortSignal.timeout(8000)`. Hành vi giữ nguyên: token sai/hết hạn → `null` → handler trả 401. Thêm `.replace(/\/$/, '')` cho `SUPABASE_URL` (trước `createClient` tự lo dấu `/` cuối). Phụ: `api/` không còn import `@supabase/supabase-js` → bundle serverless nhỏ hơn
- **`api/upload.js`** — `generateFileName()` từ 15 dòng (6 biến `padStart`) còn 4 dòng. **Format tên file giữ y nguyên** `LifeHub_<folder>_<yyyymmdd>_<HHMMSS>_<hex6>.<ext>`, có test khẳng định. Giữ nguyên `Math.floor(Math.random()*0xffffff).padStart(6,'0')` — không đổi nguồn entropy, và `padStart` là cái bảo đảm luôn đủ 6 ký tự

### Docs
- **`docs/PLAN.md`** — Thêm **Phase 12 — Refactor chống over-engineering** (bảng P0–P6 kèm trạng thái, 2 `TODO: decision needed` đang treo) + 2 dòng v4.25.0/v4.25.1 vào bảng version. Bump header v4.22.0 → v4.25.1. Ghi rõ bảng version thiếu v4.23.0/v4.24.x — sai lệch có từ trước, không fix vì ngoài scope
- **`docs/ARCHITECTURE.md`** — Cây `api/` nay liệt kê cả `_lib/driveToken.js` + `_lib/smoke.test.js` (trước chỉ có `verifyAuth.js`)
- **`README.md`** — Cây `api/` bổ sung 2 file `_lib/` mới. Sửa luôn `data/schema_v4.4.0.sql` → `schema_v4.24.0.sql` + `reset_user_data.sql`: file cũ đã bị gộp/xoá từ v4.24.1 nên người mới làm theo README sẽ đi tìm file không tồn tại
- **Header version** — `RULES.md`, `ARCHITECTURE.md`, `DATABASE.md`, `FEATURES.md`, `PROJECT.md` đồng bộ v4.24.1 → **v4.25.1**, Updated 2026-07-28

### Notes
- **Chưa làm** 2 mục còn lại của P1, cố ý bỏ vì rủi ro cao: (a) thay parser multipart tự viết bằng `Response.formData()` — undici từng có vấn đề với filename non-ASCII/file lớn; (b) thay vòng `pump` bằng `Readable.fromWeb().pipe()`. Cả hai vẫn nằm trong `docs/TASKS.md`
- **Không sửa gì thuộc security**: authz folder-boundary của stream, rate limit per-IP, cap 50MB, CORS allowlist, sanitize mimeType — giữ 100%
- `npm run build` 0 lỗi (chỉ build frontend), `npm run lint` 64 warning = baseline, `node api/_lib/smoke.test.js` OK
- ⚠️ **Vẫn cần test tay sau deploy** — build không chạy `api/` bao giờ: upload 1 ảnh, upload 1 audio, seek thanh audio Drive (kiểm 206 Partial Content), gọi `/api/upload` không token phải ra 401

## v4.25.0 — 2026-07-28
### Removed
- **`src/_archived/` (11 file, 2.524 dòng)** — Team + Friends code huỷ từ v3.0.0, 0 import trong toàn repo. Xoá hẳn thay vì giữ làm "tham khảo". Khôi phục được từ git history (thư mục **có** được track, dòng `src/_archived` trong `.gitignore` không untrack file đã commit — ghi chú v4.23.0 "prevents dead code from being committed" là sai). Bỏ luôn dòng đó khỏi `.gitignore`
- **`@uiw/react-md-editor` + `@uiw/react-markdown-preview`** — 0 lần import trong `src/`, editor markdown đang dùng `react-markdown` + Tiptap. `npm install` gỡ **43 package**
- **`logger.debug()`** — không caller
- **`useCollections`: `toggleStar()`, `archiveItem()`, `getInboxCount()`** — không caller (wrapper 1 dòng của `updateItem` + 1 query đếm không ai gọi)
- **`dateUtils`: 8/10 export** — `formatWeekdayDate`, `formatMonthYear`, `formatMonth`, `formatWeekdayNarrow`, `formatDateShort`, `formatWeekdayShort`, `parseDateLocal`, `formatDayMonth` đều không có caller. Giữ `formatDate` + `formatDateTime`

### Fixed
- **`@keyframes fadeIn` xung đột toàn cục** — có 2 định nghĩa khác nhau cùng tên: `global/journey/generic-modal` (chỉ opacity) và `collect/inbox` (opacity + `translateY(-3px)`). Vì `@keyframes` là global và bản load sau thắng, hiệu ứng fadeIn của cả app phụ thuộc vào page nào được lazy-load trước. Nay: `global.css` giữ `fadeIn` (opacity) + thêm `fadeInSlide` (có translateY) dùng chung; xoá 4 bản định nghĩa trùng ở `journey/generic-modal/collect/inbox`; 7 usage trong `inbox.css` + 1 trong `collect.css` đổi sang `fadeInSlide`

### Changed
- **`CollectPage.jsx`** — Xoá `formatDate()` local (trùng `dateUtils.formatDate`, file đã import từ đó rồi); gộp 2 hàm `slugify` khác nhau trong cùng file thành 1 (bản dùng chung nay có `.trim()`, tránh slug bắt đầu bằng dấu `-`); `h1`–`h4` override giống hệt nhau → 1 vòng `Object.fromEntries`
- **`TaskListSection.jsx`** — Xoá 3 alias `filteredToday`/`filteredOverdue`/`filteredFuture` (gán thẳng từ `todayTasks`/`overdueTasks`/`futureTasks`, không filter gì), 14 callsite dùng biến gốc
- **`docs/RULES.md`** — Bỏ 2 luật "Do NOT touch `src/_archived/`" (§3 + §Scope & Restrictions) vì thư mục không còn tồn tại
- **`docs/ARCHITECTURE.md` / `PROJECT.md` / `docs/DATABASE.md` / `docs/FEATURES.md`** — Bỏ/cập nhật các tham chiếu tới `src/_archived/` đang mô tả như trạng thái hiện tại. Ghi rõ code Team/Friends xoá ở v4.25.0, lấy lại được từ git history. Các entry lịch sử trong `docs/PLAN.md`, `docs/TASKS.md` và CHANGELOG cũ giữ nguyên (là log quá khứ, không phải mô tả hiện tại)

### Files Removed
- `src/_archived/` (toàn bộ: `TeamPage.jsx`, `FriendsPage.jsx`, `useTeam.js`, `useTeamCheck.js`, `useTeamRules.js`, `team/*` 4 file, `team.css`, `friends.css`)

### Files Modified
- `.gitignore`, `package.json`, `CHANGELOG.md`
- `src/utils/logger.js`, `src/utils/dateUtils.js`, `src/hooks/useCollections.js`
- `src/pages/CollectPage.jsx`, `src/components/TaskListSection.jsx`
- `src/styles/global.css`, `src/styles/collect.css`, `src/styles/inbox.css`, `src/styles/journey.css`, `src/styles/generic-modal.css`
- `docs/RULES.md`, `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/FEATURES.md`, `PROJECT.md`

### Notes
- `npm run build` — 0 lỗi. `npm run lint` — 64 warning, **bằng đúng baseline trước khi sửa**, không phát sinh warning mới
- `docs/_archived/` (PDF + 2 file md) **không** bị chạm — khác scope
- Đây là Phase 0 của đợt refactor chống over-engineering. P1–P5 còn lại chờ approve từng phase

## v4.24.1 — 2026-07-27
### Changed (Documentation only — không sửa code app)
- **`docs/DATABASE.md`** — Sửa mâu thuẫn số bảng (26 / 28 / 30 → **31 `CREATE TABLE` = 30 active + `friendships` archived**, đối chiếu trực tiếp `data/schema_v4.24.0.sql`). Bỏ tham chiếu tới `schema_v4.4.0.sql` và các `migration_*.sql` đã bị gộp/xoá. Sửa `collections.type` thành đúng 8 loại của CHECK constraint. Thay query leaderboard cũ (join view `user_xp` không tồn tại) bằng RPC `get_leaderboard()`. Bảng XP: bỏ "Duo streak (v3 planned)", thêm Fitness +10, sửa Quiz thành `score × 5`. Thêm mục **Streak — Source of Truth** ghi rõ `refresh_streak()` không tồn tại + `TODO: decision needed`. Thêm cột deprecated `user_tasks.energy_level/duration_est` (DROPPED v4.9.0) và `collections.tags` (không còn trong schema)
- **`docs/FEATURES.md`** — Dọn active/archived: đánh số lại §1–§28 (trước đó 17/18/19/20/21/22/23 bị trùng, thiếu 13), gom Team Mode / Friends / Habits Page / Mood Log / Link Preview / DailyReview / Energy-Duration tag vào bảng **Archived / Removed** ở cuối file. Sửa Tracker 4 tab → 5 tab, Leaderboard sang RPC, task Energy/Duration → `priority`, đường dẫn `life-journey.css`, bỏ claim `collections.tags` còn tồn tại. Chuyển Data Architecture + Routes xuống cuối file và cập nhật (thêm `/incubator`, `/settings`, catch-all; bỏ Teams/Friends)
- **`docs/ARCHITECTURE.md`** — Rút gọn cây thư mục từ ~150 dòng annotate từng file xuống ~30 dòng (thư mục + số lượng + vai trò). Thay danh sách "Supabase Tables" (có 5 bảng không tồn tại + trỏ tới migration files đã xoá) bằng bảng nhóm theo domain + trỏ về DATABASE.md. Sửa `Routes (12 lazy)` → 13 lazy, sửa Key Design Decision #3 (streak client-side, không có DB trigger)
- **`PROJECT.md`** (mới) — Bản đồ cấp cao 127 dòng: stack, chỉ mục tài liệu, module map (route → page → hook → table), data flow, 9 luật không được phá, cách chạy, và danh sách sai lệch đã biết
- **`package.json`** — version 4.23.0 → 4.24.1 (v4.24.0 là patch RLS/email chỉ sửa schema SQL, không bump package)
- **`docs/RULES.md`** — Sửa 3 tham chiếu `data/schema_v4.4.0.sql` → `data/schema_v4.24.0.sql` (§3, §Scope & Restrictions, §15) vì file cũ đã bị gộp và xoá. §localStorage Rules: ghi rõ ngoại lệ legacy thay cho tuyên bố "NEVER user data" (đang bị `vl_life_journey_events` phản chứng). Đánh số `README Requirement` thành §11 để bịt khoảng trống §10 → §12 (không đánh số lại §12–§16 để không phá các tham chiếu "Rule 14" ở file khác)
- **Ngoại lệ legacy localStorage** — `docs/ARCHITECTURE.md` + `docs/RULES.md` + `PROJECT.md`: `vl_life_journey_events` và `vl_journey_title` là user data thật, chưa migrate sang Supabase. Trước đây 3 file đều tuyên bố localStorage "không chứa user data" trong khi vẫn liệt kê 2 key này. Quyết định: giữ nguyên, ghi rõ là ngoại lệ legacy, kèm hệ quả (không sync đa thiết bị) và cảnh báo không lấy làm tiền lệ
- **`docs/FEATURES.md`** — Bỏ tham chiếu `KnowledgeResurface` trong Incubator Review Banner (component đã xoá ở v4.22.0)
- **Header version** — `RULES.md`, `ARCHITECTURE.md`, `DATABASE.md`, `FEATURES.md`, `PROJECT.md` đồng bộ về v4.24.1. Tên file `data/schema_v4.24.0.sql` giữ nguyên (cố ý — không đổi tên file schema theo patch tài liệu)

## v4.23.0 — 2026-06-14
### Added
- **`api/stream.js`** — Vercel serverless proxy that streams Google Drive files through our server, bypassing CORS. Supports `Range` headers for seeking. Caches Service Account token across hot invocations. Enables custom HTML5 `<audio>` player for Drive audio (previously always fell back to ugly Drive iframe)
- **`getDriveStreamUrl()`** in `mediaUtils.js` — Returns proxy URL (`/api/stream?id=xxx`) for Drive files

### Removed
- **"Dạng Drive" toggle** from MediaPreview — unused option, all Drive content now defaults to audio player format
- **"📁 Auto" format pill** from CollectPage editor — redundant with audio-first default
- **AlertCircle import** from CustomAudioPlayer — no longer used after fallback UI cleanup
- **Verbose iframe fallback warning** ("Đang sử dụng trình phát dự phòng bảo mật của Drive") — replaced with cleaner compact layout

### Changed
- **MediaPreview.jsx** — Drive audio now uses proxy stream URL (`/api/stream?id=xxx`) as primary source, with iframe fallback if proxy fails. Removes CORS dependency
- **GlobalAudioPlayer.jsx** — Switched from direct Drive URL to proxy stream URL for podcast playback
- **CustomAudioPlayer.jsx** — Iframe fallback uses cleaner card layout (`.kb-custom-audio-player.card`) instead of warning header + dark box
- **MediaNode.jsx** — Tiptap `renderHTML()` Drive case synced: default height 80px (audio), only `#video` gets 360px
- **CollectPage.jsx** — Editor format pills reduced from 3 (Auto/Audio/Video) to 2 (Audio/Video)

## v4.22.0 — 2026-06-13
### Removed (Dead Code Cleanup)
- **`useFileUpload.js`** — Hook never imported anywhere in the codebase
- **`KnowledgeResurface.jsx`** — Component never imported by any page or component
- **`App.css`** — Vite scaffolding leftover, zero imports
- **`src/assets/react.svg`** + **`src/assets/vite.svg`** — Default Vite template files, unused
- **`src/constants/`** — Empty directory
- **SubAlert duplicate** from TrackerPage — already rendered globally in Navbar

### Added
- **`GenericModal.jsx`** — Shared modal component (backdrop + container + Body/Footer slots). Replaces cross-module `incubator-modal*` CSS coupling between FinancePage and IncubatorPage
- **`src/styles/generic-modal.css`** — Shared modal styles (previously hardcoded in incubator.css)
- **`src/utils/dateUtils.js`** — Centralized Vietnamese date formatting helpers (`formatDate`, `formatDateTime`, `formatWeekdayDate`, `formatMonthYear`, `formatMonth`, `formatWeekdayNarrow`). Replaces 20+ scattered `toLocaleDateString('vi-VN')` calls
- **`src/_archived`** added to `.gitignore` — Prevents dead archived code from being committed

### Changed
- **FinancePage.jsx** — Removed inline `CustomSelect` re-implementation (40 lines), now imports from `src/components/CustomSelect.jsx`. Migrated Edit Expense modal from `incubator-modal*` classes to `GenericModal`
- **LifeJourneyPage.css** — Moved from `src/pages/` to `src/styles/life-journey.css` to follow project CSS convention

### Fixed (Documentation)
- **ARCHITECTURE.md** — Updated React Router v6 → v7, fixed lazy page count 8 → 13, removed stale `useMoodLog` from DashboardPage data sources, removed dead `KnowledgeResurface` reference, added new files
- **ARCHITECTURE.md** — Removed co-located CSS note for LifeJourneyPage

### Files Added
- `src/components/GenericModal.jsx`
- `src/styles/generic-modal.css`
- `src/utils/dateUtils.js`

### Files Deleted
- `src/hooks/useFileUpload.js`
- `src/components/KnowledgeResurface.jsx`
- `src/App.css`
- `src/assets/react.svg`
- `src/assets/vite.svg`
- `src/constants/` (empty dir)

### Files Modified
- `src/pages/FinancePage.jsx`
- `src/pages/TrackerPage.jsx`
- `src/pages/LifeJourneyPage.jsx`
- `docs/ARCHITECTURE.md`
- `.gitignore`


## v4.21.0 — 2026-05-24
### Changed
- **Optional Journey & Onboarding Redirect Polish:**
  - Loại bỏ hoàn toàn cơ chế tự động chuyển hướng người dùng mới hoặc người dùng không có lộ trình đang hoạt động (active journey) sang trang `/journey`.
  - Loại bỏ logic kiểm tra lộ trình, cờ `vl_journey_redirected` và state `redirectToJourney` trong `AppShell` (`src/App.jsx`).
  - Dọn dẹp các biến và import không sử dụng (`useAuth`, `useActiveJourney`) trong `App.jsx`.
  - Cho phép người dùng tự do truy cập trang Today Tracker (`/tracker`), Inbox, Finance, Collect mà không bị chặn điều hướng.
  - TrackerPage vẫn giữ nguyên banner kêu gọi "Chọn lộ trình" ở dạng không ngăn cản (non-blocking) để người dùng có thể thao tác với thói quen tự do (custom habits) và nhiệm vụ.

## v4.20.1 — 2026-05-24
### Added
- **Smart Money Input Parsing & Configurable Currency Settings:**
  - Triển khai tệp tiện ích `src/utils/currencyUtils.js` để xử lý việc lưu trữ cấu hình tỷ giá USD và Toggle Auto-K trong `localStorage`.
  - Bổ sung cấu phần cấu hình "Cấu Hình Tiền Tệ & Chi Tiêu" trong tab Chung của trang Cài đặt để quản lý tỷ giá quy đổi USD ➔ VND và bật/tắt Auto-K (tự thêm 3 số 0).
  - Chuyển đổi các ô nhập số tiền (chi tiêu, đăng ký, ấp trứng) từ `type="number"` sang `type="text"` để hỗ trợ nhập tự do (ví dụ: `50`, `50k`, `89$`, `1.5m`).
  - Thêm dòng chữ Xem trước (Live Preview) mượt mà có phân tách hàng nghìn theo chuẩn VND (`50.000₫`, `2.260.600₫`) phía dưới các ô nhập tiền.
  - Tự động quy đổi ngoại tệ USD sang VND theo tỷ giá tùy chỉnh của người dùng, đồng thời tự động nối thêm ngữ cảnh gốc (ví dụ: `"(Quy đổi từ 89$)"`) vào ghi chú chi tiêu/tên đăng ký để lưu trữ vết.
  - Loại bỏ các khai báo hàm trùng lặp `formatVND` trong `InboxPage.jsx`, `FinancePage.jsx` và `IncubatorPage.jsx`.

## v4.20.0 — 2026-05-24
### Added
- **Inbox Quick Done Feature:**
  - Bổ sung nút "✓ Xong" bên cạnh "⚡ Task" cho từng inbox item tại danh sách chính và trong Reader view của chi tiết inbox item.
  - Tự động chuyển đổi inbox item thành một Task chính thức với trạng thái đã hoàn thành (completed) trong ngày hôm nay ngay lập tức.
  - Tự động lưu vết hoạt động `task_done` vào `activity_logs` để đồng bộ với Life Log heatmap và lịch sử cá nhân.
  - Tự động xóa/dọn dẹp nguồn inbox item ban đầu sau khi chuyển đổi thành công.
  - Hỗ trợ đầy đủ CSS Light/Dark mode thích ứng cho nút "✓ Xong" với gam màu xanh lục (green) dịu nhẹ.

## v4.19.9 — 2026-05-24
### Fixed
- **Light Mode Task Form Inputs & Buttons Visibility:**
  - Thiết lập các lớp CSS Light Mode cho lớp `.auth-input` trong `auth.css` để bảo đảm các viền (border) và nền (background) của ô nhập tên nhiệm vụ, mô tả, và ô nhập chuỗi ngày lặp lại hiển thị rõ ràng trên nền sáng.
  - Tách biệt và chuẩn hóa các lớp CSS trong `tracker.css` bao gồm `.task-item`, `.task-option-btn` (nút độ ưu tiên, lặp lại, và các nút chọn tần suất lặp lại), `.task-form-rec-panel`, `.task-desc-box`, và `.task-checkbox-btn`.
  - Thay thế toàn bộ mã màu nền/viền tối hardcode (inline style) trong `TaskListSection.jsx` bằng các lớp CSS có hỗ trợ Light Mode overrides tương ứng, giúp toàn bộ form và các nút bấm hiển thị trực quan sắc nét.

## v4.19.8 — 2026-05-24
### Fixed
- **CustomSelect & Title Input Alignment:**
  - Cập nhật hiển thị wrapper div của CustomSelect từ `display: inline-block` sang `display: inline-flex` và bổ sung `vertical-align: middle` nhằm loại bỏ khoảng trống biên (descender spacing) mặc định của trình duyệt.
  - Đồng bộ hóa kích thước bằng cách thiết lập chiều cao cố định `height: 38px !important` cho `.kb-custom-select.kb-type-select`, đảm bảo bộ chọn loại (Type Select) và ô nhập tiêu đề (.kb-editor__title) căn chỉnh hàng ngang chuẩn xác pixel-perfect.

## v4.19.7 — 2026-05-24
### Added
- **Unified Custom Dropdowns:**
  - Thay thế toàn bộ dropdown thẻ `<select>` mặc định của hệ điều hành bằng component `CustomSelect` kính mờ (glassmorphic) tuyệt đẹp tại Inbox page, Collect editor và Incubator execute modal.
  - Đồng bộ màu sắc, đường viền và tương phản chữ cho dropdown list trong cả 2 chế độ Sáng/Tối.
- **Task Overdue UX & Warning Badge:**
  - Bổ sung badge màu vàng vui nhộn `⏳ Nhanh lên sắp hết ngày rồi` cho các nhiệm vụ ngày hôm nay chưa hoàn thành để nhắc nhở và tạo động lực cho người dùng.

### Changed
- **Default Due Time:**
  - Mặc định giờ cho các nhiệm vụ mới tạo là `23:59` thay vì tự lấy giờ hiện tại (tránh việc nhiệm vụ lập tức biến thành quá hạn sau khi tạo).
  - Ẩn nhãn giờ `23:59` và `00:00` trên giao diện danh sách để hiển thị ngày gọn gàng.

### Fixed
- **isOverdue Logic:**
  - Cập nhật logic `isOverdue` trong `TaskListSection.jsx` bỏ qua giờ `23:59` và `00:00` của ngày hiện tại để tránh cảnh báo quá hạn sai lệch cho các nhiệm vụ cả ngày.
- **Style Refinements:**
  - Khắc phục lỗi hiển thị 2 viền (double borders) của custom select bằng cách loại bỏ viền/nền của thẻ div bọc ngoài `.kb-custom-select`.
  - Tăng độ tương phản (contrast) của viền các icon định dạng văn bản `.tp-btn`, dropdown `.tp-toolbar-dropdown` và bộ chọn màu `.tp-color-picker` trong chế độ Sáng (Light Mode) từ 0.18 lên 0.28.
  - Bổ sung viền rõ nét, padding và chiều cao cố định `38px` cho ô nhập tiêu đề bài viết `.kb-editor__title` ở cả hai chế độ Sáng/Tối. Đồng bộ hóa kích thước và căn chỉnh dòng (vertical alignment) hoàn hảo pixel-perfect với nút bấm custom select bên cạnh.

## v4.19.6 — 2026-05-24
### Fixed
- **Light Theme Usability & Borders:**
  - Khắc phục các đường viền (border outlines) và giao diện các nút điều hướng, ô tìm kiếm, bộ lọc trong chế độ Sáng (Light Theme) bị quá mờ hoặc biến mất hoàn toàn.
  - Đồng bộ và bổ sung viền rõ nét cho các nút chức năng ở Sidebar/Topbar (`.sidebar__theme-toggle`, `.topbar__theme-toggle`, `.nav-avatar`) và chỉnh nền trắng/indigo nhạt để nổi bật rõ ràng.
  - Sửa lỗi mờ và thiếu viền cho ô tìm kiếm (`.kb-search`), dropdown lọc (`.kb-sort`), bộ chọn loại (`.kb-type-select`), trường nhập nguồn URL (`.kb-editor__url`), input tạo nhóm (`.kb-create-group__input`), bộ chọn tag (`.kb-tag-input`), và bộ chọn nhóm (`.kb-group-picker`).
  - Refactor nút lọc task (`📌`) từ việc dùng inline styles sang class `.kb-task-filter-btn` để hỗ trợ hiển thị đường viền rõ nét và đổi màu linh hoạt khi được kích hoạt hoặc khi đổi sang chế độ Sáng (Light Mode).
  - Định nghĩa lại màu chữ tags trong Light Mode sang màu tím indigo rõ nét (`#4f46e5`) trên nền tag nhạt để tăng contrast và cải thiện khả năng đọc.
  - Sửa lỗi chữ màu trắng siêu mờ của nhãn định dạng (`🎨 Visual` và `✍️ MD`) trong Light Mode bằng các màu chữ tím đậm (`#6d28d9`) và xanh mòng két (`#0e7490`) có tương phản cao.
  - Khắc phục thanh tiến trình kinh nghiệm (`XpBar`) bị tàng hình trong Light Mode bằng cách hiển thị rõ rãnh tiến trình màu indigo (`rgba(99,102,241,0.16)`) và thanh điền tiến trình gradient rõ nét.
- **Layout & Alignment Updates:**
  - Tái cấu trúc khu vực chân trang của Sidebar: nhóm nút chuyển Theme và Avatar người dùng vào chung một hàng ngang `.sidebar__actions` thay vì xếp dọc lệch nhau. Sử dụng `justify-content: space-between` đẩy Avatar sang góc trái (dưới icon Ngọn lửa) và nút chuyển Theme sang sát lề phải bên ngoài để giao diện cân đối, gọn gàng.
- **Interactive Sorting Dropdown:**
  - Thay thế dropdown lựa chọn cách sắp xếp bài viết (`kb-sort`) từ thẻ `<select>` mặc định của trình duyệt (vốn bị đen/trắng lệch lạc tùy hệ điều hành) thành một menu popover tùy chỉnh (`.kb-sort-dropdown`) dạng kính mờ (glassmorphic) tuyệt đẹp và căn chỉnh thẳng hàng hoàn hảo.
  - Bổ sung thêm tùy chọn sắp xếp bài viết theo thứ tự ngược bảng chữ cái **Z → A** (`rev-alpha`) đáp ứng yêu cầu của người dùng.



## v4.19.5 — 2026-05-24
### Fixed
- **Task Filter Popover UX & Theme Sync:**
  - Khắc phục lỗi hiển thị của bộ lọc Task (`📌 Lọc theo Task`) bị đen sì, chữ tối màu không thể nhìn thấy gì khi chuyển sang chế độ Sáng (Light Mode).
  - Loại bỏ hoàn toàn các mã màu inline hardcode tối màu của popover. Thay thế bằng các class CSS động trong `collect.css` (`.kb-task-filter-popover`, `.kb-task-filter-item`, v.v.) tự động đồng bộ theo biến môi trường sáng/tối của hệ thống (`var(--bg-secondary)`, `var(--text-primary)`).
  - Tối ưu màu sắc của ô tìm kiếm, danh sách tác vụ và checkbox trạng thái trong popover hiển thị sắc nét trên cả 2 theme.

## v4.19.4 — 2026-05-24
### Fixed
- **ArticleCard List Styling & Borders in Light Theme:**
  - Khắc phục lỗi các đường viền bài viết không rõ ràng (quá mờ hoặc mất nét trên/dưới) trong chế độ Sáng (Light Theme).
  - Định nghĩa lại đường viền `.kb-card` sắc nét hơn (`1px solid rgba(99,102,241,0.16)`) và thiết lập nền trắng `#ffffff` thay vì trong suốt để các thẻ nổi bật rõ ràng trên nền trang.
  - Sửa lỗi vỡ border-radius khi render thẻ: chuyển từ CSS selector trực tiếp `.kb-card:first-child` sang selector thông qua div bọc (`.kb-list > div:first-child .kb-card`) do cấu trúc React component chứa wrapper.
  - Di chuyển thanh tác vụ hàng loạt (`inbox-bulk-bar`) ra ngoài thẻ container `.kb-list` để tránh ảnh hưởng đến các selector chọn phần tử đầu/cuối của danh sách bài viết.

## v4.19.3 — 2026-05-24
### Added
- **Format Badges on Article Card and ReaderView:**
  - Bổ sung nhãn định dạng trực quan (`🎨 Visual` hoặc `✍️ MD`/`✍️ Markdown`) hiển thị ngay tại dòng metadata của mỗi thẻ bài viết (`ArticleCard`) ở danh sách ngoài trang Knowledge Base.
  - Đồng bộ thiết kế nhãn định dạng trong `ReaderView` bằng cách sử dụng các CSS class dùng chung mới.
  - Định nghĩa các class màu sắc kính mờ riêng biệt trong `collect.css`: tím nhạt (`rgba(139,92,246,0.12)`) cho Visual Editor và xanh cyan (`rgba(6,182,212,0.12)`) cho Markdown Editor để dễ nhận diện tức thì.

## v4.19.2 — 2026-05-24
### Fixed
- **Markdown Editor Preview Reload:**
  - Khắc phục triệt để lỗi reload lại video/audio player hoặc iframe Google Drive ở khung Preview khi người dùng gõ chữ trong Markdown editor.
  - Chuyển `remarkPlugins={[remarkGfm]}` thành biến hằng số tĩnh `REMARK_PLUGINS` định nghĩa ngoài component để tránh việc ReactMarkdown hủy và khởi dựng lại (remount) toàn bộ cây DOM của preview trên mỗi keystroke.
  - Sử dụng `React.memo` với hàm so sánh tùy biến (custom comparison) cho các component `MediaPreview` và `CustomAudioPlayer` nhằm bỏ qua các thay đổi không liên quan đến tệp nguồn (chỉ re-render khi URL hoặc nội dung tệp thay đổi).
  - Tích hợp phát YouTube qua `MediaPreview` trong Markdown component `a` để thừa hưởng cơ chế memoization này.

## v4.19.0 — 2026-05-24
### Added
- **Custom Glassmorphic Audio Player:**
  - Thiết kế trình phát âm thanh HTML5 tùy chỉnh dạng kính mờ (glassmorphism) tuyệt đẹp thay thế cho player mặc định của trình duyệt hoặc iframe đen của Drive.
  - Tích hợp cơ chế tự động chuyển đổi thông minh (error fallback): tự động hiển thị iframe Drive nếu stream trực tiếp thất bại (do phân quyền/cookies).
- **Markdown Mode Format Toggles:**
  - Hỗ trợ đầy đủ các nút chuyển đổi định dạng (`🎵 Dạng audio`, `📺 Dạng video`, `📁 Dạng Drive`) ngay trên player ở khung Preview của Markdown Editor.
  - Khi click chuyển đổi, hệ thống sẽ tự động tìm kiếm và thay đổi link tương ứng trực tiếp trong textarea viết Markdown ở bên trái (thêm `#audio` / `#video` hoặc xóa tag).
  - Tự động gắn tag `#audio` khi người dùng chèn audio qua nút công cụ 🎵 trên toolbar của Markdown editor.

## v4.18.1 — 2026-05-24
### Fixed
- **Source Link Truncation:** Giới hạn chiều dài của link nguồn (`.kb-reader__source`) hiển thị tối đa 3 dòng bằng cơ chế CSS line-clamp và tự động bẻ chữ (`word-break: break-all`) để tránh tình trạng URL siêu dài (như log terminal) che hết giao diện bài viết.
- **TrackerSection React Keys:** Sửa lỗi thiếu prop `key` trên thẻ Fragment ở vòng lặp render tiến độ tuần trong `TrackerSection.jsx` nhằm loại bỏ cảnh báo lỗi trong console của browser.

## v4.18.0 — 2026-05-24
### Added
- **Advanced Media Classification System:**
  - Tích hợp `getMediaType`, `stripMediaTag`, `isYoutubeUrl`, và `getYoutubeEmbedUrl` vào `mediaUtils.js` để tự động nhận dạng định dạng các link YouTube, YouTube Shorts, Google Drive, direct audio, và direct video.
  - Hỗ trợ parser YouTube Shorts tự động chuyển đổi định dạng link `youtube.com/shorts/...` sang link nhúng `youtube.com/embed/...`.
- **Unified MediaPreview Player:**
  - Giao diện phát đa phương tiện thống nhất với switch-case phân loại các dạng file.
  - Tự động điều chỉnh chiều cao linh hoạt cho Google Drive (90px cho audio, 360px cho video/preview chung).
  - Bổ sung nút bấm chuyển đổi định dạng trực quan (`🎵 Dạng audio`, `📺 Dạng video`, `📁 Dạng Drive`) giúp người dùng thay đổi trực tiếp trên player và đồng bộ tức thì vào database.
- **Tiptap MediaNode Extension:**
  - Tạo mới `MediaNode.js` thay thế cho `AudioNode.js` lỗi thời. Sử dụng `ReactNodeViewRenderer` để nhúng trực tiếp `<MediaPreview>` với các nút chuyển đổi vào visual editor.
  - Hỗ trợ cơ chế tương thích ngược (Backward Compatibility) tự động migrate cấu trúc JSON bài viết từ `audioBlock` sang `mediaBlock` hoàn toàn trên client mà không cần chạy SQL migration.
- **Format Selector Pills in Editor:** Bổ sung bộ chọn dạng pill ở ô nhập link nguồn của editor giúp người dùng gắn tag định dạng thủ công (`#audio` hoặc `#video`) một cách thuận tiện.

## v4.17.0 — 2026-05-24
### Added
- **MediaPreview Component:** Phát triển component React dùng chung `src/components/MediaPreview.jsx` để tập trung hóa toàn bộ logic hiển thị trình phát đa phương tiện. Hỗ trợ tự động phân loại tệp (Audio/Video) và nhà cung cấp (Google Drive vs Direct Link).
- **Compact Audio Player Design:**
  - Nhúng Google Drive Audio thông qua `<iframe>` với chiều cao thu nhỏ (`height="90px"`) để hiển thị giao diện thanh điều khiển phát nhạc tinh gọn của Google mà không bị khoảng đen thừa của khung phát video.
  - Sử dụng thẻ `<audio>` nguyên bản của HTML5 thay thế cho thẻ `<video>` cho các tệp âm thanh trực tiếp (đường dẫn ngoài Google Drive) để hiển thị thanh phát nhạc trực quan và tiết kiệm diện tích.
  - Bổ sung viền thủy tinh (glassmorphic border) và bóng mờ nhẹ (`box-shadow`) cho khung iframe để đồng bộ với ngôn ngữ thiết kế chung của hệ thống.
- **Visual Editor Sync:** Cập nhật Tiptap `AudioNode` sử dụng khung hiển thị `iframe` 90px tương tự đối với tệp Drive âm thanh và thẻ `<audio>` đối với các tệp âm thanh trực tiếp khác.
- **Manual Audio Override:** Cập nhật `isAudioUrl` hỗ trợ tự động phát hiện tham số `type=audio` hoặc mã neo (hashtag) như `#audio` hoặc `#podcast` ở cuối URL nguồn. Giúp người dùng có thể tự cấu hình ép buộc hiển thị thanh phát nhạc thu nhỏ (chiều cao 90px) khi dán các liên kết Google Drive bằng cách thêm ký tự `#audio` vào cuối đường dẫn.

## v4.16.3 — 2026-05-24
### Fixed
- **Google Drive Preview:** Bổ sung helper `extractDriveFileId` và cập nhật `extractDriveDirectUrl` để chuyển đổi link Google Drive sang định dạng `/uc?id=FILE_ID` chuẩn xác hơn thay vì hardcode `authuser=0` và `export=download`. Điều này khắc phục lỗi 403 Forbidden đối với người dùng đăng nhập nhiều tài khoản Google đồng thời và loại bỏ các header bắt buộc tải file (download attachment).
- **Google Drive iframe Embedding:** Cập nhật hiển thị link Google Drive trong `CollectPage` (Markdown + Reader View) và Tiptap `AudioNode` (Visual Editor) sang thẻ `<iframe>` trỏ tới `/preview`. Điều này giải quyết triệt để các rào cản về CORS và chặn cookie bên thứ ba (third-party cookies) trong Chrome.

## v4.16.2 — 2026-05-24
### Changed
- **Documentation:** Bổ sung quy chuẩn đặt tên file upload (`LifeHub_{folder}_{yyyyMMdd}_{HHMMSS}_{hex6}.{ext}`) vào tài liệu `FEATURES.md` để đồng bộ chuẩn mực thiết kế.

## v4.16.1 — 2026-05-24
### Changed
- **Unified Upload Architecture:** Cập nhật `api/upload.js` để định tuyến 100% tất cả các loại file (ảnh, audio, video, pdf) lên Google Drive thông qua Service Account, thay vì cơ chế Hybrid (Imgur + Drive) trước đó.
- **Direct Drive URLs:** Định dạng lại Google Drive link trả về từ `open?id=...` thành `uc?export=view&id=...` giúp trình duyệt có thể render trực tiếp hình ảnh thông qua thẻ `<img>` mà không bị lỗi hiển thị.
- Cập nhật `.env.local.example` và tài liệu hệ thống loại bỏ các dependency về Imgur và R2, hoàn toàn quy chuẩn về một backend lưu trữ duy nhất.

## v4.16.0 — 2026-05-23
### Added
- **Hybrid Storage Architecture:** Updated `/api/upload.js` to route image uploads to Imgur and audio/video/document uploads to Google Drive via a Service Account.
- **Global Mini Player:** Implemented `GlobalAudioPlayer.jsx` to float at the bottom of the screen. Randomly auto-plays podcasts using the new `useRandomPodcast.js` hook.
- **Universal Google Drive Parser:** Added helpers `extractDriveDirectUrl` to parse any Google Drive sharing links into direct stream URLs.
- **Tiptap Audio/Video Node:** Extended `AudioNode` with PasteRules to automatically intercept Google Drive links and standard audio links, rendering an inline media player.
- **Reader View Media Player:** `CollectPage` now renders a native audio/video player if the item type is `podcast` or its source URL is a media/Drive link.

## v4.15.0 — 2026-05-23
### Changed
- **Knowledge Base Categories (JSON Refactor):** Consolidated `TYPES` array from `InboxPage` and `CollectPage` into a central static JSON file `src/data/knowledge.json`.
- **Inbox UI Refactor:** Replaced inline classification buttons with `<select>` dropdowns in `InboxPage` (Detail View, Inline Menu, Bulk Actions) to save space and match the unified types.
- **Collect UI Refactor:** `CollectPage` now dynamically builds `TYPE_META` from `knowledge.json`.
- **SubNotes UX Improvement:** Redesigned the "Thêm ghi chú" (Add sub-note) section in the Knowledge Reader View to behave like Confluence (inline expandable comment box instead of a toggle button).
- **Knowledge Categories Config:** Removed `link` type and replaced `emotion` type with `podcast` type in `knowledge.json` as part of the Audio prep.
### Fixed
- **ReaderView Light Mode Contrast:** Fixed invisible dividers and borders in Light Theme for the ReaderView and SubNotes section.

## v4.14.0 — 2026-05-18
### Added
- **KB Category: Giải trí (Entertainment):** New `entertainment` type with 🎮 Gamepad2 icon (red). Use for anime, music, movies, games.
- **KB Category: Cảm xúc (Emotion):** New `emotion` type with ❤️ Heart icon (pink). Use for healing, reflections, diary, emotional content.

### Changed
- **Removed `link` type:** Links merged into `note`. URL field preserved — no data loss.
- **Merged `knowledge` + `experience` + `learn`:** All consolidated into single `learn` type ("Học"). Covers learning material, knowledge articles, lessons, and experiences.
- **SQL Migration:** `migration_v4.14.0_collection_types.sql` — migrates `link→note`, `experience→learn`, `knowledge→learn`, restructures CHECK constraint (8 types).

### Fixed
- **DB ↔ UI type desync:** The DB CHECK constraint only allowed 6 types but the UI had 8+. Now all 9 types are aligned.

---

## v4.13.1 — 2026-05-18
### Changed
- `docs/PLAN.md` — Version header synced `v4.5.4` → `v4.13.0`, added v4.9.0–v4.13.0 to Semantic Version Map.
- `docs/ARCHITECTURE.md` — Version header synced `v4.11.0` → `v4.13.0`. Removed 3 ghost entries (`DailyTimeline.jsx`, `DailyReview.jsx`, `useLinkMeta.js` — deleted v4.7.0/v4.7.1). Added 5 missing CSS files + `DatePickerPopover.jsx`. Fixed `useMoodSkip.js` + `habits.json` descriptions (mood removed v4.10.1).
- `docs/FEATURES.md` — Cleaned stale `DailyTimeline` ref in Life Log section, cleaned `DailyReview` ref in Sidebar Widgets section (deleted v4.7.1).
- `docs/TASKS.md` — Fixed v4.12.0 status `IN PROGRESS` → `✅ DONE`.

---

## v4.13.0 — 2026-05-17
### Added
- **Postcard Gallery:** Quote-type KB items now render as gradient-backed postcard cards (2-column grid) instead of standard article list. 8-color gradient palette, serif italic typography, line-clamp truncation with fade.
- **PostcardCard component:** Large quote text display, author attribution from title, audio badge detection, responsive (1-col on mobile).
- **QuoteWidget KB integration:** `QuoteWidget` now accepts optional `kbQuotes` prop — KB quote items appear in random rotation alongside system quotes on the Knowledge Base page.

### Changed
- `src/pages/CollectPage.jsx` — Added PostcardCard component, PostcardGrid rendering when `typeFilter === 'quote'`, empty state with 💬 icon, kbQuotes passed to QuoteWidget.
- `src/components/QuoteWidget.jsx` — Accepts `kbQuotes` prop, merges KB quote items into shuffle pool (backward-compatible).
- `src/styles/collect.css` — Postcard gallery CSS (gradients, typography, hover lift, truncation fade, light mode overrides, responsive grid).

---

## v4.12.0 — 2026-05-10
### Added
- **Media in KB Articles (Phase 1):** Image + YouTube support for both Tiptap Visual and Markdown editors.
  - Tiptap: `@tiptap/extension-image` + `@tiptap/extension-youtube` with toolbar buttons (🖼️ + 🎥)
  - Slash commands: `/image` and `/youtube` for quick insertion
  - Markdown: auto-detect YouTube URLs → embed iframe, audio URLs → native player, responsive images
  - CSS: 16:9 responsive video embeds, styled audio players, responsive images
- **Media Utils:** `src/utils/mediaUtils.js` — shared YouTube ID extraction + audio URL detection
- **Upload API (Phase 2):** `api/upload.js` — Vercel serverless proxy to Cloudflare R2 (AWS Sig V4, zero external deps). `useFileUpload.js` hook.
- **UrlInputPopover (Phase 3):** Shared ClickUp-style popover component — replaces `window.prompt()` for Image/YouTube URL input. Labeled input, Hủy/Chèn buttons, Escape/click-outside close, glassmorphism dark/light.
- **QuoteWidget (Phase 4):** Dynamic inspirational quote widget with daily-seeded selection (different quote per page), 🔀 shuffle with crossfade animation, optional audio playback. Mounted on Today, Inbox, Knowledge pages.
- **AudioNode (Phase 5):** Custom Tiptap extension for inline audio players. Toolbar 🎵 + `/audio` slash command + styled player block.
- **User Quotes (Phase 6):** `inspirational_quotes` Supabase table + `useQuotes.js` hook with CRUD and graceful fallback.
- **Imgur Auto-Upload (Phase 7):** `api/upload.js` refactored — dual provider (Imgur auto for images, R2 for audio). Paste/drop images in Tiptap → auto upload + insert.
- **Quote Manager UI (Phase 7):** New Settings tab "Quotes" — add/edit/delete/toggle personal quotes, view system quotes. `SettingsPage.jsx` + CSS.

### Changed
- `src/components/SlashCommand.jsx` — 3 new slash items (Image, YouTube, Audio), no `window.prompt()`
- `src/components/TiptapEditor.jsx` — AudioNode extension + 🎵 toolbar + paste/drop image auto-upload + UrlInputPopover
- `src/pages/TrackerPage.jsx` — Replaced inline hardcoded quote with `<QuoteWidget>`
- `src/pages/InboxPage.jsx` — Added QuoteWidget between quick-add and items list
- `src/pages/CollectPage.jsx` — QuoteWidget + UrlInputPopover (Markdown toolbar: **all `window.prompt` removed**)
- `src/pages/SettingsPage.jsx` — New "Quotes" sidebar tab + QuoteManagerSection component

---

## v4.11.0 — 2026-05-10
### Added
- **Knowledge Groups (M:N):** New organizational layer for Knowledge Base. Users can create named groups (with emoji) and assign articles to multiple groups simultaneously (Many-to-Many). Includes full drill-down view with contextual search, breadcrumb navigation, and group management.
- **Sub-Notes (Threaded Notes):** Personal annotations attached to KB articles. Thread-style notes for book reading highlights, follow-up thoughts, and review notes. Inline editing with Ctrl+Enter to save.
- **Group Picker (Editor):** Searchable group selector with inline creation — type a new name and create group instantly without leaving the editor.
- **Group Badge (Article Cards):** Articles show group badges in list view. Click a badge to navigate directly to that group's drill-down view.
- **Delete UX:** Deleting a group only removes the link (articles preserved). Separate "Delete All" option with strong confirmation for destructive delete.

### Database
- `knowledge_groups` table — user-created folders (title, emoji, description)
- `collection_groups` junction table — M:N link between collections and groups (CASCADE delete)
- `collection_notes` table — threaded sub-notes per article
- Migration: `data/migration_v4.11.0_knowledge_groups.sql`

### Files Added
- `src/hooks/useKnowledgeGroups.js` — CRUD groups, link/unlink articles
- `src/hooks/useCollectionNotes.js` — CRUD sub-notes

### Files Modified
- `src/hooks/useCollections.js` — Added collection_groups join to fetchItems
- `src/pages/CollectPage.jsx` — 📁 Nhóm tab, GroupPicker, SubNotesSection, group badges
- `src/styles/collect.css` — Group cards, breadcrumb, picker, sub-notes styles

---

## v4.10.1 — 2026-05-10
### Changed
- **DatePicker — Always-visible time input:** Time input now always shown (removed "Thêm giờ" toggle). Defaults to current local time (`HH:MM`) when opening picker. "Bây giờ" quick-set button added.
- **DatePicker — Start-time semantics:** Header label changed from "📅 Khi nào" → "📅 Bắt đầu lúc" to clarify the date/time represents when user should START the task, not a deadline.
- **Task default time:** If user doesn't explicitly set a time, defaults to `00:00` (midnight = "start of day / unspecified"). Previously stored as `null`.
- **Task card time badge:** `⏰` badge only shows for tasks with explicitly set time (not `00:00`).
- **Notification logic:** Service Worker skips `00:00` tasks for notifications — only tasks with user-set times trigger reminders.

### Fixed
- **Recurring task spawn bug:** `spawnRecurringTask` was referencing deleted columns `energy_level`/`duration_est` (dropped in v4.9.0). Fixed to use `priority` instead — spawned tasks now inherit the original's priority level.

### Added
- `dp-time__now-btn` CSS class for the "Bây giờ" quick-set button in DatePicker.
- `hideTime` prop on `DatePickerPopover` for contexts where time input should be hidden.
- `nowHHMM()` helper function in DatePicker and TaskListSection.
- **DatePicker mobile responsive:** Bottom-sheet layout on ≤520px, shortcuts hidden (calendar only), safe-area for notch phones.
- **Task card mobile overflow:** Action buttons (📅 ✏️ 🔗 🗑) collapse into `⋯` overflow dropdown on ≤520px. Click-outside auto-close.
- `task-actions--desktop` / `task-actions--mobile` CSS visibility toggle.
- `.task-overflow-menu` / `.task-overflow-item` dropdown styles (dark/light).

### Removed
- **Mood Tracker Feature:** Completely purged the "😊 Tâm Trạng Hôm Nay" feature to simplify the architecture. Removed `useMoodLog`, `MoodTrendChart`, and mood-related UI from `TrackerPage`, `DashboardPage`, `LifeLogPage`, and `JourneyDetailPage`.
- **Database:** Prepared SQL migration to drop `mood_logs` table (`data/migration_v4.10.1_drop_mood.sql`).

### Files Modified
- `src/components/DatePickerPopover.jsx` — always-visible time, smart defaults, label change
- `src/components/TaskListSection.jsx` — default dueTime to now, hide 00:00 badges, mobile overflow menu
- `src/hooks/useUserTasks.js` — default due_time to '00:00', filter SW sync, fix spawn columns
- `src/styles/datepicker.css` — .dp-time__now-btn + mobile bottom-sheet layout
- `src/styles/global.css` — task overflow menu styles (dark/light)
- `src/styles/dashboard.css`, `src/styles/calendar.css` — removed mood-related classes
- `src/data/habits.json` — removed `moods` object
- `docs/FEATURES.md`, `docs/ARCHITECTURE.md`, `docs/DATABASE.md` — purged mood tracker refs
- `data/migration_v4.10.1_drop_mood.sql` — new migration file
- `public/sw.js` — skip 00:00 notifications
- `package.json` — version bump → 4.10.1

## v4.10.0 — 2026-05-09
### Added
- **DatePickerPopover:** ClickUp-style date picker with quick shortcuts (Hôm nay, Ngày mai, Tuần sau, 2/4/8 tuần) + mini calendar grid.
- **Quick date edit:** 📅 button on each task card to change due date instantly via popover.
- New CSS: `src/styles/datepicker.css`

### Changed
- **Task forms:** Replaced native `<input type="date">` + `<input type="time">` with DatePickerPopover trigger button in both Add and Edit forms.
- **Task card actions:** Replaced 🔄 rollover button with 📅 quick date picker.

## v4.9.0 — 2026-05-09
### Changed
- **Task Priority:** Replaced Energy Level (⚡🔋🪫) + Duration Estimate (5p-2h+) with 5-level Priority system (⬇️ Rất thấp → ⚡ Khẩn cấp).
- **Label clarity:** `📅 Ngày` → `📅 Khi nào` to clarify due date meaning.

### Removed
- Energy Level selector (add/edit/view badges)
- Duration Estimate selector (add/edit/view badges)
- Energy Filter chips bar
- DB columns: `energy_level`, `duration_est` (via migration)

### Added
- `priority SMALLINT` column in `user_tasks` (0=None, 1-5)
- Priority selector in Add + Edit forms
- Priority badge on task cards

## v4.8.0 — 2026-05-09
### Changed
- **Incubator UI Redesign:** Replaced single-list + archive toggle with 2-tab layout (🥚 Đang ấp / 🗑 Đã bỏ qua).
- **Card Actions:** Action buttons (Thực thi, Dời, Bỏ) now shown directly on each card instead of hidden in detail view.
- **Abandoned Tab:** Items can be restored (♻️ Khôi phục) or permanently deleted (🗑 Xóa vĩnh viễn).
- **Add Button:** Redesigned with dashed border style for clearer visual hierarchy.

### Added
- `useIntentions.restoreIntention()` — Restores abandoned intentions back to incubating status with activity log.

## v4.7.3 — 2026-05-09
### Fixed
- **Inbox → Task (card view):** `handleToTask` now includes `item.body` in description — previously only passed `item.url`, losing long text content.
- **Incubator → Task (Execute):** Now composes a rich Markdown description with all metadata (💰 cost, ⏱ time, 💡 original reason, 📜 history logs, 📝 description) instead of only `original_reason`.
- **Incubator → Expense date:** Replaced stale `todayStr` closure with `localDateStr()` call to prevent wrong date when app stays open overnight.

## v4.7.2 — 2026-05-09
### Added
- **Incubator Description Field:** `intentions` table now supports a `description` column for long-form content.
- **Incubator Detail UI:** Detail view renders Markdown descriptions. Editor features a split-pane (Write/Preview) layout.
- **Incubator Cards:** Added `📝 Có mô tả` badge indicator.
### Changed
- **Inbox "Ấp Trứng" Action:** Now perfectly maps the item's `body` and `url` to the new `description` field in `intentions`.

## v4.7.1 — 2026-05-09
### Removed
- **`DailyReview` widget** — Removed from Sidebar (`Navbar.jsx`) to reduce UI clutter.
- **`DailyReview.jsx`** — Component completely deleted.

## v4.7.0 — 2026-05-09

### Removed (Dead Code Cleanup)
- **`DailyTimeline.jsx`** — dead component, no import anywhere in codebase
- **`useLinkMeta.js`** — dead hook calling non-existent `/api/meta` endpoint
- **`XP_REWARDS.duo_streak`** — unused constant for unimplemented Team Mode
- **`useLinkMeta` import/usage** in `InboxPage.jsx` — always silently failed
- **Life Journey default events** — replaced hardcoded personal demo data with empty array

### Changed
- **`QuickCapture.jsx`** — rewrote to use `useCollections.addItem()` instead of raw Supabase insert. Now uses `<textarea>` with Shift+Enter for newlines. Added auto-split logic for long text (>25 words → title truncation + body preservation).

### Files Modified
- `src/components/DailyTimeline.jsx` — DELETED
- `src/hooks/useLinkMeta.js` — DELETED
- `src/pages/InboxPage.jsx` — removed useLinkMeta import + destructuring
- `src/hooks/useXpStore.js` — removed duo_streak from XP_REWARDS
- `src/hooks/useLifeJourney.js` — DEFAULT_EVENTS = []
- `src/components/QuickCapture.jsx` — full rewrite (useCollections + textarea)
- `src/styles/quick-capture.css` — textarea support (resize, min-height)
- `docs/FEATURES.md` — removed DailyTimeline reference from Life Log

---



### Added
- **Incubator Detail View:** Click any intention card to open a full detail panel with title, reason, cost/time estimates, meta info, and timeline history. Inline edit mode via "✏️ Sửa" button. Action bar at bottom (Thực thi / Dời lại / Bỏ qua).

### Changed
- **Incubator cards:** Now clickable with hover lift effect. Action buttons moved from card to detail panel for cleaner card UI.
- **Incubator edit flow:** Replaced small edit modal with inline editing in the detail panel.

### Files Modified
- `src/pages/IncubatorPage.jsx` — detail view state, handlers, panel UI
- `src/styles/incubator.css` — detail panel styles, clickable card hover, light mode

---

## v4.6.0 — 2026-05-09

### Added
- **Inbox Detail View:** Click any inbox item to open an inline reader view (reusing Knowledge Base `kb-reader` CSS) with rendered Markdown, metadata, and action buttons (📌 Task, ✏️ Sửa, 🗑 Xóa). Edit mode uses KB-style split-pane (✍️ Write / 👁 Preview).
- **Inbox Description:** Quick-add form now has a 📝 toggle to add an optional description when creating inbox items. Body preview shown on item cards.
- **Settings Profile Section:** New "Hồ sơ" tab in Settings with sidebar navigation. Users can edit display name, email, and bio. Email duplicate check on save.
- **Settings Sidebar:** Extensible sidebar navigation in Settings page ("Chung" + "Hồ sơ"). Responsive — collapses to horizontal tabs on mobile.
- **Auth Form Improvements:** Signup now accepts email as username (auto-fill email field). Smart display_name fallback. Email duplicate check on registration.

### Changed
- **Inbox detail architecture:** Replaced `@uiw/react-md-editor` overlay with inline reader/editor views reusing KB CSS classes (`kb-reader`, `kb-editor`, `kb-split`, `kb-prose`). Bundle size reduced from 915KB → 19.7KB.
- **Quick-add form layout:** Wrapped in row container to accommodate description toggle button.
- **Inbox item cards:** Now clickable (cursor pointer). URL links use `stopPropagation` to avoid opening detail view when clicking links.

### Files Modified
- `src/pages/InboxPage.jsx` — detail view + description toggle + body preview
- `src/styles/inbox.css` — detail panel, desc toggle, body preview, clickable items
- `src/pages/SettingsPage.jsx` — sidebar layout + profile section
- `src/styles/settings.css` — sidebar + profile styles
- `src/components/AuthModal.jsx` — smart signup form
- `src/contexts/AuthContext.jsx` — (no changes, hooks already support body)

---

### Changed
- **`DATABASE.md` overhaul (P0):** Removed 560-line stale SQL block containing 6 phantom tables (`teams`, `reactions`, `quiz_attempts`, `daily_challenge_completions`, `partner_queue` + their RLS policies). Replaced with concise Table Inventory reference to `schema_v4.4.0.sql` as single source of truth.
- **`friendships` marked ARCHIVED:** Entity Overview and Table Inventory now clearly label `friendships` as `[ARCHIVED v3.0.0]`. Table exists in production but is not used by any active code.
- **`user_tasks.collection_id` documented as DEPRECATED:** Added Deprecated Columns section in DATABASE.md. Column superseded by `task_collections` junction table (M:N, v4.5.0). Will be DROPped in v5.0.

### Fixed
- **Habit sort_order not persisted (P1):** `useCustomHabits.reorderHabits()` now batch-updates `sort_order` column in Supabase (fire-and-forget). Previously reorder was UI-only and lost on page refresh. Fetch query now orders by `sort_order ASC, created_at ASC`.

### Files Modified
- `docs/DATABASE.md` — complete rewrite of SQL block + Entity Overview cleanup
- `src/hooks/useCustomHabits.js` — sort_order persist + fetch order + rowToHabit mapping
- `docs/TASKS.md` — v4.5.4 section
- `CHANGELOG.md` — this entry
- `package.json` — version bump → 4.5.4

---

## v4.5.3 — 2026-05-07

### Changed
- **`useCollections.js` JSDoc:** Fixed stale type list — removed deprecated `'want'`, added missing `'note'` to match DB CHECK constraint.
- **`reset_user_data.sql`:** Synced with v4.5.0 schema — added `DELETE FROM task_collections` (was missing), updated table count 24 → 25.

### Removed
- **`placeholder-page.css`:** Orphan CSS with zero imports — dead code from early development.

### Archived
- **`docs/TEAM_DESIGN.md`** → `docs/_archived/` — Team feature fully archived, design doc orphaned.
- **`docs/implementation_plan.md.resolved`** → `docs/_archived/implementation_plan_ai_v3.md` — Resolved AI roadmap from v3.x era.
- **`Chương Trình Kỷ Luật.pdf`** → `docs/_archived/Chuong_Trinh_Ky_Luat.pdf` — Non-code file removed from repo root.
- **`dist/` directory** — Stale build output cleaned (already in .gitignore).

---

## v4.5.2 — 2026-05-07

### Fixed
- **3 empty files recovered:** `useUserTasks.js`, `useCollections.js`, and `LinkKBModal.jsx` were corrupted to 0 bytes in commit `d7c29de`. Restored from `cfff3b2` and re-applied v4.5.0/v4.5.1 upgrades.
  - `useUserTasks.js` — Restored + re-added `task_collections` embedded select with fallback, `linkCollection()`, `unlinkCollection()`, `_collections` array on each task.
  - `useCollections.js` — Restored + re-added `task_collections(task_id)` join for `_linkedTaskIds`/`_linkedTaskCount`, 2-step fallback (full → tags-only → plain).
  - `LinkKBModal.jsx` — Rebuilt from scratch: search + checkbox modal, max 10 results, searches title + body_text/body, linked items sorted first, glassmorphism UI.
- **Deprecated meta tag:** Replaced `<meta name="apple-mobile-web-app-capable">` with `<meta name="mobile-web-app-capable">` in `index.html` to fix Chrome deprecation warning.

### Files Modified
- `src/hooks/useUserTasks.js` — restored + v4.5.0 upgrades
- `src/hooks/useCollections.js` — restored + v4.5.0 upgrades
- `src/components/LinkKBModal.jsx` — rebuilt from spec
- `index.html` — meta tag fix

---

## v4.5.1 — 2026-05-03

### Fixed
- **useUserTasks query crash:** Embedded select `task_collections(...)` returns 400 when junction table not yet created. Added graceful fallback → retry with plain `select('*')`. Tasks now load even without migration.
- **useCollections query crash:** Same `task_collections` join failure. Fallback now retries without `task_collections` (keeps `collection_tags` join), then falls back to plain `select('*')` if both fail.
- **LinkKBModal empty state:** Modal showed "Chưa có bài viết" because `useCollections()` in `TaskListSection` never called `fetchItems()`. Added `useEffect` to trigger `fetchCollections({})` when modal opens (`linkTaskId` set).
- **LinkKBModal search:** Now searches both `title` AND `body_text`/`body` fields (previously title only).
- **profiles INSERT RLS policy missing:** Signup "Database error saving new user" caused by missing INSERT policy on `profiles` table. Added `profiles_insert_own` policy.

### Changed
- **LinkKBModal max results:** Reduced from 20 → 10 for cleaner UX. Scroll for overflow.
- **Settings in avatar dropdown:** Added "⚙️ Cài Đặt" menu item between "Phím Tắt" and "Đăng Xuất" in user avatar dropdown.
- **Edit form KB link button:** Added 🔗 link KB button inside task edit form (opens LinkKBModal inline).
- **Add form KB hint:** Shows "💡 Tạo xong nhiệm vụ rồi nhấn 🔗 để liên kết bài viết Knowledge" in add form.
- **CollectPage Task Filter:** Replaced inline chip row with 📌 icon button + dropdown popup in toolbar. Click-outside auto-close. Scrollable task list.
### Files Modified
- `src/hooks/useUserTasks.js` — fallback query
- `src/hooks/useCollections.js` — 2-step fallback query
- `src/components/LinkKBModal.jsx` — search body, max 10
- `src/components/TaskListSection.jsx` — fetchCollections trigger, edit form 🔗 button, add form hint
- `src/components/Navbar.jsx` — Settings in avatar dropdown
- `data/schema_v4.4.0.sql` — profiles INSERT policy
- `package.json` — version bump → 4.5.1

---

## v4.5.0 — 2026-05-03

### Added
- **Task ↔ Knowledge Base Many-to-Many:** Tasks can now link to MULTIPLE Knowledge Base articles, and each article can be linked to multiple tasks. Replaces the old 1:1 `collection_id` FK.
  - `task_collections` junction table [NEW] — `(task_id, collection_id)` composite PK + RLS + CASCADE delete
  - `useUserTasks.linkCollection(taskId, collectionId)` [NEW] — optimistic junction insert
  - `useUserTasks.unlinkCollection(taskId, collectionId)` [NEW] — optimistic junction delete
  - Embedded Supabase select — 1 query fetches tasks WITH linked collections (no N+1)
- **LinkKBModal component** [NEW] — Search + checkbox modal to link/unlink Knowledge articles to a task. Max 20 search results. Linked items sorted first.
- **CollectPage Task Filter:** New `📌 Task:` filter chip row — filter Knowledge articles by linked task. Shows only active (pending) tasks.
- **CollectPage Task Badge:** Each article card shows `📌 N tasks` badge when linked to tasks.

### Fixed
- **ArticleCard Tiptap excerpt:** When `body_text` is empty (pre-migration articles), ArticleCard now extracts plain text from Tiptap JSON content instead of showing raw JSON.

### Changed
- `useUserTasks.js` — Fetch uses embedded select `task_collections(collection_id, collections(id, title, type))`. Each task exposes `_collections` array.
- `useCollections.js` — Fetch includes `task_collections(task_id)` join. Items expose `_linkedTaskIds` array and `_linkedTaskCount`.
- `TaskListSection.jsx` — Badge `🔗 KB` → `🔗 N bài`. New 🔗 button per task opens LinkKBModal. Imports `useCollections` + `LinkKBModal`.
- `CollectPage.jsx` — `pendingTasks` destructured from `useUserTasks`. `filterTaskId` state + filter logic. Task filter chip row. ArticleCard excerpt fix.

### Database
- `data/schema_v4.4.0.sql` — v4.5.0 section: `task_collections` table + RLS + index + data migration from `user_tasks.collection_id`
- **Migration:** Run the v4.5.0 section of `schema_v4.4.0.sql` in Supabase SQL Editor BEFORE deploying frontend v4.5.0

### Files Modified
- `src/hooks/useUserTasks.js`
- `src/hooks/useCollections.js`
- `src/components/TaskListSection.jsx`
- `src/components/LinkKBModal.jsx` [NEW]
- `src/pages/CollectPage.jsx`
- `data/schema_v4.4.0.sql`
- `package.json` — version bump → 4.5.0

---

## v4.4.0 — 2026-05-02

### Fixed
- **IncubatorPage Execute Modal crash:** `EXPENSE_DATA.map()` called on object root instead of `.categories` array. Also fixed field names `cat.id`→`cat.key`, `cat.name`→`cat.label`. Without this fix, selecting "💰 Ghi nhận Chi tiêu" in Execute Modal would throw `TypeError`.
- **Subscription monthly cost miscalculation:** `getMonthlyCost()` returned full cycle amount for `3month` and `6month` subscriptions instead of dividing by 3 and 6 respectively. A 300k/3-month sub now correctly shows 100k/month.

### Added
- **Task ↔ Knowledge Link:** Tasks can now reference a Knowledge Base item via `collection_id` FK. Create linked tasks from the Knowledge reader view (📌 Task button). Tasks with links show a clickable 🔗 KB badge.
  - `migration_v4.4.0_task_knowledge_link.sql` [NEW] — `ALTER TABLE user_tasks ADD COLUMN collection_id UUID REFERENCES collections(id)`
  - `useUserTasks.addTask()` accepts optional `collectionId`
  - `CollectPage.jsx` ReaderView — 📌 Task action button
  - `TaskListSection.jsx` — 🔗 KB badge with navigate-to-collect
- **Inbox Bulk Actions:** Toggle "☑ Chọn nhiều" mode → checkboxes appear on each item. Bulk classify (📂 picks type for all selected) and bulk delete (🗑). Select all/none toggle. Activity log for bulk operations.
- **Activity Log for Inbox:** `handleClassify()` and `handleSnooze()` now log to activity_logs for traceability in Life Log heatmap/timeline.

### Changed
- `useSubscriptions.js` — `getMonthlyCost()` now handles all 4 cycles correctly
- `InboxPage.jsx` — Bulk mode state + UI + handlers + activity log integration
- `CollectPage.jsx` — Import `useUserTasks`, pass `onCreateTask` to ReaderView
- `TaskListSection.jsx` — Import `useNavigate`, render 🔗 KB badge
- `inbox.css` — ~100 lines: bulk bar, classify menu, checkbox, selected highlight (dark/light)

### Database
- `data/migration_v4.4.0_task_knowledge_link.sql` — Run BEFORE deploying frontend v4.4.0

### Files Modified
- `src/pages/IncubatorPage.jsx`
- `src/hooks/useSubscriptions.js`
- `src/pages/InboxPage.jsx`
- `src/pages/CollectPage.jsx`
- `src/hooks/useUserTasks.js`
- `src/components/TaskListSection.jsx`
- `src/styles/inbox.css`
- `data/migration_v4.4.0_task_knowledge_link.sql` [NEW]

---

## v4.3.0 — 2026-05-01

### Added
- InboxPage: Filter chips (Tất cả / Có URL / Gần đây 7 ngày) — client-side filtering, no search bar
- IncubatorPage: "▼ Xem dự định đã bỏ qua" toggle — collapsible archive view for abandoned intentions
- `useIntentions.fetchAbandoned()` — fetches intentions with status='abandoned'

### Changed
- `InboxPage.jsx` — filter state + chip UI + filtered rendering with smart empty state
- `IncubatorPage.jsx` — archive toggle + read-only abandoned cards
- `inbox.css` — `.inbox-filter-chip` styles (dark/light mode)
- `useIntentions.js` — added `fetchAbandoned` export

### Removed
- `data/migration_v4.3.0_drop_tags_column.sql` — drops deprecated `collections.tags TEXT[]` column

### Files Modified
- `src/pages/InboxPage.jsx`
- `src/pages/IncubatorPage.jsx`
- `src/hooks/useIntentions.js`
- `src/styles/inbox.css`
- `data/migration_v4.3.0_drop_tags_column.sql` [NEW]

---

## v4.2.1 — 2026-05-01

### Added
- `useExpenses.updateExpense(id, updates)` — optimistic update + rollback
- FinancePage: ✏️ edit button on each expense → modal with amount/category/note
- `useSubscriptions.fetchSubs` auto-advances expired `next_due` by cycle (bounded MAX_ADVANCES=24)
- TrackerPage: 🥚 Incubator Review Banner — yellow alert when intentions have review_date ≤ today, links to `/incubator`

### Changed
- `useExpenses.js` — added `updateExpense` export
- `useSubscriptions.js` — `fetchSubs` now auto-advances expired subs
- `TrackerPage.jsx` — imports `useIntentions`, adds review banner widget
- `FinancePage.jsx` — wrapped return in Fragment for edit modal overlay
- `finance.css` — added `.finance-list__edit` styling

### Files Modified
- `src/hooks/useExpenses.js`
- `src/hooks/useSubscriptions.js`
- `src/pages/FinancePage.jsx`
- `src/pages/TrackerPage.jsx`
- `src/styles/finance.css`

---

## v4.2.0 — 2026-05-01

### Added
- **🥚 Incubator Multi-Output Router:** Execute Modal chuyển từ Radio (chọn 1) sang Checkbox (đa lựa chọn). Khi thực thi một dự định, user có thể tạo đồng thời:
  - 💰 **Chi tiêu** → `addExpense()` + dropdown chọn 1 trong 8 category. Tự động điền `estimated_cost`.
  - 🔁 **Thói quen** → `addHabit()` + tự động điền `durationMin` từ `estimated_time`.
  - 📌 **Công việc** → `addTask()` + tự động điền `durationEst` từ `estimated_time`.
- **Auto-suggest:** Pre-check options dựa trên data: cost > 0 → Expense, time > 0 → Habit, cả 2 = 0 → Task.
- **estimated_time UI:**
  - Form: Dropdown `⏱ Cam kết thời gian` (15m/30m/1h/1.5h/2h/nửa ngày) thay vì ô số.
  - Card: Badge `⏱ 1h` / `⏱ 30m` hiển thị cạnh badge 💰 chi phí.
- **Migration:** `data/migration_v4.2.0_incubator_v2.sql` — `converted_to` TEXT → TEXT[], thêm `converted_ids` JSONB.

### Changed
- `useIntentions.js` — `executeIntention(id, { convertedTypes, convertedIds })` thay `{ convertTo, convertedId }`.
- `IncubatorPage.jsx` — Import thêm `useExpenses`, `useCustomHabits`, `expense-categories.json`. Multi-dispatch handler.
- `incubator.css` — Thêm ~150 dòng: exec option cards, checkbox visual, category dropdown, duration badge, light mode.

### Database
- `data/migration_v4.2.0_incubator_v2.sql` — Run BEFORE deploying frontend v4.2.0.

---


### Fixed
- **Sidebar avatar dropdown** (`Navbar.jsx`) — Rewritten with React Portal + `getBoundingClientRect`. Menu no longer clipped by `overflow-y: auto` on sidebar. Renders correctly above avatar at fixed viewport position.
- **Inbox add button** (`useCollections.js`) — Removed `content_format`, `body_text`, `word_count` from `addItem` insert payload. These optional columns (migration v3.2.0) caused insert failure on instances where migration hadn't been applied.
- **Button disabled state** (`global.css`) — Added `.btn-primary:disabled` style with `opacity: 0.4` + `cursor: not-allowed` — previously disabled buttons looked identical to enabled ones.
- **Sidebar layout** (`navbar.css`) — Moved `overflow-y: auto` from `.sidebar` to `.sidebar__nav`. Added `position: relative; z-index: 10` to `.sidebar__bottom` to allow dropdown to escape nav stacking context.

---

## v4.1.0 — 2026-04-30

### Added
- **⚙️ Settings Page (`/settings`):** Trang cài đặt mới — hiện tại quản lý Tags (CRUD, rename, recolor, usage count). Future: Theme, Notifications, Account.
  - `SettingsPage.jsx` [NEW] — Tag Manager UI: danh sách tag + form thêm mới + inline edit + color picker + delete with confirmation.
  - `settings.css` [NEW] — Glassmorphism layout, color picker grid, responsive, dark/light mode.
- **🏷️ Tag Unification (Collection Tags):** Chuyển `collections.tags` (TEXT[]) sang central `tags` + `collection_tags` junction table.
  - `migration_v4.1.0_tag_unification.sql` [NEW] — `collection_tags` table + RLS + indexes + data migration script (TEXT[] → junction).
  - `useTags.js` — `updateTag(id, {name, color})` [NEW], `getTagsForEntity()` [NEW], `getTagUsageCount()` [NEW], `getAllTagUsageCounts()` [NEW]. `linkTag`/`unlinkTag` now support `entityType='collection'`.
  - `useCollections.js` — `fetchItems()` joins `collection_tags(tags(id,name,color))` → `item._tags`. `addItem()` no longer writes to `collections.tags` TEXT[] column.
  - `CollectPage.jsx` — Switched to central tags: TagInput shows color dots, tag filter chips show color dots, save/edit uses `linkTag`/`unlinkTag`.
- **Navbar:** ⚙️ Cài Đặt link in SECONDARY_NAV.

### Changed
- `App.jsx` — Route `/settings` + lazy import SettingsPage + SEO meta.
- `Navbar.jsx` — Added ⚙️ Settings nav link.
- `collections.tags` column — Marked DEPRECATED (comment). Will be removed in v5.0.

### Database
- `data/migration_v4.1.0_tag_unification.sql` — Run BEFORE deploying frontend v4.1.0.

---

## v4.0.3 — 2026-04-30

### Added
- **Fitness edit (Phase 2):** `updateLog(id, fields)` in `useFitnessLog.js` — optimistic update + rollback.
- **Fitness inline edit UI:** Click log item or ✏️ button → inline edit form (session name, duration, energy, notes) + Save/Huỷ.
- **Dashboard Fitness card:** Compact "🏋️ Tuần Này" section with 3 KPI cards + today summary. CTA → Tracker fitness tab.

### Changed
- `useFitnessLog.js` — Phase 2 docstring, full CRUD (add + update + delete).
- Resolves Technical Debt #4 (fitness edit).

---

## v4.0.2 — 2026-04-30

### Fixed
- **spawnRecurringTask retry:** Bounded retry (max 3 attempts, 1s/2s backoff) khi insert recurring task thất bại. Trước đây: silent fail → task lặp lại không được tạo. Bây giờ: retry + structured `console.error` log khi hết retry.

---

## v4.0.1 — 2026-04-30

### Changed
- **InboxPage overflow menu:** Refactor 7 inline action buttons → 2 primary (📌 Task + 🗑) + overflow menu (···) dropdown.
  - Overflow contains: 📂 Phân loại, 💸 Chi tiêu, 🔄 Đăng ký, 🥚 Ấp Trứng, 🕔 Snooze.
  - Click-outside auto-close.
  - Glassmorphic dark/light theme dropdown.
  - Fixes Technical Debt #1 (action overflow since v3.5.0).

---

## v4.0.0 — 2026-04-30

### Added
- **🏋️ Health/Fitness Tab (Phase 1):** Tab thứ 5 trong TrackerPage.
  - `migration_v4.0.0_fitness.sql` [NEW] — `fitness_logs` table + RLS + index.
  - `useFitnessLog.js` [NEW] — addLog, deleteLog, todayLogs, weekSummary.
  - TrackerPage — Form nhập (tên buổi tập + thời gian + năng lượng + ghi chú), today log list, week summary cards.
  - XP integration: +10 XP/buổi tập + logActivity('fitness_done').
- **🔗 Reader View (Metadata Preview):**
  - `api/meta.js` [NEW] — Vercel Edge Function fetch OG metadata (title, image, desc) với 5s timeout + graceful fallback.
  - `useLinkMeta.js` [NEW] — Client-side cache + fetch hook.
  - InboxPage — Preview card (thumbnail + title + desc) cho inbox items có URL.
  - `inbox.css` — Link preview styles (dark/light).

### Changed
- `TrackerPage.jsx` — 5 tabs (thêm 🏋️ Sức Khỏe).
- `InboxPage.jsx` — Auto-fetch link meta, render preview card.

---

## v3.9.0 — 2026-04-30

### Added
- **🥚 Incubator Module (Trạm Ấp Trứng):** Module mới cho "someday-maybe" items.
  - `IncubatorPage.jsx` [NEW] — Card UI với review-due highlighting, expandable timeline logs.
  - `useIntentions.js` [NEW] — CRUD + deferIntention (reason bắt buộc) + executeIntention (→ Task/Expense) + abandonIntention + getLogs.
  - `incubator.css` [NEW] — Full page styles, modals, timeline, dark/light theme.
  - `migration_v3.9.0_incubator.sql` [NEW] — `intentions` + `intention_logs` tables + RLS.

### Changed
- `App.jsx` — Route `/incubator` + lazy import.
- `Navbar.jsx` — Link 🥚 Incubator trong main nav.
- `InboxPage.jsx` — Nút 🥚 Ấp Trứng chuyển inbox item vào Incubator.

---

## v3.8.0 — 2026-04-30

### Added
- **Inbox — Snooze (🕔):** Nút 🕔 Snooze trên inbox item → dropdown 4 options (1 tuần / 2 tuần / 1 tháng / 3 tháng). Item ẩn khỏi danh sách, tự xuất hiện lại khi đến ngày. Badge "🕔 X snoozed" trong header.
- **Migration:** `data/migration_v3.8.0_snooze.sql` — `ALTER TABLE collections ADD snoozed_until DATE`.

### Changed
- `src/hooks/useCollections.js` — `snoozeItem(id, untilDate)`, `getSnoozedCount()`, `fetchItems` filter snoozed inbox items, `getInboxCount` excludes snoozed.
- `src/pages/InboxPage.jsx` — Snooze button + dropdown menu, snoozed count badge in header, handleSnooze helper.
- `src/styles/inbox.css` — Snooze button + menu styles (amber theme, dark/light mode).

---

## v3.7.0 — 2026-04-30

### Added
- **Finance — Cashflow Calendar (📅):** `CashflowBar.jsx` [NEW] — thanh timeline 30 ngày hiển thị subscription due dates. Dot đỏ + tooltip + legend. Mount dưới summary cards trong FinancePage.
- **PARA Tags (🏷️):** `useTags.js` [NEW] — CRUD tags, linkTag/unlinkTag cho expenses + subscriptions. `TagPicker.jsx` [NEW] — searchable dropdown, multi-select, tạo tag mới bằng Enter.
- **Migration:** `data/migration_v3.7.0_para.sql` — `tags`, `expense_tags`, `subscription_tags` tables + RLS + indexes.

### Changed
- `src/pages/FinancePage.jsx` — Import CashflowBar, TagPicker, useTags. Mount CashflowBar sau upcoming alert. TagPicker trong cả expense và subscription forms. Link tags on save.
- `src/styles/finance.css` — Thêm ~130 dòng `.cashflow-bar-*` styles (track, cells, dots, legend, dark/light theme).

---

## v3.6.0 — 2026-04-30

### Added
- **Task — Energy Tag (⚡):** Mỗi task gắn energy level (high/medium/low). Picker 3 nút trong form. Badge emoji trên task card. Filter chips (Tất cả/Cao/Vừa/Thấp) đầu danh sách.
- **Task — Duration Estimate (⏱):** 5 mức thời gian (5p/15p/30p/1h/2h+). Picker trong form, badge hiển thị trên card.
- **Task — Recurring Tasks (🔁):** Toggle "Lặp lại" trong form → chọn Mỗi N ngày / Hàng tuần thứ X / Hàng tháng ngày Y. `recurrence_rule` JSONB lưu vào DB. Spawn-one strategy: completeTask → `spawnRecurringTask()` insert 1 row mới với `due_date` tương lai. Không batch, không vòng lặp.
- **Date helpers:** `addDays()`, `nextWeekday()`, `nextMonthDay()` trong `useUserTasks.js`.
- **Migration:** `data/migration_v3.6.0_tasks.sql` — `ALTER TABLE user_tasks ADD COLUMN energy_level / duration_est / recurrence_rule`.

### Changed
- `src/hooks/useUserTasks.js` — `addTask()` nhận `energyLevel/durationEst/recurrenceRule`. `completeTask()` fire-and-forget `spawnRecurringTask()` khi task có recurrence_rule.
- `src/components/TaskListSection.jsx` — Thêm ENERGY_OPTIONS, DURATION_OPTIONS, WEEKDAYS constants. Form: Energy picker + Duration picker + Recurrence toggle (interval/weekly/monthly). Task cards: 🔁/⚡/⏱ badges. Filter chips trước danh sách. filterFn áp dụng trên filteredToday/filteredOverdue/filteredFuture.

---

## v3.5.0 — 2026-04-30

### Added
- **Inbox — Quick Expense (💸):** Nút "💸 Chi tiêu" trên mỗi inbox item → QuickExpenseModal inline. Regex tự bóc tách số tiền từ text Việt Nam ("Cafe 50k" → 50,000). Pre-fill amount + note + category dropdown 8 loại. Lưu → `addExpense()` + `logActivity()` + xóa item khỏi inbox.
- **Task — Overdue Triage (⚠️):** Task list chia 3 khối: ⚠️ Quá hạn (nền đỏ) / 📅 Hôm nay / 🔮 Sắp tới (collapsed mặc định).
- **Task — Rollover (🔄):** Nút 🔄 trên overdue task → cập nhật `due_date = today` → task chuyển sang section Hôm nay.
- **useUserTasks hook:** Thêm `todayTasks`, `overdueTasks`, `futureTasks` derived state + `rolloverTask()` function.

### Changed
- `src/pages/InboxPage.jsx` — Thêm import `useExpenses`, `useActivityLog`, `EXPENSE_DATA`. Thêm `extractAmount()` regex, `QuickExpenseModal` component, `handleToExpense()`, `handleExpenseSave()`.
- `src/styles/inbox.css` — Thêm ~180 dòng: `.inbox-expense-modal-*` styles (backdrop blur, glassmorphism modal, category grid, amount preview, light mode variants).
- `src/components/TaskListSection.jsx` — Tái cấu trúc: dùng `todayTasks/overdueTasks/futureTasks` thay `pendingTasks`. Extract `renderTask()` helper. Thêm Overdue section, collapsed Future section, Rollover button.
- `src/hooks/useUserTasks.js` — Thêm derived splits + `rolloverTask()`. Export 3 fields mới.

---

## v3.4.0 — 2026-04-27

### Added
- **Google Docs UI for Tiptap Editor:**
  - Integrated `lucide-react` for clean, professional icons replacing text buttons.
  - Added new extensions: `@tiptap/extension-underline`, `@tiptap/extension-text-align`, `@tiptap/extension-text-style`, `@tiptap/extension-color`.
  - Added dropdown for Heading levels (Normal text, H1, H2, H3).
  - Added native color picker for text coloring.
  - Added alignment buttons (Left, Center, Right, Justify).
  - Redesigned toolbar with grouping and vertical dividers.
- **Shortcuts:** Added shortcuts for Underline (`Ctrl+U`) and Alignments (`Ctrl+Shift+L/E/R/J`).

### Changed
- `tiptap.css`: Rewrote `.tp-btn` for icon layout, added `.tp-toolbar-dropdown`, `.tp-select`, and `.tp-color-picker` styling to match Google Docs flat aesthetic.

---

## v3.3.1 — 2026-04-27

### Fixed
- **Light mode CSS:** Comprehensive overrides for Tiptap editor — toolbar buttons, active states, divider, link popover, slash menu, shortcuts modal, footer, code/blockquote/highlight/table/mark all now visible and properly contrasted.
- **Word count realtime:** Tiptap mode now uses `CharacterCount.words()` (accurate) instead of manual text split. Passed as 3rd arg in `onChange(json, text, words)`. EditorView header updates in realtime.
- **Expanded shortcuts panel:** Added 3rd section "✍️ Gõ tắt Markdown" (9 auto-format rules: `# `, `## `, `- `, `1. `, `> `, `---`, etc.). Added Tab/Shift+Tab, Shift+Enter to Khối section.
- **Markdown keyboard shortcuts [NEW]:** `Ctrl+B/I/E/K/1/2/3`, `Ctrl+Shift+X/B/C/7/8/9`, `Ctrl+S` save, `Ctrl+P` block, `Ctrl+.` shortcuts panel. Also added `⌨` button to Markdown toolbar.

### Changed
- `TiptapEditor.jsx` — Export `ShortcutsModal` + `MD_SHORTCUT_SECTIONS` for Markdown reuse. `sections` prop for ShortcutsModal.
- `CollectPage.jsx` — MarkdownEditor now accepts `onSave`, has `handleKeyDown`, `mdShortcutsOpen` state, ShortcutsModal.
- `tiptap.css` — ~200 lines of light mode overrides (was 8 lines).
- `collect.css` — Added `.kb-tb-divider` style.

---

## v3.3.0 — 2026-04-27

### Added
- **Tiptap — Slash Command Menu (`/`):** Gõ `/` trong editor → dropdown 12 block types (Paragraph, H1-H3, Bullet/Ordered/Task List, Blockquote, Code Block, Divider, Table, Highlight). Filter theo text (`/hea` → Heading 1/2/3). Arrow keys + Enter + Escape navigation. Dùng `@tiptap/suggestion` plugin.
- **Tiptap — Keyboard Shortcuts Panel (`Ctrl+.`):** Modal glassmorphism hiển thị 25+ phím tắt, chia 4 nhóm (Văn bản, Khối, Chèn, Chung). Toggle bằng nút `⌨` trên toolbar hoặc `Ctrl+.`.
- **Tiptap — Browser Shortcut Override:** `Ctrl+S` → save article (thay vì Save Page), `Ctrl+P` → blocked (không Print), `Ctrl+.` → toggle shortcuts panel. Xử lý qua `editorProps.handleKeyDown`.
- **SlashCommand.jsx [NEW]:** Component riêng cho Slash Command extension + UI dropdown.
- **`@tiptap/suggestion`** package (0 production deps, peer deps đã có).

### Changed
- `TiptapEditor.jsx` — Thêm `onSave` prop, `SlashCommandExtension`, `ShortcutsModal`, `handleKeyDown` browser override, footer hint (`/` + `Ctrl+.`).
- `CollectPage.jsx` — Pass `onSave={handleSaveDraft}` to TiptapEditor cho Ctrl+S save.
- `tiptap.css` — Thêm styles cho slash menu, shortcuts modal, footer hint, light mode variants.
- `package.json` — Bump version 3.2.1 → 3.3.0.

---

## v3.2.1 — 2026-04-27

### Added
- **Dashboard — Mood Trend Chart:** Thay MoodChart7Day bar chart bằng dot-line SVG chart mới, toggle 7/30 ngày. Hiển thị average mood score, color-coded dots, emoji overlay, grid lines. Import `useMoodLog` vào Dashboard.
- **Dashboard — Focus Breakdown:** Per-habit horizontal bar chart 7 ngày gần nhất. Query trực tiếp `focus_sessions` + join `habits` table từ Supabase. Hiển thị icon, tên habit, progress bar, phút, %.
- **Dashboard — Weekly Review Digest:** Collapsible summary card: Habits hoàn thành, XP, Chi tiêu, Mood TB — so sánh với tuần trước (↑/↓/→). Expand/collapse animation.

### Changed
- `package.json` — Bump version 3.1.0 → 3.2.1 (3.2.0 was documented but never bumped)
- `dashboard.css` — Add styles for MoodTrendChart, FocusBreakdown, WeeklyReview
- `DashboardPage.jsx` — Import `useAuth`, `supabase`, `useMoodLog`. Add 3 new widget components.
- `docs/FEATURES.md` — Update Dashboard section #5 with 3 new widgets
- `docs/ARCHITECTURE.md` — Update DashboardPage data sources diagram
- `docs/PLAN.md` — Fix Phase 7 incomplete items → Phase 8 backlog, add Phase 7.6 v3.2.1
- `docs/TASKS.md` — Mark Team v3 as ❌ CANCELLED, add v3.2.1 section

---

## v3.2.0 — 2026-04-26

### Added
- **Knowledge Base — Dual-Mode Editor:** Tích hợp Tiptap WYSIWYG editor bên cạnh Markdown. Mặc định = Markdown, có toggle sang Visual khi tạo bài mới.
- **Knowledge Base — Mode Lock:** Bài viết lock mode khi tạo (tiptap/markdown), không thể đổi khi edit lại.
- **Knowledge Base — Tag Autocomplete:** TagInput với searchable dropdown (tối đa 10 tags), phân trang scroll, tạo tag mới bằng Enter, lưu DB khi bài được save.
- **Knowledge Base — AI-ready schema:** 3 columns mới: `content_format`, `body_text` (plain text extracted), `word_count` (pre-computed) → sẵn sàng Phase 2 AI (embedding, RAG, semantic search).
- **TiptapEditor component:** `src/components/TiptapEditor.jsx` — WYSIWYG full toolbar (Bold/Italic/Strike/Highlight/Code/H1-H3/Lists/TaskList/Blockquote/CodeBlock/HR/Link/Table/Undo/Redo) + `TiptapReadOnly` cho reader view.
- **Inline Link Popover:** Thay `window.prompt` bằng inline link input bar hiện ngay dưới toolbar khi bấm 🔗.
- **ConfirmModal component:** `src/components/ConfirmModal.jsx` — Promise-based `useConfirm()` hook, drop-in thay toàn bộ `window.confirm()`. Glassmorphism UI, danger variant, Escape key, backdrop click, auto-focus.
- **isTiptapBody auto-detect:** Tự nhận dạng bài Tiptap từ body JSON shape khi `content_format` column chưa được migrate.
- **safeHostname helper:** Guard `new URL(url)` crash với URL invalid/relative.

### Changed
- `useCollections.addItem` — Nhận đầy đủ `content_format`, `body_text`, `word_count` thay vì hardcode fixed fields.
- `ArticleCard` — Dùng `body_text` (plain text) cho excerpt thay vì `body` raw (tránh hiển thị JSON Tiptap).
- `ReaderView` — Auto-detect format, render `TiptapReadOnly` hoặc `ReactMarkdown` tương ứng.
- `handleSave` — Truyền đủ payload mới vào DB khi save/update.
- `HabitManager` — Nút xóa dùng `useConfirm` modal thay `window.confirm`.
- `LifeJourneyPage` — Nút Reset dùng `useConfirm` modal thay `window.confirm`.

### Removed
- `makeExcerpt()` — Dead code, đã thay bằng `body_text.slice(0, 180)`.
- Tất cả `window.confirm()`, `window.alert()`, `window.prompt()` trong active code.

### Fixed
- `TiptapEditor` imports — Đổi từ default sang named exports (`{ Table }`, `{ Link }`, v.v.) để tránh Vite runtime error.
- `new URL(item.url).hostname` không được guard → crash khi URL invalid.

### Database
- `data/migration_v3.2.0_knowledge.sql` — `ALTER TABLE collections ADD COLUMN content_format / body_text / word_count`

---

## v3.1.2 — 2026-04-26

### Added
- **Dashboard:** Mood 7-day chart — inline SVG line chart với emoji overlay, hiển thị xu hướng cảm xúc 7 ngày gần đây
- **Finance:** `CustomSelect` component — thay native `<select>` bằng glassmorphic dropdown với animation slide-down, icon emoji, active highlight
- **Finance Subscription:** 4 chu kỳ: `1 tháng / 3 tháng / 6 tháng / 1 năm` (thay vì chỉ 2)
- **Finance Subscription:** Nút "Tự tính ↻" — auto-fill ngày gia hạn dựa theo chu kỳ chọn
- **Finance Subscription:** Label rõ "📅 Ngày gia hạn tiếp theo" + date field styled với `color-scheme`
- **Life Log:** `selectedDate` mặc định = hôm nay → vào trang là thấy timeline ngay, không cần click heatmap

### Fixed
- `migration_v3.0.0.sql` — Index `idx_activity_logs_user_date` dùng `created_at::date` gây lỗi `ERROR: 42P17` (function not IMMUTABLE) → đổi thành `created_at` plain

### Performance
- `DashboardPage` — `monthStart` và `todayStr` dùng `useMemo` tránh recreation mỗi render
- `DashboardPage` — Chart components bọc `React.memo` tránh re-render không cần thiết
- Bundle: lazy-load tất cả heavy pages

### Database
- `data/schema_v3.1.1.sql` — **Migration gộp mới**: 1 file duy nhất (456 dòng) thay 8 file lịch sử. Dùng cho fresh Supabase project. Gộp tất cả tables trừ Team (archived)

---

## v3.1.1 — 2026-04-26

### Fixed
- **UX Bug:** Bôi đen text bên trong bất kỳ popup/modal nào đều bị đóng popup (close-on-text-select)
- **Root cause:** Các overlay backdrop dùng `onClick` — khi user drag để bôi text, `mouseup` bubble lên backdrop → trigger close
- **Fix:** Thay `onClick` backdrop bằng `onMouseDown` + `onMouseUp` target check — chỉ đóng khi cả mousedown VÀ mouseup đều hit đúng backdrop element (không phải từ bên trong modal)
- **Files affected:**
  - `QuickCapture.jsx` — `.qc-backdrop`
  - `LifeJourneyPage.jsx` — `EventModal .lj-overlay`
  - `CustomJourneyModal.jsx` — `.journey-modal-overlay`
  - `CompletionModal.jsx` — `.completion-overlay`
  - `ContentSections.jsx` — `MiniLesson .modal-overlay`

---

## v3.1.0 — 2026-04-26

### Added
- `DashboardPage.jsx` — Unified Life Hub Dashboard: tổng hợp stats từ tất cả modules
- **Today Overview row:** 4 KPIs hôm nay (Hoạt động từ activity_logs, Focus phút từ useFocusTimer, Chi tiêu hôm nay từ expenses, XP kiếm được hôm nay)
- **Finance Section:** 3 KPI cards (Chi tháng / Đăng ký/tháng / Sắp hết hạn) + Finance Pie donut SVG chart (category breakdown tháng này)
- **Activity Heatmap:** Thay ContributionGraph habit-only bằng ActivityHeatmap (reuse component từ LifeLogPage) — lịch sử toàn hệ thống
- **Section Dividers:** `SectionTitle` component với gradient underline, icon, action link
- **TodayKpi component:** Card với hover lift effect, gradient overlay
- **FinancePie component:** SVG donut chart với legend (category + amount + %)
- `dashboard.css` — Hoàn toàn rewrite: Today KPI row, Finance KPI row, Finance Pie, Section Title dividers, hover animations

### Changed
- `DashboardPage.jsx` — Tích hợp thêm hooks: `useExpenses`, `useSubscriptions`, `useActivityLog`, `useFocusTimer`
- `DashboardPage.jsx` — Giữ nguyên: FlowerJourney, MonthDonut, WeeklyTable, SkipInsight, streak insight
- `DashboardPage.jsx` — Xóa inline `ContributionGraph` (habit-only) → thay bằng `ActivityHeatmap` (all modules)

---

## v3.0.1 — 2026-04-25

### Added
- `KnowledgeResurface.jsx` — "Hôm nay nhớ lại" spaced repetition widget (random Collect resurface, dismiss per session)
- `FinancePage` — Inline SVG Pie chart (category donut) + 7-day bar chart trend
- `InboxPage` — "→ Task" action (📌 converts inbox item to user_task) + "→ Sub" action (🔄 navigates to Finance)
- `TrackerPage` — SubAlert + KnowledgeResurface wired inline between XpBar and Hero section

### Changed
- `widgets.css` — Added KnowledgeResurface styles (cyan accent)
- `finance.css` — Added chart row layout, pie chart, bar chart styles

---

## v3.0.0 — 2026-04-25

### BREAKING — Personal Life Hub Pivot
- **Archived** Team/Friends modules → `src/_archived/` (pages, hooks, components, CSS)
- `/team` and `/friends` routes now redirect to `/tracker`

### Added
- `data/migration_v3.0.0.sql` — 4 new tables: `collections`, `expenses`, `subscriptions`, `activity_logs` + RLS + indexes
- `src/data/expense-categories.json` — 8 default expense categories (Rule 14)

### Changed
- `App.jsx` — Removed TeamPage/FriendsPage lazy imports, routes redirect
- `Navbar.jsx` — Removed Team/Friends nav links
- `TrackerPage.jsx` — Removed `useTeam` import (unused)
- `DailyChallenge.jsx` — Removed `useTeam`, always uses solo challenge pool

### Removed
- `src/pages/TeamPage.jsx` → archived
- `src/pages/FriendsPage.jsx` → archived
- `src/hooks/useTeam.js` → archived
- `src/hooks/useTeamCheck.js` → archived
- `src/hooks/useTeamRules.js` → archived
- `src/styles/team.css` → archived
- `src/styles/friends.css` → archived
- `src/components/team/` (4 components) → archived

### Added — Navigation Restructure (Phase 6.2)
- `Navbar.jsx` — Complete rewrite: Sidebar (desktop, fixed left 220px) + Top bar (mobile) + Bottom tabs (mobile, 6 items)
- `navbar.css` — New sidebar + bottom tabs + topbar layout with glassmorphism, light/dark theme support
- `QuickCapture.jsx` — Global floating [+] button → saves to `collections` table as type='inbox'
- `quick-capture.css` — FAB with gradient + pulse animation, slide-up capture modal
- `placeholder-page.css` — Shared "Coming Soon" layout for unreleased pages
- `InboxPage.jsx` — Placeholder (lazy-loaded)
- `CollectPage.jsx` — Placeholder (lazy-loaded)
- `FinancePage.jsx` — Placeholder (lazy-loaded)
- `LifeLogPage.jsx` — Placeholder (lazy-loaded)

### Changed — Navigation Restructure
- `App.jsx` — Added `.app-content` wrapper for sidebar offset; 4 new routes; QuickCapture component; SEO meta rebranded "Life Hub"
- `Navbar.jsx` — Primary nav (Today, Inbox, Collect, Finance, Life Log) + Secondary nav (Focus, Journey, Stats, Quiz, BXH, Hành Trình)

### Added — Activity Log System (Phase 6.3)
- `useActivityLog.js` — Append-only hook: `logActivity()`, `getHeatmapData()`, `getTimelineByDate()`, `getTodayCount()`
- Wired into TrackerPage (habit_done, habit_undo, mood_set), DailyChallenge (challenge_done), QuickCapture (collect_add), useFocusTimer (focus_done)

### Added — Inbox + Collect Module (Phase 6.4)
- `useCollections.js` — CRUD hook for collections table (add, classify, star, archive, delete, inboxCount)
- `InboxPage.jsx` + `inbox.css` — Quick-add form, inbox items list, classify→type actions, delete
- `CollectPage.jsx` + `collect.css` — Tabbed view (All/Links/Quotes/Want/Learn/Ideas), search, card grid with type-accent borders

### Added — Finance Module (Phase 6.5)
- `useExpenses.js` — CRUD for expenses (VNĐ, date-range fetch, getTotal, getByCategory)
- `useSubscriptions.js` — CRUD for subscriptions (monthly/yearly, toggleActive, getUpcoming, getMonthlyCost)
- `FinancePage.jsx` + `finance.css` — 2 tabs (Chi tiêu + Đăng ký), summary cards, category breakdown bars, expense list, subscription cards with expiry countdown

### Added — Life Log Module (Phase 6.6)
- `ActivityHeatmap.jsx` — GitHub-style SVG heatmap (53×7 grid, purple scale, click-to-drill)
- `DailyTimeline.jsx` — Vertical timeline with action icons, timestamps, labels
- `LifeLogPage.jsx` + `lifelog.css` — Yearly heatmap + today stat badge + drill-down daily timeline

### Added — Sidebar Widgets (Phase 6.7)
- `SubAlert.jsx` — Compact alert showing upcoming subscription renewals (≤7 days), auto-hides when empty
- `DailyReview.jsx` — Today-recap widget (total activity count + last 5 actions), auto-hides when empty
- `widgets.css` — Shared styles for sidebar widgets
- Wired both widgets into `Navbar.jsx` sidebar bottom section

### Changed — Branding
- `package.json` — name: `life-hub`, version: `3.0.0`
- `index.html` — All meta tags + title rebranded to "Life Hub — Personal Life OS"
- `manifest.json` — name/short_name/description updated to Life Hub

---

## v2.3.0 — 2026-04-25

### Added
- `MonthCalendar.jsx` — Display mood emoji on calendar cells (top-left corner indicator)
- `MonthCalendar.jsx` — Show mood + skip reason in day detail panel when clicking a date
- `calendar.css` — `.cal-cell__mood` positioning style

### Changed
- `TrackerPage.jsx` — Pass `moodLog` and `skipLog` to MonthCalendar component

---

## v2.2.3 — 2026-04-25

### Fixed
- `useXpStore.js` — Added `isReady` flag: `hasMilestone()` returns `true` conservatively until DB log loads, preventing double XP awards during async window
- `useXpStore.js` — Server-side dedup in `addXp()`: queries existing entry before INSERT (belt-and-suspenders with client dedup)
- `DailyChallenge.jsx` — Syncs `done` state with XP log on load; prevents re-awarding if localStorage was cleared

### Changed
- `useXpStore.js` — Now exports `isReady` flag for consumers to check load status
- `useXpStore.js` — `duo_streak` marked as TODO (planned for Team v3, not wired yet)

---

## v2.2.2 — 2026-04-25

### Added
- `data/migration_v2.2.2_security.sql` — 5 database security fixes (run manually in Supabase SQL Editor)

### Security Fixes
- `progress` RLS — Teammates can now read each other's progress (was owner-only in team v3 SQL)
- `team_check_logs` RLS — Blocked self-check (checked_id != auth.uid()) + require same team
- `streaks` RLS — Removed client INSERT/UPDATE policies (write only via trigger)
- `xp_logs` — Added CHECK constraint: amount BETWEEN -200 AND 200
- `handle_new_user` trigger — Merged legacy + team v3 versions (creates username + streaks + notification_settings)

### Fixed
- `docs/DATABASE.md` — Synced xp_logs column names to match actual schema (amount/meta, not xp_amount/metadata)

---

## v2.2.1 — 2026-04-25

### Removed
- `src/pages/HabitsPage.jsx` — Deleted deprecated redirect file (dead code since v1.9.0). Route `/habits` now uses inline `<Navigate>` in `App.jsx`

### Changed
- `src/App.jsx` — Removed lazy import + SEO meta for `/habits`. Route kept as inline redirect
- `src/pages/JourneyPage.jsx` — Fixed dead link `/habits` → `/tracker` in success toast
- `src/hooks/useFocusTimer.js` — Updated stale comment reference
- `src/components/TrackerSection.jsx` — Updated stale comment reference
- `src/styles/journey.css` — Updated CSS comment header

---

## v2.2.0 — 2026-04-22

### Added
- `src/pages/LifeJourneyPage.jsx` + `LifeJourneyPage.css` — Life emotion timeline: SVG chart (Catmull-Rom), dual view (compact/expanded), event list grid, stats cards
- `src/hooks/useLifeJourney.js` — CRUD milestones (add/update/delete/resetToDefault), localStorage-only (`vl_life_journey_events`)
- `src/contexts/ThemeContext.jsx` — Dark/Light theme toggle, persist preference in `vl_theme` localStorage key
- Route `/life-journey` + Navbar link "💛 Hành Trình"
- SEO meta for `/life-journey` route in `App.jsx`

### Changed
- `src/App.jsx` — Wrap with `ThemeProvider` (outermost), lazy-load `LifeJourneyPage`
- `src/components/Navbar.jsx` — Add theme toggle button (☀️/🌙), add "💛 Hành Trình" nav link

---

## v2.1.0 — 2026-04-21

### Added
- `src/components/TaskListSection.jsx` — Personal task UI (📌 Nhiệm Vụ) in TrackerPage "Hôm Nay" tab
- `src/hooks/useUserTasks.js` — Task CRUD hook (Supabase-first, guest in-memory)
- `public/sw.js` — Service Worker for background task due-time notifications
- `data/migration_v2.1.0.sql` — `user_tasks` table + RLS + indexes
- Task list: title, description, due date/time, overdue indicator, completion with timestamp
- Calendar integration: click day → see completed tasks with expandable description + completion time
- Service Worker registered in `App.jsx` — notifications work even when tab is closed

### Changed
- `src/components/MonthCalendar.jsx` — Accept `getCompletedTasks` prop, show tasks in day detail panel
- `src/pages/TrackerPage.jsx` — Add `TaskListSection` between Mood and Daily Challenge, pass `getCompletedTasks` to calendar

---

## v2.0.0 — 2026-04-20

### Changed
- **Journey owns its habits.** Each journey creates its own fresh habit rows. When a journey is archived/completed, all its habits are closed (`active=false`). No reuse across journeys.
- **Replace mode:** Archive old journey + close all its habits → create fresh habits from template
- **Append mode:** Archive old journey, keep old habits active → add fresh template habits on top

### Fixed
- **completeJourney:** Now properly closes all active habits (`active=false, status='completed'`) when journey completes.
- **renewJourney:** Now snapshots old habits BEFORE completing, then clones them as fresh rows for the new cycle.
- **XP deduction on un-check:** Added `removeXp()` to `useXpStore`. Un-ticking a daily challenge or habit now properly deducts the XP. Previously XP was only added, never removed.

### Added
- **"Của Tôi" tab:** New tab on Journey page showing user's past journeys with "🔄 Bắt đầu lại" button.
- **Completion celebration UI:** When `completedDays >= targetDays`, ActiveJourneyPanel shows 🎉 banner with 3 actions: "Tiếp Tục Cycle N" (renew), "+21 Ngày" (extend), "✅ Hoàn Thành" (complete & close).

---

## v1.9.5 — 2026-04-20

### Fixed
- **Manage tab shows old habits after replace:** `useCustomHabits` fetched ALL habits from Supabase without filtering `active=true`. After replacing journey, deactivated habits still appeared in Quản Lý tab. Fix: added `.eq('active', true)` to the fetch query.

---

## v1.9.4 — 2026-04-19

### Fixed
- **Redirect loop:** Fixed a deep React batching race condition where `isLoadingJourney` flipped to `false` for exactly one render tick when authentication finished, before the journey fetch could begin. This caused the app to instantly redirect. Converted loading state to a synchronous derived variable to completely eliminate the race condition.

---

## v1.9.3 — 2026-04-19

### Added
- **Journey switch modal:** When switching to a new template, shows modal with 2 options: 🔄 Replace all habits / ➕ Append new habits. Warning: tick state resets, old journey saved to history.
- **lazyRetry wrapper:** Auto-reload on stale chunk errors after Vercel redeployment

### Fixed
- **History sort:** `started_at` (DATE, no time) → `created_at` (TIMESTAMPTZ) for newest-first ordering

---

## v1.9.2 — 2026-04-19

### Fixed
- **Redirect loop persists across reload:** `useRef` resets on page reload → redirect fires again every time. Fix: replaced with `sessionStorage` flag that survives reloads but clears on tab close
- **Cross-journey stale tick:** Switching journeys kept old "Hôm nay ✓" state from `useHabitStore` (localStorage). Fix: removed manual tick button entirely. Daily completion is now **auto-derived** from habit ticks (all habits done = day done)

### Changed
- Hero section now shows read-only status indicator (`X/Y habits` or `Hoàn thành! 🎉`) instead of clickable button

---

## v1.9.1 — 2026-04-19

### Fixed
- **firstTime redirect loop:** `AppShell` redirect fired on every render when `!activeJourney`, even when user was already on /journey. Fix: `useRef` + location check to fire redirect only ONCE
- **Signup → can't login:** DB trigger `handle_new_user` created profile WITHOUT username/email → `signIn` couldn't find profile by username. Fix: pass `username` in auth metadata + update trigger to extract it + change profile upsert `ON CONFLICT DO UPDATE`

### Added
- **Template habits seeded:** SQL migration seeds `program_habits` for all 5 templates (Buổi Sáng Kỷ Luật, Thói Quen Đọc Sách, Mindful Morning, Kỷ Luật Thể Chất, Deep Work 30 Ngày)
- **Month summary cards** in JourneyDetailPage: per-month progress rings with Hoàn thành/Bỏ qua/Còn lại stats

### Migration Required
- Run `data/migration_v1.9.0.sql` in Supabase SQL Editor

---

## v1.9.0 — 2026-04-19

### Fixed
- **Bug 1 — Templates show same 3 habits:** `ProgramBrowser` không join `program_habits` → `prog.habits = undefined`. Fix: `select('*, program_habits(*)')` + normalize
- **Bug 2 — Thêm habit thì mất defaults:** `useCustomHabits` fallback `DEFAULT_HABITS` cho authenticated user khi Supabase trả 0 rows → ghi đè khi user thêm 1 habit. Fix: authenticated user chỉ thấy real data từ DB, không fallback. Guest vẫn thấy demo habits
- **Bug 4 — Mood duplicate:** Cả TrackerPage lẫn HabitsPage đều render Mood section riêng. Fix: gộp thành 1 page duy nhất
- **Bug 5 — Weekly grid "mất data":** Label gây hiểu nhầm. Fix: thêm note "14 ngày gần nhất · lịch đầy đủ ở tab 📅"

### Changed (Page Consolidation)
- `src/pages/TrackerPage.jsx` — **Rewrite toàn bộ.** Absorb all HabitsPage features: per-habit tick, mood (1x), skip reason, calendar, weekly grid, habit manager. 4-tab navigation: ⚡ Hôm Nay | 📅 Lịch | 📊 Tuần | ⚙️ Quản Lý. Performance: `MonthCalendar` + `HabitManager` lazy-loaded, `PerHabitWeeklyGrid` memoized. Empty state CTA khi user chưa có habits
- `src/pages/HabitsPage.jsx` — Deprecated: redirect `/habits` → `/tracker`
- `src/components/Navbar.jsx` — Xóa "📋 Habits" khỏi nav (chỉ còn: Tracker, Focus, Lộ Trình, Team, Stats, Quiz, BXH)

### Added (Journey Dashboard)
- `src/pages/JourneyDetailPage.jsx` — **Rewrite thành full dashboard.** Thêm `JourneyCalendar` (month view, 🟢 all done / 🟡 partial / ⬜ missed / ⚫ outside range). Click ngày → `DayDetailModal` hiển thị: danh sách habits ✅/❌, tâm trạng, focus sessions với timestamp. Giữ stats grid, habit chips, mood distribution

---

## v1.8.1 — 2026-04-19

### Fixed (Critical)
- `src/hooks/useJourney.js` — **Bug:** Sau `startJourney()`, `JourneyContext.activeJourney` vẫn là `null` (stale) vì `useJourney` quản lý local state riêng. **Fix:** Rewrite toàn bộ `useJourney` để đọc `activeJourney` từ `JourneyContext` (single source of truth). Mọi mutation (`start/complete/renew/extend`) đều gọi `setActiveJourney` và `saveLocalJourney` để context + localStorage đồng bộ ngay lập tức → `useHabitLogs`, `useFocusTimer` pick up đúng `journey_id` ngay sau khi bắt đầu journey
- `src/pages/JourneyPage.jsx` — Detect `?firstTime=true` param, hiển thị welcome banner "Chọn lộ trình đầu tiên"

---

## v1.8.0 — 2026-04-19

### Added
- `src/contexts/JourneyContext.jsx` — Single source of truth cho `activeJourney`. Fetch 1 lần khi login, expose qua `useActiveJourney()`. Tránh redundant Supabase calls từ nhiều hooks
- `src/pages/JourneyDetailPage.jsx` — Full page `/journey/:id`: stats đầy đủ của 1 journey (hoàn thành % thực tế, focus hours, XP, mood distribution, danh sách ngày đã tick đủ)
- `data/migration_v1.6.2.sql` — ALTER TABLE focus_sessions ADD COLUMN journey_id (phần 4 — cần chạy thủ công trong Supabase)

### Changed
- `src/App.jsx` — Wrap với `JourneyProvider`. Thêm redirect `/journey?firstTime=true` nếu user login nhưng chưa có journey. Thêm route `/journey/:id`
- `src/hooks/useHabitLogs.js` — Import `useActiveJourney`, tự động pass `journey_id` vào mọi `habit_logs` write (upsert + auto-tick). Không cần truyền prop nữa
- `src/hooks/useFocusTimer.js` — Import `useActiveJourney`, dùng `useRef` pattern để pass `journey_id` vào `focus_sessions` insert
- `src/hooks/useCustomHabits.js` — `addHabit()` tự động gắn `journey_id: activeJourney?.id` khi tạo habit mới
- `src/components/journey/JourneyHistory.jsx` — Mỗi card clickable → navigate `/journey/:id`

### Flow hoàn chỉnh sau v1.8.0
```
User login → JourneyContext fetch activeJourney
  → Nếu không có journey → redirect /journey?firstTime=true
  → Mọi habit tick → habit_logs.journey_id = activeJourney.id
  → Mọi focus session → focus_sessions.journey_id = activeJourney.id  
  → Mọi habit tạo mới → habits.journey_id = activeJourney.id
  → Journey kết thúc → click trong History → /journey/:id → xem full stats
```

---

## v1.7.1 — 2026-04-19

### Fixed (Journey-Habit Integration)
- `src/hooks/useJourney.js` — `startJourney()` giờ INSERT habits từ template vào bảng `habits` của user (trước chỉ snapshot vào `journey_habits`). Habits được link `journey_id` ngay khi tạo
- `src/components/journey/ProgramBrowser.jsx` — `handleStart` giờ truyền `habits` array từ template khi gọi `onStart()`
- `src/pages/JourneyPage.jsx` — `handleStart` forward `habits` xuống `startJourney`. Thêm success toast "X habits mới được thêm" sau khi bắt đầu lộ trình
- `src/components/journey/ActiveJourneyPanel.jsx` — Progress ring/bar giờ tính từ **habit_logs thực tế**: đếm số ngày user tick đủ TẤT CẢ habits của lộ trình (thay vì đếm calendar days). Hiện "Hôm nay đã hoàn thành ✅" hoặc "Chưa tick đủ ⭕"

### Flow sau fix
```
1. User bấm "Bắt Đầu" template "Kỷ Luật Thể Chất"
2. → 3 habits (Tập luyện, Uống 2L, Ngủ trước 23h) tự xuất hiện trong /habits
3. → Mỗi ngày tick đủ 3 = +1 ngày hoàn thành
4. → Progress ring = (ngày tick đủ) / target_days
```

---

## v1.7.0 — 2026-04-19

### Added
- `src/components/ErrorBoundary.jsx` — Class component bắt mọi render error, hiện friendly fallback với "Thử lại" + "Về trang chủ" thay vì màn trắng
- `src/components/PageSkeleton.jsx` — Shimmer skeleton loading placeholder cho lazy-loaded pages
- `public/manifest.json` — PWA Web App Manifest: `display: standalone`, theme-color, icons, categories
- `index.html` — PWA meta tags: `theme-color`, `og:type/url/image/locale`, Twitter Card, `<link rel="manifest">`

### Changed
- `src/App.jsx` — Lazy load 8 pages (HabitsPage, FocusPage, TeamPage, DashboardPage, QuizPage, LeaderboardPage, FriendsPage, JourneyPage) với `React.lazy` + `Suspense`. LandingPage + TrackerPage vẫn eager (entry points). Mỗi page = 1 JS chunk riêng
- `src/App.jsx` — Wrap toàn bộ Routes trong `<ErrorBoundary>` 
- `src/App.jsx` — Thêm `<PageMeta />` component cập nhật `document.title` + `meta[description]` theo route
- `src/components/DailyChallenge.jsx` — Fix: thay hash-by-date bằng pick-by-streak-day. User mới (streak=0/1) sẽ thấy Challenge Ngày 1, không còn hiện "Final Boss"
- `src/pages/TrackerPage.jsx` — Pass `streak` prop vào `<DailyChallenge>`

### Bundle Impact (gzip)
| Before | After |
|--------|-------|
| 1 chunk ~350kB | Main 79kB + pages 0.6-9kB each (lazy loaded) |

---

## v1.6.2 — 2026-04-19

### Added
- `data/migration_v1.6.2.sql` — Tạo bảng `xp_logs` (UUID, amount, reason, meta JSONB, RLS) và `friendships` (requester/addressee FK, status enum, UNIQUE constraint, RLS). Enable Realtime cho `team_check_logs`, `team_members`, `progress`, `xp_logs`

### Fixed
- `GET /xp_logs 404` — bảng chưa tồn tại, cơ bản vì code sử dụng bảng từ trước khi migration chạy
- `GET /friendships 404` — tương tự, bảng chưa được tạo trong DB
- `cannot add postgres_changes callbacks for realtime:team-v3-*` — `team_check_logs` + `team_members` + `progress` chưa được add vào `supabase_realtime` publication

### Changed
- `src/hooks/useMoodSkip.js` — Xóa localStorage khỏi `useMoodLog` + `useSkipReasons`. Supabase-first, load từ DB khi login, in-memory cho guest, rollback khi lỗi
- `src/hooks/useCustomHabits.js` — Supabase-first. One-time migrate `vl_custom_habits` rồi wipe. Load DB on login, in-memory default habits cho guest, optimistic CRUD với rollback
- `src/hooks/useXpStore.js` — Thêm Supabase `xp_logs` làm primary. Migrate `vl_xp_store` 1 lần rồi wipe. async `addXp()` với rollback
- `src/hooks/useFocusTimer.js` — Xóa `vl_focus_sessions` + `vl_custom_habits` + `vl_habit_progress` direct reads. Sessions load từ Supabase on login. XP award qua Supabase trực tiếp (deduped). Habit auto-tick thông qua `CustomEvent focus:habit-tick` (loose coupling)
- `src/hooks/useFocusTimer.js` — Xóa `vl_focus_sessions` + `vl_custom_habits` + `vl_habit_progress` direct reads. Sessions load từ Supabase on login. XP award qua Supabase trực tiếp (deduped). Habit auto-tick thông qua `CustomEvent focus:habit-tick` (loose coupling)
- `src/hooks/useHabitLogs.js` — Xóa `saveLocal()` sau khi fetch từ DB. Wipe `vl_habit_progress` sau migration. Thêm event listener `focus:habit-tick` → auto-tick habit khi focus đủ duration target
- `src/pages/TrackerPage.jsx` — Import `useHabitLogs`, dùng `habitProg` thay direct LS read. Xóa `localStorage.removeItem(vl_habit_data / vl_habit_progress / vl_custom_habits)` khỏi `handleRenew` + `handleNewChallenge`
- `vl_focus_settings` giữ lại trong localStorage — đây là UI preference, không phải user data

### Technical Debt Resolved
- Toàn bộ **user data** bây giờ dùng Supabase làm primary. localStorage chỉ còn UI state flags & settings
- Xóa coupling trực tiếp giữa `useFocusTimer` → `vl_custom_habits` → `vl_habit_progress` (bộ 3 reads LS bị xóa)

---

## v1.6.1 — 2026-04-19

### Changed
- `src/hooks/useHabitStore.js` — Xóa localStorage làm primary storage cho habit data. Supabase `progress` table là sole source of truth khi đã login. Guest mode dùng in-memory state (reset khi refresh — acceptable). Migration vẫn chạy lần cuối để import `vl_habit_data` cũ rồi xoá sạch.
- Bump migration flag key từ `vl_migrated` sang `vl_migrated_v2` để force re-run migration cho user cũ
- Thêm rollback optimistic update khi Supabase toggle thất bại

### Removed
- `src/hooks/useHabitStore.js` — Xóa `localStorage.setItem(STORAGE_KEY, ...)` khỏi tất cả các đường ghi. `vl_habit_data` key không còn được write nữa.

### Technical Debt Resolved
- `vl_habit_data` (localStorage) → Supabase `progress`: data bền vững, cross-device, không còn mất streak khi đăng nhập trên thiết bị khác

---

## v1.6.0 — 2026-04-19

### Added
- `src/pages/JourneyPage.jsx` — Trang Lộ Trình 3 tab: Đang Chạy / Khám Phá / Lịch Sử
- `src/components/journey/ActiveJourneyPanel.jsx` — Progress ring SVG, habit snapshot chips, renew/extend/quit actions với confirm modal
- `src/components/journey/ProgramBrowser.jsx` — Grid 5 templates, category filter tabs, load từ Supabase (fallback local JSON)
- `src/components/journey/JourneyHistory.jsx` — List các journey đã kết thúc, status badges (completed/archived/extended)
- `src/components/journey/CustomJourneyModal.jsx` — Modal tự tạo lộ trình: tên, mô tả, duration picker (14/21/30/60/custom)
- `src/data/programs.json` — 5 system templates (Rule 14: dữ liệu tách khỏi component, dùng làm offline fallback)
- `src/styles/journey.css` — Full CSS: progress ring, program cards glassmorphism, tabs animated, status badges, modals
- Route `/journey` — thêm vào `App.jsx`
- `src/components/Navbar.jsx` — Nav link "🗺 Lộ Trình"

### Changed
- `src/pages/HabitsPage.jsx` — Journey banner: active = "Lộ Trình — Ngày X/Y", inactive = CTA "Chọn lộ trình →". Import `journey.css` + `react-router-dom Link`
- `src/pages/TrackerPage.jsx` — `WeekDots` nhận `journeyStart` prop từ `activeJourney.started_at` → dots anchor đúng ngày bắt đầu journey thật
- `src/components/CompletionModal.jsx` — Thêm Option C "🗺 Chọn Lộ Trình Mới" → navigate `/journey`. Dùng `useNavigate` thay inline handler
- `docs/PLAN.md` — Dashboard Journey Selector thêm vào Phase 6 backlog

### Fixed
- `JourneyPage.jsx` — Dùng `AuthModal` thay `alert()` khi guest click Bắt Đầu
- `JourneyPage.jsx` — Layout wrapper đồng nhất với các page khác: `min-height: 100vh; padding: 6rem 0 4rem; background: var(--bg-primary)` + `.container` div
- `src/styles/journey.css` — `.journey-page` chuẩn hóa theo `tracker-v2-page` pattern, thêm `.journey-page-inner` cho max-width 900px

---

## v1.5.0 — 2026-04-19

### Added
- `data/migration_v1.5.0.sql` — 5 bảng mới: `programs`, `program_habits`, `user_journeys`, `journey_habits`, `habit_logs` + RLS + indexes + 5 seed templates
- `src/hooks/useHabitLogs.js` — Thay thế `vl_habit_progress` localStorage bằng Supabase `habit_logs`. One-time silent migration. Giữ cùng format `habitProg` map để UI backward-compatible
- `src/hooks/useJourney.js` — Lifecycle management: start/complete/renew/extend journey. `ensureDefaultJourney()` auto-wrap habits cũ

### Changed
- `src/pages/HabitsPage.jsx` — Dùng `useHabitLogs` + `useJourney` thay vì đọc/ghi `vl_habit_progress` trực tiếp
- `docs/ARCHITECTURE.md` — Cập nhật hooks, Supabase tables, localStorage keys (v1.5.0)

### Technical Debt Resolved
- `vl_habit_progress` (localStorage) → `habit_logs` (Supabase): data bền vững, cross-device, có thể xem lại lịch sử

---

## v1.4.5 — 2026-04-19

### Added
- `src/data/quotes.json` — 30 câu trích dẫn động lực tiếng Việt (Rule 14: tách ra khỏi component)
- `src/pages/HabitsPage.jsx` — Daily motivational quote card xoay theo ngày trong năm
- `src/pages/HabitsPage.jsx` — Header stat cards: Habits count 🎯 + Ngày còn lại ⏳
- `src/pages/HabitsPage.jsx` — Tab "📊 Theo Tuần": PerHabitWeeklyGrid 14 ngày per-habit
- `src/pages/HabitsPage.jsx` — Per-habit streak 🔥N trong today list
- `src/pages/HabitsPage.jsx` — Counter badge X/N habits done hôm nay
- `src/pages/HabitsPage.jsx` — `computeHabitStreak()` + `dayPct()` helpers

### Changed
- `src/pages/HabitsPage.jsx` — Weekly grid: gradient cell (partial day = tint màu habit)
- `src/pages/HabitsPage.jsx` — Weekly grid: header row % completion toàn bộ habits per-day

---

## v1.4.0 — 2026-04-18

### Added
- `data/migration_v1.4.0.sql` — Thêm cột `action`, `status`, `cycle_count`, `conquered_at` vào bảng `habits`
- `src/data/habits.json` — Thêm field `action` cho 3 default habits
- `src/components/LoginNudgeModal.jsx` — Bottom sheet nhắc đăng ký cho guest sau ngày 1
- `src/styles/completion.css` — Certificate styles (seal, divider, dual CTA options)

### Changed
- `src/hooks/useCustomHabits.js` — Thêm `conquestHabit()`, `renewHabit()`, computed `activeHabits`, `conqueredHabits`
- `src/components/HabitManager.jsx` — Thêm field `action` (hành động cụ thể) vào form
- `src/components/CompletionModal.jsx` — Redesign thành Certificate modal: 2 CTA (Gia Hạn / Thử Thách Mới)
- `src/pages/HabitsPage.jsx` — Thêm Celebration banner + Conquered Habits section + LoginNudgeModal
- `src/pages/TrackerPage.jsx` — Wire `onRenew` / `onNewChallenge` cho CompletionModal

---


### Added
- `src/hooks/useTeam.js` — Team hook: fetch N members (batch), realtime subscription, create/join/leave team
- `src/hooks/useTeamCheck.js` — Check logic: week-2 lock enforcement, submit team_check_logs, validate per-user
- `src/hooks/useTeamRules.js` — Rules hook: propose rules, agree/reject flow, status computation (pending→active/rejected)
- `src/components/team/TeamMemberCard.jsx` — Per-member card: week badge, 7-day mini heatmap, lock state, check button
- `src/components/team/TeammateCheckPanel.jsx` — Done/Fail modal: required reason on fail, realtime feedback
- `src/components/team/JoinSyncModal.jsx` — Week sync modal: restart vs continue choice when joining mid-program
- `src/components/team/TeamRules.jsx` — Rules section: list rules, TeamRuleCard with agree/reject UI, propose form
- `docs/supabase_team_v3.sql` — Full DB migration: 5 new tables, indexes, RLS policies, realtime publication
- `vercel.json` — SPA routing config for Vercel deploy

### Changed
- `src/pages/TeamPage.jsx` — Full refactor: N-member grid (Duo/Trio/Squad), all new hooks + components wired, demo mode with 3 mock members
- `src/styles/team.css` — Full rewrite: N-member responsive grid, member card styles, check panel modal, join sync modal, rules section

### Database Schema (run `docs/supabase_team_v3.sql`)
- `teams` — added `name`, `max_members`, `created_by`, `activated_at`
- `team_members` — junction table (N per team), `role`, `week_sync`
- `user_programs` — per-user 21-day journey, `started_at`, `current_week`, `reset_count`
- `team_check_logs` — accountability checks, UNIQUE(team_id, checked_id, date)
- `team_rules` — reward/punishment rules with trigger types
- `team_rule_agreements` — per-member approval flow

---

## v2.0.0-auth — 2026-04-15

### Added
- `src/lib/supabase.js` — Singleton Supabase client, safe fallback when keys not set
- `.env.local.example` — Template for Supabase credentials
- `src/contexts/AuthContext.jsx` — Full auth context: signIn, signUp, Google OAuth, signOut, profile
- `src/components/AuthModal.jsx` — Login / Register / Google tabs with error UX
- `src/styles/auth.css` — Modal, input, avatar, user menu dropdown styles
- `src/pages/FriendsPage.jsx` — Friend search, send/accept/decline requests, friend list
- `src/styles/friends.css` — Friends page styles

### Changed
- `src/hooks/useHabitStore.js` — Dual mode: Supabase when authenticated, localStorage when guest, auto-migration on first login
- `src/components/Navbar.jsx` — Avatar + dropdown menu when logged in, login button when guest
- `src/pages/TeamPage.jsx` — Real Supabase create/join team, realtime subscription, reactions to DB, auth wall + demo bypass

---

## v1.1.0 — 2026-04-14

### Added
- `src/hooks/useXpStore.js` — XP/Level system: 6 levels, localStorage, milestone awards
- `src/components/XpBar.jsx` — Compact (Navbar) + full card (TrackerPage) XP display
- `src/components/DailyChallenge.jsx` — 21-challenge pool, date-seeded daily challenge, +20 XP on complete
- `src/pages/QuizPage.jsx` — 10 MCQ questions (brain science), route `/quiz`, XP reward
- `src/hooks/useNotifications.js` — Browser Notification API, schedule daily reminder
- `src/components/NotificationSettings.jsx` — Toggle + time picker in TrackerPage
- `src/pages/LeaderboardPage.jsx` — 3 tabs (weekly/monthly/all-time), podium top 3, mock + real user, route `/leaderboard`
- `src/components/TestimonialsSection.jsx` — 4 testimonial cards on LandingPage

### Changed
- `src/components/Navbar.jsx` — Added Quiz, Leaderboard links + compact XpBar
- `src/components/TrackerSection.jsx` — +10 XP per daily check (deduped by date)
- `src/pages/TrackerPage.jsx` — XP milestone toast + browser notification scheduling
- Fix countdown: localStorage-persisted 7-day rolling window

---

## v1.0.0 — 2026-04-13

### Added
- Full design system: CSS tokens, glassmorphism, dark mode, animations (`global.css`)
- `src/components/Navbar.jsx` — Sticky + mobile burger menu
- `src/components/HeroSection.jsx` — Typewriter, floating orbs, dual CTA, stats counter
- `src/components/ContentSections.jsx` — Problem toggle + Knowledge 3-cards + MiniLesson popup
- `src/components/RoadmapSection.jsx` — Interactive 3-week timeline with task expansion
- `src/components/TrackerSection.jsx` — Habit table T2→CN × 3 weeks (PDF-accurate)
- `src/components/ReverseSection.jsx` — Split-screen old vs new approach
- `src/components/PricingSection.jsx` — Pricing card + live countdown timer
- `src/pages/LandingPage.jsx` — 7-section landing assembly
- `src/pages/TrackerPage.jsx` — 28-day heatmap + day-of-week bar chart + insights
- `src/pages/TeamPage.jsx` — Team Mode: invite code, mock teammate, emoji reactions, auth wall
- `src/pages/DashboardPage.jsx` — Analytics dashboard
- `src/hooks/useHabitStore.js` — localStorage: streak, badge, completion tracking
- `src/App.jsx` — BrowserRouter + 4 routes
- `README.md`, `CHANGELOG.md`, SEO meta tags in `index.html`
