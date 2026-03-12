import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { insertCheckinSchema } from "@shared/schema";

const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

export async function registerRoutes(httpServer: Server, app: Express): Promise<Server> {

  // ── Scores ─────────────────────────────────────────────────────────────
  app.get(api.scores.list.path, async (_req, res) => {
    try { res.json(await storage.getScores()); }
    catch { res.status(500).json({ message: "Failed to fetch scores" }); }
  });
  app.post(api.scores.create.path, async (req, res) => {
    try {
      const input = api.scores.create.input.parse(req.body);
      res.status(201).json(await storage.createScore(input));
    } catch (err) {
      if (err instanceof z.ZodError)
        return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join(".") });
      res.status(500).json({ message: "Failed to save score" });
    }
  });

  // ── Pupils ─────────────────────────────────────────────────────────────
  app.get("/api/pupils", async (_req, res) => {
    try { res.json(await storage.getPupils()); }
    catch { res.status(500).json({ message: "Failed to fetch pupils" }); }
  });

  // ── Checkins ───────────────────────────────────────────────────────────
  const checkinInput = insertCheckinSchema.extend({
    timestampUtc: z.union([z.string(), z.date()]).transform((v) =>
      typeof v === "string" ? new Date(v) : v
    ),
  });

  app.get("/api/checkins/summary", async (req, res) => {
    try {
      const date = (req.query.date as string) || new Date().toISOString().slice(0, 10);
      res.json(await storage.getCheckinSummary(date));
    } catch { res.status(500).json({ message: "Failed to fetch summary" }); }
  });
  app.get("/api/checkins/range", async (req, res) => {
    try {
      const from = req.query.from as string;
      const to   = req.query.to   as string;
      if (!from || !to) return res.status(400).json({ message: "from and to required" });
      res.json(await storage.getCheckinRange(from, to));
    } catch { res.status(500).json({ message: "Failed to fetch range" }); }
  });
  app.get("/api/checkins", async (req, res) => {
    try {
      const date = (req.query.date as string) || new Date().toISOString().slice(0, 10);
      res.json(await storage.getCheckins(date));
    } catch { res.status(500).json({ message: "Failed to fetch checkins" }); }
  });
  app.post("/api/checkins", async (req, res) => {
    try {
      const input = checkinInput.parse(req.body);
      res.status(201).json(await storage.createCheckin(input as Parameters<typeof storage.createCheckin>[0]));
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(500).json({ message: "Failed to save check-in" });
    }
  });
  app.patch("/api/checkins/:id", async (req, res) => {
    try {
      const { teacherNote, reviewed } = req.body as { teacherNote?: string; reviewed?: boolean };
      if (teacherNote !== undefined) await storage.updateTeacherNote(req.params.id, teacherNote ?? "");
      if (reviewed !== undefined) await storage.markReviewed(req.params.id, Boolean(reviewed));
      res.json({ ok: true });
    } catch { res.status(500).json({ message: "Failed to update check-in" }); }
  });
  app.delete("/api/checkins/:id", async (req, res) => {
    try { await storage.deleteCheckin(req.params.id); res.json({ ok: true }); }
    catch { res.status(500).json({ message: "Failed to delete" }); }
  });

  // ── Inside Out images ──────────────────────────────────────────────────
  app.get("/api/insideout", async (_req, res) => {
    try { res.json(await storage.listEmotionImages()); }
    catch { res.status(500).json({ message: "Failed to list images" }); }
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
    } catch { res.status(500).json({ message: "Failed to serve image" }); }
  });
  app.post("/api/insideout/:key", async (req, res) => {
    try {
      const { imageData, mimeType } = req.body as { imageData: string; mimeType: string };
      if (!imageData || !mimeType) return res.status(400).json({ message: "imageData and mimeType required" });
      if (imageData.length > MAX_IMAGE_BYTES) return res.status(413).json({ message: "Image too large (max 3 MB)" });
      const allowed = ["image/png","image/jpeg","image/webp","image/gif"];
      if (!allowed.includes(mimeType)) return res.status(400).json({ message: "Unsupported type" });
      const sizeBytes = Math.round(imageData.length * 0.75);
      await storage.upsertEmotionImage({ emotionKey: req.params.key, imageData, mimeType, sizeBytes });
      res.json({ ok: true, sizeBytes });
    } catch { res.status(500).json({ message: "Failed to save image" }); }
  });
  app.delete("/api/insideout/:key", async (req, res) => {
    try { await storage.deleteEmotionImage(req.params.key); res.json({ ok: true }); }
    catch { res.status(500).json({ message: "Failed to delete image" }); }
  });

  // ── Literacy ───────────────────────────────────────────────────────────
  app.get("/api/literacy/questions", async (req, res) => {
    try {
      const packId = (req.query.packId as string) || "PACK1_SPELLING_GRAMMAR";
      const questions = await storage.getLiteracyQuestions(packId);
      res.json(questions);
    } catch (err) {
      console.error("getLiteracyQuestions error:", err);
      res.status(500).json({ message: "Failed to fetch questions" });
    }
  });

  app.post("/api/literacy/sessions", async (req, res) => {
    try {
      const { pupilId, packId, difficultyMode, startingLevel } = req.body as {
        pupilId: string; packId: string; difficultyMode: string; startingLevel: string;
      };
      const id = await storage.createLiteracySession({ pupilId, packId, difficultyMode, startingLevel });
      res.status(201).json({ id });
    } catch { res.status(500).json({ message: "Failed to create session" }); }
  });

  app.patch("/api/literacy/sessions/:id", async (req, res) => {
    try {
      const { totalQuestions, correctCount, note } = req.body as {
        totalQuestions?: number; correctCount?: number; note?: string;
      };
      if (totalQuestions !== undefined && correctCount !== undefined) {
        await storage.completeLiteracySession(req.params.id, totalQuestions, correctCount);
      }
      if (note !== undefined) {
        await storage.updateLiteracyTeacherNote(req.params.id, note);
      }
      res.json({ ok: true });
    } catch { res.status(500).json({ message: "Failed to update session" }); }
  });

  app.post("/api/literacy/responses", async (req, res) => {
    try {
      const { sessionId, pupilId, responses } = req.body as {
        sessionId: string; pupilId: string;
        responses: {
          questionId: string; givenAnswer: string; isCorrect: boolean;
          confidence: string; timeMs: number; difficultyLevel: string; isProbe: boolean;
        }[];
      };
      const rows = responses.map((r) => ({
        sessionId, pupilId,
        questionId:      r.questionId,
        givenAnswer:     r.givenAnswer,
        isCorrect:       r.isCorrect,
        confidence:      r.confidence,
        timeMs:          r.timeMs,
        difficultyLevel: r.difficultyLevel,
        isProbe:         r.isProbe,
      }));
      await storage.saveLiteracyResponses(rows);
      res.json({ saved: rows.length });
    } catch { res.status(500).json({ message: "Failed to save responses" }); }
  });

  app.get("/api/literacy/dashboard/overview", async (req, res) => {
    try {
      const from = (req.query.from as string) || new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
      const to   = (req.query.to   as string) || new Date().toISOString().slice(0, 10);
      res.json(await storage.getLiteracyOverview(from, to));
    } catch (err) {
      console.error("overview error:", err);
      res.status(500).json({ message: "Failed to fetch overview" });
    }
  });

  app.get("/api/literacy/dashboard/pupils", async (req, res) => {
    try {
      const from = (req.query.from as string) || new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
      const to   = (req.query.to   as string) || new Date().toISOString().slice(0, 10);
      res.json(await storage.getLiteracyAllPupils(from, to));
    } catch (err) {
      console.error("pupils error:", err);
      res.status(500).json({ message: "Failed to fetch pupils" });
    }
  });

  app.get("/api/literacy/dashboard/pupil/:id", async (req, res) => {
    try {
      const from = (req.query.from as string) || new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
      const to   = (req.query.to   as string) || new Date().toISOString().slice(0, 10);
      const detail = await storage.getLiteracyPupilDetail(req.params.id, from, to);
      if (!detail) return res.status(404).json({ message: "Pupil not found" });
      res.json(detail);
    } catch (err) {
      console.error("pupil detail error:", err);
      res.status(500).json({ message: "Failed to fetch pupil detail" });
    }
  });

  // ── Maths Millionaire Scores ────────────────────────────────────────────
  app.get("/api/maths-scores", async (_req, res) => {
    try { res.json(await storage.getMathsScores()); }
    catch { res.status(500).json({ message: "Failed to fetch scores" }); }
  });
  app.post("/api/maths-scores", async (req, res) => {
    try {
      const result = req.body as Record<string, unknown>;
      if (!result || typeof result !== "object") return res.status(400).json({ message: "Invalid body" });
      res.status(201).json(await storage.saveMathsScore(result));
    } catch { res.status(500).json({ message: "Failed to save score" }); }
  });
  app.delete("/api/maths-scores", async (req, res) => {
    try {
      const { confirm } = req.body as { confirm?: boolean };
      if (confirm !== true) return res.status(400).json({ message: "Must send confirm: true" });
      await storage.clearMathsScores();
      res.json({ ok: true });
    } catch { res.status(500).json({ message: "Failed to clear scores" }); }
  });

  // ── Subway Diorama Project ──────────────────────────────────────────────
  app.get("/api/subway/all", async (_req, res) => {
    try { res.json(await storage.getAllSubwayProgress()); }
    catch { res.status(500).json({ message: "Failed to fetch subway progress" }); }
  });

  app.get("/api/subway/:pupilId", async (req, res) => {
    try {
      const data = await storage.getSubwayProgress(req.params.pupilId);
      if (!data) return res.status(404).json({ message: "No progress found" });
      res.json(data);
    } catch { res.status(500).json({ message: "Failed to fetch subway progress" }); }
  });

  app.put("/api/subway/:pupilId", async (req, res) => {
    try {
      const { stuck, session1, session2, session3 } = req.body as {
        stuck?: boolean;
        session1?: unknown;
        session2?: unknown;
        session3?: unknown;
      };
      const updated = await storage.upsertSubwayProgress(req.params.pupilId, {
        ...(stuck !== undefined && { stuck }),
        ...(session1 !== undefined && { session1: session1 as any }),
        ...(session2 !== undefined && { session2: session2 as any }),
        ...(session3 !== undefined && { session3: session3 as any }),
      });
      res.json(updated);
    } catch { res.status(500).json({ message: "Failed to save subway progress" }); }
  });

  // ── App Store (key-value, used by Class Jobs etc) ───────────────────────
  app.get("/api/store", async (req, res) => {
    try {
      const prefix = (req.query.prefix as string) ?? "";
      res.json(await storage.getStoreByPrefix(prefix));
    } catch { res.status(500).json({ message: "Failed to fetch store" }); }
  });
  app.get("/api/store/:key", async (req, res) => {
    try {
      const value = await storage.getStoreValue(req.params.key);
      if (value === null) return res.status(404).json({ message: "Key not found" });
      res.json({ value });
    } catch { res.status(500).json({ message: "Failed to fetch store value" }); }
  });
  app.put("/api/store/:key", async (req, res) => {
    try {
      const { value } = req.body as { value: unknown };
      if (value === undefined) return res.status(400).json({ message: "Missing value" });
      await storage.setStoreValue(req.params.key, value);
      res.json({ ok: true });
    } catch { res.status(500).json({ message: "Failed to set store value" }); }
  });

  return httpServer;
}
