export interface FractionItem {
  frac: string;
  num: number;
  den: number;
  of: number;
  ans: number;
}

export const FN_SUPPORT: FractionItem[] = [
  { frac: "½",  num: 1, den: 2, of: 10, ans: 5  },
  { frac: "½",  num: 1, den: 2, of: 8,  ans: 4  },
  { frac: "¼",  num: 1, den: 4, of: 12, ans: 3  },
  { frac: "¼",  num: 1, den: 4, of: 20, ans: 5  },
  { frac: "⅓",  num: 1, den: 3, of: 9,  ans: 3  },
  { frac: "⅓",  num: 1, den: 3, of: 12, ans: 4  },
  { frac: "¾",  num: 3, den: 4, of: 8,  ans: 6  },
  { frac: "¾",  num: 3, den: 4, of: 12, ans: 9  },
];

export const FN_CORE: FractionItem[] = [
  { frac: "½",  num: 1, den: 2, of: 18, ans: 9  },
  { frac: "½",  num: 1, den: 2, of: 24, ans: 12 },
  { frac: "¼",  num: 1, den: 4, of: 16, ans: 4  },
  { frac: "¼",  num: 1, den: 4, of: 24, ans: 6  },
  { frac: "¾",  num: 3, den: 4, of: 20, ans: 15 },
  { frac: "¾",  num: 3, den: 4, of: 24, ans: 18 },
  { frac: "⅓",  num: 1, den: 3, of: 15, ans: 5  },
  { frac: "⅓",  num: 1, den: 3, of: 21, ans: 7  },
];

export const FN_CHALLENGE: FractionItem[] = [
  { frac: "½",  num: 1, den: 2, of: 66, ans: 33 },
  { frac: "¼",  num: 1, den: 4, of: 60, ans: 15 },
  { frac: "¾",  num: 3, den: 4, of: 60, ans: 45 },
  { frac: "⅓",  num: 1, den: 3, of: 48, ans: 16 },
  { frac: "¾",  num: 3, den: 4, of: 80, ans: 60 },
];

export function getFractionPool(level: "support" | "core" | "challenge"): FractionItem[] {
  if (level === "support") return FN_SUPPORT;
  if (level === "challenge") return FN_CHALLENGE;
  return FN_CORE;
}
