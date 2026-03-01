export type Gender = "boy" | "girl" | "unspecified";

export interface Pupil {
  id: string;
  firstName: string;
  gender: Gender;
  absent?: boolean;
}

export type StartWith = "auto" | "boy" | "girl";
export type UnspecifiedHandling = "balance" | "end";

export interface LineupSettings {
  mode: "alternating" | "random";
  startWith: StartWith;
  unspecifiedHandling: UnspecifiedHandling;
}

export function shuffleArray<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function bestEffortAlternate(
  presentPupils: Pupil[],
  settings: LineupSettings,
): string[] {
  const boys = shuffleArray(presentPupils.filter(p => p.gender === "boy").map(p => p.id));
  const girls = shuffleArray(presentPupils.filter(p => p.gender === "girl").map(p => p.id));
  const unspecified = shuffleArray(presentPupils.filter(p => p.gender === "unspecified").map(p => p.id));

  let startGroup: "boy" | "girl";
  if (settings.startWith === "boy") {
    startGroup = "boy";
  } else if (settings.startWith === "girl") {
    startGroup = "girl";
  } else {
    if (boys.length > girls.length) startGroup = "boy";
    else if (girls.length > boys.length) startGroup = "girl";
    else startGroup = Math.random() < 0.5 ? "boy" : "girl";
  }

  const result: string[] = [];
  let bIdx = 0;
  let gIdx = 0;
  let uIdx = 0;
  let turn: "boy" | "girl" = startGroup;

  const unspecifiedPool = [...unspecified];

  while (bIdx < boys.length || gIdx < girls.length) {
    if (turn === "boy") {
      if (bIdx < boys.length) {
        result.push(boys[bIdx++]);
      } else if (settings.unspecifiedHandling === "balance" && uIdx < unspecifiedPool.length) {
        result.push(unspecifiedPool[uIdx++]);
      } else {
        while (gIdx < girls.length) result.push(girls[gIdx++]);
        break;
      }
    } else {
      if (gIdx < girls.length) {
        result.push(girls[gIdx++]);
      } else if (settings.unspecifiedHandling === "balance" && uIdx < unspecifiedPool.length) {
        result.push(unspecifiedPool[uIdx++]);
      } else {
        while (bIdx < boys.length) result.push(boys[bIdx++]);
        break;
      }
    }
    turn = turn === "boy" ? "girl" : "boy";
  }

  if (settings.unspecifiedHandling === "end") {
    while (uIdx < unspecifiedPool.length) result.push(unspecifiedPool[uIdx++]);
  } else {
    while (uIdx < unspecifiedPool.length) result.push(unspecifiedPool[uIdx++]);
  }

  return result;
}

export function scoreCandidate(candidate: string[], history: string[][]): number {
  if (history.length === 0) return 0;
  let penalty = 0;
  const last = candidate.length - 1;
  for (const prev of history) {
    if (prev.length === 0) continue;
    if (candidate[0] && prev[0] === candidate[0]) penalty += 15;
    if (candidate[last] && prev[prev.length - 1] === candidate[last]) penalty += 10;
    const top3 = new Set(candidate.slice(0, 3));
    const prevTop3 = prev.slice(0, 3);
    const overlap = prevTop3.filter(id => top3.has(id)).length;
    penalty += overlap * 3;
  }
  return penalty;
}

export function generateLineup(
  pupils: Pupil[],
  settings: LineupSettings,
  history: string[][],
): string[] {
  const present = pupils.filter(p => !p.absent);
  if (present.length === 0) return [];

  const CANDIDATES = 20;
  let bestCandidate: string[] = [];
  let bestScore = Infinity;

  for (let i = 0; i < CANDIDATES; i++) {
    let candidate: string[];
    if (settings.mode === "random") {
      candidate = shuffleArray(present.map(p => p.id));
    } else {
      candidate = bestEffortAlternate(present, settings);
    }
    const score = scoreCandidate(candidate, history);
    if (score < bestScore) {
      bestScore = score;
      bestCandidate = candidate;
    }
  }

  return bestCandidate;
}
