"use client";
import { useState } from "react";

export function useLastSyncJob(sourceId: string) {
  const key = `cb_lastsync_${sourceId}`;
  const [jobId, setState] = useState<string | null>(() =>
    typeof window === "undefined" ? null : window.localStorage.getItem(key),
  );
  function setJobId(id: string) {
    window.localStorage.setItem(key, id);
    setState(id);
  }
  return { jobId, setJobId };
}
