import { useState, useRef } from "react";
import { ArrowLeft, Book, PenTool, Lightbulb, CheckCircle2, ChevronLeft, Eye, EyeOff, RotateCcw, Highlighter, LayoutTemplate, Monitor } from "lucide-react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { BackgroundBlobs } from "@/components/BackgroundBlobs";

// ─── TYPES ───────────────────────────────────────────────────────────────────
type Level = "support" | "core" | "challenge";
type TeachTab = "model" | "annotate" | "frame" | "canvas";

interface WritingPack {
  id: string;
  topic: string;
  li: string;
  sc: string[];
  sections: { title: string; text: string }[];
  frame: { support: string[]; core: string[]; challenge: string[] };
  word_bank: { support: string[]; core: string[]; challenge: string[] };
}

// ─── REPORT PACKS ────────────────────────────────────────────────────────────
const REPORT_PACKS: WritingPack[] = [
  {
    id: "R1", topic: "The Glasgow Subway",
    li: "I can write a non-chronological report using headings, facts and formal language.",
    sc: ["I can write an introduction that gives a general statement.", "I can use headings to organise my facts.", "I can write a conclusion that summarises my report."],
    sections: [
      { title: "Title + Introduction", text: "The Glasgow Subway\n\nThis report is about the Glasgow Subway. It explains what it is and how it helps people travel." },
      { title: "What is it?", text: "The Subway is an underground train system in Glasgow. It travels on a route with stations where people can get on and off." },
      { title: "Why is it useful?", text: "The Subway helps people reach places around the city. Many people use it to travel to school, work and shops." },
      { title: "Conclusion", text: "In summary, the Glasgow Subway is an important way for people to travel around Glasgow." },
    ],
    frame: {
      support: ["Title: ________", "Intro: This report is about ________. It tells you ________.", "Heading 1 (What is it?): One fact is ________. Another fact is ________.", "Heading 2 (Why useful?): It helps because ________. It also ________.", "Conclusion: Overall, ________."],
      core: ["Title", "Intro: general statement + what sections cover", "Heading 1: 3 facts (include 1 generaliser: usually/often/many)", "Heading 2: 3 facts (include a comma list)", "Conclusion: 2 sentences (summary + final interesting point)"],
      challenge: ["As Core, plus a mini glossary (2 words: word = meaning).", "Add a 'Did you know?' sentence (still factual, not opinion)."],
    },
    word_bank: {
      support: ["subway", "train", "station", "tunnel", "city", "travel", "people", "route"],
      core: ["underground", "platform", "passengers", "connects", "usually", "often", "for example", "also"],
      challenge: ["system", "network", "in addition", "therefore", "in summary", "as a result"],
    },
  },
  {
    id: "R2", topic: "Transport in Glasgow: Past and Present",
    li: "I can compare information and write a report using time words and comparisons.",
    sc: ["I can use headings to separate past and present information.", "I can use compare words like 'whereas' or 'however'.", "I can write a conclusion about how things have changed."],
    sections: [
      { title: "Title + Introduction", text: "Transport in Glasgow: Past and Present\n\nThis report is about how travel in Glasgow has changed over time." },
      { title: "Travel in the past", text: "In the past, people travelled by walking, horses and carts, and early trains. Journeys could take longer." },
      { title: "Travel today", text: "Today, people use buses, trains, the Subway and cars. Travel can be faster, and more places are connected." },
      { title: "Conclusion", text: "In summary, transport has changed and this has affected how people move around the city." },
    ],
    frame: {
      support: ["Title", "Intro: This report is about ________.", "Heading: Past — One fact is ________. Another fact is ________.", "Heading: Present — One fact is ________. Another fact is ________.", "Conclusion: Overall, travel has ________."],
      core: ["Intro + 2 headings (Past / Present) + conclusion", "Include: 1 compare word (but/whereas) and 1 generaliser (many/most)"],
      challenge: ["Add a third heading: 'How change affects people' (cause/effect sentence)."],
    },
    word_bank: {
      support: ["past", "present", "travel", "people", "walk", "horse", "bus", "train"],
      core: ["whereas", "however", "changed", "journey", "connected", "often", "usually", "for example"],
      challenge: ["therefore", "as a result", "development", "improvement", "in summary", "impact"],
    },
  },
  {
    id: "R3", topic: "Riverside Museum: Visitor Report",
    li: "I can write a visitor report using formal tone and factual information.",
    sc: ["I can use formal language and third person.", "I can organise facts under headings.", "I can write a conclusion that recommends or summarises."],
    sections: [
      { title: "Title + Introduction", text: "Riverside Museum: Visitor Report\n\nThis report gives information about the Riverside Museum and what visitors can see there." },
      { title: "What is in the museum?", text: "Visitors can see many types of transport, such as old cars, bikes and trains. There are displays about the past." },
      { title: "Why is it helpful for learning?", text: "The museum helps people understand how transport has changed. It shows how inventions affect daily life." },
      { title: "Conclusion", text: "In summary, the Riverside Museum is a useful place to learn about transport and history." },
    ],
    frame: {
      support: ["Title", "Intro: This report gives information about ________.", "Heading 1: Visitors can see ________ and ________.", "Heading 2: It helps because ________.", "Conclusion: Overall, ________."],
      core: ["Add 2 headings + 1 short bullet list (3 items) called 'Examples'."],
      challenge: ["Add a 'Top tip for visitors' sentence (still factual/helpful)."],
    },
    word_bank: {
      support: ["museum", "visitors", "see", "old", "new", "transport", "history", "display"],
      core: ["exhibit", "information", "examples", "learn", "shows", "often", "usually", "also"],
      challenge: ["therefore", "in addition", "in summary", "impact", "invented", "developed"],
    },
  },
  {
    id: "R4", topic: "What Plants Need to Grow",
    li: "I can write a report explaining what living things need, using headings and facts.",
    sc: ["I can write a topic sentence for each paragraph.", "I can include at least one definition sentence.", "I can use present tense and third person throughout."],
    sections: [
      { title: "Title + Introduction", text: "What Plants Need to Grow\n\nThis report is about what plants need so they can grow well." },
      { title: "Water and light", text: "Plants need water and light. Water helps plants stay healthy and light helps them grow." },
      { title: "Soil and space", text: "Plants also need soil with nutrients and enough space. Roots spread out to take in water." },
      { title: "Conclusion", text: "In summary, plants need the right conditions to grow strong." },
    ],
    frame: {
      support: ["Intro: This report is about ________.", "Heading: Water/Light — Plants need ________ because ________.", "Heading: Soil/Space — Plants need ________ and ________.", "Conclusion: Overall, ________."],
      core: ["Use 2 headings + 1 definition sentence: 'Nutrients are…'"],
      challenge: ["Add 'Problems plants can face' heading (too little water/light)."],
    },
    word_bank: {
      support: ["plants", "grow", "water", "light", "soil", "roots", "healthy", "need"],
      core: ["nutrients", "conditions", "usually", "often", "because", "also", "for example", "strong"],
      challenge: ["as a result", "therefore", "in addition", "in summary", "absorb", "support"],
    },
  },
  {
    id: "R5", topic: "Food Chains in Our Garden",
    li: "I can write a report about a scientific concept using technical vocabulary.",
    sc: ["I can explain what a food chain is in my own words.", "I can use at least one technical word correctly.", "I can include a real example in my writing."],
    sections: [
      { title: "Title + Introduction", text: "Food Chains in Our Garden\n\nThis report is about simple food chains and how living things depend on each other." },
      { title: "What is a food chain?", text: "A food chain shows who eats what. It often starts with the sun helping plants grow." },
      { title: "Examples", text: "A plant can be eaten by an insect, and the insect can be eaten by a bird. Animals need energy to survive." },
      { title: "Conclusion", text: "In summary, food chains explain how energy moves between living things." },
    ],
    frame: {
      support: ["Intro: This report is about ________.", "Heading 1: A food chain is ________.", "Heading 2: Example — ________ → ________ → ________.", "Conclusion: Overall, ________."],
      core: ["Include 2 examples and 1 'This means…' sentence."],
      challenge: ["Add a heading: 'What happens if one part changes?' (cause/effect)."],
    },
    word_bank: {
      support: ["food chain", "plant", "animal", "eat", "energy", "sun", "garden", "needs"],
      core: ["depends", "example", "survive", "often", "because", "this means", "also", "shows"],
      challenge: ["as a result", "therefore", "in summary", "predator", "prey", "balance"],
    },
  },
  {
    id: "R6", topic: "Medicines Safety",
    li: "I can write a formal report using safety information and clear headings.",
    sc: ["I can explain why medicine rules are important.", "I can use formal language and third person.", "I can write a clear safety conclusion."],
    sections: [
      { title: "Title + Introduction", text: "Medicines Safety\n\nThis report is about how to stay safe around medicines and why rules are important." },
      { title: "Why rules matter", text: "Medicines can help people when they are ill, but they can be dangerous if used the wrong way." },
      { title: "Staying safe", text: "A trusted adult should give medicine. Medicines should be stored safely and never shared." },
      { title: "Conclusion", text: "In summary, medicine rules help keep everyone safe." },
    ],
    frame: {
      support: ["Intro: This report is about ________.", "Heading 1: Medicines can ________, but ________.", "Heading 2: To stay safe, ________.", "Conclusion: Overall, ________."],
      core: ["Add a 3-bullet 'Safety rules' box."],
      challenge: ["Add a glossary word: 'trusted adult' / 'stored' / 'dose' (simple definition)."],
    },
    word_bank: {
      support: ["medicine", "safe", "rules", "adult", "help", "dangerous", "never", "store"],
      core: ["trusted", "instructions", "share", "careful", "because", "also", "usually", "important"],
      challenge: ["as a result", "therefore", "in summary", "dose", "warning", "responsible"],
    },
  },
  {
    id: "R7", topic: "Rights and Responsibilities in Our Class",
    li: "I can write a report about rights and responsibilities using formal tone and examples.",
    sc: ["I can explain what rights and responsibilities mean.", "I can give at least one example of each.", "I can write a conclusion about why they matter."],
    sections: [
      { title: "Title + Introduction", text: "Rights and Responsibilities in Our Class\n\nThis report explains what rights and responsibilities can look like in a classroom." },
      { title: "Rights", text: "Children have the right to feel safe and to learn. People should be treated fairly and with respect." },
      { title: "Responsibilities", text: "Responsibilities are actions we take to help others learn. For example, we listen, share resources, and use kind words." },
      { title: "Conclusion", text: "In summary, rights and responsibilities help our class work well together." },
    ],
    frame: {
      support: ["Intro: This report is about ________.", "Heading: Rights — One right is ________.", "Heading: Responsibilities — One responsibility is ________.", "Conclusion: Overall, ________."],
      core: ["Include 2 rights + 2 responsibilities + 1 example sentence."],
      challenge: ["Add a 'Why it matters' heading (cause/effect)."],
    },
    word_bank: {
      support: ["right", "responsibility", "safe", "learn", "fair", "kind", "listen", "share"],
      core: ["respect", "cooperate", "example", "because", "also", "everyone", "rules", "helpful"],
      challenge: ["as a result", "therefore", "in summary", "equal", "community", "support"],
    },
  },
  {
    id: "R8", topic: "Skipping in PE: A Fact Report",
    li: "I can write a fact report about a PE activity using headings and facts.",
    sc: ["I can describe what the activity is in my introduction.", "I can write about benefits using the word 'because'.", "I can use generalisers like 'usually' or 'often'."],
    sections: [
      { title: "Title + Introduction", text: "Skipping in PE: A Fact Report\n\nThis report is about skipping and why it is used in PE lessons." },
      { title: "What is skipping?", text: "Skipping uses a rope that turns while a person jumps. It is a fitness activity and a skill." },
      { title: "Benefits", text: "Skipping can improve timing and coordination. It can also help people warm up before other activities." },
      { title: "Conclusion", text: "In summary, skipping is a useful PE activity that supports fitness and coordination." },
    ],
    frame: {
      support: ["Intro: This report is about ________.", "Heading 1: Skipping is ________.", "Heading 2: It helps because ________.", "Conclusion: Overall, ________."],
      core: ["Add a small 'Equipment' box (rope, space, trainers)."],
      challenge: ["Add 'Common mistakes' heading (jump too high, rope too long)."],
    },
    word_bank: {
      support: ["skipping", "rope", "jump", "PE", "warm up", "timing", "practice", "skill"],
      core: ["coordination", "fitness", "usually", "often", "also", "because", "for example", "improve"],
      challenge: ["as a result", "therefore", "in summary", "technique", "control", "consistent"],
    },
  },
  {
    id: "R9", topic: "Extreme Earth: Volcanoes",
    li: "I can write a report about a natural phenomenon using technical vocabulary and facts.",
    sc: ["I can write a clear introduction explaining what a volcano is.", "I can use at least one technical word correctly.", "I can use present tense throughout my report."],
    sections: [
      { title: "Title + Introduction", text: "Extreme Earth: Volcanoes\n\nThis report gives information about volcanoes and what happens when they erupt." },
      { title: "What is a volcano?", text: "A volcano is an opening in the Earth where hot material can come out. This material can be called lava." },
      { title: "What can happen?", text: "An eruption can produce lava, ash and rocks. Volcanoes can change the land around them." },
      { title: "Conclusion", text: "In summary, volcanoes are natural features that can cause big changes." },
    ],
    frame: {
      support: ["Intro: This report is about ________.", "Heading 1: A volcano is ________.", "Heading 2: An eruption can ________.", "Conclusion: Overall, ________."],
      core: ["Include 1 definition sentence and 1 list with commas."],
      challenge: ["Add 'Staying safe' heading (moving away, listening to warnings)."],
    },
    word_bank: {
      support: ["volcano", "Earth", "lava", "ash", "rocks", "eruption", "hot", "land"],
      core: ["opening", "natural", "dangerous", "can", "also", "because", "for example", "changes"],
      challenge: ["as a result", "therefore", "in summary", "magma", "surface", "warning"],
    },
  },
  {
    id: "R10", topic: "Celebrations and Traditions",
    li: "I can write a report about culture and traditions using comparisons and examples.",
    sc: ["I can explain what celebrations and traditions are.", "I can include at least one example using 'for example'.", "I can write a conclusion about why traditions are important."],
    sections: [
      { title: "Title + Introduction", text: "Celebrations and Traditions\n\nThis report is about celebrations and traditions and why they are important to people." },
      { title: "What are celebrations?", text: "Celebrations are special times people share. Families and communities often celebrate together." },
      { title: "Traditions", text: "Traditions are actions people repeat. For example, some people eat special foods or sing songs at certain times." },
      { title: "Conclusion", text: "In summary, celebrations and traditions help people feel connected." },
    ],
    frame: {
      support: ["Intro: This report is about ________.", "Heading 1: A celebration is ________.", "Heading 2: A tradition is ________. For example, ________.", "Conclusion: Overall, ________."],
      core: ["Include 1 compare sentence: 'Some people…, whereas others…'"],
      challenge: ["Add a heading: 'Why they matter' (feelings + belonging)."],
    },
    word_bank: {
      support: ["celebration", "tradition", "family", "friends", "special", "together", "food", "songs"],
      core: ["community", "often", "usually", "whereas", "for example", "also", "important", "connected"],
      challenge: ["as a result", "therefore", "in summary", "culture", "beliefs", "respectful"],
    },
  },
];

