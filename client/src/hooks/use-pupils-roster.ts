import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, pupilRowSchema, type PupilRow } from "@shared/routes";
import {
  bulkPupilsPasteInputSchema,
  createPupilInputSchema,
  patchPupilInputSchema,
  reorderPupilsInputSchema,
} from "@shared/schema";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";

const listSchema = z.array(pupilRowSchema);

export function usePupilsRoster(all = false) {
  return useQuery({
    queryKey: [api.pupils.list.path, all ? "all" : "active"],
    queryFn: async (): Promise<PupilRow[]> => {
      const url = all ? `${api.pupils.list.path}?all=1` : api.pupils.list.path;
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load class list");
      return listSchema.parse(await res.json());
    },
  });
}

export function useCreatePupil() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: z.infer<typeof createPupilInputSchema>) => {
      const input = createPupilInputSchema.parse(body);
      const res = await apiRequest(api.pupils.create.method, api.pupils.create.path, input);
      return pupilRowSchema.parse(await res.json());
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [api.pupils.list.path] });
    },
  });
}

export function usePatchPupil() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      body,
    }: {
      id: string;
      body: z.infer<typeof patchPupilInputSchema> & { archived?: boolean };
    }) => {
      const res = await apiRequest("PATCH", `/api/pupils/${encodeURIComponent(id)}`, body);
      return pupilRowSchema.parse(await res.json());
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [api.pupils.list.path] });
    },
  });
}

export function useBulkPastePupils() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: z.infer<typeof bulkPupilsPasteInputSchema>) => {
      const input = bulkPupilsPasteInputSchema.parse(body);
      const res = await apiRequest(api.pupils.bulkPaste.method, api.pupils.bulkPaste.path, input);
      return z
        .object({ added: z.array(pupilRowSchema), skipped: z.number() })
        .parse(await res.json());
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [api.pupils.list.path] });
    },
  });
}

export function useReorderPupils() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (orderedIds: string[]) => {
      const input = reorderPupilsInputSchema.parse({ orderedIds });
      await apiRequest(api.pupils.reorder.method, api.pupils.reorder.path, input);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [api.pupils.list.path] });
    },
  });
}
