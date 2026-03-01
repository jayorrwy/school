import type { LiteracyQuestion, DifficultyLevel, ConfidenceLevel, DifficultyMode, SessionResponse } from "./types";
import { LEVEL_ORDER, SESSION_MAX_QUESTIONS } from "./constants";

interface SkillState {
  level:           DifficultyLevel;
  streak:          number;
  consecutiveWrong: number;
  totalAnswered:   number;
  sureWrong:       boolean;
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export class AdaptiveEngine {
  private pool:        LiteracyQuestion[];
  private mode:        DifficultyMode;
  private fixedLevel:  DifficultyLevel;
  private skillState:  Map<string, SkillState> = new Map();
  private answered:    Set<string> = new Set();
  private responses:   SessionResponse[] = [];
  private skillOrder:  string[];
  private rrIndex:     number = 0;
  private maxStreak:   number = 0;
  private curStreak:   number = 0;
  private startLevel:  DifficultyLevel;

  constructor(pool: LiteracyQuestion[], mode: DifficultyMode, fixedLevel: DifficultyLevel = "Core") {
    this.pool       = pool;
    this.mode       = mode;
    this.fixedLevel = fixedLevel;
    this.startLevel = fixedLevel;

    const tags = Array.from(new Set(pool.map((q) => q.skillTag)));
    this.skillOrder = shuffle(tags);

    for (const tag of tags) {
      this.skillState.set(tag, {
        level:            mode === "Fixed" ? fixedLevel : "Core",
        streak:           0,
        consecutiveWrong: 0,
        totalAnswered:    0,
        sureWrong:        false,
      });
    }
  }

  private getLevel(tag: string): DifficultyLevel {
    if (this.mode === "Fixed") return this.fixedLevel;
    return this.skillState.get(tag)?.level ?? "Core";
  }

  private questionsFor(tag: string, level: DifficultyLevel): LiteracyQuestion[] {
    return this.pool.filter(
      (q) => q.skillTag === tag && q.difficultyLevel === level && !this.answered.has(q.id)
    );
  }

  nextQuestion(): LiteracyQuestion | null {
    if (this.isComplete()) return null;

    const totalTags = this.skillOrder.length;
    let attempts = 0;

    while (attempts < totalTags) {
      const tag = this.skillOrder[(this.rrIndex + attempts) % totalTags];
      const level = this.getLevel(tag);

      let qs = this.questionsFor(tag, level);

      if (qs.length === 0 && this.mode === "Adaptive") {
        const idx = LEVEL_ORDER.indexOf(level);
        for (let d = 1; d <= 2; d++) {
          const alt = LEVEL_ORDER[idx + d] ?? LEVEL_ORDER[idx - d];
          if (alt) { qs = this.questionsFor(tag, alt); if (qs.length) break; }
        }
      }

      if (qs.length > 0) {
        this.rrIndex = (this.rrIndex + attempts + 1) % totalTags;
        return qs[Math.floor(Math.random() * qs.length)];
      }
      attempts++;
    }

    return null;
  }

  recordAnswer(
    q: LiteracyQuestion,
    givenAnswer: string,
    isCorrect: boolean,
    confidence: ConfidenceLevel,
    timeMs: number
  ): { levelChange: string | null; isProbe: boolean } {
    this.answered.add(q.id);

    if (isCorrect) { this.curStreak++; this.maxStreak = Math.max(this.maxStreak, this.curStreak); }
    else { this.curStreak = 0; }

    const state = this.skillState.get(q.skillTag);
    let levelChange: string | null = null;
    let isProbe = false;

    if (state) {
      state.totalAnswered++;

      if (this.mode === "Adaptive") {
        if (isCorrect) {
          state.consecutiveWrong = 0;
          state.streak++;
          if (state.streak >= 2 && confidence !== "guess" && state.level !== "Challenge") {
            const nextIdx = LEVEL_ORDER.indexOf(state.level) + 1;
            if (nextIdx < LEVEL_ORDER.length) {
              state.level = LEVEL_ORDER[nextIdx];
              state.streak = 0;
              isProbe = true;
              levelChange = `Level up! Trying a ${state.level} question 🚀`;
            }
          }
        } else {
          state.streak = 0;
          state.consecutiveWrong++;
          if (confidence === "sure") state.sureWrong = true;

          if ((state.consecutiveWrong >= 2 || (confidence === "sure" && !isCorrect)) && state.level !== "Support") {
            const prevIdx = LEVEL_ORDER.indexOf(state.level) - 1;
            if (prevIdx >= 0) {
              state.level = LEVEL_ORDER[prevIdx];
              state.consecutiveWrong = 0;
              state.streak = 0;
              isProbe = true;
              levelChange = "Let's try an easier one 💪";
            }
          }
        }
      }
    }

    this.responses.push({
      questionId:      q.id,
      givenAnswer,
      isCorrect,
      confidence,
      timeMs,
      difficultyLevel: q.difficultyLevel,
      isProbe,
      skillTag:        q.skillTag,
      area:            q.area,
      misconceptionTag: q.misconceptionTag,
    });

    return { levelChange, isProbe };
  }

  getResponses(): SessionResponse[] { return this.responses; }
  getTotalAnswered(): number        { return this.responses.length; }
  getMaxStreak(): number            { return this.maxStreak; }
  getCurrentStreak(): number        { return this.curStreak; }

  getScore(): { correct: number; total: number } {
    return {
      correct: this.responses.filter((r) => r.isCorrect).length,
      total:   this.responses.length,
    };
  }

  getAreaBreakdown(): Record<string, { correct: number; total: number }> {
    const out: Record<string, { correct: number; total: number }> = {};
    for (const r of this.responses) {
      if (!out[r.area]) out[r.area] = { correct: 0, total: 0 };
      out[r.area].total++;
      if (r.isCorrect) out[r.area].correct++;
    }
    return out;
  }

  isComplete(): boolean {
    return this.responses.length >= SESSION_MAX_QUESTIONS || this.nextQuestionExists() === false;
  }

  private nextQuestionExists(): boolean {
    for (const tag of this.skillOrder) {
      const level = this.getLevel(tag);
      if (this.questionsFor(tag, level).length > 0) return true;
      if (this.mode === "Adaptive") {
        for (const alt of LEVEL_ORDER) {
          if (alt !== level && this.questionsFor(tag, alt).length > 0) return true;
        }
      }
    }
    return false;
  }
}
