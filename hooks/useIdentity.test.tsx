import { describe, it, expect, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useIdentity } from "./useIdentity";

function wrapper({ children }: { children: React.ReactNode }) {
  const client = new QueryClient();
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe("useIdentity", () => {
  beforeEach(() => {
    document.cookie = "cb_tenant_id=; max-age=0";
    document.cookie = "cb_user_id=; max-age=0";
  });
  it("defaults to tenant_default / user_default", () => {
    const { result } = renderHook(() => useIdentity(), { wrapper });
    expect(result.current.identity).toEqual({
      tenantId: "tenant_default",
      userId: "user_default",
    });
  });
  it("persists a new identity to cookies", () => {
    const { result } = renderHook(() => useIdentity(), { wrapper });
    act(() => result.current.setIdentity({ tenantId: "acme", userId: "alice" }));
    expect(document.cookie).toContain("cb_tenant_id=acme");
    expect(result.current.identity.tenantId).toBe("acme");
  });
});
