import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, observationRowSchema, type ObservationRow } from "@shared/routes";
import {
  insertObservationInputSchema,
  patchObservationInputSchema,
  type InsertObservationInput,
  type PatchObservationInput,
} from "@shared/schema";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";

const listSchema = z.array(observationRowSchema);

export type ObservationListFilters = {
  pupilId?: string;
  classNoteOnly?: boolean;
  area?: string;
  tag?: string;
  from?: string;
  to?: string;
  limit?: number;
};

function buildQuery(filters: ObservationListFilters): string {
  const p = new URLSearchParams();
  if (filters.classNoteOnly) p.set("classNote", "1");
  if (filters.pupilId) p.set("pupilId", filters.pupilId);
  if (filters.area) p.set("area", filters.area);
  if (filters.tag) p.set("tag", filters.tag);
  if (filters.from) p.set("from", filters.from);
  if (filters.to) p.set("to", filters.to);
  if (filters.limit != null) p.set("limit", String(filters.limit));
  const qs = p.toString();
  return qs ? `?${qs}` : "";
}

export function useObservationsList(filters: ObservationListFilters) {
  const qs = buildQuery(filters);
  return useQuery({
    queryKey: [api.observations.list.path, qs],
    queryFn: async (): Promise<ObservationRow[]> => {
      const res = await fetch(`${api.observations.list.path}${qs}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load notes");
      return listSchema.parse(await res.json());
    },
  });
}

export function useCreateObservation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: InsertObservationInput) => {
      const input = insertObservationInputSchema.parse(body);
      const res = await apiRequest(api.observations.create.method, api.observations.create.path, input);
      return observationRowSchema.parse(await res.json());
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [api.observations.list.path] });
    },
  });
}

export function usePatchObservation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, patch }: { id: number; patch: PatchObservationInput }) => {
      const input = patchObservationInputSchema.parse(patch);
      const res = await apiRequest("PATCH", `/api/observations/${id}`, input);
      return observationRowSchema.parse(await res.json());
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [api.observations.list.path] });
    },
  });
}

export function useDeleteObservation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/observations/${id}`);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [api.observations.list.path] });
    },
  });
}
