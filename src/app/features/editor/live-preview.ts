import { TemplatePreview } from '../../core/models/template.model';
import { prepareInvitation } from '../../shared/utils/invitation-preview';

type Win = Window & typeof globalThis & { gsap?: { globalTimeline: { timeScale(v: number): void } } };

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function frameDoc(frame: HTMLIFrameElement): { win: Win; doc: Document } | null {
  try {
    const win = frame.contentWindow as Win | null;
    return win ? { win, doc: win.document } : null;
  } catch {
    return null;
  }
}

/** màn cổng / phong bì của thiệp còn đang che không (giống invite-kit.js) */
function gateShowing(doc: Document): boolean {
  const view = doc.defaultView!;
  return Array.from(doc.querySelectorAll<HTMLElement>('.gate, #gate, #opening-screen, #opener')).some((el) => {
    const cs = view.getComputedStyle(el);
    return cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0.05;
  });
}

/** "top" | "selector" | "selector@n" -> phần tử trong thiệp */
function findTarget(doc: Document, target: string): Element | null {
  if (!target || target === 'top') return null;
  const at = target.lastIndexOf('@');
  if (at > 0 && /^\d+$/.test(target.slice(at + 1))) {
    return doc.querySelectorAll(target.slice(0, at))[Number(target.slice(at + 1))] ?? null;
  }
  return doc.querySelector(target);
}

/** đưa thiệp tới đúng section đang chỉnh */
export function scrollToSection(frame: HTMLIFrameElement, target: string | null | undefined, smooth: boolean): void {
  const a = frameDoc(frame);
  if (!a || target == null) return;
  const el = findTarget(a.doc, target);
  const scroller = a.doc.scrollingElement || a.doc.documentElement;
  const top = el ? Math.max(0, el.getBoundingClientRect().top + a.win.scrollY - 6) : 0;
  scroller.scrollTo({ top, behavior: smooth ? 'smooth' : 'instant' });
}

/**
 * Thiệp vừa nạp trong khung xem trước: tắt nhạc + tự cuộn, bấm mở cổng (tua nhanh hiệu ứng GSAP),
 * chờ cổng biến mất rồi mới trả về để nhảy tới section.
 * Trả về false nếu bị huỷ giữa chừng (đã có lần nạp mới hơn).
 */
export async function openForEditing(
  frame: HTMLIFrameElement,
  preview: TemplatePreview,
  alive: () => boolean,
): Promise<boolean> {
  const a = frameDoc(frame);
  if (!a) return false;
  prepareInvitation(frame);
  await sleep(250);
  if (!alive()) return false;
  a.doc.querySelector<HTMLElement>(preview.openSelector)?.click();
  try {
    a.win.gsap?.globalTimeline.timeScale(4);
  } catch {
    /* thiệp không dùng GSAP */
  }
  const start = performance.now();
  const limit = preview.openDelay + 800;
  while (performance.now() - start < limit) {
    await sleep(120);
    if (!alive()) return false;
    if (performance.now() - start > 500 && !gateShowing(a.doc)) break;
  }
  try {
    a.win.gsap?.globalTimeline.timeScale(1);
  } catch {
    /* bỏ qua */
  }
  await sleep(200);
  return alive();
}

/** phần tử ứng với "top" = phần đầu thiệp (hero) */
function topElement(doc: Document): Element | null {
  return doc.querySelector('#top, #home, header.hero, .hero');
}

/**
 * Chỉnh trực tiếp trên thiệp: rê chuột lên thiệp thấy viền + nhãn "Sửa: …",
 * bấm vào phần nào thì cột bên trái mở đúng phần đó (thiệp vẫn chạy bình thường).
 */
