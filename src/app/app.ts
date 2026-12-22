import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { Header } from './core/layout/header/header';
import { Footer } from './core/layout/footer/footer';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Header, Footer],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  private readonly router = inject(Router);
  /** trang link demo (/demo/...) và trình chỉnh thiệp (/chinh-thiep/...) chiếm trọn màn hình, ẩn header/footer */
  protected readonly bare = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map((e) => /^\/(demo|chinh-thiep)\//.test((e as NavigationEnd).urlAfterRedirects)),
    ),
    { initialValue: /\/(demo|chinh-thiep)\//.test(location.pathname) },
  );
}
