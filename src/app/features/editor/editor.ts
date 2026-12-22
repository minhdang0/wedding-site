import {
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChildren,
} from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { EditorSectionKey } from '../../core/models/template.model';
import { TemplateService } from '../../core/services/template.service';
import { DraftService, WeddingData } from '../../core/services/draft.service';
import { finalizeData, getPath, setPath, toEditorShape } from '../../shared/utils/wedding-data';
import { ImageField } from './image-field/image-field';
import { ImageList } from './image-list/image-list';
import { LivePatcher, bindPreviewPicking, openForEditing, scrollToSection } from './live-preview';

interface SectionDef {
  key: EditorSectionKey;
  title: string;
  hint: string;
}

/** Thứ tự các phần trong cột chỉnh — theo thứ tự xuất hiện trên thiệp */
const SECTIONS: SectionDef[] = [
  { key: 'couple', title: 'Cô dâu & chú rể', hint: 'Điền một lần, thiệp tự dùng ở mọi chỗ' },
  { key: 'cover', title: 'Ảnh bìa', hint: 'Những ảnh lớn đầu thiệp' },
  { key: 'letter', title: 'Thư ngỏ', hint: 'Lời nhắn và ảnh của hai bạn' },
  { key: 'album', title: 'Album ảnh', hint: 'Ảnh cưới, kéo thả để sắp xếp' },
  { key: 'event', title: 'Thời gian lễ cưới', hint: 'Ngày, giờ làm lễ, giờ khai tiệc' },
  { key: 'places', title: 'Địa điểm', hint: 'Địa chỉ và link bản đồ' },
  { key: 'countdown', title: 'Đếm ngược', hint: 'Ảnh của phần đếm ngược ngày cưới' },
  { key: 'story', title: 'Chuyện tình yêu', hint: 'Các cột mốc của hai bạn' },
  { key: 'gift', title: 'Mừng cưới', hint: 'Tài khoản và mã QR nhận mừng' },
  { key: 'thanks', title: 'Lời cảm ơn', hint: 'Ảnh cuối thiệp' },
  { key: 'settings', title: 'Tiêu đề & RSVP', hint: 'Tiêu đề khi gửi link, nơi nhận xác nhận' },
];

const SIDES = [
  { side: 'groom', who: 'Chú rể', house: 'Nhà trai' },
  { side: 'bride', who: 'Cô dâu', house: 'Nhà gái' },
] as const;

/**
 * Trình chỉnh thiệp: /chinh-thiep/:id
 * Trái: chỉnh theo từng section (ảnh tải theo danh sách, thông tin điền một chỗ).
 * Phải: thiệp thật đang chạy — mở đúng section đang chỉnh, tự cập nhật sau mỗi thay đổi.
 */
@Component({
  selector: 'app-editor',
  imports: [RouterLink, ImageField, ImageList],
  templateUrl: './editor.html',
  styleUrl: './editor.scss',
})
export class Editor {
  readonly id = input.required<string>();

  private readonly store = inject(TemplateService);
  private readonly drafts = inject(DraftService);
  private readonly http = inject(HttpClient);
  private readonly title = inject(Title);
  private readonly router = inject(Router);
  /** tất cả mẫu có trình chỉnh -> đổi mẫu ngay trong trang, giữ nguyên nội dung đã điền */
  protected readonly templates = computed(() => this.store.templates().filter((t) => t.editor));

  protected readonly sides = SIDES;
  protected readonly loaded = this.store.loaded;
  protected readonly template = computed(() => this.store.templates().find((t) => t.id === this.id()));
  /** thư mục thiệp, dùng để hiện ảnh mẫu (đường dẫn tương đối) */
  protected readonly base = computed(() => this.template()?.url.replace(/index\.html$/, '') ?? '');
  protected readonly cfg = computed(() => this.template()?.editor);
  protected readonly sections = computed(() => {
    const map = this.cfg()?.sections ?? {};
    return SECTIONS.filter((s) => map[s.key] != null);
  });
  protected readonly activeTitle = computed(() => SECTIONS.find((s) => s.key === this.active())?.title ?? '');

  /** dữ liệu đang chỉnh (sửa tại chỗ, v() báo cho giao diện vẽ lại) */
  private data: WeddingData | null = null;
  private original: WeddingData | null = null;
  protected readonly v = signal(0);
  protected readonly ready = signal(false);
  protected readonly active = signal<EditorSectionKey>('couple');
  /** idle = đang là nội dung mẫu; saved = có bản nháp trong localStorage; full = quá dung lượng, không lưu được */
  protected readonly saveState = signal<'idle' | 'saved' | 'full'>('idle');
  protected readonly previewBusy = signal(true);
  protected readonly showPreview = signal(false); // màn hình hẹp: bật/tắt khung xem thiệp

