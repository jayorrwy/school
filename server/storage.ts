import {
  scores, pupils, checkins, emotionImages,
  literacyQuestions, literacySessions, literacyResponses,
  mathsScores, appStore, subwayProgress,
  type Score, type InsertScore, type Pupil, type Checkin, type InsertCheckin,
  type EmotionImage, type LiteracyQuestion, type LiteracySession, type LiteracyResponse,
  type MathsScore, type SubwayProgress,
} from "@shared/schema";
import { db } from "./db";
import { desc, eq, and, gte, lte, sql, inArray, like } from "drizzle-orm";

export interface SummaryRow {
  periodKey: string;
  emotionKey: string;
  count: number;
}

export interface CheckinWithName extends Checkin {
  firstName: string;
}

// ── Literacy types ─────────────────────────────────────────────────────────
export interface SkillTagStat {
  skillTag:    string;
  area:        string;
  level:       string;
  correct:     number;
  total:       number;
  mastery:     string;
  sureWrong:   number;
  guessCorrect: number;
  slowCount:   number;
}

export interface PupilSummary {
  pupilId:       string;
  firstName:     string;
  priorityScore: number;
  lastSeenDays:  number | null;
  areaMastery:   Record<string, string>;
  whyChips:      string[];
  hasSureWrong:  boolean;
  isGuessing:    boolean;
  isSlow:        boolean;
  isStale:       boolean;
  hasData:       boolean;
}

export interface ItemRecord {
  questionId:      string;
  prompt:          string;
  givenAnswer:     string;
  correctAnswer:   string;
  isCorrect:       boolean;
  confidence:      string | null;
  timeMs:          number | null;
  difficultyLevel: string;
  skillTag:        string;
  area:            string;
}

export interface PupilDetail extends PupilSummary {
  sessions:    LiteracySession[];
  skillStats:  SkillTagStat[];
  itemList:    ItemRecord[];
  teacherNote: string | null;
}

export interface AreaSummary {
  area:                string;
  assessed:            number;
  total:               number;
  pctSecure:           number;
  pctDeveloping:       number;
  pctNotYet:           number;
  sureWrongCount:      number;
  guessingCount:       number;
  slowCount:           number;
  supportSecurePct:    number;
  coreSecurePct:       number;
  challengeAttempted:  number;
}

export interface OverviewData {
  coverage:          Record<string, { assessed: number; total: number }>;
  areaSummaries:     AreaSummary[];
  interventionQueue: PupilSummary[];
  totalPupils:       number;
}

// ── Helpers ────────────────────────────────────────────────────────────────
function mastery(correct: number, total: number): string {
  if (total < 2) return "not_assessed";
  const pct = (correct / total) * 100;
  if (pct >= 75) return "secure";
  if (pct >= 40) return "developing";
  return "not_yet";
}

interface RespWithQ {
  isCorrect: boolean;
  confidence: string | null;
  timeMs: number | null;
  difficultyLevel: string;
  skillTag: string;
  area: string;
  impactLevel: string | null;
  misconceptionTag: string | null;
  givenAnswer: string;
  answer: string;
  prompt: string;
  questionId: string;
}

