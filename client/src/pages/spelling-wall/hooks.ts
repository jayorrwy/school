import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useCallback } from "react";
import type {
  SwClass, SwGroup, SwWeek, SwWord, SwClassFull, SwImportPreview, SwImportRow,
} from "./types";

// ─── API helpers ──────────────────────────────────────────────────────────────

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(body.message || "Request failed");
  }
  return res.json();
}

// ─── Active class (persisted in localStorage) ────────────────────────────────

const LS_ACTIVE_CLASS = "sw_activeClassId";

export function useActiveClassId(): [number | null, (id: number) => void] {
  const stored = localStorage.getItem(LS_ACTIVE_CLASS);
  const [classId, setClassIdState] = useState<number | null>(stored ? Number(stored) : null);

  const setClassId = useCallback((id: number) => {
    localStorage.setItem(LS_ACTIVE_CLASS, String(id));
    setClassIdState(id);
  }, []);

  return [classId, setClassId];
}

// ─── Classes ─────────────────────────────────────────────────────────────────

export function useClasses() {
  return useQuery<SwClass[]>({
    queryKey: ["sw-classes"],
    queryFn: () => apiFetch("/api/sw/classes"),
    staleTime: 30_000,
  });
}

export function useClassFull(classId: number | null) {
  return useQuery<SwClassFull>({
    queryKey: ["sw-class-full", classId],
    queryFn: () => apiFetch(`/api/sw/classes/${classId}/full`),
    enabled: classId != null,
    staleTime: 30_000,
  });
}

export function useCreateClass() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { name: string; yearLabel?: string; termLabel?: string }) =>
      apiFetch<SwClass>("/api/sw/classes", { method: "POST", body: JSON.stringify(input) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["sw-classes"] }),
  });
}

export function useUpdateClass() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: number; patch: Partial<SwClass> }) =>
      apiFetch<SwClass>(`/api/sw/classes/${id}`, { method: "PUT", body: JSON.stringify(patch) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sw-classes"] });
      qc.invalidateQueries({ queryKey: ["sw-class-full"] });
    },
  });
}

export function useArchiveClass() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => apiFetch<SwClass>(`/api/sw/classes/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["sw-classes"] }),
  });
}

export function useDuplicateClass() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, name }: { id: number; name: string }) =>
      apiFetch<SwClass>(`/api/sw/classes/${id}/duplicate`, { method: "POST", body: JSON.stringify({ name }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["sw-classes"] }),
  });
}

// ─── Groups ───────────────────────────────────────────────────────────────────

export function useGroups(classId: number | null) {
  return useQuery<SwGroup[]>({
    queryKey: ["sw-groups", classId],
    queryFn: () => apiFetch(`/api/sw/classes/${classId}/groups`),
    enabled: classId != null,
    staleTime: 30_000,
  });
}

export function useCreateGroup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ classId, input }: { classId: number; input: Omit<SwGroup, "id" | "classId"> }) =>
      apiFetch<SwGroup>(`/api/sw/classes/${classId}/groups`, { method: "POST", body: JSON.stringify(input) }),
    onSuccess: (_data, { classId }) => {
      qc.invalidateQueries({ queryKey: ["sw-groups", classId] });
      qc.invalidateQueries({ queryKey: ["sw-class-full"] });
    },
  });
}

export function useUpdateGroup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: number; patch: Partial<SwGroup> }) =>
      apiFetch<SwGroup>(`/api/sw/groups/${id}`, { method: "PUT", body: JSON.stringify(patch) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sw-groups"] });
      qc.invalidateQueries({ queryKey: ["sw-class-full"] });
    },
  });
}

export function useDeleteGroup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => apiFetch(`/api/sw/groups/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sw-groups"] });
      qc.invalidateQueries({ queryKey: ["sw-class-full"] });
    },
  });
}

export function useReorderGroups() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ classId, ids }: { classId: number; ids: number[] }) =>
      apiFetch(`/api/sw/classes/${classId}/groups/reorder`, { method: "POST", body: JSON.stringify({ ids }) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sw-groups"] });
      qc.invalidateQueries({ queryKey: ["sw-class-full"] });
    },
  });
}

// ─── Weeks ───────────────────────────────────────────────────────────────────

export function useWeeks(classId: number | null) {
  return useQuery<SwWeek[]>({
    queryKey: ["sw-weeks", classId],
    queryFn: () => apiFetch(`/api/sw/classes/${classId}/weeks`),
    enabled: classId != null,
    staleTime: 30_000,
  });
}

export function useCreateWeek() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ classId, input }: { classId: number; input: Omit<SwWeek, "id" | "classId"> }) =>
      apiFetch<SwWeek>(`/api/sw/classes/${classId}/weeks`, { method: "POST", body: JSON.stringify(input) }),
    onSuccess: (_data, { classId }) => {
      qc.invalidateQueries({ queryKey: ["sw-weeks", classId] });
      qc.invalidateQueries({ queryKey: ["sw-class-full"] });
    },
  });
}

