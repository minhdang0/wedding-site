import { HttpClient, HttpContext } from '@angular/common/http';
import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, finalize, map, of, shareReplay, switchMap, tap, throwError } from 'rxjs';
import { API_CONFIG, apiUrl } from '../http/api.config';
import { CsrfService } from '../http/csrf.service';
import { PUBLIC_REQUEST, SKIP_AUTH_REFRESH } from '../http/http-context';
import { AuthStatus, AuthUser, LoginRequest } from './auth.models';

type TabMessage = { type: 'login' | 'logout' | 'refreshed' };

/**
 * Quản lý phiên đăng nhập dùng cookie httpOnly:
 * - accessToken / refreshToken nằm trong cookie httpOnly do server đặt -> JS (kể cả mã độc XSS) không đọc được,
 *   không lưu gì vào localStorage / sessionStorage.
 * - Frontend chỉ giữ thông tin người dùng (AuthUser) trong bộ nhớ, lấy từ API /auth/me.
 * - Đồng bộ đăng nhập / đăng xuất giữa các tab bằng BroadcastChannel.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly cfg = inject(API_CONFIG);
  private readonly csrf = inject(CsrfService);
  private readonly router = inject(Router);

  private readonly _user = signal<AuthUser | null>(null);
  private readonly _status = signal<AuthStatus>('unknown');
  readonly user = this._user.asReadonly();
  readonly status = this._status.asReadonly();
  readonly isLoggedIn = computed(() => this._status() === 'authenticated');

  private refresh$: Observable<void> | null = null;
  private me$: Observable<AuthUser | null> | null = null;
  private readonly channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('thiep-hong-auth') : null;
  private expiredHandled = false;

  constructor() {
    this.channel?.addEventListener('message', (e: MessageEvent<TabMessage>) => {
      if (e.data?.type === 'logout') this.clear();
      if (e.data?.type === 'login') this.loadMe(true).subscribe();
    });
    inject(DestroyRef).onDestroy(() => this.channel?.close());
  }

  private url(path: string) {
    return apiUrl(this.cfg, path);
  }

  /** Hỏi server xem cookie hiện tại còn phiên không (gọi khi mở app, khi vào trang cần đăng nhập) */
  loadMe(force = false): Observable<AuthUser | null> {
    if (!force && this._status() !== 'unknown') return of(this._user());
    this.me$ ??= this.http
      // PUBLIC_REQUEST: chưa đăng nhập thì 401 là bình thường, không chuyển trang
      .get<AuthUser>(this.url('/auth/me'), { context: new HttpContext().set(PUBLIC_REQUEST, true) })
      .pipe(
        tap((u) => this.setUser(u)),
        catchError(() => {
          this.clear();
          return of(null);
        }),
        finalize(() => (this.me$ = null)),
        shareReplay({ bufferSize: 1, refCount: false }),
      );
    return this.me$;
  }

  login(body: LoginRequest): Observable<AuthUser> {
    return this.http.post<AuthUser | null>(this.url('/auth/login'), body).pipe(
      // đăng nhập xong server đổi CSRF token (chống session fixation) -> lấy token mới
      switchMap((u) => this.csrf.refreshToken().pipe(map(() => u))),
      switchMap((u) => (u ? of(u) : this.loadMe(true).pipe(map((x) => x as AuthUser)))),
      tap((u) => {
        this.setUser(u);
        this.expiredHandled = false;
        this.channel?.postMessage({ type: 'login' } satisfies TabMessage);
      }),
    );
  }

  logout(): Observable<void> {
    return this.http.post<void>(this.url('/auth/logout'), {}, { context: new HttpContext().set(SKIP_AUTH_REFRESH, true) }).pipe(
      catchError(() => of(void 0)), // server lỗi vẫn xoá phiên phía trình duyệt
      tap(() => {
        this.clear();
        this.csrf.clear();
        this.channel?.postMessage({ type: 'logout' } satisfies TabMessage);
      }),
      map(() => void 0),
    );
  }

  /**
   * Gọi API refresh: server đọc cookie refreshToken, trả cookie accessToken mới, giữ nguyên refreshToken.
   * Nhiều request cùng gọi -> dùng chung 1 lần refresh (tránh gọi thừa).
   */
  refreshSession(): Observable<void> {
    this.refresh$ ??= this.http
      .post<void>(this.url(this.cfg.refreshPath), {}, { context: new HttpContext().set(SKIP_AUTH_REFRESH, true) })
      .pipe(
        map(() => void 0),
        catchError((err) => throwError(() => err)),
        finalize(() => (this.refresh$ = null)),
        shareReplay({ bufferSize: 1, refCount: false }),
      );
    return this.refresh$;
  }

  /** Refresh thất bại (refreshToken hết hạn / bị thu hồi): xoá phiên, về trang đăng nhập */
  handleSessionExpired() {
    const wasLoggedIn = this._status() === 'authenticated';
    this.clear();
    if (this.expiredHandled) return;
    this.expiredHandled = true;
    this.channel?.postMessage({ type: 'logout' } satisfies TabMessage);
    if (wasLoggedIn || this.router.url !== '/') {
      const returnUrl = this.router.url.startsWith(this.cfg.loginRoute) ? undefined : this.router.url;
      this.router.navigate([this.cfg.loginRoute], { queryParams: { returnUrl, expired: 1 } });
    }
  }

  hasRole(...roles: string[]): boolean {
    const role = this._user()?.role;
    return !!role && roles.includes(role);
  }

  private setUser(u: AuthUser) {
    this._user.set(u);
    this._status.set('authenticated');
  }

  private clear() {
    this._user.set(null);
    this._status.set('anonymous');
  }
}
