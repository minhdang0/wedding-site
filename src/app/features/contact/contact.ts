import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { OrderService } from '../../core/services/order.service';
import { SectionTitle } from '../../shared/components/section-title/section-title';

@Component({
  selector: 'app-contact',
  imports: [ReactiveFormsModule, SectionTitle],
  templateUrl: './contact.html',
  styleUrl: './contact.scss',
})
export class Contact {
  private readonly orders = inject(OrderService);
  protected readonly sent = signal(false);
  protected readonly open = signal<number | null>(0);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', Validators.required],
    phone: ['', [Validators.required, Validators.pattern(/^(0|\+84)\d{9,10}$/)]],
    message: ['', [Validators.required, Validators.minLength(5)]],
  });

  protected readonly faqs = [
    { q: 'Bao lâu thì có link thiệp?', a: 'Trong vòng 24 giờ sau khi bạn gửi đủ thông tin và ảnh cưới.' },
    { q: 'Có sửa thông tin sau khi gửi được không?', a: 'Được, bạn báo lại và chúng mình sửa miễn phí trong thời gian sử dụng link.' },
    { q: 'Khách mở thiệp có cần cài gì không?', a: 'Không. Khách chỉ cần bấm vào link, thiệp mở ngay trên trình duyệt điện thoại.' },
    { q: 'Có làm link riêng cho từng khách được không?', a: 'Có, gói Cao cấp hỗ trợ link mang tên từng khách mời (Thân mời …).' },
    { q: 'Tiền mừng cưới có đi qua bên mình không?', a: 'Không. Mã QR là tài khoản của chính hai bạn, khách chuyển thẳng cho hai bạn.' },
  ];

  protected invalid(name: 'name' | 'phone' | 'message'): boolean {
    const c = this.form.controls[name];
    return c.invalid && c.touched;
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.orders.sendContact(this.form.getRawValue());
    this.sent.set(true);
    this.form.reset();
  }
}
