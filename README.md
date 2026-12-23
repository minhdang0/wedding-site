# Thiệp Hồng — trang giới thiệu thiệp cưới online (Angular)

Trang để khách xem và chọn các mẫu thiệp cưới trong thư mục `wedding-invitation`.
Chưa có backend: đơn đặt thiệp, liên hệ và danh sách yêu thích lưu tạm trong `localStorage` của trình duyệt.

## Chạy thử

Yêu cầu: Node.js 20.19+ (khuyên dùng 22), npm.

```bash
cd wedding-invitation/wedding-site
npm install
npm start          # http://localhost:4200
npm run build      # bản chạy thật -> dist/wedding-site/browser
```

`npm start` và `npm run build` tự chạy `npm run sync` trước: chép các thiệp ở thư mục cha
(`../wek-xuan`, `../wed-rose`, …) vào `public/invitations/` (bỏ qua `_to_delete`).
Sửa thiệp xong thì chạy lại `npm run sync` (hoặc khởi động lại `npm start`).

## Chức năng

| Trang | Đường dẫn | Nội dung |
| --- | --- | --- |
| Trang chủ | `/` | Giới thiệu, mẫu nổi bật, 3 bước đặt thiệp, tính năng |
| Mẫu thiệp | `/mau-thiep` | Lọc theo phong cách, tìm (không dấu vẫn ra), sắp xếp theo giá |
| Chi tiết mẫu | `/mau-thiep/:id` | Thiệp chạy thật trong khung điện thoại, tính năng, giá, mẫu tương tự |
| Xem như link thật | `/demo/:id?to=Tên khách` | Thiệp chạy toàn màn hình như bản đã đăng, có tên khách mời |
| Chỉnh thiệp | `/chinh-thiep/:id` | Bên trái sửa dữ liệu theo từng phần (tên, gia đình, ngày giờ, địa điểm, ảnh, mừng cưới); bên phải thiệp đổi ngay và tự cuộn tới phần đang sửa. Bản nháp lưu trong `localStorage` (`thiep-draft:<id>`), không sửa dữ liệu gốc |
| Đặt thiệp | `/dat-thiep?mau=…&goi=…` | Form có kiểm tra dữ liệu, trả mã đơn |
| Bảng giá | `/bang-gia` | 3 gói |
| Liên hệ | `/lien-he` | Form liên hệ + câu hỏi thường gặp (`#faq`) |
| Yêu thích | `/yeu-thich` | Mẫu đã bấm ♡ |

**Xem thử khi rê chuột:** bình thường thẻ chỉ hiện ảnh chụp màn cổng (`public/covers/<id>.webp`); rê chuột mới nạp thiệp vào iframe thu nhỏ, mỗi lúc chỉ một thiệp chạy, tắt tiếng, tự bấm mở cổng,
chờ hiệu ứng mở xong rồi cuộn chầm chậm từ trên xuống; hết trang thì quay lại đầu.
Trên điện thoại (không có rê chuột) dùng nút **Xem thử** trên thẻ.
Thiệp phải chạy cùng tên miền với trang (đã lo bằng `npm run sync`), nếu không trình duyệt sẽ không cho điều khiển iframe.

## Cấu trúc thư mục

