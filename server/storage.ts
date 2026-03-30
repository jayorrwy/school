import { randomUUID } from "node:crypto";
import {
  scores,
  pupils,
  checkins,
  emotionImages,
  appStore,
  quickChecks,
  quickCheckAttempts,
  observations,
  groupPlans,
  groupPlanGroups,
  groupPlanMembers,
  parseQuickCheckConfig,
  validateQuickCheckConfigForMode,
  quickCheckConfigQuizSchema,
  quickCheckModeEnum,
  type Score,
  type InsertScore,
  type Pupil,
  type Checkin,
  type InsertCheckin,
  type EmotionImage,
  type QuickCheck,
  type QuickCheckMode,
  type InsertQuickCheckInput,
  type QuickCheckAttempt,
  type Observation,
  type InsertObservationInput,
  type PatchObservationInput,
  type CreateGroupPlanInput,
  type GroupPlanGroupKey,
  groupPlanGroupKeyEnum,
} from "@shared/schema";
import type {
  GroupPlanDetail,
  GroupPlanListItem,
  PupilSnapshotResponse,
  PupilsDashboardResponse,
  QuickCheckResultsResponse,
} from "@shared/routes";
import { db } from "./db";
import { desc, eq, and, gte, lte, sql, like, inArray, asc, isNull, ilike } from "drizzle-orm";
import { startOfDay, startOfWeek, subDays } from "date-fns";

type ResultBand = "secure" | "nearlyThere" | "needsSupport";

function quizOutcomeBand(score: number, totalQuestions: number): ResultBand {
  if (totalQuestions <= 0) return "needsSupport";
  if (score === totalQuestions) return "secure";
  if (score === 0 || score * 2 < totalQuestions) return "needsSupport";
  return "nearlyThere";
}

function emptyBand(): { count: number; pupils: { id: string; firstName: string }[] } {
  return { count: 0, pupils: [] };
}

export interface SummaryRow {
  periodKey: string;
  emotionKey: string;
  count: number;
}

export interface CheckinWithName extends Checkin {
  firstName: string;
}

export interface IStorage {
  getScores(): Promise<Score[]>;
  createScore(score: InsertScore): Promise<Score>;
  getPupils(): Promise<Pupil[]>;
  getPupilsAllForRoster(): Promise<Pupil[]>;
  getPupilById(id: string): Promise<Pupil | null>;
  upsertPupil(pupil: { id: string; firstName: string; sortOrder?: number; gender?: string | null }): Promise<void>;
  createPupil(input: { firstName: string; gender?: string | null }): Promise<Pupil>;
  updatePupil(id: string, patch: { firstName?: string; gender?: string | null; sortOrder?: number }): Promise<Pupil | null>;
  setPupilArchived(id: string, archived: boolean): Promise<Pupil | null>;
  bulkAddPupilsFromLines(lines: string[], skipDuplicates: boolean): Promise<{ added: Pupil[]; skipped: number }>;
  reorderPupils(orderedIds: string[]): Promise<void>;

  listObservations(filters: {
    pupilId?: string;
    onlyClassNotes?: boolean;
    area?: string;
    tag?: string;
    from?: Date;
    to?: Date;
    limit?: number;
  }): Promise<(Observation & { pupilFirstName: string | null })[]>;
  createObservation(input: InsertObservationInput): Promise<Observation & { pupilFirstName: string | null }>;
  updateObservation(id: number, patch: PatchObservationInput): Promise<(Observation & { pupilFirstName: string | null }) | null>;
  deleteObservation(id: number): Promise<boolean>;
  createCheckin(c: InsertCheckin): Promise<Checkin>;
  getCheckins(date: string): Promise<CheckinWithName[]>;
  getCheckinSummary(date: string): Promise<SummaryRow[]>;
  getCheckinRange(from: string, to: string): Promise<CheckinWithName[]>;
  deleteCheckin(id: string): Promise<void>;
  updateTeacherNote(id: string, teacherNote: string): Promise<void>;
  markReviewed(id: string, reviewed: boolean): Promise<void>;
  updateFollowUpStatus(id: string, followUpStatus: string): Promise<void>;
  listEmotionImages(): Promise<Omit<EmotionImage, "imageData">[]>;
  getEmotionImage(emotionKey: string): Promise<EmotionImage | null>;
  upsertEmotionImage(data: { emotionKey: string; imageData: string; mimeType: string; sizeBytes: number }): Promise<void>;
  deleteEmotionImage(emotionKey: string): Promise<void>;
  getStoreValue(key: string): Promise<unknown | null>;
  setStoreValue(key: string, value: unknown): Promise<void>;
  getStoreByPrefix(prefix: string): Promise<{ key: string; value: unknown }[]>;

  createQuickCheck(input: InsertQuickCheckInput): Promise<QuickCheck>;
  listQuickChecks(limit?: number): Promise<QuickCheck[]>;
  listQuickChecksWithActivity(limit?: number): Promise<
    Array<
      Pick<QuickCheck, "id" | "title" | "area" | "mode" | "createdAt"> & {
        lastAttemptAt: Date | null;
      }
    >
  >;
  getQuickCheck(id: number): Promise<QuickCheck | null>;
  upsertQuickCheckAttempt(args: {
    quickCheckId: number;
    pupilId: string;
    responseJson: Record<string, unknown>;
    judgement: string | null;
    score: number | null;
  }): Promise<QuickCheckAttempt>;
  getQuickCheckResults(quickCheckId: number): Promise<QuickCheckResultsResponse | null>;

  listGroupPlans(limit?: number): Promise<GroupPlanListItem[]>;
  getGroupPlan(id: number): Promise<GroupPlanDetail | null>;
  createGroupPlan(input: CreateGroupPlanInput): Promise<GroupPlanDetail>;
  updateGroupPlan(id: number, input: CreateGroupPlanInput): Promise<GroupPlanDetail | null>;

  getPupilSnapshot(
    pupilId: string,
    window: "today" | "week" | "recent",
  ): Promise<PupilSnapshotResponse | null>;

  getPupilsDashboard(window: "today" | "week" | "recent"): Promise<PupilsDashboardResponse>;
}

