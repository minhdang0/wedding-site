import { Injectable, signal } from '@angular/core';
import { ContactMessage, PricingPackage, WeddingOrder } from '../models/order.model';
import { readStore, writeStore } from './storage';

/**
 * Đặt thiệp & liên hệ. Chưa có backend nên lưu tạm trong localStorage;
 * khi có API chỉ cần thay phần thân của submitOrder / sendContact bằng HttpClient.post(...)
 */
@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly orderKey = 'thiep.orders';
  private readonly contactKey = 'thiep.contacts';

  /**
   * Giá tham khảo thị trường thiệp cưới online VN (12/2026): phần đông dịch vụ làm hộ trọn gói
   * để giá 1 thiệp khoảng 119k–199k, thiệp chung 2 nhà ~199k–219k, 2 thiệp riêng ~249k.
   */
  readonly packages: PricingPackage[] = [
    {
      id: 'basic',
      name: 'Gói Riêng',
      price: 149000,
      perks: ['1 thiệp cho nhà trai hoặc nhà gái', 'Làm hộ trọn gói, sửa đến khi ưng', 'Tối đa 20 ảnh cưới, nhạc nền', 'Mừng cưới QR, nhận lời chúc', 'Link dùng 12 tháng'],
    },
    {
      id: 'standard',
      name: 'Gói Đôi',
      price: 199000,
      highlight: true,
      perks: ['1 thiệp chung đủ thông tin 2 nhà', 'Tất cả quyền lợi Gói Riêng', 'Album không giới hạn ảnh', 'Chọn nhạc nền riêng', 'Link dùng 2 năm'],
    },
    {
      id: 'premium',
      name: 'Gói Trọn bộ',
      price: 249000,
      perks: ['2 thiệp riêng nhà trai + nhà gái (khác mẫu được)', 'Tất cả quyền lợi Gói Đôi', 'Link ghi tên từng khách mời', 'Đổi màu, hoạ tiết theo ý', 'Lưu thiệp trọn đời'],
    },
  ];

  private readonly _orders = signal<WeddingOrder[]>(readStore<WeddingOrder[]>(this.orderKey, []));
  readonly orders = this._orders.asReadonly();

  submitOrder(data: Omit<WeddingOrder, 'code' | 'createdAt'>): WeddingOrder {
    const order: WeddingOrder = {
      ...data,
      code: 'TC' + Date.now().toString(36).toUpperCase().slice(-6),
      createdAt: new Date().toISOString(),
    };
    this._orders.update((list) => [order, ...list]);
    writeStore(this.orderKey, this._orders());
    return order;
  }

  sendContact(data: Omit<ContactMessage, 'createdAt'>): void {
    const list = readStore<ContactMessage[]>(this.contactKey, []);
    writeStore(this.contactKey, [{ ...data, createdAt: new Date().toISOString() }, ...list]);
  }
}
