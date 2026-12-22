import { Component, computed, input, output, signal } from '@angular/core';
import { fileToDataUrl, resolveAsset } from '../../../shared/utils/wedding-data';

/** Một ô ảnh: bấm để tải ảnh lên, đổi hoặc xoá */
@Component({
  selector: 'app-image-field',
  template: `
    <div class="img-field" [class.wide]="wide()">
      <button type="button" class="thumb" (click)="file.click()" [attr.aria-label]="'Tải ' + label()">
        @if (url()) {
          <img [src]="url()" alt="" />
          <span class="over">Đổi ảnh</span>
        } @else {
          <span class="plus">＋</span>
          <span class="empty">Tải ảnh</span>
        }
        @if (busy()) {
          <span class="busy">Đang xử lý…</span>
        }
      </button>
      <div class="meta">
        <span class="lbl">{{ label() }}</span>
        @if (hint()) {
          <span class="hint">{{ hint() }}</span>
        }
        @if (url()) {
          <button type="button" class="link" (click)="changed.emit(null)">Xoá ảnh</button>
        }
      </div>
      <input #file type="file" accept="image/*" hidden (change)="pick($event)" />
    </div>
  `,
  styleUrl: './image-field.scss',
})
export class ImageField {
  readonly src = input<string | null | undefined>();
  /** thư mục thiệp để hiện ảnh mẫu có đường dẫn tương đối */
  readonly base = input.required<string>();
  readonly label = input('Ảnh');
  readonly hint = input('');
  /** ảnh nằm ngang (khung rộng) */
  readonly wide = input(false);
  /** giữ PNG, kích thước nhỏ (mã QR) */
  readonly qr = input(false);
  readonly changed = output<string | null>();

  protected readonly busy = signal(false);
  protected readonly url = computed(() => resolveAsset(this.src(), this.base()));

  protected async pick(ev: Event): Promise<void> {
    const el = ev.target as HTMLInputElement;
    const f = el.files?.[0];
    el.value = '';
    if (!f) return;
    this.busy.set(true);
    try {
      this.changed.emit(await fileToDataUrl(f, this.qr() ? 800 : 1280, this.qr()));
    } finally {
      this.busy.set(false);
    }
  }
}
