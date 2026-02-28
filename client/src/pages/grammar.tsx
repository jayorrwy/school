import { useState, useEffect, useMemo } from "react";
import { useLocation } from "wouter";
import { ChevronLeft, ChevronRight, Star, ArrowRight, RotateCcw, CheckCircle2, Users, Lightbulb, Eye } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const LESSONS = [
  {
    id: "capitals", category: "Sentence Basics", title: "Capital Letters & Full Stops",
    li: "I can use capital letters and full stops correctly in my sentences.",
    sc: ["I can say where a capital letter goes", "I can put a full stop at the end of a sentence", "I can check my own writing for missing capitals and full stops"],
    broken: "the dog ran into the garden it knocked over the flowerpot",
    fixed: "The dog ran into the garden. It knocked over the flowerpot.",
    fixedWords: ["The", "It"],
    errors: [
      { idx: 0, correct: "The", distractors: ["the", "THE", "An"] },
      { idx: 6, correct: "It", distractors: ["it", "IT", "Its"] },
    ],
    explanation: "Every sentence starts with a capital letter and ends with a full stop. Two separate ideas = two separate sentences, each with its own capital and full stop.",
    remember: [
      "Every sentence STARTS with a capital letter.",
      "Every sentence ENDS with a full stop ( . )",
      "A new sentence needs a NEW capital — even in the middle of a paragraph.",
      "Two sentences run together without punctuation is called a run-on sentence — avoid this!",
    ],
    iDo: ["Every sentence STARTS with a capital letter.", "Every sentence ENDS with a full stop.", "A new sentence = a new capital letter.", "Check: does each sentence make sense on its own?"],
    weDo: [
      { q: "How many sentences are in:\n'the cat slept the dog barked'?", a: "Two! 'The cat slept.' and 'The dog barked.'" },
      { q: "Fix this: 'she jumped over the puddle she got wet anyway'", a: "She jumped over the puddle. She got wet anyway." },
      { q: "Where does the capital go in a sentence?", a: "At the very beginning — the first letter of the first word!" },
    ],
    support: { task: "Add capital letters and full stops to each sentence.", sentences: ["the sun was shining brightly", "a spider crawled across the wall", "max and his dog went for a walk"], hint: "🟡 Find the start and end of each sentence. Read it aloud — a natural pause = full stop." },
    core: { task: "This paragraph has no capital letters or full stops. Rewrite it correctly.", sentences: ["the children ran out to play it was a sunny day they played football in the playground then the bell rang and they went back inside"], hint: "Read it aloud — your voice will pause at each full stop." },
    challenge: { task: "Write 5 sentences about your morning routine. Then use a simple self-check list to check your capitals and full stops.", sentences: [], hint: "Every sentence needs both. Check your own work twice before you swap!" },
  },
  {
    id: "kernelsentences", category: "Sentence Basics", title: "Kernel Sentences",
    li: "I can write a kernel sentence and explain what one is.",
    sc: ["I can say what a kernel sentence is", "I can identify the subject and verb in a sentence", "I can write my own kernel sentence"],
    broken: "quickly the big spotted dog was running very fast through the muddy park",
    fixed: "The dog ran.",
    fixedWords: ["The", "dog", "ran."],
    complexFix: true,
    explanation: "A kernel sentence is the shortest possible complete sentence — just a subject (who/what) and a verb (the action). Strip away all adjectives, adverbs and extra phrases and what's left is the kernel.",
    remember: [
      "A kernel sentence = SUBJECT + VERB. Nothing else.",
      "SUBJECT = who or what the sentence is about.",
      "VERB = what they do or are.",
      "e.g.  The bird sang.  ·  She laughed.  ·  Rain fell.",
      "It must be complete — 'The dog' is NOT a kernel sentence. There is no verb.",
    ],
    iDo: ["A kernel sentence has just TWO parts:", "   SUBJECT — who or what the sentence is about.", "   VERB — what they do or are.", "Examples: The bird sang.  ·  She laughed.  ·  Rain fell.", "Short and simple — but still a real, complete sentence!"],
    weDo: [
      { q: "What is the kernel in:\n'The excited children ran quickly to the playground.'?", a: "The children ran." },
      { q: "Is this a kernel sentence?\n'The fluffy cat purred loudly on the warm sofa.'", a: "No — strip it back: 'The cat purred.' That's the kernel." },
      { q: "Write a kernel sentence about a fish.", a: "e.g. The fish swam." },
    ],
    support: { task: "Find the kernel sentence hidden inside each long sentence. Write just the subject and verb.", sentences: ["The tiny, hungry mouse crept slowly along the skirting board.", "Three loud, noisy seagulls flew over the busy harbour.", "The old, rusty gate creaked in the cold winter wind."], hint: "🟡 Ask: WHO or WHAT is it about? WHAT do they do? That's your kernel!" },
    core: { task: "Write a kernel sentence for each subject. Then expand it by adding adjectives and adverbs below.", sentences: ["A fox — write a kernel sentence, then expand it.", "A rocket — write a kernel sentence, then expand it.", "A pupil — write a kernel sentence, then expand it."], hint: "Kernel first, then add detail. Compare your expanded version to the kernel!" },
    challenge: { task: "Write a paragraph of 5 sentences. Underneath, write the kernel for each one. Underline the kernel words inside your paragraph.", sentences: [], hint: "Your kernels should each be just 3–4 words maximum." },
  },
  {
    id: "fragments", category: "Sentence Basics", title: "Sentence Fragments",
    li: "I can identify a sentence fragment and explain what is missing.",
    sc: ["I can say what makes a complete sentence", "I can spot a fragment", "I can fix a fragment to make a full sentence"],
    broken: "Running through the rain. The boy. Because she was scared.",
    fixed: "He was running through the rain. The boy laughed. She hid because she was scared.",
    fixedWords: ["He", "was", "laughed.", "She", "hid"],
    complexFix: true,
    explanation: "A fragment looks like a sentence but is missing a subject, a verb, or both. It doesn't make complete sense on its own — the reader is left wondering what happened.",
    remember: [
      "A complete sentence needs: SUBJECT + VERB.",
      "A FRAGMENT is missing one or both of these.",
      "   'Running fast.' → no subject. WHO is running?",
      "   'The cat.' → no verb. WHAT does the cat do?",
      "   'Because it was cold.' → no main clause. So what happened?",
      "Fix it by adding whatever is missing.",
    ],
    iDo: ["A complete sentence needs: a SUBJECT + a VERB.", "A FRAGMENT is missing one or both.", "'Running fast.' — no subject! Who is running?", "'The cat.' — no verb! What does the cat do?", "'Because it was cold.' — incomplete thought. What happened because of the cold?"],
    weDo: [
      { q: "Sentence or fragment?\n'Jumped over the fence.'", a: "Fragment! No subject — who jumped?" },
      { q: "Sentence or fragment?\n'The old bus stopped.'", a: "Sentence! Subject = the bus. Verb = stopped. ✓" },
      { q: "Fix this fragment:\n'The hungry children.'", a: "e.g. The hungry children ate their lunch." },
    ],
    support: { task: "Write S (sentence) or F (fragment) next to each one. Fix the fragments.", sentences: ["The rain poured down all day.", "Jumped into the puddle.", "A big, scary spider.", "The teacher smiled at the class."], hint: "🟡 Ask: who? and what do they do? If you can't answer both, it's a fragment." },
    core: { task: "Fix each fragment by adding what is missing. Write the complete sentence in your jotter.", sentences: ["Ran as fast as she could.", "The tiny, silver fish.", "Because it was too loud.", "Fell off the shelf with a crash."], hint: "You might need to add a subject, a verb, or a whole main clause." },
    challenge: { task: "Write 3 fragments and 3 complete sentences, mixed up. Use your self-check list to sort them out and fix the fragments.", sentences: [], hint: "Make your fragments tricky — long ones can still be fragments!" },
  },
  {
    id: "nouns", category: "Nouns", title: "Common & Proper Nouns",
    li: "I can identify common and proper nouns in a sentence.",
    sc: ["I can say what a noun is", "I can explain the difference between common and proper nouns", "I can use proper nouns correctly with capital letters"],
    broken: "my friend isla lives in glasgow and loves pizza",
    fixed: "My friend Isla lives in Glasgow and loves pizza.",
    fixedWords: ["My", "Isla", "Glasgow"],
    errors: [
      { idx: 0, correct: "My", distractors: ["my", "MY", "The"] },
      { idx: 2, correct: "Isla", distractors: ["isla", "ISLA", "Emma"] },
      { idx: 5, correct: "Glasgow", distractors: ["glasgow", "GLASGOW", "London"] },
    ],
    explanation: "Proper nouns are the specific names of people, places, days, months and titles. They always begin with a capital letter — wherever they appear in the sentence, not just at the start.",
    remember: [
      "A NOUN is a naming word — a person, place, thing or idea.",
      "COMMON noun = a general name: dog, city, teacher, book.",
      "PROPER noun = a specific name: Rex, Glasgow, Mrs Smith, Monday.",
      "Proper nouns ALWAYS start with a capital letter, even in the middle of a sentence.",
      "Also proper nouns: days of the week (Monday), months (January), book and film titles.",
    ],
    iDo: ["A noun is a naming word — a person, place, thing or idea.", "COMMON noun = a general name: dog, city, teacher.", "PROPER noun = a specific name: Rex, Glasgow, Mrs Smith.", "Proper nouns ALWAYS have a capital letter.", "Also: days (Monday), months (January), titles (Harry Potter)."],
    weDo: [
      { q: "Is 'dog' a common or proper noun?", a: "Common noun — it could be any dog!" },
      { q: "Is 'Loch Ness' a common or proper noun?", a: "Proper noun — it's a specific place. Needs a capital!" },
      { q: "Fix this: 'my dog rex lives in edinburgh'", a: "My dog Rex lives in Edinburgh." },
    ],
    support: { task: "Underline all the nouns. Circle the proper nouns and fix the capital letters.", sentences: ["my teacher is called mrs smith.", "the cat sat on the roof in london.", "jake and his friend visited scotland."], hint: "🟡 Names of specific people and places are proper nouns — they need capitals." },
    core: { task: "Write 3 sentences. Each must contain at least one common noun AND one proper noun. Underline your proper nouns.", sentences: [], hint: "Think of a person you know, a place you've been, or a book/film title. Capital letter every time!" },
    challenge: { task: "Write a paragraph about your weekend. Highlight every noun and label each as common (C) or proper (P).", sentences: [], hint: "Include at least 4 proper nouns. Days and months count too!" },
  },
  {
    id: "collectivenouns", category: "Nouns", title: "Collective Nouns",
    li: "I can recognise and use collective nouns.",
    sc: ["I can say what a collective noun is", "I can match collective nouns to the correct groups", "I can use a collective noun in a sentence"],
    broken: "A group of fish swam past. A group of wolves howled.",
    fixed: "A shoal of fish swam past. A pack of wolves howled.",
    fixedWords: ["shoal", "pack"],
    errors: [
      { idx: 1, correct: "shoal", distractors: ["pack", "pod", "herd"] },
      { idx: 7, correct: "pack", distractors: ["shoal", "pride", "flock"] },
    ],
    explanation: "A collective noun is a single word that names a whole group. 'A group of' is always grammatically correct, but using the precise collective noun makes writing more interesting and accurate.",
    remember: [
      "A COLLECTIVE NOUN names a whole group with one word.",
      "a FLOCK of birds / sheep",
      "a PACK of wolves / dogs",
      "a SWARM of bees / wasps / flies",
      "a HERD of cows / elephants / deer",
      "a SHOAL of fish   ·   a PRIDE of lions",
      "a CLASS of pupils   ·   a BUNCH of flowers",
    ],
    iDo: ["A collective noun names a GROUP of things.", "a FLOCK of birds", "a PACK of wolves", "a SWARM of bees", "a HERD of cows", "a SHOAL of fish", "a PRIDE of lions"],
    weDo: [
      { q: "What is the collective noun for a group of fish?", a: "A shoal of fish!" },
      { q: "What is the collective noun for a group of lions?", a: "A pride of lions!" },
      { q: "What is the collective noun for a group of bees?", a: "A swarm of bees!" },
    ],
    support: { task: "Match the collective noun to the group. Write the full phrase in your jotter.", wordBank: ["flock", "pack", "swarm", "herd", "bunch"], sentences: ["___ of wolves", "___ of sheep", "___ of bees", "___ of flowers"], hint: "🟡 Use each word from the box once only." },
    core: { task: "Write a sentence for each collective noun below. Make it interesting — add adjectives or adverbs.", sentences: ["A pride of lions —", "A flock of birds —", "A shoal of fish —", "A herd of elephants —"], hint: "e.g. A huge pride of lions rested lazily in the warm afternoon sun." },
    challenge: { task: "Write a paragraph describing a wildlife scene. Use at least 4 different collective nouns. Underline each one.", sentences: [], hint: "Try: a parliament of owls, a murder of crows, a bloat of hippos — look up unusual ones and use them!" },
  },
  {
    id: "adjectives", category: "Adjectives", title: "Expanding with Adjectives",
    li: "I can expand a simple sentence by adding adjectives.",
    sc: ["I can say what an adjective does", "I can add adjectives to a noun in a sentence", "I can use two adjectives before a noun, separated by a comma"],
    broken: "The dog ran across the field.",
    fixed: "The huge, muddy dog ran across the soggy field.",
    fixedWords: ["huge,", "muddy", "soggy"],
    complexFix: true,
    explanation: "Adjectives describe nouns and make writing more vivid and precise. When two adjectives come before a noun, separate them with a comma. The comma replaces the word 'and'.",
    remember: [
      "An adjective is a DESCRIBING word — it tells us more about a noun.",
      "ONE adjective before a noun: the huge dog.",
      "TWO adjectives before a noun: the huge, muddy dog.",
      "The comma between them replaces 'and': huge and muddy → huge, muddy.",
      "Adjectives can also go after the verb: The dog was huge and muddy. (no comma needed here)",
    ],
    iDo: ["An adjective is a describing word — it tells us more about a noun.", "One adjective: the huge dog.", "Two adjectives with a comma: the huge, muddy dog.", "The comma replaces 'and': huge AND muddy → huge, muddy."],
    weDo: [
      { q: "Add an adjective to: 'The cat sat on the mat.'", a: "e.g. The fluffy cat sat on the soft mat." },
      { q: "Add TWO adjectives to: 'A bird flew over the house.'", a: "e.g. A tiny, colourful bird flew over the tall house." },
      { q: "What punctuation goes between two adjectives before a noun?", a: "A comma! e.g. the cold, windy day." },
    ],
    support: { task: "Add ONE adjective from the word bank to each sentence. Write it in the gap.", wordBank: ["tiny", "loud", "shiny", "cold", "fluffy", "old"], sentences: ["The ___ bird landed on the branch.", "She picked up a ___ coin from the ground.", "The ___ wind blew through the window."], hint: "🟡 Choose an adjective that makes sense with the noun it describes." },
    core: { task: "Expand each sentence by adding adjectives. In at least ONE sentence, use TWO adjectives before a noun with a comma.", sentences: ["The dog sat by the door.", "A car drove past the school.", "The children played in the park."], hint: "Try to make the reader picture the scene. Avoid overused adjectives like 'nice' or 'big'." },
    challenge: { task: "Write 4 sentences. Each must include at least TWO adjectives before a noun, separated by a comma. Underline all adjectives.", sentences: [], hint: "Can you avoid repeating the same adjective twice across all 4 sentences?" },
  },
  {
    id: "comparativeadj", category: "Adjectives", title: "Comparative Adjectives",
    li: "I can use comparative and superlative adjectives to compare things.",
    sc: ["I can say what a comparative adjective does", "I can form comparatives using -er and more", "I can form superlatives using -est and most"],
    broken: "An elephant is big but a whale is big too.",
    fixed: "An elephant is big but a whale is even bigger.",
    fixedWords: ["even", "bigger."],
    errors: [
      { idx: 8, correct: "even", distractors: ["more", "most", "very"] },
      { idx: 9, correct: "bigger.", distractors: ["most big.", "biger.", "biggest."] },
    ],
    explanation: "Comparative adjectives compare two things. Superlative adjectives compare three or more. Short adjectives add -er/-est. Longer adjectives use more/most. Some are irregular and must be learned.",
    remember: [
      "COMPARATIVE — comparing TWO things:",
      "   Short adjectives: add -er: tall → taller, fast → faster, big → bigger.",
      "   Long adjectives: use more: more interesting, more dangerous.",
      "SUPERLATIVE — comparing THREE or more things:",
      "   Short adjectives: add -est: tallest, fastest, biggest.",
      "   Long adjectives: use most: most interesting, most dangerous.",
      "IRREGULAR (must learn these): good → better → best  ·  bad → worse → worst  ·  far → further → furthest.",
    ],
    iDo: ["COMPARATIVE — comparing two things. Add -er or use 'more'.", "   tall → taller · fast → faster · big → bigger (double the g!)", "   interesting → more interesting · dangerous → more dangerous", "SUPERLATIVE — comparing three or more. Add -est or use 'most'.", "   tallest · fastest · biggest · most interesting", "IRREGULAR: good → better → best · bad → worse → worst"],
    weDo: [
      { q: "What is the comparative of 'cold'?", a: "Colder! 'Today is colder than yesterday.'" },
      { q: "What is the superlative of 'fast'?", a: "Fastest! 'She is the fastest runner in the class.'" },
      { q: "What is the comparative of 'beautiful'?", a: "More beautiful! (long word → use 'more')" },
    ],
    support: { task: "Fill in the table: write the comparative and superlative for each adjective.", sentences: ["tall → ___ → ___", "cold → ___ → ___", "happy → ___ → ___", "good → ___ → ___"], hint: "🟡 Short words: add -er/-est. Long words: use more/most. Watch for spelling changes (big → bigger)." },
    core: { task: "Write a sentence using the comparative AND a sentence using the superlative for each adjective.", sentences: ["fast", "dangerous", "good"], hint: "e.g. fast: 'A cheetah is faster than a horse.' 'The cheetah is the fastest land animal.'" },
    challenge: { task: "Write a paragraph comparing three animals (e.g. a mouse, a dog and an elephant). Use at least 4 comparatives and 2 superlatives. Underline them.", sentences: [], hint: "Include at least one irregular comparative (good/better/best or bad/worse/worst)." },
  },
  {
    id: "verbtense", category: "Verbs", title: "Verb Tense — Past & Present",
    li: "I can write sentences using the correct past and present tense.",
    sc: ["I can explain the difference between past and present tense", "I can change a verb from present to past tense", "I can keep tense consistent across a paragraph"],
    broken: "Yesterday, the children play in the park and they run around.",
    fixed: "Yesterday, the children played in the park and they ran around.",
    fixedWords: ["played", "ran"],
    errors: [
      { idx: 3, correct: "played", distractors: ["plays", "playing", "have played"] },
      { idx: 9, correct: "ran", distractors: ["runned", "runs", "running"] },
    ],
    explanation: "Past tense verbs describe actions that have already happened. Present tense describes what is happening now. Mixing tenses in the same piece of writing confuses the reader.",
    remember: [
      "PRESENT tense: what is happening NOW. e.g. She runs. They play. He is walking.",
      "PAST tense: what HAS happened. e.g. She ran. They played. He was walking.",
      "REGULAR verbs: add -ed for past: walk → walked · jump → jumped · play → played.",
      "IRREGULAR verbs must be learned: run → ran · go → went · see → saw · eat → ate.",
      "KEEP TENSE CONSISTENT — don't mix past and present in the same piece!",
    ],
    iDo: ["PRESENT tense: happening now. She runs. They are playing.", "PAST tense: already happened. She ran. They were playing.", "Regular past: add -ed (walk → walked, jump → jumped).", "Irregular past: must learn them! (run→ran, go→went, see→saw, eat→ate)", "Always keep the SAME tense throughout a piece of writing."],
    weDo: [
      { q: "Change to past tense:\n'The dog barks loudly.'", a: "The dog barked loudly." },
      { q: "What is the past tense of 'go'?", a: "Went! (irregular — must learn this one)" },
      { q: "Find the tense error:\n'She walked to the shop and buys a sandwich.'", a: "'buys' should be 'bought' — keep it past tense throughout!" },
    ],
    support: { task: "Change each present tense verb to past tense. Write the full sentence.", sentences: ["The cat sleeps on the sofa.", "They play football in the garden.", "She goes to the library.", "He eats his lunch quickly."], hint: "🟡 Regular verbs: add -ed. Irregular: think carefully (go→went, eat→ate)." },
    core: { task: "Rewrite this paragraph in the past tense. Change every verb.", sentences: ["The children walk into the classroom. They sit down and open their jotters. The teacher writes on the board. Everyone listens carefully."], hint: "Check every single verb. Don't miss any!" },
    challenge: { task: "Write two paragraphs about the same event — one in present tense (as if it's happening now) and one in past tense (looking back). Compare the effect.", sentences: [], hint: "Think about what changes: verbs, time phrases ('now' vs 'yesterday'). Does one feel more exciting than the other?" },
  },
  {
    id: "subjectverb", category: "Verbs", title: "Subject & Verb Agreement",
    li: "I can make sure my subject and verb agree in my sentences.",
    sc: ["I can say what subject-verb agreement means", "I can identify the subject of a sentence", "I can choose the correct verb form to match the subject"],
    broken: "The children was playing outside. She don't like spinach.",
    fixed: "The children were playing outside. She doesn't like spinach.",
    fixedWords: ["were", "doesn't"],
    errors: [
      { idx: 2, correct: "were", distractors: ["was", "is", "are"] },
      { idx: 6, correct: "doesn't", distractors: ["don't", "dont", "did not"] },
    ],
    explanation: "The verb must match (agree with) its subject. Singular subjects take singular verbs; plural subjects take plural verbs. This is called subject-verb agreement.",
    remember: [
      "SINGULAR subject (one) → singular verb: She runs. The dog barks.",
      "PLURAL subject (more than one) → plural verb: They run. The dogs bark.",
      "Tricky: 'was' (singular) vs 'were' (plural): He was · They were.",
      "Tricky: 'doesn't' (singular) vs 'don't' (plural): She doesn't · They don't.",
      "Find the subject first — then choose the right verb to match it.",
    ],
    iDo: ["SINGULAR subject → singular verb: She runs. The cat was.", "PLURAL subject → plural verb: They run. The cats were.", "Tricky pairs: was/were · is/are · has/have · does/do · doesn't/don't", "Step 1: Find the SUBJECT. Step 2: Is it singular or plural? Step 3: Choose the matching verb."],
    weDo: [
      { q: "Was or were?\n'The boys ___ very excited.'", a: "Were! (boys = plural)" },
      { q: "Is or are?\n'The dog ___ in the garden.'", a: "Is! (dog = singular)" },
      { q: "Fix this:\n'My friends was late for school.'", a: "'My friends were late for school.' (friends = plural → were)" },
    ],
    support: { task: "Choose the correct verb. Write the full sentence.", sentences: ["The girl (run/runs) to school every day.", "The dogs (was/were) barking all night.", "She (don't/doesn't) like peas.", "The boys (is/are) in the playground."], hint: "🟡 Find the subject first. Is it one or more than one?" },
    core: { task: "Find and fix the subject-verb agreement error in each sentence. Write the corrected sentence.", sentences: ["The team are playing really well today.", "She don't know the answer.", "My brother and sister was watching TV.", "Every pupil are expected to try their best."], hint: "Watch out for tricky subjects! 'The team' and 'every pupil' are singular even though they describe groups." },
    challenge: { task: "Write 6 sentences (3 singular, 3 plural subjects). Underline the subject and circle the verb. Check they agree.", sentences: [], hint: "Try using: everyone, nobody, the class, the teachers, my friend, the children." },
  },
  {
    id: "conjunctions", category: "Conjunctions", title: "Conjunctions — Compound Sentences",
    li: "I can join two main clauses using a coordinating conjunction to make a compound sentence.",
    sc: ["I can name the FANBOYS conjunctions", "I can join two sentences using and, but, or, so", "I can explain what a compound sentence is"],
    broken: "I like football. My sister prefers swimming.",
    fixed: "I like football but my sister prefers swimming.",
    fixedWords: ["but"],
    complexFix: true,
    explanation: "A compound sentence joins two main clauses (both of which could stand alone as sentences) using a coordinating conjunction. FANBOYS: For, And, Nor, But, Or, Yet, So.",
    remember: [
      "COORDINATING conjunctions join two MAIN CLAUSES → compound sentence.",
      "FANBOYS: For · And · Nor · But · Or · Yet · So",
      "AND — adds information: I like tea and I like coffee.",
      "BUT — shows contrast: It was sunny but I felt cold.",
      "OR — offers a choice: You can walk or you can cycle.",
      "SO — shows result: I was hungry so I made a sandwich.",
      "Both parts of a compound sentence must make sense on their own.",
    ],
    iDo: ["A COMPOUND sentence = two main clauses joined by a coordinating conjunction.", "FANBOYS: For · And · Nor · But · Or · Yet · So", "AND = adds: I like toast and I like cereal.", "BUT = contrasts: I was tired but I kept going.", "OR = offers a choice: We can swim or we can run.", "SO = shows result: It rained so we stayed inside."],
    weDo: [
      { q: "Which FANBOYS conjunction fits?\n'I wanted to go outside ___ it was raining.'", a: "BUT — it shows a contrast: I wanted to go out BUT it was raining." },
      { q: "Join into one compound sentence:\n'She studied hard.' + 'She passed the test.'", a: "She studied hard so she passed the test." },
      { q: "Name the FANBOYS conjunctions.", a: "For · And · Nor · But · Or · Yet · So" },
    ],
    support: { task: "Choose and, but, or or so to complete each compound sentence.", sentences: ["I was hungry ___ I ate a biscuit.", "She wanted to swim ___ the pool was closed.", "You can have cake ___ you can have biscuits.", "It was late ___ we hurried home."], hint: "🟡 Think about the meaning: adding? contrasting? giving a choice? showing a result?" },
    core: { task: "Join each pair of sentences into a compound sentence using the best FANBOYS conjunction.", sentences: ["I wanted to watch TV. My mum said it was bedtime.", "She had an umbrella. She still got wet.", "You can read a book. You can draw a picture.", "He trained every day. He won the race."], hint: "Choose the conjunction that best shows the relationship between the two ideas." },
    challenge: { task: "Write a paragraph (6 sentences) about a sporting event. Include at least 4 different FANBOYS conjunctions to create compound sentences. Underline each conjunction.", sentences: [], hint: "Try not to rely only on 'and' — vary with but, so, or, yet for more interesting writing." },
  },
  {
    id: "subconj", category: "Conjunctions", title: "Subordinating Conjunctions",
    li: "I can use subordinating conjunctions to create complex sentences.",
    sc: ["I can name common subordinating conjunctions", "I can write a complex sentence with a main clause and subordinate clause", "I can move the subordinate clause to the front of the sentence"],
    broken: "I took my umbrella. It was raining.",
    fixed: "I took my umbrella because it was raining.",
    fixedWords: ["because"],
    complexFix: true,
    explanation: "A complex sentence has a main clause and a subordinate clause. The subordinate clause is introduced by a subordinating conjunction (because, when, although, if, since, while, until, unless, after, before). The subordinate clause cannot stand alone.",
    remember: [
      "A COMPLEX sentence = MAIN CLAUSE + SUBORDINATE CLAUSE.",
      "SUBORDINATING conjunctions: because · when · although · if · since · while · until · unless · after · before",
      "The subordinate clause CANNOT stand alone — it depends on the main clause.",
      "The subordinate clause can go BEFORE or AFTER the main clause.",
      "   After: I stayed inside because it was raining.",
      "   Before: Because it was raining, I stayed inside. (comma needed!)",
    ],
    iDo: ["COMPLEX sentence = MAIN CLAUSE + SUBORDINATE CLAUSE.", "Common subordinating conjunctions: because · when · although · if · since · while · until · unless", "The subordinate clause cannot stand alone.", "It can come BEFORE or AFTER the main clause.", "   BEFORE: Because it rained, I stayed in. (comma after the subordinate clause)"],
    weDo: [
      { q: "Which subordinating conjunction fits?\n'___ it was cold, she wore her coat.'", a: "Because or Although both work — 'Because it was cold' (reason) or 'Although it was cold' (contrast)." },
      { q: "Move the subordinate clause to the front:\n'She stayed in because it was raining.'", a: "Because it was raining, she stayed in. (add a comma!)" },
      { q: "Is 'Although she tried hard.' a complete sentence?", a: "No! It's a subordinate clause — it needs a main clause: 'Although she tried hard, she didn't win.'" },
    ],
    support: { task: "Complete each complex sentence by adding a suitable subordinate clause.", sentences: ["I put on my coat because ___.", "She was happy when ___.", "Although ___, the match went ahead.", "If ___, we will get wet."], hint: "🟡 The subordinate clause gives more information — why? when? under what condition?" },
    core: { task: "Write two versions of each complex sentence: once with the subordinate clause at the END, once at the START (don't forget the comma!).", sentences: ["… because the lesson was interesting.", "… although she was nervous.", "… when the bell rang."], hint: "Starting with the subordinate clause is a great way to vary your sentence openers!" },
    challenge: { task: "Write a paragraph (6–8 sentences) describing a journey. Include at least 4 different subordinating conjunctions. Underline each subordinate clause.", sentences: [], hint: "Try to put at least 2 subordinate clauses at the START of their sentences (with a comma) for variety." },
  },
  {
    id: "commalists", category: "Punctuation", title: "Commas in Lists",
    li: "I can use commas correctly to separate items in a list.",
    sc: ["I can say why we use commas in lists", "I can punctuate a list of 3 or more items correctly", "I can write my own sentence with a list using correct commas"],
    broken: "I packed my bag with a book a pencil a water bottle and my lunch.",
    fixed: "I packed my bag with a book, a pencil, a water bottle and my lunch.",
    fixedWords: ["book,", "pencil,", "water"],
    errors: [
      { idx: 6, correct: "book,", distractors: ["book;", "book:", "book!"] },
      { idx: 8, correct: "pencil,", distractors: ["pencil;", "pencil:", "pencil."] },
    ],
    explanation: "When listing three or more items, use commas to separate them. A comma goes after each item except the last — before 'and' or 'or' no comma is needed in Scottish curriculum convention.",
    remember: [
      "List 3 or more items → separate each one with a comma.",
      "item 1, item 2, item 3 and item 4.",
      "The comma comes AFTER each item except the LAST one.",
      "No comma is needed before 'and' or 'or' in a list (in Scottish convention).",
      "Lists can be: nouns, adjectives, verbs, or phrases.",
      "e.g. She was kind, funny, clever and brave.",
    ],
    iDo: ["Use a comma after each item in a list EXCEPT the last.", "item 1, item 2, item 3 and item 4.", "No comma before 'and' or 'or' (Scottish convention).", "Lists can be nouns: a pen, a book, a ruler and a rubber.", "Lists can be adjectives: She was tall, slim and athletic.", "Lists can be verbs: She ran, jumped and cheered."],
    weDo: [
      { q: "Punctuate this list:\n'I bought apples oranges bananas and grapes.'", a: "I bought apples, oranges, bananas and grapes." },
      { q: "Write a list of 4 adjectives describing the weather.", a: "e.g. The day was cold, grey, windy and damp." },
      { q: "How many commas are needed in a list of 5 items?", a: "4 commas — after items 1, 2, 3 and 4. No comma before 'and'." },
    ],
    support: { task: "Add commas to each list sentence. Write it correctly in your jotter.", sentences: ["I like cats dogs rabbits and hamsters.", "The bag was red heavy old and torn.", "She skipped ran hopped and jumped across the playground."], hint: "🟡 Say each item, pause (comma), say the next. No comma before the final 'and'." },
    core: { task: "Write your own list sentence for each prompt below. Use at least 4 items in each list.", sentences: ["Things you might find in a school bag", "Words to describe a stormy sky", "Activities you might do at the weekend"], hint: "Check: comma after every item except the last one before 'and'." },
    challenge: { task: "Write a paragraph that includes: (a) a list of nouns, (b) a list of adjectives and (c) a list of verbs. Underline each list.", sentences: [], hint: "e.g. The market sold (nouns). The stall-holder was (adjectives). She (verbs) to attract customers." },
  },
  {
    id: "speechmarks", category: "Punctuation", title: "Speech Marks",
    li: "I can use speech marks and punctuation correctly when writing direct speech.",
    sc: ["I can say what speech marks are for", "I can punctuate direct speech correctly", "I can use a range of speech verbs instead of 'said'"],
    broken: "Help shouted the boy. I am stuck up the tree.",
    fixed: '"Help!" shouted the boy. "I am stuck up the tree."',
    fixedWords: ['"Help!"', '"I'],
    errors: [
      { idx: 0, correct: '"Help!"', distractors: ["Help!", "'Help!'", '"Help"'] },
      { idx: 4, correct: '"I', distractors: ["I", "'I", '"i'] },
    ],
    explanation: "Speech marks (\"\") go around the exact words spoken. The punctuation (! ? .) goes INSIDE the closing speech mark. A new speaker always starts on a new line.",
    remember: [
      "Speech marks go around the EXACT words spoken.",
      '   "I am going home," she said.',
      "Punctuation (! ? . ,) goes INSIDE the closing speech mark.",
      "Start a new line for each NEW speaker.",
      "Use a SPEECH VERB to show how something is said: shouted, whispered, replied, asked, cried.",
      "The speech verb and who is speaking go OUTSIDE the speech marks.",
    ],
    iDo: ['Speech marks surround the EXACT words spoken: "Hello," she said.', "Punctuation goes INSIDE the closing speech mark.", '   "I am late!" he shouted.  ·  "Are you ready?" she asked.', "A new speaker = a new line.", "Speech verbs instead of said: whispered, shouted, replied, asked, cried, laughed."],
    weDo: [
      { q: "Punctuate this:\nHelp I am stuck said the girl.", a: '"Help, I am stuck," said the girl.' },
      { q: "Where does the ! or ? go in speech?", a: "INSIDE the closing speech mark: \"Watch out!\" she cried." },
      { q: "Give 3 alternatives to 'said'.", a: "e.g. whispered, shouted, replied, exclaimed, muttered, cried." },
    ],
    support: { task: "Add speech marks and correct punctuation to each sentence.", sentences: ['The cat is missing cried the girl.', 'I love football said Jack.', 'Where is my bag asked the teacher.'], hint: "🟡 Put speech marks around what is being SAID. Check: ! ? . goes inside the closing mark." },
    core: { task: "Rewrite this conversation with correct speech marks, punctuation and a new line for each speaker.", sentences: ["Can I have a biscuit asked Mia. No it is nearly dinner time said her dad. But I am really hungry she replied. You can wait said her dad firmly."], hint: "4 speakers → 4 new lines. Check your punctuation is inside the speech marks." },
    challenge: { task: "Write a conversation (8 lines, 4 exchanges) between two characters. Use speech marks, correct punctuation and a range of speech verbs. No 'said' allowed!", sentences: [], hint: "Vary your speech verbs AND how the speech is written — sometimes put the speech verb BEFORE the words: She whispered, \"Follow me.\"" },
  },
  {
    id: "adverbs", category: "Adverbs", title: "Adverbs — How, When & Where",
    li: "I can identify and use adverbs to add detail about how, when and where.",
    sc: ["I can say what an adverb does", "I can sort adverbs into how, when and where categories", "I can add adverbs to improve my sentences"],
    broken: "The dog barked at the postman.",
    fixed: "The dog barked loudly at the postman outside.",
    fixedWords: ["loudly", "outside"],
    complexFix: true,
    explanation: "An adverb adds detail to a verb. It can tell us HOW (manner), WHEN (time) or WHERE (place) the action happens. Many adverbs end in -ly but not all.",
    remember: [
      "An ADVERB adds detail to a verb.",
      "HOW (manner): quickly · carefully · loudly · gently · fiercely",
      "WHEN (time): soon · always · never · early · yesterday · already",
      "WHERE (place): outside · inside · here · nearby · upstairs · everywhere",
      "Many adverbs end in –ly but NOT all! (soon, always, here, never = all adverbs)",
    ],
    iDo: ["An adverb adds detail to a verb.", "HOW: quickly · carefully · loudly · gently", "WHEN: soon · always · never · early · yesterday", "WHERE: outside · inside · here · nearby · upstairs", "Many adverbs end in –ly but NOT all!"],
    weDo: [
      { q: "Add an adverb to:\n'The dog barked at the postman.'", a: "The dog barked loudly at the postman. (HOW)" },
      { q: "Sort these into HOW / WHEN / WHERE:\ngently · yesterday · upstairs", a: "gently = HOW  ·  yesterday = WHEN  ·  upstairs = WHERE" },
      { q: "Does every adverb end in -ly?", a: "No! soon, always, here, never, already — all adverbs with no -ly!" },
    ],
    support: { task: "Add ONE adverb from the word bank to each sentence. Then label it HOW, WHEN or WHERE.", wordBank: ["quietly", "outside", "never", "quickly", "soon", "carefully"], sentences: ["The children worked ___ in the library.", "She ___ forgot her homework.", "He ran ___ to catch the bus."], hint: "🟡 Add the adverb first, then label it. Does it tell you how, when or where?" },
    core: { task: "Add an adverb to each sentence. Label it (H) how, (W) when or (Wh) where.", sentences: ["The baby slept in its cot.", "The footballer kicked the ball.", "The snow fell on the rooftops.", "The children played in the garden.", "The bus arrived at the stop.", "The class listened to the story."], hint: "Try starting some sentences with the adverb for variety: Softly, the baby slept in its cot." },
    challenge: { task: "Rewrite this paragraph adding adverbs to at least 5 verbs. Then write a sentence explaining why you chose each one.", sentences: ["The fox crept through the forest. It stopped and looked around. Then it ran towards the river and jumped in. It swam across and climbed out on the other side."], hint: "Each adverb should add real meaning — avoid lazy choices. Write: 'I chose silently because...'" },
  },
  {
    id: "paragraphing", category: "Structure", title: "Paragraphing",
    li: "I can organise my writing into paragraphs.",
    sc: ["I can say what a paragraph is and why we use them", "I can spot where a new paragraph should start", "I can write two paragraphs on a topic, leaving a line gap between them"],
    broken: "Dolphins are amazing animals. They live in the ocean. Scientists have found dolphins sleep with one eye open. Baby dolphins are called calves. They have to come to the surface to breathe.",
    fixed: "Dolphins are amazing animals. They live in the ocean.\n\nScientists have found dolphins sleep with one eye open.\n\nBaby dolphins are called calves. They have to come to the surface to breathe.",
    fixedWords: [],
    complexFix: true,
    paragraphsFixed: [
      "Dolphins are amazing animals. They live in the ocean.",
      "Scientists have found dolphins sleep with one eye open.",
      "Baby dolphins are called calves. They have to come to the surface to breathe.",
    ],
    explanation: "A paragraph is a group of sentences all about the same idea. When the topic, time, place or character changes, we start a new paragraph. Show the break in a jotter by leaving a line gap.",
    remember: [
      "A paragraph = a group of sentences about the SAME idea.",
      "Start a new paragraph when there is a change of:",
      "   TOPIC — a new idea or fact.",
      "   TIME — e.g. later that day / the next morning.",
      "   PLACE — the scene moves somewhere else.",
      "   PERSON — a different character appears or speaks.",
      "In your jotter: leave a LINE GAP between paragraphs.",
    ],
    iDo: ["A paragraph is a group of sentences about the SAME idea.", "When the idea changes → start a new paragraph.", "Show it in your jotter by leaving a line gap.", "Change of TIME, TOPIC, PLACE or PERSON = new paragraph."],
    weDo: [
      { q: "When should you start a new paragraph?", a: "When the topic, time, place or person changes." },
      { q: "How do we show a new paragraph in our jotters?", a: "Leave a line gap!" },
      { q: "In our example — where should the first paragraph break go?", a: "After 'ocean.' — the next sentence introduces a different fact about dolphins." },
    ],
    support: { task: "Copy this text into your jotter. Leave a line gap every time the idea changes. Write // where you made each break.", sentences: ["Penguins are birds that cannot fly. They live in very cold places. Some penguins live in Antarctica. Penguins eat fish and squid. They are excellent swimmers. A baby penguin is called a chick. Chicks stay close to their parents to keep warm."], hint: "🟡 You should have 3 paragraphs: (1) where they live, (2) what they eat, (3) baby penguins." },
    core: { task: "Write two paragraphs about your favourite animal. Use the prompts to guide each paragraph.", sentences: ["Paragraph 1 — What does it look like? Where does it live?", "Paragraph 2 — What does it eat? What interesting things does it do?"], hint: "Leave a line gap between paragraphs. Each paragraph should have 2–3 sentences minimum." },
    challenge: { task: "Write three paragraphs on a topic of your choice. Each paragraph must start with a clear topic sentence that tells the reader what it will be about.", sentences: [], hint: "e.g. 'Sharks are extraordinary hunters.' is a strong topic sentence. What three aspects of your topic will you cover?" },
  },
  {
    id: "foursentencetypes", category: "Structure", title: "Four Sentence Types",
    li: "I can identify and write the four different types of sentence.",
    sc: ["I can name and describe the four sentence types", "I can use the correct end punctuation for each type", "I can write one of each type on the same topic"],
    broken: "Can you help me. The cat is on the roof. Look out. That is amazing",
    fixed: "Can you help me? The cat is on the roof. Look out! That is amazing!",
    fixedWords: ["me?", "out!", "amazing!"],
    errors: [
      { idx: 3, correct: "me?", distractors: ["me.", "me!", "me,"] },
      { idx: 11, correct: "out!", distractors: ["out.", "out?", "out,"] },
      { idx: 14, correct: "amazing!", distractors: ["amazing.", "amazing?", "amazing,"] },
    ],
    explanation: "Every sentence has a purpose, and its type tells the reader what that purpose is. The type also determines the punctuation at the end.",
    remember: [
      "STATEMENT — gives information. Ends with a full stop ( . )",
      "   The sky is blue.  ·  School starts at 9 o'clock.",
      "QUESTION — asks something. Ends with a question mark ( ? )",
      "   What time is it?  ·  Are you ready?",
      "COMMAND — tells someone to do something. Ends with ( . ) or ( ! )",
      "   Sit down.  ·  Stop right there!  ·  Open your jotter.",
      "EXCLAMATION — expresses strong feeling. Ends with ( ! )",
      "   What a goal that was!  ·  How amazing this is!",
    ],
    iDo: ["STATEMENT — tells us something. Ends with a full stop.", "   e.g. The sky is blue.", "QUESTION — asks something. Ends with a question mark.", "   e.g. What time is it?", "COMMAND — tells someone to do something. Ends with . or !", "   e.g. Sit down. / Stop right there!", "EXCLAMATION — shows strong feeling. Ends with !", "   e.g. What a wonderful day!"],
    weDo: [
      { q: "What type is:\n'Where are you going?'", a: "QUESTION — it asks something. Ends with ?" },
      { q: "What type is:\n'Tidy up your desk.'", a: "COMMAND — it tells you to do something." },
      { q: "What type is:\n'What an incredible goal that was!'", a: "EXCLAMATION — it shows strong feeling. Ends with !" },
    ],
    support: { task: "Label each sentence with its type: S (statement), Q (question), C (command) or E (exclamation). Add the correct end punctuation.", sentences: ["The train arrives at 3 o'clock", "What is your favourite colour", "Put your coat on", "What a brilliant idea that was"], hint: "🟡 Read each one aloud — your voice will tell you what type it is!" },
    core: { task: "Write one of each sentence type about a school trip. Use the correct end punctuation for each.", sentences: ["Statement — write a fact about the trip.", "Question — write something you want to know.", "Command — write an instruction for the trip.", "Exclamation — write a reaction to something amazing."], hint: "Read each one aloud. Does it sound like that type?" },
    challenge: { task: "Write a short scene (8–10 sentences) using all four sentence types. Highlight each sentence and label its type in the margin.", sentences: [], hint: "A football match, a drama at lunch or a surprise arrival will give you a natural mix of all four types." },
  },
  {
    id: "transitionwords", category: "Structure", title: "Transition Words",
    li: "I can use transition words and phrases to create flow between sentences.",
    sc: ["I can say what a transition word does", "I can use time and addition transition words", "I can use a range of different transitions rather than repeating 'then' or 'and then'"],
    broken: "We went to the museum. We looked at the dinosaurs. We had lunch. We went home.",
    fixed: "First, we went to the museum. After that, we looked at the dinosaurs. Then we had lunch. Finally, we went home.",
    fixedWords: ["First,", "After", "that,", "Then", "Finally,"],
    complexFix: true,
    explanation: "Transition words signal to the reader how ideas connect. Without them, writing sounds choppy. A comma follows a transition word or phrase that opens a sentence.",
    remember: [
      "Transition words show how ideas connect — they create FLOW.",
      "TIME (sequence): First · Then · Next · After that · Soon · Later · Finally · At last",
      "ADDING information: Also · Furthermore · In addition · As well as this",
      "CONTRASTING: However · On the other hand · Despite this · Even so",
      "CONCLUDING: In conclusion · Overall · To summarise · As a result",
      "Comma AFTER a transition word that starts a sentence:",
      "   First, we lined up.  ·  However, it began to rain.",
    ],
    iDo: ["Transition words create FLOW between sentences.", "TIME: First · Then · After that · Next · Finally · Soon", "ADDING: Also · Furthermore · In addition", "CONTRASTING: However · On the other hand · Although", "CONCLUDING: In conclusion · Overall · To summarise", "Always add a comma after a transition word that starts a sentence."],
    weDo: [
      { q: "Which transition word fits?\n'___, we went inside because it was raining.'", a: "e.g. Eventually,  ·  Suddenly,  ·  However,  — all work here." },
      { q: "Improve the flow:\n'I woke up. I had breakfast. I went to school.'", a: "First, I woke up. Then I had breakfast. Finally, I went to school." },
      { q: "Name a transition that means 'in the end'.", a: "Finally  ·  Eventually  ·  At last  ·  In the end" },
    ],
    support: { task: "Choose a transition word from the box to start each sentence. Add a comma after it.", wordBank: ["First", "Then", "After that", "Finally", "Also"], sentences: ["___, we put on our coats.", "___, we walked to the park.", "___, we played on the swings.", "___, we walked home."], hint: "🟡 Remember the comma: 'First, we...' not 'First we...'" },
    core: { task: "Rewrite this passage by adding transition words to improve the flow. Use at least 4 different transitions.", sentences: ["We arrived at the farm. We met the farmer. He showed us the animals. We fed the lambs. We had lunch. We went back to school."], hint: "Don't use 'then' every time — try: First, · After that, · Meanwhile, · Eventually, · Finally," },
    challenge: { task: "Write a paragraph explaining how to make your favourite meal. Use at least 5 different transition words. Underline each one.", sentences: [], hint: "Transition words are especially important in explanation and instructional writing — they guide the reader step by step." },
  },
  {
    id: "sentenceopeners", category: "Structure", title: "Varied Sentence Openers",
    li: "I can use a variety of sentence openers to make my writing flow better.",
    sc: ["I can explain why varied openers improve writing", "I can identify different types of sentence opener", "I can rewrite a sentence using a new type of opener"],
    broken: "The boy walked to school. The boy was cold. The boy saw his friend.",
    fixed: "One morning, the boy walked to school. Shivering with cold, he pulled his coat tighter. Suddenly, he spotted his friend.",
    fixedWords: ["One", "morning,", "Shivering", "with", "cold,", "Suddenly,"],
    complexFix: true,
    explanation: "Starting every sentence the same way makes writing sound flat and repetitive. Varying your openers creates a more natural rhythm and makes the writing more interesting to read. A comma usually follows an opener before the main clause.",
    remember: [
      "Vary how you START sentences — don't always begin with 'The' or 'I'.",
      "TIME opener: One morning,  ·  Later that day,  ·  Suddenly,  ·  Eventually,",
      "ADVERB opener: Slowly,  ·  Nervously,  ·  Carefully,  ·  Excitedly,",
      "-ING opener: Running as fast as she could,  ·  Shivering in the cold,",
      "CONNECTIVE opener: However,  ·  Although it was late,  ·  Because of this,",
      "Most openers are followed by a COMMA before the main clause.",
    ],
    iDo: ["Good writers vary how they START sentences.", "TIME opener: One morning · Later that day · Suddenly", "ADVERB opener: Slowly · Nervously · Carefully", "–ing opener: Running as fast as she could, ...", "CONNECTIVE opener: However · Although · Because of this", "Most openers are followed by a comma."],
    weDo: [
      { q: "Give this a new opener:\n'The dog ran after the ball.'", a: "e.g. Excitedly, the dog ran after the ball. (adverb opener)" },
      { q: "What type of opener is:\n'Nervously, she knocked on the door.'?", a: "Adverb opener — starts with an adverb describing how she felt." },
      { q: "Improve this opener:\n'The man went to the shop.'", a: "e.g. Early one morning, the old man shuffled to the shop." },
    ],
    support: { task: "Match each opener from the box to the most suitable sentence. Copy the complete sentence.", wordBank: ["Suddenly,", "Early one morning,", "Shivering with cold,", "However,"], sentences: ["___ the fire alarm went off.", "___ the children lined up outside.", "___ she pulled her coat tightly.", "___ it was still raining."], hint: "🟡 Think about the mood of each sentence — which opener fits best?" },
    core: { task: "Rewrite each sentence with a more interesting opener. Use a DIFFERENT type of opener for each one.", sentences: ["The children went outside.", "She opened the mysterious door.", "The wind blew very hard.", "He was very frightened."], hint: "Label your opener type: (time) · (adverb) · (-ing) · (connective)" },
    challenge: { task: "Write a paragraph (6 sentences) about a stormy night. Every sentence must begin with a different type of opener. Label each one in the margin.", sentences: [], hint: "Use: a time opener, an adverb opener, an -ing opener, a connective opener, a question and a standard 'The/A' opener." },
  },
] as const;

