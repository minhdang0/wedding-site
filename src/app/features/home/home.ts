import { Component, DestroyRef, ElementRef, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TemplateService } from '../../core/services/template.service';
import { TemplateCard } from '../../shared/components/template-card/template-card';
import { SectionTitle } from '../../shared/components/section-title/section-title';
import { prepareRollNumber } from '../../shared/utils/roll-number';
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
  /**
   * Tường thiệp hero: 3 cột, mỗi cột 5 mẫu lệch nhau, lặp 2 lần để trôi vòng không đứt.
   * Giữ cột ngắn: cột quá dài thì trình duyệt không vẽ kịp phần ngoài màn hình, hiện ô trống.
   */
  protected readonly wall = computed(() => {
    const t = this.templates();
    if (!t.length) return [];
    return [0, 1, 2].map((c) => {
      const col = Array.from({ length: 5 }, (_, i) => t[(i + c * 3) % t.length]);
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

  /** phần "tự chỉnh thiệp": những gì sửa được ở /chinh-thiep */
  protected readonly canEdit = [
    { title: 'Tên và gia đình hai bên', text: 'Điền một lần, mọi chỗ trên thiệp đổi theo.' },
    { title: 'Ảnh bìa và album', text: 'Tải ảnh cưới lên, kéo thả để sắp xếp.' },
    { title: 'Ngày giờ và địa điểm', text: 'Lịch và đồng hồ đếm ngược tự tính lại.' },
    { title: 'Lời nhắn và mừng cưới', text: 'Thư ngỏ, số tài khoản và mã QR của hai bạn.' },
  ];

  /* ô gõ thử: chỉ minh hoạ trên trang chủ, không lưu */
  protected readonly groom = signal('Minh Quân');
  protected readonly bride = signal('Ngọc Diệp');
  protected readonly date = signal('2027-03-14');
  protected readonly photo = signal(0);
  protected readonly dateText = computed(() => this.date().split('-').reverse().join(' . ') || 'Ngày cưới');
  protected readonly trialPhotos = computed(() =>
    ['wek-xuan', 'wek-thu', 'wed-rose', 'wek-2']
      .map((id) => this.templates().find((t) => t.id === id))
      .filter((t) => !!t)
      .map((t) => t.thumb || t.poster),
  );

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
    destroy.onDestroy(() => {
      this.destroyed = true;
      ctx?.revert();
      this.observers.forEach((o) => o.disconnect());
      this.loops.forEach((a) => a.cancel());
    });

    // chạy hiệu ứng khi dữ liệu mẫu đã có và DOM đã vẽ xong
    effect(() => {
      if (started || !this.templates().length) return;
      started = true;
      setTimeout(async () => {
        this.setupNumbers();
        const gsap = await waitGsap();
        if (!gsap || this.destroyed) return;
        if (win.ScrollTrigger) gsap.registerPlugin(win.ScrollTrigger);
        if (win.SplitText) gsap.registerPlugin(win.SplitText);
        ctx = gsap.context(() => this.animate(gsap), this.host.nativeElement);
      });
    });
  }

  private readonly observers: IntersectionObserver[] = [];
  private readonly loops: Animation[] = [];
  private destroyed = false;

  /** hiệu ứng lặp vô hạn chỉ chạy khi phần đó đang trên màn hình (đỡ tốn GPU khi đã cuộn qua) */
  private runWhileVisible(el: Element | null, loops: Animation[]) {
    if (!el) return;
    const io = new IntersectionObserver((entries) => {
      const on = entries[entries.length - 1].isIntersecting;
      loops.forEach((a) => (on ? a.play() : a.pause()));
    });
    io.observe(el);
    this.observers.push(io);
  }

  /**
   * Trôi vòng vô hạn bằng Web Animations trên thuộc tính translate: trình duyệt tự chạy trên GPU,
   * không tốn luồng chính như tween GSAP lặp vô hạn. transform vẫn để trống cho GSAP dùng.
   */
  private loop(el: Element, from: string, to: string, seconds: number): Animation {
    const a = el.animate([{ translate: from }, { translate: to }], { duration: seconds * 1000, iterations: Infinity });
    this.loops.push(a);
    return a;
  }

  /** số chạy: dựng sẵn ở 0, lướt tới mới chạy một lần (không cần GSAP) */
  private setupNumbers() {
    if (this.destroyed) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const runs = new Map<Element, () => void>();
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          io.unobserve(e.target);
          runs.get(e.target)?.();
        }),
      { rootMargin: '0px 0px -10% 0px' },
    );
    this.host.nativeElement.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => {
      const value = Number(el.dataset['count'] || 0);
      if (still) {
        el.textContent = value.toLocaleString('vi-VN');
        return;
      }
      const run = prepareRollNumber(el, value);
      runs.set(el, () => run(el.closest('.hero') ? 700 : 150));
      io.observe(el);
    });
    this.observers.push(io);
  }

  private animate(gsap: Gsap) {
    const root = this.host.nativeElement as HTMLElement;
    const q = (s: string) => root.querySelector(s) as HTMLElement | null;
    const qa = (s: string) => Array.from(root.querySelectorAll<HTMLElement>(s));
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ST = !!win.ScrollTrigger;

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
    // không tween thẳng .btn: nút có transition transform riêng, GSAP sẽ để nút lệch chỗ
    tl.from('.hero .kicker, .hero .lead, .hero .cta, .hero .big', { opacity: 0, y: 24, duration: 0.9, stagger: 0.1 }, 0.6);

    if (!reduce) {
      // 3 cột trôi ngược chiều nhau; rê chuột lên tường thì chậm lại để khách nhìn kỹ
      // (không dùng GSAP trên .col: GSAP gộp translate của vòng trôi vào transform -> cột lệch chỗ)
      const cols = qa('.wall .col').map((c, k) => {
        c.animate([{ opacity: 0, transform: 'translateY(30%)' }, { opacity: 1, transform: 'none' }], {
          duration: 1600,
          delay: k * 150,
          easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
          fill: 'backwards',
        });
        const up = k % 2 === 0;
        return this.loop(c, up ? '0 0' : '0 -50%', up ? '0 -50%' : '0 0', 22 + k * 3.5);
      });
      const wall = q('.wall');
      this.runWhileVisible(q('.hero'), cols);
      wall?.addEventListener('pointerenter', () => cols.forEach((a) => a.updatePlaybackRate(0.2)));
      wall?.addEventListener('pointerleave', () => cols.forEach((a) => a.updatePlaybackRate(1)));

      // cuộn: chữ lùi lên, tường trôi chậm hơn tạo chiều sâu
      if (ST) {
        gsap.to('.hero .copy', { yPercent: -18, opacity: 0.3, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
        gsap.to('.wall', { y: 120, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
      }

      // dải tên mẫu chạy ngang, cuộn nhanh thì chạy nhanh hơn
      const track = q('.marquee-track');
      if (track) {
        const mq = this.loop(track, '0 0', '-50% 0', 40);
        this.runWhileVisible(q('.marquee'), [mq]);
        if (ST) {
          const T = win.ScrollTrigger as { create(o: object): unknown };
          let rate = 1;
          let calm = 0;
          const setRate = (r: number) => {
            if (r !== rate) mq.updatePlaybackRate((rate = r));
          };
          T.create({
            trigger: '.marquee',
            start: 'top bottom',
            end: 'bottom top',
            onUpdate: (s: { getVelocity(): number }) => {
              setRate(1 + Math.min(5, Math.round(Math.abs(s.getVelocity()) / 300)));
              clearTimeout(calm);
              calm = window.setTimeout(() => setRate(1), 200);
            },
          });
        }
      }
    }

    /* ---------- các phần bên dưới ---------- */
    if (ST && !reduce) {
      gsap.from('.stat', { y: 50, opacity: 0, duration: 1, stagger: 0.12, ease: 'power3.out', scrollTrigger: { trigger: '.stats', start: 'top 85%' } });
      qa('.reveal-group').forEach((g) =>
        gsap.from(g.children, { y: 60, opacity: 0, duration: 1, stagger: 0.1, ease: 'power3.out', scrollTrigger: { trigger: g, start: 'top 85%' } }),
      );
      gsap.from('.steps li', { y: 60, opacity: 0, duration: 1, stagger: 0.2, ease: 'power3.out', scrollTrigger: { trigger: '.steps', start: 'top 80%' } });
      gsap.from('.steps-line', { scaleX: 0, ease: 'none', scrollTrigger: { trigger: '.steps', start: 'top 80%', end: 'bottom 60%', scrub: 0.6 } });
      gsap.from('.selfedit-copy > *', { y: 40, opacity: 0, duration: 1, stagger: 0.08, ease: 'power3.out', scrollTrigger: { trigger: '.selfedit', start: 'top 80%' } });
      gsap.from('.trial', { y: 70, opacity: 0, duration: 1.2, ease: 'power3.out', scrollTrigger: { trigger: '.trial', start: 'top 85%' } });
      gsap.from('.price', { y: 60, opacity: 0, scale: 0.96, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: '.price', start: 'top 85%' } });
      gsap.from('.banner', { y: 60, opacity: 0, scale: 0.96, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: '.banner', start: 'top 90%' } });
    }
  }
}
