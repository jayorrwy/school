import {
  scores, pupils, checkins, emotionImages,
  type Score, type InsertScore, type Pupil, type Checkin, type InsertCheckin, type EmotionImage,
} from "@shared/schema";
import { db } from "./db";
import { desc, eq, and, gte, lte, sql } from "drizzle-orm";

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
}

const CHECKIN_FIELDS = {
  id:           checkins.id,
  pupilId:      checkins.pupilId,
  dateLocal:    checkins.dateLocal,
  timeLocal:    checkins.timeLocal,
  timestampUtc: checkins.timestampUtc,
  periodKey:    checkins.periodKey,
  emotionKey:   checkins.emotionKey,
  intensity:    checkins.intensity,
  helpKey:      checkins.helpKey,
  contextKey:   checkins.contextKey,
  note:         checkins.note,
  teacherNote:  checkins.teacherNote,
  reviewed:     checkins.reviewed,
  createdAt:    checkins.createdAt,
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
    return await db.select().from(pupils).where(eq(pupils.active, true)).orderBy(pupils.id);
  }

  async upsertPupil(pupil: { id: string; firstName: string }): Promise<void> {
    await db.insert(pupils).values({ id: pupil.id, firstName: pupil.firstName, active: true })
      .onConflictDoUpdate({ target: pupils.id, set: { firstName: pupil.firstName } });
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
    return await db
      .select({
        periodKey: checkins.periodKey,
        emotionKey: checkins.emotionKey,
        count: sql<number>`cast(count(*) as int)`,
      })
      .from(checkins)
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

  async listEmotionImages(): Promise<Omit<EmotionImage, "imageData">[]> {
    return await db
      .select({ emotionKey: emotionImages.emotionKey, mimeType: emotionImages.mimeType, sizeBytes: emotionImages.sizeBytes, updatedAt: emotionImages.updatedAt })
      .from(emotionImages)
      .orderBy(emotionImages.emotionKey);
  }

  async getEmotionImage(emotionKey: string): Promise<EmotionImage | null> {
    const [row] = await db.select().from(emotionImages).where(eq(emotionImages.emotionKey, emotionKey));
    return row ?? null;
  }

  async upsertEmotionImage(data: { emotionKey: string; imageData: string; mimeType: string; sizeBytes: number }): Promise<void> {
    await db
      .insert(emotionImages)
      .values({ emotionKey: data.emotionKey, imageData: data.imageData, mimeType: data.mimeType, sizeBytes: data.sizeBytes, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: emotionImages.emotionKey,
        set: { imageData: data.imageData, mimeType: data.mimeType, sizeBytes: data.sizeBytes, updatedAt: new Date() },
      });
  }

  async deleteEmotionImage(emotionKey: string): Promise<void> {
    await db.delete(emotionImages).where(eq(emotionImages.emotionKey, emotionKey));
  }
}

export const storage = new DatabaseStorage();
