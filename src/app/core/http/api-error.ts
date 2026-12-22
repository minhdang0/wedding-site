import { HttpErrorResponse } from '@angular/common/http';

/** Lỗi API đã chuẩn hoá: component chỉ cần đọc message / status / fieldErrors */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly code?: string,
    readonly fieldErrors: Record<string, string> = {},
    readonly raw?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }

  get isNetwork() {
    return this.status === 0;
  }
  get isUnauthorized() {
    return this.status === 401;
  }
  get isForbidden() {
    return this.status === 403;
  }
}

const MESSAGES: Record<number, string> = {
  0: 'Không kết nối được máy chủ, vui lòng kiểm tra mạng.',
  400: 'Dữ liệu gửi lên chưa hợp lệ.',
  401: 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.',
  403: 'Bạn không có quyền thực hiện thao tác này.',
  404: 'Không tìm thấy dữ liệu.',
  408: 'Máy chủ phản hồi quá lâu, vui lòng thử lại.',
  409: 'Dữ liệu đã thay đổi, vui lòng tải lại.',
  429: 'Bạn thao tác quá nhanh, vui lòng thử lại sau ít phút.',
  500: 'Máy chủ đang gặp sự cố, vui lòng thử lại sau.',
};

/**
 * Chuyển lỗi HttpClient thành ApiError.
 * Hỗ trợ ApiResponse của backend: { success: false, message, data: { field: lỗi } }, body kiểu Spring: { message, error, code } và ProblemDetail: { title, detail, errors }.
 * message từ server chỉ được hiển thị dạng text ({{ }}), KHÔNG bao giờ gắn vào innerHTML.
 */
export function toApiError(err: unknown): ApiError {
  if (err instanceof ApiError) return err;
  if (err instanceof HttpErrorResponse) {
    const body = (typeof err.error === 'object' && err.error) || {};
    const b = body as Record<string, unknown>;
    const fieldErrors: Record<string, string> = {};
    const list = (b['errors'] ?? b['fieldErrors'] ?? (b['success'] === false ? b['data'] : undefined)) as unknown;
    if (Array.isArray(list)) {
      for (const e of list as Record<string, unknown>[]) {
        const f = String(e['field'] ?? e['property'] ?? '');
        if (f) fieldErrors[f] = String(e['message'] ?? e['defaultMessage'] ?? '');
      }
    } else if (list && typeof list === 'object') {
      Object.entries(list as Record<string, unknown>).forEach(([k, v]) => (fieldErrors[k] = String(v)));
    }
    const msg = (b['message'] ?? b['detail'] ?? b['title']) as string | undefined;
    return new ApiError(
      err.status,
      (typeof msg === 'string' && msg.trim()) || MESSAGES[err.status] || MESSAGES[err.status >= 500 ? 500 : 400],
      (b['code'] ?? b['error']) as string | undefined,
      fieldErrors,
      err.error,
    );
  }
  if (err && typeof err === 'object' && (err as { name?: string }).name === 'TimeoutError') {
    return new ApiError(408, MESSAGES[408]);
  }
  return new ApiError(0, err instanceof Error ? err.message : MESSAGES[0]);
}