export function bindPreviewPicking<K extends string>(
  frame: HTMLIFrameElement,
  sections: { key: K; title: string; target: string }[],
  current: () => K,
  pick: (key: K) => void,
): void {
  const a = frameDoc(frame);
  if (!a) return;
  const { doc, win } = a;
  const style = doc.createElement('style');
  style.textContent = `
    .__ed-on{outline:2px dashed #963e58!important;outline-offset:-3px!important;cursor:pointer}
    .__ed-tag{position:fixed;z-index:2147483647;left:50%;top:46px;translate:-50% 0;padding:6px 12px;border-radius:99px;
      background:#963e58;color:#fff;font:600 12px/1.2 system-ui,sans-serif;pointer-events:none;opacity:0;transition:opacity .2s;white-space:nowrap}
    .__ed-tag.show{opacity:1}`;
  doc.head.appendChild(style);
  const tag = doc.createElement('div');
  tag.className = '__ed-tag';
  doc.body.appendChild(tag);

  // phần tử của từng section (bỏ "Tiêu đề & RSVP": không có chỗ riêng trên thiệp)
  const items = sections
    .filter((s) => s.key !== ('settings' as K))
    .map((s) => ({ ...s, el: s.target === 'top' ? topElement(doc) : findTarget(doc, s.target) }))
    .filter((s): s is typeof s & { el: Element } => !!s.el);

  /** phần nhỏ nhất chứa điểm bấm; nhiều phần chung một khối thì giữ phần đang mở */
  const hit = (node: EventTarget | null) => {
    if (!(node instanceof win.Element)) return null;
    const found = items.filter((s) => s.el.contains(node));
    if (!found.length) return null;
    const smallest = found.reduce((m, s) => (m.el.contains(s.el) ? s : m));
    const same = found.filter((s) => s.el === smallest.el);
    return same.find((s) => s.key === current()) ?? same[0];
  };

  let lit: Element | null = null;
  doc.addEventListener('mouseover', (e) => {
    const s = hit(e.target);
    if (lit && lit !== s?.el) lit.classList.remove('__ed-on');
    lit = s?.el ?? null;
    lit?.classList.add('__ed-on');
    tag.textContent = s ? `✎ Bấm để sửa: ${s.title}` : '';
    tag.classList.toggle('show', !!s);
  });
  doc.addEventListener('mouseleave', () => {
    lit?.classList.remove('__ed-on');
    tag.classList.remove('show');
  });
  doc.addEventListener(
    'click',
    (e) => {
      const s = hit(e.target);
      if (s) pick(s.key);
    },
    true,
  );
}

/* ─────────────────────────────────────────────────────────────
 * CẬP NHẬT TỨC THÌ: sửa chữ / đổi ảnh thì thay thẳng vào thiệp đang hiện,
 * không phải dựng lại thiệp. Lần đầu sửa một ô: tìm mọi chỗ trên thiệp đang
 * hiện giá trị cũ và ghi nhớ; các lần gõ sau chỉ cần thay đúng những chỗ đó.
 * Cùng một tên có thể vừa ở chỗ chữ thường (bìa, chân trang) vừa ở chỗ bị hiệu ứng tách từng ký tự
 * (phần introduce) -> luôn tìm cả hai kiểu.
 * Không tìm thấy (giá trị cũ rỗng, chuỗi quá ngắn…) -> trả về false để trình chỉnh dựng lại thiệp.
 * ───────────────────────────────────────────────────────────── */
interface TextSpot {
  node: Text;
  parts: string[]; // nội dung node tách theo giá trị cũ
}
interface AttrSpot {
  el: Element;
  name: string;
  parts: string[];
}
interface ImgSpot {
  el: Element;
  kind: 'src' | 'bg';
  parts: string[];
}

export class LivePatcher {
  private readonly text = new Map<string, TextSpot[]>();
  private readonly attrs = new Map<string, AttrSpot[]>();
  private readonly imgs = new Map<string, ImgSpot[]>();
  private titleParts: Map<string, string[]> = new Map();

  constructor(private readonly frame: HTMLIFrameElement) {}

  private doc(): Document | null {
    return frameDoc(this.frame)?.doc ?? null;
  }

