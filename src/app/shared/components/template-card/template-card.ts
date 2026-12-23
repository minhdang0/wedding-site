import { Component, DestroyRef, ElementRef, afterNextRender, computed, inject, input, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DomSanitizer } from '@angular/platform-browser';
import { WeddingTemplate } from '../../../core/models/template.model';
import { FavoriteService } from '../../../core/services/favorite.service';
import { ViewService } from '../../../core/services/view.service';
import { VndPipe } from '../../pipes/vnd.pipe';
import { prepareInvitation, runInvitationPreview } from '../../utils/invitation-preview';
import { safeInvitationUrl } from '../../../shared/utils/safe-url';

/** Thiệp được dựng ở cỡ màn hình điện thoại 9:16 rồi thu nhỏ vừa thẻ */
const PHONE_W = 390;
const PHONE_H = 693;

/**
 * Thẻ mẫu thiệp.
 * - Bình thường: chỉ là ảnh chụp màn cổng (template.cover), KHÔNG có iframe.
 * - Rê chuột (hoặc bấm "Xem thử" trên điện thoại): nạp thiệp thật -> tự bấm mở cổng -> cuộn chầm chậm.
 * - Rời chuột / cuộn khỏi thẻ / mở thẻ khác: bỏ iframe, quay về ảnh.
 * Mỗi lúc chỉ MỘT thẻ có thiệp đang chạy: mỗi thiệp có canvas, GSAP, nhạc riêng nên nhiều iframe cùng lúc làm máy yếu bị giật.
 */
@Component({
  selector: 'app-template-card',
  imports: [RouterLink, VndPipe],
  templateUrl: './template-card.html',
  styleUrl: './template-card.scss',
  host: {
    '(mouseenter)': 'start()',
    '(mouseleave)': 'stop()',
  },
})
export class TemplateCard {
  readonly template = input.required<WeddingTemplate>();

  private readonly sanitizer = inject(DomSanitizer);
  protected readonly favorites = inject(FavoriteService);
  private readonly views = inject(ViewService);

  /** thẻ duy nhất đang chạy thiệp thật */
  private static running: TemplateCard | null = null;

  /** đang có thiệp thật (iframe) trong thẻ */
  protected readonly live = signal(false);
  /** thiệp đã nạp xong */
  protected readonly ready = signal(false);
  /** đang chạy xem thử */
  protected readonly playing = signal(false);
  protected readonly scale = signal(1);
  protected readonly phoneW = PHONE_W;
  protected readonly phoneH = PHONE_H;
  protected readonly src = computed(() => this.sanitizer.bypassSecurityTrustResourceUrl(safeInvitationUrl(this.template().url)));
  protected readonly isFav = computed(() => this.favorites.ids().includes(this.template().id));
  protected readonly viewCount = computed(() => this.views.total(this.template().id, this.template().views));

  private readonly screen = viewChild<ElementRef<HTMLElement>>('screen');
  private stopPreview: () => void = () => {};
  private enterTimer = 0;

  constructor() {
    const ro = new ResizeObserver(() => {
      const w = this.screen()?.nativeElement.clientWidth;
      if (w) this.scale.set(w / PHONE_W);
    });
    // cuộn khỏi thẻ (điện thoại không có "rời chuột") -> dừng thiệp
    const io = new IntersectionObserver((entries) => {
      if (!entries[entries.length - 1].isIntersecting) this.stop();
    });
    afterNextRender(() => {
      const el = this.screen()?.nativeElement;
      if (!el) return;
      ro.observe(el);
      io.observe(el);
    });
    inject(DestroyRef).onDestroy(() => {
      ro.disconnect();
      io.disconnect();
      this.stop();
    });
  }

  start(): void {
    clearTimeout(this.enterTimer);
    // rê chuột lướt qua thì không chạy
    this.enterTimer = window.setTimeout(() => this.play(), 200);
  }

  stop(): void {
    clearTimeout(this.enterTimer);
    if (TemplateCard.running === this) TemplateCard.running = null;
    this.stopPreview();
    this.stopPreview = () => {};
    this.playing.set(false);
    this.ready.set(false);
    this.live.set(false);
  }

  toggle(event: Event): void {
    event.stopPropagation();
    if (this.live()) this.stop();
    else this.play();
  }

  private play(): void {
    if (this.live()) return;
    TemplateCard.running?.stop();
    TemplateCard.running = this;
    this.live.set(true); // iframe nạp xong -> onFrameLoad mở cổng
  }

  onFrameLoad(frame: HTMLIFrameElement): void {
    // lần load đầu là trang trống (about:blank) lúc iframe vừa được chèn, chưa phải thiệp
    if (!this.live() || this.playing() || frame.contentWindow?.location.href === 'about:blank') return;
    prepareInvitation(frame);
    this.ready.set(true);
    this.playing.set(true);
    this.views.hit(this.template().id);
    this.stopPreview = runInvitationPreview(frame, this.template().preview);
  }

  toggleFav(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.favorites.toggle(this.template().id);
  }

  /** 2480 -> "2,5k" */
  protected short(n: number): string {
    return n >= 1000 ? (n / 1000).toFixed(1).replace('.0', '').replace('.', ',') + 'k' : String(n);
  }
}
