import { useQuery } from "@tanstack/react-query";
import { api, pupilsDashboardResponseSchema, type PupilSnapshotWindow, type PupilsDashboardResponse } from "@shared/routes";

export function usePupilsDashboard(window: PupilSnapshotWindow) {
  const qs = `?window=${window}`;
  return useQuery({
    queryKey: [api.pupilsDashboard.get.path, window],
    queryFn: async (): Promise<PupilsDashboardResponse> => {
      const res = await fetch(`${api.pupilsDashboard.get.path}${qs}`, { credentials: "include" });
      if (!res.ok) throw new Error(`Failed to load pupils dashboard (${res.status})`);
      const json = (await res.json()) as unknown;
      return pupilsDashboardResponseSchema.parse(json);
    },
  });
}