function computePriority(responses: RespWithQ[], daysSinceLast: number | null): { score: number; whyChips: string[] } {
  let score = 0;
  const chips: string[] = [];

  const hasSureWrong = responses.some((r) => !r.isCorrect && r.confidence === "sure" && r.impactLevel === "high");
  if (hasSureWrong) { score += 30; chips.push("Sure+Wrong"); }

  const highImpactCore = responses.filter((r) => r.impactLevel === "high" && r.difficultyLevel === "Core");
  if (highImpactCore.length >= 2) {
    const acc = highImpactCore.filter((r) => r.isCorrect).length / highImpactCore.length;
    if (acc < 0.5) { score += 20; if (!chips.includes("Sure+Wrong")) chips.push("Low accuracy"); }
  }

  const correctTimes = responses.filter((r) => r.isCorrect && r.timeMs).map((r) => r.timeMs!);
  if (correctTimes.length >= 3) {
    const mean = correctTimes.reduce((a, b) => a + b, 0) / correctTimes.length;
    if (mean > 8000) { score += 15; chips.push("Slow+Correct"); }
  }

  const miscTags = responses.filter((r) => r.misconceptionTag).map((r) => r.misconceptionTag!);
  const miscCounts: Record<string, number> = {};
  for (const t of miscTags) miscCounts[t] = (miscCounts[t] ?? 0) + 1;
  if (Object.values(miscCounts).some((c) => c >= 2)) { score += 15; chips.push("Misconception"); }

  const total = responses.length;
  const guessCorrect = responses.filter((r) => r.confidence === "guess" && r.isCorrect).length;
  if (total > 5 && guessCorrect / total > 0.4) { score += 10; chips.push("Guessing"); }

  if (daysSinceLast === null || daysSinceLast > 14) { score += 10; chips.push("Not assessed"); }

  // Level boosts
  const bySkillLevel: Record<string, Record<string, { correct: number; total: number }>> = {};
  for (const r of responses) {
    if (!bySkillLevel[r.skillTag]) bySkillLevel[r.skillTag] = {};
    if (!bySkillLevel[r.skillTag][r.difficultyLevel]) bySkillLevel[r.skillTag][r.difficultyLevel] = { correct: 0, total: 0 };
    bySkillLevel[r.skillTag][r.difficultyLevel].total++;
    if (r.isCorrect) bySkillLevel[r.skillTag][r.difficultyLevel].correct++;
  }
  for (const [, levels] of Object.entries(bySkillLevel)) {
    const supportM = mastery(levels.Support?.correct ?? 0, levels.Support?.total ?? 0);
    const coreM    = mastery(levels.Core?.correct ?? 0,    levels.Core?.total ?? 0);
    if (coreM === "not_yet" && responses.some((r) => r.difficultyLevel === "Core" && r.impactLevel === "high")) score += 15;
    if (supportM === "secure" && (coreM === "developing" || coreM === "not_yet")) score += 10;
  }

  return { score, whyChips: chips.slice(0, 3) };
}

export interface IStorage {
  getScores(): Promise<Score[]>;
  createScore(score: InsertScore): Promise<Score>;
  getPupils(): Promise<Pupil[]>;
  upsertPupil(pupil: { id: string; firstName: string }): Promise<void>;
  createCheckin(c: InsertCheckin): Promise<Checkin>;
  getCheckins(date: string): Promise<CheckinWithName[]>;
  getCheckinSummary(date: string): Promise<SummaryRow[]>;
  getCheckinRange(from: string, to: string): Promise<CheckinWithName[]>;
  deleteCheckin(id: string): Promise<void>;
  updateTeacherNote(id: string, teacherNote: string): Promise<void>;
  markReviewed(id: string, reviewed: boolean): Promise<void>;
  listEmotionImages(): Promise<Omit<EmotionImage, "imageData">[]>;
  getEmotionImage(emotionKey: string): Promise<EmotionImage | null>;
  upsertEmotionImage(data: { emotionKey: string; imageData: string; mimeType: string; sizeBytes: number }): Promise<void>;
  deleteEmotionImage(emotionKey: string): Promise<void>;
  // Literacy
  getLiteracyQuestions(packId: string): Promise<LiteracyQuestion[]>;
  createLiteracySession(data: { pupilId: string; packId: string; difficultyMode: string; startingLevel: string }): Promise<string>;
  completeLiteracySession(id: string, totalQuestions: number, correctCount: number): Promise<void>;
  saveLiteracyResponses(rows: Omit<LiteracyResponse, "id" | "answeredAt">[]): Promise<void>;
  updateLiteracyTeacherNote(sessionId: string, note: string): Promise<void>;
  getLiteracyOverview(from: string, to: string): Promise<OverviewData>;
  getLiteracyAllPupils(from: string, to: string): Promise<PupilSummary[]>;
  getLiteracyPupilDetail(pupilId: string, from: string, to: string): Promise<PupilDetail | null>;
  // Maths Millionaire
  getMathsScores(): Promise<Record<string, unknown>[]>;
  saveMathsScore(result: Record<string, unknown>): Promise<{ id: number }>;
  clearMathsScores(): Promise<void>;
  // App Store (generic key-value for Class Jobs etc)
  getStoreValue(key: string): Promise<unknown | null>;
  setStoreValue(key: string, value: unknown): Promise<void>;
  getStoreByPrefix(prefix: string): Promise<{ key: string; value: unknown }[]>;
}