export function useUpdateWeek() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: number; patch: Partial<SwWeek> }) =>
      apiFetch<SwWeek>(`/api/sw/weeks/${id}`, { method: "PUT", body: JSON.stringify(patch) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sw-weeks"] });
      qc.invalidateQueries({ queryKey: ["sw-class-full"] });
    },
  });
}

export function useDeleteWeek() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => apiFetch(`/api/sw/weeks/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sw-weeks"] });
      qc.invalidateQueries({ queryKey: ["sw-class-full"] });
    },
  });
}

export function useActivateWeek() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ weekId, classId }: { weekId: number; classId: number }) =>
      apiFetch(`/api/sw/weeks/${weekId}/activate`, { method: "POST", body: JSON.stringify({ classId }) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sw-weeks"] });
      qc.invalidateQueries({ queryKey: ["sw-class-full"] });
    },
  });
}

export function useDuplicateWeek() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, label }: { id: number; label: string }) =>
      apiFetch<SwWeek>(`/api/sw/weeks/${id}/duplicate`, { method: "POST", body: JSON.stringify({ label }) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sw-weeks"] });
      qc.invalidateQueries({ queryKey: ["sw-words"] });
    },
  });
}

export function useReorderWeeks() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ classId, ids }: { classId: number; ids: number[] }) =>
      apiFetch(`/api/sw/classes/${classId}/weeks/reorder`, { method: "POST", body: JSON.stringify({ ids }) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sw-weeks"] });
      qc.invalidateQueries({ queryKey: ["sw-class-full"] });
    },
  });
}

// ─── Words ───────────────────────────────────────────────────────────────────

export function useWords(weekId: number | null, groupId?: number) {
  return useQuery<SwWord[]>({
    queryKey: ["sw-words", weekId, groupId],
    queryFn: () => {
      const url = groupId
        ? `/api/sw/weeks/${weekId}/words?groupId=${groupId}`
        : `/api/sw/weeks/${weekId}/words`;
      return apiFetch(url);
    },
    enabled: weekId != null,
    staleTime: 10_000,
  });
}

export function useWordsByGroup(weekId: number | null, groups: SwGroup[]) {
  // Fetch all words for the week, then split by group on client
  const { data: allWords, ...rest } = useWords(weekId);
  const wordsByGroup: Record<number, SwWord[]> = {};
  for (const g of groups) {
    wordsByGroup[g.id] = allWords?.filter(w => w.groupId === g.id) ?? [];
  }
  return { wordsByGroup, allWords, ...rest };
}

export function useCreateWord() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Omit<SwWord, "id">) =>
      apiFetch<SwWord>("/api/sw/words", { method: "POST", body: JSON.stringify(input) }),
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: ["sw-words", v.weekId] }),
  });
}

export function useUpdateWord() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: number; patch: Partial<SwWord> }) =>
      apiFetch<SwWord>(`/api/sw/words/${id}`, { method: "PUT", body: JSON.stringify(patch) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["sw-words"] }),
  });
}

export function useDeleteWord() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => apiFetch(`/api/sw/words/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["sw-words"] }),
  });
}

export function useBulkInsertWords() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ words, mode }: { words: Omit<SwWord, "id">[]; mode: "append" | "replace" }) =>
      apiFetch<{ inserted: number; words: SwWord[] }>("/api/sw/words/bulk", {
        method: "POST",
        body: JSON.stringify({ words, mode }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["sw-words"] }),
  });
}

// ─── Import / Export ──────────────────────────────────────────────────────────

export function useParseCSV() {
  return useMutation({
    mutationFn: (csv: string) =>
      apiFetch<SwImportPreview>("/api/sw/import/parse", { method: "POST", body: JSON.stringify({ csv }) }),
  });
}

export function useConfirmImport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ classId, rows, mode }: { classId: number; rows: SwImportRow[]; mode: "append" | "replace" }) =>
      apiFetch<{ inserted: number; created: { weeks: number; groups: number } }>(
        "/api/sw/import/confirm",
        { method: "POST", body: JSON.stringify({ classId, rows, mode }) }
      ),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sw-words"] });
      qc.invalidateQueries({ queryKey: ["sw-weeks"] });
      qc.invalidateQueries({ queryKey: ["sw-groups"] });
      qc.invalidateQueries({ queryKey: ["sw-class-full"] });
    },
  });
}

export function exportCSV(classId: number, weekId?: number, groupId?: number): void {
  const params = new URLSearchParams({ classId: String(classId) });
  if (weekId)  params.set("weekId",  String(weekId));
  if (groupId) params.set("groupId", String(groupId));
  window.location.href = `/api/sw/export?${params}`;
}
