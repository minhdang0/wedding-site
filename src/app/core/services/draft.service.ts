import { Injectable } from '@angular/core';

/** Dữ liệu một thiệp: nội dung assets/data/wedding.json (khung chung v2) */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type WeddingData = Record<string, any>;

const PREFIX = 'thiep-draft:';

/**
 * Bản nháp khi khách chỉnh thiệp: CHỈ lưu tạm trong localStorage của trình duyệt đang dùng,
 * riêng từng mẫu. Không bao giờ ghi vào wedding.json của mẫu (mẫu gốc luôn giữ nguyên).
 * localStorage giới hạn khoảng 5MB: quá giới hạn (nhiều ảnh) thì save() trả về false,
 * thay đổi vẫn hiện trên thiệp nhưng không giữ lại sau khi tải lại trang.
 */
@Injectable({ providedIn: 'root' })
export class DraftService {
  constructor() {
    // bản nháp kiểu cũ (IndexedDB) -> bỏ, để mẫu nào cũng mở ra đúng dữ liệu gốc
    try {
      indexedDB.deleteDatabase('thiep-hong');
    } catch {
      /* không có IndexedDB */
    }
  }

  get(id: string): WeddingData | null {
    try {
      const raw = localStorage.getItem(PREFIX + id);
      return raw ? (JSON.parse(raw) as WeddingData) : null;
    } catch {
      return null;
    }
  }

  /** true = đã lưu; false = vượt dung lượng localStorage */
  save(id: string, data: WeddingData): boolean {
    try {
      localStorage.setItem(PREFIX + id, JSON.stringify(data));
      return true;
    } catch {
      return false;
    }
  }

  remove(id: string): void {
    try {
      localStorage.removeItem(PREFIX + id);
    } catch {
      /* bỏ qua */
    }
  }
}
