import { useState, useEffect } from "react";

export function useClassJobsSync(): { ready: boolean } {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    fetch("/api/store?prefix=p4a_")
      .then((r) => r.json())
      .then((entries: { key: string; value: unknown }[]) => {
        entries.forEach(({ key, value }) => {
          try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
        });
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  return { ready };
}
