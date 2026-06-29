"use client";
import { useEffect, useState } from "react";
import { Settings } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useIdentity } from "@/hooks/useIdentity";
import { Dialog } from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { IS_DEMO } from "@/lib/demo/config";
import { resetDemo } from "@/lib/demo/store";

export function SettingsPopover() {
  const { identity, setIdentity } = useIdentity();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [tenantId, setTenant] = useState(identity.tenantId);
  const [userId, setUser] = useState(identity.userId);

  useEffect(() => {
    if (open) {
      setTenant(identity.tenantId);
      setUser(identity.userId);
    }
  }, [open, identity]);

  function reset() {
    resetDemo();
    qc.invalidateQueries();
    setOpen(false);
  }

  function save() {
    setIdentity({ tenantId: tenantId.trim() || "tenant_default", userId: userId.trim() || "user_default" });
    setOpen(false);
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        title={`${identity.tenantId} / ${identity.userId}`}
        aria-label="Identity settings"
        className="flex h-10 w-10 items-center justify-center rounded-control text-muted hover:bg-canvas hover:text-ink"
      >
        <Settings className="h-5 w-5" />
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Identity">
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium">Tenant ID</label>
            <Input value={tenantId} onChange={(e) => setTenant(e.target.value)} placeholder="tenant_default" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">User ID</label>
            <Input value={userId} onChange={(e) => setUser(e.target.value)} placeholder="user_default" />
          </div>
          {IS_DEMO && (
            <div className="rounded-control border border-line bg-canvas p-3">
              <div className="mb-2 flex items-center gap-2">
                <span className="rounded-pill bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent">
                  Demo mode
                </span>
                <span className="text-xs text-muted">Data lives in your browser.</span>
              </div>
              <Button variant="outline" onClick={reset}>Reset demo data</Button>
            </div>
          )}
          <p className="text-xs text-muted">
            Sent as X-Tenant-Id / X-User-Id on every request. Changing this reloads all data.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={save}>Save</Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
