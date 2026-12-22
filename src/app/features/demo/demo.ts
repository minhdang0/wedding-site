import { Component, DestroyRef, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { DomSanitizer, Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { TemplateService } from '../../core/services/template.service';
import { DraftService, WeddingData } from '../../core/services/draft.service';
import { finalizeData } from '../../shared/utils/wedding-data';
import { safeInvitationUrl } from '../../shared/utils/safe-url';

/**
 * Link demo: /demo/:id?to=Tên khách
 * Thiệp chiếm trọn màn hình, không có header/footer của trang — trông như thiệp đã deploy thật,
 * gửi link qua Zalo/Messenger cho khách xem thử được ngay.
 * ?draft=1: hiện bản nháp đang chỉnh ở /chinh-thiep/:id (localStorage của trình duyệt này).
 */
@Component({
  selector: 'app-demo',
  imports: [RouterLink],
  template: `
    @if (src(); as s) {
      <iframe class="frame" [src]="s" [title]="template()?.name ?? 'Thiệp cưới'" allow="autoplay; fullscreen"></iframe>
    } @else if (loaded()) {
      <div class="missing">
        <p>Không tìm thấy thiệp này.</p>
        <a routerLink="/mau-thiep">Xem các mẫu thiệp</a>
      </div>
    }
  `,
  styles: `
    :host { position: fixed; inset: 0; z-index: 100; background: #000; }
    .frame { display: block; width: 100%; height: 100%; height: 100dvh; border: 0; background: #fff; }
    .missing { display: grid; place-content: center; gap: 1rem; height: 100%; color: #fff; text-align: center; }
    .missing a { color: #f0dde2; }
  `,
})
export class Demo {
  readonly id = input.required<string>();
  /** tên khách mời hiện trên cổng thiệp (?to=...) */
  readonly to = input<string>('');
  /** ?draft=1 -> thiệp đọc bản nháp (qua public/editor-bridge.js) */
  readonly draft = input<string>('');
  private readonly draftData = signal<WeddingData | null | undefined>(undefined);

  private readonly store = inject(TemplateService);
  private readonly sanitizer = inject(DomSanitizer);
  protected readonly loaded = this.store.loaded;
  protected readonly template = computed(() => this.store.templates().find((t) => t.id === this.id()));
  protected readonly src = computed(() => {
    const t = this.template();
    if (!t) return null;
    if (this.draft() && this.draftData() === undefined) return null; // chờ đọc bản nháp xong
    const url = this.to() ? `${t.url}?to=${encodeURIComponent(this.to())}` : t.url;
    return this.sanitizer.bypassSecurityTrustResourceUrl(safeInvitationUrl(url));
  });

  constructor() {
    const title = inject(Title);
    effect(() => {
      const t = this.template();
      if (t) title.setTitle(`Thiệp cưới · ${t.name}`);
    });

    const drafts = inject(DraftService);
    const host = window as unknown as { __inviteEditor?: { data: () => WeddingData } };
    effect(() => {
      const t = this.template();
      if (!t || !this.draft()) return;
      const d = drafts.get(t.id); // bản nháp trong localStorage của trình duyệt này
      if (d) host.__inviteEditor = { data: () => finalizeData(d, { dateFrom: t.editor?.dateFrom }) };
      untracked(() => this.draftData.set(d));
    });
    inject(DestroyRef).onDestroy(() => delete host.__inviteEditor);
  }
}