type Lesson = (typeof LESSONS)[number];
type Phase = "li" | "ido" | "wedo" | "youdo";
type Tier = "support" | "core" | "challenge";
type WeDoSubPhase = "question" | "thinking" | "discuss" | "reveal";

const CATEGORY_ACCENT: Record<string, { bg: string; text: string; border: string; light: string; ring: string; dark: string }> = {
  "Sentence Basics": { bg: "bg-indigo-600",  text: "text-indigo-700",  border: "border-indigo-300",  light: "bg-indigo-50",  ring: "ring-indigo-400",  dark: "bg-indigo-800" },
  "Nouns":           { bg: "bg-amber-500",   text: "text-amber-700",   border: "border-amber-300",   light: "bg-amber-50",   ring: "ring-amber-400",   dark: "bg-amber-700" },
  "Adjectives":      { bg: "bg-rose-500",    text: "text-rose-700",    border: "border-rose-300",    light: "bg-rose-50",    ring: "ring-rose-400",    dark: "bg-rose-700" },
  "Verbs":           { bg: "bg-emerald-600", text: "text-emerald-700", border: "border-emerald-300", light: "bg-emerald-50", ring: "ring-emerald-400", dark: "bg-emerald-800" },
  "Conjunctions":    { bg: "bg-violet-600",  text: "text-violet-700",  border: "border-violet-300",  light: "bg-violet-50",  ring: "ring-violet-400",  dark: "bg-violet-800" },
  "Adverbs":         { bg: "bg-sky-500",     text: "text-sky-700",     border: "border-sky-300",     light: "bg-sky-50",     ring: "ring-sky-400",     dark: "bg-sky-700" },
  "Punctuation":     { bg: "bg-orange-500",  text: "text-orange-700",  border: "border-orange-300",  light: "bg-orange-50",  ring: "ring-orange-400",  dark: "bg-orange-700" },
  "Structure":       { bg: "bg-teal-600",    text: "text-teal-700",    border: "border-teal-300",    light: "bg-teal-50",    ring: "ring-teal-400",    dark: "bg-teal-800" },
};

