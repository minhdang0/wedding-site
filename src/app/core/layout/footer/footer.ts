import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-footer',
  imports: [RouterLink],
  template: `
    <footer class="foot">
      <div class="container grid">
        <div>
          <p class="brand">Thiệp <em>Hồng</em></p>
          <p class="muted">Thiệp cưới online: gửi link, khách mở trên điện thoại, xem ảnh, nghe nhạc, gửi lời chúc và mừng cưới.</p>
        </div>
        <div>
          <p class="h">Khám phá</p>
          <a routerLink="/mau-thiep">Mẫu thiệp</a>
          <a routerLink="/bang-gia">Bảng giá</a>
          <a routerLink="/dat-thiep">Đặt thiệp</a>
        </div>
        <div>
          <p class="h">Hỗ trợ</p>
          <a routerLink="/lien-he">Liên hệ</a>
          <a routerLink="/lien-he" fragment="faq">Câu hỏi thường gặp</a>
        </div>
      </div>
      <p class="copy">© {{ year }} Thiệp Hồng</p>
    </footer>
  `,
  styles: `
    .foot { margin-top: 5rem; padding: 3.5rem 0 1.5rem; background: var(--rose-900); color: rgb(255 255 255 / 85%); }
    .grid { display: grid; grid-template-columns: 2fr 1fr 1fr; gap: 2rem; }
    .brand { margin: 0 0 0.6rem; font-family: var(--f-serif); font-size: 1.6rem; color: #fff; }
    .brand em { color: var(--blush-300); }
    .muted { max-width: 26rem; font-size: 0.9rem; line-height: 1.7; }
    .h { margin: 0 0 0.8rem; font-weight: 600; color: #fff; }
    a { display: block; margin-bottom: 0.5rem; color: inherit; text-decoration: none; font-size: 0.9rem; }
    a:hover { color: #fff; }
    .copy { margin: 2.5rem 0 0; text-align: center; font-size: 0.8rem; opacity: 0.6; }
    @media (max-width: 700px) { .grid { grid-template-columns: 1fr 1fr; } .grid > :first-child { grid-column: 1 / -1; } }
  `,
})
export class Footer {
  protected readonly year = new Date().getFullYear();
}