// ── CHECKIN_FIELDS ─────────────────────────────────────────────────────────
const CHECKIN_FIELDS = {
  id: checkins.id, pupilId: checkins.pupilId, dateLocal: checkins.dateLocal,
  timeLocal: checkins.timeLocal, timestampUtc: checkins.timestampUtc,
  periodKey: checkins.periodKey, emotionKey: checkins.emotionKey,
  intensity: checkins.intensity, helpKey: checkins.helpKey,
  contextKey: checkins.contextKey, note: checkins.note,
  teacherNote: checkins.teacherNote, reviewed: checkins.reviewed,
  createdAt: checkins.createdAt,
};

export class DatabaseStorage implements IStorage {
  // ── Scores ─────────────────────────────────────────────────────────────
  async getScores(): Promise<Score[]> {
    return await db.select().from(scores).orderBy(desc(scores.createdAt)).limit(50);
  }
  async createScore(insertScore: InsertScore): Promise<Score> {
    const [score] = await db.insert(scores).values(insertScore).returning();
    return score;
  }

  // ── Pupils ─────────────────────────────────────────────────────────────
  async getPupils(): Promise<Pupil[]> {
    return await db.select().from(pupils).where(eq(pupils.active, true)).orderBy(pupils.id);
  }
  async upsertPupil(pupil: { id: string; firstName: string }): Promise<void> {
    await db.insert(pupils).values({ id: pupil.id, firstName: pupil.firstName, active: true })
      .onConflictDoUpdate({ target: pupils.id, set: { firstName: pupil.firstName } });
  }

  // ── Checkins ───────────────────────────────────────────────────────────
  async createCheckin(c: InsertCheckin): Promise<Checkin> {
    const [row] = await db.insert(checkins).values(c).returning();
    return row;
  }
  async getCheckins(date: string): Promise<CheckinWithName[]> {
    const rows = await db
      .select({ ...CHECKIN_FIELDS, firstName: pupils.firstName })
      .from(checkins).leftJoin(pupils, eq(checkins.pupilId, pupils.id))
      .where(eq(checkins.dateLocal, date)).orderBy(desc(checkins.timestampUtc));
    return rows.map((r) => ({ ...r, firstName: r.firstName ?? "Unknown" }));
  }
  async getCheckinSummary(date: string): Promise<SummaryRow[]> {
    return await db.select({
      periodKey: checkins.periodKey, emotionKey: checkins.emotionKey,
      count: sql<number>`cast(count(*) as int)`,
    }).from(checkins).where(eq(checkins.dateLocal, date))
      .groupBy(checkins.periodKey, checkins.emotionKey).orderBy(checkins.periodKey, checkins.emotionKey);
  }
  async getCheckinRange(from: string, to: string): Promise<CheckinWithName[]> {
    const rows = await db
      .select({ ...CHECKIN_FIELDS, firstName: pupils.firstName })
      .from(checkins).leftJoin(pupils, eq(checkins.pupilId, pupils.id))
      .where(and(gte(checkins.dateLocal, from), lte(checkins.dateLocal, to))).orderBy(desc(checkins.timestampUtc));
    return rows.map((r) => ({ ...r, firstName: r.firstName ?? "Unknown" }));
  }
  async deleteCheckin(id: string): Promise<void> {
    await db.delete(checkins).where(eq(checkins.id, id));
  }
  async updateTeacherNote(id: string, teacherNote: string): Promise<void> {
    await db.update(checkins).set({ teacherNote }).where(eq(checkins.id, id));
  }
  async markReviewed(id: string, reviewed: boolean): Promise<void> {
    await db.update(checkins).set({ reviewed }).where(eq(checkins.id, id));
  }

  // ── Emotion Images ─────────────────────────────────────────────────────
  async listEmotionImages(): Promise<Omit<EmotionImage, "imageData">[]> {
    return await db.select({
      emotionKey: emotionImages.emotionKey, mimeType: emotionImages.mimeType,
      sizeBytes: emotionImages.sizeBytes, updatedAt: emotionImages.updatedAt,
    }).from(emotionImages).orderBy(emotionImages.emotionKey);
  }
  async getEmotionImage(emotionKey: string): Promise<EmotionImage | null> {
    const [row] = await db.select().from(emotionImages).where(eq(emotionImages.emotionKey, emotionKey));
    return row ?? null;
  }
  async upsertEmotionImage(data: { emotionKey: string; imageData: string; mimeType: string; sizeBytes: number }): Promise<void> {
    await db.insert(emotionImages)
      .values({ emotionKey: data.emotionKey, imageData: data.imageData, mimeType: data.mimeType, sizeBytes: data.sizeBytes, updatedAt: new Date() })
      .onConflictDoUpdate({ target: emotionImages.emotionKey, set: { imageData: data.imageData, mimeType: data.mimeType, sizeBytes: data.sizeBytes, updatedAt: new Date() } });
  }
  async deleteEmotionImage(emotionKey: string): Promise<void> {
    await db.delete(emotionImages).where(eq(emotionImages.emotionKey, emotionKey));
  }

