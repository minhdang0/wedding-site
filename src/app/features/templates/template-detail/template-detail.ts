import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TemplateService } from '../../../core/services/template.service';
import { FavoriteService } from '../../../core/services/favorite.service';
import { ViewService } from '../../../core/services/view.service';
import { PhoneFrame } from '../../../shared/components/phone-frame/phone-frame';
import { TemplateCard } from '../../../shared/components/template-card/template-card';
import { VndPipe } from '../../../shared/pipes/vnd.pipe';

/** Chi tiết một mẫu: chạy thiệp thật trong khung điện thoại + thông tin + nút đặt */
@Component({
  selector: 'app-template-detail',
  imports: [RouterLink, PhoneFrame, TemplateCard, VndPipe],
  templateUrl: './template-detail.html',
  styleUrl: './template-detail.scss',
})
export class TemplateDetail {
  /** :id trong đường dẫn (nhận qua withComponentInputBinding) */
  readonly id = input.required<string>();

  private readonly store = inject(TemplateService);
  protected readonly favorites = inject(FavoriteService);
  protected readonly loaded = this.store.loaded;
  private readonly views = inject(ViewService);

  protected readonly template = computed(() => this.store.templates().find((t) => t.id === this.id()));
  protected readonly viewCount = computed(() => {
    const t = this.template();
    return t ? this.views.total(t.id, t.views) : 0;
  });

  constructor() {
    // mở trang chi tiết = 1 lượt xem
    effect(() => {
      const t = this.template();
      if (t) this.views.hit(t.id);
    });
  }

  /** link demo như thiệp đã deploy thật: /demo/:id?to=Tên khách */
  protected readonly guest = signal('');
  protected readonly copied = signal(false);
  protected readonly demoLink = computed(() => {
    const t = this.template();
    if (!t) return '';
    const url = new URL('demo/' + t.id, document.baseURI);
    if (this.guest().trim()) url.searchParams.set('to', this.guest().trim());
    return url.toString();
  });

  protected async copyLink(): Promise<void> {
    const link = this.demoLink();
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      // trình duyệt chặn clipboard (http, iframe...) -> chép kiểu cũ
      const ta = document.createElement('textarea');
      ta.value = link;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 1800);
  }

  protected readonly related = computed(() => {
    const t = this.template();
    if (!t) return [];
    return this.store
      .templates()
      .filter((x) => x.id !== t.id && x.tags.some((tag) => t.tags.includes(tag)))
      .slice(0, 3);
  });
}
