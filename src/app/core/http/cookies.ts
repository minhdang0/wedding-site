/** Đọc 1 cookie KHÔNG httpOnly (vd: XSRF-TOKEN). Cookie httpOnly (access/refresh token) JS không bao giờ đọc được. */
export function readCookie(name: string): string | null {
  const prefix = name + '=';
  for (const part of document.cookie ? document.cookie.split(';') : []) {
    const c = part.trim();
    if (c.startsWith(prefix)) {
      try {
        return decodeURIComponent(c.slice(prefix.length));
      } catch {
        return c.slice(prefix.length);
      }
    }
  }
  return null;
}