  // ── Literacy ───────────────────────────────────────────────────────────
  async getLiteracyQuestions(packId: string): Promise<LiteracyQuestion[]> {
    const skillRows = await db
      .selectDistinct({ skillTag: literacyQuestions.skillTag, area: literacyQuestions.area })
      .from(literacyQuestions).where(eq(literacyQuestions.packId, packId));

    const byArea: Record<string, string[]> = {};
    for (const r of skillRows) {
      if (!byArea[r.area]) byArea[r.area] = [];
      byArea[r.area].push(r.skillTag);
    }

    const selected: string[] = [];
    for (const tags of Object.values(byArea)) {
      const shuffled = [...tags].sort(() => Math.random() - 0.5);
      selected.push(...shuffled.slice(0, 4));
    }
    if (selected.length === 0) return [];

    const LEVEL_LIMITS: [string, number][] = [["Support", 2], ["Core", 3], ["Challenge", 2]];
    const all: LiteracyQuestion[] = [];
    for (const tag of selected) {
      for (const [level, limit] of LEVEL_LIMITS) {
        const qs = await db
          .select()
          .from(literacyQuestions)
          .where(and(
            eq(literacyQuestions.packId, packId),
            eq(literacyQuestions.skillTag, tag),
            eq(literacyQuestions.difficultyLevel, level),
          ))
          .orderBy(sql`RANDOM()`)
          .limit(limit);
        all.push(...qs);
      }
    }
    return all.sort(() => Math.random() - 0.5);
  }

  async createLiteracySession(data: { pupilId: string; packId: string; difficultyMode: string; startingLevel: string }): Promise<string> {
    const [row] = await db.insert(literacySessions).values({
      pupilId: data.pupilId, packId: data.packId,
      difficultyMode: data.difficultyMode, startingLevel: data.startingLevel,
    }).returning({ id: literacySessions.id });
    return row.id;
  }

  async completeLiteracySession(id: string, totalQuestions: number, correctCount: number): Promise<void> {
    await db.update(literacySessions)
      .set({ completedAt: new Date(), totalQuestions, correctCount })
      .where(eq(literacySessions.id, id));
  }

  async saveLiteracyResponses(rows: Omit<LiteracyResponse, "id" | "answeredAt">[]): Promise<void> {
    if (rows.length === 0) return;
    await db.insert(literacyResponses).values(rows);
  }

  async updateLiteracyTeacherNote(sessionId: string, note: string): Promise<void> {
    await db.update(literacySessions).set({ teacherNote: note }).where(eq(literacySessions.id, sessionId));
  }

  // ── Literacy Dashboard ─────────────────────────────────────────────────
  private async _getSessionsInRange(from: string, to: string) {
    return db.select().from(literacySessions)
      .where(and(
        gte(literacySessions.completedAt, new Date(from + "T00:00:00Z")),
        lte(literacySessions.completedAt, new Date(to   + "T23:59:59Z")),
      ));
  }

  private async _getResponsesWithQ(sessionIds: string[]): Promise<RespWithQ[]> {
    if (sessionIds.length === 0) return [];
    const rows = await db
      .select({
        sessionId:       literacyResponses.sessionId,
        questionId:      literacyResponses.questionId,
        pupilId:         literacyResponses.pupilId,
        isCorrect:       literacyResponses.isCorrect,
        confidence:      literacyResponses.confidence,
        timeMs:          literacyResponses.timeMs,
        difficultyLevel: literacyResponses.difficultyLevel,
        givenAnswer:     literacyResponses.givenAnswer,
        skillTag:        literacyQuestions.skillTag,
        area:            literacyQuestions.area,
        impactLevel:     literacyQuestions.impactLevel,
        misconceptionTag: literacyQuestions.misconceptionTag,
        answer:          literacyQuestions.answer,
        prompt:          literacyQuestions.prompt,
      })
      .from(literacyResponses)
      .leftJoin(literacyQuestions, eq(literacyResponses.questionId, literacyQuestions.id))
      .where(inArray(literacyResponses.sessionId, sessionIds));
    return rows as RespWithQ[];
  }

