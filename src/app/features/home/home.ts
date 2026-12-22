import { Component, DestroyRef, ElementRef, computed, effect, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TemplateService } from '../../core/services/template.service';
import { TemplateCard } from '../../shared/components/template-card/template-card';
import { SectionTitle } from '../../shared/components/section-title/section-title';
import { VndPipe } from '../../shared/pipes/vnd.pipe';

/* GSAP được nạp sẵn từ public/vendor (xem src/index.html), không cần npm */
type Gsap = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const win = window as unknown as { gsap?: Gsap; ScrollTrigger?: unknown; SplitText?: unknown };

/** Chờ GSAP nạp xong (tối đa ~4 giây) */
function waitGsap(): Promise<Gsap | null> {
  return new Promise((done) => {
    let n = 0;
    const tick = () => (win.gsap ? done(win.gsap) : ++n > 80 ? done(null) : setTimeout(tick, 50));
    tick();
  });
}

@Component({
  selector: 'app-home',
  imports: [RouterLink, TemplateCard, SectionTitle, VndPipe],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {
  private readonly store = inject(TemplateService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly templates = this.store.templates;
  protected readonly featured = computed(() => this.templates().slice(0, 4));
  /** tường thiệp hero: 3 cột, mỗi cột lệch thứ tự mẫu và lặp 2 lần để trôi vòng không đứt */
  protected readonly wall = computed(() => {
    const t = this.templates();
    if (!t.length) return [];
    return [0, 1, 2].map((c) => {
      const col = t.map((_, i) => t[(i + c * 2) % t.length]);
      return [...col, ...col];
    });
  });
  protected readonly minPrice = computed(() => Math.min(...this.templates().map((t) => t.price), Infinity) || 0);
  protected readonly maxPrice = computed(() => Math.max(0, ...this.templates().map((t) => t.price)));

  /** nhóm mẫu theo phong cách (lấy từ templates.json) */
  protected readonly groups = computed(() => {
    const list = this.templates();
    return this.store
      .tags()
      .map((tag) => {
        const items = list.filter((t) => t.tags.includes(tag));
        return { tag, count: items.length, poster: items[0]?.poster ?? '' };
      })
      .sort((a, b) => b.count - a.count);
  });

  /** các con số chạy: tính từ dữ liệu mẫu thiệp thật */
  protected readonly stats = computed(() => [
    { value: this.templates().reduce((s, t) => s + (t.views || 0), 0), label: 'Lượt xem mẫu', text: 'Lượt khách đã mở xem thử các mẫu thiệp trên trang.' },
    { value: this.templates().length, label: 'Mẫu thiệp', text: 'Mỗi mẫu có cổng mở, bố cục và hiệu ứng riêng.' },
    { value: this.store.tags().length, label: 'Phong cách', text: 'Bốn mùa, cổ điển, tối giản, sang trọng, vintage…' },
    { value: this.features.length, label: 'Tính năng mỗi thiệp', text: 'Nhạc, album, đếm ngược, bản đồ, lời chúc, mừng cưới…' },
  ]);

  protected readonly steps = [
    { no: '01', title: 'Chọn mẫu', text: 'Rê chuột xem thử từng mẫu, chọn mẫu hợp với hai bạn.' },
    { no: '02', title: 'Gửi thông tin', text: 'Tên, ngày giờ, địa điểm, ảnh cưới và tài khoản mừng cưới.' },
    { no: '03', title: 'Nhận link thiệp', text: 'Gửi link qua Zalo, Messenger. Mỗi khách có thể có link mang tên riêng.' },
  ];

  protected readonly features = [
    { icon: '🎵', title: 'Nhạc nền', text: 'Bài hát của hai bạn phát khi khách mở thiệp.' },
    { icon: '📷', title: 'Album ảnh', text: 'Album ảnh cưới xem ngay trên điện thoại.' },
    { icon: '⏳', title: 'Đếm ngược', text: 'Đồng hồ đếm ngược tới ngày chung đôi.' },
    { icon: '📍', title: 'Bản đồ', text: 'Một chạm mở Google Maps tới nơi tổ chức.' },
    { icon: '💌', title: 'Lời chúc & xác nhận', text: 'Khách gửi lời chúc và báo có tham dự hay không.' },
    { icon: '🎁', title: 'Mừng cưới QR', text: 'Mã QR, số tài khoản và nút sao chép.' },
    { icon: '🏷️', title: 'Tên riêng từng khách', text: 'Mỗi khách nhận một link có tên mình trên thiệp.' },
    { icon: '✎', title: 'Tự chỉnh thiệp', text: 'Sửa chữ, ảnh, ngày giờ và xem thiệp đổi ngay.' },
  ];

  protected readonly faq = [
    { q: 'Khách mời có cần cài ứng dụng không?', a: 'Không. Thiệp là một đường link, khách bấm vào là xem được ngay trên điện thoại hoặc máy tính.' },
    { q: 'Bao lâu thì tôi nhận được link thiệp?', a: 'Sau khi đặt thiệp và gửi đủ thông tin, bạn nhận link trong vòng 24 giờ.' },
    { q: 'Tôi có thể tự sửa thiệp không?', a: 'Có. Vào trang "Tự làm thiệp", chọn mẫu, sửa tên, ngày giờ, địa điểm, ảnh và xem thiệp thay đổi ngay bên cạnh.' },
    { q: 'Mỗi khách có thiệp mang tên riêng được không?', a: 'Được. Mỗi khách có thể nhận một link riêng hiện tên của họ ở lời mời trên thiệp.' },
    { q: 'Khách gửi mừng cưới như thế nào?', a: 'Thiệp có phần mừng cưới với mã QR ngân hàng, số tài khoản và nút sao chép cho cô dâu và chú rể.' },
  ];

  constructor() {
    const destroy = inject(DestroyRef);
    let ctx: { revert(): void } | null = null;
    let started = false;
    destroy.onDestroy(() => ctx?.revert());

    // chạy hiệu ứng khi dữ liệu mẫu đã có và DOM đã vẽ xong
    effect(() => {
      if (started || !this.templates().length) return;
      started = true;
      setTimeout(async () => {
        const gsap = await waitGsap();
        if (!gsap) return this.showStatic();
        if (win.ScrollTrigger) gsap.registerPlugin(win.ScrollTrigger);
        if (win.SplitText) gsap.registerPlugin(win.SplitText);
        ctx = gsap.context(() => this.animate(gsap), this.host.nativeElement);
      });
    });
  }

  /** không có GSAP: hiện số cuối luôn */
  private showStatic() {
    this.host.nativeElement.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => (el.textContent = this.fmt(el)));
  }

  private fmt(el: HTMLElement, v = Number(el.dataset['count'] || 0)) {
    return Math.round(v).toLocaleString('vi-VN') + (el.dataset['suffix'] || '');
  }

  private animate(gsap: Gsap) {
    const root = this.host.nativeElement as HTMLElement;
    const q = (s: string) => root.querySelector(s) as HTMLElement | null;
    const qa = (s: string) => Array.from(root.querySelectorAll<HTMLElement>(s));
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ST = !!win.ScrollTrigger;

    /* ---------- số chạy ---------- */
    const countUp = (el: HTMLElement, delay = 0) => {
      const o = { v: 0 };
      el.textContent = this.fmt(el, 0);
      gsap.to(o, {
        v: Number(el.dataset['count'] || 0),
        duration: reduce ? 0 : 2.2,
        delay,
        ease: 'power3.out',
        onUpdate: () => (el.textContent = this.fmt(el, o.v)),
        scrollTrigger: ST && !el.closest('.hero') ? { trigger: el, start: 'top 90%', once: true } : undefined,
      });
    };

    /* ---------- HERO: chữ hiện từng ký tự, tường thiệp trồi lên rồi trôi vòng ---------- */
    const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
    const lines = qa('.hero .h-line');
    if (win.SplitText && !reduce) {
      const S = win.SplitText as { create(el: Element, o: object): { chars: Element[] } };
      lines.forEach((l, i) => {
        const split = S.create(l, { type: 'words,chars', mask: 'chars' });
        tl.from(split.chars, { yPercent: 115, duration: 1.1, stagger: 0.025 }, 0.2 + i * 0.25);
      });
    } else {
      tl.from(lines, { y: 40, opacity: 0, duration: 1, stagger: 0.2 }, 0.2);
    }
    tl.from('.hero .kicker, .hero .lead, .hero .cta .btn, .hero .big', { opacity: 0, y: 24, duration: 0.9, stagger: 0.1 }, 0.6)
      .from('.wall .col', { yPercent: 30, opacity: 0, duration: 1.6, stagger: 0.15, ease: 'expo.out' }, 0);
    qa('.hero [data-count]').forEach((el) => countUp(el, 1));

    if (!reduce) {
      // 3 cột trôi ngược chiều nhau; rê chuột lên tường thì chậm lại để khách nhìn kỹ
      const cols = qa('.wall .col').map((c, k) => {
        const up = k % 2 === 0;
        return gsap.fromTo(c, { yPercent: up ? 0 : -50 }, { yPercent: up ? -50 : 0, duration: 40 + k * 6, ease: 'none', repeat: -1 });
      });
      const wall = q('.wall');
      wall?.addEventListener('pointerenter', () => cols.forEach((t) => gsap.to(t, { timeScale: 0.2, duration: 0.6 })));
      wall?.addEventListener('pointerleave', () => cols.forEach((t) => gsap.to(t, { timeScale: 1, duration: 0.6 })));

      // cuộn: chữ lùi lên, tường trôi chậm hơn tạo chiều sâu
      if (ST) {
        gsap.to('.hero .copy', { yPercent: -18, opacity: 0.3, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
        gsap.to('.wall', { y: 120, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
      }

      // dải tên mẫu chạy ngang, cuộn nhanh thì chạy nhanh hơn
      const mq = gsap.to('.marquee-track', { xPercent: -50, duration: 40, ease: 'none', repeat: -1 });
      if (ST) {
        const T = win.ScrollTrigger as { create(o: object): unknown };
        T.create({
          start: 0,
          end: 'max',
          onUpdate: (s: { getVelocity(): number }) =>
            gsap.to(mq, { timeScale: 1 + Math.min(5, Math.abs(s.getVelocity()) / 300), duration: 0.2, overwrite: true, onComplete: () => gsap.to(mq, { timeScale: 1, duration: 1.2 }) }),
        });
      }
    }

    /* ---------- các phần bên dưới ---------- */
    qa('.stats [data-count], .styles [data-count], .price [data-count]').forEach((el) => countUp(el));
    if (ST && !reduce) {
      gsap.from('.stat', { y: 50, opacity: 0, duration: 1, stagger: 0.12, ease: 'power3.out', scrollTrigger: { trigger: '.stats', start: 'top 85%' } });
      qa('.reveal-group').forEach((g) =>
        gsap.from(g.children, { y: 60, opacity: 0, duration: 1, stagger: 0.1, ease: 'power3.out', scrollTrigger: { trigger: g, start: 'top 85%' } }),
      );
      gsap.from('.steps li', { y: 60, opacity: 0, duration: 1, stagger: 0.2, ease: 'power3.out', scrollTrigger: { trigger: '.steps', start: 'top 80%' } });
      gsap.from('.steps-line', { scaleX: 0, ease: 'none', scrollTrigger: { trigger: '.steps', start: 'top 80%', end: 'bottom 60%', scrub: 0.6 } });
      gsap.from('.price', { y: 60, opacity: 0, scale: 0.96, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: '.price', start: 'top 85%' } });
      gsap.from('.banner', { y: 60, opacity: 0, scale: 0.96, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: '.banner', start: 'top 90%' } });
    }
  }
}
