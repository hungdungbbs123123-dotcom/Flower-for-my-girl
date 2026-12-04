# Digital Bouquet & Letter (Bó hoa số & Thư tay)

Một trang web tĩnh cho phép bạn tự tay kết một bó hoa chuyển động, viết thư tay, chọn nhạc nền và gửi tất cả cho người nhận chỉ qua một đường link duy nhất — không cần server, không framework, không bước build.

## Cấu trúc thư mục

```text
.
├── index.html
├── css/
│   └── style.css
├── js/
│   ├── config.js     # danh sách loài hoa, bảng màu, nhạc nền, giới hạn
│   ├── flowers.js    # vẽ cánh hoa, bông hoa, cành lá, giấy gói và nơ trên canvas
│   ├── scene.js      # bố cục, vòng lặp hoạt ảnh, hạt cánh hoa, kéo thả
│   ├── letter.js     # phong bì, hiệu ứng máy đánh chữ, trình soạn thảo thư
│   ├── music.js      # chọn nhạc và phát âm thanh Web Audio API / audio
│   ├── share.js      # mã hóa và giải mã liên kết chia sẻ (#d=...)
│   └── app.js        # trạng thái, thanh công cụ theo tab, chế độ tạo/xem
├── assets/
│   └── music/        # thư mục tùy chọn cho file MP3
└── README.md
```

## Tính năng chính

- **11 loài hoa vẽ bằng Canvas**: Hồng, Tulip, Cúc, Lily, Hướng dương, Mẫu đơn, Anh đào, Cẩm chướng, Cẩm tú cầu, Oải hương, Hoa bi — tương thích với cả 7 bảng màu (tối đa 40 bông).
- **Kéo thả & tùy biến linh hoạt**: Chạm để chọn hoặc làm tung cánh hoa, kéo để sắp xếp lại vị trí chuẩn hóa theo tỉ lệ màn hình, xóa bông đang chọn hoặc xóa hết để tự kết lại từ đầu.
- **Thư tay & phong bì**: Mở phong bì 3D, hiệu ứng máy đánh chữ an toàn với tiếng Việt có dấu và emoji (`Intl.Segmenter`), hoặc bấm **Viết thư** để mở thẳng trình soạn thảo.
- **Nhạc nền tích hợp**: 4 giai điệu nguyên bản tạo bằng Web Audio API (*Piano dịu êm*, *Hộp nhạc*, *Guitar mộc*, *Đêm tĩnh lặng*) cùng nút bật/tắt tiếng, tự động tạm dừng khi ẩn tab và phát khi người nhận chạm lần đầu.
- **Chia sẻ qua một liên kết**: Dữ liệu được nén bằng `CompressionStream('deflate-raw')` + Base64URL (có phương án dự phòng không nén) và lưu trong phần `#d=...` của URL.
- **Giao diện gọn gàng**: Phân nhóm theo 4 tab (*Hoa*, *Màu*, *Nhạc*, *Thao tác*), hỗ trợ giao diện sáng/tối, vùng an toàn trên di động (`safe-area`) và `prefers-reduced-motion`.

## Đưa lên GitHub Pages

1. Tạo một repository công khai (public) trên GitHub.
2. Tải toàn bộ thư mục và giữ nguyên cấu trúc tệp (`index.html` ở thư mục gốc).
3. Vào **Settings → Pages**.
4. Trong **Build and deployment**, chọn **Deploy from a branch**, nhánh `main`, thư mục `/ (root)`, rồi bấm **Save**.
5. Đợi vài phút và mở `https://<user>.github.io/<repo>/`.
6. Tạo bó hoa trực tiếp trên địa chỉ đã xuất bản đó để liên kết sao chép trỏ đúng tới trang của bạn.

## Âm nhạc & bản quyền

- Mặc định toàn bộ 4 bản nhạc đều được tổng hợp trực tiếp bằng Web Audio API trong trình duyệt, không sử dụng tệp âm thanh bên ngoài nên không phát sinh vấn đề bản quyền.
- Nếu muốn dùng tệp MP3 riêng, đặt tệp vào `assets/music/` và khai báo đường dẫn tương đối trong `js/config.js` (chỉ sử dụng nhạc bạn có quyền xuất bản và ghi chú nguồn tại đây).

## Quyền riêng tư & giới hạn

- Bất kỳ ai có liên kết đều có thể đọc nội dung thư. Dữ liệu chỉ được **mã hóa/nén**, không được mã hóa bảo mật (encryption) — không ghi thông tin nhạy cảm.
- Liên kết đã gửi không thể chỉnh sửa hay thu hồi; để thay đổi nội dung, hãy tạo và gửi một liên kết mới.
- Thư quá dài hoặc quá nhiều hoa sẽ tạo liên kết dài, một số ứng dụng nhắn tin có thể tự cắt ngắn.
- Ảnh xem trước liên kết (Open Graph) giống nhau cho mọi bó hoa vì dữ liệu sau dấu `#` không được gửi lên máy chủ.
