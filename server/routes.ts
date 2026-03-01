import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { insertCheckinSchema } from "@shared/schema";

const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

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
        return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join('.') });
      res.status(500).json({ message: "Failed to save score" });
    }
  });

  // ── PUPILS ────────────────────────────────────────────────────────────────
  app.get("/api/pupils", async (_req, res) => {
    try { res.json(await storage.getPupils()); }
    catch { res.status(500).json({ message: "Failed to fetch pupils" }); }
  });

  // ── CHECKINS ──────────────────────────────────────────────────────────────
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
      if (!from || !to) return res.status(400).json({ message: "from and to are required" });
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
      if (err instanceof z.ZodError)
        return res.status(400).json({ message: err.errors[0].message });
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
    catch { res.status(500).json({ message: "Failed to delete check-in" }); }
  });

  // ── EMOTION IMAGES ────────────────────────────────────────────────────────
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
      if (!imageData || !mimeType) return res.status(400).json({ message: "imageData and mimeType are required" });
      if (imageData.length > MAX_IMAGE_BYTES) return res.status(413).json({ message: "Image too large (max 3 MB)" });
      const allowedTypes = ["image/png", "image/jpeg", "image/webp", "image/gif"];
      if (!allowedTypes.includes(mimeType)) return res.status(400).json({ message: "Unsupported image type" });
      const sizeBytes = Math.round(imageData.length * 0.75);
      await storage.upsertEmotionImage({ emotionKey: req.params.key, imageData, mimeType, sizeBytes });
      res.json({ ok: true, sizeBytes });
    } catch { res.status(500).json({ message: "Failed to save image" }); }
  });

  app.delete("/api/insideout/:key", async (req, res) => {
    try { await storage.deleteEmotionImage(req.params.key); res.json({ ok: true }); }
    catch { res.status(500).json({ message: "Failed to delete image" }); }
  });

  return httpServer;
}
