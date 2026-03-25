import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  api,
  buildUrl,
  groupPlanDetailSchema,
  groupPlanListItemSchema,
  type CreateGroupPlanBody,
} from "@shared/routes";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";

const listSchema = z.array(groupPlanListItemSchema);

export function useGroupPlansList() {
  return useQuery({
    queryKey: [api.groupPlans.list.path],
    queryFn: async () => {
      const res = await fetch(api.groupPlans.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load group plans");
      return listSchema.parse(await res.json());
    },
  });
}

export function useGroupPlanDetail(id: number | null) {
  return useQuery({
    queryKey: ["group-plan-detail", id],
    queryFn: async () => {
      if (id == null) throw new Error("Missing plan");
      const url = buildUrl(api.groupPlans.detail.path, { id });
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load plan");
      return groupPlanDetailSchema.parse(await res.json());
    },
    enabled: id != null,
  });
}

export function useCreateGroupPlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateGroupPlanBody) => {
      const input = api.groupPlans.create.input.parse(body);
      const res = await apiRequest(api.groupPlans.create.method, api.groupPlans.create.path, input);
      return groupPlanDetailSchema.parse(await res.json());
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [api.groupPlans.list.path] });
    },
  });
}

export function useUpdateGroupPlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id: number; body: CreateGroupPlanBody }) => {
      const input = api.groupPlans.patch.input.parse(body);
      const url = buildUrl(api.groupPlans.patch.path, { id });
      const res = await apiRequest(api.groupPlans.patch.method, url, input);
      return groupPlanDetailSchema.parse(await res.json());
    },
    onSuccess: (_data, { id }) => {
      qc.invalidateQueries({ queryKey: [api.groupPlans.list.path] });
      qc.invalidateQueries({ queryKey: ["group-plan-detail", id] });
    },
  });
}
