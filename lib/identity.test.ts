import { describe, it, expect } from "vitest";
import { parseIdentityCookies, DEFAULT_TENANT, DEFAULT_USER } from "./identity";

describe("parseIdentityCookies", () => {
  it("reads tenant and user from the cookie header", () => {
    const id = parseIdentityCookies("cb_tenant_id=acme; cb_user_id=alice");
    expect(id).toEqual({ tenantId: "acme", userId: "alice" });
  });
  it("falls back to defaults when cookies are missing", () => {
    const id = parseIdentityCookies("other=1");
    expect(id).toEqual({ tenantId: DEFAULT_TENANT, userId: DEFAULT_USER });
  });
  it("handles an empty header", () => {
    expect(parseIdentityCookies("")).toEqual({
      tenantId: DEFAULT_TENANT,
      userId: DEFAULT_USER,
    });
  });
  it("decodes URI-encoded values", () => {
    const id = parseIdentityCookies("cb_tenant_id=team%20one");
    expect(id.tenantId).toBe("team one");
  });
});
