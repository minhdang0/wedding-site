import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  template: `
    <section class="container nf">
      <p class="big">404</p>
      <h1>Trang này không tồn tại</h1>
      <a class="btn btn--primary" routerLink="/">Về trang chủ</a>
    </section>
  `,
  styles: `
    .nf { padding: 7rem 0; text-align: center; }
    .big { margin: 0; font-family: var(--f-script); font-size: 6rem; color: var(--rose-500); }
    h1 { margin: 0 0 1.5rem; font-family: var(--f-serif); }
  `,
})
export class NotFound {}
