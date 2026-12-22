import { HttpContext, HttpContextToken } from '@angular/common/http';

/** Không tự refresh token khi request này trả 401 */
export const SKIP_AUTH_REFRESH = new HttpContextToken<boolean>(() => false);
/** Đánh dấu request đã được gửi lại sau khi refresh (chỉ gửi lại 1 lần) */
export const AUTH_RETRIED = new HttpContextToken<boolean>(() => false);
/** Đánh dấu request đã được gửi lại sau khi lấy CSRF token mới (chỉ 1 lần) */
export const CSRF_RETRIED = new HttpContextToken<boolean>(() => false);
/** Không cần đăng nhập (vd: xem mẫu thiệp công khai) -> 401 không đá người dùng ra */
export const PUBLIC_REQUEST = new HttpContextToken<boolean>(() => false);

export const publicContext = () => new HttpContext().set(PUBLIC_REQUEST, true);
