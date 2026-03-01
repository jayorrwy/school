export type MarkerType = "GLASGOW_MIDTERM" | "GLASGOW_PUBLIC" | "SCOT_BANK" | "EVENT" | "NOTE";

export interface Marker {
  date: string;
  type: MarkerType;
  label: string;
}

export interface TermRange {
  from: string;
  to: string;
  label: string;
}

export interface CalQuestion {
  text: string;
  answer: string;
  hint?: string;
}

export const TERM_RANGES: TermRange[] = [
  { from: "2026-01-05", to: "2026-02-13", label: "Term 3 (Glasgow)" },
  { from: "2026-02-23", to: "2026-04-02", label: "Term 4 (Glasgow)" },
  { from: "2026-04-20", to: "2026-05-22", label: "Term 5 (Glasgow)" },
  { from: "2026-06-01", to: "2026-06-25", label: "Term 6 (Glasgow)" },
];

export const MARKERS: Marker[] = [
  { date: "2026-02-16", type: "GLASGOW_MIDTERM", label: "February mid-term break (Day 1)" },
  { date: "2026-02-17", type: "GLASGOW_MIDTERM", label: "February mid-term break (Day 2)" },
  { date: "2026-02-18", type: "GLASGOW_MIDTERM", label: "In-service day (schools closed)" },
  { date: "2026-05-04", type: "GLASGOW_PUBLIC",  label: "May Day (Glasgow public holiday)" },
  { date: "2026-05-25", type: "GLASGOW_PUBLIC",  label: "Spring Holiday (Glasgow)" },
  { date: "2026-07-20", type: "GLASGOW_PUBLIC",  label: "Glasgow Fair (public holiday)" },
  { date: "2026-09-28", type: "GLASGOW_PUBLIC",  label: "Autumn public holiday (Glasgow)" },
  { date: "2026-01-01", type: "SCOT_BANK", label: "New Year's Day" },
  { date: "2026-01-02", type: "SCOT_BANK", label: "2nd January (Bank holiday)" },
  { date: "2026-04-03", type: "SCOT_BANK", label: "Good Friday (Bank holiday)" },
  { date: "2026-05-04", type: "SCOT_BANK", label: "Early May bank holiday" },
  { date: "2026-05-25", type: "SCOT_BANK", label: "Spring bank holiday" },
  { date: "2026-08-03", type: "SCOT_BANK", label: "Summer bank holiday" },
  { date: "2026-11-30", type: "SCOT_BANK", label: "St Andrew's Day (Bank holiday)" },
  { date: "2026-12-25", type: "SCOT_BANK", label: "Christmas Day (Bank holiday)" },
  { date: "2026-12-28", type: "SCOT_BANK", label: "Boxing Day — substitute (Bank holiday)" },
  { date: "2026-02-10", type: "EVENT", label: "Safer Internet Day (UK)" },
  { date: "2026-03-05", type: "EVENT", label: "World Book Day (UK & Ireland)" },
  { date: "2026-03-20", type: "EVENT", label: "Red Nose Day / Comic Relief" },
  { date: "2026-11-20", type: "EVENT", label: "BBC Children in Need (Appeal Night)" },
  { date: "2026-11-15", type: "EVENT", label: "Book Week Scotland (starts)" },
  { date: "2026-11-21", type: "EVENT", label: "Book Week Scotland (ends)" },
  { date: "2026-01-25", type: "EVENT", label: "Burns Night (Scotland)" },
  { date: "2026-11-11", type: "EVENT", label: "Remembrance Day (UK)" },
  { date: "2026-09-25", type: "NOTE", label: "September weekend holiday (Day 1)" },
  { date: "2026-09-28", type: "NOTE", label: "September weekend holiday (Day 2)" },
  { date: "2026-10-12", type: "NOTE", label: "October week holiday (Day 1)" },
  { date: "2026-10-16", type: "NOTE", label: "October week holiday (Day 5)" },
  { date: "2026-12-18", type: "NOTE", label: "Schools close (Christmas break begins)" },
  { date: "2026-12-21", type: "NOTE", label: "Christmas holidays begin" },
];