  async getLiteracyOverview(from: string, to: string): Promise<OverviewData> {
    const allPupils = await this.getPupils();
    const sessions  = await this._getSessionsInRange(from, to);
    const sessionIds = sessions.map((s) => s.id);
    const responses  = await this._getResponsesWithQ(sessionIds);

    // Group sessions by pupil
    const sessionsByPupil: Record<string, typeof sessions> = {};
    for (const s of sessions) {
      if (!s.pupilId) continue;
      if (!sessionsByPupil[s.pupilId]) sessionsByPupil[s.pupilId] = [];
      sessionsByPupil[s.pupilId].push(s);
    }

    // Build response lookup by sessionId
    const respBySession: Record<string, RespWithQ[]> = {};
    for (const r of responses) {
      if (!r.sessionId) continue;
      if (!respBySession[r.sessionId as string]) respBySession[r.sessionId as string] = [];
      respBySession[r.sessionId as string].push(r);
    }

    // Distinct areas
    const areas = Array.from(new Set(responses.map((r) => r.area).filter(Boolean)));

    // Coverage: per area, how many unique pupils have at least one session
    const coverage: Record<string, { assessed: number; total: number }> = {};
    for (const area of areas) {
      const assessedPupils = new Set<string>();
      for (const s of sessions) {
        if (!s.pupilId) continue;
        const resps = respBySession[s.id] ?? [];
        if (resps.some((r) => r.area === area)) assessedPupils.add(s.pupilId);
      }
      coverage[area] = { assessed: assessedPupils.size, total: allPupils.length };
    }

    // Area summaries
    const areaSummaries: AreaSummary[] = areas.map((area) => {
      const areaResps = responses.filter((r) => r.area === area);
      const assessedPupilIds = new Set(sessions.filter((s) => {
        const rs = respBySession[s.id] ?? [];
        return rs.some((r) => r.area === area);
      }).map((s) => s.pupilId).filter(Boolean)) as Set<string>;

      const masteries = Array.from(assessedPupilIds).map((pid) => {
        const latestSession = (sessionsByPupil[pid] ?? [])
          .filter((s) => (respBySession[s.id] ?? []).some((r) => r.area === area))
          .sort((a, b) => new Date(b.completedAt!).getTime() - new Date(a.completedAt!).getTime())[0];
        if (!latestSession) return "not_assessed";
        const rs = (respBySession[latestSession.id] ?? []).filter((r) => r.area === area);
        const c = rs.filter((r) => r.isCorrect).length;
        return mastery(c, rs.length);
      });

      const n = masteries.length || 1;
      const supportResps = areaResps.filter((r) => r.difficultyLevel === "Support");
      const coreResps    = areaResps.filter((r) => r.difficultyLevel === "Core");
      const chalResps    = areaResps.filter((r) => r.difficultyLevel === "Challenge");
      const supportSecurePct = supportResps.length ? Math.round((supportResps.filter((r) => r.isCorrect).length / supportResps.length) * 100) : 0;
      const coreSecurePct    = coreResps.length ? Math.round((coreResps.filter((r) => r.isCorrect).length / coreResps.length) * 100) : 0;

      return {
        area,
        assessed:           assessedPupilIds.size,
        total:              allPupils.length,
        pctSecure:          Math.round((masteries.filter((m) => m === "secure").length / n) * 100),
        pctDeveloping:      Math.round((masteries.filter((m) => m === "developing").length / n) * 100),
        pctNotYet:          Math.round((masteries.filter((m) => m === "not_yet").length / n) * 100),
        sureWrongCount:     areaResps.filter((r) => !r.isCorrect && r.confidence === "sure").length,
        guessingCount:      areaResps.filter((r) => r.confidence === "guess" && r.isCorrect).length,
        slowCount:          areaResps.filter((r) => r.isCorrect && (r.timeMs ?? 0) > 8000).length,
        supportSecurePct,
        coreSecurePct,
        challengeAttempted: chalResps.length,
      };
    });

    // Intervention queue
    const interventionQueue = await this.getLiteracyAllPupils(from, to);

    return { coverage, areaSummaries, interventionQueue, totalPupils: allPupils.length };
  }

