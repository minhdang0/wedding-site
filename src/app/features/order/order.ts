import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { TemplateService } from '../../core/services/template.service';
import { OrderService } from '../../core/services/order.service';
import { PackageId, WeddingOrder } from '../../core/models/order.model';
import { VndPipe } from '../../shared/pipes/vnd.pipe';
import { SectionTitle } from '../../shared/components/section-title/section-title';

/** Form đặt thiệp: chọn mẫu + gói, thông tin lễ cưới, thông tin liên hệ */
@Component({
  selector: 'app-order',
  imports: [ReactiveFormsModule, RouterLink, VndPipe, SectionTitle],
  templateUrl: './order.html',
  styleUrl: './order.scss',
})
export class Order {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  protected readonly templates = inject(TemplateService).templates;
  protected readonly orders = inject(OrderService);
  protected readonly done = signal<WeddingOrder | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    templateId: [this.route.snapshot.queryParamMap.get('mau') ?? '', Validators.required],
    packageId: [(this.route.snapshot.queryParamMap.get('goi') as PackageId) ?? 'standard', Validators.required],
    groomName: ['', [Validators.required, Validators.maxLength(40)]],
    brideName: ['', [Validators.required, Validators.maxLength(40)]],
    weddingDate: ['', Validators.required],
    ceremonyTime: ['09:00', Validators.required],
    feastTime: ['11:00', Validators.required],
    venue: ['', Validators.required],
    contactName: ['', Validators.required],
    phone: ['', [Validators.required, Validators.pattern(/^(0|\+84)\d{9,10}$/)]],
    email: ['', Validators.email],
    note: [''],
  });

  private readonly value = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });
  protected readonly chosen = computed(() => this.templates().find((t) => t.id === this.value().templateId));
  protected readonly pack = computed(() => this.orders.packages.find((p) => p.id === this.value().packageId));

  protected invalid(name: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || c.dirty);
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.done.set(this.orders.submitOrder(this.form.getRawValue()));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  protected again(): void {
    this.done.set(null);
    this.form.reset();
  }
}