const CATEGORIES = Array.from(new Set(LESSONS.map((l) => l.category)));

const PASTEL_CIRCLES = [
  "bg-rose-200 text-rose-800", "bg-sky-200 text-sky-800", "bg-amber-200 text-amber-800",
  "bg-violet-200 text-violet-800", "bg-emerald-200 text-emerald-800", "bg-orange-200 text-orange-800",
];

function highlightFixed(text: string, fixedWords: readonly string[]) {
  if (!fixedWords.length) return <span>{text}</span>;
  const parts = text.split(/(\s+)/);
  return (
    <>
      {parts.map((part, i) =>
        fixedWords.includes(part.trim()) ? (
          <span key={i} className="font-black text-emerald-600 underline underline-offset-4 decoration-2">{part}</span>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
}

function shuffleArray<T>(array: T[]): T[] {
  const newArr = [...array];
  for (let i = newArr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArr[i], newArr[j]] = [newArr[j], newArr[i]];
  }
  return newArr;
}

function LIStrip({ lesson }: { lesson: Lesson }) {
  const accent = CATEGORY_ACCENT[lesson.category];
  return (
    <div className={`shrink-0 flex items-center gap-3 px-5 py-2 ${accent.bg} shadow-sm`}>
      <span className="text-xs font-black uppercase tracking-widest text-white/70">LI</span>
      <span className="text-sm font-bold text-white leading-tight">{lesson.li}</span>
    </div>
  );
}

function LIScreen({ lesson, onNext }: { lesson: Lesson; onNext: () => void }) {
  const accent = CATEGORY_ACCENT[lesson.category];
  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden p-5 gap-4">
      <motion.div
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        className={`shrink-0 rounded-3xl p-7 ${accent.bg} shadow-2xl`}
      >
        <p className="text-xs font-black uppercase tracking-widest text-white/60 mb-2">Learning Intention</p>
        <p className="font-display text-[1.9rem] leading-snug text-white">{lesson.li}</p>
      </motion.div>

      <div className="flex-1 min-h-0 flex flex-col gap-3 overflow-hidden">
        <p className="shrink-0 text-xs font-black uppercase tracking-widest text-amber-700">Success Criteria</p>
        <div className="flex-1 min-h-0 flex flex-col gap-3 overflow-hidden">
          {lesson.sc.map((s, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.12 }}
              className="flex items-center gap-4 bg-white rounded-2xl px-5 py-4 border-l-[5px] border-amber-400 shadow-md"
            >
              <span className={`shrink-0 w-9 h-9 rounded-full ${accent.bg} text-white font-black text-base flex items-center justify-center shadow`}>✓</span>
              <span className="font-body font-bold text-[1.25rem] text-slate-800 leading-snug">{s}</span>
            </motion.div>
          ))}
        </div>
      </div>

      <div className="shrink-0 flex justify-end">
        <button
          data-testid="button-begin-ido"
          onClick={onNext}
          className={`flex items-center gap-3 ${accent.bg} text-white font-display text-[1.4rem] px-10 py-4 rounded-2xl shadow-xl hover:opacity-90 transition animate-pulse`}
        >
          I Do <ArrowRight className="w-7 h-7" />
        </button>
      </div>
    </div>
  );
}

