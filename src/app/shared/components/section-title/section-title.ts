import { Component, input } from '@angular/core';

/** Tiêu đề section: dòng chữ viết tay + tiêu đề chính + mô tả ngắn */
@Component({
  selector: 'app-section-title',
  template: `
    @if (kicker()) {
      <p class="kicker">{{ kicker() }}</p>
    }
    <h2 class="title">{{ title() }}</h2>
    @if (subtitle()) {
      <p class="sub">{{ subtitle() }}</p>
    }
  `,
  styles: `
    :host { display: block; margin-bottom: 2.4rem; text-align: center; }
    .kicker { margin: 0; font-family: var(--f-script); font-size: 1.9rem; color: var(--rose-500); }
    .title { margin: 0.1rem 0 0; font-family: var(--f-serif); font-size: clamp(1.9rem, 4vw, 2.6rem); font-weight: 600; }
    .sub { max-width: 36rem; margin: 0.6rem auto 0; color: var(--ink-soft); }
  `,
})
export class SectionTitle {
  readonly kicker = input('');
  readonly title = input.required<string>();
  readonly subtitle = input('');
}
