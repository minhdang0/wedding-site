/**
 * Chống XSS qua URL: chỉ cho iframe mở thiệp nằm trong thư mục invitations/ của chính site.
 * Chặn javascript:, data:, //tên-miền-khác, ../ … kể cả khi dữ liệu mẫu thiệp sau này đến từ API.
 */
export function safeInvitationUrl(url: string | null | undefined): string {
  const u = (url ?? '').trim();
  if (!/^\/?invitations\/[A-Za-z0-9._-]+\/[A-Za-z0-9._\-/]*\.html(\?[^#\s]*)?(#[^\s]*)?$/.test(u)) return 'about:blank';
  if (u.includes('..')) return 'about:blank';
  return u;
}

/** Đường dẫn quay lại sau đăng nhập: chỉ chấp nhận đường dẫn nội bộ (chống open redirect) */
export function safeReturnUrl(url: string | null | undefined, fallback = '/'): string {
  const u = (url ?? '').trim();
  return u.startsWith('/') && !u.startsWith('//') && !u.startsWith('/\\') ? u : fallback;
}
