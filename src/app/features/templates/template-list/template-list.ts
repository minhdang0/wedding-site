import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { TemplateService } from '../../../core/services/template.service';
import { TemplateCard } from '../../../shared/components/template-card/template-card';
import { SectionTitle } from '../../../shared/components/section-title/section-title';

type SortKey = 'default' | 'price-asc' | 'price-desc';

/** Thư viện mẫu thiệp: lọc theo phong cách, tìm theo tên, sắp xếp theo giá */
@Component({
  selector: 'app-template-list',
  imports: [TemplateCard, SectionTitle],
  templateUrl: './template-list.html',
  styleUrl: './template-list.scss',
})
export class TemplateList {
  protected readonly store = inject(TemplateService);
  protected readonly tag = signal<string>(inject(ActivatedRoute).snapshot.queryParamMap.get('tag') ?? '');
  protected readonly query = signal('');
  protected readonly sort = signal<SortKey>('default');

  protected readonly list = computed(() => {
    const q = this.normalize(this.query());
    const tag = this.tag();
    const items = this.store
      .templates()
      .filter((t) => (!tag || t.tags.includes(tag)) && (!q || this.normalize(t.name + ' ' + t.tagline).includes(q)));
    if (this.sort() === 'price-asc') return [...items].sort((a, b) => a.price - b.price);
    if (this.sort() === 'price-desc') return [...items].sort((a, b) => b.price - a.price);
    return items;
  });

  /** bỏ dấu tiếng Việt để tìm "dong" vẫn ra "Đông" */
  private normalize(s: string): string {
    return s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().trim();
  }

  protected onSort(value: string): void {
    this.sort.set(value as SortKey);
  }
}
