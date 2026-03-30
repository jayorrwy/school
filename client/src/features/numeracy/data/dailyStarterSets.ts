import type { Level } from "../types";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

export function pickFrom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function shuffleArr<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5);
}

// ---------------------------------------------------------------------------
// Tables per level — used by daily starter and quick checks
// ---------------------------------------------------------------------------

export const TABLES_BY_LEVEL: Record<Level, number[]> = {
  support: [2, 5, 10],
  core: [2, 3, 4, 5, 10],
  challenge: [2, 3, 4, 5, 6, 7, 8, 9, 10],
};

// ---------------------------------------------------------------------------
// Starter question generation
// ---------------------------------------------------------------------------

export interface StarterQuestion {
  type: "times" | "divide" | "array" | "inverse" | "time";
  question: string;
  answer: string;
  hint?: string;
}

export function genStarterQuestions(level: Level): StarterQuestion[] {
  const tables = TABLES_BY_LEVEL[level];
  const qs: StarterQuestion[] = [];

  // Q1 — multiplication recall
  const t1 = pickFrom(tables);
  const b1 = pickFrom([2, 3, 4, 5, 6, 7, 8, 9, 10]);
  qs.push({ type: "times", question: `${t1} × ${b1} = ?`, answer: `${t1 * b1}` });

  // Q2 — division recall
  const t2 = pickFrom(tables);
  const b2 = pickFrom([2, 3, 4, 5, 6, 7, 8, 9, 10]);
  qs.push({
    type: "divide",
    question: `${t2 * b2} ÷ ${t2} = ?`,
    answer: `${b2}`,
    hint: `Think: ${t2} × ? = ${t2 * b2}`,
  });

  // Q3 — array (rows × cols)
  const rows = pickFrom([2, 3, 4, 5]);
  const cols = pickFrom([2, 3, 4, 5, 6]);
  const sentence = `${rows} × ${cols} = ${rows * cols}`;
  qs.push({
    type: "array",
    question: `${rows} rows, ${cols} columns. Which multiplication?`,
    answer: sentence,
    hint: `${rows} × ${cols}`,
  });

  // Q4 — inverse
  const t3 = pickFrom(tables);
  const b3 = pickFrom([2, 3, 4, 5, 6, 7, 8, 9, 10]);
  qs.push({
    type: "inverse",
    question: `If ${t3} × ${b3} = ${t3 * b3}, then ${t3 * b3} ÷ ${t3} = ?`,
    answer: `${b3}`,
    hint: "Use the inverse!",
  });

  // Q5 — time
  const timesByLevel: Record<Level, string[]> = {
    support: ["o'clock", "half past"],
    core: ["o'clock", "half past", "quarter past", "quarter to"],
    challenge: [
      "o'clock", "half past", "quarter past", "quarter to",
      "5 past", "10 past", "20 past", "25 past",
      "5 to", "10 to", "20 to", "25 to",
    ],
  };
  const timeType = pickFrom(timesByLevel[level]);
  const hr = pickFrom([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);

  let timeStr: string;
  let timeAns: string;
  if (timeType === "o'clock") {
    timeStr = `${hr} o'clock`;
    timeAns = `${hr}:00`;
  } else if (timeType === "half past") {
    timeStr = `half past ${hr}`;
    timeAns = `${hr}:30`;
  } else if (timeType === "quarter past") {
    timeStr = `quarter past ${hr}`;
    timeAns = `${hr}:15`;
  } else if (timeType === "quarter to") {
    timeStr = `quarter to ${(hr % 12) + 1}`;
    timeAns = `${(hr % 12) + 1}:45`;
  } else {
    // "N past" or "N to" formats
    const parts = timeType.split(" ");
    const mins = parseInt(parts[0], 10);
    if (parts[1] === "past") {
      timeStr = `${timeType} ${hr}`;
      timeAns = `${hr}:${String(mins).padStart(2, "0")}`;
    } else {
      timeStr = `${timeType} ${(hr % 12) + 1}`;
      timeAns = `${(hr % 12) + 1}:${String(60 - mins).padStart(2, "0")}`;
    }
  }

  qs.push({ type: "time", question: `Write ${timeStr} in digital`, answer: timeAns });

  return qs;
}
