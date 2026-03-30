import type { Level } from "../types";
import { getFractionPool } from "./fractionPools";
import { TABLES_BY_LEVEL, pickFrom } from "./dailyStarterSets";

export interface QuickItem {
  q: string;
  a: string;
}

export interface QuickCheckStrand {
  id: string;
  name: string;
  icon: string;
  color: string;
  generateItems: (level: Level) => QuickItem[];
}

export const quickCheckBank: QuickCheckStrand[] = [
  {
    id: "multiplication",
    name: "Multiplication",
    icon: "✖️",
    color: "#4f46e5",
    generateItems: (level) => {
      const tables = TABLES_BY_LEVEL[level];
      return Array.from({ length: 6 }, () => {
        const t = pickFrom(tables);
        const b = pickFrom([2, 3, 4, 5, 6, 7, 8, 9, 10]);
        return { q: `${t} × ${b} = ?`, a: String(t * b) };
      });
    },
  },
  {
    id: "division",
    name: "Division",
    icon: "➗",
    color: "#0284c7",
    generateItems: (level) => {
      const tables = TABLES_BY_LEVEL[level];
      return Array.from({ length: 6 }, () => {
        const t = pickFrom(tables);
        const b = pickFrom([2, 3, 4, 5, 6, 7, 8, 9, 10]);
        return { q: `${t * b} ÷ ${t} = ?`, a: String(b) };
      });
    },
  },
  {
    id: "fractions",
    name: "Fractions",
    icon: "🍕",
    color: "#0d9488",
    generateItems: (level) => {
      const pool = getFractionPool(level);
      return Array.from({ length: 6 }, () => {
        const item = pickFrom(pool);
        return { q: `Find ${item.frac} of ${item.of}`, a: String(item.ans) };
      });
    },
  },
  {
    id: "time",
    name: "Time",
    icon: "⏰",
    color: "#d97706",
    generateItems: (level) => {
      const types = level === "support" ? [0, 15, 30, 45] : [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];
      return Array.from({ length: 6 }, () => {
        const h = Math.floor(Math.random() * 12) + 1;
        const m = pickFrom(types);
        const label =
          m === 0 ? `${h} o'clock`
          : m === 30 ? `half past ${h}`
          : m === 15 ? `quarter past ${h}`
          : m === 45 ? `quarter to ${(h % 12) + 1}`
          : m < 30 ? `${m} past ${h}`
          : `${60 - m} to ${(h % 12) + 1}`;
        return { q: `Write ${label} in digital`, a: `${h}:${String(m).padStart(2, "0")}` };
      });
    },
  },
  {
    id: "placeValue",
    name: "Place Value",
    icon: "🔢",
    color: "#7c3aed",
    generateItems: (level) => {
      return Array.from({ length: 6 }, () => {
        const n =
          level === "support"
            ? Math.floor(Math.random() * 100) + 1
            : level === "core"
            ? Math.floor(Math.random() * 900) + 100
            : Math.floor(Math.random() * 9000) + 1000;
        const options: QuickItem[] = [
          { q: `What is the tens digit of ${n}?`, a: String(Math.floor(n / 10) % 10) },
          { q: `What is ${n} rounded to the nearest 10?`, a: String(Math.round(n / 10) * 10) },
          { q: `What is 10 more than ${n}?`, a: String(n + 10) },
        ];
        return pickFrom(options);
      });
    },
  },
  {
    id: "mixed",
    name: "Mixed",
    icon: "⭐",
    color: "#16a34a",
    generateItems: (level) => {
      const tables = TABLES_BY_LEVEL[level];
      const pool = getFractionPool(level);
      const arr: QuickItem[] = [];
      const t = pickFrom(tables);
      const b = pickFrom([2, 3, 4, 5, 6, 7, 8, 9, 10]);
      arr.push({ q: `${t} × ${b} = ?`, a: String(t * b) });
      const t2 = pickFrom(tables);
      const b2 = pickFrom([2, 3, 4, 5, 6, 7, 8, 9, 10]);
      arr.push({ q: `${t2 * b2} ÷ ${t2} = ?`, a: String(b2) });
      const fq = pickFrom(pool);
      arr.push({ q: `Find ${fq.frac} of ${fq.of}`, a: String(fq.ans) });
      arr.push({ q: `If ${t} × ${b} = ${t * b}, then ${t * b} ÷ ${b} = ?`, a: String(t) });
      const n = Math.floor(Math.random() * 900) + 100;
      arr.push({ q: `What is 10 more than ${n}?`, a: String(n + 10) });
      const h = Math.floor(Math.random() * 12) + 1;
      arr.push({ q: `Write half past ${h} in digital`, a: `${h}:30` });
      return arr;
    },
  },
];
