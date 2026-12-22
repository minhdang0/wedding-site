import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { API_CONFIG, isApiRequest, isAuthPath } from './api.config';
import { AUTH_RETRIED, PUBLIC_REQUEST, SKIP_AUTH_REFRESH } from './http-context';

/**
 * Tự làm mới phiên khi accessToken hết hạn:
 * 1. request API trả 401 -> gọi API refresh (cookie refreshToken httpOnly tự đi kèm);
 * 2. server trả cookie accessToken MỚI, giữ nguyên refreshToken và hạn ban đầu;
 * 3. gửi lại request ban đầu đúng 1 lần.
 * Nhiều request cùng 401 một lúc chỉ gây ra ĐÚNG 1 lần refresh, các request còn lại chờ kết quả đó.
 * Refresh thất bại -> xoá phiên, báo hết hạn đăng nhập (trừ request công khai).
 */
export const authRefreshInterceptor: HttpInterceptorFn = (req, next) => {
  const cfg = inject(API_CONFIG);
  const auth = inject(AuthService);

  if (!isApiRequest(cfg, req.url) || req.context.get(SKIP_AUTH_REFRESH) || isAuthPath(cfg, req.url)) {
    return next(req);
  }
  // đã biết chắc là chưa đăng nhập (vd: vừa đăng xuất / phiên đã hết) -> không gọi refresh vô ích
  if (auth.status() === 'anonymous') {
    return next(req);
  }

  return next(req).pipe(
    catchError((err: unknown) => {
      if (!(err instanceof HttpErrorResponse) || err.status !== 401 || req.context.get(AUTH_RETRIED)) {
        return throwError(() => err);
      }
      return auth.refreshSession().pipe(
        switchMap(() => {
          req.context.set(AUTH_RETRIED, true);
          return next(req);
        }),
        catchError((refreshErr: unknown) => {
          if (!req.context.get(PUBLIC_REQUEST)) auth.handleSessionExpired();
          // trả về lỗi 401 gốc để nơi gọi xử lý như bình thường
          return throwError(() => (refreshErr instanceof HttpErrorResponse ? err : refreshErr));
        }),
      );
    }),
  );
};
