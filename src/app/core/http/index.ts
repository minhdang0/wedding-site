import { HttpInterceptorFn } from '@angular/common/http';
import { apiResponseInterceptor } from './api-response.interceptor';
import { authRefreshInterceptor } from './auth-refresh.interceptor';
import { credentialsInterceptor } from './credentials.interceptor';
import { csrfInterceptor } from './csrf.interceptor';

export * from './api.config';
export * from './api-client';
export * from './api-error';
export * from './http-context';

/**
 * Thứ tự quan trọng:
 * 1. authRefresh ngoài cùng: khi gửi lại request sau refresh, request đi qua csrf lần nữa -> lấy CSRF token MỚI;
 * 2. csrf: gắn header X-XSRF-TOKEN cho POST/PUT/PATCH/DELETE;
 * 3. credentials: gửi cookie httpOnly, chỉ cho backend của mình;
 * 4. apiResponse: bóc { success, message, data } của backend, chỉ trả data.
 */
export const apiInterceptors: HttpInterceptorFn[] = [authRefreshInterceptor, csrfInterceptor, credentialsInterceptor, apiResponseInterceptor];
