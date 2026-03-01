import { readFileSync, existsSync } from "fs";
import { join } from "path";
import { db } from "./db";
import { literacyQuestions } from "../shared/schema";
import { sql } from "drizzle-orm";

const PACK_FILE = join(
  process.cwd(),
  "attached_assets",
  "P4a_Literacy_Pack1_Spelling_Grammar_HUGE_v4_FINAL_1772395489237.txt"
);

const EXPECTED_COUNT = 7173;
const BATCH_SIZE = 150;

export async function seedLiteracyPack(): Promise<void> {
  if (!existsSync(PACK_FILE)) {
    console.log(`[literacy-seed] Pack file not found at ${PACK_FILE} — skipping seed`);
    return;
  }

  const [{ count }] = await db
    .select({ count: sql<number>`cast(count(*) as int)` })
    .from(literacyQuestions);

  if (count >= EXPECTED_COUNT) {
    console.log(`[literacy-seed] Already seeded ${count} questions — skipping`);
    return;
  }

  console.log(`[literacy-seed] Seeding literacy questions from pack file...`);

  const raw = readFileSync(PACK_FILE, "utf8");
  const lines = raw.split("\n");

  const questions: (typeof literacyQuestions.$inferInsert)[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("{")) continue;
    let parsed: Record<string, unknown>;
    try { parsed = JSON.parse(trimmed); } catch { continue; }
    if ("metadata" in parsed) continue;

    const id = parsed.id as string;
    if (!id) continue;

    questions.push({
      id,
      packId:               parsed.pack_id as string ?? "PACK1_SPELLING_GRAMMAR",
      stage:                parsed.stage as string ?? "P4",
      area:                 parsed.area as string,
      cfeCode:              parsed.cfeCode as string ?? null,
      skillTag:             parsed.skillTag as string,
      impactLevel:          parsed.impactLevel as string ?? null,
      difficultyLevel:      parsed.difficultyLevel as string,
      type:                 parsed.type as string,
      prompt:               parsed.prompt as string,
      choices:              Array.isArray(parsed.choices) ? parsed.choices : null,
      answer:               parsed.answer as string,
      acceptedAnswers:      Array.isArray(parsed.acceptedAnswers) ? parsed.acceptedAnswers : null,
      hint:                 parsed.hint as string ?? null,
      misconceptionTag:     parsed.misconceptionTag as string ?? null,
      prerequisiteSkillTag: parsed.prerequisiteSkillTag as string ?? null,
    });
  }

  let seeded = 0;
  for (let i = 0; i < questions.length; i += BATCH_SIZE) {
    const batch = questions.slice(i, i + BATCH_SIZE);
    await db
      .insert(literacyQuestions)
      .values(batch)
      .onConflictDoNothing();
    seeded += batch.length;
  }

  console.log(`[literacy-seed] Seeded ${seeded} literacy questions (${questions.length} parsed)`);
}
