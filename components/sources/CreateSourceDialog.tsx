"use client";
import { useState } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { useCreateSource } from "@/hooks/useCreateSource";
import type { CreateSourceInput, SourceType, SyncMode } from "@/lib/types";

const SOURCE_TYPES: { value: SourceType; label: string }[] = [
  { value: "local_path", label: "Local path" },
  { value: "url", label: "URL" },
  { value: "s3", label: "S3" },
  { value: "database", label: "Database" },
  { value: "remote_path", label: "Remote path" },
  { value: "google_drive", label: "Google Drive" },
  { value: "notion", label: "Notion" },
];

const SYNC_MODES: { value: SyncMode; label: string }[] = [
  { value: "manual", label: "Manual" },
  { value: "every_15_minutes", label: "Every 15 minutes" },
  { value: "hourly", label: "Hourly" },
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
];

export function CreateSourceDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const create = useCreateSource();
  const [name, setName] = useState("");
  const [type, setType] = useState<SourceType>("local_path");
  const [mode, setMode] = useState<SyncMode>("manual");
  const [advanced, setAdvanced] = useState(false);
  const [path, setPath] = useState("");
  const [recursive, setRecursive] = useState(true);
  const [globs, setGlobs] = useState("**/*.md, **/*.txt");
  const [url, setUrl] = useState("");
  const [rawJson, setRawJson] = useState("{}");
  const [error, setError] = useState<string | null>(null);

  function buildConfig(): Record<string, unknown> {
    if (advanced || (type !== "local_path" && type !== "url")) {
      return JSON.parse(rawJson);
    }
    if (type === "local_path") {
      return {
        path,
        recursive,
        include_globs: globs.split(",").map((g) => g.trim()).filter(Boolean),
      };
    }
    if (type === "url") return { url };
    return {};
  }

  async function submit() {
    setError(null);
    let config: Record<string, unknown>;
    try {
      config = buildConfig();
    } catch {
      setError("Config JSON is invalid.");
      return;
    }
    const input: CreateSourceInput = {
      name,
      source_type: type,
      config,
      sync_policy: { mode, enabled: true },
    };
    try {
      await create.mutateAsync(input);
      onClose();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const guided = !advanced && (type === "local_path" || type === "url");

  return (
    <Dialog open={open} onClose={onClose} title="New source">
      <div className="space-y-4">
        <Field label="Name" htmlFor="src-name">
          <Input id="src-name" value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Type" htmlFor="src-type">
          <Select
            id="src-type"
            options={SOURCE_TYPES}
            value={type}
            onChange={(e) => setType(e.target.value as SourceType)}
          />
        </Field>

        {guided && type === "local_path" && (
          <>
            <Field label="Path" htmlFor="src-path">
              <Input id="src-path" value={path} onChange={(e) => setPath(e.target.value)} placeholder="/tmp/docs" />
            </Field>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={recursive} onChange={(e) => setRecursive(e.target.checked)} />
              Recursive
            </label>
            <Field label="Include globs (comma separated)" htmlFor="src-globs">
              <Input id="src-globs" value={globs} onChange={(e) => setGlobs(e.target.value)} />
            </Field>
          </>
        )}
        {guided && type === "url" && (
          <Field label="URL" htmlFor="src-url">
            <Input id="src-url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…" />
          </Field>
        )}

        {!guided && (
          <Field label="Config JSON" htmlFor="src-json">
            <Textarea
              id="src-json"
              rows={5}
              className="font-mono text-xs"
              value={rawJson}
              onChange={(e) => setRawJson(e.target.value)}
            />
          </Field>
        )}

        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={advanced} onChange={(e) => setAdvanced(e.target.checked)} />
          Advanced (raw JSON config)
        </label>

        <Field label="Sync mode" htmlFor="src-mode">
          <Select id="src-mode" options={SYNC_MODES} value={mode} onChange={(e) => setMode(e.target.value as SyncMode)} />
        </Field>

        {error && <p className="text-sm text-bad">{error}</p>}

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={submit} loading={create.isPending}>Create</Button>
        </div>
      </div>
    </Dialog>
  );
}

function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1 block text-sm font-medium">{label}</label>
      {children}
    </div>
  );
}
