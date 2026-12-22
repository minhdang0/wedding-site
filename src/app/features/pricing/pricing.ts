import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { OrderService } from '../../core/services/order.service';
import { VndPipe } from '../../shared/pipes/vnd.pipe';
import { SectionTitle } from '../../shared/components/section-title/section-title';

@Component({
  selector: 'app-pricing',
  imports: [RouterLink, VndPipe, SectionTitle],
  template: `
    <section class="container page">
      <app-section-title kicker="Pricing" title="Bảng giá thiệp cưới online" subtitle="Thanh toán một lần, không phí duy trì trong thời gian sử dụng link." />
      <div class="plans">
        @for (p of packages; track p.id) {
          <article class="plan card" [class.is-hot]="p.highlight">
            @if (p.highlight) {
              <span class="ribbon">Được chọn nhiều</span>
            }
            <h2>{{ p.name }}</h2>
            <p class="price">{{ p.price | vnd }}</p>
            <ul>
              @for (perk of p.perks; track perk) {
                <li>{{ perk }}</li>
              }
            </ul>
            <a class="btn btn--block" [class.btn--primary]="p.highlight" [class.btn--ghost]="!p.highlight" routerLink="/dat-thiep" [queryParams]="{ goi: p.id }"
              >Chọn gói {{ p.name }}</a
            >
          </article>
        }
      </div>
    </section>
  `,
  styles: `
    .page { padding-top: 3.5rem; }
    .plans { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1.6rem; align-items: stretch; }
    .plan { position: relative; display: flex; flex-direction: column; padding: 2.2rem 1.8rem; }
    .plan.is-hot { outline: 2px solid var(--rose-700); transform: translateY(-10px); }
    .ribbon { position: absolute; top: -14px; left: 50%; translate: -50% 0; padding: 0.3rem 0.9rem; border-radius: 999px; background: var(--rose-700); color: #fff; font-size: 0.75rem; white-space: nowrap; }
    h2 { margin: 0; font-family: var(--f-serif); font-size: 1.6rem; }
    .price { margin: 0.4rem 0 1.4rem; font-size: 2rem; font-weight: 700; color: var(--rose-700); }
    ul { flex: 1; margin: 0 0 1.6rem; padding: 0; list-style: none; }
    li { position: relative; padding: 0.35rem 0 0.35rem 1.4rem; font-size: 0.92rem; border-bottom: 1px dashed var(--line); }
    li::before { content: '✓'; position: absolute; left: 0; color: var(--rose-700); font-weight: 700; }
    @media (max-width: 860px) { .plans { grid-template-columns: 1fr; } .plan.is-hot { transform: none; } }
  `,
})
export class Pricing {
  protected readonly packages = inject(OrderService).packages;
}
