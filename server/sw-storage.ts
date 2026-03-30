/**
 * Spelling Wall — database storage layer.
 * All CRUD for sw_classes, sw_groups, sw_weeks, sw_words, sw_settings.
 */
import { db } from "./db";
import { eq, and, asc, inArray, sql } from "drizzle-orm";
import {
  swClasses, swGroups, swWeeks, swWords, swSettings,
  type SwClass, type SwGroup, type SwWeek, type SwWord,
  type InsertSwClass, type PatchSwClass,
  type InsertSwGroup, type PatchSwGroup,
  type InsertSwWeek, type PatchSwWeek,
  type InsertSwWord, type PatchSwWord,
  type SwWordInsert,
} from "@shared/schema";

// ─── Types ────────────────────────────────────────────────────────────────

export interface SwClassFull extends SwClass {
  groups: SwGroup[];
  weeks: SwWeek[];
}

export interface SwImportRow {
  weekLabel: string;
  groupName: string;
  word: string;
  focusPattern?: string;
  hlPattern?: string;
  meaning?: string;
  tip?: string;
  syllablesRaw?: string;   // dot- or pipe-separated e.g. "sta·tion"
  stem1?: string;
  stem2?: string;
  stem3?: string;
  dictationSentence?: string;
  incorrectForm?: string;
  sortCategory?: string;
}

export interface SwImportPreview {
  rows: (SwImportRow & { _error?: string })[];
  errors: string[];
  newWeeks: string[];
  newGroups: string[];
}

// ─── Storage class ────────────────────────────────────────────────────────

export class SwDatabaseStorage {

  // ── Classes ─────────────────────────────────────────────────────────────

  async listClasses(): Promise<SwClass[]> {
    return db.select().from(swClasses)
      .where(sql`${swClasses.archivedAt} is null`)
      .orderBy(asc(swClasses.id));
  }

  async getClassById(id: number): Promise<SwClass | null> {
    const [row] = await db.select().from(swClasses).where(eq(swClasses.id, id));
    return row ?? null;
  }

  async getClassFull(id: number): Promise<SwClassFull | null> {
    const cls = await this.getClassById(id);
    if (!cls) return null;
    const [groups, weeks] = await Promise.all([
      this.getGroupsForClass(id),
      this.getWeeksForClass(id),
    ]);
    return { ...cls, groups, weeks };
  }

  async createClass(input: InsertSwClass): Promise<SwClass> {
    const [row] = await db.insert(swClasses).values({
      name: input.name,
      yearLabel: input.yearLabel ?? "",
      termLabel: input.termLabel ?? "",
      isActive: true,
    }).returning();
    return row;
  }

  async updateClass(id: number, patch: PatchSwClass): Promise<SwClass | null> {
    const [row] = await db.update(swClasses)
      .set({ ...patch })
      .where(eq(swClasses.id, id))
      .returning();
    return row ?? null;
  }

  async archiveClass(id: number): Promise<SwClass | null> {
    const [row] = await db.update(swClasses)
      .set({ archivedAt: new Date(), isActive: false })
      .where(eq(swClasses.id, id))
      .returning();
    return row ?? null;
  }

  async duplicateClass(id: number, newName: string): Promise<SwClass | null> {
    const cls = await this.getClassFull(id);
    if (!cls) return null;

    // Create new class
    const newClass = await this.createClass({
      name: newName,
      yearLabel: cls.yearLabel,
      termLabel: cls.termLabel,
    });

    // Duplicate groups (no words)
    const groupIdMap = new Map<number, number>();
    for (const g of cls.groups) {
      const newGroup = await this.createGroup(newClass.id, {
        name: g.name,
        emoji: g.emoji,
        colorSlot: g.colorSlot,
        description: g.description ?? undefined,
        sortOrder: g.sortOrder,
      });
      groupIdMap.set(g.id, newGroup.id);
    }

    // Duplicate week structure (no words)
    for (const w of cls.weeks) {
      await this.createWeek(newClass.id, {
        label: w.label,
        dateRange: w.dateRange,
        sortOrder: w.sortOrder,
        isActive: false,
      });
    }

    return newClass;
  }

