import { useEffect, useMemo, useRef, useState } from "react";

const PASTEL = ["#FFB3BA","#FFDFBA","#FFFFBA","#BAFFC9","#BAE1FF","#D4BAFF","#FFB3F0"];

const LESSONS = [
  {
    id:"capitals",category:"Sentence Basics",title:"Capital Letters & Full Stops",
    li:"I can use capital letters and full stops correctly in my sentences.",
    sc:["I can say where a capital letter goes","I can put a full stop at the end of a sentence","I can check my own writing for missing capitals and full stops"],
    broken:"the dog ran into the garden it knocked over the flowerpot",
    fixed:"The dog ran into the garden. It knocked over the flowerpot.",
    fixedWords:["The","It"],
    explanation:"Every sentence starts with a capital letter and ends with a full stop. Two separate ideas = two separate sentences, each with its own capital and full stop.",
    remember:[
      "Every sentence STARTS with a capital letter.",
      "Every sentence ENDS with a full stop ( . )",
      "A new sentence needs a NEW capital — even in the middle of a paragraph.",
      "Two sentences run together without punctuation is called a run-on sentence — avoid this!",
    ],
    iDo:["Every sentence STARTS with a capital letter.","Every sentence ENDS with a full stop.","A new sentence = a new capital letter.","Check: does each sentence make sense on its own?"],
    weDo:[
      {q:"How many sentences are in:\n'the cat slept the dog barked'?",a:"Two! 'The cat slept.' and 'The dog barked.'"},
      {q:"Fix this: 'she jumped over the puddle she got wet anyway'",a:"She jumped over the puddle. She got wet anyway."},
      {q:"Where does the capital go in a sentence?",a:"At the very beginning — the first letter of the first word!"},
    ],
    support:{task:"Add capital letters and full stops to each sentence.",sentences:["the sun was shining brightly","a spider crawled across the wall","max and his dog went for a walk"],hint:"🟡 Find the start and end of each sentence. Read it aloud — a natural pause = full stop."},
    core:{task:"This paragraph has no capital letters or full stops. Rewrite it correctly.",sentences:["the children ran out to play it was a sunny day they played football in the playground then the bell rang and they went back inside"],hint:"Read it aloud — your voice will pause at each full stop."},
    challenge:{task:"Write 5 sentences about your morning routine. Then use a simple self-check list to check your capitals and full stops.",sentences:[],hint:"Every sentence needs both. Check your own work twice before you swap!"},
  },
  {
    id:"kernelsentences",category:"Sentence Basics",title:"Kernel Sentences",
    li:"I can write a kernel sentence and explain what one is.",
    sc:["I can say what a kernel sentence is","I can identify the subject and verb in a sentence","I can write my own kernel sentence"],
    broken:"quickly the big spotted dog was running very fast through the muddy park",
    fixed:"The dog ran.",
    fixedWords:["The","dog","ran."],
    explanation:"A kernel sentence is the shortest possible complete sentence — just a subject (who/what) and a verb (the action). Strip away all adjectives, adverbs and extra phrases and what's left is the kernel.",
    remember:[
      "A kernel sentence = SUBJECT + VERB. Nothing else.",
      "SUBJECT = who or what the sentence is about.",
      "VERB = what they do or are.",
      "e.g.  The bird sang.  ·  She laughed.  ·  Rain fell.",
      "It must be complete — 'The dog' is NOT a kernel sentence. There is no verb.",
    ],
    iDo:["A kernel sentence has just TWO parts:","   SUBJECT — who or what the sentence is about.","   VERB — what they do or are.","Examples: The bird sang.  ·  She laughed.  ·  Rain fell.","Short and simple — but still a real, complete sentence!"],
    weDo:[
      {q:"What is the kernel in:\n'The excited children ran quickly to the playground.'?",a:"The children ran."},
      {q:"Is this a kernel sentence?\n'The fluffy cat purred loudly on the warm sofa.'",a:"No — strip it back: 'The cat purred.' That's the kernel."},
      {q:"Write a kernel sentence about a fish.",a:"e.g. The fish swam."},
    ],
    support:{task:"Find the kernel sentence hidden inside each long sentence. Write just the subject and verb.",sentences:["The tiny, hungry mouse crept slowly along the skirting board.","Three loud, noisy seagulls flew over the busy harbour.","The old, rusty gate creaked in the cold winter wind."],hint:"🟡 Ask: WHO or WHAT is it about? WHAT do they do? That's your kernel!"},
    core:{task:"Write a kernel sentence for each subject. Then expand it by adding adjectives and adverbs below.",sentences:["A fox — write a kernel sentence, then expand it.","A rocket — write a kernel sentence, then expand it.","A pupil — write a kernel sentence, then expand it."],hint:"Kernel first, then add detail. Compare your expanded version to the kernel!"},
    challenge:{task:"Write a paragraph of 5 sentences. Underneath, write the kernel for each one. Underline the kernel words inside your paragraph.",sentences:[],hint:"Your kernels should each be just 3–4 words maximum."},
  },
  {
    id:"fragments",category:"Sentence Basics",title:"Sentence Fragments",
    li:"I can identify a sentence fragment and explain what is missing.",
    sc:["I can say what makes a complete sentence","I can spot a fragment","I can fix a fragment to make a full sentence"],
    broken:"Running through the rain. The boy. Because she was scared.",
    fixed:"He was running through the rain. The boy laughed. She hid because she was scared.",
    fixedWords:["He","was","laughed.","She","hid"],
    explanation:"A fragment looks like a sentence but is missing a subject, a verb, or both. It doesn't make complete sense on its own — the reader is left wondering what happened.",
    remember:[
      "A complete sentence needs: SUBJECT + VERB.",
      "A FRAGMENT is missing one or both of these.",
      "   'Running fast.' → no subject. WHO is running?",
      "   'The cat.' → no verb. WHAT does the cat do?",
      "   'Because it was cold.' → no main clause. So what happened?",
      "Fix it by adding whatever is missing.",
    ],
    iDo:["A complete sentence needs: a SUBJECT + a VERB.","A FRAGMENT is missing one or both.","'Running fast.' — no subject! Who is running?","'The cat.' — no verb! What does the cat do?","'Because it was cold.' — incomplete thought. What happened because of the cold?"],
    weDo:[
      {q:"Sentence or fragment?\n'Jumped over the fence.'",a:"Fragment! No subject — who jumped?"},
      {q:"Sentence or fragment?\n'The old bus stopped.'",a:"Sentence! Subject = the bus. Verb = stopped. ✓"},
      {q:"Fix this fragment:\n'The hungry children.'",a:"e.g. The hungry children ate their lunch."},
    ],
    support:{task:"Write S (sentence) or F (fragment) next to each one. Fix the fragments.",sentences:["The rain poured down all day.","Jumped into the puddle.","A big, scary spider.","The teacher smiled at the class."],hint:"🟡 Ask: who? and what do they do? If you can't answer both, it's a fragment."},
    core:{task:"Fix each fragment by adding what is missing. Write the complete sentence in your jotter.",sentences:["Ran as fast as she could.","The tiny, silver fish.","Because it was too loud.","Fell off the shelf with a crash."],hint:"You might need to add a subject, a verb, or a whole main clause."},
    challenge:{task:"Write 3 fragments and 3 complete sentences, mixed up. Use your self-check list to sort them out and fix the fragments.",sentences:[],hint:"Make your fragments tricky — long ones can still be fragments!"},
  },
  {
    id:"nouns",category:"Nouns",title:"Common & Proper Nouns",
    li:"I can identify common and proper nouns in a sentence.",
    sc:["I can say what a noun is","I can explain the difference between common and proper nouns","I can use proper nouns correctly with capital letters"],
    broken:"my friend isla lives in glasgow and loves pizza",
    fixed:"My friend a friend lives in Glasgow and loves pizza.",
    fixedWords:["My","a friend","Glasgow"],
    explanation:"Proper nouns are the specific names of people, places, days, months and titles. They always begin with a capital letter — wherever they appear in the sentence, not just at the start.",
    remember:[
      "A NOUN is a naming word — a person, place, thing or idea.",
      "COMMON noun = a general name: dog, city, teacher, book.",
      "PROPER noun = a specific name: a pet dog, Glasgow, the teacher, Monday.",
      "Proper nouns ALWAYS start with a capital letter, even in the middle of a sentence.",
      "Also proper nouns: days of the week (Monday), months (January), book and film titles.",
    ],
    iDo:["A noun is a naming word — a person, place, thing or idea.","COMMON noun = a general name: dog, city, teacher.","PROPER noun = a specific name: a pet dog, Glasgow, the teacher.","Proper nouns ALWAYS have a capital letter.","Also: days (Monday), months (January), titles (Harry Potter)."],
    weDo:[
      {q:"Is 'dog' a common or proper noun?",a:"Common noun — it could be any dog!"},
      {q:"Is 'Loch Ness' a common or proper noun?",a:"Proper noun — it's a specific place. Needs a capital!"},
      {q:"Fix this: 'my dog rex lives in edinburgh'",a:"My dog a pet dog lives in Edinburgh."},
    ],
    support:{task:"Underline all the nouns. Circle the proper nouns and fix the capital letters.",sentences:["my teacher is called mrs smith.","the cat sat on the roof in london.","jake and his friend visited scotland."],hint:"🟡 Names of specific people and places are proper nouns — they need capitals."},
    core:{task:"Write 3 sentences. Each must contain at least one common noun AND one proper noun. Underline your proper nouns.",sentences:[],hint:"Think of a person you know, a place you've been, or a book/film title. Capital letter every time!"},
    challenge:{task:"Write a paragraph about your weekend. Highlight every noun and label each as common (C) or proper (P).",sentences:[],hint:"Include at least 4 proper nouns. Days and months count too!"},
  },
  {
    id:"collectivenouns",category:"Nouns",title:"Collective Nouns",
    li:"I can recognise and use collective nouns.",
    sc:["I can say what a collective noun is","I can match collective nouns to the correct groups","I can use a collective noun in a sentence"],
    broken:"A group of fish swam past. A group of wolves howled.",
    fixed:"A shoal of fish swam past. A pack of wolves howled.",
    fixedWords:["shoal","pack"],
    explanation:"A collective noun is a single word that names a whole group. 'A group of' is always grammatically correct, but using the precise collective noun makes writing more interesting and accurate.",
    remember:[
      "A COLLECTIVE NOUN names a whole group with one word.",
      "a FLOCK of birds / sheep",
      "a PACK of wolves / dogs",
      "a SWARM of bees / wasps / flies",
      "a HERD of cows / elephants / deer",
      "a SHOAL of fish   ·   a PRIDE of lions",
      "a CLASS of pupils   ·   a BUNCH of flowers",
    ],
    iDo:["A collective noun names a GROUP of things.","a FLOCK of birds","a PACK of wolves","a SWARM of bees","a HERD of cows","a SHOAL of fish","a PRIDE of lions"],
    weDo:[
      {q:"What is the collective noun for a group of fish?",a:"A shoal of fish!"},
      {q:"What is the collective noun for a group of lions?",a:"A pride of lions!"},
      {q:"What is the collective noun for a group of bees?",a:"A swarm of bees!"},
    ],
    support:{task:"Match the collective noun to the group. Write the full phrase in your jotter.",wordBank:["flock","pack","swarm","herd","bunch"],sentences:["___ of wolves","___ of sheep","___ of bees","___ of flowers"],hint:"🟡 Use each word from the box once only."},
    core:{task:"Write a sentence for each collective noun below. Make it interesting — add adjectives or adverbs.",sentences:["a pride of lions","a flock of birds","a shoal of fish","a herd of elephants"],hint:"e.g. A huge pride of lions rested lazily in the warm afternoon sun."},
    challenge:{task:"Write a paragraph describing a wildlife scene. Use at least 4 different collective nouns. Underline each one.",sentences:[],hint:"Try: a parliament of owls, a murder of crows, a bloat of hippos — look up unusual ones and use them!"},
  },
  {
    id:"adjectives",category:"Adjectives",title:"Expanding with Adjectives",
    li:"I can expand a simple sentence by adding adjectives.",
    sc:["I can say what an adjective does","I can add adjectives to a noun in a sentence","I can use two adjectives before a noun, separated by a comma"],
    broken:"The dog ran across the field.",
    fixed:"The huge, muddy dog ran across the soggy field.",
    fixedWords:["huge,","muddy","soggy"],
    explanation:"Adjectives describe nouns and make writing more vivid and precise. When two adjectives come before a noun, separate them with a comma. The comma replaces the word 'and'.",
    remember:[
      "An adjective is a DESCRIBING word — it tells us more about a noun.",
      "ONE adjective before a noun: the huge dog.",
      "TWO adjectives before a noun: the huge, muddy dog.",
      "The comma between them replaces 'and': huge and muddy → huge, muddy.",
      "Adjectives can also go after the verb: The dog was huge and muddy. (no comma needed here)",
    ],
    iDo:["An adjective is a describing word — it tells us more about a noun.","One adjective: the huge dog.","Two adjectives with a comma: the huge, muddy dog.","The comma replaces 'and': huge AND muddy → huge, muddy."],
    weDo:[
      {q:"Add an adjective to: 'The cat sat on the mat.'",a:"e.g. The fluffy cat sat on the soft mat."},
      {q:"Add TWO adjectives to: 'A bird flew over the house.'",a:"e.g. A tiny, colourful bird flew over the tall house."},
      {q:"What punctuation goes between two adjectives before a noun?",a:"A comma! e.g. the cold, windy day."},
    ],
    support:{task:"Add ONE adjective from the word bank to each sentence. Write it in the gap.",wordBank:["tiny","loud","shiny","cold","fluffy","old"],sentences:["The ___ bird landed on the branch.","She picked up a ___ coin from the ground.","The ___ wind blew through the window."],hint:"🟡 Choose an adjective that makes sense with the noun it describes."},
    core:{task:"Expand each sentence by adding adjectives. In at least ONE sentence, use TWO adjectives before a noun with a comma.",sentences:["The dog sat by the door.","A car drove past the school.","The children played in the park."],hint:"Try to make the reader picture the scene. Avoid overused adjectives like 'nice' or 'big'."},
    challenge:{task:"Write 4 sentences. Each must include at least TWO adjectives before a noun, separated by a comma. Underline all adjectives.",sentences:[],hint:"Can you avoid repeating the same adjective twice across all 4 sentences?"},
  },
  {
    id:"comparativeadj",category:"Adjectives",title:"Comparative Adjectives",
    li:"I can use comparative and superlative adjectives to compare things.",
    sc:["I can say what a comparative adjective does","I can form comparatives using -er and more","I can form superlatives using -est and most"],
    broken:"An elephant is big but a whale is big too.",
    fixed:"An elephant is big but a whale is even bigger.",
    fixedWords:["even","bigger."],
    explanation:"Comparative adjectives compare two things. Superlative adjectives compare three or more. Short adjectives add -er/-est. Longer adjectives use more/most. Some are irregular and must be learned.",
    remember:[
      "COMPARATIVE — comparing TWO things:",
      "   Short adjectives: add -er: tall → taller, fast → faster, big → bigger.",
      "   Long adjectives: use more: more interesting, more dangerous.",
      "SUPERLATIVE — comparing THREE or more things:",
      "   Short adjectives: add -est: tallest, fastest, biggest.",
      "   Long adjectives: use most: most interesting, most dangerous.",
      "IRREGULAR (must learn these): good → better → best  ·  bad → worse → worst  ·  far → further → furthest.",
    ],
    iDo:["COMPARATIVE — comparing two things. Add -er or use 'more'.","   tall → taller · fast → faster · big → bigger (double the g!)","   interesting → more interesting · dangerous → more dangerous","SUPERLATIVE — comparing three or more. Add -est or use 'most'.","   tallest · fastest · biggest · most interesting","IRREGULAR: good → better → best · bad → worse → worst"],
    weDo:[
      {q:"What is the comparative of 'cold'?",a:"Colder! 'Today is colder than yesterday.'"},
      {q:"What is the comparative of 'interesting'?",a:"More interesting! It's too long to add -er."},
      {q:"True or false: 'goodest' is a word.",a:"False! The comparative is BETTER and the superlative is BEST."},
    ],
    support:{task:"Fill in the comparative adjective for the word in brackets.",sentences:["A cheetah is fast, but a racing car is ___ (fast).","This book is long, but that one is even ___ (long).","The first film was good but the second was ___ (good)."],hint:"🟡 Add -er, or use 'more', or check the irregular list above. Watch spelling — big → bigger!"},
    core:{task:"Write a sentence using each comparative adjective below. Make sure you compare TWO things in each.",sentences:["smaller","more colourful","louder","better"],hint:"Use the word 'than' to make the comparison clear: e.g. 'A cat is smaller than a dog.'"},
    challenge:{task:"Write a paragraph comparing two animals. Use at least 4 comparative or superlative adjectives. Underline each one and label it C (comparative) or S (superlative).",sentences:[],hint:"e.g. compare a lion and a tiger, a shark and a dolphin, or choose your own pair."},
  },
  {
    id:"verbtense",category:"Verbs",title:"Verb Tense — Past & Present",
    li:"I can identify and use verbs in the past and present tense.",
    sc:["I can say what a verb is","I can change a verb from present to past tense","I can keep tense consistent throughout my writing"],
    broken:"Yesterday the children play in the park and run around.",
    fixed:"Yesterday the children played in the park and ran around.",
    fixedWords:["played","ran"],
    explanation:"Past tense tells us what already happened. Present tense tells us what is happening now. The key rule is consistency — do not switch between tenses in the same piece of writing.",
    remember:[
      "PRESENT tense — happening NOW: I run. She jumps. They eat.",
      "PAST tense — already happened: I ran. She jumped. They ate.",
      "Regular verbs: add -ed in the past: walk → walked, jump → jumped, call → called.",
      "IRREGULAR verbs change completely — you must learn these:",
      "   run → ran  ·  eat → ate  ·  go → went  ·  come → came  ·  see → saw  ·  take → took.",
      "Stay in ONE tense throughout — mixing past and present is a common error!",
    ],
    iDo:["A verb is a doing or being word: run, jump, is, was.","PRESENT tense — happening now: I run. She jumps. They eat.","PAST tense — already happened: I ran. She jumped. They ate.","Regular verbs add -ed: walk → walked, call → called.","Irregular verbs change completely: run → ran, eat → ate, go → went."],
    weDo:[
      {q:"Change to past tense: 'She walks to school.'",a:"She walked to school. (regular: add -ed)"},
      {q:"Change to past tense: 'They eat their lunch.'",a:"They ate their lunch. (irregular — must learn this one!)"},
      {q:"What's wrong?\n'Yesterday I go to the shops and buy a sandwich.'",a:"'Yesterday' tells us it's past tense, so: I went to the shops and bought a sandwich."},
    ],
    support:{task:"Change each verb in brackets to the past tense. Write the full sentence.",sentences:["She ___ (walk) to the park after school.","The dog ___ (bark) at the postman.","We ___ (eat) our lunch outside."],hint:"🟡 Most just need -ed. 'Eat' is irregular — the past tense is 'ate'."},
    core:{task:"Rewrite this paragraph in the past tense. Change every verb.",sentences:["The fox creeps through the forest. It sniffs the air and listens carefully. Then it spots a rabbit and runs after it. The rabbit escapes down a hole."],hint:"Check every verb — some are regular (add -ed) and some are irregular (run → ran, see → saw)."},
    challenge:{task:"Write two short paragraphs about the same event — one in present tense, one in past tense. Underline all verbs and label them (pres) or (past).",sentences:[],hint:"This shows you can control tense deliberately. No mixing allowed in either paragraph!"},
  },
  {
    id:"subjectverb",category:"Verbs",title:"Subject & Verb Agreement",
    li:"I can make sure the subject and verb agree in a sentence.",
    sc:["I can say what subject-verb agreement means","I can spot when a verb doesn't agree with its subject","I can write sentences with correct subject-verb agreement"],
    broken:"The children was playing outside. The dogs barks loudly.",
    fixed:"The children were playing outside. The dogs bark loudly.",
    fixedWords:["were","bark"],
    explanation:"The verb must always match (agree with) its subject. A singular subject takes a singular verb form. A plural subject takes a plural verb form.",
    remember:[
      "SINGULAR subject (one person/thing) = singular verb form.",
      "   The dog BARKS.  ·  She WAS happy.  ·  He RUNS.",
      "PLURAL subject (more than one) = plural verb form.",
      "   The dogs BARK.  ·  They WERE happy.  ·  We RUN.",
      "The tricky ones to watch: was/were  ·  is/are  ·  has/have  ·  does/do.",
      "Quick check: find the subject first, then ask — singular or plural?",
      "Watch out: 'everyone', 'nobody', 'someone' are SINGULAR!",
    ],
    iDo:["The SUBJECT and VERB must match — this is called agreement.","SINGULAR (one): The dog BARKS. She WAS happy.","PLURAL (more than one): The dogs BARK. They WERE happy.","Common mistake: 'The children WAS' ✗ → 'The children WERE' ✓","Watch out: 'everyone / nobody / someone' = singular!"],
    weDo:[
      {q:"Which is correct:\n'The boys was running' or 'The boys were running'?",a:"The boys WERE running. Boys is plural → were."},
      {q:"Fix this: 'She were very tired after the race.'",a:"She WAS very tired. She = singular → was."},
      {q:"Which is correct:\n'The cat sleep' or 'The cat sleeps'?",a:"The cat SLEEPS — singular subject needs -s on the verb."},
    ],
    support:{task:"Choose the correct verb from the brackets and write the full sentence.",sentences:["The girl ___ (was / were) eating her lunch.","The puppies ___ (was / were) very playful.","He ___ (run / runs) to school every morning."],hint:"🟡 Find the subject first. Is it singular (one) or plural (more than one)?"},
    core:{task:"Find and fix the subject-verb agreement error in each sentence.",sentences:["The children was very excited about the trip.","My dog bark at every person who walks past.","She were the fastest runner in the class.","The birds flies south every winter."],hint:"Underline the subject first, then check if the verb matches it."},
    challenge:{task:"Write 5 sentences using these subjects. Make sure every verb agrees: 'The team', 'My friends and I', 'She', 'The wolves', 'Everyone'.",sentences:[],hint:"'Everyone' is singular! Say 'Everyone was ready.' not 'Everyone were ready.'"},
  },
  {
    id:"conjunctions",category:"Conjunctions",title:"Conjunctions — Compound Sentences",
    li:"I can use conjunctions to join two clauses and make a compound sentence.",
    sc:["I can name the FANBOYS conjunctions","I can join two clauses using a conjunction","I can choose the conjunction that best fits the meaning"],
    broken:"I was tired. I stayed up late.",
    fixed:"I was tired but I stayed up late.",
    fixedWords:["but"],
    explanation:"A conjunction joins two main clauses to make a compound sentence. The choice of conjunction is important — it changes the meaning of the sentence.",
    remember:[
      "FANBOYS: For · And · Nor · But · Or · Yet · So",
      "AND — adds ideas: I was cold and I was tired.",
      "BUT — contrasts (shows a difference): I was tired but I stayed up late.",
      "SO — shows a result: It was raining so we stayed inside.",
      "OR — offers a choice: You can sit here or you can sit there.",
      "BECAUSE — gives a reason: I was late because the bus broke down.",
      "Choose carefully — the conjunction changes the MEANING!",
    ],
    iDo:["A conjunction joins two sentences or clauses together.","FANBOYS: For · And · Nor · But · Or · Yet · So","AND — adds: I was hungry AND I ate my lunch.","BUT — contrasts: I wanted crisps BUT there were none left.","SO — result: It was dark SO she switched on the light."],
    weDo:[
      {q:"Join with the best conjunction:\n'It was raining. We went outside.'",a:"It was raining but we went outside. (contrast!)"},
      {q:"Join with the best conjunction:\n'She studied hard. She passed the test.'",a:"She studied hard so she passed the test. (result!)"},
      {q:"Which conjunction fits?\n'I like cats ___ dogs.'",a:"AND — she likes both!"},
    ],
    support:{task:"Choose the best conjunction from the box to join each pair. Write the full sentence.",wordBank:["and","but","so","or"],sentences:["I was cold. / I put on my coat.","She wanted juice. / There was none left.","We could walk. / We could get the bus."],hint:"🟡 Think about the relationship: contrast? result? choice? addition?"},
    core:{task:"Join each pair using the best conjunction. Write the complete sentence.",sentences:["The match was cancelled. / It was raining heavily.","I practised every day. / I got much better.","We could go to the park. / We could stay inside."],hint:"Don't just pick 'and' every time — think about which conjunction best fits the meaning."},
    challenge:{task:"Write a paragraph (5 sentences) about your favourite place. Use at least 3 different FANBOYS conjunctions. Circle each one.",sentences:[],hint:"Can you use 'but', 'so' and 'or' rather than relying on 'and'?"},
  },
  {
    id:"subconj",category:"Conjunctions",title:"Subordinating Conjunctions",
    li:"I can use subordinating conjunctions to write complex sentences.",
    sc:["I can name at least 4 subordinating conjunctions","I can attach a subordinate clause to a main clause","I can move the subordinate clause to the start and punctuate correctly"],
    broken:"I went to bed. I was tired.",
    fixed:"I went to bed because I was tired.",
    fixedWords:["because"],
    explanation:"A subordinating conjunction joins a main clause to a subordinate clause. The subordinate clause cannot stand alone — it depends on the main clause. If the subordinate clause comes FIRST in the sentence, it is followed by a comma.",
    remember:[
      "Subordinating conjunctions: because · when · although · while · if · since · until · after · before",
      "The subordinate clause CANNOT stand alone — it needs the main clause.",
      "Main clause + sub clause (no comma needed):",
      "   I stayed inside BECAUSE it was raining.",
      "   She smiled ALTHOUGH she was nervous.",
      "Sub clause FIRST → comma after it:",
      "   BECAUSE it was raining, I stayed inside.",
      "   ALTHOUGH she was nervous, she smiled.",
    ],
    iDo:["Subordinating conjunctions create COMPLEX sentences.","because · when · although · while · if · since · until · after · before","Main clause first: I stayed inside BECAUSE it was raining.","Sub clause first → comma: ALTHOUGH it was raining, I stayed inside.","The subordinate clause cannot stand alone — it needs the main clause!"],
    weDo:[
      {q:"Join using 'although':\n'She was scared. She kept going.'",a:"She kept going although she was scared.\nAlthough she was scared, she kept going. (comma!)"},
      {q:"Join using 'when':\n'I felt sick. I ate too much.'",a:"I felt sick when I ate too much."},
      {q:"When do you need a comma in a complex sentence?",a:"When the SUBORDINATE CLAUSE comes FIRST."},
    ],
    support:{task:"Choose a subordinating conjunction from the box to join each pair. Write the full sentence.",wordBank:["because","when","although","if"],sentences:["I was happy. / It was my birthday.","She was tired. / She stayed up late.","We can go out. / It stops raining."],hint:"🟡 'although' = contrast  ·  'because' = reason  ·  'if' = condition  ·  'when' = time"},
    core:{task:"Join each pair using a subordinating conjunction. Then rewrite ONE with the sub clause at the START — add a comma!",sentences:["The dog barked. / A stranger knocked on the door.","I always eat breakfast. / It gives me energy.","She practised every day. / She wanted to improve.","They got lost. / They didn't have a map."],hint:"Sub clause first → comma: Although it was cold, we went outside. ✓"},
    challenge:{task:"Write a paragraph using at least 4 different subordinating conjunctions. Underline each one. Move some sub clauses to the start of sentences.",sentences:[],hint:"Challenge: use because, although, when and if all in the same paragraph."},
  },
  {
    id:"commalists",category:"Punctuation",title:"Commas in Lists",
    li:"I can use commas to separate items in a list.",
    sc:["I can say what a comma does in a list","I can add commas correctly to a list sentence","I can write my own list sentence using commas accurately"],
    broken:"In my bag I have a pencil a ruler a rubber a sharpener and a glue stick.",
    fixed:"In my bag I have a pencil, a ruler, a rubber, a sharpener and a glue stick.",
    fixedWords:["pencil,","ruler,","rubber,","sharpener"],
    explanation:"Commas separate items in a list and prevent them from running into each other. We do not put a comma before the final 'and' — the 'and' does the job of the last comma.",
    remember:[
      "Commas separate items in a list — they act like a pause between each one.",
      "Format: item, item, item and item.",
      "NO comma before the final 'and' — 'and' replaces the last comma.",
      "e.g. I bought apples, oranges, bananas and grapes. ✓",
      "Read it aloud — you'll naturally pause where the commas should go.",
    ],
    iDo:["Commas separate items in a list — like a pause between each one.","In my bag I have a pencil, a ruler, a rubber and a glue stick.","Notice: NO comma before 'and' at the end.","The 'and' replaces the last comma.","Read it aloud — you'll hear where the pauses go."],
    weDo:[
      {q:"Where do the commas go?\n'I bought apples oranges bananas and grapes.'",a:"I bought apples, oranges, bananas and grapes."},
      {q:"Is this correct?\n'She can swim, run, jump, and climb.'",a:"Almost! In standard British usage, no comma before the final 'and': she can swim, run, jump and climb."},
      {q:"Write a list sentence about things you can see in the classroom.",a:"e.g. I can see a whiteboard, a bookshelf and a clock."},
    ],
    support:{task:"Add commas in the correct places in each list sentence.",sentences:["I like cats dogs rabbits and hamsters.","For lunch I had a sandwich an apple a yoghurt and some water.","The colours of the rainbow are red orange yellow green blue and violet."],hint:"🟡 Read aloud — pause between each item. No comma before the last 'and'!"},
    core:{task:"Write a list sentence for each prompt. Use commas correctly.",sentences:["Things you would pack for a camping trip.","Your favourite foods.","Things you can see from the classroom window."],hint:"Aim for 4 or 5 items in each list."},
    challenge:{task:"Write a paragraph about packing for a school trip. Include at least 3 list sentences with commas used correctly throughout.",sentences:[],hint:"You could list: what you packed, what you wore, what you ate, what you did. Vary your sentence openers!"},
  },
  {
    id:"speechmarks",category:"Punctuation",title:"Speech Marks",
    li:"I can use speech marks correctly to show when someone is speaking.",
    sc:["I can say what speech marks are for","I can add speech marks to a sentence","I can write my own correctly punctuated speech sentence"],
    broken:"Come in said the teacher. It is time to start.",
    fixed:'"Come in," said the teacher. "It is time to start."',
    fixedWords:['"Come','in,"','"It','start."'],
    explanation:"Speech marks (also called inverted commas) go around the exact words a person says aloud. Any punctuation that belongs to the spoken words — comma, full stop, ?, ! — always sits inside the closing speech mark.",
    remember:[
      "Speech marks go around the EXACT words spoken aloud — nothing else.",
      'Open speech mark " before the first spoken word.',
      'Close speech mark " after the last spoken word, with punctuation INSIDE.',
      '"Come in," said the teacher.  →  comma inside ✓',
      '"Watch out!" he shouted.  →  exclamation mark inside ✓',
      '"Are you ready?" she asked.  →  question mark inside ✓',
      "Start a NEW LINE every time a different person speaks.",
    ],
    iDo:['Speech marks go around the EXACT words someone says aloud.','" opens before the first spoken word.','" closes after the last spoken word — punctuation goes INSIDE.','"Hello," said the girl.  ·  "Stop that!" he shouted.  ·  "Are you ready?" she asked.'],
    weDo:[
      {q:"Add speech marks:\n→ Stop that, shouted the boy.",a:'"Stop that," shouted the boy.'},
      {q:"Add speech marks:\n→ I love football, smiled the boy.",a:'"I love football," smiled the boy.'},
      {q:"True or false:\nThe comma goes OUTSIDE the closing speech mark.",a:'False! The comma sits INSIDE: "Come in,"  ✓'},
    ],
    support:{task:"Add speech marks around the spoken words in each sentence.",sentences:["Sit down, said the teacher.","I am so hungry, groaned the girl.","Watch out!" shouted the boy.","Please line up," said the teacher.","I can't find my lunch," sighed the pupil.],hint:"🟡 Ask: which words are being said out loud? Put speech marks around just those words."},
    core:{task:"Add speech marks (and any missing punctuation inside them) to each sentence. Then write 2 of your own.",sentences:["Come and look at this," whispered the pupil.","I can't find my bag," said the pupil.","That was the best day ever!" cheered the children.","Please be quiet," said the librarian.","Are we nearly there yet?" asked the boy.","Stop talking!" shouted the teacher.],hint:"Check: is there a comma, !, or ? before the closing speech mark?"},
    challenge:{task:"Write a short conversation between two characters (6–8 lines). Use speech marks correctly throughout. Start a new line for each speaker.",sentences:[],hint:"Use a variety of speech verbs: whispered, called, replied, muttered, asked, shouted — not just 'said'."},
  },
  {
    id:"adverbs",category:"Adverbs",title:"Adverbs — How, When & Where",
    li:"I can identify and use adverbs to add detail to a verb.",
    sc:["I can say what an adverb does","I can sort adverbs into categories: how, when and where","I can add an adverb to a sentence to improve it"],
    broken:"The girl ran to school and arrived for her lesson.",
    fixed:"The girl ran quickly to school and arrived early for her lesson.",
    fixedWords:["quickly","early"],
    explanation:"An adverb adds detail to a verb — it tells us HOW, WHEN or WHERE the action is done. Unlike adjectives (which describe nouns), adverbs describe verbs. Many adverbs end in -ly, but not all.",
    remember:[
      "An adverb adds detail to a VERB (not a noun — that's an adjective's job).",
      "HOW — describes the way something is done:",
      "   quickly · carefully · loudly · gently · quietly · softly",
      "WHEN — describes the time something happens:",
      "   soon · always · never · early · yesterday · already · often",
      "WHERE — describes the place:",
      "   outside · inside · here · nearby · upstairs · everywhere",
      "Many adverbs end in -ly, but NOT all: soon, always, here, never, already — no -ly!",
    ],
    iDo:["An adverb adds detail to a verb.","HOW: quickly · carefully · loudly · gently","WHEN: soon · always · never · early · yesterday","WHERE: outside · inside · here · nearby · upstairs","Many adverbs end in –ly but NOT all!"],
    weDo:[
      {q:"Add an adverb to:\n'The dog barked at the postman.'",a:"The dog barked loudly at the postman. (HOW)"},
      {q:"Sort these into HOW / WHEN / WHERE:\ngently · yesterday · upstairs",a:"gently = HOW  ·  yesterday = WHEN  ·  upstairs = WHERE"},
      {q:"Does every adverb end in -ly?",a:"No! soon, always, here, never, already — all adverbs with no -ly!"},
    ],
    support:{task:"Add ONE adverb from the word bank to each sentence. Then label it HOW, WHEN or WHERE.",wordBank:["quietly","outside","never","quickly","soon","carefully"],sentences:["The children worked ___ in the library.","She ___ forgot her homework.","He ran ___ to catch the bus."],hint:"🟡 Add the adverb first, then label it. Does it tell you how, when or where?"},
    core:{task:"Add an adverb to each sentence. Label it (H) how, (W) when or (Wh) where.",sentences:["The baby slept in its cot.","The footballer kicked the ball.","The snow fell on the rooftops.","The children played in the garden.","The bus arrived at the stop.","The class listened to the story."],hint:"Try starting some sentences with the adverb for variety: Softly, the baby slept in its cot."},
    challenge:{task:"Rewrite this paragraph adding adverbs to at least 5 verbs. Then write a sentence explaining why you chose each one.",sentences:["The fox crept through the forest. It stopped and looked around. Then it ran towards the river and jumped in. It swam across and climbed out on the other side."],hint:"Each adverb should add real meaning — avoid lazy choices. Write: 'I chose silently because...'"},
  },
  {
    id:"paragraphing",category:"Structure",title:"Paragraphing",
    li:"I can organise my writing into paragraphs.",
    sc:["I can say what a paragraph is and why we use them","I can spot where a new paragraph should start","I can write two paragraphs on a topic, leaving a line gap between them"],
    fixType:"paragraphs",
    paragraphsBroken:"Dolphins are amazing animals. They live in the ocean. Scientists have found dolphins sleep with one eye open. Baby dolphins are called calves. They have to come to the surface to breathe.",
    paragraphsFixed:[
      "Dolphins are amazing animals. They live in the ocean.",
      "Scientists have found dolphins sleep with one eye open.",
      "Baby dolphins are called calves. They have to come to the surface to breathe.",
    ],
    broken:"Dolphins are amazing animals. They live in the ocean. Scientists have found dolphins sleep with one eye open. Baby dolphins are called calves. They have to come to the surface to breathe.",
    fixed:"Dolphins are amazing animals. They live in the ocean.",
    fixedWords:[],
    explanation:"A paragraph is a group of sentences all about the same idea. When the topic, time, place or character changes, we start a new paragraph. Show the break in a jotter by leaving a line gap.",
    remember:[
      "A paragraph = a group of sentences about the SAME idea.",
      "Start a new paragraph when there is a change of:",
      "   TOPIC — a new idea or fact.",
      "   TIME — e.g. later that day / the next morning.",
      "   PLACE — the scene moves somewhere else.",
      "   PERSON — a different character appears or speaks.",
      "In your jotter: leave a LINE GAP between paragraphs.",
    ],
    iDo:["A paragraph is a group of sentences about the SAME idea.","When the idea changes → start a new paragraph.","Show it in your jotter by leaving a line gap.","Change of TIME, TOPIC, PLACE or PERSON = new paragraph."],
    weDo:[
      {q:"When should you start a new paragraph?",a:"When the topic, time, place or person changes."},
      {q:"How do we show a new paragraph in our jotters?",a:"Leave a line gap!"},
      {q:"In our example — where should the first paragraph break go?",a:"After 'ocean.' — the next sentence introduces a different fact about dolphins."},
    ],
    support:{task:"Copy this text into your jotter. Leave a line gap every time the idea changes. Write // where you made each break.",sentences:["Penguins are birds that cannot fly. They live in very cold places. Some penguins live in Antarctica. Penguins eat fish and squid. They are excellent swimmers. A baby penguin is called a chick. Chicks stay close to their parents to keep warm."],hint:"🟡 You should have 3 paragraphs: (1) where they live, (2) what they eat, (3) baby penguins."},
    core:{task:"Write two paragraphs about your favourite animal. Use the prompts to guide each paragraph.",sentences:["Paragraph 1 — What does it look like? Where does it live?","Paragraph 2 — What does it eat? What interesting things does it do?"],hint:"Leave a line gap between paragraphs. Each paragraph should have 2–3 sentences minimum."},
    challenge:{task:"Write three paragraphs on a topic of your choice. Each paragraph must start with a clear topic sentence that tells the reader what it will be about.",sentences:[],hint:"e.g. 'Sharks are extraordinary hunters.' is a strong topic sentence. What three aspects of your topic will you cover?"},
  },
  {
    id:"foursentencetypes",category:"Structure",title:"Four Sentence Types",
    li:"I can identify and write the four different types of sentence.",
    sc:["I can name and describe the four sentence types","I can use the correct end punctuation for each type","I can write one of each type on the same topic"],
    broken:"Can you help me. The cat is on the roof. Look out. That is amazing",
    fixed:"Can you help me? The cat is on the roof. Look out! That is amazing!",
    fixedWords:["me?","out!","amazing!"],
    explanation:"Every sentence has a purpose, and its type tells the reader what that purpose is. The type also determines the punctuation at the end.",
    remember:[
      "STATEMENT — gives information. Ends with a full stop ( . )",
      "   The sky is blue.  ·  School starts at 9 o'clock.",
      "QUESTION — asks something. Ends with a question mark ( ? )",
      "   What time is it?  ·  Are you ready?",
      "COMMAND — tells someone to do something. Ends with ( . ) or ( ! )",
      "   Sit down.  ·  Stop right there!  ·  Open your jotter.",
      "EXCLAMATION — expresses strong feeling. Ends with ( ! )",
      "   What a goal that was!  ·  How amazing this is!",
    ],
    iDo:["STATEMENT — tells us something. Ends with a full stop.","   e.g. The sky is blue.","QUESTION — asks something. Ends with a question mark.","   e.g. What time is it?","COMMAND — tells someone to do something. Ends with . or !","   e.g. Sit down. / Stop right there!","EXCLAMATION — shows strong feeling. Ends with !","   e.g. What a wonderful day!"],
    weDo:[
      {q:"What type is:\n'Where are you going?'",a:"QUESTION — it asks something. Ends with ?"},
      {q:"What type is:\n'Tidy up your desk.'",a:"COMMAND — it tells you to do something."},
      {q:"What type is:\n'What an incredible goal that was!'",a:"EXCLAMATION — it shows strong feeling. Ends with !"},
    ],
    support:{task:"Label each sentence with its type: S (statement), Q (question), C (command) or E (exclamation). Add the correct end punctuation.",sentences:["The train arrives at 3 o'clock","What is your favourite colour","Put your coat on","What a brilliant idea that was"],hint:"🟡 Read each one aloud — your voice will tell you what type it is!"},
    core:{task:"Write one of each sentence type about a school trip. Use the correct end punctuation for each.",sentences:["Statement — write a fact about the trip.","Question — write something you want to know.","Command — write an instruction for the trip.","Exclamation — write a reaction to something amazing."],hint:"Read each one aloud. Does it sound like that type?"},
    challenge:{task:"Write a short scene (8–10 sentences) using all four sentence types. Highlight each sentence and label its type in the margin.",sentences:[],hint:"A football match, a drama at lunch or a surprise arrival will give you a natural mix of all four types."},
  },
  {
    id:"transitionwords",category:"Structure",title:"Transition Words",
    li:"I can use transition words and phrases to create flow between sentences.",
    sc:["I can say what a transition word does","I can use time and addition transition words","I can use a range of different transitions rather than repeating 'then' or 'and then'"],
    broken:"We went to the museum. We looked at the dinosaurs. We had lunch. We went home.",
    fixed:"First, we went to the museum. After that, we looked at the dinosaurs. Then we had lunch. Finally, we went home.",
    fixedWords:["First,","After","that,","Then","Finally,"],
    explanation:"Transition words signal to the reader how ideas connect. Without them, writing sounds choppy. A comma follows a transition word or phrase that opens a sentence.",
    remember:[
      "Transition words show how ideas connect — they create FLOW.",
      "TIME (sequence): First · Then · Next · After that · Soon · Later · Finally · At last",
      "ADDING information: Also · Furthermore · In addition · As well as this",
      "CONTRASTING: However · On the other hand · Despite this · Even so",
      "CONCLUDING: In conclusion · Overall · To summarise · As a result",
      "Comma AFTER a transition word that starts a sentence:",
      "   First, we lined up.  ·  However, it began to rain.",
    ],
    iDo:["Transition words create FLOW between sentences.","TIME: First · Then · After that · Next · Finally · Soon","ADDING: Also · Furthermore · In addition","CONTRASTING: However · On the other hand · Although","CONCLUDING: In conclusion · Overall · To summarise","Always add a comma after a transition word that starts a sentence."],
    weDo:[
      {q:"Which transition word fits?\n'___, we went inside because it was raining.'",a:"e.g. Eventually,  ·  Suddenly,  ·  However,  — all work here."},
      {q:"Improve the flow:\n'I woke up. I had breakfast. I went to school.'",a:"First, I woke up. Then I had breakfast. Finally, I went to school."},
      {q:"Name a transition that means 'in the end'.",a:"Finally  ·  Eventually  ·  At last  ·  In the end"},
    ],
    support:{task:"Choose a transition word from the box to start each sentence. Add a comma after it.",wordBank:["First","Then","After that","Finally","Also"],sentences:["___, we put on our coats.","___, we walked to the park.","___, we played on the swings.","___, we walked home."],hint:"🟡 Remember the comma: 'First, we...' not 'First we...'"},
    core:{task:"Rewrite this passage by adding transition words to improve the flow. Use at least 4 different transitions.",sentences:["We arrived at the farm. We met the farmer. He showed us the animals. We fed the lambs. We had lunch. We went back to school."],hint:"Don't use 'then' every time — try: First, · After that, · Meanwhile, · Eventually, · Finally,"},
    challenge:{task:"Write a paragraph explaining how to make your favourite meal. Use at least 5 different transition words. Underline each one.",sentences:[],hint:"Transition words are especially important in explanation and instructional writing — they guide the reader step by step."},
  },
  {
    id:"sentenceopeners",category:"Structure",title:"Varied Sentence Openers",
    li:"I can use a variety of sentence openers to make my writing flow better.",
    sc:["I can explain why varied openers improve writing","I can identify different types of sentence opener","I can rewrite a sentence using a new type of opener"],
    broken:"The boy walked to school. The boy was cold. The boy saw his friend.",
    fixed:"One morning, the boy walked to school. Shivering with cold, he pulled his coat tighter. Suddenly, he spotted his friend.",
    fixedWords:["One","morning,","Shivering","with","cold,","Suddenly,"],
    explanation:"Starting every sentence the same way makes writing sound flat and repetitive. Varying your openers creates a more natural rhythm and makes the writing more interesting to read. A comma usually follows an opener before the main clause.",
    remember:[
      "Vary how you START sentences — don't always begin with 'The' or 'I'.",
      "TIME opener: One morning,  ·  Later that day,  ·  Suddenly,  ·  Eventually,",
      "ADVERB opener: Slowly,  ·  Nervously,  ·  Carefully,  ·  Excitedly,",
      "-ING opener: Running as fast as she could,  ·  Shivering in the cold,",
      "CONNECTIVE opener: However,  ·  Although it was late,  ·  Because of this,",
      "Most openers are followed by a COMMA before the main clause.",
    ],
    iDo:["Good writers vary how they START sentences.","TIME opener: One morning · Later that day · Suddenly","ADVERB opener: Slowly · Nervously · Carefully","–ing opener: Running as fast as she could, ...","CONNECTIVE opener: However · Although · Because of this","Most openers are followed by a comma."],
    weDo:[
      {q:"Give this a new opener:\n'The dog ran after the ball.'",a:"e.g. Excitedly, the dog ran after the ball. (adverb opener)"},
      {q:"What type of opener is:\n'Nervously, she knocked on the door.'?",a:"Adverb opener — starts with an adverb describing how she felt."},
      {q:"Improve this opener:\n'The man went to the shop.'",a:"e.g. Early one morning, the old man shuffled to the shop."},
    ],
    support:{task:"Match each opener from the box to the most suitable sentence. Copy the complete sentence.",wordBank:["Suddenly,","Early one morning,","Shivering with cold,","However,"],sentences:["___ the fire alarm went off.","___ the children lined up outside.","___ she pulled her coat tightly.","___ it was still raining."],hint:"🟡 Think about the mood of each sentence — which opener fits best?"},
    core:{task:"Rewrite each sentence with a more interesting opener. Use a DIFFERENT type of opener for each one.",sentences:["The children went outside.","She opened the mysterious door.","The wind blew very hard.","He was very frightened."],hint:"Label your opener type: (time) · (adverb) · (-ing) · (connective)"},
    challenge:{task:"Write a paragraph (6 sentences) about a stormy night. Every sentence must begin with a different type of opener. Label each one in the margin.",sentences:[],hint:"Use: a time opener, an adverb opener, an -ing opener, a connective opener, a question and a standard 'The/A' opener."},
  },
];

const CATEGORIES=[...new Set(LESSONS.map(l=>l.category))];
const DIFF={
  support:{label:"🟡 Support",bg:"#FFFDE7",border:"#FFE082",text:"#E65100"},
  core:{label:"🟢 Core",bg:"#F1F8E9",border:"#AED581",text:"#2E7D32"},
  challenge:{label:"🔵 Challenge",bg:"#E3F2FD",border:"#90CAF9",text:"#0D47A1"},
};
const CAT_COLORS={"Sentence Basics":"#FFB3BA","Nouns":"#FFDFBA","Adjectives":"#FFFFBA","Verbs":"#BAFFC9","Conjunctions":"#BAE1FF","Punctuation":"#D4BAFF","Adverbs":"#FFB3F0","Structure":"#B3FFEC"};

function Pill({children,bg="#FFB3BA"}){
  return <span style={{background:bg,color:"#333",borderRadius:"30px",padding:"6px 20px",fontFamily:"'Fredoka One',cursive",fontSize:"clamp(14px,1.6vw,18px)",display:"inline-block",filter:"brightness(0.88)"}}>{children}</span>;
}

function BigBtn({onClick,children,bg="#BAFFC9"}){
  const [h,setH]=useState(false);
  return <button onClick={onClick} onMouseEnter={()=>setH(true)} onMouseLeave={()=>setH(false)} style={{background:bg,border:"none",borderRadius:"30px",padding:"clamp(12px,2vw,18px) clamp(28px,4vw,50px)",fontFamily:"'Fredoka One',cursive",fontSize:"clamp(18px,2.5vw,28px)",color:"#333",cursor:"pointer",boxShadow:h?"0 10px 30px rgba(0,0,0,0.18)":"0 4px 16px rgba(0,0,0,0.1)",transform:h?"scale(1.05)":"scale(1)",transition:"all 0.18s",filter:"brightness(0.93)"}}>{children}</button>;
}

function Card({children,style={}}){
  return <div style={{background:"white",borderRadius:"24px",padding:"clamp(16px,2.5vw,36px)",boxShadow:"0 6px 30px rgba(0,0,0,0.08)",...style}}>{children}</div>;
}

function BrokenPill({word,index}){
  return <span style={{display:"inline-block",background:PASTEL[index%PASTEL.length],color:"#222",borderRadius:"14px",padding:"8px 18px",margin:"5px",fontSize:"clamp(20px,3vw,38px)",fontFamily:"'Fredoka One',cursive",boxShadow:"0 3px 10px rgba(0,0,0,0.1)",animation:`popIn 0.4s ease-out ${index*0.06}s both`,filter:"brightness(0.9)"}}>{word}</span>;
}

function FixedPill({word,index,isChanged}){
  return <span style={{
    display:"inline-block",position:"relative",
    background:isChanged?"#2ecc71":PASTEL[index%PASTEL.length],
    color:isChanged?"#fff":"#222",
    borderRadius:"14px",
    padding:isChanged?"8px 18px 22px":"8px 18px",
    margin:"5px",
    fontSize:"clamp(20px,3vw,38px)",
    fontFamily:"'Fredoka One',cursive",
    boxShadow:isChanged?"0 0 0 3px #27ae60,0 6px 20px rgba(46,204,113,0.4)":"0 3px 10px rgba(0,0,0,0.1)",
    filter:isChanged?"none":"brightness(0.9)",
    animation:`popIn 0.4s ease-out ${index*0.06}s both`,
    transform:isChanged?"scale(1.08)":"scale(1)",
  }}>
    {word}
    {isChanged&&<span style={{position:"absolute",bottom:"4px",left:"50%",transform:"translateX(-50%)",fontSize:"9px",fontFamily:"'Nunito',sans-serif",fontWeight:"900",color:"rgba(255,255,255,0.9)",letterSpacing:"0.5px",whiteSpace:"nowrap"}}>FIXED ✓</span>}
  </span>;
}

function ParagraphFixDisplay(){
  const paras=[
    "Dolphins are amazing animals. They live in the ocean.",
    "Scientists have found dolphins sleep with one eye open.",
    "Baby dolphins are called calves. They have to come to the surface to breathe.",
  ];
  return <div style={{margin:"20px 0 28px"}}>
    <div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:"16px",marginBottom:"16px",flexWrap:"wrap"}}>
      <p style={{fontFamily:"'Nunito',sans-serif",fontWeight:"800",fontSize:"clamp(14px,1.8vw,20px)",color:"#27ae60",textTransform:"uppercase",letterSpacing:"2px",margin:0}}>✅ Fixed!</p>
      <span style={{background:"#2ecc71",color:"white",borderRadius:"12px",padding:"6px 14px",fontFamily:"'Nunito',sans-serif",fontWeight:"800",fontSize:"clamp(12px,1.5vw,16px)"}}>🔧 Green bar = new paragraph (leave a line gap)</span>
    </div>
    <div style={{border:"3px solid #BAFFC9",borderRadius:"20px",overflow:"hidden"}}>
      {paras.map((para,i)=>(
        <div key={i}>
          {i>0&&<div style={{background:"#2ecc71",padding:"10px 24px",display:"flex",alignItems:"center",gap:"10px"}}>
            <span style={{fontFamily:"'Fredoka One',cursive",fontSize:"clamp(14px,2vw,22px)",color:"white"}}>↵ NEW PARAGRAPH — leave a line gap here</span>
          </div>}
          <div style={{padding:"clamp(16px,2.5vw,32px)",background:i%2===0?"#F0FFF4":"#E8FFF0"}}>
            <p style={{fontFamily:"'Nunito',sans-serif",fontWeight:"700",fontSize:"clamp(18px,2.5vw,34px)",color:"#222",margin:0,lineHeight:1.6}}>{para}</p>
          </div>
        </div>
      ))}
    </div>
  </div>;
}

