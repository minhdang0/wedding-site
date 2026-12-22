import { inject } from '@angular/core';
import { CanActivateFn, CanMatchFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { API_CONFIG } from '../http/api.config';
import { AuthService } from './auth.service';

/** Chỉ cho vào khi đã đăng nhập (và có 1 trong các quyền, nếu truyền data: { roles: [...] }) */
export const authGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const cfg = inject(API_CONFIG);
  const roles = (route.data?.['roles'] as string[] | undefined) ?? [];
  return auth.loadMe().pipe(
    map((u) => {
      if (!u) return router.createUrlTree([cfg.loginRoute], { queryParams: { returnUrl: state.url } });
      if (roles.length && !auth.hasRole(...roles)) return router.createUrlTree(['/']);
      return true;
    }),
  );
};

/** Trang chỉ dành cho khách chưa đăng nhập (đăng nhập, đăng ký) */
export const guestGuard: CanMatchFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.loadMe().pipe(map((u) => (u ? router.createUrlTree(['/']) : true)));
};
