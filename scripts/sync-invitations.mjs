/**
 * Chép các thiệp ở thư mục cha (../wek-xuan, ../wed-rose, …) vào public/invitations/
 * để Angular phục vụ cùng tên miền -> thẻ mẫu điều khiển được thiệp trong iframe.
 * Chạy tự động trước `npm start` và `npm run build`. Bỏ qua thư mục _to_delete.
 * Bản sao được chèn thêm public/editor-bridge.js (đầu <head>) để trang chỉnh thiệp
 * cho thiệp đọc dữ liệu đang sửa — thiệp gốc ở thư mục cha không bị thay đổi.
 */
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = resolve(root, '..'); // thư mục wedding-invitation
const target = join(root, 'public', 'invitations');
const templates = JSON.parse(readFileSync(join(root, 'public', 'data', 'templates.json'), 'utf8'));
const SKIP = new Set(['_to_delete', 'node_modules', '.git', '.DS_Store']);

// Trên Vercel (chỉ có thư mục wedding-site, không có các thiệp ở thư mục cha):
// giữ nguyên public/invitations đã chuẩn bị sẵn bằng `npm run deploy:prep`, không xoá.
if (!templates.some(({ id }) => existsSync(join(source, id)))) {
  console.log('• Không thấy thư mục thiệp gốc -> dùng public/invitations có sẵn');
  process.exit(0);
}

rmSync(target, { recursive: true, force: true });
mkdirSync(target, { recursive: true });

let copied = 0;
for (const { id } of templates) {
  const from = join(source, id);
  if (!existsSync(from)) {
    console.warn(`! Không thấy thư mục thiệp: ${from}`);
    continue;
  }
  cpSync(from, join(target, id), {
    recursive: true,
    filter: (src) => !src.split(/[\\/]/).some((part) => SKIP.has(part)) && !src.endsWith('.gs'),
  });
  injectBridge(join(target, id, 'index.html'));
  copied++;
}

/** chèn cầu nối trình chỉnh thiệp làm script ĐẦU TIÊN của trang (trước mọi script đọc wedding.json) */
function injectBridge(file) {
  if (!existsSync(file)) return;
  const html = readFileSync(file, 'utf8');
  if (html.includes('editor-bridge.js')) return;
  const tag = '<script src="../../editor-bridge.js"></script>';
  const out = /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, (m) => `${m}\n    ${tag}`) : tag + html;
  writeFileSync(file, out);
}
console.log(`✓ Đã chép ${copied}/${templates.length} thiệp vào public/invitations`);
