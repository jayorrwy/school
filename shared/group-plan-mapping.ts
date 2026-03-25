import type { QuickCheckResultsResponse } from "./routes";
import type { GroupPlanGroupKey } from "./schema";

export type GroupedPupil = { id: string; firstName: string };

/**
 * Maps Quick Check results bands to Support / Core / Challenge, matching server/storage band logic.
 */
export function mapQuickCheckResultsToGroups(
  results: QuickCheckResultsResponse,
): Record<GroupPlanGroupKey, GroupedPupil[]> {
  return {
    support: results.bands.needsSupport.pupils.map((p) => ({ id: p.id, firstName: p.firstName })),
    core: results.bands.nearlyThere.pupils.map((p) => ({ id: p.id, firstName: p.firstName })),
    challenge: results.bands.secure.pupils.map((p) => ({ id: p.id, firstName: p.firstName })),
  };
}
