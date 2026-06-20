export const TENANT_COOKIE = "cb_tenant_id";
export const USER_COOKIE = "cb_user_id";
export const DEFAULT_TENANT = "tenant_default";
export const DEFAULT_USER = "user_default";

export interface Identity {
  tenantId: string;
  userId: string;
}

function readCookie(cookieHeader: string, name: string): string | null {
  const parts = cookieHeader.split(";");
  for (const part of parts) {
    const [rawKey, ...rest] = part.trim().split("=");
    if (rawKey === name) {
      return decodeURIComponent(rest.join("="));
    }
  }
  return null;
}

export function parseIdentityCookies(cookieHeader: string): Identity {
  return {
    tenantId: readCookie(cookieHeader, TENANT_COOKIE) || DEFAULT_TENANT,
    userId: readCookie(cookieHeader, USER_COOKIE) || DEFAULT_USER,
  };
}
