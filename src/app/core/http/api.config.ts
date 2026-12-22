import { InjectionToken } from '@angular/core';

/** Cấu hình gọi API backend (Spring Boot). Đổi trong app.config.ts bằng provideApiConfig({...}) */
export interface ApiConfig {
  /**
   * Gốc API. Nên để cùng tên miền với web ('/api') và dùng proxy (dev: proxy.conf.json, Vercel: rewrites)
   * để cookie là cookie "first-party" -> đặt được SameSite=Strict, chống CSRF tốt nhất.
   */
  baseUrl: string;
  /** API cấp lại accessToken mới (đọc refreshToken từ cookie httpOnly) */
  refreshPath: string;
  /** API trả cookie CSRF (Spring Security 6 chỉ tạo cookie khi có request đọc token) */
  csrfPath: string;
  /** Tên cookie chứa CSRF token (cookie KHÔNG httpOnly để JS đọc được) */
  csrfCookie: string;
  /** Tên header gửi CSRF token lên */
  csrfHeader: string;
  /** Các API xác thực: không tự refresh khi chúng trả 401 */
  authPaths: string[];
  /** Thời gian chờ tối đa mỗi request (ms) */
  timeoutMs: number;
  /** Trang đăng nhập: chuyển tới khi phiên hết hạn (kèm ?returnUrl=) */
  loginRoute: string;
}

export const DEFAULT_API_CONFIG: ApiConfig = {
  baseUrl: '/api',
  refreshPath: '/auth/refresh',
  csrfPath: '/auth/csrf',
  csrfCookie: 'XSRF-TOKEN',
  csrfHeader: 'X-XSRF-TOKEN',
  authPaths: ['/auth/login', '/auth/refresh', '/auth/logout', '/auth/csrf', '/auth/register'],
  timeoutMs: 20000,
  loginRoute: '/dang-nhap',
};

export const API_CONFIG = new InjectionToken<ApiConfig>('API_CONFIG', {
  providedIn: 'root',
  factory: () => DEFAULT_API_CONFIG,
});

export function provideApiConfig(config: Partial<ApiConfig>) {
  return { provide: API_CONFIG, useValue: { ...DEFAULT_API_CONFIG, ...config } };
}

/** URL tuyệt đối của 1 đường dẫn API */
export function apiUrl(cfg: ApiConfig, path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return cfg.baseUrl.replace(/\/+$/, '') + '/' + path.replace(/^\/+/, '');
}

/** Request có gửi tới backend của mình không (chỉ khi đó mới gắn cookie / CSRF) */
export function isApiRequest(cfg: ApiConfig, url: string): boolean {
  const base = cfg.baseUrl.replace(/\/+$/, '');
  if (/^https?:\/\//i.test(base)) return url === base || url.startsWith(base + '/');
  // base tương đối ('/api'): chấp nhận '/api/...' và 'https://<cùng origin>/api/...'
  try {
    const u = new URL(url, location.origin);
    return u.origin === location.origin && (u.pathname === base || u.pathname.startsWith(base + '/'));
  } catch {
    return false;
  }
}

/** Request có phải API xác thực (login/refresh/logout/csrf) không */
export function isAuthPath(cfg: ApiConfig, url: string): boolean {
  return cfg.authPaths.some((p) => url.split('?')[0].endsWith(p));
}