// ─── DISCUSSION PACKS ────────────────────────────────────────────────────────
const DISCUSSION_PACKS: WritingPack[] = [
  {
    id: "D1", topic: "Should the Glasgow Subway be improved?",
    li: "I can write a balanced discussion giving arguments for and against.",
    sc: ["I can write an introduction that presents both sides.", "I can use modal verbs like 'could' and 'should'.", "I can write a conclusion that is balanced."],
    sections: [
      { title: "Title + Introduction", text: "Should the Glasgow Subway be improved?\n\nSome people think the Subway should be improved. Others think it is good enough already. This discussion looks at both sides." },
      { title: "For", text: "On the one hand, improvements could help more people travel easily. For example, clearer signs and better access could support passengers." },
      { title: "Against", text: "On the other hand, improvements could cost a lot of money and cause disruption. Work might make journeys harder for a while." },
      { title: "Conclusion", text: "In conclusion, there are good points on both sides. A careful plan could improve travel without causing too much disruption." },
    ],
    frame: {
      support: ["Intro: Some people think ____, but others think ____.", "For: One reason is ____ because ____.", "Against: On the other hand, ____.", "Conclusion: I think ____ because ____."],
      core: ["Intro + 1 FOR paragraph + 1 AGAINST paragraph + balanced conclusion", "Include 2 modal verbs (could/should/might)."],
      challenge: ["Add a counter-argument sentence: 'Some people might say…, however…'"],
    },
    word_bank: {
      support: ["should", "could", "help", "problem", "better", "safe", "but", "because"],
      core: ["on the one hand", "on the other hand", "however", "disruption", "cost", "passengers", "improve", "access"],
      challenge: ["it could be argued", "therefore", "recommendation", "balanced", "in conclusion", "as a result"],
    },
  },
  {
    id: "D2", topic: "Should we have a longer playtime?",
    li: "I can write a discussion exploring both sides of an argument about school life.",
    sc: ["I can give at least one reason for and one reason against.", "I can use balanced connectives like 'on the other hand'.", "I can recommend a balanced conclusion."],
    sections: [
      { title: "Title + Introduction", text: "Should we have a longer playtime?\n\nSome pupils want more time to play. Others think learning time is too important to change. This discussion looks at both sides." },
      { title: "For", text: "On the one hand, a longer playtime could help children exercise and calm down. It could also help friendships and teamwork." },
      { title: "Against", text: "On the other hand, it might reduce learning time. Some children could also find it harder to settle after a longer break." },
      { title: "Conclusion", text: "In conclusion, playtime is important, but learning time matters too. A small change could be tested and reviewed." },
    ],
    frame: {
      support: ["Intro: Some people think ____. Others think ____.", "For: This would help because ____.", "Against: A problem is ____.", "Conclusion: I think ____."],
      core: ["Add 1 example sentence in each paragraph."],
      challenge: ["Add a recommendation: 'I recommend… because…'"],
    },
    word_bank: {
      support: ["playtime", "learn", "help", "but", "problem", "good", "important", "because"],
      core: ["exercise", "friendships", "settle", "reduce", "however", "on the other hand", "another reason", "example"],
      challenge: ["recommend", "review", "therefore", "balanced", "in conclusion", "it could be argued"],
    },
  },
  {
    id: "D3", topic: "Should we have a class pet?",
    li: "I can present arguments on both sides of a question and give a balanced conclusion.",
    sc: ["I can give 2 reasons for and 2 reasons against.", "I can use modal verbs correctly.", "I can write a conclusion that considers both sides."],
    sections: [
      { title: "Title + Introduction", text: "Should we have a class pet?\n\nSome people think a class pet would help learning. Others think it could cause problems. This discussion looks at both sides." },
      { title: "For", text: "On the one hand, a class pet could teach children about responsibility. It could also help pupils feel calmer and happier." },
      { title: "Against", text: "On the other hand, a pet might distract some children. Some pupils could be allergic or afraid of animals." },
      { title: "Conclusion", text: "In conclusion, a class pet has benefits, but it needs careful planning. The class would need to agree on fair responsibilities." },
    ],
    frame: {
      support: ["Intro: Some people think ____. Others think ____.", "For: A class pet could ____.", "Against: A problem is ____.", "Conclusion: I think ____."],
      core: ["Include 2 reasons each side + 1 example sentence."],
      challenge: ["Add a counter-argument: 'Some people might say…, however…'"],
    },
    word_bank: {
      support: ["pet", "class", "help", "learn", "could", "problem", "but", "because"],
      core: ["responsibility", "distract", "allergic", "however", "on the other hand", "benefit", "planning", "careful"],
      challenge: ["recommend", "therefore", "in conclusion", "balanced", "it could be argued", "consider"],
    },
  },
  {
    id: "D4", topic: "Should children have homework?",
    li: "I can write a discussion about a familiar topic using balanced arguments and evidence.",
    sc: ["I can write an introduction presenting both views.", "I can include an example in at least one paragraph.", "I can write a conclusion that weighs both sides."],
    sections: [
      { title: "Title + Introduction", text: "Should children have homework?\n\nSome people think homework helps children learn. Others think it puts too much pressure on children. This discussion looks at both sides." },
      { title: "For", text: "On the one hand, homework can help children practise skills. It could also teach independence and time management." },
      { title: "Against", text: "On the other hand, homework can be stressful. Some children might not have a quiet place to work at home." },
      { title: "Conclusion", text: "In conclusion, homework can help, but it should be manageable. A small amount of meaningful homework could work for most pupils." },
    ],
    frame: {
      support: ["Intro: Some think ____. Others think ____.", "For: Homework could help because ____.", "Against: A problem is ____.", "Conclusion: I think ____."],
      core: ["Add 1 example sentence in each paragraph."],
      challenge: ["Add a recommendation with a time limit (e.g. 15 minutes)."],
    },
    word_bank: {
      support: ["homework", "practise", "help", "stress", "time", "but", "could", "because"],
      core: ["independence", "manageable", "however", "on the other hand", "pressure", "meaningful", "example", "skills"],
      challenge: ["recommend", "therefore", "in conclusion", "it could be argued", "balanced", "evidence"],
    },
  },
  {
    id: "D5", topic: "Should we walk or cycle to school?",
    li: "I can write a discussion about travel choices using facts and balanced arguments.",
    sc: ["I can use 'on the one hand' and 'on the other hand' correctly.", "I can include a fact or example in each paragraph.", "I can end with a balanced recommendation."],
    sections: [
      { title: "Title + Introduction", text: "Should we walk or cycle to school?\n\nSome people think more pupils should walk or cycle to school. Others think this could be difficult or dangerous. This discussion looks at both sides." },
      { title: "For", text: "On the one hand, walking and cycling are good for health. They also help reduce traffic and air pollution near schools." },
      { title: "Against", text: "On the other hand, some routes could be dangerous. Not all children live close enough to walk or cycle safely." },
      { title: "Conclusion", text: "In conclusion, walking and cycling have benefits, but safety must come first. More safe routes could encourage more pupils to travel actively." },
    ],
    frame: {
      support: ["For: Walking/cycling helps because ____.", "Against: A problem is ____.", "Conclusion: I think ____."],
      core: ["Include a fact or statistic in one paragraph."],
      challenge: ["Add a suggestion for making it safer."],
    },
    word_bank: {
      support: ["walk", "cycle", "school", "safe", "health", "traffic", "but", "could"],
      core: ["pollution", "route", "reduce", "however", "on the other hand", "encourage", "benefit", "distance"],
      challenge: ["recommend", "therefore", "in conclusion", "balanced", "it could be argued", "infrastructure"],
    },
  },
  {
    id: "D6", topic: "Should we ban single-use plastic in school?",
    li: "I can write a balanced discussion about an environmental issue.",
    sc: ["I can explain what the issue is in my introduction.", "I can give reasons for and against a ban.", "I can recommend a fair solution in my conclusion."],
    sections: [
      { title: "Title + Introduction", text: "Should we ban single-use plastic in school?\n\nSome people want less plastic to protect the environment. Others think it could be difficult to change quickly. This discussion looks at both sides." },
      { title: "For", text: "On the one hand, using less plastic could reduce litter. Reusable bottles and containers could help the school stay cleaner." },
      { title: "Against", text: "On the other hand, some families might find replacements expensive. It could take time for everyone to remember new habits." },
      { title: "Conclusion", text: "In conclusion, reducing plastic is a good goal. A gradual change could be fairer for families." },
    ],
    frame: {
      support: ["For: This helps because ____.", "Against: A problem is ____.", "Conclusion: I think ____."],
      core: ["Add 1 example in each paragraph."],
      challenge: ["Add a recommendation that includes a timeline (gradual change)."],
    },
    word_bank: {
      support: ["plastic", "litter", "recycle", "clean", "help", "but", "cost", "change"],
      core: ["environment", "reusable", "reduce", "however", "on the other hand", "another reason", "example", "fair"],
      challenge: ["gradual", "recommend", "therefore", "in conclusion", "it could be argued", "balanced"],
    },
  },
  {
    id: "D7", topic: "Should we have more outdoor learning?",
    li: "I can write a discussion about how and where we learn, using modal verbs and balanced connectives.",
    sc: ["I can use modal verbs like 'could' and 'might'.", "I can present a for argument and an against argument.", "I can write a conclusion that considers both views."],
    sections: [
      { title: "Title + Introduction", text: "Should we have more outdoor learning?\n\nSome people think outdoor lessons make learning exciting. Others worry about weather and distractions. This discussion looks at both sides." },
      { title: "For", text: "On the one hand, outdoor learning could help children explore real examples, such as plants and habitats. It could also support wellbeing." },
      { title: "Against", text: "On the other hand, weather could make learning difficult. Some children might find it harder to focus outside." },
      { title: "Conclusion", text: "In conclusion, outdoor learning can be valuable. It should be planned carefully so learning stays calm and focused." },
    ],
    frame: {
      support: ["For: Outdoor learning could ____.", "Against: A problem is ____.", "Conclusion: I think ____."],
      core: ["Include 2 reasons each side."],
      challenge: ["Add a suggestion: 'We could…' to solve the problem."],
    },
    word_bank: {
      support: ["outdoor", "learning", "weather", "focus", "help", "but", "could", "plan"],
      core: ["explore", "examples", "wellbeing", "however", "on the other hand", "distraction", "carefully", "valuable"],
      challenge: ["recommend", "therefore", "in conclusion", "it could be argued", "balanced"],
    },
  },
  {
    id: "D8", topic: "Should we change the lunch menu to be healthier?",
    li: "I can write a discussion about food choices using evidence and balanced arguments.",
    sc: ["I can write an introduction that shows both sides.", "I can include an example in my writing.", "I can write a balanced recommendation in my conclusion."],
    sections: [
      { title: "Title + Introduction", text: "Should we change the lunch menu to be healthier?\n\nSome people want healthier lunches at school. Others think pupils should have more choice. This discussion looks at both sides." },
      { title: "For", text: "On the one hand, healthier lunches could help pupils have energy for learning. Fruit and vegetables can support health." },
      { title: "Against", text: "On the other hand, if food choices are limited, pupils might waste food. Some children may not like sudden changes." },
      { title: "Conclusion", text: "In conclusion, healthier options are important. A mix of healthy choices and pupil choice could work best." },
    ],
    frame: {
      support: ["For: It could help because ____.", "Against: A problem is ____.", "Conclusion: I think ____."],
      core: ["Add 1 example in each paragraph."],
      challenge: ["Add a recommendation: 'I recommend… because…'"],
    },
    word_bank: {
      support: ["healthy", "lunch", "choice", "energy", "help", "but", "waste", "change"],
      core: ["options", "support", "however", "on the other hand", "sudden", "limited", "example", "mix"],
      challenge: ["recommend", "therefore", "in conclusion", "balanced", "it could be argued"],
    },
  },
  {
    id: "D9", topic: "Should we have more bins in the playground?",
    li: "I can write a discussion about a local school issue using because and so.",
    sc: ["I can give a clear for argument with a reason.", "I can give a clear against argument with a reason.", "I can write a conclusion that suggests a plan."],
    sections: [
      { title: "Title + Introduction", text: "Should we have more bins in the playground?\n\nSome people think more bins would reduce litter. Others think children should simply try harder to use the bins already there. This discussion looks at both sides." },
      { title: "For", text: "On the one hand, more bins could make it easier to throw rubbish away. This could keep the playground cleaner and safer." },
      { title: "Against", text: "On the other hand, extra bins might cost money and still not solve the problem if some children drop litter anyway." },
      { title: "Conclusion", text: "In conclusion, more bins could help, but good habits matter too. A plan for both could work best." },
    ],
    frame: {
      support: ["For: More bins help because ____.", "Against: A problem is ____.", "Conclusion: I think ____."],
      core: ["Include 1 solution sentence in conclusion."],
      challenge: ["Add a counter-argument sentence."],
    },
    word_bank: {
      support: ["bins", "litter", "clean", "safe", "help", "but", "money", "habits"],
      core: ["reduce", "easier", "however", "on the other hand", "solve", "plan", "example", "best"],
      challenge: ["recommend", "therefore", "in conclusion", "it could be argued", "balanced"],
    },
  },
  {
    id: "D10", topic: "Should school trips be more frequent?",
    li: "I can write a discussion about learning outside the classroom using examples and evidence.",
    sc: ["I can write an introduction that shows the question has two sides.", "I can include a real example using 'for example'.", "I can end with a balanced recommendation."],
    sections: [
      { title: "Title + Introduction", text: "Should school trips be more frequent?\n\nSome people think trips help learning. Others worry they can be expensive and take time. This discussion looks at both sides." },
      { title: "For", text: "On the one hand, trips can make learning real. For example, visiting a museum can help pupils understand history and transport." },
      { title: "Against", text: "On the other hand, trips can cost money and need lots of planning. Some pupils may feel nervous about travelling." },
      { title: "Conclusion", text: "In conclusion, trips can be valuable when they link to learning. A few well-planned trips could be a good balance." },
    ],
    frame: {
      support: ["For: Trips help because ____.", "Against: A problem is ____.", "Conclusion: I think ____."],
      core: ["Add 1 example sentence (For example, …)."],
      challenge: ["Add a recommendation sentence using 'could' and 'should'."],
    },
    word_bank: {
      support: ["trip", "learn", "help", "money", "plan", "but", "example", "nervous"],
      core: ["valuable", "real", "link", "however", "on the other hand", "frequent", "balance", "carefully"],
      challenge: ["recommend", "therefore", "in conclusion", "it could be argued", "balanced"],
    },
  },
];

