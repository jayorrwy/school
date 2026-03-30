import type { Express } from "express";
import type { Server } from "http";
import { z } from "zod";
import rateLimit from "express-rate-limit";
import {
  api,
  groupPlanDetailSchema,
  groupPlanListItemSchema,
  observationRowSchema,
  pupilRowSchema,
  pupilSnapshotResponseSchema,
  pupilSnapshotWindowSchema,
  pupilsDashboardResponseSchema,
  quickCheckAttemptQuizBodySchema,
  quickCheckAttemptTeacherBodySchema,
  quickCheckAttemptTrafficBodySchema,
  quickCheckResultsResponseSchema,
} from "@shared/routes";
import {
  insertCheckinSchema,
  insertQuickCheckSchema,
  parseQuickCheckConfig,
  validateQuickCheckConfigForMode,
  quickCheckModeEnum,
  type QuickCheckMode,
} from "@shared/schema";
import { storage } from "./storage";
import { swStorage } from "./sw-storage";
import {
  insertSwClassSchema, patchSwClassSchema,
  insertSwGroupSchema, patchSwGroupSchema,
  insertSwWeekSchema, patchSwWeekSchema,
  insertSwWordSchema, patchSwWordSchema,
  bulkInsertSwWordsSchema,
} from "@shared/schema";

const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

const quickCheckIdParam = z.coerce.number().int().positive();
const observationIdParam = z.coerce.number().int().positive();
const groupPlanIdParam = z.coerce.number().int().positive();

