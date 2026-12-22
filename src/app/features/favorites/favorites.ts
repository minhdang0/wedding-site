import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TemplateService } from '../../core/services/template.service';
import { FavoriteService } from '../../core/services/favorite.service';
import { TemplateCard } from '../../shared/components/template-card/template-card';
import { SectionTitle } from '../../shared/components/section-title/section-title';

@Component({
  selector: 'app-favorites',
  imports: [RouterLink, TemplateCard, SectionTitle],
  template: `
    <section class="container page">
      <app-section-title kicker="Saved" title="Mẫu thiệp yêu thích" subtitle="Lưu trên trình duyệt này để bạn so sánh và gửi cho người ấy." />
      <div class="grid">
        @for (t of list(); track t.id) {
          <app-template-card [template]="t" />
        } @empty {
          <div class="empty">
            <p>Bạn chưa thích mẫu nào. Bấm ♡ trên thẻ mẫu thiệp để lưu lại.</p>
            <a class="btn btn--primary" routerLink="/mau-thiep">Xem mẫu thiệp</a>
          </div>
        }
      </div>
    </section>
  `,
  styles: `
    .page { padding-top: 3.5rem; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 1.8rem; }
    .empty { grid-column: 1 / -1; padding: 3rem 0; text-align: center; color: var(--ink-soft); }
  `,
})
export class Favorites {
  private readonly store = inject(TemplateService);
  private readonly favorites = inject(FavoriteService);
  protected readonly list = computed(() => this.store.templates().filter((t) => this.favorites.ids().includes(t.id)));
}
