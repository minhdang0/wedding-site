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
 * - Thẻ lướt tới màn hình: nạp thiệp thật, dừng ở màn cổng (thấy con dấu sáp).
 * - Rê chuột (hoặc bấm "Xem thử" trên điện thoại): tự bấm mở cổng -> thiệp cuộn chầm chậm từ trên xuống.
 * - Rời chuột: nạp lại thiệp để quay về màn cổng.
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

  /** đã lướt tới -> nạp thiệp */
  protected readonly visible = signal(false);
  /** thiệp đã nạp xong (đang hiện màn cổng) */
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
  private readonly frame = viewChild<ElementRef<HTMLIFrameElement>>('frame');
  private stopPreview: () => void = () => {};
  private enterTimer = 0;
  private wantPlay = false;
  /** đang nạp lại thiệp (giữ hình cũ trên thẻ, không nháy ảnh bìa) */
  private reloading = false;

  constructor() {
    const ro = new ResizeObserver(() => {
      const w = this.screen()?.nativeElement.clientWidth;
      if (w) this.scale.set(w / PHONE_W);
    });
    // chỉ nạp thiệp khi thẻ sắp lướt tới màn hình
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          this.visible.set(true);
          io.disconnect();
        }
      },
      { rootMargin: '300px 0px' },
    );
    afterNextRender(() => {
      const el = this.screen()?.nativeElement;
      if (!el) return;
      ro.observe(el);
      io.observe(el);
    });
    inject(DestroyRef).onDestroy(() => {
      ro.disconnect();
      io.disconnect();
      this.stopPreview();
    });
  }

  start(): void {
    clearTimeout(this.enterTimer);
    // rê chuột lướt qua thì không chạy
    this.enterTimer = window.setTimeout(() => this.play(), 200);
  }

  stop(): void {
    clearTimeout(this.enterTimer);
    this.wantPlay = false;
    if (!this.playing()) return;
    this.stopPreview();
    this.stopPreview = () => {};
    this.playing.set(false);
    // nạp lại để thiệp quay về màn cổng
    const f = this.frame()?.nativeElement;
    if (f) {
      this.reloading = true;
      f.contentWindow?.location.reload();
    }
  }

  toggle(event: Event): void {
    event.stopPropagation();
    if (this.playing()) this.stop();
    else this.play();
  }

  private play(): void {
    this.visible.set(true);
    this.wantPlay = true;
    const f = this.frame()?.nativeElement;
    if (!this.ready() || this.reloading || !f || this.playing()) return; // chưa nạp xong: onFrameLoad sẽ chạy tiếp
    this.playing.set(true);
    this.views.hit(this.template().id);
    this.stopPreview = runInvitationPreview(f, this.template().preview);
  }

  onFrameLoad(frame: HTMLIFrameElement): void {
    prepareInvitation(frame);
    this.reloading = false;
    this.ready.set(true);
    if (this.wantPlay) this.play();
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