// ─── EXPLANATION PACKS ───────────────────────────────────────────────────────
const EXPLANATION_PACKS: WritingPack[] = [
  {
    id: "E1", topic: "How a Seed Germinates",
    li: "I can write an explanation text using time connectives and cause/effect language.",
    sc: ["I can write a general statement to open my explanation.", "I can use 'first', 'next' and 'finally' in order.", "I can use 'because' or 'so' to show cause and effect."],
    sections: [
      { title: "Title + General statement", text: "How a Seed Germinates\n\nThis explains how a seed begins to grow into a new plant." },
      { title: "Step 1", text: "First, the seed absorbs water. Because it takes in water, the seed coat starts to split." },
      { title: "Step 2", text: "Next, a root grows down into the soil so the plant can take in more water." },
      { title: "Summary", text: "In summary, seeds grow when they have the right conditions, such as water and warmth." },
    ],
    frame: {
      support: ["General statement: This explains how ____.", "First, ____ because ____.", "Next, ____ so ____.", "Finally, ____.", "Summary: In summary, ____."],
      core: ["General statement (2 sentences) + 3–5 steps", "Include at least 2 cause/effect connectives (because/so/as a result)."],
      challenge: ["Add 1 technical word with a simple meaning in brackets."],
    },
    word_bank: {
      support: ["seed", "water", "soil", "root", "grow", "first", "next", "finally"],
      core: ["absorb", "warmth", "conditions", "because", "so", "as a result", "shoot", "seedling"],
      challenge: ["germination", "therefore", "in summary", "nutrients", "anchor", "develop"],
    },
  },
  {
    id: "E2", topic: "How Plants Get Water to Their Leaves",
    li: "I can explain a natural process in order using time connectives and technical vocabulary.",
    sc: ["I can use 'first', 'next', 'then' in the correct order.", "I can include a cause/effect sentence.", "I can write a summary sentence at the end."],
    sections: [
      { title: "Title + General statement", text: "How Plants Get Water to Their Leaves\n\nThis explains how water moves through a plant." },
      { title: "Step 1", text: "First, roots take in water from the soil. The water goes into the plant's stem." },
      { title: "Step 2", text: "Next, water travels upwards inside the stem. Because the leaves need water, the plant moves it to the top." },
      { title: "Summary", text: "In summary, roots, stems and leaves work together to keep a plant healthy." },
    ],
    frame: {
      support: ["This explains how ____.", "First, ____.", "Next, ____ because ____.", "Finally, ____.", "In summary, ____."],
      core: ["Include 3–4 steps and 2 cause/effect sentences."],
      challenge: ["Add a labelled caption sentence: 'The stem is…'"],
    },
    word_bank: {
      support: ["roots", "stem", "leaves", "water", "soil", "first", "next", "healthy"],
      core: ["travels", "upwards", "because", "so", "needs", "moves", "keep", "together"],
      challenge: ["transport", "therefore", "in summary", "nutrients", "absorb", "system"],
    },
  },
  {
    id: "E3", topic: "How a Food Chain Works",
    li: "I can explain how energy moves through a food chain using scientific vocabulary.",
    sc: ["I can write a clear general statement to open.", "I can use time connectives to order my steps.", "I can use at least one technical word correctly."],
    sections: [
      { title: "Title + General statement", text: "How a Food Chain Works\n\nThis explains how energy moves between living things." },
      { title: "Step 1", text: "First, the sun helps plants grow. Plants make food using sunlight." },
      { title: "Step 2", text: "Next, an animal eats the plant. Because it eats the plant, it gets energy to survive." },
      { title: "Summary", text: "In summary, food chains show how living things depend on each other." },
    ],
    frame: {
      support: ["This explains how ____.", "First, ____ because ____.", "Next, ____ so ____.", "In summary, ____."],
      core: ["Include 3 steps and 2 cause/effect connectives."],
      challenge: ["Add a 'What if?' sentence (e.g. If the plant disappeared…)."],
    },
    word_bank: {
      support: ["sun", "plant", "animal", "eat", "energy", "first", "next", "survive"],
      core: ["producer", "because", "so", "as a result", "depend", "chain", "this means", "living"],
      challenge: ["predator", "prey", "therefore", "in summary", "ecosystem", "balance"],
    },
  },
  {
    id: "E4", topic: "How the Water Cycle Works",
    li: "I can explain a natural process using scientific vocabulary and cause/effect language.",
    sc: ["I can name the stages of the water cycle in order.", "I can use cause/effect language.", "I can write a clear summary."],
    sections: [
      { title: "Title + General statement", text: "How the Water Cycle Works\n\nThis explains how water moves between the Earth and the sky." },
      { title: "Step 1 – Evaporation", text: "First, the sun heats water in rivers, lakes and seas. Because it is heated, the water turns into water vapour and rises into the air." },
      { title: "Step 2 – Condensation and Precipitation", text: "Next, the water vapour cools and turns into clouds. As a result, water falls back to Earth as rain or snow." },
      { title: "Summary", text: "In summary, the water cycle keeps water moving around the Earth continuously." },
    ],
    frame: {
      support: ["This explains how ____.", "First, ____ because ____.", "Next, ____ as a result ____.", "In summary, ____."],
      core: ["Include the 3 stages: evaporation, condensation, precipitation."],
      challenge: ["Add a diagram label sentence for each stage."],
    },
    word_bank: {
      support: ["water", "sun", "cloud", "rain", "rises", "first", "next", "falls"],
      core: ["evaporation", "condensation", "precipitation", "because", "as a result", "vapour", "cycle", "continuously"],
      challenge: ["therefore", "in summary", "process", "surface", "atmosphere", "repeat"],
    },
  },
  {
    id: "E5", topic: "How Electricity Gets to Our Homes",
    li: "I can explain how a process works using ordered steps and cause/effect connectives.",
    sc: ["I can write steps in a logical order.", "I can use 'because', 'so' and 'as a result'.", "I can include at least one technical word."],
    sections: [
      { title: "Title + General statement", text: "How Electricity Gets to Our Homes\n\nThis explains how electricity is made and travels to homes and schools." },
      { title: "Step 1 – Generation", text: "First, electricity is made at a power station. Fuel or renewable energy turns a turbine to make electricity." },
      { title: "Step 2 – Transmission and Use", text: "Next, electricity travels along cables. Because it travels at high voltage, it can reach homes far away. Finally, it powers lights and appliances." },
      { title: "Summary", text: "In summary, electricity goes through several steps before we can use it safely at home." },
    ],
    frame: {
      support: ["This explains how ____.", "First, ____ because ____.", "Next, ____.", "Finally, ____.", "In summary, ____."],
      core: ["Include 3 steps and 2 cause/effect connectives."],
      challenge: ["Add a technical word with a simple definition in brackets."],
    },
    word_bank: {
      support: ["electricity", "power", "cable", "home", "light", "first", "next", "finally"],
      core: ["generate", "turbine", "voltage", "because", "so", "as a result", "travels", "powers"],
      challenge: ["renewable", "therefore", "in summary", "transmission", "appliance", "safely"],
    },
  },
  {
    id: "E6", topic: "How a Rainbow is Formed",
    li: "I can explain a scientific phenomenon using ordered steps and technical vocabulary.",
    sc: ["I can open with a general statement about when rainbows appear.", "I can explain refraction and reflection simply.", "I can write a summary sentence."],
    sections: [
      { title: "Title + General statement", text: "How a Rainbow is Formed\n\nThis explains why we see a rainbow when it is sunny and raining at the same time." },
      { title: "Step 1 – Refraction", text: "First, sunlight enters a raindrop and slows down. Because it slows down, the light bends. This is called refraction." },
      { title: "Step 2 – Reflection and Colour", text: "Next, light reflects off the back of the raindrop. As it leaves, it spreads into seven colours: red, orange, yellow, green, blue, indigo and violet." },
      { title: "Summary", text: "In summary, a rainbow forms when light is bent and reflected inside raindrops." },
    ],
    frame: {
      support: ["This explains why we see ____.", "First, ____ because ____.", "Next, ____.", "In summary, ____."],
      core: ["Include 'refraction' and 'reflection' with simple definitions."],
      challenge: ["Add all seven colours in order."],
    },
    word_bank: {
      support: ["light", "raindrop", "colour", "bend", "first", "next", "reflect", "rainbow"],
      core: ["refraction", "reflection", "because", "as a result", "slows", "spreads", "sunlight", "wavelength"],
      challenge: ["therefore", "in summary", "prism", "spectrum", "violet", "indigo"],
    },
  },
  {
    id: "E7", topic: "How the Seasons Change",
    li: "I can explain why seasons change using scientific facts and cause/effect language.",
    sc: ["I can explain the role of the Earth's tilt.", "I can use time connectives to order my explanation.", "I can write a clear summary."],
    sections: [
      { title: "Title + General statement", text: "How the Seasons Change\n\nThis explains why we have four seasons throughout the year." },
      { title: "Step 1", text: "The Earth is tilted on its axis as it travels around the sun. Because of this, different parts of the Earth receive more or less sunlight at different times of year." },
      { title: "Step 2", text: "When the northern part of the Earth tilts towards the sun, it is summer. When it tilts away, it is winter. As a result, days are longer in summer and shorter in winter." },
      { title: "Summary", text: "In summary, seasons are caused by the Earth's tilt and its journey around the sun." },
    ],
    frame: {
      support: ["This explains why ____.", "Because the Earth ____.", "When ____, it is ____. When ____, it is ____.", "In summary, ____."],
      core: ["Include 'tilt', 'axis' and 'orbit'."],
      challenge: ["Add a cause/effect sentence for spring or autumn."],
    },
    word_bank: {
      support: ["Earth", "sun", "tilt", "season", "summer", "winter", "because", "changes"],
      core: ["axis", "orbit", "therefore", "as a result", "receives", "northern", "southern", "longer"],
      challenge: ["hemisphere", "in summary", "equinox", "solstice", "tilted", "rotation"],
    },
  },
  {
    id: "E8", topic: "How to Stay Safe Online",
    li: "I can explain safety rules and why they matter using cause/effect language.",
    sc: ["I can open with a general statement about online safety.", "I can use 'because' and 'so' to explain reasons.", "I can include at least one example."],
    sections: [
      { title: "Title + General statement", text: "How to Stay Safe Online\n\nThis explains how to stay safe when using the internet." },
      { title: "Step 1 – Protect information", text: "First, never share personal information such as your name, address or school. Because strangers might see this, it is important to keep it private." },
      { title: "Step 2 – Tell a trusted adult", text: "Next, if something online makes you feel worried or uncomfortable, tell a trusted adult straight away. As a result, they can help you stay safe." },
      { title: "Summary", text: "In summary, staying safe online means being careful with information and asking for help when needed." },
    ],
    frame: {
      support: ["This explains how ____.", "First, ____ because ____.", "Next, ____ so ____.", "In summary, ____."],
      core: ["Include 2 safety rules with cause/effect."],
      challenge: ["Add a 'What to do if…' section."],
    },
    word_bank: {
      support: ["safe", "online", "share", "private", "adult", "because", "first", "next"],
      core: ["personal", "information", "trusted", "as a result", "uncomfortable", "privacy", "example", "careful"],
      challenge: ["therefore", "in summary", "cyberbullying", "responsible", "digital", "protect"],
    },
  },
  {
    id: "E9", topic: "How Feelings Can Change",
    li: "I can explain how and why emotions change using ordered steps and supportive vocabulary.",
    sc: ["I can explain what causes a feeling to change.", "I can give an example of a strategy that helps.", "I can write a summary sentence about managing feelings."],
    sections: [
      { title: "Title + General statement", text: "How Feelings Can Change\n\nThis explains how feelings can change throughout a day." },
      { title: "Step 1", text: "First, something happens and we react. Because we all have different experiences, people can feel different emotions." },
      { title: "Step 2", text: "Next, strategies can help feelings change. For example, talking to a trusted adult can help someone feel calmer." },
      { title: "Summary", text: "In summary, feelings can change, and strategies can help us manage them." },
    ],
    frame: {
      support: ["This explains how ____.", "First, ____ because ____.", "Next, ____ for example ____.", "In summary, ____."],
      core: ["Add 2 strategies (breathing, talk, break, drink water)."],
      challenge: ["Add a cause/effect sentence with 'therefore'."],
    },
    word_bank: {
      support: ["feelings", "change", "happy", "sad", "angry", "calm", "because", "help"],
      core: ["strategy", "trusted adult", "for example", "manage", "overwhelmed", "as a result", "react", "different"],
      challenge: ["therefore", "in summary", "regulate", "response", "support", "improve"],
    },
  },
  {
    id: "E10", topic: "How Recycling Works in Our Community",
    li: "I can explain a community process using ordered steps and cause/effect language.",
    sc: ["I can open with a general statement about recycling.", "I can use 'first', 'next' and 'as a result' in order.", "I can write a summary that links to the environment."],
    sections: [
      { title: "Title + General statement", text: "How Recycling Works in Our Community\n\nThis explains what happens to recycling after it is put in the correct bin." },
      { title: "Step 1", text: "First, people sort materials such as paper, plastic and cans. Because sorting is important, different bins are used." },
      { title: "Step 2", text: "Next, recycling is collected and sorted again. As a result, materials can be made into new products." },
      { title: "Summary", text: "In summary, recycling works best when people sort items correctly." },
    ],
    frame: {
      support: ["This explains how ____.", "First, ____ because ____.", "Next, ____ as a result ____.", "In summary, ____."],
      core: ["Add 1 example: bottle → new bottle / paper → new paper."],
      challenge: ["Add a final sentence about reducing waste."],
    },
    word_bank: {
      support: ["recycle", "bin", "paper", "plastic", "cans", "sort", "because", "new"],
      core: ["materials", "collected", "sorted", "as a result", "products", "correctly", "reduce", "waste"],
      challenge: ["therefore", "in summary", "environment", "reusable", "process", "responsibility"],
    },
  },
];