function snapshotWindowStart(window: "today" | "week" | "recent", now: Date): Date {
  switch (window) {
    case "today":
      return startOfDay(now);
    case "week":
      return startOfWeek(now, { weekStartsOn: 1 });
    case "recent":
      return startOfDay(subDays(now, 29));
    default:
      return startOfWeek(now, { weekStartsOn: 1 });
  }
}

function quizTotalFromConfig(mode: string, configJson: unknown): number | null {
  if (mode !== "quiz") return null;
  const parsed = quickCheckConfigQuizSchema.safeParse(configJson);
  return parsed.success ? parsed.data.questions.length : null;
}

function attemptOutcomeBandForRow(args: {
  mode: QuickCheckMode;
  responseJson: Record<string, unknown> | null;
  judgement: string | null;
  score: number | null;
  configJson: unknown;
}): ResultBand {
  if (args.mode === "traffic_light") {
    const col = (args.responseJson as { colour?: string } | null)?.colour;
    if (col === "green") return "secure";
    if (col === "amber") return "nearlyThere";
    return "needsSupport";
  }
  if (args.mode === "teacher_judgement") {
    const j = args.judgement;
    if (j === "secure") return "secure";
    if (j === "developing") return "nearlyThere";
    return "needsSupport";
  }
  const parsed = quickCheckConfigQuizSchema.safeParse(args.configJson);
  const n = parsed.success ? parsed.data.questions.length : 0;
  if (n <= 0) return "needsSupport";
  return quizOutcomeBand(args.score ?? 0, n);
}

function quickCheckDashboardLabel(args: {
  mode: QuickCheckMode;
  responseJson: Record<string, unknown> | null;
  judgement: string | null;
  score: number | null;
  quizTotal: number | null;
}): string {
  const responseJson = args.responseJson ?? {};
  if (args.mode === "traffic_light") {
    const c = (responseJson as { colour?: string }).colour;
    if (c === "green") return "I can do this";
    if (c === "amber") return "Nearly there";
    if (c === "red") return "I need help";
    return "Recorded";
  }
  if (args.mode === "quiz" && args.quizTotal != null && args.score != null) {
    return `${args.score} / ${args.quizTotal}`;
  }
  if (args.mode === "teacher_judgement") {
    if (args.judgement === "secure") return "Secure";
    if (args.judgement === "developing") return "Developing";
    if (args.judgement === "needs_support") return "Needs support";
  }
  return "Recorded";
}

function ymdUtc(d: Date | string): string {
  const x = d instanceof Date ? d : new Date(d);
  return x.toISOString().slice(0, 10);
}

const CHECKIN_FIELDS = {
  id: checkins.id,
  pupilId: checkins.pupilId,
  dateLocal: checkins.dateLocal,
  timeLocal: checkins.timeLocal,
  timestampUtc: checkins.timestampUtc,
  periodKey: checkins.periodKey,
  emotionKey: checkins.emotionKey,
  intensity: checkins.intensity,
  helpKey: checkins.helpKey,
  contextKey: checkins.contextKey,
  note: checkins.note,
  teacherNote: checkins.teacherNote,
  reviewed: checkins.reviewed,
  followUpStatus: checkins.followUpStatus,
  createdAt: checkins.createdAt,
};

export class DatabaseStorage implements IStorage {
  async getScores(): Promise<Score[]> {
    return await db.select().from(scores).orderBy(desc(scores.createdAt)).limit(50);
  }

  async createScore(insertScore: InsertScore): Promise<Score> {
    const [score] = await db.insert(scores).values(insertScore).returning();
    return score;
  }

  async getPupils(): Promise<Pupil[]> {
    return await db
      .select()
      .from(pupils)
      .where(eq(pupils.active, true))
      .orderBy(asc(pupils.sortOrder), asc(pupils.firstName));
  }

  async getPupilsAllForRoster(): Promise<Pupil[]> {
    return await db
      .select()
      .from(pupils)
      .orderBy(desc(pupils.active), asc(pupils.sortOrder), asc(pupils.firstName));
  }

  async getPupilById(id: string): Promise<Pupil | null> {
    const [row] = await db.select().from(pupils).where(eq(pupils.id, id));
    return row ?? null;
  }

  async upsertPupil(pupil: {
    id: string;
    firstName: string;
    sortOrder?: number;
    gender?: string | null;
  }): Promise<void> {
    await db
      .insert(pupils)
      .values({
        id: pupil.id,
        firstName: pupil.firstName,
        active: true,
        sortOrder: pupil.sortOrder ?? 0,
        gender: pupil.gender ?? null,
        archivedAt: null,
      })
      .onConflictDoUpdate({
        target: pupils.id,
        set: {
          firstName: pupil.firstName,
          active: true,
          archivedAt: null,
          ...(pupil.sortOrder !== undefined ? { sortOrder: pupil.sortOrder } : {}),
          ...(pupil.gender !== undefined ? { gender: pupil.gender } : {}),
        },
      });
  }

  async createPupil(input: { firstName: string; gender?: string | null }): Promise<Pupil> {
    const [maxRow] = await db
      .select({ m: sql<number>`coalesce(max(${pupils.sortOrder}), 0)` })
      .from(pupils)
      .where(eq(pupils.active, true));
    const next = (maxRow?.m ?? 0) + 10;
    const id = `p_${randomUUID().replace(/-/g, "").slice(0, 12)}`;
    const [row] = await db
      .insert(pupils)
      .values({
        id,
        firstName: input.firstName.trim(),
        active: true,
        sortOrder: next,
        gender: input.gender ?? null,
      })
      .returning();
    return row;
  }

  async updatePupil(
    id: string,
    patch: { firstName?: string; gender?: string | null; sortOrder?: number },
  ): Promise<Pupil | null> {
    const existing = await this.getPupilById(id);
    if (!existing) return null;
    const set: Partial<typeof pupils.$inferInsert> = {};
    if (patch.firstName !== undefined) set.firstName = patch.firstName.trim();
    if (patch.gender !== undefined) set.gender = patch.gender;
    if (patch.sortOrder !== undefined) set.sortOrder = patch.sortOrder;
    if (Object.keys(set).length === 0) return existing;
    const [row] = await db.update(pupils).set(set).where(eq(pupils.id, id)).returning();
    return row ?? null;
  }

