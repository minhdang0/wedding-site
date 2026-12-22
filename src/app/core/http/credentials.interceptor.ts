import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { API_CONFIG, isApiRequest } from './api.config';

/**
 * Gửi kèm cookie (accessToken / refreshToken httpOnly) CHỈ cho request tới backend của mình.
 * Request ra ngoài (Google Fonts, CDN, …) không bao giờ mang cookie đăng nhập.
 */
export const credentialsInterceptor: HttpInterceptorFn = (req, next) => {
  const cfg = inject(API_CONFIG);
  if (!isApiRequest(cfg, req.url)) return next(req);
  return next(req.clone({ withCredentials: true }));
};