// ─── HAVE-A-GO PROMPTS ───────────────────────────────────────────────────────
const HAVE_A_GO_PROMPTS = {
  recount: [
    "Write about a trip you went on with your family.",
    "Recount the best birthday you have ever had.",
    "Write about a time you felt really proud of yourself.",
    "Tell the story of your first day at a new school or club.",
    "Write about a time something went wrong and how you fixed it.",
    "Recount a fun day out in your local area.",
    "Write about the last time you tried something for the first time.",
    "Tell the story of a funny thing that happened to you.",
    "Write about a time you worked well as part of a team.",
    "Recount a school event you enjoyed.",
  ],
  description: [
    "Describe your perfect bedroom.",
    "Write a description of your favourite place outside.",
    "Describe a mythical creature in detail.",
    "Write about what you can see, hear, smell and feel in a busy market.",
    "Describe a stormy night using all your senses.",
    "Write a detailed description of your best friend (without naming them).",
    "Describe the inside of a magical treehouse.",
    "Write about the colours, sounds and smells of a fireworks display.",
    "Describe a winter landscape just after heavy snowfall.",
    "Write a description of a robot built to help in schools.",
  ],
  story_starter: [
    "The door at the end of the corridor had never been opened – until today...",
    "She found the note tucked inside her lunchbox. It said: 'Meet me at the oak tree at 3pm.'",
    "The last thing I expected to find in the garden was a tiny spaceship.",
    "When I woke up that morning, everything in the house was upside down.",
    "He pressed the button. Nothing happened. Then everything happened at once.",
    "The map was old, the ink was faded, but the X was very clear.",
    "Nobody believed her – but she knew the school library had a secret.",
    "The new kid in class could do something nobody else could explain.",
    "We had been walking for hours when we saw the light in the trees.",
    "The robot had one job. It wasn't supposed to fall in love with the family dog.",
  ],
  opinion: [
    "Should children be allowed to choose their own school subjects? Give your view.",
    "Is it better to have one really good friend or lots of friends? Explain your opinion.",
    "Should screens be banned in bedrooms at night? Say what you think and why.",
    "Is homework helpful or a waste of time? Give your reasons.",
    "Should all children learn to cook at school? Give your point of view.",
    "Is it more important to be kind or to be clever? Explain your thinking.",
    "Should zoos exist? Say what you think with reasons.",
    "Is it fair that some people have much more money than others? Share your view.",
    "Should school start later in the morning? Give your opinion with reasons.",
    "Are video games good or bad for children? Write your point of view.",
  ],
};