// Pre-computed questions for each month of 2026 (verified against actual 2026 calendar)
// Jan 1 2026 = Thursday
export const QUESTIONS_2026: Record<number, CalQuestion[]> = {
  0: [ // January 2026 — starts Thursday; 31 days
    { text: "How many days are in January 2026?", answer: "31" },
    { text: "How many Saturdays are in January 2026?", answer: "5", hint: "Start from the 3rd" },
    { text: "What day of the week is 25th January 2026? (Burns Night 🎵)", answer: "Sunday" },
    { text: "How many weekend days (Sat + Sun) are in January 2026?", answer: "9" },
    { text: "Highlight all multiples of 5 in January 2026. How many are there?", answer: "6", hint: "5, 10, 15, 20, 25, 30" },
    { text: "Which marked dates happen in January 2026?", answer: "New Year's Day (1st), 2nd January bank holiday, Term 3 starts (5th), Burns Night (25th)" },
    { text: "Is 25th January 2026 (Burns Night) a weekday or a weekend?", answer: "Weekend — it's a Sunday" },
    { text: "What day of the week is 1st January 2026?", answer: "Thursday" },
  ],
  1: [ // February 2026 — starts Sunday; 28 days
    { text: "How many days are in February 2026?", answer: "28" },
    { text: "How many Wednesdays are in February 2026?", answer: "4", hint: "Check 4th, 11th, 18th, 25th" },
    { text: "How many Saturdays are in February 2026?", answer: "4", hint: "7th, 14th, 21st, 28th" },
    { text: "What day of the week is 10th February 2026? (Safer Internet Day 💻)", answer: "Tuesday" },
    { text: "How many weekend days (Sat + Sun) are in February 2026?", answer: "8" },
    { text: "Highlight all multiples of 5. How many dates are highlighted?", answer: "5", hint: "5, 10, 15, 20, 25" },
    { text: "Which marked dates happen in February 2026?", answer: "Safer Internet Day (10th), mid-term break (16th–17th), in-service day (18th)" },
    { text: "Is 23rd February 2026 a weekday or a weekend?", answer: "Weekday — it's a Monday" },
  ],
  2: [ // March 2026 — starts Sunday; 31 days
    { text: "How many days are in March 2026?", answer: "31" },
    { text: "How many Tuesdays are in March 2026?", answer: "5", hint: "3rd, 10th, 17th, 24th, 31st" },
    { text: "What day of the week is 5th March 2026? (World Book Day 📚)", answer: "Thursday" },
    { text: "What day of the week is 20th March 2026? (Red Nose Day 🤡)", answer: "Friday" },
    { text: "How many weekend days (Sat + Sun) are in March 2026?", answer: "9" },
    { text: "Highlight all multiples of 5. How many dates?", answer: "6", hint: "5, 10, 15, 20, 25, 30" },
    { text: "Which marked events happen in March 2026?", answer: "World Book Day (5th) and Red Nose Day / Comic Relief (20th)" },
  ],
  3: [ // April 2026 — starts Wednesday; 30 days
    { text: "How many days are in April 2026?", answer: "30" },
    { text: "What day of the week is Good Friday, 3rd April 2026?", answer: "Friday" },
    { text: "How many Sundays are in April 2026?", answer: "4", hint: "5th, 12th, 19th, 26th" },
    { text: "How many weekend days (Sat + Sun) are in April 2026?", answer: "8" },
    { text: "Highlight all multiples of 5. How many dates?", answer: "6", hint: "5, 10, 15, 20, 25, 30" },
    { text: "Is 3rd April 2026 (Good Friday) a school day?", answer: "No — it's a bank holiday and school holiday" },
    { text: "Which marked dates happen in April 2026?", answer: "Good Friday bank holiday (3rd), Term 4 ends (2nd)" },
  ],
  4: [ // May 2026 — starts Friday; 31 days
    { text: "How many days are in May 2026?", answer: "31" },
    { text: "What day of the week is May Day, 4th May 2026?", answer: "Monday" },
    { text: "How many Wednesdays are in May 2026?", answer: "4", hint: "6th, 13th, 20th, 27th" },
    { text: "How many weekend days (Sat + Sun) are in May 2026?", answer: "10" },
    { text: "Which marked dates happen in May 2026?", answer: "May Day / bank holiday (4th), Term 5 ends (22nd), Spring Holiday (25th)" },
    { text: "Highlight all multiples of 3. How many are there?", answer: "10", hint: "3, 6, 9, 12, 15, 18, 21, 24, 27, 30" },
    { text: "Is 25th May 2026 (Spring Holiday) a weekday or weekend?", answer: "Weekday — it's a Monday" },
  ],
  5: [ // June 2026 — starts Monday; 30 days
    { text: "How many days are in June 2026?", answer: "30" },
    { text: "How many Mondays are in June 2026?", answer: "5", hint: "1st, 8th, 15th, 22nd, 29th" },
    { text: "How many weekend days (Sat + Sun) are in June 2026?", answer: "8" },
    { text: "What day of the week is 6th June 2026?", answer: "Saturday" },
    { text: "Which marked dates happen in June 2026?", answer: "Term 6 runs through most of June (1st–25th)" },
    { text: "Highlight all multiples of 5. How many dates?", answer: "6", hint: "5, 10, 15, 20, 25, 30" },
    { text: "How many Sundays are in June 2026?", answer: "4", hint: "7th, 14th, 21st, 28th" },
  ],
  6: [ // July 2026 — starts Wednesday; 31 days
    { text: "How many days are in July 2026?", answer: "31" },
    { text: "What day of the week is 20th July 2026? (Glasgow Fair 🎡)", answer: "Monday" },
    { text: "How many Tuesdays are in July 2026?", answer: "4", hint: "7th, 14th, 21st, 28th" },
    { text: "Is 20th July 2026 (Glasgow Fair) a weekday or weekend?", answer: "Weekday — it's a Monday" },
    { text: "What day of the week is 31st July 2026?", answer: "Friday" },
    { text: "How many weekend days (Sat + Sun) are in July 2026?", answer: "8" },
    { text: "Highlight all multiples of 5. How many dates?", answer: "6", hint: "5, 10, 15, 20, 25, 30" },
  ],
  7: [ // August 2026 — starts Saturday; 31 days
    { text: "How many days are in August 2026?", answer: "31" },
    { text: "What day of the week is 3rd August 2026? (Summer bank holiday ☀️)", answer: "Monday" },
    { text: "How many Wednesdays are in August 2026?", answer: "4", hint: "5th, 12th, 19th, 26th" },
    { text: "How many weekend days (Sat + Sun) are in August 2026?", answer: "10" },
    { text: "Highlight all multiples of 5. How many dates?", answer: "6", hint: "5, 10, 15, 20, 25, 30" },
    { text: "Is 3rd August 2026 a weekday or weekend?", answer: "Weekday — it's a Monday (bank holiday)" },
    { text: "What day of the week is 17th August 2026?", answer: "Monday" },
  ],
  8: [ // September 2026 — starts Tuesday; 30 days
    { text: "How many days are in September 2026?", answer: "30" },
    { text: "How many Tuesdays are in September 2026?", answer: "5", hint: "1st, 8th, 15th, 22nd, 29th" },
    { text: "What day of the week is 28th September 2026? (Autumn holiday 🍂)", answer: "Monday" },
    { text: "How many weekend days (Sat + Sun) are in September 2026?", answer: "8" },
    { text: "Which marked dates happen in September 2026?", answer: "September weekend holiday (25th & 28th), Autumn public holiday (28th)" },
    { text: "Highlight all multiples of 5. How many dates?", answer: "6", hint: "5, 10, 15, 20, 25, 30" },
  ],
  9: [ // October 2026 — starts Thursday; 31 days
    { text: "How many days are in October 2026?", answer: "31" },
    { text: "How many Fridays are in October 2026?", answer: "5", hint: "2nd, 9th, 16th, 23rd, 30th" },
    { text: "Which marked dates happen in October 2026?", answer: "October week holiday (12th–16th)" },
    { text: "How many weekend days (Sat + Sun) are in October 2026?", answer: "9" },
    { text: "Highlight all multiples of 5. How many dates?", answer: "6", hint: "5, 10, 15, 20, 25, 30" },
    { text: "Is 12th October 2026 (October holiday) a weekday or weekend?", answer: "Weekday — it's a Monday" },
  ],
  10: [ // November 2026 — starts Sunday; 30 days
    { text: "How many days are in November 2026?", answer: "30" },
    { text: "What day of the week is 11th November 2026? (Remembrance Day 🌺)", answer: "Wednesday" },
    { text: "What day of the week is 30th November 2026? (St Andrew's Day 🏴󠁧󠁢󠁳󠁣󠁴󠁿)", answer: "Monday" },
    { text: "Which marked events happen in November 2026?", answer: "Remembrance Day (11th), Book Week Scotland (15th–21st), Children in Need (20th), St Andrew's Day (30th)" },
    { text: "How many Sundays are in November 2026?", answer: "5", hint: "1st, 8th, 15th, 22nd, 29th" },
    { text: "How many weekend days (Sat + Sun) are in November 2026?", answer: "9" },
    { text: "Highlight all multiples of 5. How many dates?", answer: "6", hint: "5, 10, 15, 20, 25, 30" },
  ],
  11: [ // December 2026 — starts Tuesday; 31 days
    { text: "How many days are in December 2026?", answer: "31" },
    { text: "What day of the week is Christmas Day, 25th December 2026? 🎄", answer: "Friday" },
    { text: "What day of the week is Boxing Day bank holiday, 28th December 2026?", answer: "Monday" },
    { text: "Which marked events happen in December 2026?", answer: "Schools close (18th), Christmas holidays begin (21st), Christmas Day (25th), Boxing Day (28th)" },
    { text: "How many Saturdays are in December 2026?", answer: "4", hint: "5th, 12th, 19th, 26th" },
    { text: "How many weekend days (Sat + Sun) are in December 2026?", answer: "8" },
    { text: "Highlight all multiples of 5. How many dates?", answer: "6", hint: "5, 10, 15, 20, 25, 30" },
  ],
};