export async function registerRoutes(httpServer: Server, app: Express): Promise<Server> {
  app.get(api.pupilsDashboard.get.path, async (req, res) => {
    try {
      const wRaw = typeof req.query.window === "string" ? req.query.window : undefined;
      const windowParsed = pupilSnapshotWindowSchema.safeParse(wRaw);
      const window = windowParsed.success ? windowParsed.data : "week";
      const data = await storage.getPupilsDashboard(window);
      res.json(pupilsDashboardResponseSchema.parse(data));
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join(".") });
      }
      console.error("[api/pupils-dashboard] GET failed", err);
      res.status(500).json({ message: "Failed to load pupils dashboard" });
    }
  });

  app.get(api.scores.list.path, async (_req, res) => {
    try {
      res.json(await storage.getScores());
    } catch {
      res.status(500).json({ message: "Failed to fetch scores" });
    }
  });

  app.post(api.scores.create.path, async (req, res) => {
    try {
      const input = api.scores.create.input.parse(req.body);
      res.status(201).json(await storage.createScore(input));
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join(".") });
      }
      res.status(500).json({ message: "Failed to save score" });
    }
  });

  app.get(api.pupils.list.path, async (req, res) => {
    try {
      const all = req.query.all === "1" || req.query.all === "true";
      const rows = all ? await storage.getPupilsAllForRoster() : await storage.getPupils();
      const out = rows.map((r) => {
        const parsed = pupilRowSchema.safeParse(r);
        if (!parsed.success) {
          console.error("[api/pupils] Row failed validation", r, parsed.error.flatten());
          throw parsed.error;
        }
        return parsed.data;
      });
      res.json(out);
    } catch (err) {
      console.error("[api/pupils] GET failed", err);
      res.status(500).json({ message: "Failed to fetch pupils" });
    }
  });

  app.post(api.pupils.create.path, async (req, res) => {
    try {
      const input = api.pupils.create.input.parse(req.body);
      const row = await storage.createPupil(input);
      res.status(201).json(pupilRowSchema.parse(row));
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join(".") });
      }
      res.status(500).json({ message: "Failed to add pupil" });
    }
  });

  app.patch("/api/pupils/:id", async (req, res) => {
    try {
      const id = z.string().min(1).parse(req.params.id);
      const body = api.pupils.patch.input.parse(req.body);
      const { archived, ...patch } = body;
      if (archived !== undefined) {
        const row = await storage.setPupilArchived(id, archived);
        if (!row) return res.status(404).json({ message: "Pupil not found" });
        return res.json(pupilRowSchema.parse(row));
      }
      const row = await storage.updatePupil(id, patch);
      if (!row) return res.status(404).json({ message: "Pupil not found" });
      res.json(pupilRowSchema.parse(row));
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join(".") });
      }
      res.status(500).json({ message: "Failed to update pupil" });
    }
  });

  app.post(api.pupils.bulkPaste.path, async (req, res) => {
    try {
      const input = api.pupils.bulkPaste.input.parse(req.body);
      const lines = input.lines.split(/\r?\n/);
      const { added, skipped } = await storage.bulkAddPupilsFromLines(lines, input.skipDuplicates ?? false);
      res.status(201).json({
        added: added.map((r) => pupilRowSchema.parse(r)),
        skipped,
      });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join(".") });
      }
      res.status(500).json({ message: "Failed to import names" });
    }
  });

  app.post(api.pupils.reorder.path, async (req, res) => {
    try {
      const input = api.pupils.reorder.input.parse(req.body);
      await storage.reorderPupils(input.orderedIds);
      res.status(204).end();
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join(".") });
      }
      res.status(500).json({ message: "Failed to save order" });
    }
  });

  app.get(api.pupils.snapshot.path, async (req, res) => {
    try {
      const id = z.string().min(1).parse(req.params.id);
      const wRaw = typeof req.query.window === "string" ? req.query.window : undefined;
      const windowParsed = pupilSnapshotWindowSchema.safeParse(wRaw);
      const window = windowParsed.success ? windowParsed.data : "week";
      const data = await storage.getPupilSnapshot(id, window);
      if (!data) return res.status(404).json({ message: "Pupil not found" });
      res.json(pupilSnapshotResponseSchema.parse(data));
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join(".") });
      }
      console.error("[api/pupils/snapshot] GET failed", err);
      res.status(500).json({ message: "Failed to load pupil snapshot" });
    }
  });

  app.get(api.observations.list.path, async (req, res) => {
    try {
      const classNoteOnly = req.query.classNote === "1" || req.query.classNote === "true";
      const pupilId =
        typeof req.query.pupilId === "string" && req.query.pupilId ? req.query.pupilId : undefined;
      const area = typeof req.query.area === "string" ? req.query.area : undefined;
      const tag = typeof req.query.tag === "string" ? req.query.tag : undefined;
      const from =
        typeof req.query.from === "string" && req.query.from ? new Date(req.query.from) : undefined;
      const to = typeof req.query.to === "string" && req.query.to ? new Date(req.query.to) : undefined;
      const limit = req.query.limit ? z.coerce.number().int().positive().parse(req.query.limit) : undefined;
      const rows = await storage.listObservations({
        pupilId,
        onlyClassNotes: classNoteOnly,
        area,
        tag,
        from,
        to,
        limit,
      });
      res.json(rows.map((r) => observationRowSchema.parse(r)));
    } catch {
      res.status(500).json({ message: "Failed to fetch observations" });
    }
  });

  app.post(api.observations.create.path, async (req, res) => {
    try {
      const input = api.observations.create.input.parse(req.body);
      const row = await storage.createObservation(input);
      res.status(201).json(observationRowSchema.parse(row));
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join(".") });
      }
      res.status(500).json({ message: "Failed to save observation" });
    }
  });

  app.patch("/api/observations/:id", async (req, res) => {
    try {
      const id = observationIdParam.parse(req.params.id);
      const input = api.observations.patch.input.parse(req.body);
      const row = await storage.updateObservation(id, input);
      if (!row) return res.status(404).json({ message: "Observation not found" });
      res.json(observationRowSchema.parse(row));
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join(".") });
      }
      res.status(500).json({ message: "Failed to update observation" });
    }
  });

  app.delete("/api/observations/:id", async (req, res) => {
    try {
      const id = observationIdParam.parse(req.params.id);
      const ok = await storage.deleteObservation(id);
      if (!ok) return res.status(404).json({ message: "Observation not found" });
      res.status(204).end();
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid id" });
      }
      res.status(500).json({ message: "Failed to delete observation" });
    }
  });

  app.get(api.groupPlans.list.path, async (_req, res) => {
    try {
      const rows = await storage.listGroupPlans(20);
      res.json(rows.map((r) => groupPlanListItemSchema.parse(r)));
    } catch {
      res.status(500).json({ message: "Failed to fetch group plans" });
    }
  });

  app.post(api.groupPlans.create.path, async (req, res) => {
    try {
      const input = api.groupPlans.create.input.parse(req.body);
      const row = await storage.createGroupPlan(input);
      res.status(201).json(groupPlanDetailSchema.parse(row));
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join(".") });
      }
      if (err instanceof Error && err.message.includes("not on the roster")) {
        return res.status(400).json({ message: err.message });
      }
      res.status(500).json({ message: "Failed to save group plan" });
    }
  });

  app.get(api.groupPlans.detail.path, async (req, res) => {
    try {
      const id = groupPlanIdParam.parse(req.params.id);
      const row = await storage.getGroupPlan(id);
      if (!row) return res.status(404).json({ message: "Plan not found" });
      res.json(groupPlanDetailSchema.parse(row));
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid id" });
      }
      res.status(500).json({ message: "Failed to fetch group plan" });
    }
  });

  app.patch(api.groupPlans.patch.path, async (req, res) => {
    try {
      const id = groupPlanIdParam.parse(req.params.id);
      const input = api.groupPlans.patch.input.parse(req.body);
      const row = await storage.updateGroupPlan(id, input);
      if (!row) return res.status(404).json({ message: "Plan not found" });
      res.json(groupPlanDetailSchema.parse(row));
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join(".") });
      }
      if (err instanceof Error && err.message.includes("not on the roster")) {
        return res.status(400).json({ message: err.message });
      }
      res.status(500).json({ message: "Failed to update group plan" });
    }
  });

  // ── SSE: real-time check-in stream ────────────────────────────────────────
  // NOTE: single-process only — for multi-worker deployments, use Redis pub/sub
  const sseClients = new Set<import("express").Response>();

  app.get("/api/checkins/stream", (req, res) => {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders();
    res.write("data: {\"type\":\"connected\"}\n\n");
    sseClients.add(res);
    req.on("close", () => sseClients.delete(res));
  });

  function broadcastCheckinEvent(payload: Record<string, unknown>) {
    const data = `data: ${JSON.stringify(payload)}\n\n`;
    for (const client of Array.from(sseClients)) {
      try { client.write(data); } catch { sseClients.delete(client); }
    }
  }

  const checkinRateLimit = rateLimit({
    windowMs: 60_000,
    max: 60, // 60 check-ins per minute per IP — generous for a class of 30 but blocks abuse
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: "Too many check-ins. Please wait a moment and try again." },
  });

  const checkinInput = insertCheckinSchema.extend({
    timestampUtc: z.union([z.string(), z.date()]).transform((v) => (typeof v === "string" ? new Date(v) : v)),
    note: z.string().max(280).optional().nullable(),
  });

  app.get("/api/checkins/summary", async (req, res) => {
    try {
      const date = (req.query.date as string) || new Date().toISOString().slice(0, 10);
      res.json(await storage.getCheckinSummary(date));
    } catch {
      res.status(500).json({ message: "Failed to fetch summary" });
    }
  });

  app.get("/api/checkins/range", async (req, res) => {
    try {
      const from = req.query.from as string;
      const to = req.query.to as string;
      if (!from || !to) return res.status(400).json({ message: "from and to required" });
      res.json(await storage.getCheckinRange(from, to));
    } catch {
      res.status(500).json({ message: "Failed to fetch range" });
    }
  });

  app.get("/api/checkins", async (req, res) => {
    try {
      const date = (req.query.date as string) || new Date().toISOString().slice(0, 10);
      res.json(await storage.getCheckins(date));
    } catch {
      res.status(500).json({ message: "Failed to fetch checkins" });
    }
  });

  const HIGH_CONCERN_EMOTIONS = new Set(["anger", "anxiety", "fear", "sadness"]);

  app.post("/api/checkins", checkinRateLimit, async (req, res) => {
    try {
      const input = checkinInput.parse(req.body);
      const created = await storage.createCheckin(input);
      res.status(201).json(created);

      // Broadcast SSE event to open dashboard connections
      const pupil = input.pupilId
        ? await storage.getPupilById(input.pupilId).catch(() => null)
        : null;
      const emotionKey = input.emotionKey ?? "";
      const isHighConcern = HIGH_CONCERN_EMOTIONS.has(emotionKey) && (input.intensity ?? 0) >= 3;
      broadcastCheckinEvent({
        type: isHighConcern ? "high_concern" : "new_checkin",
        id: created.id,
        pupilId: input.pupilId,
        firstName: pupil?.firstName ?? "Pupil",
        emotionKey: input.emotionKey,
        intensity: input.intensity,
        dateLocal: input.dateLocal,
      });
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(500).json({ message: "Failed to save check-in" });
    }
  });

  const patchCheckinSchema = z.object({
    teacherNote: z.string().max(500).optional(),
    reviewed: z.boolean().optional(),
    followUpStatus: z.string().optional(),
  });

  app.patch("/api/checkins/:id", async (req, res) => {
    try {
      const body = patchCheckinSchema.parse(req.body);
      if (body.teacherNote !== undefined) await storage.updateTeacherNote(req.params.id, body.teacherNote ?? "");
      if (body.reviewed !== undefined) await storage.markReviewed(req.params.id, body.reviewed);
      if (body.followUpStatus !== undefined) await storage.updateFollowUpStatus(req.params.id, body.followUpStatus);
      res.json({ ok: true });
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(500).json({ message: "Failed to update check-in" });
    }
  });

  app.delete("/api/checkins/:id", async (req, res) => {
    try {
      await storage.deleteCheckin(req.params.id);
      res.json({ ok: true });
    } catch {
      res.status(500).json({ message: "Failed to delete" });
    }
  });

  app.get("/api/insideout", async (_req, res) => {
    try {
      res.json(await storage.listEmotionImages());
    } catch {
      res.status(500).json({ message: "Failed to list images" });
    }
  });

  app.get("/api/insideout/:key", async (req, res) => {
    try {
      const img = await storage.getEmotionImage(req.params.key);
      if (!img) return res.status(404).json({ message: "Image not found" });
      const buffer = Buffer.from(img.imageData, "base64");
      res.setHeader("Content-Type", img.mimeType);
      res.setHeader("Cache-Control", "public, max-age=86400");
      res.setHeader("Content-Length", buffer.length);
      res.send(buffer);
    } catch {
      res.status(500).json({ message: "Failed to serve image" });
    }
  });

  app.post("/api/insideout/:key", async (req, res) => {
    try {
      const { imageData, mimeType } = req.body as { imageData: string; mimeType: string };
      if (!imageData || !mimeType) return res.status(400).json({ message: "imageData and mimeType required" });
      if (imageData.length > MAX_IMAGE_BYTES) return res.status(413).json({ message: "Image too large (max 3 MB)" });
      const allowed = ["image/png", "image/jpeg", "image/webp", "image/gif"];
      if (!allowed.includes(mimeType)) return res.status(400).json({ message: "Unsupported type" });
      const sizeBytes = Math.round(imageData.length * 0.75);
      await storage.upsertEmotionImage({ emotionKey: req.params.key, imageData, mimeType, sizeBytes });
      res.json({ ok: true, sizeBytes });
    } catch {
      res.status(500).json({ message: "Failed to save image" });
    }
  });

  app.delete("/api/insideout/:key", async (req, res) => {
    try {
      await storage.deleteEmotionImage(req.params.key);
      res.json({ ok: true });
    } catch {
      res.status(500).json({ message: "Failed to delete image" });
    }
  });

  app.get("/api/store", async (req, res) => {
    try {
      const prefix = (req.query.prefix as string) ?? "";
      res.json(await storage.getStoreByPrefix(prefix));
    } catch {
      res.status(500).json({ message: "Failed to fetch store" });
    }
  });

  app.get("/api/store/:key", async (req, res) => {
    try {
      const value = await storage.getStoreValue(req.params.key);
      if (value === null) return res.status(404).json({ message: "Key not found" });
      res.json({ value });
    } catch {
      res.status(500).json({ message: "Failed to fetch store value" });
    }
  });

  app.put("/api/store/:key", async (req, res) => {
    try {
      const { value } = req.body as { value: unknown };
      if (value === undefined) return res.status(400).json({ message: "Missing value" });
      await storage.setStoreValue(req.params.key, value);
      res.json({ ok: true });
    } catch {
      res.status(500).json({ message: "Failed to set store value" });
    }
  });

  app.post(api.quickChecks.create.path, async (req, res) => {
    try {
      const parsed = insertQuickCheckSchema.parse(req.body);
      validateQuickCheckConfigForMode(parsed.mode, parsed.configJson);
      const row = await storage.createQuickCheck(parsed);
      res.status(201).json(row);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join(".") });
      }
      res.status(500).json({ message: "Failed to create quick check" });
    }
  });

  app.get(api.quickChecks.list.path, async (_req, res) => {
    try {
      const rows = await storage.listQuickChecksWithActivity();
      res.json(rows);
    } catch {
      res.status(500).json({ message: "Failed to list quick checks" });
    }
  });

  app.get("/api/quick-checks/:id", async (req, res) => {
    try {
      const id = quickCheckIdParam.parse(req.params.id);
      const row = await storage.getQuickCheck(id);
      if (!row) return res.status(404).json({ message: "Quick check not found" });
      validateQuickCheckConfigForMode(quickCheckModeEnum.parse(row.mode), row.configJson);
      res.json(row);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: "Invalid id" });
      res.status(500).json({ message: "Failed to fetch quick check" });
    }
  });

  app.post("/api/quick-checks/:id/attempts", async (req, res) => {
    try {
      const quickCheckId = quickCheckIdParam.parse(req.params.id);
      const check = await storage.getQuickCheck(quickCheckId);
      if (!check) return res.status(404).json({ message: "Quick check not found" });

      const mode = check.mode as QuickCheckMode;
      const pupils = await storage.getPupils();
      const pupilOk = (pid: string) => pupils.some((p) => p.id === pid);
      let pupilId: string;
      let responseJson: Record<string, unknown>;
      let judgement: string | null = null;
      let score: number | null = null;

      if (mode === "traffic_light") {
        const body = quickCheckAttemptTrafficBodySchema.parse(req.body);
        if (!pupilOk(body.pupilId)) return res.status(400).json({ message: "Pupil not found" });
        pupilId = body.pupilId;
        responseJson = { colour: body.response.colour };
      } else if (mode === "quiz") {
        const body = quickCheckAttemptQuizBodySchema.parse(req.body);
        if (!pupilOk(body.pupilId)) return res.status(400).json({ message: "Pupil not found" });
        const quizCfg = parseQuickCheckConfig("quiz", check.configJson);
        const { selectedIndices } = body.response;
        if (selectedIndices.length !== quizCfg.questions.length) {
          return res.status(400).json({ message: "Every question needs an answer" });
        }
        let sc = 0;
        for (let i = 0; i < quizCfg.questions.length; i++) {
          const q = quizCfg.questions[i];
          const pick = selectedIndices[i];
          if (pick < 0 || pick >= q.options.length) {
            return res.status(400).json({ message: `Invalid answer for question ${i + 1}` });
          }
          if (pick === q.correctIndex) sc++;
        }
        pupilId = body.pupilId;
        responseJson = { selectedIndices };
        score = sc;
      } else {
        const body = quickCheckAttemptTeacherBodySchema.parse(req.body);
        if (!pupilOk(body.pupilId)) return res.status(400).json({ message: "Pupil not found" });
        pupilId = body.pupilId;
        judgement = body.judgement;
        responseJson = { judgement: body.judgement };
      }

      const attempt = await storage.upsertQuickCheckAttempt({
        quickCheckId,
        pupilId,
        responseJson,
        judgement,
        score,
      });
      res.status(201).json(attempt);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join(".") });
      }
      res.status(500).json({ message: "Failed to save response" });
    }
  });

  app.get("/api/quick-checks/:id/results", async (req, res) => {
    try {
      const id = quickCheckIdParam.parse(req.params.id);
      const data = await storage.getQuickCheckResults(id);
      if (!data) return res.status(404).json({ message: "Quick check not found" });
      const validated = quickCheckResultsResponseSchema.parse(data);
      res.json(validated);
    } catch (err) {
      if (err instanceof z.ZodError) {
        if (err.errors.some((e) => e.path.join(".") === "id")) {
          return res.status(400).json({ message: "Invalid id" });
        }
        return res.status(500).json({ message: "Results validation error" });
      }
      res.status(500).json({ message: "Failed to fetch results" });
    }
  });

  // ── Spelling Wall ─────────────────────────────────────────────────────────

  const swIdParam = z.coerce.number().int().positive();

  // Classes
  app.get("/api/sw/classes", async (_req, res) => {
    try { res.json(await swStorage.listClasses()); }
    catch { res.status(500).json({ message: "Failed to list classes" }); }
  });

  app.post("/api/sw/classes", async (req, res) => {
    try {
      const input = insertSwClassSchema.parse(req.body);
      res.status(201).json(await swStorage.createClass(input));
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(500).json({ message: "Failed to create class" });
    }
  });

  app.put("/api/sw/classes/:id", async (req, res) => {
    try {
      const id = swIdParam.parse(req.params.id);
      const patch = patchSwClassSchema.parse(req.body);
      const result = await swStorage.updateClass(id, patch);
      if (!result) return res.status(404).json({ message: "Class not found" });
      res.json(result);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(500).json({ message: "Failed to update class" });
    }
  });

  app.delete("/api/sw/classes/:id", async (req, res) => {
    try {
      const id = swIdParam.parse(req.params.id);
      const result = await swStorage.archiveClass(id);
      if (!result) return res.status(404).json({ message: "Class not found" });
      res.json(result);
    } catch { res.status(500).json({ message: "Failed to archive class" }); }
  });

  app.post("/api/sw/classes/:id/duplicate", async (req, res) => {
    try {
      const id = swIdParam.parse(req.params.id);
      const { name } = z.object({ name: z.string().min(1) }).parse(req.body);
      const result = await swStorage.duplicateClass(id, name);
      if (!result) return res.status(404).json({ message: "Class not found" });
      res.status(201).json(result);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(500).json({ message: "Failed to duplicate class" });
    }
  });

  app.get("/api/sw/classes/:id/full", async (req, res) => {
    try {
      const id = swIdParam.parse(req.params.id);
      const result = await swStorage.getClassFull(id);
      if (!result) return res.status(404).json({ message: "Class not found" });
      res.json(result);
    } catch { res.status(500).json({ message: "Failed to load class" }); }
  });

  // Groups
  app.get("/api/sw/classes/:classId/groups", async (req, res) => {
    try {
      const classId = swIdParam.parse(req.params.classId);
      res.json(await swStorage.getGroupsForClass(classId));
    } catch { res.status(500).json({ message: "Failed to list groups" }); }
  });

  app.post("/api/sw/classes/:classId/groups", async (req, res) => {
    try {
      const classId = swIdParam.parse(req.params.classId);
      const input = insertSwGroupSchema.parse(req.body);
      res.status(201).json(await swStorage.createGroup(classId, input));
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(500).json({ message: "Failed to create group" });
    }
  });

  app.put("/api/sw/groups/:id", async (req, res) => {
    try {
      const id = swIdParam.parse(req.params.id);
      const patch = patchSwGroupSchema.parse(req.body);
      const result = await swStorage.updateGroup(id, patch);
      if (!result) return res.status(404).json({ message: "Group not found" });
      res.json(result);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(500).json({ message: "Failed to update group" });
    }
  });

  app.delete("/api/sw/groups/:id", async (req, res) => {
    try {
      const id = swIdParam.parse(req.params.id);
      const ok = await swStorage.deleteGroup(id);
      if (!ok) return res.status(404).json({ message: "Group not found" });
      res.json({ ok: true });
    } catch { res.status(500).json({ message: "Failed to delete group" }); }
  });

  app.post("/api/sw/classes/:classId/groups/reorder", async (req, res) => {
    try {
      const classId = swIdParam.parse(req.params.classId);
      const { ids } = z.object({ ids: z.array(z.number().int().positive()) }).parse(req.body);
      await swStorage.reorderGroups(classId, ids);
      res.json({ ok: true });
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(500).json({ message: "Failed to reorder groups" });
    }
  });

  // Weeks
  app.get("/api/sw/classes/:classId/weeks", async (req, res) => {
    try {
      const classId = swIdParam.parse(req.params.classId);
      res.json(await swStorage.getWeeksForClass(classId));
    } catch { res.status(500).json({ message: "Failed to list weeks" }); }
  });

  app.post("/api/sw/classes/:classId/weeks", async (req, res) => {
    try {
      const classId = swIdParam.parse(req.params.classId);
      const input = insertSwWeekSchema.parse(req.body);
      res.status(201).json(await swStorage.createWeek(classId, input));
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(500).json({ message: "Failed to create week" });
    }
  });

  app.put("/api/sw/weeks/:id", async (req, res) => {
    try {
      const id = swIdParam.parse(req.params.id);
      const patch = patchSwWeekSchema.parse(req.body);
      const result = await swStorage.updateWeek(id, patch);
      if (!result) return res.status(404).json({ message: "Week not found" });
      res.json(result);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(500).json({ message: "Failed to update week" });
    }
  });

  app.delete("/api/sw/weeks/:id", async (req, res) => {
    try {
      const id = swIdParam.parse(req.params.id);
      const ok = await swStorage.deleteWeek(id);
      if (!ok) return res.status(404).json({ message: "Week not found" });
      res.json({ ok: true });
    } catch { res.status(500).json({ message: "Failed to delete week" }); }
  });

  app.post("/api/sw/weeks/:id/activate", async (req, res) => {
    try {
      const id = swIdParam.parse(req.params.id);
      const { classId } = z.object({ classId: z.number().int().positive() }).parse(req.body);
      await swStorage.activateWeek(classId, id);
      res.json({ ok: true });
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(500).json({ message: "Failed to activate week" });
    }
  });

  app.post("/api/sw/weeks/:id/duplicate", async (req, res) => {
    try {
      const id = swIdParam.parse(req.params.id);
      const { label } = z.object({ label: z.string().min(1) }).parse(req.body);
      const result = await swStorage.duplicateWeek(id, label);
      if (!result) return res.status(404).json({ message: "Week not found" });
      res.status(201).json(result);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(500).json({ message: "Failed to duplicate week" });
    }
  });

  app.post("/api/sw/classes/:classId/weeks/reorder", async (req, res) => {
    try {
      const classId = swIdParam.parse(req.params.classId);
      const { ids } = z.object({ ids: z.array(z.number().int().positive()) }).parse(req.body);
      await swStorage.reorderWeeks(classId, ids);
      res.json({ ok: true });
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(500).json({ message: "Failed to reorder weeks" });
    }
  });

  // Words
  app.get("/api/sw/weeks/:weekId/words", async (req, res) => {
    try {
      const weekId = swIdParam.parse(req.params.weekId);
      const groupId = req.query.groupId ? swIdParam.parse(req.query.groupId) : undefined;
      res.json(await swStorage.getWordsForWeek(weekId, groupId));
    } catch { res.status(500).json({ message: "Failed to list words" }); }
  });

  app.post("/api/sw/words", async (req, res) => {
    try {
      const input = insertSwWordSchema.parse(req.body);
      res.status(201).json(await swStorage.createWord(input));
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(500).json({ message: "Failed to create word" });
    }
  });

  app.post("/api/sw/words/bulk", async (req, res) => {
    try {
      const { words, mode } = bulkInsertSwWordsSchema.parse(req.body);
      const result = await swStorage.bulkInsertWords(words, mode);
      res.status(201).json({ inserted: result.length, words: result });
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(500).json({ message: "Failed to bulk insert words" });
    }
  });

  app.put("/api/sw/words/:id", async (req, res) => {
    try {
      const id = swIdParam.parse(req.params.id);
      const patch = patchSwWordSchema.parse(req.body);
      const result = await swStorage.updateWord(id, patch);
      if (!result) return res.status(404).json({ message: "Word not found" });
      res.json(result);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(500).json({ message: "Failed to update word" });
    }
  });

  app.delete("/api/sw/words/:id", async (req, res) => {
    try {
      const id = swIdParam.parse(req.params.id);
      const ok = await swStorage.deleteWord(id);
      if (!ok) return res.status(404).json({ message: "Word not found" });
      res.json({ ok: true });
    } catch { res.status(500).json({ message: "Failed to delete word" }); }
  });

  app.post("/api/sw/words/reorder", async (req, res) => {
    try {
      const { ids } = z.object({ ids: z.array(z.number().int().positive()) }).parse(req.body);
      await swStorage.reorderWords(ids);
      res.json({ ok: true });
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(500).json({ message: "Failed to reorder words" });
    }
  });

  // Import / Export
  app.post("/api/sw/import/parse", async (req, res) => {
    try {
      const { csv } = z.object({ csv: z.string().min(1) }).parse(req.body);
      const preview = swStorage.parseCSV(csv);
      res.json(preview);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(500).json({ message: "Failed to parse CSV" });
    }
  });

  app.post("/api/sw/import/confirm", async (req, res) => {
    try {
      const { classId, rows, mode } = z.object({
        classId: z.number().int().positive(),
        rows: z.array(z.any()),
        mode: z.enum(["append", "replace"]).default("append"),
      }).parse(req.body);
      const result = await swStorage.commitImport(classId, rows, mode);
      res.json(result);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(500).json({ message: "Failed to commit import" });
    }
  });

  app.get("/api/sw/export", async (req, res) => {
    try {
      const classId = swIdParam.parse(req.query.classId);
      const weekId  = req.query.weekId  ? swIdParam.parse(req.query.weekId)  : undefined;
      const groupId = req.query.groupId ? swIdParam.parse(req.query.groupId) : undefined;
      const csv = await swStorage.exportCSV(classId, weekId, groupId);
      res.setHeader("Content-Type", "text/csv");
      res.setHeader("Content-Disposition", "attachment; filename=spelling-wall-export.csv");
      res.send(csv);
    } catch { res.status(500).json({ message: "Failed to export" }); }
  });

  // Settings
  app.get("/api/sw/settings/:classId", async (req, res) => {
    try {
      const classId = swIdParam.parse(req.params.classId);
      res.json(await swStorage.getSettings(classId));
    } catch { res.status(500).json({ message: "Failed to load settings" }); }
  });

  app.put("/api/sw/settings/:classId/:key", async (req, res) => {
    try {
      const classId = swIdParam.parse(req.params.classId);
      const key = z.string().min(1).parse(req.params.key);
      const { value } = z.object({ value: z.unknown() }).parse(req.body);
      await swStorage.setSetting(classId, key, value);
      res.json({ ok: true });
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(500).json({ message: "Failed to save setting" });
    }
  });

  return httpServer;
}
