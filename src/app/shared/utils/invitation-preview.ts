import { TemplatePreview } from '../../core/models/template.model';

type FrameWindow = Window & typeof globalThis;

/** Lấy window/document của thiệp trong iframe (chỉ được khi cùng tên miền) */
function access(frame: HTMLIFrameElement): { win: FrameWindow; doc: Document } | null {
  const win = frame.contentWindow as FrameWindow | null;
  if (!win) return null;
  try {
    return { win, doc: win.document };
  } catch {
    return null; // khác tên miền -> không điều khiển được
  }
}

/**
 * Chuẩn bị thiệp vừa nạp trong thẻ: tắt tiếng nhạc nền, ẩn nút "tự cuộn" của thiệp
 * (thẻ tự cuộn rồi) và tắt cuộn mượt để thẻ điều khiển vị trí cuộn được.
 * Thiệp vẫn đứng ở màn cổng (thấy con dấu sáp) cho tới khi rê chuột.
 */
export function prepareInvitation(frame: HTMLIFrameElement, opts: { mute?: boolean } = {}): void {
  const a = access(frame);
  if (!a) return;
  const { win, doc } = a;
  if (opts.mute !== false) {
    try {
      win.HTMLMediaElement.prototype.play = function () {
        return Promise.resolve();
      };
      doc.querySelectorAll('audio,video').forEach((m) => (m as HTMLMediaElement).pause());
    } catch {
      /* bỏ qua */
    }
  }
  // thẻ tự điều khiển việc cuộn -> tắt chế độ tự cuộn sẵn có của thiệp (invite-kit.js)
  const kit = (win as unknown as { inviteAutoScroll?: { auto: boolean } }).inviteAutoScroll;
  if (kit) kit.auto = false;
  const style = doc.createElement('style');
  style.textContent = '.kit-autoscroll,.kit-wish{display:none!important}html,body{scroll-behavior:auto!important}';
  doc.head.appendChild(style);
}

/**
 * Rê chuột: bấm mở cổng -> chờ hiệu ứng mở xong -> tự cuộn chầm chậm từ trên xuống,
 * hết trang thì dừng một nhịp rồi cuộn lại từ đầu.
 * Trả về hàm dừng (gọi khi rời chuột / huỷ component).
 */
export function runInvitationPreview(frame: HTMLIFrameElement, cfg: TemplatePreview): () => void {
  const a = access(frame);
  if (!a) return () => {};
  const { win, doc } = a;
  let stopped = false;
  let raf = 0;
  const timers: number[] = [];
  const later = (fn: () => void, ms: number) => timers.push(win.setTimeout(() => !stopped && fn(), ms));

  later(() => {
    doc.querySelector<HTMLElement>(cfg.openSelector)?.click();
    later(startScroll, cfg.openDelay);
  }, 350);

  function startScroll() {
    const speed = cfg.scrollSpeed ?? 70; // px mỗi giây
    const el = doc.scrollingElement || doc.documentElement;
    // đồng hồ của iframe (rAF của thiệp tính giờ từ lúc thiệp nạp, khác đồng hồ trang chính)
    let last = win.performance.now();
    let pausedUntil = 0;
    let y = el.scrollTop;
    const step = (now: number) => {
      if (stopped) return;
      const dt = Math.max(0, Math.min(64, now - last));
      last = now;
      if (now > pausedUntil) {
        const max = el.scrollHeight - win.innerHeight;
        y += (speed * dt) / 1000;
        if (y >= max) {
          y = max;
          pausedUntil = now + 1800;
          later(() => {
            y = 0;
            el.scrollTo({ top: 0, behavior: 'instant' });
          }, 1500);
        }
        el.scrollTo({ top: y, behavior: 'instant' });
      }
      raf = win.requestAnimationFrame(step);
    };
    raf = win.requestAnimationFrame(step);
  }

  return () => {
    stopped = true;
    timers.forEach((t) => win.clearTimeout(t));
    if (raf) win.cancelAnimationFrame(raf);
  };
}
