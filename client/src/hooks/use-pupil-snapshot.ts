import { useQuery } from "@tanstack/react-query";
import {
  api,
  buildUrl,
  pupilSnapshotResponseSchema,
  type PupilSnapshotResponse,
  type PupilSnapshotWindow,
} from "@shared/routes";

export function usePupilSnapshot(pupilId: string | undefined, window: PupilSnapshotWindow) {
  const path = pupilId ? buildUrl(api.pupils.snapshot.path, { id: pupilId }) : "";
  const qs = `?window=${window}`;
  return useQuery({
    queryKey: [path, window],
    enabled: Boolean(pupilId),
    queryFn: async (): Promise<PupilSnapshotResponse> => {
      const res = await fetch(`${path}${qs}`, { credentials: "include" });
      if (res.status === 404) throw new Error("Pupil not found");
      if (!res.ok) throw new Error("Failed to load snapshot");
      return pupilSnapshotResponseSchema.parse(await res.json());
    },
  });
}
