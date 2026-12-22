import { HttpBackend, HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, finalize, map, of, shareReplay } from 'rxjs';
import { API_CONFIG, apiUrl } from './api.config';
import { ApiResponse } from './api-response.interceptor';
import { readCookie } from './cookies';

/** Lấy / làm mới CSRF token. Chỉ gọi API csrf 1 lần dù nhiều request cùng cần. */
@Injectable({ providedIn: 'root' })
export class CsrfService {
  private readonly cfg = inject(API_CONFIG);
  /** HttpClient "trần", đi thẳng ra mạng, không qua interceptor (tránh vòng lặp) */
  private readonly raw = new HttpClient(inject(HttpBackend));
  private inFlight$: Observable<string | null> | null = null;
  /** token lấy từ body API csrf (khi API ở tên miền khác, JS không đọc được cookie của tên miền đó) */
  private memoryToken: string | null = null;

  current(): string | null {
    return readCookie(this.cfg.csrfCookie) ?? this.memoryToken;
  }

  /** Có token sẵn thì dùng, chưa có thì gọi API csrf */
  ensureToken(): Observable<string | null> {
    const t = this.current();
    return t ? of(t) : this.refreshToken();
  }

  /** Luôn xin token mới từ server */
  refreshToken(): Observable<string | null> {
    this.inFlight$ ??= this.raw
      .get<ApiResponse<{ token: string; headerName: string }> | null>(apiUrl(this.cfg, this.cfg.csrfPath), { withCredentials: true })
      .pipe(
        map((body) => {
          this.memoryToken = body?.data?.token ?? null;
          return readCookie(this.cfg.csrfCookie) ?? this.memoryToken;
        }),
        catchError(() => of(this.current())),
        finalize(() => (this.inFlight$ = null)),
        shareReplay({ bufferSize: 1, refCount: false }),
      );
    return this.inFlight$;
  }

  clear() {
    this.memoryToken = null;
  }
}
