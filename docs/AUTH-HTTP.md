# HttpClient, đăng nhập bằng cookie httpOnly, CSRF và XSS

## Các file

| File | Việc |
| --- | --- |
| `core/http/api.config.ts` | Cấu hình: `baseUrl`, đường dẫn refresh/csrf, tên cookie/header CSRF, trang đăng nhập |
| `core/http/api-client.ts` | `ApiClient`: HttpClient riêng của app (`get/post/put/patch/delete/upload`), lỗi luôn là `ApiError` |
| `core/http/api-error.ts` | Chuẩn hoá lỗi (hỗ trợ body Spring và ProblemDetail), câu báo lỗi tiếng Việt |
| `core/http/credentials.interceptor.ts` | Gửi cookie (`withCredentials`) chỉ tới backend của mình |
| `core/http/csrf.interceptor.ts` + `csrf.service.ts` | Gắn `X-XSRF-TOKEN` cho POST/PUT/PATCH/DELETE; token cũ (403) thì lấy token mới và gửi lại 1 lần |
| `core/http/api-response.interceptor.ts` | Bóc `{ success, message, data }` của backend, nơi gọi chỉ nhận `data` |
| `core/http/auth-refresh.interceptor.ts` | 401 → gọi refresh **một lần duy nhất** cho mọi request đang chờ → gửi lại; refresh hỏng → hết phiên |
| `core/auth/auth.service.ts` | `login / logout / loadMe / refreshSession`, `user()`, `isLoggedIn()`, đồng bộ giữa các tab |
| `core/auth/auth.guard.ts` | `authGuard` (có `data: { roles }`), `guestGuard` |
| `shared/utils/safe-url.ts` | `safeInvitationUrl` (iframe), `safeReturnUrl` (chống open redirect) |

## Dùng trong component / service

```ts
private readonly api = inject(ApiClient);

orders = this.api.get<Order[]>('/orders', { params: { page: 1 } });
save(o: Order) { return this.api.post<Order>('/orders', o); }
upload(f: File) { return this.api.upload<{ url: string }>('/files', { file: f }); }

// API công khai (chưa đăng nhập vẫn gọi được, 401 không chuyển trang)
this.api.get<Template[]>('/templates', { public: true });

// bắt lỗi
.subscribe({ error: (e: ApiError) => this.msg.set(e.message) /* e.fieldErrors['email'] */ });
```

Trang cần đăng nhập:

```ts
{ path: 'tai-khoan', canActivate: [authGuard], loadComponent: ... },
{ path: 'quan-tri', canActivate: [authGuard], data: { roles: ['ADMIN'] }, loadComponent: ... },
{ path: 'dang-nhap', canMatch: [guestGuard], loadComponent: ... },
```

Trang đăng nhập: sau `auth.login(...)` thì `router.navigateByUrl(safeReturnUrl(route.snapshot.queryParamMap.get('returnUrl')))`.

## Luồng tự làm mới token

```
request ──401──▶ authRefreshInterceptor ──▶ POST /api/auth/refresh (cookie refreshToken tự đi kèm)
   ▲                                              │ 200: Set-Cookie accessToken MỚI
   └──────── gửi lại request đúng 1 lần ◀─────────┘ 401: xoá phiên → /dang-nhap?returnUrl=…&expired=1
```

- 5 request cùng 401 → chỉ 1 lần gọi refresh.
- Request gửi lại đi qua CSRF interceptor lần nữa nên luôn dùng CSRF token mới nhất.

## Backend (Spring Boot, `wedding-solution`)

**Cookie** (server đặt, frontend không bao giờ đọc được token):

| Cookie | Thuộc tính |
| --- | --- |
| `accessToken` | `HttpOnly; Secure; SameSite=Strict; Path=/api; Max-Age=900` (15 phút) |
| `refreshToken` | `HttpOnly; Secure; SameSite=Strict; Path=/api/auth; Max-Age=1209600` (14 ngày) — chỉ đi kèm request `/api/auth/*` (refresh, logout) |
| `XSRF-TOKEN` | **không** HttpOnly; `Secure; SameSite=Strict; Path=/` |

Profile dev tắt `Secure` để chạy `http://localhost` (đổi bằng biến `AUTH_COOKIE_SECURE`).

**API** (cột Trả về là phần `data` trong `{ success, message, data }`)

| API | Trả về |
| --- | --- |
| `GET /api/auth/csrf` | `{ token, headerName }` + cookie `XSRF-TOKEN` |
| `POST /api/auth/login` | thông tin user (`AuthUser`) + cookie access/refresh |
| `POST /api/auth/refresh` | `null` + cookie `accessToken` **mới**; refresh token giữ nguyên tới hết hạn 14 ngày |
| `POST /api/auth/logout` | xoá 2 cookie (`Max-Age=0`) + thu hồi refresh token |
| `GET /api/auth/me` | user hiện tại hoặc 401 |
| API khác | access token hết hạn/sai → **401** (không phải 403) |

Cấu hình nằm ở `common/security/SecurityConfig.java` và `common/security/AuthCookies.java` của backend.

Nếu API ở **tên miền khác** (vd `api.thiephong.vn`): bật CORS với `allowCredentials(true)` và `allowedOrigins` cụ thể (không dùng `*`), cookie dùng `SameSite=None; Secure` (hoặc chung tên miền gốc `Domain=.thiephong.vn`). Khuyên dùng cùng tên miền qua proxy như bên dưới.

## Chạy và deploy

- Dev: `npm start` → `/api/*` đi qua `proxy.conf.json` tới `http://localhost:8080` (cùng origin, cookie hoạt động bình thường).
- Vercel: thêm vào `vercel.json` → `rewrites` (đặt **trước** rewrite SPA):
  `{ "source": "/api/:path*", "destination": "https://<domain-backend>/api/:path*" }`

## XSS

- Token nằm trong cookie httpOnly: mã độc XSS (nếu có) cũng không đọc/gửi đi được token. Không lưu gì vào localStorage.
- Angular tự escape `{{ }}` và làm sạch `[innerHTML]`. Không dùng `bypassSecurityTrust*` với dữ liệu người dùng/API; 3 chỗ iframe thiệp đã đi qua `safeInvitationUrl` (chỉ cho `invitations/<mẫu>/…html`).
- `vercel.json` gửi header **Content-Security-Policy** (chỉ cho script cùng tên miền, chặn `<object>`, `base-uri`, không cho trang khác nhúng site trong iframe) + `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`. Thư mục `invitations/` không áp CSP này vì thiệp có script riêng.
- Bản production tắt `inlineCritical` CSS (Angular dùng `onload="..."` nội tuyến, CSP sẽ chặn).
- Nếu gọi API ở tên miền khác, thêm tên miền đó vào `connect-src` của CSP.
- `returnUrl` sau đăng nhập luôn qua `safeReturnUrl` (chống chuyển hướng sang trang lừa đảo).
