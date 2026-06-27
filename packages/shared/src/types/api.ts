// ─── API Response Wrapper ───────────────────────────────────────────────────

export interface ApiSuccess<T> {
  success: true;
  data: T;
  meta?: {
    cursor?: string;
    hasMore?: boolean;
    total?: number;
  };
}

export interface ApiError {
  success: false;
  error: {
    code: string;
    message: string;
    field?: string;
    details?: unknown;
  };
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError;

// ─── Pagination ─────────────────────────────────────────────────────────────

export interface CursorPage<T> {
  items: T[];
  nextCursor: string | null;
  hasMore: boolean;
}

// ─── User & Profile ─────────────────────────────────────────────────────────

export interface PublicUser {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  status: 'ONLINE' | 'OFFLINE' | 'AWAY';
  lastSeen: string | null;
}

export interface AuthTokens {
  accessToken: string;
  expiresIn: number;
}

// ─── Auth ────────────────────────────────────────────────────────────────────

/** Safe user payload returned in auth responses — no sensitive fields */
export interface SafeUser {
  id: string;
  email: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  role: string;
  isVerified: boolean;
  twoFAEnabled: boolean;
}

export interface AuthResult {
  accessToken: string;
  expiresIn: number;
  refreshToken: string;
  user: SafeUser;
}

export interface TwoFARequiredResponse {
  requires2FA: true;
  userId: string;
}

export type LoginResponse = AuthResult | TwoFARequiredResponse;