  async setPupilArchived(id: string, archived: boolean): Promise<Pupil | null> {
    const existing = await this.getPupilById(id);
    if (!existing) return null;
    const [row] = await db
      .update(pupils)
      .set({
        active: !archived,
        archivedAt: archived ? new Date() : null,
      })
      .where(eq(pupils.id, id))
      .returning();
    return row ?? null;
  }

  async bulkAddPupilsFromLines(
    lines: string[],
    skipDuplicates: boolean,
  ): Promise<{ added: Pupil[]; skipped: number }> {
    const trimmed = lines.map((l) => l.trim()).filter(Boolean);
    let skipped = 0;
    const [maxRow] = await db
      .select({ m: sql<number>`coalesce(max(${pupils.sortOrder}), 0)` })
      .from(pupils)
      .where(eq(pupils.active, true));
    let next = maxRow?.m ?? 0;
    const added: Pupil[] = [];
    const activeRows = await db.select({ firstName: pupils.firstName }).from(pupils).where(eq(pupils.active, true));
    const lower = new Set(activeRows.map((p) => p.firstName.toLowerCase()));
    for (const name of trimmed) {
      if (skipDuplicates && lower.has(name.toLowerCase())) {
        skipped++;
        continue;
      }
      next += 10;
      const id = `p_${randomUUID().replace(/-/g, "").slice(0, 12)}`;
      const [row] = await db
        .insert(pupils)
        .values({
          id,
          firstName: name,
          active: true,
          sortOrder: next,
          gender: null,
        })
        .returning();
      added.push(row);
      lower.add(name.toLowerCase());
    }
    return { added, skipped };
  }

  async reorderPupils(orderedIds: string[]): Promise<void> {
    for (let i = 0; i < orderedIds.length; i++) {
      await db
        .update(pupils)
        .set({ sortOrder: (i + 1) * 10 })
        .where(eq(pupils.id, orderedIds[i]!));
    }
  }

  async listObservations(filters: {
    pupilId?: string;
    onlyClassNotes?: boolean;
    area?: string;
    tag?: string;
    from?: Date;
    to?: Date;
    limit?: number;
  }): Promise<(Observation & { pupilFirstName: string | null })[]> {
    const conds = [];
    if (filters.onlyClassNotes) conds.push(isNull(observations.pupilId));
    else if (filters.pupilId) conds.push(eq(observations.pupilId, filters.pupilId));
    if (filters.area) conds.push(eq(observations.area, filters.area));
    if (filters.tag) conds.push(ilike(observations.tag, `%${filters.tag}%`));
    if (filters.from) conds.push(gte(observations.createdAt, filters.from));
    if (filters.to) conds.push(lte(observations.createdAt, filters.to));
    const whereClause = conds.length ? and(...conds) : undefined;
    const lim = Math.min(filters.limit ?? 200, 500);
    const rows = await db
      .select({
        id: observations.id,
        pupilId: observations.pupilId,
        area: observations.area,
        tag: observations.tag,
        note: observations.note,
        sourceRoute: observations.sourceRoute,
        followUp: observations.followUp,
        createdAt: observations.createdAt,
        updatedAt: observations.updatedAt,
        noteType: observations.noteType,
        status: observations.status,
        scope: observations.scope,
        linkedPupilIds: observations.linkedPupilIds,
        followUpDueAt: observations.followUpDueAt,
        followUpOwner: observations.followUpOwner,
        followUpOutcome: observations.followUpOutcome,
        escalatedAt: observations.escalatedAt,
        pupilFirstName: pupils.firstName,
      })
      .from(observations)
      .leftJoin(pupils, eq(observations.pupilId, pupils.id))
      .where(whereClause)
      .orderBy(desc(observations.createdAt))
      .limit(lim);
    return rows;
  }

  async createObservation(
    input: InsertObservationInput,
  ): Promise<Observation & { pupilFirstName: string | null }> {
    const pupilId = input.pupilId?.trim() || null;
    const [row] = await db
      .insert(observations)
      .values({
        pupilId,
        area: input.area.trim(),
        tag: input.tag?.trim() || null,
        note: input.note.trim(),
        sourceRoute: input.sourceRoute?.trim() || null,
        followUp: input.followUp ?? false,
        updatedAt: new Date(),
      })
      .returning();
    let pupilFirstName: string | null = null;
    if (pupilId) {
      const p = await this.getPupilById(pupilId);
      pupilFirstName = p?.firstName ?? null;
    }
    return { ...row, pupilFirstName };
  }

  async updateObservation(
    id: number,
    patch: PatchObservationInput,
  ): Promise<(Observation & { pupilFirstName: string | null }) | null> {
    const [existing] = await db.select().from(observations).where(eq(observations.id, id));
    if (!existing) return null;
    const next: Partial<typeof observations.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (patch.pupilId !== undefined) next.pupilId = patch.pupilId?.trim() || null;
    if (patch.area !== undefined) next.area = patch.area.trim();
    if (patch.tag !== undefined) next.tag = patch.tag?.trim() || null;
    if (patch.note !== undefined) next.note = patch.note.trim();
    if (patch.sourceRoute !== undefined) next.sourceRoute = patch.sourceRoute?.trim() || null;
    if (patch.followUp !== undefined) next.followUp = patch.followUp;
    const [row] = await db.update(observations).set(next).where(eq(observations.id, id)).returning();
    if (!row) return null;
    let pupilFirstName: string | null = null;
    if (row.pupilId) {
      const p = await this.getPupilById(row.pupilId);
      pupilFirstName = p?.firstName ?? null;
    }
    return { ...row, pupilFirstName };
  }

  async deleteObservation(id: number): Promise<boolean> {
    const r = await db.delete(observations).where(eq(observations.id, id)).returning({ id: observations.id });
    return r.length > 0;
  }

  async createCheckin(c: InsertCheckin): Promise<Checkin> {
    const [row] = await db.insert(checkins).values(c).returning();
    return row;
  }

  async getCheckins(date: string): Promise<CheckinWithName[]> {
    const rows = await db
      .select({ ...CHECKIN_FIELDS, firstName: pupils.firstName })
      .from(checkins)
      .leftJoin(pupils, eq(checkins.pupilId, pupils.id))
      .where(eq(checkins.dateLocal, date))
      .orderBy(desc(checkins.timestampUtc));
    return rows.map((r) => ({ ...r, firstName: r.firstName ?? "Unknown" }));
  }