  // ── Groups ───────────────────────────────────────────────────────────────

  async getGroupsForClass(classId: number): Promise<SwGroup[]> {
    return db.select().from(swGroups)
      .where(eq(swGroups.classId, classId))
      .orderBy(asc(swGroups.sortOrder), asc(swGroups.id));
  }

  async createGroup(classId: number, input: InsertSwGroup): Promise<SwGroup> {
    const [row] = await db.insert(swGroups).values({
      classId,
      name: input.name,
      emoji: input.emoji ?? "⭐",
      colorSlot: input.colorSlot ?? 0,
      description: input.description ?? null,
      sortOrder: input.sortOrder ?? 0,
    }).returning();
    return row;
  }

  async updateGroup(id: number, patch: PatchSwGroup): Promise<SwGroup | null> {
    const [row] = await db.update(swGroups)
      .set({ ...patch })
      .where(eq(swGroups.id, id))
      .returning();
    return row ?? null;
  }

  async deleteGroup(id: number): Promise<boolean> {
    const result = await db.delete(swGroups).where(eq(swGroups.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async reorderGroups(classId: number, ids: number[]): Promise<void> {
    for (let i = 0; i < ids.length; i++) {
      await db.update(swGroups)
        .set({ sortOrder: i })
        .where(and(eq(swGroups.id, ids[i]), eq(swGroups.classId, classId)));
    }
  }

  // ── Weeks ────────────────────────────────────────────────────────────────

  async getWeeksForClass(classId: number): Promise<SwWeek[]> {
    return db.select().from(swWeeks)
      .where(eq(swWeeks.classId, classId))
      .orderBy(asc(swWeeks.sortOrder), asc(swWeeks.id));
  }

  async createWeek(classId: number, input: InsertSwWeek): Promise<SwWeek> {
    const [row] = await db.insert(swWeeks).values({
      classId,
      label: input.label,
      dateRange: input.dateRange ?? "",
      sortOrder: input.sortOrder ?? 0,
      isActive: input.isActive ?? false,
    }).returning();
    return row;
  }

  async updateWeek(id: number, patch: PatchSwWeek): Promise<SwWeek | null> {
    const [row] = await db.update(swWeeks)
      .set({ ...patch })
      .where(eq(swWeeks.id, id))
      .returning();
    return row ?? null;
  }

  async deleteWeek(id: number): Promise<boolean> {
    const result = await db.delete(swWeeks).where(eq(swWeeks.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async activateWeek(classId: number, weekId: number): Promise<void> {
    // Deactivate all weeks in the class, then activate the target
    await db.update(swWeeks)
      .set({ isActive: false })
      .where(eq(swWeeks.classId, classId));
    await db.update(swWeeks)
      .set({ isActive: true })
      .where(eq(swWeeks.id, weekId));
  }

  async duplicateWeek(weekId: number, newLabel: string): Promise<SwWeek | null> {
    const [srcWeek] = await db.select().from(swWeeks).where(eq(swWeeks.id, weekId));
    if (!srcWeek) return null;

    const newWeek = await this.createWeek(srcWeek.classId, {
      label: newLabel,
      dateRange: srcWeek.dateRange,
      sortOrder: srcWeek.sortOrder + 1,
      isActive: false,
    });

    // Copy all words from source week to new week
    const srcWords = await db.select().from(swWords).where(eq(swWords.weekId, weekId));
    if (srcWords.length > 0) {
      await db.insert(swWords).values(
        srcWords.map(w => ({ ...w, id: undefined, weekId: newWeek.id }))
      );
    }

    return newWeek;
  }

  async reorderWeeks(classId: number, ids: number[]): Promise<void> {
    for (let i = 0; i < ids.length; i++) {
      await db.update(swWeeks)
        .set({ sortOrder: i })
        .where(and(eq(swWeeks.id, ids[i]), eq(swWeeks.classId, classId)));
    }
  }

  // ── Words ────────────────────────────────────────────────────────────────

  async getWordsForWeek(weekId: number, groupId?: number): Promise<SwWord[]> {
    const conditions = groupId
      ? and(eq(swWords.weekId, weekId), eq(swWords.groupId, groupId))
      : eq(swWords.weekId, weekId);
    return db.select().from(swWords)
      .where(conditions)
      .orderBy(asc(swWords.sortOrder), asc(swWords.id));
  }

  async getWordsForClass(classId: number): Promise<SwWord[]> {
    // Join through weeks
    const weeks = await this.getWeeksForClass(classId);
    if (weeks.length === 0) return [];
    const weekIds = weeks.map(w => w.id);
    return db.select().from(swWords)
      .where(inArray(swWords.weekId, weekIds))
      .orderBy(asc(swWords.weekId), asc(swWords.sortOrder));
  }

  async createWord(input: InsertSwWord): Promise<SwWord> {
    const [row] = await db.insert(swWords).values({
      weekId: input.weekId,
      groupId: input.groupId,
      word: input.word,
      focusPattern: input.focusPattern ?? "",
      hlPattern: input.hlPattern ?? null,
      meaning: input.meaning ?? null,
      tip: input.tip ?? null,
      syllables: input.syllables ?? null,
      sentenceStems: input.sentenceStems ?? null,
      dictationSentence: input.dictationSentence ?? null,
      incorrectForm: input.incorrectForm ?? null,
      sortCategory: input.sortCategory ?? null,
      audioText: input.audioText ?? null,
      teacherNotes: input.teacherNotes ?? null,
      sortOrder: input.sortOrder ?? 0,
    }).returning();
    return row;
  }

  async updateWord(id: number, patch: PatchSwWord): Promise<SwWord | null> {
    const [row] = await db.update(swWords)
      .set({ ...patch })
      .where(eq(swWords.id, id))
      .returning();
    return row ?? null;
  }

  async deleteWord(id: number): Promise<boolean> {
    const result = await db.delete(swWords).where(eq(swWords.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async bulkInsertWords(words: SwWordInsert[], mode: "append" | "replace"): Promise<SwWord[]> {
    if (words.length === 0) return [];

    if (mode === "replace") {
      // Group by weekId + groupId combos and delete existing
      const combos = new Set(words.map(w => `${w.weekId}:${w.groupId}`));
      for (const combo of Array.from(combos)) {
        const [wId, gId] = combo.split(":").map(Number);
        await db.delete(swWords).where(
          and(eq(swWords.weekId, wId), eq(swWords.groupId, gId))
        );
      }
    }

    const inserted = await db.insert(swWords).values(words).returning();
    return inserted;
  }

  async reorderWords(ids: number[]): Promise<void> {
    for (let i = 0; i < ids.length; i++) {
      await db.update(swWords).set({ sortOrder: i }).where(eq(swWords.id, ids[i]));
    }
  }

  // ── Settings ─────────────────────────────────────────────────────────────

  async getSettings(classId: number): Promise<Record<string, unknown>> {
    const rows = await db.select().from(swSettings).where(eq(swSettings.classId, classId));
    return Object.fromEntries(rows.map(r => [r.key, r.value]));
  }

  async setSetting(classId: number, key: string, value: unknown): Promise<void> {
    await db.insert(swSettings)
      .values({ classId, key, value })
      .onConflictDoUpdate({
        target: [swSettings.classId, swSettings.key],
        set: { value },
      });
  }

  // ── Import / Export ───────────────────────────────────────────────────────

  /**
   * Parse a CSV string into SwImportRow objects.
   * Supports simple (week,group,word) and extended formats.
   * Returns { rows, errors, newWeeks, newGroups }.
   */
  parseCSV(csv: string): SwImportPreview {
    const lines = csv.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
    if (lines.length < 2) {
      return { rows: [], errors: ["CSV must have a header row and at least one data row."], newWeeks: [], newGroups: [] };
    }

    // Normalise header names
    const normalise = (s: string) => s.toLowerCase().replace(/[\s_-]+/g, "").trim();
    const headers = lines[0].split(",").map(h => normalise(h.replace(/^"|"$/g, "")));

    const col = (name: string) => headers.indexOf(normalise(name));

    const COL_WEEK   = col("week");
    const COL_GROUP  = col("group");
    const COL_WORD   = col("word");
    const COL_PATTERN = col("focuspattern") !== -1 ? col("focuspattern") : col("pattern");
    const COL_HL     = col("hlpattern") !== -1 ? col("hlpattern") : col("hl");
    const COL_MEANING = col("meaning");
    const COL_TIP    = col("tip");
    const COL_SYLLABLES = col("syllables");
    const COL_STEM1  = col("stem1");
    const COL_STEM2  = col("stem2");
    const COL_STEM3  = col("stem3");
    const COL_DICT   = col("dictation") !== -1 ? col("dictation") : col("dictationsentence");
    const COL_WRONG  = col("incorrectform") !== -1 ? col("incorrectform") : col("incorrect");
    const COL_SORT   = col("sortcategory") !== -1 ? col("sortcategory") : col("sort");

    if (COL_WEEK === -1)  return { rows: [], errors: ["Missing 'week' column."], newWeeks: [], newGroups: [] };
    if (COL_GROUP === -1) return { rows: [], errors: ["Missing 'group' column."], newWeeks: [], newGroups: [] };
    if (COL_WORD === -1)  return { rows: [], errors: ["Missing 'word' column."], newWeeks: [], newGroups: [] };

    const parseRow = (rawLine: string): string[] => {
      // Simple CSV split — handles basic quoting
      const result: string[] = [];
      let cur = "";
      let inQuote = false;
      for (let i = 0; i < rawLine.length; i++) {
        const ch = rawLine[i];
        if (ch === '"') { inQuote = !inQuote; continue; }
        if (ch === "," && !inQuote) { result.push(cur.trim()); cur = ""; continue; }
        cur += ch;
      }
      result.push(cur.trim());
      return result;
    };

    const rows: (SwImportRow & { _error?: string })[] = [];
    const errors: string[] = [];
    const newWeeksSet = new Set<string>();
    const newGroupsSet = new Set<string>();

    for (let i = 1; i < lines.length; i++) {
      const cells = parseRow(lines[i]);
      const get = (idx: number) => (idx !== -1 && idx < cells.length ? cells[idx] : "") || "";

      const weekLabel = get(COL_WEEK);
      const groupName = get(COL_GROUP);
      const word = get(COL_WORD);

      if (!weekLabel)  { errors.push(`Row ${i + 1}: missing week.`); continue; }
      if (!groupName)  { errors.push(`Row ${i + 1}: missing group.`); continue; }
      if (!word)       { continue; } // skip blank words silently

      newWeeksSet.add(weekLabel);
      newGroupsSet.add(groupName);

      rows.push({
        weekLabel,
        groupName,
        word,
        focusPattern: get(COL_PATTERN) || undefined,
        hlPattern: get(COL_HL) || undefined,
        meaning: get(COL_MEANING) || undefined,
        tip: get(COL_TIP) || undefined,
        syllablesRaw: get(COL_SYLLABLES) || undefined,
        stem1: get(COL_STEM1) || undefined,
        stem2: get(COL_STEM2) || undefined,
        stem3: get(COL_STEM3) || undefined,
        dictationSentence: get(COL_DICT) || undefined,
        incorrectForm: get(COL_WRONG) || undefined,
        sortCategory: get(COL_SORT) || undefined,
      });
    }

    return { rows, errors, newWeeks: Array.from(newWeeksSet), newGroups: Array.from(newGroupsSet) };
  }

  /**
   * Commit a parsed import into the database.
   * Creates missing weeks and groups automatically.
   */
  async commitImport(
    classId: number,
    rows: SwImportRow[],
    mode: "append" | "replace"
  ): Promise<{ inserted: number; created: { weeks: number; groups: number } }> {
    const existingWeeks = await this.getWeeksForClass(classId);
    const existingGroups = await this.getGroupsForClass(classId);

    const weekMap = new Map<string, number>(existingWeeks.map(w => [w.label, w.id]));
    const groupMap = new Map<string, number>(existingGroups.map(g => [g.name, g.id]));

    let createdWeeks = 0;
    let createdGroups = 0;

    // Ensure all referenced weeks exist
    const uniqueWeeks = [...new Set(rows.map(r => r.weekLabel))];
    for (const label of uniqueWeeks) {
      if (!weekMap.has(label)) {
        const w = await this.createWeek(classId, {
          label,
          dateRange: "",
          sortOrder: existingWeeks.length + createdWeeks,
          isActive: false,
        });
        weekMap.set(label, w.id);
        createdWeeks++;
      }
    }

    // Ensure all referenced groups exist
    const palette = [0, 1, 2, 3, 4, 5];
    const usedSlots = new Set(existingGroups.map(g => g.colorSlot));
    const getNextSlot = () => {
      for (const slot of palette) if (!usedSlots.has(slot)) { usedSlots.add(slot); return slot; }
      return (existingGroups.length + createdGroups) % 6;
    };

    const uniqueGroups = Array.from(new Set(rows.map(r => r.groupName)));
    for (const name of uniqueGroups) {
      if (!groupMap.has(name)) {
        const slot = getNextSlot();
        const g = await this.createGroup(classId, {
          name,
          emoji: "⭐",
          colorSlot: slot,
          sortOrder: existingGroups.length + createdGroups,
        });
        groupMap.set(name, g.id);
        createdGroups++;
      }
    }

    // Build word inserts
    const wordInserts: SwWordInsert[] = rows.map((r, i) => ({
      weekId: weekMap.get(r.weekLabel)!,
      groupId: groupMap.get(r.groupName)!,
      word: r.word,
      focusPattern: r.focusPattern ?? "",
      hlPattern: r.hlPattern ?? null,
      meaning: r.meaning ?? null,
      tip: r.tip ?? null,
      syllables: r.syllablesRaw
        ? r.syllablesRaw.split(/[·.|]/).map(s => s.trim()).filter(Boolean)
        : null,
      sentenceStems: [r.stem1, r.stem2, r.stem3].filter(Boolean) as string[] || null,
      dictationSentence: r.dictationSentence ?? null,
      incorrectForm: r.incorrectForm ?? null,
      sortCategory: r.sortCategory ?? null,
      audioText: null,
      teacherNotes: null,
      sortOrder: i,
    }));

    const inserted = await this.bulkInsertWords(wordInserts, mode);
    return { inserted: inserted.length, created: { weeks: createdWeeks, groups: createdGroups } };
  }

  /**
   * Export data as CSV string.
   * Scope: classId required; weekId and groupId optional.
   */
  async exportCSV(classId: number, weekId?: number, groupId?: number): Promise<string> {
    const groups = await this.getGroupsForClass(classId);
    const weeks = await this.getWeeksForClass(classId);
    const groupMap = new Map(groups.map(g => [g.id, g]));
    const weekMap = new Map(weeks.map(w => [w.id, w]));

    let words: SwWord[];
    if (weekId && groupId) {
      words = await this.getWordsForWeek(weekId, groupId);
    } else if (weekId) {
      words = await this.getWordsForWeek(weekId);
    } else {
      words = await this.getWordsForClass(classId);
    }

    // Filter if needed
    if (groupId) words = words.filter(w => w.groupId === groupId);

    const header = "week,group,word,focusPattern,hlPattern,meaning,tip,syllables,stem1,stem2,stem3,dictation,incorrectForm,sortCategory";
    const escape = (v: string | null | undefined) => {
      if (!v) return "";
      if (v.includes(",") || v.includes('"') || v.includes("\n")) return `"${v.replace(/"/g, '""')}"`;
      return v;
    };

    const rows = words.map(w => {
      const week = weekMap.get(w.weekId);
      const group = groupMap.get(w.groupId);
      const stems = w.sentenceStems ?? [];
      const syllablesStr = w.syllables ? w.syllables.join("·") : "";
      return [
        escape(week?.label ?? ""),
        escape(group?.name ?? ""),
        escape(w.word),
        escape(w.focusPattern),
        escape(w.hlPattern),
        escape(w.meaning),
        escape(w.tip),
        escape(syllablesStr),
        escape(stems[0] ?? ""),
        escape(stems[1] ?? ""),
        escape(stems[2] ?? ""),
        escape(w.dictationSentence),
        escape(w.incorrectForm),
        escape(w.sortCategory),
      ].join(",");
    });

    return [header, ...rows].join("\n");
  }
}

export const swStorage = new SwDatabaseStorage();
