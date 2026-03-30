import type { Pack } from "../types";

export const defaultPacks: Pack[] = [
  {
    id: "early-number-sense",
    title: "Early Level — Number Sense Starter",
    description:
      "Gentle introduction to number, counting, grouping, and time for Early Level learners. Suitable for P1–P2.",
    cfeLevel: "early",
    organisers: ["Number, money and measure"],
    topics: ["Counting", "Grouping", "Arrays", "Time"],
    tags: ["early-level", "number", "starter", "whole-class"],
    defaultTier: "support",
    origin: "default",
    sessions: [
      {
        id: "early-ns-s1",
        title: "Counting and grouping warm-up",
        estimatedMinutes: 15,
        blocks: [
          {
            id: "early-ns-s1-b1",
            renderer: "dailyStarter",
            title: "Daily Starter",
            type: "practice",
            teacherNotes: "Use support tier. Focus on 2s, 5s and 10s tables.",
          },
          {
            id: "early-ns-s1-b2",
            renderer: "arrayLab",
            title: "Arrays — rows and groups",
            type: "explore",
            teacherNotes: "Start with 2×5 or 3×4. Ask: how many altogether?",
          },
        ],
      },
    ],
  },

  {
    id: "first-mult-arrays",
    title: "First Level — Multiplication & Arrays",
    description:
      "Builds multiplication fluency and conceptual understanding of arrays, commutative law, and inverse operations.",
    cfeLevel: "first",
    organisers: ["Number, money and measure"],
    topics: ["Multiplication", "Division", "Arrays", "Inverse operations"],
    tags: ["first-level", "multiplication", "arrays", "whole-class"],
    defaultTier: "core",
    origin: "default",
    sessions: [
      {
        id: "first-ma-s1",
        title: "Multiplication facts and arrays",
        estimatedMinutes: 20,
        blocks: [
          {
            id: "first-ma-s1-b1",
            renderer: "dailyStarter",
            title: "Warm-up starter",
            type: "practice",
            teacherNotes: "Core tier. Covers times, divide, array, inverse, and time questions.",
          },
          {
            id: "first-ma-s1-b2",
            renderer: "arrayLab",
            title: "Arrays & Inverse",
            type: "explore",
            teacherNotes:
              "Use the commutative swap. Show sharing and grouping views for division.",
          },
          {
            id: "first-ma-s1-b3",
            renderer: "quickCheck",
            title: "Multiplication exit check",
            type: "check",
            taskRef: "multiplication",
            teacherNotes: "Choose Multiplication strand in Quick Checks.",
          },
        ],
      },
    ],
  },

  {
    id: "first-fractions",
    title: "First Level — Fractions Foundations",
    description:
      "Visual fraction work using wall, pizzas, and fractions of a quantity. Supports concrete → pictorial → abstract progression.",
    cfeLevel: "first",
    organisers: ["Number, money and measure"],
    topics: ["Fractions", "Equivalence", "Fractions of a quantity"],
    tags: ["first-level", "fractions", "visual", "whole-class"],
    defaultTier: "core",
    origin: "default",
    sessions: [
      {
        id: "first-frac-s1",
        title: "Fraction Wall and Pizza exploration",
        estimatedMinutes: 20,
        blocks: [
          {
            id: "first-frac-s1-b1",
            renderer: "dailyStarter",
            title: "Warm-up starter",
            type: "practice",
          },
          {
            id: "first-frac-s1-b2",
            renderer: "fractionLab",
            title: "Fractions Lab",
            type: "explore",
            teacherNotes:
              "Start with Fraction Wall. Use Show Equivalences. Move to Pizzas for concrete shading.",
          },
          {
            id: "first-frac-s1-b3",
            renderer: "quickCheck",
            title: "Fractions exit check",
            type: "check",
            taskRef: "fractions",
          },
        ],
      },
    ],
  },

  {
    id: "first-second-time",
    title: "First/Second — Time & Timetables",
    description:
      "Analogue and digital time, quarter hours, 5-minute intervals, and reading timetables. Suitable for P3–P5.",
    cfeLevel: "mixed",
    organisers: ["Number, money and measure"],
    topics: ["Time", "Analogue clock", "Digital time", "Timetables", "Calendar"],
    tags: ["first-level", "second-level", "time", "calendar", "whole-class"],
    defaultTier: "core",
    origin: "default",
    sessions: [
      {
        id: "fst-time-s1",
        title: "Reading analogue and digital time",
        estimatedMinutes: 25,
        blocks: [
          {
            id: "fst-time-s1-b1",
            renderer: "dailyStarter",
            title: "Warm-up starter",
            type: "practice",
          },
          {
            id: "fst-time-s1-b2",
            renderer: "timeLab",
            title: "Time Lab",
            type: "explore",
            teacherNotes:
              "Use Colour Clock first. Toggle the colour overlay to support quarter-to/past understanding.",
          },
          {
            id: "fst-time-s1-b3",
            renderer: "calendarTimetable",
            title: "Calendar & Timetable",
            type: "apply",
            teacherNotes: "Use the Timetable tab for real-context duration and ordering questions.",
          },
          {
            id: "fst-time-s1-b4",
            renderer: "quickCheck",
            title: "Time exit check",
            type: "check",
            taskRef: "time",
          },
        ],
      },
    ],
  },

  {
    id: "mixed-quick-checks",
    title: "Mixed — Quick Checks Circuit",
    description:
      "A flexible circuit of quick checks across all numeracy strands. Use for retrieval, revision, or assessment preparation.",
    cfeLevel: "mixed",
    organisers: ["Number, money and measure", "Shape, position and movement"],
    topics: ["Multiplication", "Division", "Fractions", "Time", "Place Value", "Mixed"],
    tags: ["retrieval", "assessment", "mixed", "all-levels", "quick"],
    defaultTier: "mixed",
    origin: "default",
    sessions: [
      {
        id: "mqc-s1",
        title: "Full-strand quick check circuit",
        estimatedMinutes: 20,
        blocks: [
          {
            id: "mqc-s1-b1",
            renderer: "quickCheck",
            title: "Multiplication check",
            type: "check",
            taskRef: "multiplication",
          },
          {
            id: "mqc-s1-b2",
            renderer: "quickCheck",
            title: "Division check",
            type: "check",
            taskRef: "division",
          },
          {
            id: "mqc-s1-b3",
            renderer: "quickCheck",
            title: "Fractions check",
            type: "check",
            taskRef: "fractions",
          },
          {
            id: "mqc-s1-b4",
            renderer: "quickCheck",
            title: "Time check",
            type: "check",
            taskRef: "time",
          },
          {
            id: "mqc-s1-b5",
            renderer: "quickCheck",
            title: "Place Value check",
            type: "check",
            taskRef: "placeValue",
          },
          {
            id: "mqc-s1-b6",
            renderer: "quickCheck",
            title: "Mixed strand check",
            type: "check",
            taskRef: "mixed",
          },
        ],
      },
    ],
  },
];
