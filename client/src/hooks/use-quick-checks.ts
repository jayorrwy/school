import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  api,
  buildUrl,
  quickCheckResultsResponseSchema,
  type QuickCheckCreateInput,
} from "@shared/routes";
import type { Pupil } from "@shared/schema";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";

const listSchema = api.quickChecks.list.responses[200];
const detailSchema = api.quickChecks.detail.responses[200];
const createResSchema = api.quickChecks.create.responses[201];
const attemptResSchema = api.quickChecks.attempts.responses[201];

const pupilListSchema = z.array(
  z.object({
    id: z.string(),
    firstName: z.string(),
    active: z.boolean().nullable().optional(),
  }),
);

export function useQuickChecksList() {
  return useQuery({
    queryKey: [api.quickChecks.list.path],
    queryFn: async () => {
      const res = await fetch(api.quickChecks.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load quick checks");
      const data = await res.json();
      return listSchema.parse(data);
    },
  });
}

export function useQuickCheck(id: number | null) {
  return useQuery({
    queryKey: ["quick-check-detail", id],
    queryFn: async () => {
      if (id == null) throw new Error("Missing quick check");
      const url = buildUrl("/api/quick-checks/:id", { id });
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load quick check");
      return detailSchema.parse(await res.json());
    },
    enabled: id != null,
  });
}

export function useQuickCheckResults(id: number | null, enabled = true) {
  return useQuery({
    queryKey: ["quick-check-results", id],
    queryFn: async () => {
      if (id == null) throw new Error("Missing quick check");
      const url = buildUrl("/api/quick-checks/:id/results", { id });
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load results");
      const data = await res.json();
      return quickCheckResultsResponseSchema.parse(data);
    },
    enabled: id != null && enabled,
  });
}

export function usePupilsForQuickCheck() {
  return useQuery({
    queryKey: ["/api/pupils"],
    queryFn: async (): Promise<Pupil[]> => {
      const res = await fetch("/api/pupils", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load pupils");
      const data = await res.json();
      return pupilListSchema.parse(data) as Pupil[];
    },
  });
}

export function useCreateQuickCheck() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: QuickCheckCreateInput) => {
      const validated = api.quickChecks.create.input.parse(body);
      const res = await apiRequest(api.quickChecks.create.method, api.quickChecks.create.path, validated);
      return createResSchema.parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.quickChecks.list.path] });
    },
  });
}

export function useSubmitQuickCheckAttempt() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      quickCheckId,
      body,
    }: {
      quickCheckId: number;
      body: unknown;
    }) => {
      const url = buildUrl("/api/quick-checks/:id/attempts", { id: quickCheckId });
      const res = await apiRequest("POST", url, body);
      return attemptResSchema.parse(await res.json());
    },
    onSuccess: (_data, { quickCheckId }) => {
      queryClient.invalidateQueries({ queryKey: ["quick-check-results", quickCheckId] });
      queryClient.invalidateQueries({ queryKey: [api.quickChecks.list.path] });
    },
  });
}
