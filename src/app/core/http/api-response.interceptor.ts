import { HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { map } from 'rxjs';
import { API_CONFIG, isApiRequest } from './api.config';

/** Khung response chung của backend (com.invitation.common.api.ApiResponse) */
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export function isApiResponse(body: unknown): body is ApiResponse<unknown> {
  return !!body && typeof body === 'object' && typeof (body as ApiResponse<unknown>).success === 'boolean' && 'data' in body;
}

/** Bóc { success, message, data } -> nơi gọi chỉ nhận data. Lỗi (4xx/5xx) giữ nguyên cho toApiError xử lý. */
export const apiResponseInterceptor: HttpInterceptorFn = (req, next) => {
  if (!isApiRequest(inject(API_CONFIG), req.url)) return next(req);
  return next(req).pipe(map((e) => (e instanceof HttpResponse && isApiResponse(e.body) ? e.clone({ body: e.body.data }) : e)));
};
