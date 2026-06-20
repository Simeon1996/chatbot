"use client";
import { useCallback, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  DEFAULT_TENANT, DEFAULT_USER, Identity, TENANT_COOKIE, USER_COOKIE, parseIdentityCookies,
} from "@/lib/identity";

function writeCookie(name: string, value: string) {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=31536000; SameSite=Lax`;
}

export function useIdentity() {
  const qc = useQueryClient();
  const [identity, setState] = useState<Identity>(() =>
    typeof document === "undefined"
      ? { tenantId: DEFAULT_TENANT, userId: DEFAULT_USER }
      : parseIdentityCookies(document.cookie),
  );

  const setIdentity = useCallback(
    (next: Identity) => {
      writeCookie(TENANT_COOKIE, next.tenantId);
      writeCookie(USER_COOKIE, next.userId);
      setState(next);
      qc.invalidateQueries();
    },
    [qc],
  );

  return { identity, setIdentity };
}