  async getCheckinSummary(date: string): Promise<SummaryRow[]> {
    return await db.select({
      periodKey: checkins.periodKey,
      emotionKey: checkins.emotionKey,
      count: sql<number>`cast(count(*) as int)`,
    }).from(checkins)
      .where(eq(checkins.dateLocal, date))
      .groupBy(checkins.periodKey, checkins.emotionKey)
      .orderBy(checkins.periodKey, checkins.emotionKey);
  }

  async getCheckinRange(from: string, to: string): Promise<CheckinWithName[]> {
    const rows = await db
      .select({ ...CHECKIN_FIELDS, firstName: pupils.firstName })
      .from(checkins)
      .leftJoin(pupils, eq(checkins.pupilId, pupils.id))
      .where(and(gte(checkins.dateLocal, from), lte(checkins.dateLocal, to)))
      .orderBy(desc(checkins.timestampUtc));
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

  async updateFollowUpStatus(id: string, followUpStatus: string): Promise<void> {
    await db.update(checkins).set({ followUpStatus }).where(eq(checkins.id, id));
  }

  async listEmotionImages(): Promise<Omit<EmotionImage, "imageData">[]> {
    return await db.select({
      emotionKey: emotionImages.emotionKey,
      mimeType: emotionImages.mimeType,
      sizeBytes: emotionImages.sizeBytes,
      updatedAt: emotionImages.updatedAt,
    }).from(emotionImages).orderBy(emotionImages.emotionKey);
  }

  async getEmotionImage(emotionKey: string): Promise<EmotionImage | null> {
    const [row] = await db.select().from(emotionImages).where(eq(emotionImages.emotionKey, emotionKey));
    return row ?? null;
  }

  async upsertEmotionImage(data: { emotionKey: string; imageData: string; mimeType: string; sizeBytes: number }): Promise<void> {
    await db.insert(emotionImages)
      .values({
        emotionKey: data.emotionKey,
        imageData: data.imageData,
        mimeType: data.mimeType,
        sizeBytes: data.sizeBytes,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: emotionImages.emotionKey,
        set: {
          imageData: data.imageData,
          mimeType: data.mimeType,
          sizeBytes: data.sizeBytes,
          updatedAt: new Date(),
        },
      });
  }

  async deleteEmotionImage(emotionKey: string): Promise<void> {
    await db.delete(emotionImages).where(eq(emotionImages.emotionKey, emotionKey));
  }

  async getStoreValue(key: string): Promise<unknown | null> {
    const [row] = await db.select().from(appStore).where(eq(appStore.key, key));
    return row ? row.value : null;
  }

  async setStoreValue(key: string, value: unknown): Promise<void> {
    await db.insert(appStore)
      .values({ key, value: value as Record<string, unknown>, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: appStore.key,
        set: { value: value as Record<string, unknown>, updatedAt: new Date() },
      });
  }

  async getStoreByPrefix(prefix: string): Promise<{ key: string; value: unknown }[]> {
    const rows = await db.select().from(appStore).where(like(appStore.key, `${prefix}%`));
    return rows.map((r) => ({ key: r.key, value: r.value }));
  }

  async createQuickCheck(input: InsertQuickCheckInput): Promise<QuickCheck> {
    validateQuickCheckConfigForMode(input.mode, input.configJson);
    const [row] = await db
      .insert(quickChecks)
      .values({
        title: input.title,
        area: input.area,
        mode: input.mode,
        configJson: input.configJson as Record<string, unknown>,
      })
      .returning();
    return row;
  }

  async listQuickChecks(limit = 80): Promise<QuickCheck[]> {
    return await db.select().from(quickChecks).orderBy(desc(quickChecks.createdAt)).limit(limit);
  }

  async listQuickChecksWithActivity(limit = 80) {
    const checks = await this.listQuickChecks(limit);
    if (checks.length === 0) return [];
    const ids = checks.map((c) => c.id);
    const activityRows = await db
      .select({
        quickCheckId: quickCheckAttempts.quickCheckId,
        lastAt: sql<Date | null>`max(${quickCheckAttempts.createdAt})`,
      })
      .from(quickCheckAttempts)
      .where(inArray(quickCheckAttempts.quickCheckId, ids))
      .groupBy(quickCheckAttempts.quickCheckId);
    const lastById = new Map(activityRows.map((r) => [r.quickCheckId, r.lastAt]));
    return checks.map((c) => ({
      id: c.id,
      title: c.title,
      area: c.area,
      mode: c.mode,
      createdAt: c.createdAt,
      lastAttemptAt: lastById.get(c.id) ?? null,
    }));
  }

  async getQuickCheck(id: number): Promise<QuickCheck | null> {
    const [row] = await db.select().from(quickChecks).where(eq(quickChecks.id, id));
    return row ?? null;
  }

  async upsertQuickCheckAttempt(args: {
    quickCheckId: number;
    pupilId: string;
    responseJson: Record<string, unknown>;
    judgement: string | null;
    score: number | null;
  }): Promise<QuickCheckAttempt> {
    const [row] = await db
      .insert(quickCheckAttempts)
      .values({
        quickCheckId: args.quickCheckId,
        pupilId: args.pupilId,
        responseJson: args.responseJson,
        judgement: args.judgement,
        score: args.score,
      })
      .onConflictDoUpdate({
        target: [quickCheckAttempts.quickCheckId, quickCheckAttempts.pupilId],
        set: {
          responseJson: args.responseJson,
          judgement: args.judgement,
          score: args.score,
          createdAt: new Date(),
        },
      })
      .returning();
    return row;
  }

  async getQuickCheckResults(quickCheckId: number): Promise<QuickCheckResultsResponse | null> {
    const check = await this.getQuickCheck(quickCheckId);
    if (!check) return null;

    const mode = check.mode as QuickCheckMode;
    validateQuickCheckConfigForMode(mode, check.configJson);

    const rows = await db
      .select({
        pupilId: quickCheckAttempts.pupilId,
        responseJson: quickCheckAttempts.responseJson,
        judgement: quickCheckAttempts.judgement,
        score: quickCheckAttempts.score,
        firstName: pupils.firstName,
        attemptAt: quickCheckAttempts.createdAt,
      })
      .from(quickCheckAttempts)
      .leftJoin(pupils, eq(quickCheckAttempts.pupilId, pupils.id))
      .where(eq(quickCheckAttempts.quickCheckId, quickCheckId));

    let lastResponseAt: string | null = null;
    const bumpLast = (d: Date | string | null | undefined) => {
      if (d == null) return;
      const iso = d instanceof Date ? d.toISOString() : new Date(d as string).toISOString();
      if (!lastResponseAt || iso > lastResponseAt) lastResponseAt = iso;
    };

    const bands: QuickCheckResultsResponse["bands"] = {
      secure: emptyBand(),
      nearlyThere: emptyBand(),
      needsSupport: emptyBand(),
    };

    const pushPupil = (band: ResultBand, id: string, firstName: string) => {
      const b = bands[band];
      if (!b.pupils.some((p) => p.id === id)) {
        b.pupils.push({ id, firstName: firstName || "Unknown" });
        b.count = b.pupils.length;
      }
    };

    for (const row of rows) {
      bumpLast(row.attemptAt);
      if (!row.pupilId) continue;
      const name = row.firstName ?? "Unknown";
      let band: ResultBand;

      if (mode === "traffic_light") {
        const col = (row.responseJson as { colour?: string }).colour;
        if (col === "green") band = "secure";
        else if (col === "amber") band = "nearlyThere";
        else band = "needsSupport";
      } else if (mode === "teacher_judgement") {
        const j = row.judgement;
        if (j === "secure") band = "secure";
        else if (j === "developing") band = "nearlyThere";
        else band = "needsSupport";
      } else {
        const quizCfg = parseQuickCheckConfig("quiz", check.configJson);
        const n = quizCfg.questions.length;
        const sc = row.score ?? 0;
        band = quizOutcomeBand(sc, n);
      }

      pushPupil(band, row.pupilId, name);
    }

    return {
      quickCheckId,
      mode,
      title: check.title,
      area: check.area,
      attemptCount: rows.filter((r) => r.pupilId).length,
      lastResponseAt,
      bands,
    };
  }

  async listGroupPlans(limit = 20): Promise<GroupPlanListItem[]> {
    const plans = await db.select().from(groupPlans).orderBy(desc(groupPlans.updatedAt)).limit(limit);
    if (plans.length === 0) return [];

    const planIds = plans.map((p) => p.id);
    const perGroup = await db
      .select({
        planId: groupPlanGroups.planId,
        n: sql<number>`cast(count(${groupPlanMembers.id}) as int)`,
      })
      .from(groupPlanGroups)
      .leftJoin(groupPlanMembers, eq(groupPlanMembers.planGroupId, groupPlanGroups.id))
      .where(inArray(groupPlanGroups.planId, planIds))
      .groupBy(groupPlanGroups.planId, groupPlanGroups.id);

    const totals = new Map<number, number>();
    for (const row of perGroup) {
      totals.set(row.planId, (totals.get(row.planId) ?? 0) + row.n);
    }

    return plans.map((p) => ({
      id: p.id,
      title: p.title,
      area: p.area,
      sourceQuickCheckId: p.sourceQuickCheckId,
      updatedAt: p.updatedAt!,
      memberCount: totals.get(p.id) ?? 0,
    }));
  }

  async getGroupPlan(id: number): Promise<GroupPlanDetail | null> {
    const [plan] = await db.select().from(groupPlans).where(eq(groupPlans.id, id));
    if (!plan) return null;

    const groups = await db
      .select()
      .from(groupPlanGroups)
      .where(eq(groupPlanGroups.planId, id))
      .orderBy(asc(groupPlanGroups.sortOrder));

    const groupIds = groups.map((g) => g.id);
    let memberRows: { m: (typeof groupPlanMembers)["$inferSelect"]; firstName: string }[] = [];
    if (groupIds.length > 0) {
      memberRows = await db
        .select({
          m: groupPlanMembers,
          firstName: pupils.firstName,
        })
        .from(groupPlanMembers)
        .innerJoin(pupils, eq(groupPlanMembers.pupilId, pupils.id))
        .where(inArray(groupPlanMembers.planGroupId, groupIds))
        .orderBy(asc(groupPlanMembers.planGroupId), asc(groupPlanMembers.sortOrder));
    }

    const byGroup = new Map<number, typeof memberRows>();
    for (const r of memberRows) {
      const gid = r.m.planGroupId;
      const list = byGroup.get(gid) ?? [];
      list.push(r);
      byGroup.set(gid, list);
    }

    return {
      id: plan.id,
      title: plan.title,
      sourceQuickCheckId: plan.sourceQuickCheckId,
      area: plan.area,
      note: plan.note,
      createdAt: plan.createdAt!,
      updatedAt: plan.updatedAt!,
      groups: groups.map((g) => ({
        id: g.id,
        planId: g.planId,
        groupKey: g.groupKey as GroupPlanDetail["groups"][number]["groupKey"],
        groupLabel: g.groupLabel,
        activityText: g.activityText,
        sortOrder: g.sortOrder,
        members: (byGroup.get(g.id) ?? []).map((r) => ({
          id: r.m.id,
          planGroupId: r.m.planGroupId,
          pupilId: r.m.pupilId,
          sortOrder: r.m.sortOrder,
          firstName: r.firstName,
        })),
      })),
    };
  }

  private async assertPupilsExist(pupilIds: string[]): Promise<void> {
    if (pupilIds.length === 0) return;
    const unique = Array.from(new Set(pupilIds));
    const rows = await db.select({ id: pupils.id }).from(pupils).where(inArray(pupils.id, unique));
    if (rows.length !== unique.length) {
      throw new Error("One or more pupils are not on the roster.");
    }
  }

  async createGroupPlan(input: CreateGroupPlanInput): Promise<GroupPlanDetail> {
    const allPupilIds = input.groups.flatMap((g) => g.members.map((m) => m.pupilId));
    await this.assertPupilsExist(allPupilIds);

    const now = new Date();
    const newPlanId = await db.transaction(async (tx) => {
      const [plan] = await tx
        .insert(groupPlans)
        .values({
          title: input.title,
          sourceQuickCheckId: input.sourceQuickCheckId ?? null,
          area: input.area ?? null,
          note: input.note ?? null,
          createdAt: now,
          updatedAt: now,
        })
        .returning();

      const labelDefault = (key: string) =>
        key === "support" ? "Support" : key === "core" ? "Core" : "Challenge";

      const sortedGroups = [...input.groups].sort((a, b) => a.sortOrder - b.sortOrder);
      for (const g of sortedGroups) {
        const [grp] = await tx
          .insert(groupPlanGroups)
          .values({
            planId: plan.id,
            groupKey: g.groupKey,
            groupLabel: g.groupLabel?.trim() || labelDefault(g.groupKey),
            activityText: g.activityText ?? null,
            sortOrder: g.sortOrder,
          })
          .returning();

        const mems = [...g.members].sort((a, b) => a.sortOrder - b.sortOrder);
        for (let i = 0; i < mems.length; i++) {
          const m = mems[i];
          await tx.insert(groupPlanMembers).values({
            planGroupId: grp.id,
            pupilId: m.pupilId,
            sortOrder: m.sortOrder ?? i,
          });
        }
      }
      return plan.id;
    });

    const detail = await this.getGroupPlan(newPlanId);
    if (!detail) throw new Error("Failed to load new group plan");
    return detail;
  }

  async updateGroupPlan(id: number, input: CreateGroupPlanInput): Promise<GroupPlanDetail | null> {
    const existing = await this.getGroupPlan(id);
    if (!existing) return null;

    const allPupilIds = input.groups.flatMap((g) => g.members.map((m) => m.pupilId));
    await this.assertPupilsExist(allPupilIds);

    const now = new Date();
    await db.transaction(async (tx) => {
      const groupIds = await tx
        .select({ id: groupPlanGroups.id })
        .from(groupPlanGroups)
        .where(eq(groupPlanGroups.planId, id));
      const gids = groupIds.map((r) => r.id);
      if (gids.length > 0) {
        await tx.delete(groupPlanMembers).where(inArray(groupPlanMembers.planGroupId, gids));
      }
      await tx.delete(groupPlanGroups).where(eq(groupPlanGroups.planId, id));

      await tx
        .update(groupPlans)
        .set({
          title: input.title,
          sourceQuickCheckId: input.sourceQuickCheckId ?? null,
          area: input.area ?? null,
          note: input.note ?? null,
          updatedAt: now,
        })
        .where(eq(groupPlans.id, id));

      const labelDefault = (key: string) =>
        key === "support" ? "Support" : key === "core" ? "Core" : "Challenge";
      const sortedGroups = [...input.groups].sort((a, b) => a.sortOrder - b.sortOrder);
      for (const g of sortedGroups) {
        const [grp] = await tx
          .insert(groupPlanGroups)
          .values({
            planId: id,
            groupKey: g.groupKey,
            groupLabel: g.groupLabel?.trim() || labelDefault(g.groupKey),
            activityText: g.activityText ?? null,
            sortOrder: g.sortOrder,
          })
          .returning();

        const mems = [...g.members].sort((a, b) => a.sortOrder - b.sortOrder);
        for (let i = 0; i < mems.length; i++) {
          const m = mems[i];
          await tx.insert(groupPlanMembers).values({
            planGroupId: grp.id,
            pupilId: m.pupilId,
            sortOrder: m.sortOrder ?? i,
          });
        }
      }
    });

    return this.getGroupPlan(id);
  }

  private async getHubPupilDisplayMeta(): Promise<{ yearGroup: string | null; academicYear: string | null }> {
    const raw = await this.getStoreValue("hub_settings");
    if (!raw || typeof raw !== "object") return { yearGroup: null, academicYear: null };
    const o = raw as { classYear?: unknown; academicYear?: unknown };
    const yearGroup =
      typeof o.classYear === "string" && o.classYear.trim().length > 0 ? o.classYear.trim() : null;
    const academicYear =
      typeof o.academicYear === "string" && o.academicYear.trim().length > 0 ? o.academicYear.trim() : null;
    return { yearGroup, academicYear };
  }

  async getPupilSnapshot(
    pupilId: string,
    window: "today" | "week" | "recent",
  ): Promise<PupilSnapshotResponse | null> {
    const pupil = await this.getPupilById(pupilId);
    if (!pupil) return null;

    const now = new Date();
    const from = snapshotWindowStart(window, now);
    const { yearGroup, academicYear } = await this.getHubPupilDisplayMeta();

    const rawObservations = await this.listObservations({
      pupilId,
      from,
      to: now,
      limit: 100,
    });
    const recentObservations = rawObservations.map((o) => ({
      ...o,
      createdAt: o.createdAt ?? new Date(),
      updatedAt: o.updatedAt ?? o.createdAt ?? new Date(),
    }));

    const qcRows = await db
      .select({
        id: quickCheckAttempts.id,
        quickCheckId: quickCheckAttempts.quickCheckId,
        title: quickChecks.title,
        area: quickChecks.area,
        mode: quickChecks.mode,
        configJson: quickChecks.configJson,
        createdAt: quickCheckAttempts.createdAt,
        responseJson: quickCheckAttempts.responseJson,
        judgement: quickCheckAttempts.judgement,
        score: quickCheckAttempts.score,
      })
      .from(quickCheckAttempts)
      .innerJoin(quickChecks, eq(quickCheckAttempts.quickCheckId, quickChecks.id))
      .where(
        and(
          eq(quickCheckAttempts.pupilId, pupilId),
          gte(quickCheckAttempts.createdAt, from),
          lte(quickCheckAttempts.createdAt, now),
        ),
      )
      .orderBy(desc(quickCheckAttempts.createdAt));

    const recentQuickCheckAttempts: PupilSnapshotResponse["recentQuickCheckAttempts"] = qcRows
      .map((r) => {
        const modeParsed = quickCheckModeEnum.safeParse(r.mode);
        if (!modeParsed.success) return null;
        const mode = modeParsed.data;
        return {
          id: r.id,
          quickCheckId: r.quickCheckId,
          title: r.title,
          area: r.area,
          mode,
          createdAt: r.createdAt!,
          responseJson: r.responseJson ?? {},
          judgement: r.judgement,
          score: r.score,
          quizTotalQuestions: quizTotalFromConfig(r.mode, r.configJson),
        };
      })
      .filter((x): x is NonNullable<typeof x> => x != null);

    const checkinRows = await db
      .select(CHECKIN_FIELDS)
      .from(checkins)
      .where(
        and(eq(checkins.pupilId, pupilId), gte(checkins.timestampUtc, from), lte(checkins.timestampUtc, now)),
      )
      .orderBy(desc(checkins.timestampUtc));

    const recentCheckins: PupilSnapshotResponse["recentCheckins"] = checkinRows.map((c) => ({
      id: c.id,
      dateLocal: c.dateLocal,
      timeLocal: c.timeLocal,
      timestampUtc: c.timestampUtc,
      emotionKey: c.emotionKey,
      note: c.note,
      teacherNote: c.teacherNote,
    }));

    const gmRows = await db
      .select({
        planId: groupPlans.id,
        planTitle: groupPlans.title,
        planUpdatedAt: groupPlans.updatedAt,
        groupKey: groupPlanGroups.groupKey,
        groupLabel: groupPlanGroups.groupLabel,
        activityText: groupPlanGroups.activityText,
      })
      .from(groupPlanMembers)
      .innerJoin(groupPlanGroups, eq(groupPlanMembers.planGroupId, groupPlanGroups.id))
      .innerJoin(groupPlans, eq(groupPlanGroups.planId, groupPlans.id))
      .where(
        and(eq(groupPlanMembers.pupilId, pupilId), gte(groupPlans.updatedAt, from), lte(groupPlans.updatedAt, now)),
      )
      .orderBy(desc(groupPlans.updatedAt));

    const recentGroupMemberships: PupilSnapshotResponse["recentGroupMemberships"] = gmRows
      .map((r) => {
        const keyParsed = groupPlanGroupKeyEnum.safeParse(r.groupKey);
        if (!keyParsed.success) return null;
        return {
          planId: r.planId,
          planTitle: r.planTitle,
          planUpdatedAt: r.planUpdatedAt!,
          groupKey: keyParsed.data,
          groupLabel: r.groupLabel,
          activityText: r.activityText,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x != null);

    return {
      pupil: {
        id: pupil.id,
        name: pupil.firstName,
        yearGroup,
        academicYear,
      },
      recentObservations,
      recentQuickCheckAttempts,
      recentCheckins,
      recentGroupMemberships,
    };
  }

  /**
   * Class dashboard aggregates. Guided group rows use the same window rule as getPupilSnapshot:
   * group_plans.updatedAt within [from, now].
   */
  async getPupilsDashboard(window: "today" | "week" | "recent"): Promise<PupilsDashboardResponse> {
    const now = new Date();
    const from = snapshotWindowStart(window, now);
    const activePupils = await this.getPupils();
    const activeIds = new Set(activePupils.map((p) => p.id));

    const obsRows = await db
      .select({
        pupilId: observations.pupilId,
        area: observations.area,
        createdAt: observations.createdAt,
      })
      .from(observations)
      .where(
        and(
          sql`${observations.pupilId} is not null`,
          gte(observations.createdAt, from),
          lte(observations.createdAt, now),
        ),
      );

    const obsByPupil = new Map<string, { count: number; lastAt: Date }>();
    const areaCounts = new Map<string, number>();
    let totalPupilLinkedNotes = 0;
    for (const r of obsRows) {
      if (!r.pupilId || !activeIds.has(r.pupilId)) continue;
      totalPupilLinkedNotes += 1;
      const prev = obsByPupil.get(r.pupilId) ?? { count: 0, lastAt: r.createdAt! };
      prev.count += 1;
      if (r.createdAt && (!prev.lastAt || r.createdAt > prev.lastAt)) prev.lastAt = r.createdAt;
      obsByPupil.set(r.pupilId, prev);
      areaCounts.set(r.area, (areaCounts.get(r.area) ?? 0) + 1);
    }

    const qcRows = await db
      .select({
        pupilId: quickCheckAttempts.pupilId,
        createdAt: quickCheckAttempts.createdAt,
        mode: quickChecks.mode,
        title: quickChecks.title,
        responseJson: quickCheckAttempts.responseJson,
        judgement: quickCheckAttempts.judgement,
        score: quickCheckAttempts.score,
        configJson: quickChecks.configJson,
      })
      .from(quickCheckAttempts)
      .innerJoin(quickChecks, eq(quickCheckAttempts.quickCheckId, quickChecks.id))
      .where(
        and(
          sql`${quickCheckAttempts.pupilId} is not null`,
          gte(quickCheckAttempts.createdAt, from),
          lte(quickCheckAttempts.createdAt, now),
        ),
      )
      .orderBy(desc(quickCheckAttempts.createdAt));

    const qcByPupilLatest = new Map<
      string,
      (typeof qcRows)[number]
    >();
    const qcDayBuckets = new Map<string, { secure: number; nearlyThere: number; needsSupport: number }>();

    for (const row of qcRows) {
      if (!row.pupilId || !activeIds.has(row.pupilId)) continue;
      const modeParsed = quickCheckModeEnum.safeParse(row.mode);
      if (!modeParsed.success) continue;
      const mode = modeParsed.data;

      if (!qcByPupilLatest.has(row.pupilId)) {
        qcByPupilLatest.set(row.pupilId, row);
      }

      const band = attemptOutcomeBandForRow({
        mode,
        responseJson: (row.responseJson as Record<string, unknown>) ?? {},
        judgement: row.judgement,
        score: row.score,
        configJson: row.configJson,
      });
      const day = ymdUtc(row.createdAt!);
      const b = qcDayBuckets.get(day) ?? { secure: 0, nearlyThere: 0, needsSupport: 0 };
      b[band] += 1;
      qcDayBuckets.set(day, b);
    }

    const cinRows = await db
      .select({
        pupilId: checkins.pupilId,
        timestampUtc: checkins.timestampUtc,
        dateLocal: checkins.dateLocal,
        emotionKey: checkins.emotionKey,
      })
      .from(checkins)
      .where(and(gte(checkins.timestampUtc, from), lte(checkins.timestampUtc, now)))
      .orderBy(desc(checkins.timestampUtc));

    const cinByPupil = new Map<
      string,
      { count: number; latest: { emotionKey: string; at: Date } | null }
    >();
    const cinByDay = new Map<string, number>();
    let checkinsLoggedCount = 0;
    for (const c of cinRows) {
      if (!c.pupilId || !activeIds.has(c.pupilId)) continue;
      checkinsLoggedCount += 1;
      const prev = cinByPupil.get(c.pupilId) ?? { count: 0, latest: null };
      prev.count += 1;
      if (prev.latest === null && c.timestampUtc) {
        prev.latest = { emotionKey: c.emotionKey, at: c.timestampUtc };
      }
      cinByPupil.set(c.pupilId, prev);
      cinByDay.set(c.dateLocal, (cinByDay.get(c.dateLocal) ?? 0) + 1);
    }

    const gmRows = await db
      .select({
        pupilId: groupPlanMembers.pupilId,
        planTitle: groupPlans.title,
        planUpdatedAt: groupPlans.updatedAt,
        groupKey: groupPlanGroups.groupKey,
        groupLabel: groupPlanGroups.groupLabel,
      })
      .from(groupPlanMembers)
      .innerJoin(groupPlanGroups, eq(groupPlanMembers.planGroupId, groupPlanGroups.id))
      .innerJoin(groupPlans, eq(groupPlanGroups.planId, groupPlans.id))
      .where(and(gte(groupPlans.updatedAt, from), lte(groupPlans.updatedAt, now)))
      .orderBy(desc(groupPlans.updatedAt));

    const groupByPupilLatest = new Map<
      string,
      {
        groupKey: GroupPlanGroupKey;
        groupLabel: string;
        planTitle: string;
        planUpdatedAt: Date;
      }
    >();
    for (const r of gmRows) {
      if (!activeIds.has(r.pupilId)) continue;
      const keyParsed = groupPlanGroupKeyEnum.safeParse(r.groupKey);
      if (!keyParsed.success) continue;
      if (!groupByPupilLatest.has(r.pupilId)) {
        groupByPupilLatest.set(r.pupilId, {
          groupKey: keyParsed.data,
          groupLabel: r.groupLabel,
          planTitle: r.planTitle,
          planUpdatedAt: r.planUpdatedAt!,
        });
      }
    }

    const groupDistCounts = new Map<string, number>();
    for (const g of Array.from(groupByPupilLatest.values())) {
      groupDistCounts.set(g.groupKey, (groupDistCounts.get(g.groupKey) ?? 0) + 1);
    }

    let pupilsNeedingSupportLatestQcCount = 0;
    for (const p of activePupils) {
      const qc = qcByPupilLatest.get(p.id);
      if (!qc) continue;
      const modeParsed = quickCheckModeEnum.safeParse(qc.mode);
      if (!modeParsed.success) continue;
      const band = attemptOutcomeBandForRow({
        mode: modeParsed.data,
        responseJson: (qc.responseJson as Record<string, unknown>) ?? {},
        judgement: qc.judgement,
        score: qc.score,
        configJson: qc.configJson,
      });
      if (band === "needsSupport") pupilsNeedingSupportLatestQcCount += 1;
    }

    let pupilsInSupportGroupCount = 0;
    for (const g of Array.from(groupByPupilLatest.values())) {
      if (g.groupKey === "support") pupilsInSupportGroupCount += 1;
    }

    const pupilsOut: PupilsDashboardResponse["pupils"] = activePupils.map((p) => {
      const o = obsByPupil.get(p.id);
      const qc = qcByPupilLatest.get(p.id);
      let latestQuickCheck: PupilsDashboardResponse["pupils"][number]["latestQuickCheck"] = null;
      if (qc) {
        const modeParsed = quickCheckModeEnum.safeParse(qc.mode);
        if (modeParsed.success) {
          const mode = modeParsed.data;
          const quizTotal = quizTotalFromConfig(mode, qc.configJson);
          latestQuickCheck = {
            label: quickCheckDashboardLabel({
              mode,
              responseJson: (qc.responseJson as Record<string, unknown>) ?? {},
              judgement: qc.judgement,
              score: qc.score,
              quizTotal,
            }),
            band: attemptOutcomeBandForRow({
              mode,
              responseJson: (qc.responseJson as Record<string, unknown>) ?? {},
              judgement: qc.judgement,
              score: qc.score,
              configJson: qc.configJson,
            }),
            checkTitle: qc.title,
            at: qc.createdAt!,
          };
        }
      }

      const ci = cinByPupil.get(p.id);
      const gm = groupByPupilLatest.get(p.id);

      return {
        id: p.id,
        firstName: p.firstName,
        noteCount: o?.count ?? 0,
        lastNoteAt: o?.lastAt ?? null,
        latestQuickCheck,
        latestCheckin:
          ci?.latest != null
            ? { emotionKey: ci.latest.emotionKey, at: ci.latest.at }
            : null,
        latestGroup: gm
          ? {
              groupKey: gm.groupKey,
              groupLabel: gm.groupLabel,
              planTitle: gm.planTitle,
              planUpdatedAt: gm.planUpdatedAt,
            }
          : null,
      };
    });

    const quickChecksOverTime = Array.from(qcDayBuckets.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, v]) => ({ date, secure: v.secure, nearlyThere: v.nearlyThere, needsSupport: v.needsSupport }));

    const observationsByArea = Array.from(areaCounts.entries())
      .map(([area, count]) => ({ area, count }))
      .sort((a, b) => b.count - a.count);

    const checkinsByDay = Array.from(cinByDay.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, count]) => ({ date, count }));

    const guidedGroupDistribution = (["support", "core", "challenge"] as const).map((groupKey) => ({
      groupKey,
      count: groupDistCounts.get(groupKey) ?? 0,
    }));

    return {
      window,
      summary: {
        pupilsWithNotesCount: obsByPupil.size,
        pupilsNeedingSupportLatestQcCount,
        checkinsLoggedCount,
        pupilsInSupportGroupCount,
        totalPupilLinkedNotes,
        activePupilsCount: activePupils.length,
      },
      pupils: pupilsOut,
      charts: {
        quickChecksOverTime,
        observationsByArea,
        checkinsByDay,
        guidedGroupDistribution,
      },
    };
  }
}

export const storage = new DatabaseStorage();
