import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { API_CONFIG, isApiRequest } from './api.config';
import { CSRF_RETRIED } from './http-context';
import { CsrfService } from './csrf.service';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS', 'TRACE']);

/**
 * Chống CSRF theo kiểu "double submit cookie" (Spring Security CookieCsrfTokenRepository):
 * - server đặt cookie XSRF-TOKEN (không httpOnly), JS đọc rồi gửi lại trong header X-XSRF-TOKEN;
 * - trang web lạ có thể khiến trình duyệt gửi cookie, nhưng không đọc được cookie để đặt header -> bị chặn.
 * Áp dụng cho mọi request thay đổi dữ liệu (POST/PUT/PATCH/DELETE) tới backend của mình, kể cả khác tên miền
 * (XSRF có sẵn của Angular bỏ qua URL tuyệt đối nên ở đây tự làm).
 * Nếu server trả 403 vì token cũ (vd: vừa refresh/đăng nhập, token đã đổi) -> lấy token mới và gửi lại 1 lần.
 */
export const csrfInterceptor: HttpInterceptorFn = (req, next) => {
  const cfg = inject(API_CONFIG);
  const csrf = inject(CsrfService);
  if (SAFE_METHODS.has(req.method) || !isApiRequest(cfg, req.url)) return next(req);

  const send = (token: string | null) =>
    next(token ? req.clone({ setHeaders: { [cfg.csrfHeader]: token } }) : req);

  return csrf.ensureToken().pipe(
    switchMap((token) => send(token)),
    catchError((err: unknown) => {
      if (err instanceof HttpErrorResponse && err.status === 403 && !req.context.get(CSRF_RETRIED)) {
        req.context.set(CSRF_RETRIED, true);
        return csrf.refreshToken().pipe(switchMap((token) => send(token)));
      }
      return throwError(() => err);
    }),
  );
};