const CONNECTIVES_BANK = ["however","although","furthermore","in addition","on the other hand","therefore","as a result","because","despite","moreover","first","next","then","after that","finally","eventually","consequently","for example","in conclusion","since","which means that","due to"];

const FEATURE_TAGS = [
  { id: "topic",     label: "Topic sentence",   color: "bg-blue-500",   text: "text-blue-700",   bg: "bg-blue-100",   border: "border-blue-400" },
  { id: "connective",label: "Connective",        color: "bg-purple-500", text: "text-purple-700", bg: "bg-purple-100", border: "border-purple-400" },
  { id: "third",     label: "Third person",      color: "bg-emerald-500",text: "text-emerald-700",bg: "bg-emerald-100",border: "border-emerald-400" },
  { id: "formal",    label: "Formal language",   color: "bg-amber-500",  text: "text-amber-700",  bg: "bg-amber-100",  border: "border-amber-400" },
  { id: "present",   label: "Present tense",     color: "bg-rose-500",   text: "text-rose-700",   bg: "bg-rose-100",   border: "border-rose-400" },
  { id: "causal",    label: "Causal connective", color: "bg-cyan-500",   text: "text-cyan-700",   bg: "bg-cyan-100",   border: "border-cyan-400" },
];

// ─── HELPER: parse frame string into label + placeholder ─────────────────────
function parseFrameString(s: string): { label: string; placeholder: string } {
  const colonIdx = s.indexOf(":");
  if (colonIdx > -1 && colonIdx < 30) {
    return { label: s.slice(0, colonIdx).trim(), placeholder: s.slice(colonIdx + 1).trim() };
  }
  return { label: "", placeholder: s };
}

