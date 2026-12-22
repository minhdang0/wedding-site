import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { WeddingTemplate } from '../models/template.model';

/** Đọc danh sách mẫu thiệp từ public/data/templates.json (sau này thay bằng API) */
@Injectable({ providedIn: 'root' })
export class TemplateService {
  private readonly http = inject(HttpClient);
  private readonly _templates = signal<WeddingTemplate[]>([]);
  private readonly _loaded = signal(false);

  readonly templates = this._templates.asReadonly();
  readonly loaded = this._loaded.asReadonly();
  /** Tất cả nhãn phong cách, dùng cho bộ lọc */
  readonly tags = computed(() => [...new Set(this._templates().flatMap((t) => t.tags))]);

  constructor() {
    this.http.get<WeddingTemplate[]>('data/templates.json').subscribe({
      next: (list) => {
        this._templates.set(list);
        this._loaded.set(true);
      },
      error: () => this._loaded.set(true),
    });
  }

  byId(id: string) {
    return computed(() => this._templates().find((t) => t.id === id));
  }
}