  /** hai iframe chồng lên nhau: nạp bản mới ở khung sau, xong mới đổi -> không chớp màn hình */
  private readonly frames = viewChildren<ElementRef<HTMLIFrameElement>>('frame');
  protected readonly front = signal(0);
  private loadSeq = 0;
  /** dữ liệu thiệp đang hiện ở khung trước + bộ thay tức thì của khung đó */
  private shown: WeddingData | null = null;
  private patcher: LivePatcher | null = null;
  private reloadTimer = 0;
  private saveTimer = 0;

  constructor() {
    // thiệp trong iframe hỏi dữ liệu qua đây (public/editor-bridge.js)
    const host = window as unknown as { __inviteEditor?: { data: () => WeddingData } };
    host.__inviteEditor = { data: () => finalizeData(this.data ?? {}, { dateFrom: this.cfg()?.dateFrom }) };
    inject(DestroyRef).onDestroy(() => {
      delete host.__inviteEditor;
      clearTimeout(this.reloadTimer);
      clearTimeout(this.saveTimer);
      this.loadSeq++;
    });

    effect(() => {
      const t = this.template();
      if (!t) return;
      this.title.setTitle(`Chỉnh thiệp · ${t.name}`);
      untracked(() => this.load(t.id, t.url.replace(/index\.html$/, '')));
    });
  }

  private async load(id: string, dir: string): Promise<void> {
    // luôn đọc file mẫu gốc; bản nháp (nếu có) chỉ nằm trong localStorage của trình duyệt này
    const orig = await firstValueFrom(this.http.get<WeddingData>(`${dir}assets/data/wedding.json`));
    const draft = this.drafts.get(id);
    this.original = toEditorShape(orig);
    this.data = toEditorShape(draft ?? orig);
    this.saveState.set(draft ? 'saved' : 'idle');
    this.active.set(this.sections()[0]?.key ?? 'couple');
    this.ready.set(true);
    this.v.update((n) => n + 1);
    setTimeout(() => this.reload(), 0);
  }

  /* ───────── đọc / ghi dữ liệu ───────── */

  /** giá trị tại đường dẫn (đăng ký vẽ lại khi dữ liệu đổi) */
  protected val(path: string): any {
    this.v();
    return getPath(this.data, path);
  }

  /** ô mà mẫu thiệp này không hiển thị -> không cho chỉnh (tránh người dùng sửa mà không thấy gì đổi) */
  protected hidden(field: string): boolean {
    return (this.cfg()?.hide ?? []).includes(field);
  }

  protected str(path: string): string {
    return this.val(path) ?? '';
  }

  protected list(path: string): any[] {
    const x = this.val(path);
    return Array.isArray(x) ? x : [];
  }

  /**
   * Ghi một giá trị. live() thử cập nhật thẳng trên thiệp đang hiện (tức thì);
   * không có live() hoặc không thay được -> dựng lại thiệp ở khung sau.
   */
  protected put(path: string, value: unknown, live?: () => boolean): void {
    if (!this.data) return;
    setPath(this.data, path, value);
    this.v.update((n) => n + 1);
    this.persist();
    if (live && this.patcher && !this.previewBusy() && live()) {
      if (this.shown) setPath(this.shown, path, value);
      return;
    }
    this.scheduleReload();
  }

  /** ô chữ: thay ngay trên thiệp nếu thiệp đang hiện đúng giá trị cũ của ô này */
  protected input(path: string, ev: Event): void {
    const val = (ev.target as HTMLInputElement).value;
    const shownVal = String(getPath(this.shown, path) ?? '');
    this.put(path, val, () => this.patcher!.patchText(path, shownVal, val));
  }

  /** ảnh đơn: đổi ảnh ngay trên thiệp */
  protected putImage(path: string, src: string | null, emptyAs: '' | null = null): void {
    const shownSrc = String(getPath(this.shown, path) ?? '');
    this.put(path, src ?? emptyAs, src ? () => this.patcher!.patchImage(path, shownSrc, src) : undefined);
  }

  /** địa chỉ / dòng chữ: mỗi dòng một phần tử */
  protected lines(path: string): string {
    return this.list(path).join('\n');
  }

  protected putLines(path: string, ev: Event): void {
    this.put(path, (ev.target as HTMLTextAreaElement).value.split('\n').map((s) => s.trim()).filter(Boolean));
  }