function LIScreen({lesson,onNext}){
  const cc=CAT_COLORS[lesson.category]||"#FFB3BA";
  return <Card style={{textAlign:"center",animation:"fadeUp 0.35s ease-out both"}}>
    <Pill bg={cc}>🎯 Learning Intention</Pill>
    <h2 style={{fontFamily:"'Fredoka One',cursive",fontSize:"clamp(22px,3.5vw,48px)",color:"#333",margin:"24px 0 32px",lineHeight:1.35}}>{lesson.li}</h2>
    <div style={{display:"flex",flexWrap:"wrap",gap:"12px",justifyContent:"center",marginBottom:"40px"}}>
      {lesson.sc.map((s,i)=><span key={i} style={{background:PASTEL[i],color:"#222",borderRadius:"16px",padding:"10px 22px",fontFamily:"'Nunito',sans-serif",fontWeight:"700",fontSize:"clamp(14px,1.8vw,20px)",filter:"brightness(0.88)",boxShadow:"0 2px 8px rgba(0,0,0,0.07)"}}>✓ {s}</span>)}
    </div>
    <BigBtn onClick={onNext} bg={cc}>Let's start — I Do 🍎</BigBtn>
  </Card>;
}

function IDoScreen({lesson,onNext}){
  const [step,setStep]=useState(0);
  const fixedSet=new Set(lesson.fixedWords||[]);
  const isParagraph=lesson.id==="paragraphing";

  return <Card style={{textAlign:"center",animation:"fadeUp 0.35s ease-out both"}}>
    <Pill bg="#FFDFBA">🍎 I Do</Pill>

    {step===0&&<div style={{animation:"fadeUp 0.3s ease-out both"}}>
      <div style={{margin:"28px 0",background:"#FFF8F0",borderRadius:"20px",padding:"clamp(16px,2.5vw,36px)",textAlign:"left",border:"3px solid #FFDFBA"}}>
        {lesson.iDo.map((pt,i)=>(
          <div key={i} style={{display:"flex",gap:"14px",alignItems:"flex-start",marginBottom:i<lesson.iDo.length-1?"16px":0,animation:`fadeUp 0.3s ease-out ${i*0.08}s both`}}>
            {!pt.startsWith("   ")&&<span style={{background:PASTEL[i%PASTEL.length],borderRadius:"50%",width:"34px",height:"34px",flexShrink:0,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'Fredoka One',cursive",fontSize:"15px",color:"#333",filter:"brightness(0.88)",marginTop:"2px"}}>{i+1}</span>}
            <p style={{fontFamily:"'Nunito',sans-serif",fontWeight:pt.startsWith("   ")?"600":"700",fontSize:pt.startsWith("   ")?"clamp(13px,1.6vw,18px)":"clamp(15px,2vw,22px)",color:pt.startsWith("   ")?"#888":"#333",margin:0,lineHeight:1.5,paddingLeft:pt.startsWith("   ")?"48px":"0"}}>{pt.trim()}</p>
          </div>
        ))}
      </div>
      <BigBtn onClick={()=>setStep(1)} bg="#FFDFBA">Now look at this sentence →</BigBtn>
    </div>}

    {step===1&&<div style={{animation:"fadeUp 0.3s ease-out both"}}>
      <p style={{fontFamily:"'Nunito',sans-serif",fontWeight:"800",fontSize:"clamp(13px,1.6vw,18px)",color:"#aaa",textTransform:"uppercase",letterSpacing:"2px",margin:"20px 0 14px"}}>🔍 Something's not quite right here...</p>
      <div style={{background:"#FFF5F7",border:"3px solid #FFB3BA",borderRadius:"20px",padding:"clamp(16px,2.5vw,36px)",marginBottom:"28px"}}>
        <div style={{textAlign:"center",lineHeight:1.9}}>
          {lesson.broken.split(" ").map((w,i)=><BrokenPill key={i} word={w} index={i}/>)}
        </div>
      </div>
      <BigBtn onClick={()=>setStep(2)} bg="#BAFFC9">✨ Reveal the fix!</BigBtn>
    </div>}

    {step===2&&<div style={{animation:"fadeUp 0.3s ease-out both"}}>
      {isParagraph
        ?<ParagraphFixDisplay/>
        :<>
          <div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:"16px",margin:"16px 0 10px",flexWrap:"wrap"}}>
            <p style={{fontFamily:"'Nunito',sans-serif",fontWeight:"800",fontSize:"clamp(13px,1.6vw,18px)",color:"#27ae60",textTransform:"uppercase",letterSpacing:"2px",margin:0}}>✅ Fixed!</p>
            <span style={{background:"#2ecc71",color:"white",borderRadius:"12px",padding:"6px 14px",fontFamily:"'Nunito',sans-serif",fontWeight:"800",fontSize:"clamp(11px,1.4vw,15px)"}}>🔧 Green = what changed</span>
          </div>
          <div style={{background:"#FFF5F7",border:"3px solid #FFB3BA",borderRadius:"20px",padding:"clamp(16px,2.5vw,36px)",marginBottom:"16px"}}>
            <div style={{textAlign:"center",lineHeight:1.9}}>
              {lesson.fixed.split(" ").map((w,i)=><FixedPill key={i} word={w} index={i} isChanged={fixedSet.has(w)}/>)}
            </div>
          </div>
        </>
      }
      <div style={{background:"white",border:"3px solid #2ecc71",borderRadius:"16px",padding:"16px 24px",display:"block",margin:"0 0 28px",fontFamily:"'Nunito',sans-serif",fontWeight:"700",fontSize:"clamp(15px,1.8vw,20px)",color:"#444",textAlign:"left",lineHeight:1.6}}>📖 {lesson.explanation}</div>
      <BigBtn onClick={onNext} bg="#BAE1FF">Move to We Do 🤝</BigBtn>
    </div>}
  </Card>;
}

function WeDoScreen({lesson,onNext}){
  const [qi,setQi]=useState(0);
  const [shown,setShown]=useState(false);
  const isLast=qi===lesson.weDo.length-1;
  function advance(){if(!isLast){setQi(i=>i+1);setShown(false);}else onNext();}
  const q=lesson.weDo[qi];

  return <Card style={{textAlign:"center",animation:"fadeUp 0.35s ease-out both"}}>
    <Pill bg="#BAFFC9">🤝 We Do — Class Discussion</Pill>
    <div style={{display:"flex",gap:"10px",justifyContent:"center",margin:"18px 0"}}>
      {lesson.weDo.map((_,i)=><div key={i} style={{width:16,height:16,borderRadius:"50%",background:i<qi?"#27ae60":i===qi?"#BAFFC9":"#e0e0e0",border:i===qi?"3px solid #27ae60":"3px solid transparent",transition:"all 0.3s"}}/>)}
    </div>
    <div key={qi} style={{animation:"fadeUp 0.25s ease-out both"}}>
      <div style={{background:"#F0FFF4",border:"3px solid #BAFFC9",borderRadius:"20px",padding:"clamp(16px,2.5vw,36px)",marginBottom:"20px"}}>
        <p style={{fontFamily:"'Fredoka One',cursive",fontSize:"clamp(18px,2.8vw,36px)",color:"#333",margin:0,lineHeight:1.45,whiteSpace:"pre-line"}}>{q.q}</p>
      </div>
      {!shown
        ?<button onClick={()=>setShown(true)} style={{background:"white",border:"3px dashed #BAFFC9",borderRadius:"20px",padding:"clamp(14px,2vw,22px) clamp(28px,4vw,56px)",fontFamily:"'Fredoka One',cursive",fontSize:"clamp(16px,2.2vw,26px)",color:"#aaa",cursor:"pointer",width:"100%",transition:"all 0.2s"}}
           onMouseEnter={e=>{e.target.style.background="#F0FFF4";e.target.style.color="#27ae60";}}
           onMouseLeave={e=>{e.target.style.background="white";e.target.style.color="#aaa";}}>
           👀 Click to reveal the answer...
        </button>
        :<>
          <div style={{background:"#F0FFF4",border:"3px solid #BAFFC9",borderRadius:"20px",padding:"clamp(14px,2.2vw,32px)",marginBottom:"24px",animation:"popIn 0.3s ease-out both",whiteSpace:"pre-line"}}>
            <p style={{fontFamily:"'Nunito',sans-serif",fontWeight:"800",fontSize:"clamp(16px,2.2vw,28px)",color:"#27ae60",margin:0,lineHeight:1.5}}>✅ {q.a}</p>
          </div>
          <BigBtn onClick={advance} bg={isLast?"#BAE1FF":"#BAFFC9"}>{isLast?"Move to You Do ⭐":"Next question →"}</BigBtn>
        </>
      }
    </div>
  </Card>;
}


function YouDoScreen({lesson,onRestart}){
  const [revealed,setRevealed]=useState(false);
  const [tier,setTier]=useState("core"); // support | core | challenge
  const isParagraph=lesson.id==="paragraphing";
  const data=(lesson[tier]||lesson.core);

  const TierBtn=({id,label,bg})=>(
    <button onClick={()=>setTier(id)} style={{
      background:tier===id?bg:"#f0f0f0",
      border:"none",
      borderRadius:"18px",
      padding:"8px 14px",
      fontFamily:"'Fredoka One',cursive",
      fontSize:"clamp(12px,1.4vw,15px)",
      color:tier===id?"#333":"#bbb",
      cursor:"pointer",
      filter:tier===id?"brightness(0.88)":"none",
      transition:"all 0.2s"
    }}>{label}</button>
  );

  return <Card style={{animation:"fadeUp 0.35s ease-out both"}}>
    <div style={{textAlign:"center",marginBottom:"14px"}}>
      <Pill bg="#BAE1FF">⭐ You Do — Independent Work</Pill>
      <div style={{display:"flex",gap:"8px",justifyContent:"center",flexWrap:"wrap",marginTop:"12px"}}>
        <TierBtn id="support" label="Support" bg="#FFFFBA"/>
        <TierBtn id="core" label="Core" bg="#BAE1FF"/>
        <TierBtn id="challenge" label="Challenge" bg="#D4BAFF"/>
      </div>
      <p style={{fontFamily:"'Nunito',sans-serif",fontWeight:"700",fontSize:"clamp(12px,1.4vw,15px)",color:"#bbb",marginTop:"8px"}}>
        Seat-based • one jotter outcome • quick self-check
      </p>
    </div>

    {/* Remember box */}
    {lesson.remember&&lesson.remember.length>0&&(
      <div style={{background:"#F8F0FF",border:"3px solid #D4BAFF",borderRadius:"18px",padding:"clamp(14px,2.5vw,28px)",marginBottom:"14px"}}>
        <div style={{display:"flex",alignItems:"center",gap:"10px",marginBottom:"12px"}}>
          <span style={{fontSize:"clamp(18px,2.2vw,26px)"}}>💜</span>
          <span style={{fontFamily:"'Fredoka One',cursive",fontSize:"clamp(16px,2vw,26px)",color:"#6c3483"}}>Remember...</span>
        </div>
        <div style={{display:"flex",flexDirection:"column",gap:"6px"}}>
          {lesson.remember.map((r,i)=>(
            <p key={i} style={{fontFamily:"'Nunito',sans-serif",fontWeight:r.startsWith("   ")?"600":"700",fontSize:r.startsWith("   ")?"clamp(12px,1.5vw,17px)":"clamp(14px,1.8vw,20px)",color:r.startsWith("   ")?"#777":"#4a235a",margin:0,lineHeight:1.5,paddingLeft:r.startsWith("   ")?"18px":"0",borderLeft:r.startsWith("   ")?"3px solid #D4BAFF":"none"}}>{r.trim()}</p>
          ))}
        </div>
      </div>
    )}

    {/* Task instruction */}
    <div style={{background:"#E3F2FD",border:"4px solid #90CAF9",borderRadius:"18px",padding:"clamp(16px,2.5vw,32px)",marginBottom:"14px"}}>
      <p style={{fontFamily:"'Nunito',sans-serif",fontWeight:"900",fontSize:"clamp(18px,2.5vw,30px)",color:"#0D47A1",margin:0,lineHeight:1.6}}>
        {data.task}
      </p>
    </div>

    {/* Word bank */}
    {data.wordBank&&data.wordBank.length>0&&(
      <div style={{display:"flex",flexWrap:"wrap",gap:"10px",justifyContent:"center",marginBottom:"12px"}}>
        <span style={{fontFamily:"'Nunito',sans-serif",fontWeight:"800",fontSize:"clamp(13px,1.6vw,18px)",color:"#888",alignSelf:"center"}}>Word bank:</span>
        {data.wordBank.map((w,i)=>(
          <span key={i} style={{background:PASTEL[i%PASTEL.length],color:"#333",borderRadius:"12px",padding:"8px 18px",fontFamily:"'Fredoka One',cursive",fontSize:"clamp(15px,1.8vw,22px)",filter:"brightness(0.88)",boxShadow:"0 2px 8px rgba(0,0,0,0.08)"}}>{w}</span>
        ))}
      </div>
    )}

    {/* Practice sentences */}
    {data.sentences&&data.sentences.length>0&&(
      <div style={{background:"white",border:"3px solid #90CAF9",borderRadius:"18px",padding:"clamp(14px,2vw,24px)",marginBottom:"12px"}}>
        {data.sentences.map((s,i)=>(
          <div key={i} style={{display:"flex",gap:"14px",alignItems:"flex-start",padding:"14px 0",borderBottom:i<data.sentences.length-1?"2px dashed #90CAF9":"none",animation:`fadeUp 0.3s ease-out ${i*0.07}s both`}}>
            <span style={{background:PASTEL[i%PASTEL.length],color:"#333",borderRadius:"50%",width:"38px",height:"38px",flexShrink:0,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'Fredoka One',cursive",fontSize:"17px",filter:"brightness(0.88)"}}>{i+1}</span>
            <p style={{fontFamily:"'Nunito',sans-serif",fontWeight:"800",fontSize:"clamp(16px,2.2vw,26px)",color:"#333",margin:0,lineHeight:1.6}}>{s}</p>
          </div>
        ))}
      </div>
    )}

    {/* Hint */}
    {data.hint&&(
      <div style={{background:"#FFFFF0",border:"2px solid #FFFFBA",borderRadius:"14px",padding:"12px 18px",marginBottom:"14px",textAlign:"center"}}>
        <span style={{fontFamily:"'Nunito',sans-serif",fontWeight:"800",fontSize:"clamp(13px,1.6vw,18px)",color:"#888"}}>{data.hint}</span>
      </div>
    )}

    {/* Paragraph reveal button */}
    {isParagraph&&(
      <div style={{marginBottom:"14px",textAlign:"center"}}>
        {!revealed
          ?<BigBtn onClick={()=>setRevealed(true)} bg="#BAFFC9">✨ Reveal the fix</BigBtn>
          :<div style={{animation:"fadeUp 0.3s ease-out both"}}>
            <ParagraphFixDisplay/>
          </div>
        }
      </div>
    )}

    {/* Exit ticket */}
    <div style={{background:"#fff",border:"2px dashed #ddd",borderRadius:"16px",padding:"12px 16px",marginBottom:"14px"}}>
      <p style={{fontFamily:"'Nunito',sans-serif",fontWeight:"900",fontSize:"clamp(13px,1.6vw,18px)",color:"#777",margin:0}}>
        Exit ticket: Write 1 perfect example that shows today’s skill. Then underline the part that proves it.
      </p>
    </div>

    <div style={{textAlign:"center"}}>
      <p style={{fontFamily:"'Nunito',sans-serif",fontWeight:"700",fontSize:"clamp(12px,1.4vw,15px)",color:"#ccc",marginBottom:"18px"}}>📓 Evidence: one jotter page + quick teacher check during We Do</p>
      <BigBtn onClick={onRestart} bg="#FFB3BA">← Choose another lesson</BigBtn>
    </div>
  </Card>;
}


export default function WOTApp(){
  const [idx,setIdx]=useState(null);
  const [phase,setPhase]=useState("li");
  const [filterCat,setFilterCat]=useState("All");
  const [query,setQuery]=useState("");
  const [faves,setFaves]=useState(()=>{try{return JSON.parse(localStorage.getItem("wotFaves")||"[]");}catch{return []}});
  const [showTeacherPanel,setShowTeacherPanel]=useState(true);
  const [lessonMinutes,setLessonMinutes]=useState(15);
  const [timerOn,setTimerOn]=useState(false);
  const [secondsLeft,setSecondsLeft]=useState(15*60);
  const wrapRef=useRef(null);

  useEffect(()=>{ try{localStorage.setItem("wotFaves",JSON.stringify(faves));}catch{} },[faves]);

  useEffect(()=>{
    if(!timerOn) return;
    if(secondsLeft<=0){ setTimerOn(false); return; }
    const t=setInterval(()=>setSecondsLeft(s=>s-1),1000);
    return ()=>clearInterval(t);
  },[timerOn,secondsLeft]);

  useEffect(()=>{
    // when minutes slider changes, reset timer if not running
    if(!timerOn) setSecondsLeft(lessonMinutes*60);
  },[lessonMinutes, timerOn]);

  function pick(i){
    setIdx(i);
    setPhase("li");
    setTimerOn(false);
    setSecondsLeft(lessonMinutes*60);
  }
  function restart(){
    setIdx(null);
    setQuery("");
    setPhase("li");
    setTimerOn(false);
    setSecondsLeft(lessonMinutes*60);
  }

  const lesson=idx!==null?LESSONS[idx]:null;

  const filtered=useMemo(()=>{
    const base=filterCat==="All"?LESSONS:LESSONS.filter(l=>l.category===filterCat);
    const q=query.trim().toLowerCase();
    if(!q) return base;
    return base.filter(l=>(
      (l.title||"").toLowerCase().includes(q) ||
      (l.li||"").toLowerCase().includes(q) ||
      (l.category||"").toLowerCase().includes(q)
    ));
  },[filterCat,query]);

  function toggleFave(id){
    setFaves(prev=>prev.includes(id)?prev.filter(x=>x!==id):[...prev,id]);
  }

  function goNextPhase(){
    setPhase(p=>{
      if(p==="li") return "ido";
      if(p==="ido") return "wedo";
      if(p==="wedo") return "youdo";
      return "youdo";
    });
  }

  function requestFullscreen(){
    const el=wrapRef.current;
    if(!el) return;
    const doc=document;
    const isFs=doc.fullscreenElement;
    if(isFs){ doc.exitFullscreen?.(); }
    else{ el.requestFullscreen?.(); }
  }

  const PhasePill=({id,label,bg})=>(
    <button onClick={()=>setPhase(id)} style={{
      background:phase===id?bg:"#f0f0f0",
      color:phase===id?"#333":"#ccc",
      border:"none",
      borderRadius:"20px",
      padding:"6px 14px",
      fontFamily:"'Fredoka One',cursive",
      fontSize:"13px",
      cursor:"pointer",
      filter:phase===id?"brightness(0.88)":"none",
      transition:"all 0.2s"
    }}>{label}</button>
  );

  const mm=String(Math.floor(secondsLeft/60)).padStart(2,"0");
  const ss=String(secondsLeft%60).padStart(2,"0");

  return <>
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Nunito:wght@700;800;900&family=Fredoka+One&display=swap');
      *{box-sizing:border-box;margin:0;padding:0;}
      @keyframes fadeUp{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:translateY(0)}}
      @keyframes popIn{0%{opacity:0;transform:scale(0.85)}70%{transform:scale(1.04)}100%{opacity:1;transform:scale(1)}}
      @keyframes bounce{0%,100%{transform:translateY(0)}50%{transform:translateY(-9px)}}
      button:focus{outline:3px solid rgba(144,202,249,0.7); outline-offset:2px;}
    `}</style>

    <div ref={wrapRef} style={{minHeight:"100vh",background:"linear-gradient(160deg,#FFF5F7 0%,#FFF9F0 30%,#F0FFF4 65%,#F0F8FF 100%)",padding:"clamp(10px,1.5vw,20px)"}}>

      <div style={{display:"flex",alignItems:"center",gap:"10px",justifyContent:"space-between",flexWrap:"wrap",marginBottom:"clamp(10px,1.8vw,18px)"}}>
        <div style={{textAlign:"left"}}>
          <h1 style={{fontFamily:"'Fredoka One',cursive",fontSize:"clamp(22px,4vw,44px)",letterSpacing:"1px"}}>
            {"Write On Track".split("").map((ch,i)=>(
              <span key={i} style={{color:PASTEL[i%PASTEL.length],filter:"brightness(0.7) saturate(1.5)",display:"inline-block"}}>{ch===" "?"\u00A0":ch}</span>
            ))}
          </h1>
          <p style={{fontFamily:"'Nunito',sans-serif",fontWeight:"700",fontSize:"clamp(11px,1.3vw,14px)",color:"#bbb",marginTop:"2px"}}>P4a · Ashpark Primary · Glasgow City Council · CfE First Level</p>
        </div>

        <div style={{display:"flex",gap:"8px",alignItems:"center",flexWrap:"wrap",justifyContent:"flex-end"}}>
          <button onClick={()=>setShowTeacherPanel(v=>!v)} style={{background:"#fff",border:"2px solid #eee",borderRadius:"18px",padding:"8px 12px",fontFamily:"'Nunito',sans-serif",fontWeight:"900",fontSize:"13px",cursor:"pointer",color:"#666"}}>
            {showTeacherPanel?"Hide":"Show"} teacher panel
          </button>
          <button onClick={requestFullscreen} style={{background:"#fff",border:"2px solid #eee",borderRadius:"18px",padding:"8px 12px",fontFamily:"'Nunito',sans-serif",fontWeight:"900",fontSize:"13px",cursor:"pointer",color:"#666"}}>
            Full screen
          </button>
        </div>
      </div>

      {/* Teacher panel */}
      {showTeacherPanel&&(
        <div style={{background:"#fff",border:"2px solid #eee",borderRadius:"18px",padding:"12px 14px",marginBottom:"14px",display:"flex",gap:"12px",flexWrap:"wrap",alignItems:"center"}}>
          <div style={{display:"flex",gap:"8px",alignItems:"center",flexWrap:"wrap"}}>
            <span style={{fontFamily:"'Nunito',sans-serif",fontWeight:"900",color:"#777",fontSize:"13px"}}>Quick 15:</span>
            <select value={lessonMinutes} onChange={e=>setLessonMinutes(Number(e.target.value))} style={{border:"2px solid #eee",borderRadius:"12px",padding:"7px 10px",fontFamily:"'Nunito',sans-serif",fontWeight:"800",color:"#555"}}>
              {[10,12,15,20].map(m=><option key={m} value={m}>{m} mins</option>)}
            </select>
            <button onClick={()=>setTimerOn(v=>!v)} style={{background:timerOn?"#BAFFC9":"#f5f5f5",border:"none",borderRadius:"14px",padding:"8px 12px",fontFamily:"'Nunito',sans-serif",fontWeight:"900",cursor:"pointer",color:"#333",filter:"brightness(0.92)"}}>
              {timerOn?"⏸ Pause":"▶ Start"}
            </button>
            <span style={{fontFamily:"'Fredoka One',cursive",fontSize:"18px",color:secondsLeft<=60?"#e74c3c":"#666"}}>{mm}:{ss}</span>
          </div>

          {lesson&&(
            <div style={{marginLeft:"auto",display:"flex",gap:"8px",flexWrap:"wrap",alignItems:"center"}}>
              <span style={{fontFamily:"'Nunito',sans-serif",fontWeight:"900",fontSize:"13px",color:"#777"}}>Jump:</span>
              <PhasePill id="li" label="LI" bg="#FFB3BA"/>
              <PhasePill id="ido" label="I Do" bg="#FFDFBA"/>
              <PhasePill id="wedo" label="We Do" bg="#BAFFC9"/>
              <PhasePill id="youdo" label="You Do" bg="#BAE1FF"/>
              <button onClick={goNextPhase} style={{background:"#fff",border:"2px solid #eee",borderRadius:"18px",padding:"7px 12px",fontFamily:"'Nunito',sans-serif",fontWeight:"900",cursor:"pointer",color:"#666"}}>Next →</button>
            </div>
          )}
        </div>
      )}

      {!lesson&&(
        <div>
          <div style={{display:"flex",gap:"10px",flexWrap:"wrap",justifyContent:"center",marginBottom:"14px"}}>
            <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search lessons (e.g. commas, verbs, speech)..." style={{
              width:"min(640px,100%)",
              border:"2px solid #eee",
              borderRadius:"18px",
              padding:"10px 14px",
              fontFamily:"'Nunito',sans-serif",
              fontWeight:"800",
              fontSize:"14px",
              color:"#555"
            }}/>
          </div>

          <div style={{display:"flex",flexWrap:"wrap",gap:"8px",justifyContent:"center",marginBottom:"14px"}}>
            {["All",...CATEGORIES].map(cat=>(
              <button key={cat} onClick={()=>setFilterCat(cat)} style={{
                background:filterCat===cat?(CAT_COLORS[cat]||"#DDD"):"#f5f5f5",
                border:"none",
                borderRadius:"20px",
                padding:"7px 16px",
                fontFamily:"'Fredoka One',cursive",
                fontSize:"clamp(12px,1.4vw,16px)",
                color:filterCat===cat?"#333":"#aaa",
                cursor:"pointer",
                transition:"all 0.2s",
                filter:filterCat===cat?"brightness(0.88)":"none"
              }}>{cat}</button>
            ))}
          </div>

          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(240px,1fr))",gap:"12px"}}>
            {filtered.map(l=>{
              const gi=LESSONS.indexOf(l);
              const isFav=faves.includes(l.id);
              return <div key={l.id} style={{position:"relative"}}>
                <button onClick={()=>pick(gi)} style={{
                  width:"100%",
                  background:CAT_COLORS[l.category]||PASTEL[gi%PASTEL.length],
                  border:"none",
                  borderRadius:"18px",
                  padding:"18px 20px",
                  textAlign:"left",
                  cursor:"pointer",
                  filter:"brightness(0.9)",
                  boxShadow:"0 3px 14px rgba(0,0,0,0.08)",
                  transition:"transform 0.2s,box-shadow 0.2s"
                }}
                onMouseEnter={e=>{e.currentTarget.style.transform="translateY(-4px)";e.currentTarget.style.boxShadow="0 10px 28px rgba(0,0,0,0.14)";}}
                onMouseLeave={e=>{e.currentTarget.style.transform="translateY(0)";e.currentTarget.style.boxShadow="0 3px 14px rgba(0,0,0,0.08)";}}>
                  <div style={{fontFamily:"'Fredoka One',cursive",fontSize:"10px",color:"#555",letterSpacing:"2px",textTransform:"uppercase",marginBottom:"4px"}}>{l.category}</div>
                  <div style={{fontFamily:"'Fredoka One',cursive",fontSize:"clamp(14px,1.8vw,18px)",color:"#222",marginBottom:"6px",lineHeight:1.2}}>{l.title}</div>
                  <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:"700",fontSize:"12px",color:"#555",lineHeight:1.4}}>{l.li}</div>
                </button>

                <button title={isFav?"Unfavourite":"Favourite"} onClick={(e)=>{e.stopPropagation();toggleFave(l.id);}} style={{
                  position:"absolute",top:"10px",right:"10px",
                  background:isFav?"#fff":"rgba(255,255,255,0.7)",
                  border:"2px solid rgba(0,0,0,0.06)",
                  borderRadius:"14px",
                  padding:"6px 10px",
                  cursor:"pointer",
                  fontFamily:"'Nunito',sans-serif",
                  fontWeight:"900",
                  color:isFav?"#e67e22":"#999"
                }}>{isFav?"★":"☆"}</button>
              </div>;
            })}
          </div>

          {faves.length>0&&(
            <div style={{marginTop:"16px",textAlign:"center"}}>
              <p style={{fontFamily:"'Nunito',sans-serif",fontWeight:"800",color:"#bbb",fontSize:"12px"}}>Tip: star your go-to mini-lessons so they’re always one click away.</p>
            </div>
          )}
        </div>
      )}

      {lesson&&(
        <div>
          <div style={{display:"flex",alignItems:"center",gap:"10px",marginBottom:"14px",flexWrap:"wrap"}}>
            <button onClick={restart} style={{background:"#f0f0f0",border:"none",borderRadius:"20px",padding:"8px 18px",fontFamily:"'Nunito',sans-serif",fontWeight:"900",fontSize:"14px",cursor:"pointer",color:"#888"}}>← Lessons</button>
            <span style={{fontFamily:"'Fredoka One',cursive",fontSize:"clamp(15px,2vw,22px)",color:"#666",flex:1}}>{lesson.title}</span>
            <div style={{display:"flex",gap:"8px",flexWrap:"wrap"}}>
              <PhasePill id="li" label="LI" bg="#FFB3BA"/>
              <PhasePill id="ido" label="I Do" bg="#FFDFBA"/>
              <PhasePill id="wedo" label="We Do" bg="#BAFFC9"/>
              <PhasePill id="youdo" label="You Do" bg="#BAE1FF"/>
            </div>
          </div>

          {phase==="li"    &&<LIScreen    key={lesson.id}          lesson={lesson} onNext={()=>setPhase("ido")}/>}
          {phase==="ido"   &&<IDoScreen   key={lesson.id+"_ido"}   lesson={lesson} onNext={()=>setPhase("wedo")}/>}
          {phase==="wedo"  &&<WeDoScreen  key={lesson.id+"_wedo"}  lesson={lesson} onNext={()=>setPhase("youdo")}/>}
          {phase==="youdo" &&<YouDoScreen key={lesson.id+"_youdo"} lesson={lesson} onRestart={restart}/>}
        </div>
      )}

    </div>
  </>;
}