// ─── COMPONENTS ──────────────────────────────────────────────────────────────

const TEACH_TABS = [
  { id: "model" as TeachTab,   icon: <Eye className="w-4 h-4" />,           label: "Model Text"    },
  { id: "annotate" as TeachTab,icon: <Highlighter className="w-4 h-4" />,   label: "Annotate"      },
  { id: "frame" as TeachTab,   icon: <LayoutTemplate className="w-4 h-4" />,label: "Writing Frame" },
  { id: "canvas" as TeachTab,  icon: <Monitor className="w-4 h-4" />,       label: "Live Canvas"   },
];

function TabStrip({ tabs, active, onSelect, color }: {
  tabs: typeof TEACH_TABS;
  active: TeachTab;
  onSelect: (t: TeachTab) => void;
  color: string;
}) {
  return (
    <div className="flex gap-2 bg-white/60 backdrop-blur rounded-2xl p-1.5 border border-white/50 shrink-0 shadow-sm">
      {tabs.map(t => (
        <button key={t.id} onClick={() => onSelect(t.id)}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-base transition-all ${active === t.id ? `${color} text-white shadow-md` : "text-slate-500 hover:bg-white/60"}`}>
          {t.icon}{t.label}
        </button>
      ))}
    </div>
  );
}

function ModelReveal({ sections }: { sections: { title?: string; text: string }[] }) {
  const [revealed, setRevealed] = useState<number[]>([]);
  const revealNext = () => setRevealed(prev => {
    const next = sections.findIndex((_, i) => !prev.includes(i));
    return next === -1 ? prev : [...prev, next];
  });
  const reset = () => setRevealed([]);
  const allRevealed = revealed.length === sections.length;

  return (
    <div className="flex flex-col gap-4 h-full">
      <div className="flex gap-3 shrink-0">
        <button onClick={revealNext} disabled={allRevealed}
          className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 disabled:opacity-40 text-white rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-sm">
          <Eye className="w-5 h-5" /> Reveal next section
        </button>
        <button onClick={reset}
          className="flex items-center gap-2 px-6 py-2.5 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition-all">
          <RotateCcw className="w-5 h-5" /> Reset
        </button>
        {!allRevealed && (
          <button onClick={() => setRevealed(sections.map((_, i) => i))}
            className="flex items-center gap-2 px-6 py-2.5 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition-all">
            <EyeOff className="w-5 h-5" /> Reveal all
          </button>
        )}
      </div>
      <div className="flex-1 flex flex-col gap-3 overflow-y-auto pr-1">
        {sections.map((sec, i) => (
          <AnimatePresence key={i}>
            {revealed.includes(i) ? (
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                {sec.title && (
                  <div className="bg-indigo-50 border-b border-indigo-100 px-6 py-2">
                    <span className="text-sm font-black text-indigo-600 uppercase tracking-wider">{sec.title}</span>
                  </div>
                )}
                <p className="px-6 py-4 text-xl leading-relaxed text-slate-700 font-medium whitespace-pre-wrap">{sec.text}</p>
              </motion.div>
            ) : (
              <div onClick={revealNext}
                className="bg-slate-100 border-2 border-dashed border-slate-300 rounded-2xl px-6 py-5 flex items-center gap-3 cursor-pointer hover:bg-slate-200 transition-all group">
                {sec.title && <span className="text-sm font-black text-slate-400 uppercase tracking-wider">{sec.title}</span>}
                <span className="text-slate-300 font-bold text-lg flex-1">{"• • • • • • • • • • •"}</span>
                <span className="text-slate-400 text-sm font-bold group-hover:text-indigo-500 transition-colors">Tap to reveal →</span>
              </div>
            )}
          </AnimatePresence>
        ))}
      </div>
    </div>
  );
}

function AnnotateView({ sections }: { sections: { title?: string; text: string }[] }) {
  const [labels, setLabels] = useState<Record<string, string>>({});
  const [active, setActive] = useState<string | null>(null);
  const getTag = (id: string) => FEATURE_TAGS.find(t => t.id === id);

  return (
    <div className="flex flex-col gap-4 h-full">
      <div className="flex flex-wrap gap-2 shrink-0">
        {FEATURE_TAGS.map(tag => (
          <button key={tag.id} onClick={() => setActive(active === tag.id ? null : tag.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-sm transition-all border-2 ${active === tag.id ? `${tag.color} text-white border-transparent shadow-md scale-105` : `${tag.bg} ${tag.text} ${tag.border}`}`}>
            <span className={`w-3 h-3 rounded-full ${tag.color}`} />{tag.label}
          </button>
        ))}
        <button onClick={() => { setLabels({}); setActive(null); }}
          className="flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-sm bg-slate-100 text-slate-500 hover:bg-slate-200 transition-all border-2 border-slate-200 ml-2">
          <RotateCcw className="w-4 h-4" /> Clear all
        </button>
        {active ? (
          <span className="text-slate-600 text-sm font-bold self-center ml-2">Now click a sentence →</span>
        ) : (
          <span className="text-slate-400 text-sm font-semibold self-center ml-2">← Select a tag first</span>
        )}
      </div>
      <div className="flex-1 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 overflow-y-auto">
        {sections.map((sec, si) => (
          <div key={si} className="mb-4">
            {sec.title && <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-2 mt-3 first:mt-0">{sec.title}</p>}
            <div className="flex flex-wrap gap-1">
              {sec.text.split(/(?<=[.!?])\s+/).filter(s => s.trim().length > 4).map((sentence, idx) => {
                const key = `${si}-${idx}`;
                const tagId = labels[key];
                const tag = tagId ? getTag(tagId) : null;
                return (
                  <div key={key} className="relative group mt-5">
                    {tag && (
                      <span className={`absolute -top-5 left-0 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded ${tag.bg} ${tag.text} whitespace-nowrap z-10`}>{tag.label}</span>
                    )}
                    <span onClick={() => { if (active) setLabels(prev => ({ ...prev, [key]: active })); }}
                      className={`inline cursor-pointer text-xl leading-relaxed font-medium rounded-lg px-1 py-0.5 transition-all ${tag ? `${tag.bg} ${tag.text} border-b-2 ${tag.border}` : active ? "hover:bg-slate-100 text-slate-700" : "text-slate-700"}`}>
                      {sentence.trim()}{" "}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function FrameView({ frameStrings, wordBank, accentColor }: {
  frameStrings: string[];
  wordBank: string[];
  accentColor: string;
}) {
  const [texts, setTexts] = useState<string[]>(frameStrings.map(() => ""));
  const taRefs = useRef<(HTMLTextAreaElement | null)[]>([]);

  const insertWord = (word: string, idx: number) => {
    const ta = taRefs.current[idx];
    if (!ta) return;
    const s = ta.selectionStart; const e = ta.selectionEnd;
    const updated = [...texts];
    updated[idx] = texts[idx].slice(0, s) + word + " " + texts[idx].slice(e);
    setTexts(updated);
    setTimeout(() => { ta.focus(); ta.setSelectionRange(s + word.length + 1, s + word.length + 1); }, 0);
  };

  const parsed = frameStrings.map(parseFrameString);

  return (
    <div className="flex flex-col gap-3 h-full overflow-y-auto pr-1">
      {parsed.map((box, i) => (
        <div key={i} className="bg-white rounded-2xl border-2 border-slate-200 shadow-sm overflow-hidden">
          <div className={`${accentColor} px-5 py-2 flex items-center justify-between flex-wrap gap-2`}>
            <span className="font-black text-white text-sm uppercase tracking-wider">{box.label || `Box ${i + 1}`}</span>
            <div className="flex gap-1.5 flex-wrap">
              {wordBank.slice(0, 6).map(w => (
                <button key={w} onClick={() => insertWord(w, i)}
                  className="px-2 py-0.5 bg-white/20 hover:bg-white/40 text-white text-xs font-bold rounded-lg transition-all">+{w}</button>
              ))}
            </div>
          </div>
          <textarea ref={el => taRefs.current[i] = el} value={texts[i]}
            onChange={e => { const u = [...texts]; u[i] = e.target.value; setTexts(u); }}
            placeholder={box.placeholder || "Write here..."}
            rows={2}
            className="w-full px-5 py-3 text-xl font-medium text-slate-700 placeholder-slate-300 resize-none focus:outline-none leading-relaxed"
          />
        </div>
      ))}
    </div>
  );
}

function CanvasView({ prompt, wordBank, accentColor }: {
  prompt?: string;
  wordBank: string[];
  accentColor: string;
}) {
  const [text, setText] = useState("");
  const taRef = useRef<HTMLTextAreaElement>(null);
  const insertWord = (word: string) => {
    const ta = taRef.current; if (!ta) return;
    const s = ta.selectionStart; const e = ta.selectionEnd;
    const newText = text.slice(0, s) + word + " " + text.slice(e);
    setText(newText);
    setTimeout(() => { ta.focus(); ta.setSelectionRange(s + word.length + 1, s + word.length + 1); }, 0);
  };
  return (
    <div className="flex flex-col gap-4 h-full">
      {prompt && (
        <div className={`${accentColor} rounded-2xl px-6 py-3 shrink-0`}>
          <p className="text-white font-bold text-lg leading-snug">✍️ {prompt}</p>
        </div>
      )}
      <div className="flex-1 bg-white rounded-2xl border-2 border-slate-200 shadow-sm overflow-hidden flex flex-col relative"
        style={{ backgroundImage: "repeating-linear-gradient(transparent, transparent 39px, #e2e8f0 39px, #e2e8f0 40px)", backgroundPositionY: "8px" }}>
        <textarea ref={taRef} value={text} onChange={e => setText(e.target.value)}
          placeholder="Start typing to model writing here..."
          className="flex-1 w-full px-8 pt-2 text-2xl font-medium text-slate-800 placeholder-slate-300 resize-none focus:outline-none leading-[40px] bg-transparent"
          style={{ lineHeight: "40px" }} />
      </div>
      <div className="shrink-0 bg-slate-900 rounded-2xl p-4 flex flex-col gap-2">
        <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Word bank — click to insert</span>
        <div className="flex flex-wrap gap-2">
          {wordBank.map(w => (
            <button key={w} onClick={() => insertWord(w)}
              className="px-4 py-1.5 bg-white/10 hover:bg-white/25 text-white font-bold text-base rounded-xl transition-all">{w}</button>
          ))}
        </div>
      </div>
      <button onClick={() => setText("")}
        className="shrink-0 flex items-center gap-2 px-5 py-2 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition-all text-sm w-fit">
        <RotateCcw className="w-4 h-4" /> Clear canvas
      </button>
    </div>
  );
}

function TeachingPanel({ pack, accentClass, level }: {
  pack: WritingPack;
  accentClass: string;
  level: Level;
}) {
  const [tab, setTab] = useState<TeachTab>("model");
  const frameStrings = pack.frame[level];
  const wordBank = pack.word_bank[level];

  return (
    <div className="flex-1 flex flex-col gap-4 min-h-0">
      <TabStrip tabs={TEACH_TABS} active={tab} onSelect={setTab} color={accentClass} />
      <div className="flex-1 min-h-0">
        {tab === "model"   && <ModelReveal sections={pack.sections} />}
        {tab === "annotate"&& <AnnotateView sections={pack.sections} />}
        {tab === "frame"   && <FrameView frameStrings={frameStrings} wordBank={wordBank} accentColor={accentClass} />}
        {tab === "canvas"  && <CanvasView wordBank={[...wordBank, ...CONNECTIVES_BANK.slice(0, 8)]} accentColor={accentClass} />}
      </div>
    </div>
  );
}

// ─── LESSON VIEW (shared by all 3 genres) ────────────────────────────────────
function LessonView({ packs, accentClass, levelBtnClass }: {
  packs: WritingPack[];
  accentClass: string;
  levelBtnClass: (l: Level, active: Level) => string;
}) {
  const [packIdx, setPackIdx] = useState(0);
  const [level, setLevel] = useState<Level>("core");
  const pack = packs[packIdx];

  return (
    <div className="h-full flex flex-col gap-4">
      {/* Pack selector */}
      <div className="flex items-center justify-between bg-white/80 p-3 rounded-2xl shadow-sm border border-white/50 backdrop-blur shrink-0 flex-wrap gap-2">
        <div className="flex flex-wrap gap-2">
          {packs.map((p, i) => (
            <button key={p.id} onClick={() => setPackIdx(i)}
              className={`px-4 py-2 rounded-xl font-bold transition-all text-sm ${packIdx === i ? `${accentClass} text-white` : "bg-white text-slate-500 border border-slate-200"}`}>
              {p.id}
            </button>
          ))}
        </div>
        <span className="text-base font-bold text-slate-700 max-w-xs text-right">{pack.topic}</span>
      </div>

      <div className="flex-1 flex gap-5 min-h-0">
        {/* Left: LI + SC + Level */}
        <div className="w-72 flex flex-col gap-3 shrink-0">
          <div className="glass-panel rounded-3xl p-5 border-l-8 border-indigo-500">
            <div className="flex items-center gap-2 mb-2">
              <Book className="w-4 h-4 text-indigo-500" />
              <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest">Learning Intention</h3>
            </div>
            <p className="text-base font-bold text-slate-800 leading-snug">{pack.li}</p>
          </div>
          <div className="glass-panel rounded-3xl p-5 border-l-8 border-emerald-500">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest">Success Criteria</h3>
            </div>
            <ul className="space-y-2">
              {pack.sc.map((item, i) => (
                <li key={i} className="flex gap-2 text-sm font-semibold text-slate-700">
                  <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0 text-xs font-black">{i + 1}</span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
          {/* Level selector */}
          <div className="glass-panel rounded-3xl p-4">
            <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-3">Level</h3>
            <div className="flex flex-col gap-2">
              {(["support", "core", "challenge"] as Level[]).map(l => (
                <button key={l} onClick={() => setLevel(l)}
                  className={`px-4 py-2.5 rounded-2xl font-bold text-sm capitalize transition-all ${levelBtnClass(l, level)}`}>
                  {l === "support" ? "⭐ Support" : l === "core" ? "🎯 Core" : "🚀 Challenge"}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Teaching panel */}
        <TeachingPanel pack={pack} accentClass={accentClass} level={level} />
      </div>
    </div>
  );
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────
export default function WritingWhiteboard() {
  const [mode, setMode] = useState<"menu" | "prompts" | "report" | "discussion" | "explanation">("menu");
  const [activeCategory, setActiveCategory] = useState<string>("recount");
  const [promptIndex, setPromptIndex] = useState(0);
  const [promptTab, setPromptTab] = useState<"prompt" | "canvas">("prompt");

  const currentPrompt = HAVE_A_GO_PROMPTS[activeCategory as keyof typeof HAVE_A_GO_PROMPTS][promptIndex];

  const levelBtnReport = (l: Level, active: Level) =>
    l === active ? "bg-indigo-600 text-white" : "bg-white text-slate-500 border border-slate-200 hover:border-indigo-300";
  const levelBtnDiscussion = (l: Level, active: Level) =>
    l === active ? "bg-violet-600 text-white" : "bg-white text-slate-500 border border-slate-200 hover:border-violet-300";
  const levelBtnExplanation = (l: Level, active: Level) =>
    l === active ? "bg-emerald-600 text-white" : "bg-white text-slate-500 border border-slate-200 hover:border-emerald-300";

  return (
    <main className="h-screen w-screen relative flex flex-col overflow-hidden bg-slate-50">
      <BackgroundBlobs />

      {/* Header */}
      <div className="flex items-center justify-between p-5 bg-white/80 backdrop-blur shadow-sm z-10 shrink-0">
        <div className="flex items-center gap-4">
          <Link href="/" className="inline-flex items-center px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-full font-bold text-slate-700 transition-all">
            <ArrowLeft className="w-5 h-5 mr-2" /> Hub
          </Link>
          <h1 className="text-3xl font-bold text-slate-800 font-display">Writing Whiteboard</h1>
        </div>
        {mode !== "menu" && (
          <button onClick={() => setMode("menu")}
            className="px-6 py-2 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 shadow-md">
            Switch Tool
          </button>
        )}
      </div>

      <div className="flex-1 p-5 relative z-10 min-h-0 overflow-hidden">
        <AnimatePresence mode="wait">

          {/* ── MENU ── */}
          {mode === "menu" && (
            <motion.div key="menu" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="h-full flex items-center justify-center gap-6 max-w-6xl mx-auto w-full flex-wrap">
              <button onClick={() => setMode("prompts")}
                className="flex-1 min-w-[220px] max-w-[280px] glass-panel rounded-[3rem] p-10 flex flex-col items-center justify-center text-center gap-5 hover:scale-105 transition-all group border-b-8 border-amber-400 shadow-xl">
                <div className="w-20 h-20 bg-amber-100 rounded-3xl flex items-center justify-center text-5xl group-hover:rotate-12 transition-transform">💡</div>
                <h2 className="text-3xl font-bold font-display text-slate-800">Have-a-Go Prompts</h2>
                <p className="text-base text-slate-500 font-medium">Quick-fire prompts + live canvas.</p>
              </button>
              <button onClick={() => setMode("report")}
                className="flex-1 min-w-[220px] max-w-[280px] glass-panel rounded-[3rem] p-10 flex flex-col items-center justify-center text-center gap-5 hover:scale-105 transition-all group border-b-8 border-indigo-400 shadow-xl">
                <div className="w-20 h-20 bg-indigo-100 rounded-3xl flex items-center justify-center text-5xl group-hover:rotate-12 transition-transform">📄</div>
                <h2 className="text-3xl font-bold font-display text-slate-800">Report Writing</h2>
                <p className="text-base text-slate-500 font-medium">10 topic packs · 4 modes</p>
              </button>
              <button onClick={() => setMode("discussion")}
                className="flex-1 min-w-[220px] max-w-[280px] glass-panel rounded-[3rem] p-10 flex flex-col items-center justify-center text-center gap-5 hover:scale-105 transition-all group border-b-8 border-violet-400 shadow-xl">
                <div className="w-20 h-20 bg-violet-100 rounded-3xl flex items-center justify-center text-5xl group-hover:rotate-12 transition-transform">⚖️</div>
                <h2 className="text-3xl font-bold font-display text-slate-800">Discussion</h2>
                <p className="text-base text-slate-500 font-medium">10 topic packs · 4 modes</p>
              </button>
              <button onClick={() => setMode("explanation")}
                className="flex-1 min-w-[220px] max-w-[280px] glass-panel rounded-[3rem] p-10 flex flex-col items-center justify-center text-center gap-5 hover:scale-105 transition-all group border-b-8 border-emerald-400 shadow-xl">
                <div className="w-20 h-20 bg-emerald-100 rounded-3xl flex items-center justify-center text-5xl group-hover:rotate-12 transition-transform">⚙️</div>
                <h2 className="text-3xl font-bold font-display text-slate-800">Explanation</h2>
                <p className="text-base text-slate-500 font-medium">10 topic packs · 4 modes</p>
              </button>
            </motion.div>
          )}

          {/* ── PROMPTS ── */}
          {mode === "prompts" && (
            <motion.div key="prompts" initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }}
              className="h-full flex flex-col gap-4">
              <div className="flex items-center justify-between shrink-0">
                <div className="flex gap-3 flex-wrap">
                  {Object.keys(HAVE_A_GO_PROMPTS).map(cat => (
                    <button key={cat} onClick={() => { setActiveCategory(cat); setPromptIndex(0); }}
                      className={`px-5 py-2.5 rounded-2xl font-bold text-base capitalize transition-all ${activeCategory === cat ? "bg-amber-500 text-white shadow-lg" : "bg-white text-slate-500 hover:bg-slate-50 border border-slate-200"}`}>
                      {cat.replace("_", " ")}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2 bg-white/60 backdrop-blur rounded-2xl p-1.5 border border-white/50">
                  <button onClick={() => setPromptTab("prompt")}
                    className={`flex items-center gap-2 px-5 py-2 rounded-xl font-bold text-base transition-all ${promptTab === "prompt" ? "bg-amber-500 text-white shadow-md" : "text-slate-500 hover:bg-white/60"}`}>
                    <Lightbulb className="w-4 h-4" /> Prompt
                  </button>
                  <button onClick={() => setPromptTab("canvas")}
                    className={`flex items-center gap-2 px-5 py-2 rounded-xl font-bold text-base transition-all ${promptTab === "canvas" ? "bg-amber-500 text-white shadow-md" : "text-slate-500 hover:bg-white/60"}`}>
                    <Monitor className="w-4 h-4" /> Live Canvas
                  </button>
                </div>
              </div>

              <div className="flex-1 min-h-0">
                {promptTab === "prompt" && (
                  <div className="glass-panel rounded-[3rem] p-10 h-full flex flex-col items-center justify-center text-center relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-4 bg-amber-400 rounded-t-[3rem]" />
                    <AnimatePresence mode="wait">
                      <motion.h3 key={`${activeCategory}-${promptIndex}`} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
                        className="text-5xl md:text-6xl font-display font-bold text-slate-800 leading-tight max-w-4xl mb-10">
                        {currentPrompt}
                      </motion.h3>
                    </AnimatePresence>
                    <div className="flex gap-4">
                      <button onClick={() => setPromptIndex(p => Math.max(0, p - 1))} disabled={promptIndex === 0}
                        className="p-5 bg-white border-2 border-slate-200 rounded-3xl hover:bg-slate-50 disabled:opacity-30 transition-all shadow-sm">
                        <ChevronLeft className="w-8 h-8 text-slate-600" />
                      </button>
                      <button onClick={() => setPromptIndex(p => (p + 1) % HAVE_A_GO_PROMPTS[activeCategory as keyof typeof HAVE_A_GO_PROMPTS].length)}
                        className="px-10 py-4 bg-amber-500 text-white rounded-[2rem] font-bold text-2xl shadow-[0_6px_0_rgb(245,158,11)] hover:-translate-y-1 hover:shadow-[0_8px_0_rgb(245,158,11)] active:translate-y-1 active:shadow-none transition-all flex items-center gap-3 font-display">
                        <Lightbulb className="w-8 h-8" /> Next Idea
                      </button>
                      <button onClick={() => setPromptTab("canvas")}
                        className="px-10 py-4 bg-slate-700 text-white rounded-[2rem] font-bold text-2xl hover:bg-slate-800 transition-all flex items-center gap-3 shadow-sm font-display">
                        <Monitor className="w-8 h-8" /> Model it →
                      </button>
                    </div>
                  </div>
                )}
                {promptTab === "canvas" && (
                  <div className="h-full glass-panel rounded-[3rem] p-8 overflow-hidden flex flex-col">
                    <CanvasView prompt={currentPrompt} wordBank={CONNECTIVES_BANK} accentColor="bg-amber-500" />
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* ── REPORT ── */}
          {mode === "report" && (
            <motion.div key="report" initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} className="h-full">
              <LessonView packs={REPORT_PACKS} accentClass="bg-indigo-600" levelBtnClass={levelBtnReport} />
            </motion.div>
          )}

          {/* ── DISCUSSION ── */}
          {mode === "discussion" && (
            <motion.div key="discussion" initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} className="h-full">
              <LessonView packs={DISCUSSION_PACKS} accentClass="bg-violet-600" levelBtnClass={levelBtnDiscussion} />
            </motion.div>
          )}

          {/* ── EXPLANATION ── */}
          {mode === "explanation" && (
            <motion.div key="explanation" initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} className="h-full">
              <LessonView packs={EXPLANATION_PACKS} accentClass="bg-emerald-600" levelBtnClass={levelBtnExplanation} />
            </motion.div>
          )}

        </AnimatePresence>
      </div>
    </main>
  );
}