  /** chữ: true nếu đã cập nhật xong trên thiệp */
  patchText(path: string, oldVal: string, newVal: string): boolean {
    const doc = this.doc();
    if (!doc?.body) return false;
    let spots = this.text.get(path);
    if (!spots) {
      const needle = (oldVal || '').trim();
      if (needle.length < 2) return false;
      // chỉ khớp nguyên cụm (không dính chữ cái hai bên) -> gõ "Ng" không đụng vào "Nguyễn"
      const esc = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
      const re = new RegExp(`(?<![\\p{L}\\p{N}])${esc}(?![\\p{L}\\p{N}])`, 'u');
      spots = [];
      const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT, {
        acceptNode: (n) =>
          /^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA)$/.test(n.parentElement?.tagName || '') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
      });
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const t = n.nodeValue || '';
        if (re.test(t)) spots.push({ node: n as Text, parts: t.split(new RegExp(re.source, 'gu')) });
      }
      // tiêu đề tab (site.title có tên dâu rể)
      if (re.test(doc.title)) this.titleParts.set(path, doc.title.split(new RegExp(re.source, 'gu')));
      spots.push(...this.findSplit(doc, re, needle.length, spots.map((s) => s.node)));
      if (!spots.length || spots.length > 40) return false; // không thấy, hoặc chuỗi quá chung chung
      this.text.set(path, spots);
      this.attrs.set(path, this.findAttrs(doc, re));
    }
    const val = newVal ?? '';
    spots.forEach((s) => {
      if (s.node.nodeType === Node.TEXT_NODE) s.node.nodeValue = s.parts.join(val);
      else (s.node as unknown as HTMLElement).textContent = s.parts.join(val);
    });
    this.attrs.get(path)?.forEach((s) => s.el.setAttribute(s.name, s.parts.join(val)));
    const tp = this.titleParts.get(path);
    if (tp) doc.title = tp.join(val);
    return true;
  }

  /**
   * Chữ bị hiệu ứng tách thành từng từ / ký tự (SplitText…): không node chữ nào chứa nguyên cụm.
   * Tìm phần tử nhỏ nhất có nội dung chứa cụm đó và thay cả phần tử.
   * Bỏ qua phần tử chứa chỗ đã tìm thấy ở dạng chữ thường (found) và khối có nội dung khác ngoài chữ bị tách.
   */
  private findSplit(doc: Document, re: RegExp, needleLength: number, found: Text[]): TextSpot[] {
    const all = re.source;
    const hits: Element[] = [];
    doc.body.querySelectorAll('*').forEach((el) => {
      if (/^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA|SVG)$/i.test(el.tagName)) return;
      const t = el.textContent || '';
      if (t.length > 600 || !re.test(t)) return;
      if (found.some((n) => el.contains(n))) return;
      if (t.trim().length > needleLength + 80 || el.querySelector('img,svg,canvas,input,button,a,iframe')) return;
      // chỉ lấy phần tử sâu nhất: không có phần tử con nào cũng chứa cụm này
      for (const c of Array.from(el.children)) if (re.test(c.textContent || '')) return;
      hits.push(el);
    });
    return hits.slice(0, 41).map((el) => ({
      node: el as unknown as Text,
      parts: (el.textContent || '').split(new RegExp(all, 'gu')),
    }));
  }

  /** nhãn cho trình đọc màn hình và chữ thay ảnh: aria-label (SplitText tự thêm), alt, title */
  private findAttrs(doc: Document, re: RegExp): AttrSpot[] {
    const spots: AttrSpot[] = [];
    doc.body.querySelectorAll('[aria-label],[alt],[title]').forEach((el) => {
      for (const name of ['aria-label', 'alt', 'title']) {
        const v = el.getAttribute(name);
        if (v && re.test(v)) spots.push({ el, name, parts: v.split(new RegExp(re.source, 'gu')) });
      }
    });
    return spots;
  }

  /** ảnh đơn (ảnh cô dâu, chú rể, QR, lời cảm ơn…): true nếu đã thay */
  patchImage(path: string, oldSrc: string, newSrc: string): boolean {
    const doc = this.doc();
    if (!doc?.body || !newSrc) return false;
    let spots = this.imgs.get(path);
    if (!spots) {
      const raw = (oldSrc || '').trim();
      if (!raw) return false;
      const key = raw.replace(/^\.\//, ''); // so khớp cả đường dẫn tương đối lẫn tuyệt đối
      spots = [];
      doc.querySelectorAll('img').forEach((el) => {
        const src = el.getAttribute('src') || '';
        if (src && (src === raw || src.endsWith(key))) spots!.push({ el, kind: 'src', parts: [''] });
      });
      doc.querySelectorAll<HTMLElement>('[style*="url("]').forEach((el) => {
        const st = el.getAttribute('style') || '';
        const hit = st.includes(raw) ? raw : st.includes(key) ? key : '';
        if (hit) spots!.push({ el, kind: 'bg', parts: st.split(hit) });
      });
      if (!spots.length) return false;
      this.imgs.set(path, spots);
    }
    spots.forEach((s) => {
      if (s.kind === 'src') {
        (s.el as HTMLImageElement).removeAttribute('srcset');
        s.el.setAttribute('src', newSrc);
      } else s.el.setAttribute('style', s.parts.join(newSrc));
    });
    return true;
  }
}