  /* danh sách có nhiều dòng: lịch trình, địa điểm, chuyện tình */
  protected addRow(path: string, row: Record<string, string>): void {
    this.put(path, [...this.list(path), row]);
  }

  protected removeRow(path: string, i: number): void {
    this.put(path, this.list(path).filter((_, j) => j !== i));
  }

  /* ảnh bìa lưu dạng {src, alt}; danh sách ảnh chỉ làm việc với src */
  protected slideSrcs(): string[] {
    return this.list('images.heroSlides').map((s) => s?.src ?? '');
  }

  protected putSlides(srcs: string[]): void {
    const old = this.list('images.heroSlides');
    this.put(
      'images.heroSlides',
      srcs.map((src, i) => ({ src, alt: old.find((o) => o?.src === src)?.alt || `Ảnh cưới ${i + 1}` })),
    );
  }

  /* ───────── lưu nháp + cập nhật thiệp ───────── */

  /** lưu bản nháp vào localStorage (chỉ trình duyệt này, không đụng dữ liệu mẫu) */
  private persist(): void {
    clearTimeout(this.saveTimer);
    this.saveTimer = window.setTimeout(() => {
      const t = this.template();
      if (!t || !this.data) return;
      this.saveState.set(this.drafts.save(t.id, this.data) ? 'saved' : 'full');
    }, 400);
  }

  private scheduleReload(): void {
    clearTimeout(this.reloadTimer);
    this.reloadTimer = window.setTimeout(() => this.reload(), 600);
  }

  protected reset(): void {
    const t = this.template();
    if (!t || !this.original) return;
    if (!confirm('Bỏ hết thay đổi và quay về nội dung mẫu ban đầu?')) return;
    this.drafts.remove(t.id);
    this.data = structuredClone(this.original);
    this.saveState.set('idle');
    this.v.update((n) => n + 1);
    this.reload();
  }

  /* ───────── chọn section -> thiệp nhảy tới ───────── */

  protected open(key: EditorSectionKey): void {
    if (this.active() === key) return;
    this.active.set(key);
    // phần cũ phía trên đóng lại -> đưa đầu phần vừa mở lên đầu cột
    setTimeout(() => document.getElementById('sec-' + key)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 60);
    const f = this.frames()[this.front()]?.nativeElement;
    if (f && !this.previewBusy()) scrollToSection(f, this.cfg()?.sections[key], true);
  }

  /** bấm lên thiệp bên phải -> mở phần tương ứng ở cột trái */
  private pickFromPreview(key: EditorSectionKey): void {
    if (this.active() !== key) this.active.set(key);
    this.showPreview.set(false); // màn hình hẹp: quay về form
    setTimeout(() => document.getElementById('sec-' + key)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  }

  /** đổi sang mẫu khác: mẫu đó mở với dữ liệu của chính nó (hoặc bản nháp riêng của nó) */
  protected switchTemplate(id: string): void {
    if (!id || id === this.id()) return;
    this.ready.set(false);
    this.router.navigate(['/chinh-thiep', id]);
  }

  /** nạp lại thiệp với dữ liệu mới ở khung sau rồi đổi khung */
  private reload(): void {
    const t = this.template();
    const frames = this.frames();
    if (!t || frames.length < 2 || !this.data) return;
    const seq = ++this.loadSeq;
    const alive = () => seq === this.loadSeq;
    const backIndex = 1 - this.front();
    const back = frames[backIndex].nativeElement;
    const snapshot = structuredClone(this.data); // dữ liệu khung sau sẽ hiện
    this.previewBusy.set(true);
    back.onload = async () => {
      back.onload = null;
      if (!(await openForEditing(back, t.preview, alive))) return;
      scrollToSection(back, this.cfg()?.sections[this.active()], false);
      const map = this.cfg()?.sections ?? {};
      bindPreviewPicking(
        back,
        this.sections().map((x) => ({ key: x.key, title: x.title, target: map[x.key]! })),
        () => this.active(),
        (key) => this.pickFromPreview(key),
      );
      await new Promise((r) => setTimeout(r, 350)); // chờ hiệu ứng hiện section chạy
      if (!alive()) return;
      const old = frames[this.front()].nativeElement;
      this.front.set(backIndex);
      this.shown = snapshot;
      this.patcher = new LivePatcher(back);
      this.previewBusy.set(false);
      setTimeout(() => alive() && (old.src = 'about:blank'), 400);
    };
    back.src = `${t.url}?edit=${seq}`;
  }
}