  async getLiteracyAllPupils(from: string, to: string): Promise<PupilSummary[]> {
    const allPupils = await this.getPupils();
    const sessions  = await this._getSessionsInRange(from, to);
    const sessionIds = sessions.map((s) => s.id);
    const responses  = await this._getResponsesWithQ(sessionIds);

    const respBySession: Record<string, RespWithQ[]> = {};
    for (const r of responses) {
      const sid = r.sessionId as string;
      if (!sid) continue;
      if (!respBySession[sid]) respBySession[sid] = [];
      respBySession[sid].push(r);
    }

    const sessionsByPupil: Record<string, typeof sessions> = {};
    for (const s of sessions) {
      if (!s.pupilId) continue;
      if (!sessionsByPupil[s.pupilId]) sessionsByPupil[s.pupilId] = [];
      sessionsByPupil[s.pupilId].push(s);
    }

    return allPupils.map((p) => {
      const pupilSessions = sessionsByPupil[p.id] ?? [];
      const allResps: RespWithQ[] = pupilSessions.flatMap((s) => respBySession[s.id] ?? []);

      if (allResps.length === 0) {
        return {
          pupilId: p.id, firstName: p.firstName, priorityScore: 0,
          lastSeenDays: null, areaMastery: {}, whyChips: [],
          hasSureWrong: false, isGuessing: false, isSlow: false, isStale: true, hasData: false,
        };
      }

      const lastSession = pupilSessions.sort((a, b) => new Date(b.completedAt!).getTime() - new Date(a.completedAt!).getTime())[0];
      const daysSinceLast = lastSession?.completedAt
        ? Math.floor((Date.now() - new Date(lastSession.completedAt).getTime()) / 86400000)
        : null;

      const areas = Array.from(new Set(allResps.map((r) => r.area).filter(Boolean)));
      const areaMastery: Record<string, string> = {};
      for (const area of areas) {
        const rs = allResps.filter((r) => r.area === area);
        areaMastery[area] = mastery(rs.filter((r) => r.isCorrect).length, rs.length);
      }

      const { score, whyChips } = computePriority(allResps, daysSinceLast);

      return {
        pupilId: p.id, firstName: p.firstName, priorityScore: score,
        lastSeenDays: daysSinceLast, areaMastery, whyChips,
        hasSureWrong:  allResps.some((r) => !r.isCorrect && r.confidence === "sure"),
        isGuessing:    allResps.filter((r) => r.confidence === "guess" && r.isCorrect).length / allResps.length > 0.4,
        isSlow:        allResps.filter((r) => r.isCorrect && (r.timeMs ?? 0) > 8000).length >= 3,
        isStale:       daysSinceLast === null || daysSinceLast > 14,
        hasData:       true,
      };
    }).sort((a, b) => b.priorityScore - a.priorityScore);
  }

