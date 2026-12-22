import { Injectable, signal } from '@angular/core';
import { readStore, writeStore } from './storage';

/**
 * Lượt xem từng mẫu thiệp.
 * Chưa có backend: lấy số gốc trong templates.json (trường "views") cộng thêm lượt xem trên trình duyệt này.
 * Khi có API chỉ cần đổi hit() thành POST và đọc số từ máy chủ.
 */
@Injectable({ providedIn: 'root' })
export class ViewService {
  private readonly key = 'thiep.views';
  private readonly _extra = signal<Record<string, number>>(readStore<Record<string, number>>(this.key, {}));
  /** đã đếm trong phiên này chưa (mỗi mẫu chỉ đếm 1 lần mỗi phiên) */
  private readonly counted = new Set<string>();

  total(id: string, base = 0): number {
    return base + (this._extra()[id] ?? 0);
  }

  hit(id: string): void {
    if (this.counted.has(id)) return;
    this.counted.add(id);
    this._extra.update((m) => ({ ...m, [id]: (m[id] ?? 0) + 1 }));
    writeStore(this.key, this._extra());
  }
}
