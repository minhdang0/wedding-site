export type UserRole = 'USER' | 'ADMIN' | 'DESIGNER';

/** Người dùng đang đăng nhập (MeResponse của backend) */
export interface AuthUser {
  id: number;
  email: string;
  fullName: string;
  phone: string | null;
  role: UserRole;
  status: 'ACTIVE' | 'LOCKED';
}

export interface LoginRequest {
  email: string;
  password: string;
  rememberMe?: boolean;
}

/** unknown: đang hỏi server; authenticated: đã đăng nhập; anonymous: chưa đăng nhập */
export type AuthStatus = 'unknown' | 'authenticated' | 'anonymous';