```
wedding-site/
├─ public/
│  ├─ data/templates.json        # danh sách mẫu thiệp (thêm mẫu mới ở đây) + cấu hình trang chỉnh thiệp (editor.sections)
│  ├─ editor-bridge.js           # chèn vào thiệp khi sync: cho thiệp đọc bản nháp đang sửa
│  └─ invitations/               # thiệp được chép vào (tự sinh, không sửa tay)
├─ scripts/sync-invitations.mjs  # chép thiệp từ thư mục cha
└─ src/
   ├─ index.html, main.ts, styles.scss   # biến màu, nút, ô nhập dùng chung
   └─ app/
      ├─ app.ts / app.html / app.config.ts / app.routes.ts
      ├─ core/                    # dùng một lần cho cả ứng dụng
      │  ├─ layout/header, layout/footer
      │  ├─ models/               # template.model.ts, order.model.ts
      │  └─ services/             # template, favorite, order, storage, draft (bản nháp chỉnh thiệp), view
      ├─ shared/                  # dùng lại ở nhiều trang
      │  ├─ components/template-card   # thẻ mẫu + xem thử khi rê chuột
      │  ├─ components/phone-frame     # khung điện thoại chứa thiệp
      │  ├─ components/section-title
      │  ├─ pipes/vnd.pipe.ts           # 399000 -> 399.000đ
      │  └─ utils/invitation-preview.ts # mở cổng + tự cuộn thiệp trong iframe
      └─ features/                # mỗi trang một thư mục, nạp lười (lazy)
         ├─ home/  templates/template-list/  templates/template-detail/
         ├─ editor/ (chỉnh thiệp + xem trực tiếp)  demo/ (link xem như thật)
         ├─ order/  pricing/  contact/  favorites/  not-found/
```

## Thêm một mẫu thiệp

1. Đặt thư mục thiệp cạnh `wedding-site` (vd `../wek-moi/index.html`).
2. Thêm một mục vào `public/data/templates.json`:
   - `id` trùng tên thư mục, `url`: `invitations/wek-moi/index.html`
   - `poster`: ảnh bìa trong thư mục thiệp
   - `cover`: ảnh chụp màn cổng cỡ 390×693 (đặt trong `public/covers`), `thumb`: poster thu nhỏ rộng 480px. Không có thì dùng `poster`. Đổi thiết kế cổng thì chụp lại `cover`
   - `preview.openSelector`: phần tử bấm để mở cổng (vd `#gate-seal`)
   - `preview.openDelay`: số ms chờ hiệu ứng mở cổng chạy xong
   - `editor.sections`: mỗi nhóm dữ liệu trong trang chỉnh thiệp ứng với phần tử nào trong thiệp (để thiệp tự cuộn tới), `null` nếu thiệp không có phần đó
   - Dữ liệu thiệp phải nằm trong `assets/data/wedding.json` (cùng khung dữ liệu với các thiệp khác) thì trang chỉnh thiệp mới sửa được
3. `npm start` lại.

## Khi có backend

Chỉ cần sửa `core/services`:
- `TemplateService`: đổi `data/templates.json` thành API danh sách mẫu.
- `OrderService.submitOrder` / `sendContact`: đổi phần lưu `localStorage` thành `HttpClient.post(...)`.

## Lưu ý

- Giá và nội dung các gói trong `OrderService.packages` là số liệu mẫu, sửa lại cho đúng.
- `guard.js` trong một số thiệp có chế độ chống mở công cụ kiểm tra. Khi đưa lên tên miền thật
  (không phải localhost), cần thêm tên miền vào `allowHosts` của guard.js, nếu không thiệp nằm trong thẻ xem thử có thể bị khoá.

## Deploy tạm lên Vercel

Vercel chỉ nhận thư mục `wedding-site`, nên thiệp được chép sẵn (và nén ảnh) vào `public/invitations` rồi commit cùng code.

```bash
cd wedding-site
npm i -D sharp            # lần đầu
npm run deploy:prep       # chép thiệp + nén ảnh (tối đa 2000px) + bỏ nhạc không dùng
git init && git add . && git commit -m "deploy"
# tạo repo trống trên GitHub rồi:
git remote add origin https://github.com/<tài-khoản>/wedding-site.git
git branch -M main && git push -u origin main
```

Vào vercel.com → Add New → Project → Import repo vừa đẩy → Deploy (cấu hình build đã có trong `vercel.json`).
Lần sau sửa thiệp: `npm run deploy:prep` → `git add . && git commit -m "cập nhật" && git push` (Vercel tự build lại).

Lưu ý: `npm start` sẽ chép lại ảnh gốc chưa nén vào `public/invitations` — luôn chạy `npm run deploy:prep` ngay trước khi commit.
