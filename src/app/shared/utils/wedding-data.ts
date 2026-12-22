import type { WeddingData } from '../../core/services/draft.service';

/** đọc giá trị theo đường dẫn "couple.groom.name" / "images.gallery.0" */
export function getPath(obj: unknown, path: string): any {
  return path.split('.').reduce<any>((cur, key) => (cur == null ? undefined : cur[key]), obj);
}

/** ghi giá trị theo đường dẫn, tự tạo object/mảng còn thiếu (kể cả khi đang là null) */
export function setPath(obj: any, path: string, value: unknown): void {
  const keys = path.split('.');
  let cur = obj;
  keys.slice(0, -1).forEach((key, i) => {
    if (cur[key] == null || typeof cur[key] !== 'object') cur[key] = /^\d+$/.test(keys[i + 1]) ? [] : {};
    cur = cur[key];
  });
  cur[keys[keys.length - 1]] = value;
}

/** ảnh trong JSON là đường dẫn tương đối của thiệp ("./assets/img/a.jpg") hoặc ảnh đã tải lên (data:) */
export function resolveAsset(src: string | null | undefined, base: string): string {
  if (!src) return '';
  if (/^(data:|blob:|https?:|\/)/.test(src)) return src;
  return base.replace(/\/?$/, '/') + src.replace(/^\.\//, '');
}

const SIDES = ['groom', 'bride'] as const;
const hasDate = (c: any) => !!(c && /^\d{4}-\d{2}-\d{2}$/.test(c.date || ''));

/**
 * Đưa dữ liệu mẫu về đúng dạng của FORM CHUNG (giống nhau ở mọi thiệp):
 * ngày giờ luôn nhập theo từng lễ trong event.ceremonies (nhà trai / nhà gái),
 * ảnh đếm ngược là một danh sách. Thiệp một lễ (event.date) được chuyển sang lễ nhà trai.
 */
export function toEditorShape(src: WeddingData): WeddingData {
  const d: WeddingData = structuredClone(src);
  const ev = (d['event'] ??= {});
  const cer = (ev.ceremonies ??= {});
  if (!SIDES.some((s) => hasDate(cer[s])) && ev.date) {
    const at = (re: RegExp) => (ev.schedule || []).find((r: any) => re.test(r?.label || ''))?.time || '';
    cer.groom = {
      date: ev.date,
      arrival: at(/đón|don/i),
      ceremony: ev.countdownTime || at(/lễ|le /i) || '',
      banquet: ev.time || at(/tiệc|cỗ|co/i) || '',
    };
  }
  for (const s of SIDES) {
    const c = (cer[s] ??= {});
    c.date ??= '';
    c.arrival ??= '';
    c.ceremony ??= c.time || '';
    c.banquet ??= '';
  }
  const img = (d['images'] ??= {});
  if (!Array.isArray(img.countdown)) img.countdown = [];
  // ảnh chính phần đếm ngược = ảnh đầu danh sách
  const mainSrc = img.countdownMain?.src;
  if (mainSrc && img.countdown[0] !== mainSrc) img.countdown = [mainSrc, ...img.countdown.filter((x: string) => x !== mainSrc)];
  return d;
}

/**
 * Dữ liệu gửi cho thiệp: từ form chung suy ra mọi trường mà từng mẫu đọc,
 * để người dùng chỉ điền một lần:
 *  - ngày giờ: event.date / countdownTime (giờ làm lễ) / time (giờ mời cỗ) / schedule lấy từ lễ chính
 *    (lễ muộn nhất); ceremonies giữ cho mẫu hai lễ
 *  - nơi tổ chức: event.venue = địa điểm đầu tiên
 *  - ảnh phụ không có ô nhập riêng (phong bì, ảnh mở đầu, lịch, ảnh chính phần đếm ngược)
 *    lấy từ ảnh bìa / album / ảnh đếm ngược -> không bao giờ còn sót ảnh của cặp đôi mẫu
 *  - tiêu đề trang, chú thích ảnh, bỏ thẻ mừng cưới còn trống
 */
export function finalizeData(src: WeddingData, opts: { dateFrom?: 'ceremonies' } = {}): WeddingData {
  const d: WeddingData = toEditorShape(src);
  const groom = d['couple']?.groom?.name || '';
  const bride = d['couple']?.bride?.name || '';

  // ── ngày giờ ──
  const ev = d['event'];
  const cers: Record<string, any> = {};
  for (const s of SIDES) {
    const c = ev.ceremonies[s];
    cers[s] = hasDate(c) ? { ...c, time: c.ceremony || c.time || '' } : null;
  }
  ev.ceremonies = cers;
  const main = SIDES.map((s) => cers[s])
    .filter(Boolean)
    .sort((a: any, b: any) => (a.date + a.ceremony < b.date + b.ceremony ? 1 : -1))[0];
  if (main) {
    ev.date = opts.dateFrom === 'ceremonies' ? null : main.date;
    ev.countdownTime = main.ceremony || main.banquet || '00:00';
    ev.time = main.banquet || main.ceremony || '';
    ev.schedule = [
      { label: 'Đón khách', time: main.arrival },
      { label: 'Lễ thành hôn', time: main.ceremony },
      { label: 'Khai tiệc', time: main.banquet },
    ].filter((r) => r.time);
  }

  // ── địa điểm ──
  const locs = Array.isArray(d['locations']) ? d['locations'] : [];
  if (locs[0]?.label) ev.venue = locs[0].label;

  // ── ảnh phụ suy ra ──
  const img = d['images'];
  const hero = (img.heroSlides || []).map((h: any) => h?.src).filter(Boolean);
  const gallery = (img.gallery || []).filter(Boolean);
  const pick = (...xs: any[]) => xs.find((x) => typeof x === 'string' && x) || '';
  img.introduction = pick(hero[0], gallery[0], img.introduction);
  img.envelope = pick(hero[1], hero[0], img.envelope);
  img.calendar = pick(gallery[1], gallery[0], img.calendar);
  if (img.countdown.length) img.countdownMain = { src: img.countdown[0], alt: img.countdownMain?.alt || 'Ảnh cưới' };
  img.heroSlides = (img.heroSlides || []).map((h: any, i: number) => ({ src: h?.src || '', alt: h?.alt || `Ảnh cưới ${i + 1}` }));

  // ── chữ suy ra ──
  d['site'] = { ...(d['site'] || {}) };
  if (!d['site'].title) d['site'].title = [groom, bride].filter(Boolean).join(' & ');
  if (d['stories']) {
    const st: WeddingData = {};
    for (const side of SIDES) {
      const s = d['stories'][side];
      const role = side === 'groom' ? 'Chú rể' : 'Cô dâu';
      const name = side === 'groom' ? groom : bride;
      st[side] = s ? { ...s, role: s.role || role, imageAlt: `${s.role || role} ${name}`.trim() } : s;
    }
    d['stories'] = { ...d['stories'], ...st };
  }
  if (d['gift']) {
    const filled = (g: any) => (g && (g.accountNumber || g.qr) ? g : null);
    d['gift'] = { groom: filled(d['gift'].groom), bride: filled(d['gift'].bride) };
  }
  return d;
}

/**
 * Ảnh người dùng chọn -> thu nhỏ + nén JPEG (ảnh chụp điện thoại 5–10MB còn ~120–250KB)
 * để bản nháp vừa localStorage và thiệp tải nhanh. png=true giữ PNG (mã QR cần nét).
 */
export async function fileToDataUrl(file: File, max = 1280, png = false): Promise<string> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return png ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.8);
}
