# Mộc Lan · Thiệp cưới HTML, CSS và JavaScript

Mở index.html để xem ngay. Chạm dấu sáp vàng để mở thiệp và bật nhạc. Có thể thêm `?guest=Minh%20Anh` vào liên kết để ghi tên khách.

## Chỉnh dữ liệu

Sửa assets/data/wedding.json. Khi chạy trên website, thiệp đọc tệp này trực tiếp. Sau khi chỉnh, chạy `node prepare.mjs` trong thư mục thiệp để cập nhật assets/data/local.js dùng khi mở file trực tiếp. Không cần npm để chạy thiệp. Phông chữ Google Fonts cần kết nối mạng.

- couple và stories chứa tên, gia đình, lời ngỏ, ảnh chân dung.
- event.date theo YYYY-MM-DD, countdownTime theo HH:mm giờ Việt Nam. Kiểm tra riêng ngày âm, lịch trình và địa chỉ trước khi gửi.
- locations nhận danh sách địa điểm và liên kết bản đồ.
- images.heroSlides, gallery, countdownMain, thanks điều khiển ảnh. Dùng ảnh dọc.
- music.audio rỗng sẽ phát nhạc tổng hợp Web Audio. Có thể thay bằng đường dẫn nhạc bạn có quyền sử dụng.
- gift.groom và gift.bride có holder, bank, accountNumber và qr. Bên chưa có số tài khoản hoặc ảnh QR sẽ được ẩn.
- rsvp.endpoint để trống là chế độ thử, không lưu hay gửi dữ liệu. Để nhận phản hồi, đặt URL nhận POST dạng URLSearchParams với name, attend, side, guests, message. Máy chủ cần cho phép CORS nếu khác tên miền và trả HTTP 2xx khi lưu thành công.

Dữ liệu hiện tại là ví dụ. Kiểm tra tên, ngày, địa chỉ và cấu hình trước khi phát hành. Không lưu thông tin bí mật trong mã nguồn trình duyệt.

## Hiệu ứng và lời chúc

Mộc Lan dùng lại invite-kit.js và comet-open.js từ wed-rose. GSAP, ScrollTrigger và SplitText 3.13.0 nằm trong assets/vendor. assets/js/animations.js điều khiển các hiệu ứng riêng của Mộc Lan. Liên kết cá nhân hóa hỗ trợ cả ?to= và ?guest=.

Tường lời chúc dùng assets/data/wish.json và có thể đọc GET từ rsvp.endpoint với action=wishes. Chỉ trả về tên và lời chúc được phép hiển thị. Khi chạy node prepare.mjs, bản mở trực tiếp cũng được cập nhật. Lời chúc thử chỉ hiện trong phiên hiện tại.
