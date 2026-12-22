import { HttpClient, HttpContext, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, throwError, timeout } from 'rxjs';
import { API_CONFIG, apiUrl } from './api.config';
import { toApiError } from './api-error';
import { PUBLIC_REQUEST } from './http-context';

type Params = HttpParams | Record<string, string | number | boolean | readonly (string | number | boolean)[] | null | undefined>;

export interface ApiOptions {
  params?: Params;
  headers?: HttpHeaders | Record<string, string>;
  context?: HttpContext;
  /** API công khai: 401 không chuyển về trang đăng nhập */
  public?: boolean;
  /** ghi đè thời gian chờ (ms) */
  timeoutMs?: number;
}

/**
 * HttpClient riêng của app để gọi backend:
 *   api.get<Order[]>('/orders', { params: { page: 1 } })
 *   api.post<Order>('/orders', body)
 * - tự ghép baseUrl, bỏ tham số null/undefined;
 * - cookie đăng nhập, CSRF, tự refresh token do các interceptor lo;
 * - lỗi luôn là ApiError (status, message tiếng Việt, fieldErrors).
 */
@Injectable({ providedIn: 'root' })
export class ApiClient {
  private readonly http = inject(HttpClient);
  private readonly cfg = inject(API_CONFIG);

  get<T>(path: string, o: ApiOptions = {}): Observable<T> {
    return this.wrap(this.http.get<T>(apiUrl(this.cfg, path), this.opts(o)), o);
  }

  post<T>(path: string, body: unknown = {}, o: ApiOptions = {}): Observable<T> {
    return this.wrap(this.http.post<T>(apiUrl(this.cfg, path), body, this.opts(o)), o);
  }

  put<T>(path: string, body: unknown = {}, o: ApiOptions = {}): Observable<T> {
    return this.wrap(this.http.put<T>(apiUrl(this.cfg, path), body, this.opts(o)), o);
  }

  patch<T>(path: string, body: unknown = {}, o: ApiOptions = {}): Observable<T> {
    return this.wrap(this.http.patch<T>(apiUrl(this.cfg, path), body, this.opts(o)), o);
  }

  delete<T>(path: string, o: ApiOptions = {}): Observable<T> {
    return this.wrap(this.http.delete<T>(apiUrl(this.cfg, path), this.opts(o)), o);
  }

  /** Tải file lên (ảnh cưới…). Không đặt Content-Type: trình duyệt tự thêm boundary */
  upload<T>(path: string, files: Record<string, File | Blob | string>, o: ApiOptions = {}): Observable<T> {
    const form = new FormData();
    Object.entries(files).forEach(([k, v]) => form.append(k, v));
    return this.post<T>(path, form, { timeoutMs: 120000, ...o });
  }

  private opts(o: ApiOptions) {
    const context = o.context ?? new HttpContext();
    if (o.public) context.set(PUBLIC_REQUEST, true);
    return { params: this.clean(o.params), headers: o.headers, context };
  }

  private clean(p?: Params): HttpParams | undefined {
    if (!p || p instanceof HttpParams) return p;
    let out = new HttpParams();
    for (const [k, v] of Object.entries(p)) {
      if (v == null) continue;
      if (Array.isArray(v)) v.forEach((x) => (out = out.append(k, String(x))));
      else out = out.set(k, String(v));
    }
    return out;
  }

  private wrap<T>(req: Observable<T>, o: ApiOptions): Observable<T> {
    return req.pipe(
      timeout(o.timeoutMs ?? this.cfg.timeoutMs),
      catchError((e) => throwError(() => toApiError(e))),
    );
  }
}
