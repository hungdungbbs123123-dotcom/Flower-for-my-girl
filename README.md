# Christmas Tree & Letter (Cây thông Noel & Thư tay)

Một trang web tĩnh cho phép bạn tự tay trang trí cây thông Giáng sinh, treo lời nhắn và ảnh kỷ niệm lên từng quả bóng/hộp quà, chọn nhạc Noel, viết thư tay đặt sau ngôi sao trên đỉnh cây và gửi cho người nhận chỉ qua một đường link duy nhất — không cần server, không framework, không bước build.

## Cấu trúc thư mục

```text
.
├── index.html
├── css/
│   └── style.css      # hệ token màu Giáng sinh (đêm/sáng), dock, modal, phong bì, polaroid
├── js/
│   ├── config.js      # kiểu cây, đèn dây, 7 loại đồ treo, 36 slot cố định, nhạc Noel, giới hạn
│   ├── tree.js        # vẽ cây thông, tuyết phủ, đèn dây, ngôi sao 3 trạng thái, đồ treo & cache sprite
│   ├── scene.js       # bố cục chuẩn hóa, kéo bám slot, intro thắp đèn, tuyết đa lớp, sao băng
│   ├── letter.js      # phong bì Giáng sinh, máy đánh chữ an toàn grapheme, khóa mật khẩu thư
│   ├── music.js       # tổng hợp 4 giai điệu Noel bằng Web Audio API + phát nhạc ngoài URL
│   ├── qr.js          # tạo mã QR thuần JS (offline, không gửi dữ liệu ra ngoài)
│   ├── share.js       # mã hóa/giải mã link chia sẻ schema v3 (#d=...)
│   └── app.js         # trạng thái, thanh công cụ 4 tab, tiến độ đọc ghi chú & khóa mở ngôi sao
├── assets/
│   ├── img/           # thư mục đặt ảnh kỷ niệm nếu muốn đính kèm ảnh từ repo
│   └── music/         # thư mục tùy chọn cho tệp MP3
└── README.md
```

## Tính năng chính

- **3 kiểu cây & 4 chế độ đèn dây**: *Thông xanh*, *Phủ tuyết*, *Trắng tuyết* kết hợp đèn *Vàng ấm*, *Nhiều màu*, *Trắng lạnh* hoặc *Tắt đèn*.
- **7 loại đồ treo & 8 bảng màu (tối đa 24 món)**: *Bóng tròn*, *Khung ảnh (Polaroid)*, *Chuông vàng*, *Kẹo gậy*, *Trái tim*, *Sao nhỏ* bám vào 30 vị trí trên tán cây; *Hộp quà* đặt gọn vào 6 vị trí dưới gốc cây.
- **Lời nhắn & "độ hiếm" cảm xúc trên từng món đồ**:
  - Món thường: lời nhắn chữ (tối đa 300 ký tự).
  - Món đặc biệt: đính kèm ảnh kỷ niệm (hiển thị dạng khung ảnh Polaroid; tối đa 5 ảnh/cây).
  - Món bí mật: đặt câu hỏi gợi ý & mật khẩu băm SHA-256 trước khi mở.
- **Hành trình mở quà theo tiến độ (`sg = 1`)**:
  - Người nhận mở link sẽ thấy cây trong đêm tối mờ và chạm để thắp sáng đèn dây + đồ treo + nhạc.
  - Ngôi sao trên đỉnh cây khóa cho đến khi đọc đủ lời nhắn (`N ≤ 10` cần đọc hết; `N > 10` cần đọc ≥ 70%), rồi bừng sáng rực rỡ để mở phong bì thư cuối cùng.
- **Nhạc Giáng sinh tích hợp & nhạc ngoài**: 4 giai điệu Web Audio API (*Jingle Bells*, *Đêm Thánh Vô Cùng*, *Giáng Sinh An Lành*, *Chuông Ngân Vang*) cùng tùy chọn dán link nhạc trực tiếp (`https://...mp3`).
- **Chia sẻ qua một liên kết + mã QR + lưu ảnh**: Nén bằng `CompressionStream('deflate-raw')` + Base64URL (`#d=...`), tạo mã QR tải về PNG, và nút **📸 Lưu ảnh** xuất ảnh `cay-thong-gui-<ten>.png`.

## Đưa lên GitHub Pages

1. Tạo một repository công khai (public) trên GitHub.
2. Tải toàn bộ thư mục và giữ nguyên cấu trúc tệp (`index.html` ở thư mục gốc).
3. Nếu có đính kèm ảnh chọn từ máy trong ghi chú đồ treo, tải các tệp `.jpg` đã thu nhỏ vào đúng thư mục `assets/img/`.
4. Vào **Settings → Pages**, chọn **Deploy from a branch**, nhánh `main`, thư mục `/ (root)`, rồi bấm **Save**.
5. Mở `https://<user>.github.io/<repo>/`, trang trí cây thông và bấm **📤 Chia sẻ** để lấy link hoặc mã QR gửi cho người nhận.

## Âm nhạc & bản quyền

- 4 bản nhạc tích hợp được tổng hợp trực tiếp bằng Web Audio API từ các giai điệu Giáng sinh thuộc phạm vi công cộng (*Jingle Bells*, *Silent Night*, *We Wish You a Merry Christmas*, *Deck the Halls / Bells*), không phụ thuộc tệp âm thanh ngoài.
- Nếu dùng tệp MP3 riêng hoặc link nhạc ngoài, hãy đảm bảo bạn có quyền sử dụng tệp đó.

## Quyền riêng tư & giới hạn

- Liên kết `#d=...` chứa dữ liệu được **nén & mã hóa URL**, không phải mã hóa đầu cuối; không ghi thông tin nhạy cảm.
- Khóa câu hỏi bí mật bảo vệ trải nghiệm bất ngờ cho người nhận, không thay thế bảo mật chuyên dụng.
- Ảnh xem trước liên kết (Open Graph) giống nhau cho mọi cây thông vì dữ liệu sau dấu `#` không gửi lên máy chủ.