  async getLiteracyPupilDetail(pupilId: string, from: string, to: string): Promise<PupilDetail | null> {
    const [pupilRow] = await db.select().from(pupils).where(eq(pupils.id, pupilId));
    if (!pupilRow) return null;

    const sessions = await this._getSessionsInRange(from, to);
    const pupilSessions = sessions.filter((s) => s.pupilId === pupilId);
    const sessionIds = pupilSessions.map((s) => s.id);
    const responses = await this._getResponsesWithQ(sessionIds);

    if (responses.length === 0) {
      const summary = { pupilId, firstName: pupilRow.firstName, priorityScore: 0, lastSeenDays: null, areaMastery: {}, whyChips: [], hasSureWrong: false, isGuessing: false, isSlow: false, isStale: true, hasData: false };
      return { ...summary, sessions: pupilSessions, skillStats: [], itemList: [], teacherNote: null };
    }

    const lastSession = pupilSessions.sort((a, b) => new Date(b.completedAt!).getTime() - new Date(a.completedAt!).getTime())[0];
    const daysSinceLast = lastSession?.completedAt
      ? Math.floor((Date.now() - new Date(lastSession.completedAt).getTime()) / 86400000)
      : null;

    const areas = Array.from(new Set(responses.map((r) => r.area).filter(Boolean)));
    const areaMastery: Record<string, string> = {};
    for (const area of areas) {
      const rs = responses.filter((r) => r.area === area);
      areaMastery[area] = mastery(rs.filter((r) => r.isCorrect).length, rs.length);
    }

    const { score, whyChips } = computePriority(responses, daysSinceLast);

    // Skill stats per (skillTag, level)
    const skillMap: Record<string, SkillTagStat> = {};
    for (const r of responses) {
      const key = `${r.skillTag}__${r.difficultyLevel}`;
      if (!skillMap[key]) skillMap[key] = { skillTag: r.skillTag, area: r.area, level: r.difficultyLevel, correct: 0, total: 0, mastery: "not_assessed", sureWrong: 0, guessCorrect: 0, slowCount: 0 };
      skillMap[key].total++;
      if (r.isCorrect) skillMap[key].correct++;
      if (!r.isCorrect && r.confidence === "sure") skillMap[key].sureWrong++;
      if (r.confidence === "guess" && r.isCorrect) skillMap[key].guessCorrect++;
      if (r.isCorrect && (r.timeMs ?? 0) > 8000) skillMap[key].slowCount++;
    }
    const skillStats = Object.values(skillMap).map((s) => ({ ...s, mastery: mastery(s.correct, s.total) }));

    const itemList: ItemRecord[] = responses.map((r) => ({
      questionId: r.questionId, prompt: r.prompt?.slice(0, 80) ?? "",
      givenAnswer: r.givenAnswer, correctAnswer: r.answer,
      isCorrect: r.isCorrect, confidence: r.confidence, timeMs: r.timeMs,
      difficultyLevel: r.difficultyLevel, skillTag: r.skillTag, area: r.area,
    }));

    return {
      pupilId, firstName: pupilRow.firstName, priorityScore: score, lastSeenDays: daysSinceLast,
      areaMastery, whyChips,
      hasSureWrong: responses.some((r) => !r.isCorrect && r.confidence === "sure"),
      isGuessing: responses.filter((r) => r.confidence === "guess" && r.isCorrect).length / responses.length > 0.4,
      isSlow: responses.filter((r) => r.isCorrect && (r.timeMs ?? 0) > 8000).length >= 3,
      isStale: daysSinceLast === null || daysSinceLast > 14, hasData: true,
      sessions: pupilSessions.sort((a, b) => new Date(b.startedAt!).getTime() - new Date(a.startedAt!).getTime()),
      skillStats, itemList,
      teacherNote: lastSession?.teacherNote ?? null,
    };
  }

  // ── Maths Millionaire ──────────────────────────────────────────────────
  async getMathsScores(): Promise<Record<string, unknown>[]> {
    const rows = await db.select().from(mathsScores).orderBy(desc(mathsScores.playedAt));
    return rows.map((r) => r.result as Record<string, unknown>);
  }
  async saveMathsScore(result: Record<string, unknown>): Promise<{ id: number }> {
    const playerName = (result.name as string) ?? "Unknown";
    const [row] = await db.insert(mathsScores).values({ playerName, result }).returning({ id: mathsScores.id });
    return { id: row.id };
  }
  async clearMathsScores(): Promise<void> {
    await db.delete(mathsScores);
  }

  // ── App Store ──────────────────────────────────────────────────────────
  async getStoreValue(key: string): Promise<unknown | null> {
    const [row] = await db.select().from(appStore).where(eq(appStore.key, key));
    return row ? row.value : null;
  }
  async setStoreValue(key: string, value: unknown): Promise<void> {
    await db.insert(appStore)
      .values({ key, value: value as Record<string, unknown>, updatedAt: new Date() })
      .onConflictDoUpdate({ target: appStore.key, set: { value: value as Record<string, unknown>, updatedAt: new Date() } });
  }
  async getStoreByPrefix(prefix: string): Promise<{ key: string; value: unknown }[]> {
    const rows = await db.select().from(appStore).where(like(appStore.key, `${prefix}%`));
    return rows.map((r) => ({ key: r.key, value: r.value }));
  }

  // ── Subway Progress ─────────────────────────────────────────────────────
  async getSubwayProgress(pupilId: string): Promise<SubwayProgress | null> {
    const [row] = await db.select().from(subwayProgress).where(eq(subwayProgress.pupilId, pupilId));
    return row ?? null;
  }

  async getAllSubwayProgress(): Promise<SubwayProgress[]> {
    return await db.select().from(subwayProgress);
  }

  async upsertSubwayProgress(pupilId: string, data: Partial<Omit<SubwayProgress, "pupilId" | "updatedAt">>): Promise<SubwayProgress> {
    const [row] = await db
      .insert(subwayProgress)
      .values({ pupilId, ...data, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: subwayProgress.pupilId,
        set: { ...data, updatedAt: new Date() },
      })
      .returning();
    return row;
  }
}

export const storage = new DatabaseStorage();
