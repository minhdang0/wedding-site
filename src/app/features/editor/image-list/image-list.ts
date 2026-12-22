import { Component, computed, input, output, signal } from '@angular/core';
import { fileToDataUrl, resolveAsset } from '../../../shared/utils/wedding-data';

/**
 * Danh sách ảnh của một section: tải nhiều ảnh một lần, kéo thả để đổi thứ tự, xoá từng ảnh.
 * Thứ tự trong danh sách = thứ tự ảnh hiện trên thiệp.
 */
@Component({
  selector: 'app-image-list',
  template: `
    <div class="head">
      <span class="lbl">{{ label() }} <em>{{ items().length }}{{ max() ? '/' + max() : '' }} ảnh</em></span>
      @if (hint()) {
        <span class="hint">{{ hint() }}</span>
      }
    </div>
    <ol class="grid">
      @for (src of urls(); track $index; let i = $index) {
        <li
          class="tile"
          draggable="true"
          [class.dragging]="dragFrom() === i"
          [class.target]="dragOver() === i && dragFrom() !== i"
          (dragstart)="dragFrom.set(i)"
          (dragend)="dragFrom.set(-1); dragOver.set(-1)"
          (dragover)="$event.preventDefault(); dragOver.set(i)"
          (drop)="$event.preventDefault(); drop(i)"
        >
          <img [src]="src" alt="" />
          <span class="no">{{ i + 1 }}</span>
          <div class="tools">
            <button type="button" title="Lên trước" [disabled]="i === 0" (click)="move(i, i - 1)">‹</button>
            <button type="button" title="Đổi ảnh" (click)="replaceAt.set(i); one.click()">⟳</button>
            <button type="button" title="Ra sau" [disabled]="i === urls().length - 1" (click)="move(i, i + 1)">›</button>
            <button type="button" class="del" title="Xoá ảnh" (click)="removeAt(i)">✕</button>
          </div>
        </li>
      }
      @if (!max() || items().length < max()) {
        <li class="tile add">
          <button type="button" (click)="many.click()">
            @if (busy()) {
              <span>Đang xử lý…</span>
            } @else {
              <b>＋</b><span>Thêm ảnh</span>
            }
          </button>
        </li>
      }
    </ol>
    <input #many type="file" accept="image/*" multiple hidden (change)="add($event)" />
    <input #one type="file" accept="image/*" hidden (change)="replace($event)" />
  `,
  styleUrl: './image-list.scss',
})
export class ImageList {
  readonly items = input<string[]>([]);
  readonly base = input.required<string>();
  readonly label = input('Ảnh');
  readonly hint = input('');
  /** số ảnh tối đa (0 = không giới hạn) */
  readonly max = input(0);
  readonly changed = output<string[]>();

  protected readonly urls = computed(() => this.items().map((s) => resolveAsset(s, this.base())));
  protected readonly busy = signal(false);
  protected readonly dragFrom = signal(-1);
  protected readonly dragOver = signal(-1);
  protected readonly replaceAt = signal(-1);

  protected async add(ev: Event): Promise<void> {
    const el = ev.target as HTMLInputElement;
    let files = Array.from(el.files ?? []);
    el.value = '';
    if (!files.length) return;
    if (this.max()) files = files.slice(0, this.max() - this.items().length);
    this.busy.set(true);
    try {
      const added: string[] = [];
      for (const f of files) added.push(await fileToDataUrl(f));
      this.changed.emit([...this.items(), ...added]);
    } finally {
      this.busy.set(false);
    }
  }

  protected async replace(ev: Event): Promise<void> {
    const el = ev.target as HTMLInputElement;
    const f = el.files?.[0];
    el.value = '';
    const i = this.replaceAt();
    if (!f || i < 0) return;
    const next = [...this.items()];
    next[i] = await fileToDataUrl(f);
    this.changed.emit(next);
  }

  protected removeAt(i: number): void {
    this.changed.emit(this.items().filter((_, j) => j !== i));
  }

  protected move(from: number, to: number): void {
    if (to < 0 || to >= this.items().length || from === to) return;
    const next = [...this.items()];
    const [it] = next.splice(from, 1);
    next.splice(to, 0, it);
    this.changed.emit(next);
  }

  protected drop(to: number): void {
    this.move(this.dragFrom(), to);
    this.dragFrom.set(-1);
    this.dragOver.set(-1);
  }
}
