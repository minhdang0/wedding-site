import { Component, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { safeInvitationUrl } from '../../../shared/utils/safe-url';

/** Khung điện thoại chứa thiệp thật, khách có thể chạm/cuộn như trên máy */
@Component({
  selector: 'app-phone-frame',
  template: `
    <div class="phone">
      <span class="notch" aria-hidden="true"></span>
      <iframe class="screen" [src]="safe()" [title]="title()" allow="autoplay"></iframe>
    </div>
  `,
  styles: `
    :host { display: block; }
    .phone {
      position: relative;
      width: min(100%, 390px);
      aspect-ratio: 390 / 800;
      margin: 0 auto;
      padding: 14px;
      border-radius: 46px;
      background: #1d1a1c;
      box-shadow: 0 30px 60px rgb(40 20 30 / 28%), inset 0 0 0 2px #3a3438;
    }
    .notch {
      position: absolute;
      z-index: 2;
      top: 22px;
      left: 50%;
      width: 34%;
      height: 22px;
      translate: -50% 0;
      border-radius: 999px;
      background: #1d1a1c;
    }
    .screen {
      width: 100%;
      height: 100%;
      border: 0;
      border-radius: 34px;
      background: #fff;
    }
  `,
})
export class PhoneFrame {
  readonly url = input.required<string>();
  readonly title = input('Xem thiệp');
  private readonly sanitizer = inject(DomSanitizer);
  protected readonly safe = computed(() => this.sanitizer.bypassSecurityTrustResourceUrl(safeInvitationUrl(this.url())));
}