function IDoScreen({ lesson, onNext }: { lesson: Lesson; onNext: () => void }) {
  const accent = CATEGORY_ACCENT[lesson.category];
  const lessonAny = lesson as any;
  const isComplex: boolean = lessonAny.complexFix === true;
  const explicitErrors: Array<{ idx: number; correct: string; distractors: string[] }> = lessonAny.errors ?? [];

  const [fixedIndices, setFixedIndices] = useState<number[]>([]);
  const [activeTokenIdx, setActiveTokenIdx] = useState<number | null>(null);
  const [shuffledOptions, setShuffledOptions] = useState<string[]>([]);
  const [shake, setShake] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [flashGreen, setFlashGreen] = useState<number | null>(null);

  const tokens = useMemo(() => {
    const words = lesson.broken.split(/\s+/);
    return words.map((word, i) => {
      const err = explicitErrors.find(e => e.idx === i);
      return err
        ? { text: word, correct: err.correct, distractors: err.distractors, isError: true }
        : { text: word, correct: word, distractors: [] as string[], isError: false };
    });
  }, [lesson]);

  const allFixed = explicitErrors.length > 0 && fixedIndices.length === explicitErrors.length;
  const canProceed = isComplex ? revealed : allFixed;

  function handleTokenClick(wordIdx: number) {
    if (fixedIndices.includes(wordIdx)) return;
    const token = tokens[wordIdx];
    if (!token.isError) return;
    const opts = shuffleArray([token.correct, ...token.distractors]);
    setShuffledOptions(opts);
    setActiveTokenIdx(wordIdx);
  }

  function handleOptionClick(opt: string) {
    if (activeTokenIdx === null) return;
    const correct = tokens[activeTokenIdx].correct;
    if (opt === correct) {
      setFlashGreen(activeTokenIdx);
      setTimeout(() => setFlashGreen(null), 600);
      setFixedIndices(prev => [...prev, activeTokenIdx!]);
      setActiveTokenIdx(null);
    } else {
      setShake(activeTokenIdx);
      setTimeout(() => setShake(null), 500);
      setActiveTokenIdx(null);
    }
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
      <LIStrip lesson={lesson} />
      <div className="flex-1 min-h-0 overflow-y-auto p-5 flex flex-col gap-4">

        {/* Sentence display */}
        <div className={`relative rounded-3xl bg-white border-[3px] ${accent.border} p-7 shadow-xl`}>
          <p className={`text-xs font-black uppercase tracking-widest ${accent.text} mb-4 text-center`}>
            {isComplex ? "Read carefully — what needs changing?" : "Tap the errors to fix them!"}
          </p>

          {isComplex ? (
            <>
              <div className="font-display text-[2.2rem] leading-relaxed text-center text-slate-800 mb-5">
                {highlightFixed(lesson.broken, lesson.fixedWords)}
              </div>
              {!revealed ? (
                <div className="flex justify-center">
                  <button
                    onClick={() => setRevealed(true)}
                    className={`flex items-center gap-2 ${accent.bg} text-white font-display text-xl px-8 py-3 rounded-2xl hover:opacity-90 transition shadow-lg`}
                  >
                    <Eye className="w-5 h-5" /> Reveal Fix
                  </button>
                </div>
              ) : (
                <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="rounded-2xl bg-emerald-50 border-2 border-emerald-300 p-5 text-center">
                  <p className="text-xs font-black uppercase tracking-widest text-emerald-600 mb-2">Fixed version</p>
                  <div className="font-display text-[2.2rem] leading-relaxed text-slate-800 whitespace-pre-line">
                    {highlightFixed(lesson.fixed, lesson.fixedWords)}
                  </div>
                </motion.div>
              )}
            </>
          ) : (
            <>
              <div className="font-display text-[2.2rem] leading-relaxed text-center flex flex-wrap justify-center gap-x-2">
                {tokens.map((token, i) => {
                  if (!token.isError) {
                    return <span key={i} className="text-slate-800">{token.text}</span>;
                  }
                  const isFixed = fixedIndices.includes(i);
                  const isActive = activeTokenIdx === i;
                  const isFlashing = flashGreen === i;
                  return (
                    <span key={i} className="relative inline-block">
                      <motion.button
                        animate={shake === i ? { x: [-8, 8, -8, 8, 0] } : isFlashing ? { scale: [1, 1.15, 1] } : {}}
                        onClick={() => handleTokenClick(i)}
                        className={`px-2 py-1 rounded-xl transition-all ${
                          isFlashing
                            ? "bg-emerald-400 text-white border-2 border-emerald-500 scale-110"
                            : isFixed
                            ? "bg-emerald-100 text-emerald-700 border-2 border-emerald-400"
                            : "bg-rose-50 text-rose-800 border-2 border-dashed border-rose-400 hover:bg-rose-100 cursor-pointer"
                        }`}
                      >
                        {isFixed ? token.correct : token.text}
                      </motion.button>
                      <AnimatePresence>
                        {isActive && (
                          <motion.div
                            initial={{ opacity: 0, y: 10, scale: 0.9 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 10, scale: 0.9 }}
                            className="absolute z-50 top-full left-1/2 -translate-x-1/2 mt-3 w-64 bg-white rounded-2xl shadow-2xl border-2 border-slate-200 p-4"
                          >
                            <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-white border-t-2 border-l-2 border-slate-200 rotate-45" />
                            <p className={`text-xs font-black uppercase tracking-widest ${accent.text} mb-3 text-center`}>What's correct?</p>
                            <div className="grid grid-cols-2 gap-2">
                              {shuffledOptions.map((opt, oi) => (
                                <button
                                  key={oi}
                                  onClick={() => handleOptionClick(opt)}
                                  className={`px-3 py-3 rounded-xl ${accent.light} hover:opacity-80 border ${accent.border} font-display text-xl font-bold ${accent.text} transition`}
                                >
                                  {opt}
                                </button>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </span>
                  );
                })}
              </div>
              <AnimatePresence>
                {allFixed && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="mt-5 p-4 rounded-2xl bg-emerald-500 text-white flex items-center justify-center gap-3 shadow-lg"
                  >
                    <CheckCircle2 className="w-8 h-8" />
                    <span className="font-display text-2xl">All fixed! Brilliant!</span>
                  </motion.div>
                )}
              </AnimatePresence>
            </>
          )}
        </div>

        {/* Teaching points */}
        <div className={`rounded-2xl border-2 ${accent.border} ${accent.light} p-4`}>
          <p className={`text-xs font-black uppercase tracking-widest ${accent.text} mb-3`}>I Do — Teaching Points</p>
          <div className="flex flex-col gap-2">
            {lesson.iDo.map((point, i) => {
              const isIndented = point.startsWith("   ");
              return (
                <div key={i} className={`flex items-start gap-3 ${isIndented ? "pl-8" : ""}`}>
                  {!isIndented && (
                    <span className={`shrink-0 w-6 h-6 rounded-full ${accent.bg} text-white font-black text-xs flex items-center justify-center mt-0.5`}>{i + 1}</span>
                  )}
                  <span className={`font-body font-semibold text-base ${isIndented ? "text-slate-500" : "text-slate-700"} leading-snug`}>{point.trim()}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex justify-end mt-auto">
          {canProceed ? (
            <button
              data-testid="button-begin-wedo"
              onClick={onNext}
              className={`flex items-center gap-2 ${accent.bg} text-white font-display text-[1.4rem] px-10 py-4 rounded-2xl hover:opacity-90 transition shadow-xl animate-bounce`}
            >
              <Users className="w-6 h-6" /> We Do <ArrowRight className="w-6 h-6" />
            </button>
          ) : (
            <div className={`flex items-center gap-3 ${accent.text} font-display text-lg px-6 py-3 rounded-2xl ${accent.light} border ${accent.border}`}>
              {isComplex ? "Reveal the fix to continue…" : "Fix all errors to continue…"}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const DISCUSSION_STARTERS = ["I think…", "I notice…", "My answer is…", "Because…", "The reason is…"];

function WeDoScreen({ lesson, onNext }: { lesson: Lesson; onNext: () => void }) {
  const [qIdx, setQIdx] = useState(0);
  const [subPhase, setSubPhase] = useState<WeDoSubPhase>("question");
  const [timeLeft, setTimeLeft] = useState(20);
  const [seenAll, setSeenAll] = useState(false);
  const [yesCount, setYesCount] = useState(0);
  const [nearlyCount, setNearlyCount] = useState(0);
  const accent = CATEGORY_ACCENT[lesson.category];
  const questions = lesson.weDo;
  const current = questions[qIdx];
  const isLastQ = qIdx === questions.length - 1;

  useEffect(() => {
    if (subPhase !== "thinking") return;
    if (timeLeft <= 0) {
      setSubPhase("discuss");
      return;
    }
    const id = setTimeout(() => setTimeLeft(t => t - 1), 1000);
    return () => clearTimeout(id);
  }, [subPhase, timeLeft]);

  function startThinking() {
    setTimeLeft(20);
    setSubPhase("thinking");
  }

  function goToReveal() {
    setSubPhase("reveal");
    if (isLastQ) setSeenAll(true);
  }

  function goToNext() {
    if (!isLastQ) {
      setQIdx(qIdx + 1);
      setSubPhase("question");
    }
  }

  function goToPrev() {
    if (qIdx > 0) {
      setQIdx(qIdx - 1);
      setSubPhase("question");
    }
  }

  const questionLines = current.q.split("\n");

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
      <LIStrip lesson={lesson} />
      <div className="flex-1 min-h-0 flex flex-col p-5 gap-4 overflow-hidden">

        {/* Header bar */}
        <div className="shrink-0 flex items-center justify-between">
          <div className={`flex items-center gap-2 px-4 py-2 rounded-full ${accent.bg} text-white font-display text-base shadow`}>
            <Users className="w-4 h-4" />
            We Do · Question {qIdx + 1} of {questions.length}
          </div>
          <div className="flex gap-2">
            {questions.map((_, i) => (
              <div
                key={i}
                className={`rounded-full transition-all duration-300 ${
                  i === qIdx
                    ? `w-5 h-5 ${accent.bg} shadow-md scale-110`
                    : i < qIdx
                    ? `w-3 h-3 bg-emerald-400 mt-1`
                    : "w-3 h-3 bg-slate-200 mt-1"
                }`}
              />
            ))}
          </div>
        </div>

        {/* Question card — always shown */}
        <div className={`shrink-0 rounded-3xl bg-white border-[3px] ${accent.border} p-6 shadow-xl ${subPhase === "thinking" ? "opacity-60" : ""} transition-opacity`}>
          <div className="text-center">
            {questionLines.map((line, li) => (
              <p key={li} className={`font-display leading-snug ${li === 0 ? "text-[1.6rem] text-slate-800" : "text-[1.9rem] text-slate-900 font-black mt-2 italic"}`}>
                {line}
              </p>
            ))}
          </div>
        </div>

        {/* Phase content */}
        <div className="flex-1 min-h-0 flex flex-col gap-3 overflow-hidden">
          <AnimatePresence mode="wait">

            {subPhase === "question" && (
              <motion.div key="question-phase" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex-1 min-h-0 flex flex-col gap-3">
                <div className="flex flex-wrap gap-2 justify-center">
                  {DISCUSSION_STARTERS.map((s, i) => (
                    <span key={i} className={`px-4 py-2 rounded-full font-display text-base ${accent.light} ${accent.text} border ${accent.border} font-bold`}>{s}</span>
                  ))}
                </div>
                <button
                  data-testid="btn-wedo-think"
                  onClick={startThinking}
                  className={`mt-auto w-full py-5 rounded-2xl ${accent.bg} text-white font-display text-[1.5rem] shadow-xl hover:opacity-90 transition flex items-center justify-center gap-3`}
                >
                  🤔 Give the class thinking time!
                </button>
              </motion.div>
            )}

            {subPhase === "thinking" && (
              <motion.div key="thinking-phase" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="flex-1 min-h-0 flex flex-col items-center justify-center gap-4">
                <p className="font-display text-[1.3rem] text-slate-500">🤫 Thinking time…</p>
                <motion.div
                  animate={timeLeft <= 5 ? { scale: [1, 1.05, 1] } : {}}
                  transition={{ repeat: Infinity, duration: 0.6 }}
                  className={`font-display text-[5rem] leading-none font-black ${timeLeft <= 5 ? "text-rose-500" : "text-amber-500"}`}
                >
                  {timeLeft}
                </motion.div>
                <button
                  data-testid="btn-wedo-skip"
                  onClick={() => setSubPhase("discuss")}
                  className="px-6 py-2 rounded-xl bg-slate-100 text-slate-500 font-bold text-base hover:bg-slate-200 transition"
                >
                  Skip →
                </button>
              </motion.div>
            )}

            {subPhase === "discuss" && (
              <motion.div key="discuss-phase" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex-1 min-h-0 flex flex-col gap-3">
                <div className="rounded-2xl bg-emerald-500 text-white p-4 text-center shadow-lg">
                  <p className="font-display text-[1.5rem]">💬 Talk to your partner!</p>
                </div>
                <div className="flex flex-wrap gap-2 justify-center">
                  {["My answer is…", "I think it's…", "The reason is…", "I'm not sure because…"].map((s, i) => (
                    <span key={i} className="px-4 py-2 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-base">{s}</span>
                  ))}
                </div>
                <button
                  data-testid="btn-wedo-share"
                  onClick={goToReveal}
                  className={`mt-auto w-full py-5 rounded-2xl ${accent.bg} text-white font-display text-[1.4rem] shadow-xl hover:opacity-90 transition flex items-center justify-center gap-3`}
                >
                  Share with class <ArrowRight className="w-6 h-6" />
                </button>
              </motion.div>
            )}

            {subPhase === "reveal" && (
              <motion.div key="reveal-phase" initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="flex-1 min-h-0 flex flex-col gap-3">
                <div className="rounded-2xl bg-emerald-600 p-5 shadow-xl">
                  <p className="text-xs font-black uppercase tracking-widest text-emerald-200 mb-2 text-center">Answer</p>
                  <p className="font-display text-[1.5rem] text-white text-center leading-snug">{current.a}</p>
                </div>

                <div className="flex gap-3 justify-center">
                  <button
                    data-testid="btn-wedo-got-it"
                    onClick={() => setYesCount(y => y + 1)}
                    className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-emerald-100 text-emerald-800 border-2 border-emerald-300 font-display text-lg hover:bg-emerald-200 transition shadow"
                  >
                    ✋ Got it! {yesCount > 0 && <span className="bg-emerald-500 text-white w-7 h-7 rounded-full flex items-center justify-center text-sm font-black">{yesCount}</span>}
                  </button>
                  <button
                    data-testid="btn-wedo-nearly"
                    onClick={() => setNearlyCount(n => n + 1)}
                    className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-amber-100 text-amber-800 border-2 border-amber-300 font-display text-lg hover:bg-amber-200 transition shadow"
                  >
                    🙈 Nearly! {nearlyCount > 0 && <span className="bg-amber-500 text-white w-7 h-7 rounded-full flex items-center justify-center text-sm font-black">{nearlyCount}</span>}
                  </button>
                </div>

                <div className="flex items-center justify-between mt-auto">
                  <button
                    data-testid="button-prev-question"
                    onClick={goToPrev}
                    disabled={qIdx === 0}
                    className="flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-100 text-slate-600 font-bold text-base disabled:opacity-30 hover:bg-slate-200 transition"
                  >
                    <ChevronLeft className="w-5 h-5" /> Previous
                  </button>
                  <div className="flex gap-3">
                    {!isLastQ && (
                      <button
                        data-testid="button-next-question"
                        onClick={goToNext}
                        className={`flex items-center gap-2 px-6 py-3 rounded-xl ${accent.bg} text-white font-bold text-base hover:opacity-90 transition`}
                      >
                        Next Q <ChevronRight className="w-5 h-5" />
                      </button>
                    )}
                    {seenAll && (
                      <button
                        data-testid="button-begin-youdo"
                        onClick={onNext}
                        className="flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-800 text-white font-display text-base hover:bg-slate-700 transition shadow-lg"
                      >
                        You Do <ArrowRight className="w-5 h-5" />
                      </button>
                    )}
                    {isLastQ && !seenAll && (
                      <button
                        data-testid="button-reveal-answer"
                        onClick={goToReveal}
                        className={`flex items-center gap-2 px-6 py-3 rounded-xl ${accent.bg} text-white font-bold text-base hover:opacity-90 transition hidden`}
                      />
                    )}
                  </div>
                </div>
              </motion.div>
            )}

          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

function YouDoScreen({ lesson, onRestart }: { lesson: Lesson; onRestart: () => void }) {
  const [tier, setTier] = useState<Tier>("core");
  const [paragraphRevealed, setParagraphRevealed] = useState(false);
  const accent = CATEGORY_ACCENT[lesson.category];
  const isParagraph = lesson.id === "paragraphing";
  const data = (lesson as any)[tier] || (lesson as any).core;

  const tierConfig: Record<Tier, { label: string; pill: string }> = {
    support:   { label: "🟡 Support",   pill: "bg-yellow-400 text-yellow-900" },
    core:      { label: "🟢 Core",      pill: "bg-blue-500 text-white" },
    challenge: { label: "🔵 Challenge", pill: "bg-violet-600 text-white" },
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
      <LIStrip lesson={lesson} />
      <div className="flex-1 min-h-0 flex overflow-hidden">

        {/* Left panel — Task */}
        <div className="flex-1 min-h-0 flex flex-col p-5 gap-3 overflow-hidden border-r-2 border-amber-100">

          {/* Level selector */}
          <div className="shrink-0 flex gap-2 items-center">
            <span className="text-xs font-black uppercase tracking-widest text-amber-700 mr-1">Level:</span>
            {(["support", "core", "challenge"] as Tier[]).map((t) => (
              <button
                key={t}
                data-testid={`button-tier-${t}`}
                onClick={() => setTier(t)}
                className={`px-5 py-2 rounded-full font-display text-base transition shadow-sm ${tier === t ? tierConfig[t].pill + " shadow-md scale-105" : "bg-slate-100 text-slate-500 hover:bg-slate-200"}`}
              >
                {tierConfig[t].label}
              </button>
            ))}
          </div>

          {/* Task */}
          <div className={`shrink-0 rounded-2xl p-5 ${accent.bg} shadow-lg`}>
            <p className="font-display text-[1.3rem] text-white leading-snug">{data.task}</p>
          </div>

          {/* Word bank */}
          {data.wordBank && data.wordBank.length > 0 && (
            <div className="shrink-0 flex flex-wrap gap-2 items-center">
              <span className="text-xs font-black uppercase tracking-widest text-amber-700">Word bank:</span>
              {data.wordBank.map((w: string, i: number) => (
                <span key={i} className={`px-4 py-2 rounded-xl font-display text-base font-bold ${PASTEL_CIRCLES[i % PASTEL_CIRCLES.length]} shadow-sm`}>{w}</span>
              ))}
            </div>
          )}

          {/* Sentences */}
          <div className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-3">
            {data.sentences && data.sentences.length > 0 && (
              data.sentences.map((s: string, i: number) => (
                <div key={i} className={`flex items-start gap-4 bg-white rounded-2xl px-5 py-4 border-l-[5px] border-amber-400 shadow-md`}>
                  <span className={`shrink-0 w-9 h-9 rounded-full font-display text-base font-black flex items-center justify-center ${PASTEL_CIRCLES[i % PASTEL_CIRCLES.length]} shadow-sm`}>{i + 1}</span>
                  <p className="font-display text-[1.6rem] font-bold text-slate-800 leading-snug">{s}</p>
                </div>
              ))
            )}

            {tier === "challenge" && data.sentences && data.sentences.length === 0 && (
              <div className="flex flex-col gap-3 mt-1">
                {[1, 2, 3].map(n => (
                  <div key={n} className="h-14 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 flex items-center px-5">
                    <span className="text-slate-300 font-display text-lg">✏️ Write in your jotter…</span>
                  </div>
                ))}
              </div>
            )}

            {isParagraph && (
              <div className="mt-2">
                {!paragraphRevealed ? (
                  <button
                    data-testid="button-reveal-paragraphs"
                    onClick={() => setParagraphRevealed(true)}
                    className="w-full py-3 rounded-xl bg-emerald-500 text-white font-display text-xl hover:bg-emerald-600 transition shadow"
                  >
                    ✨ Reveal the fix
                  </button>
                ) : (
                  <div className="flex flex-col gap-3">
                    {(lesson as any).paragraphsFixed.map((p: string, i: number) => (
                      <div key={i} className={`rounded-xl px-4 py-3 border-l-4 border-emerald-400 bg-emerald-50 shadow-sm`}>
                        <span className="text-xs font-black uppercase tracking-widest text-emerald-600 block mb-1">Paragraph {i + 1}</span>
                        <p className="font-body text-lg font-semibold text-slate-700">{p}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {data.hint && (
              <div className="shrink-0 rounded-xl bg-yellow-50 border-2 border-yellow-200 px-4 py-3 flex items-start gap-2 shadow-sm">
                <Lightbulb className="w-5 h-5 text-yellow-500 shrink-0 mt-0.5" />
                <p className="font-body text-base font-bold text-yellow-800 leading-snug">{data.hint}</p>
              </div>
            )}
          </div>
        </div>

        {/* Right panel — Remember */}
        <div className="w-[38%] shrink-0 flex flex-col p-5 gap-3 overflow-hidden bg-violet-50/60">
          <div className="shrink-0">
            <p className="font-display text-[1.1rem] text-violet-800 font-bold">💜 Remember…</p>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-2">
            {lesson.remember && lesson.remember.length > 0 ? (
              lesson.remember.map((r, i) => {
                const indented = r.startsWith("   ");
                return (
                  <div key={i} className={`${indented ? "pl-5 border-l-4 border-violet-200" : ""}`}>
                    <p className={`font-body font-semibold text-base leading-snug ${indented ? "text-slate-500" : "text-violet-900 font-bold"}`}>
                      {r.trim()}
                    </p>
                  </div>
                );
              })
            ) : (
              <p className="text-slate-400 font-body text-sm italic">No extra notes for this lesson.</p>
            )}
          </div>

          <div className="shrink-0 rounded-xl border-2 border-dashed border-violet-300 px-4 py-3 bg-white/60">
            <p className="font-body text-sm font-bold text-violet-600 text-center leading-snug">
              Exit ticket: Write 1 perfect example — underline the key part that proves you've got it.
            </p>
          </div>

          <button
            data-testid="button-back-to-lessons"
            onClick={onRestart}
            className="shrink-0 flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white border-2 border-slate-200 text-slate-600 font-display text-base hover:bg-slate-50 transition shadow-sm"
          >
            <RotateCcw className="w-4 h-4" /> Choose another lesson
          </button>
        </div>

      </div>
    </div>
  );
}

export default function GrammarToolkit() {
  const [, setLocation] = useLocation();
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);
  const [phase, setPhase] = useState<Phase>("li");
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [favourites, setFavourites] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem("wot-favourites") || "[]"); } catch { return []; }
  });

  useEffect(() => {
    localStorage.setItem("wot-favourites", JSON.stringify(favourites));
  }, [favourites]);

  function toggleFav(id: string) {
    setFavourites((f) => f.includes(id) ? f.filter((x) => x !== id) : [...f, id]);
  }

  function selectLesson(lesson: Lesson) {
    setSelectedLesson(lesson);
    setPhase("li");
  }

  function restart() {
    setSelectedLesson(null);
    setPhase("li");
  }

  const filtered = LESSONS.filter((l) => activeCategory === "All" || l.category === activeCategory);
  const sorted = [...filtered].sort((a, b) => {
    const aFav = favourites.includes(a.id);
    const bFav = favourites.includes(b.id);
    if (aFav && !bFav) return -1;
    if (!aFav && bFav) return 1;
    return 0;
  });

  const phases: { id: Phase; label: string }[] = [
    { id: "li",    label: "LI" },
    { id: "ido",   label: "I Do" },
    { id: "wedo",  label: "We Do" },
    { id: "youdo", label: "You Do" },
  ];

  const accent = selectedLesson ? CATEGORY_ACCENT[selectedLesson.category] : CATEGORY_ACCENT["Sentence Basics"];

  return (
    <div className="fixed inset-0 overflow-hidden flex flex-col bg-[#fffbf0]" data-testid="grammar-toolkit-page">

      {/* Top header bar — amber gradient */}
      <header className="shrink-0 flex items-center gap-4 px-5 py-3 shadow-lg" style={{ background: "linear-gradient(135deg, #78350f 0%, #d97706 100%)" }}>
        <button
          data-testid="button-back-to-hub"
          onClick={() => setLocation("/")}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/20 hover:bg-white/30 transition font-bold text-white text-sm backdrop-blur"
        >
          <ChevronLeft className="w-4 h-4" /> Hub
        </button>

        <div className="flex items-center gap-3 min-w-0">
          <span className="text-2xl shrink-0">✍️</span>
          <h1 className="font-display text-xl text-white truncate">Write on Track Toolkit</h1>
          {selectedLesson && (
            <>
              <span className="text-white/40 text-lg mx-1 shrink-0">›</span>
              <span className="text-xs font-black px-3 py-1 rounded-full bg-white/20 text-white shrink-0">{selectedLesson.category}</span>
              <span className="font-bold text-white/90 text-base truncate">{selectedLesson.title}</span>
            </>
          )}
        </div>

        {selectedLesson && (
          <div className="ml-auto flex gap-1 shrink-0">
            {phases.map((p) => (
              <button
                key={p.id}
                data-testid={`button-phase-${p.id}`}
                onClick={() => setPhase(p.id)}
                className={`px-4 py-2 rounded-xl font-display text-sm transition ${phase === p.id ? "bg-white text-amber-800 shadow-md" : "bg-white/20 text-white hover:bg-white/30"}`}
              >
                {p.label}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* Main layout */}
      <div className="flex-1 min-h-0 flex overflow-hidden">

        {/* Sidebar */}
        <aside className="w-64 shrink-0 flex flex-col overflow-hidden" style={{ background: "#1c0f00" }}>
          {/* Category filters */}
          <div className="shrink-0 p-3 border-b border-white/10">
            <div className="flex flex-wrap gap-1">
              <button
                data-testid="button-category-all"
                onClick={() => setActiveCategory("All")}
                className={`px-3 py-1 rounded-full text-xs font-black transition ${activeCategory === "All" ? "bg-amber-500 text-white" : "bg-white/10 text-white/60 hover:bg-white/20"}`}
              >
                All
              </button>
              {CATEGORIES.map((cat) => {
                const a = CATEGORY_ACCENT[cat];
                return (
                  <button
                    key={cat}
                    data-testid={`button-category-${cat.toLowerCase().replace(/\s+/g, "-")}`}
                    onClick={() => setActiveCategory(cat)}
                    className={`px-3 py-1 rounded-full text-xs font-black transition ${activeCategory === cat ? a.bg + " text-white" : "bg-white/10 text-white/60 hover:bg-white/20"}`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Lesson list */}
          <div className="flex-1 min-h-0 overflow-y-auto p-2 flex flex-col gap-1">
            {sorted.map((lesson) => {
              const a = CATEGORY_ACCENT[lesson.category];
              const isActive = selectedLesson?.id === lesson.id;
              const isFav = favourites.includes(lesson.id);
              return (
                <div key={lesson.id} className="relative">
                  <button
                    data-testid={`button-lesson-${lesson.id}`}
                    onClick={() => selectLesson(lesson)}
                    className={`w-full text-left rounded-xl p-3 pr-10 transition border ${isActive ? a.bg + " border-transparent shadow-lg" : "bg-white/8 border-white/10 hover:bg-white/15"}`}
                    style={!isActive ? { backgroundColor: "rgba(255,255,255,0.06)" } : undefined}
                  >
                    <span className={`inline-block text-[10px] font-black px-2 py-0.5 rounded-full mb-1 ${isActive ? "bg-white/20 text-white" : a.bg + " text-white"}`}>{lesson.category}</span>
                    <p className={`font-display text-[0.95rem] leading-tight ${isActive ? "text-white" : "text-white/80"}`}>{lesson.title}</p>
                  </button>
                  <button
                    data-testid={`button-fav-${lesson.id}`}
                    onClick={(e) => { e.stopPropagation(); toggleFav(lesson.id); }}
                    className="absolute top-2 right-2 w-7 h-7 flex items-center justify-center rounded-lg hover:bg-white/10 transition"
                  >
                    <Star className={`w-4 h-4 ${isFav ? "fill-amber-400 text-amber-400" : "text-white/30"}`} />
                  </button>
                </div>
              );
            })}
          </div>
        </aside>

        {/* Phase content area */}
        <main className="flex-1 min-h-0 flex flex-col bg-[#fffbf0] overflow-hidden">
          {!selectedLesson ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-5 text-center p-8">
              <motion.span initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-8xl">✍️</motion.span>
              <h2 className="font-display text-4xl text-amber-800">Choose a lesson to begin</h2>
              <p className="font-body text-lg text-amber-700/70 max-w-md">
                Select a grammar lesson from the left panel. Each lesson has four phases: LI, I Do, We Do and You Do.
              </p>
              <div className="flex flex-wrap gap-2 justify-center mt-2">
                {CATEGORIES.map((cat) => {
                  const a = CATEGORY_ACCENT[cat];
                  const count = LESSONS.filter((l) => l.category === cat).length;
                  return (
                    <button key={cat} onClick={() => setActiveCategory(cat)} className={`px-4 py-2 rounded-full text-white font-display text-sm ${a.bg} hover:opacity-90 transition shadow`}>
                      {cat} ({count})
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
              {phase === "li"    && <LIScreen    key={selectedLesson.id}            lesson={selectedLesson} onNext={() => setPhase("ido")} />}
              {phase === "ido"   && <IDoScreen   key={selectedLesson.id + "_ido"}   lesson={selectedLesson} onNext={() => setPhase("wedo")} />}
              {phase === "wedo"  && <WeDoScreen  key={selectedLesson.id + "_wedo"}  lesson={selectedLesson} onNext={() => setPhase("youdo")} />}
              {phase === "youdo" && <YouDoScreen key={selectedLesson.id + "_youdo"} lesson={selectedLesson} onRestart={restart} />}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
