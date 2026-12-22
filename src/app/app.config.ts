import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withFetch, withInterceptors, withNoXsrfProtection } from '@angular/common/http';
import { apiInterceptors, provideApiConfig } from './core/http';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // HttpClient: cookie httpOnly + tự refresh token + CSRF (xem core/http). Tắt XSRF mặc định vì đã tự làm (hỗ trợ cả API khác tên miền)
    provideHttpClient(withFetch(), withInterceptors(apiInterceptors), withNoXsrfProtection()),
    // địa chỉ API: '/api' (dev đi qua proxy.conf.json tới Spring Boot :8080)
    provideApiConfig({ baseUrl: '/api' }),
    provideRouter(
      routes,
      withComponentInputBinding(), // :id trong URL -> input() của component
      withInMemoryScrolling({ scrollPositionRestoration: 'top', anchorScrolling: 'enabled' }),
    ),
  ],
};
