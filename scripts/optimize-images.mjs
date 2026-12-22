/**
 * Nén ảnh trong BẢN SAO public/invitations (không đụng thiệp gốc ở thư mục cha) để deploy nhẹ:
 *  - jpg/png/webp lớn hơn 300KB hoặc cạnh dài hơn 2000px -> thu về tối đa 2000px, nén lại, GIỮ NGUYÊN tên file
 *    (thiệp và wedding.json không phải sửa đường dẫn nào)
 *  - bỏ file nhạc không thiệp nào dùng tới (vd assets/sound/music.mp3 cũ)
 * Chạy: npm run deploy:prep   (cần: npm i -D sharp)
 */
import { readdirSync, readFileSync, statSync, writeFileSync, unlinkSync } from 'node:fs';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

let sharp;
try {
  sharp = (await import('sharp')).default;
} catch {
  console.error('✗ Thiếu thư viện sharp. Chạy: npm i -D sharp   rồi chạy lại.');
  process.exit(1);
}

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const target = join(root, 'public', 'invitations');
const MAX = 2000;
const MIN_BYTES = 300 * 1024;

const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? walk(join(dir, d.name)) : [join(dir, d.name)],
  );

let before = 0, after = 0, n = 0, dropped = 0;
for (const inv of readdirSync(target, { withFileTypes: true }).filter((d) => d.isDirectory())) {
  const dir = join(target, inv.name);
  const files = walk(dir);
  // văn bản của thiệp để kiểm tra file nhạc có được dùng không
  const text = files
    .filter((f) => /\.(html|js|css|json)$/i.test(f))
    .map((f) => readFileSync(f, 'utf8'))
    .join('\n');

  for (const f of files) {
    const ext = extname(f).toLowerCase();
    const size = statSync(f).size;

    if (/\.(mp3|m4a|ogg|wav|mp4|webm)$/.test(ext)) {
      const name = f.split(/[\\/]/).pop();
      if (!text.includes(name)) {
        unlinkSync(f);
        dropped += size;
        console.log(`  - bỏ ${inv.name}/${relative(dir, f)} (không dùng)`);
      }
      continue;
    }
    if (!['.jpg', '.jpeg', '.png', '.webp'].includes(ext)) continue;

    const input = readFileSync(f);
    const meta = await sharp(input).metadata();
    const big = Math.max(meta.width || 0, meta.height || 0) > MAX;
    if (!big && size < MIN_BYTES) continue;

    let img = sharp(input, { failOn: 'none' }).rotate().resize({ width: MAX, height: MAX, fit: 'inside', withoutEnlargement: true });
    if (ext === '.png') img = img.png({ compressionLevel: 9, effort: 8 });
    else if (ext === '.webp') img = img.webp({ quality: 80 });
    else img = img.jpeg({ quality: 80, mozjpeg: true });
    const out = await img.toBuffer();
    if (out.length < size) {
      writeFileSync(f, out);
      before += size;
      after += out.length;
      n++;
    }
  }
}
const mb = (b) => (b / 1048576).toFixed(1) + 'MB';
console.log(`✓ Nén ${n} ảnh: ${mb(before)} -> ${mb(after)}; bỏ ${mb(dropped)} nhạc thừa`);
