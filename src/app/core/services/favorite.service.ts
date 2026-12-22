import { Injectable, computed, signal } from '@angular/core';
import { readStore, writeStore } from './storage';

/** Mẫu thiệp yêu thích của khách (lưu trên trình duyệt) */
@Injectable({ providedIn: 'root' })
export class FavoriteService {
  private readonly key = 'thiep.favorites';
  private readonly _ids = signal<string[]>(readStore<string[]>(this.key, []));

  readonly ids = this._ids.asReadonly();
  readonly count = computed(() => this._ids().length);

  has(id: string): boolean {
    return this._ids().includes(id);
  }

  toggle(id: string): void {
    this._ids.update((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
    writeStore(this.key, this._ids());
  }
}
