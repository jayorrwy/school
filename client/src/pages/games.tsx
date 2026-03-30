import { useState, useEffect, useRef, useCallback } from "react";
import { useLocation } from "wouter";
import { ChevronLeft, Home, RotateCcw, ChevronRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";

/* ─── COLOURS ─── */
const C = {
  bg: "#0d1b2a", surface: "#1b2a3b", border: "#2e4a6b",
  blue: "#00b4d8", red: "#e94560", green: "#52b788",
  yellow: "#f4d35e", orange: "#f77f00", muted: "#7a9abf", text: "#e0e7ef",
  amber: "#f59e0b", purple: "#a855f7",
};

const FONT = "'Fredoka One', cursive";

/* ═══════════════════════════════════════════════════════════
   DATA
═══════════════════════════════════════════════════════════ */

const SENTENCES = [
  // 15 × capitals/proper nouns
  { id:"C01", tags:["capitals"], broken:"last sunday i went to edinburgh with my dad.", errors:[
    {wrong:"sunday",fix:"Sunday",type:"capital",label:"Capital",options:["Sunday","sunday","Sundaye","Sonday"],explain:"Days of the week always start with a capital letter."},
    {wrong:"edinburgh",fix:"Edinburgh",type:"capital",label:"Capital",options:["Edinburgh","edinburgh","Edinborough","Edinburg"],explain:"City names are proper nouns and need capital letters."}
  ], fixed:"Last Sunday I went to Edinburgh with my dad." },
  { id:"C02", tags:["capitals"], broken:"my best friend is called sarah and she lives in glasgow.", errors:[
    {wrong:"sarah",fix:"Sarah",type:"capital",label:"Capital",options:["Sarah","sarah","Sera","Sara"],explain:"People's names always start with a capital letter."},
    {wrong:"glasgow",fix:"Glasgow",type:"capital",label:"Capital",options:["Glasgow","glasgow","Glasgo","Glesga"],explain:"Place names need a capital letter."}
  ], fixed:"My best friend is called Sarah and she lives in Glasgow." },
  { id:"C03", tags:["capitals"], broken:"we are going to visit london in july.", errors:[
    {wrong:"london",fix:"London",type:"capital",label:"Capital",options:["London","london","Londen","Lundun"],explain:"Capital cities need capital letters."},
    {wrong:"july",fix:"July",type:"capital",label:"Capital",options:["July","july","Julie","Jooly"],explain:"Months of the year always start with a capital letter."}
  ], fixed:"We are going to visit London in July." },
  { id:"C04", tags:["capitals"], broken:"i saw mr smith at the shop on tuesday.", errors:[
    {wrong:"i",fix:"I",type:"capital",label:"Capital",options:["I","i","me","my"],explain:"The word 'I' is always a capital letter."},
    {wrong:"mr smith",fix:"Mr Smith",type:"capital",label:"Capital",options:["Mr Smith","mr smith","Mister Smith","mr Smith"],explain:"Titles and surnames need capital letters."},
    {wrong:"tuesday",fix:"Tuesday",type:"capital",label:"Capital",options:["Tuesday","tuesday","Tuseday","Tuesdaie"],explain:"Days of the week need capital letters."}
  ], fixed:"I saw Mr Smith at the shop on Tuesday." },
  { id:"C05", tags:["capitals"], broken:"the river clyde flows through scotland.", errors:[
    {wrong:"river clyde",fix:"River Clyde",type:"capital",label:"Capital",options:["River Clyde","river clyde","River clyde","river Clyde"],explain:"The names of rivers are proper nouns."},
    {wrong:"scotland",fix:"Scotland",type:"capital",label:"Capital",options:["Scotland","scotland","Scoteland","Skotland"],explain:"Country names always need capital letters."}
  ], fixed:"The River Clyde flows through Scotland." },
  { id:"C06", tags:["capitals"], broken:"we usually eat fish and chips on friday.", errors:[
    {wrong:"friday",fix:"Friday",type:"capital",label:"Capital",options:["Friday","friday","Fridaie","Fryday"],explain:"Days of the week need capital letters."}
  ], fixed:"We usually eat fish and chips on Friday." },
  { id:"C07", tags:["capitals"], broken:"did you know that paris is the capital of france?", errors:[
    {wrong:"paris",fix:"Paris",type:"capital",label:"Capital",options:["Paris","paris","Parris","Paryis"],explain:"City names need capital letters."},
    {wrong:"france",fix:"France",type:"capital",label:"Capital",options:["France","france","Franse","Fraunce"],explain:"Country names need capital letters."}
  ], fixed:"Did you know that Paris is the capital of France?" },
  { id:"C08", tags:["capitals"], broken:"my cousin ben is coming for christmas.", errors:[
    {wrong:"ben",fix:"Ben",type:"capital",label:"Capital",options:["Ben","ben","Benn","Benny"],explain:"Names start with a capital letter."},
    {wrong:"christmas",fix:"Christmas",type:"capital",label:"Capital",options:["Christmas","christmas","Xmas","Crissmas"],explain:"Holidays are proper nouns."}
  ], fixed:"My cousin Ben is coming for Christmas." },
  { id:"C09", tags:["capitals"], broken:"the atlantic ocean is very big.", errors:[
    {wrong:"atlantic ocean",fix:"Atlantic Ocean",type:"capital",label:"Capital",options:["Atlantic Ocean","atlantic ocean","Atlantic ocean","atlantic Ocean"],explain:"Names of oceans need capital letters."}
  ], fixed:"The Atlantic Ocean is very big." },
  { id:"C10", tags:["capitals"], broken:"i read a book about queen elizabeth.", errors:[
    {wrong:"queen elizabeth",fix:"Queen Elizabeth",type:"capital",label:"Capital",options:["Queen Elizabeth","queen elizabeth","Queen elizabeth","queen Elizabeth"],explain:"Titles and names of royalty need capital letters."}
  ], fixed:"I read a book about Queen Elizabeth." },
  { id:"C11", tags:["capitals"], broken:"we go to school from monday to friday.", errors:[
    {wrong:"monday",fix:"Monday",type:"capital",label:"Capital",options:["Monday","monday","Mundaie","Munnday"],explain:"Days of the week need capital letters."},
    {wrong:"friday",fix:"Friday",type:"capital",label:"Capital",options:["Friday","friday","Fridaie","Fryday"],explain:"Days of the week need capital letters."}
  ], fixed:"We go to school from Monday to Friday." },
  { id:"C12", tags:["capitals"], broken:"halloween is in october.", errors:[
    {wrong:"halloween",fix:"Halloween",type:"capital",label:"Capital",options:["Halloween","halloween","Hallowe'en","Haloween"],explain:"Holidays need capital letters."},
    {wrong:"october",fix:"October",type:"capital",label:"Capital",options:["October","october","Octobar","Octobur"],explain:"Months need capital letters."}
  ], fixed:"Halloween is in October." },
  { id:"C13", tags:["capitals"], broken:"my teacher is mrs jones.", errors:[
    {wrong:"mrs jones",fix:"Mrs Jones",type:"capital",label:"Capital",options:["Mrs Jones","mrs jones","Mrs jones","mrs Jones"],explain:"Titles and names need capital letters."}
  ], fixed:"My teacher is Mrs Jones." },
  { id:"C14", tags:["capitals"], broken:"the capital of scotland is edinburgh.", errors:[
    {wrong:"scotland",fix:"Scotland",type:"capital",label:"Capital",options:["Scotland","scotland","Scoteland","Skotland"],explain:"Country names need capital letters."},
    {wrong:"edinburgh",fix:"Edinburgh",type:"capital",label:"Capital",options:["Edinburgh","edinburgh","Edinborough","Edinburg"],explain:"City names need capital letters."}
  ], fixed:"The capital of Scotland is Edinburgh." },
  { id:"C15", tags:["capitals"], broken:"i speak english and a little bit of french.", errors:[
    {wrong:"english",fix:"English",type:"capital",label:"Capital",options:["English","english","Inglish","Englishe"],explain:"Names of languages need capital letters."},
    {wrong:"french",fix:"French",type:"capital",label:"Capital",options:["French","french","Frensh","Fraunch"],explain:"Names of languages need capital letters."}
  ], fixed:"I speak English and a little bit of French." },

  // 10 × full stops / sentence boundaries
  { id:"FS01", tags:["full stops"], broken:"the cat sat on the mat it was very happy.", errors:[
    {wrong:"mat it",fix:"mat. It",type:"punctuation",label:"Full Stop",options:["mat. It","mat it","mat, it","mat; it"],explain:"Use a full stop to separate two complete sentences."}
  ], fixed:"The cat sat on the mat. It was very happy." },
  { id:"FS02", tags:["full stops"], broken:"i like apples they are my favourite fruit.", errors:[
    {wrong:"apples they",fix:"apples. They",type:"punctuation",label:"Full Stop",options:["apples. They","apples they","apples, they","apples - they"],explain:"A new sentence should start after the first one ends."}
  ], fixed:"I like apples. They are my favourite fruit." },
  { id:"FS03", tags:["full stops"], broken:"it was raining outside we stayed in the classroom.", errors:[
    {wrong:"outside we",fix:"outside. We",type:"punctuation",label:"Full Stop",options:["outside. We","outside we","outside, we","outside; we"],explain:"Separate the two ideas with a full stop."}
  ], fixed:"It was raining outside. We stayed in the classroom." },
  { id:"FS04", tags:["full stops"], broken:"the dog barked loudly it saw a squirrel.", errors:[
    {wrong:"loudly it",fix:"loudly. It",type:"punctuation",label:"Full Stop",options:["loudly. It","loudly it","loudly, it","loudly; it"],explain:"Start a new sentence for the second idea."}
  ], fixed:"The dog barked loudly. It saw a squirrel." },
  { id:"FS05", tags:["full stops"], broken:"school starts at nine o'clock we have to be on time.", errors:[
    {wrong:"o'clock we",fix:"o'clock. We",type:"punctuation",label:"Full Stop",options:["o'clock. We","o'clock we","o'clock, we","o'clock; we"],explain:"These are two separate sentences."}
  ], fixed:"School starts at nine o'clock. We have to be on time." },
  { id:"FS06", tags:["full stops"], broken:"i am eight years old my sister is ten.", errors:[
    {wrong:"old my",fix:"old. My",type:"punctuation",label:"Full Stop",options:["old. My","old my","old, my","old; my"],explain:"Separate the two statements about age."}
  ], fixed:"I am eight years old. My sister is ten." },
  { id:"FS07", tags:["full stops"], broken:"we went to the beach it was a sunny day.", errors:[
    {wrong:"beach it",fix:"beach. It",type:"punctuation",label:"Full Stop",options:["beach. It","beach it","beach, it","beach; it"],explain:"Use a full stop after the first sentence."}
  ], fixed:"We went to the beach. It was a sunny day." },
  { id:"FS08", tags:["full stops"], broken:"my dad is a doctor he works in the hospital.", errors:[
    {wrong:"doctor he",fix:"doctor. He",type:"punctuation",label:"Full Stop",options:["doctor. He","doctor he","doctor, he","doctor; he"],explain:"Separate the person from what they do."}
  ], fixed:"My dad is a doctor. He works in the hospital." },
  { id:"FS09", tags:["full stops"], broken:"the car is red it belongs to my mum.", errors:[
    {wrong:"red it",fix:"red. It",type:"punctuation",label:"Full Stop",options:["red. It","red it","red, it","red; it"],explain:"Two separate thoughts need a full stop."}
  ], fixed:"The car is red. It belongs to my mum." },
  { id:"FS10", tags:["full stops"], broken:"i finished my homework now i can play.", errors:[
    {wrong:"homework now",fix:"homework. Now",type:"punctuation",label:"Full Stop",options:["homework. Now","homework now","homework, now","homework; now"],"explain":"A full stop marks the end of the first task."}
  ], fixed:"I finished my homework. Now I can play." },

  // 8 × question marks
  { id:"QM01", tags:["question marks"], broken:"where are you going.", errors:[
    {wrong:"going.",fix:"going?",type:"punctuation",label:"Question Mark",options:["going?","going.","going!","going,"],explain:"A question should end with a question mark."}
  ], fixed:"Where are you going?" },
  { id:"QM02", tags:["question marks"], broken:"can i have some water.", errors:[
    {wrong:"water.",fix:"water?",type:"punctuation",label:"Question Mark",options:["water?","water.","water!","water,"],explain:"Requests are questions and need a question mark."}
  ], fixed:"Can I have some water?" },
  { id:"QM03", tags:["question marks"], broken:"what time is it.", errors:[
    {wrong:"it.",fix:"it?",type:"punctuation",label:"Question Mark",options:["it?","it.","it!","it,"],explain:"Questions about time need a question mark."}
  ], fixed:"What time is it?" },
  { id:"QM04", tags:["question marks"], broken:"is it your birthday today.", errors:[
    {wrong:"today.",fix:"today?",type:"punctuation",label:"Question Mark",options:["today?","today.","today!","today,"],explain:"This is a question."}
  ], fixed:"Is it your birthday today?" },
  { id:"QM05", tags:["question marks"], broken:"how old are you.", errors:[
    {wrong:"you.",fix:"you?",type:"punctuation",label:"Question Mark",options:["you?","you.","you!","you,"],explain:"Questions about age need a question mark."}
  ], fixed:"How old are you?" },
  { id:"QM06", tags:["question marks"], broken:"will it rain tomorrow.", errors:[
    {wrong:"tomorrow.",fix:"tomorrow?",type:"punctuation",label:"Question Mark",options:["tomorrow?","tomorrow.","tomorrow!","tomorrow,"],explain:"This is a question about the future."}
  ], fixed:"Will it rain tomorrow?" },
  { id:"QM07", tags:["question marks"], broken:"do you like chocolate.", errors:[
    {wrong:"chocolate.",fix:"chocolate?",type:"punctuation",label:"Question Mark",options:["chocolate?","chocolate.","chocolate!","chocolate,"],explain:"This is a question."}
  ], fixed:"Do you like chocolate?" },
  { id:"QM08", tags:["question marks"], broken:"who is your teacher.", errors:[
    {wrong:"teacher.",fix:"teacher?",type:"punctuation",label:"Question Mark",options:["teacher?","teacher.","teacher!","teacher,"],explain:"Questions starting with 'who' need a question mark."}
  ], fixed:"Who is your teacher?" },

  // 5 × exclamation marks
  { id:"EM01", tags:["exclamation marks"], broken:"look out.", errors:[
    {wrong:"out.",fix:"out!",type:"punctuation",label:"Exclamation",options:["out!","out.","out?","out,"],explain:"Use an exclamation mark for warnings or excitement."}
  ], fixed:"Look out!" },
  { id:"EM02", tags:["exclamation marks"], broken:"that is amazing.", errors:[
    {wrong:"amazing.",fix:"amazing!",type:"punctuation",label:"Exclamation",options:["amazing!","amazing.","amazing?","amazing,"],explain:"Use an exclamation mark to show strong feelings."}
  ], fixed:"That is amazing!" },
  { id:"EM03", tags:["exclamation marks"], broken:"happy birthday.", errors:[
    {wrong:"birthday.",fix:"birthday!",type:"punctuation",label:"Exclamation",options:["birthday!","birthday.","birthday?","birthday,"],explain:"Greetings often use an exclamation mark."}
  ], fixed:"Happy birthday!" },
  { id:"EM04", tags:["exclamation marks"], broken:"stop that right now.", errors:[
    {wrong:"now.",fix:"now!",type:"punctuation",label:"Exclamation",options:["now!","now.","now?","now,"],explain:"Commands or strong statements need an exclamation mark."}
  ], fixed:"Stop that right now!" },
  { id:"EM05", tags:["exclamation marks"], broken:"we won the game.", errors:[
    {wrong:"game.",fix:"game!",type:"punctuation",label:"Exclamation",options:["game!","game.","game?","game,"],explain:"Celebrate success with an exclamation mark."}
  ], fixed:"We won the game!" },

  // 15 × run-on sentences
  { id:"RO01", tags:["run-ons"], broken:"i went to the shop i bought some milk.", errors:[
    {wrong:"shop i",fix:"shop and I",type:"grammar",label:"Run-on",options:["shop and I","shop, I","shop. I","shop i"],explain:"Connect the two ideas with 'and' or use a full stop."}
  ], fixed:"I went to the shop and I bought some milk." },
  { id:"RO02", tags:["run-ons"], broken:"the sun was hot the ice cream melted.", errors:[
    {wrong:"hot the",fix:"hot so the",type:"grammar",label:"Run-on",options:["hot so the","hot. The","hot, the","hot the"],explain:"Use 'so' to show the result."}
  ], fixed:"The sun was hot so the ice cream melted." },
  { id:"RO03", tags:["run-ons"], broken:"we played football it was fun.", errors:[
    {wrong:"football it",fix:"football and it",type:"grammar",label:"Run-on",options:["football and it","football. It","football it","football, it"],explain:"Join the sentences with 'and'."}
  ], fixed:"We played football and it was fun." },
  { id:"RO04", tags:["run-ons"], broken:"i like pizza my brother likes pasta.", errors:[
    {wrong:"pizza my",fix:"pizza but my",type:"grammar",label:"Run-on",options:["pizza but my","pizza. My","pizza my","pizza, my"],explain:"Use 'but' to show a contrast."}
  ], fixed:"I like pizza but my brother likes pasta." },
  { id:"RO05", tags:["run-ons"], broken:"it was dark i was scared.", errors:[
    {wrong:"dark i",fix:"dark and I",type:"grammar",label:"Run-on",options:["dark and I","dark. I","dark i","dark, i"],explain:"Join the two feelings with 'and'."}
  ], fixed:"It was dark and I was scared." },
  { id:"RO06", tags:["run-ons"], broken:"she ran fast she won the race.", errors:[
    {wrong:"fast she",fix:"fast so she",type:"grammar",label:"Run-on",options:["fast so she","fast. She","fast she","fast, she"],explain:"Use 'so' to show what happened next."}
  ], fixed:"She ran fast so she won the race." },
  { id:"RO07", tags:["run-ons"], broken:"i have a cat its name is socks.", errors:[
    {wrong:"cat its",fix:"cat and its",type:"grammar",label:"Run-on",options:["cat and its","cat. Its","cat its","cat, its"],explain:"Join the description to the pet."}
  ], fixed:"I have a cat and its name is Socks." },
  { id:"RO08", tags:["run-ons"], broken:"the bird sang it was a lovely sound.", errors:[
    {wrong:"sang it",fix:"sang and it",type:"grammar",label:"Run-on",options:["sang and it","sang. It","sang it","sang, it"],explain:"Use 'and' to connect the action to the result."}
  ], fixed:"The bird sang and it was a lovely sound." },
  { id:"RO09", tags:["run-ons"], broken:"i am tired i want to go to sleep.", errors:[
    {wrong:"tired i",fix:"tired because I",type:"grammar",label:"Run-on",options:["tired because I","tired. I","tired i","tired, i"],explain:"Use 'because' to explain why you want to sleep."}
  ], fixed:"I am tired because I want to go to sleep." },
  { id:"RO10", tags:["run-ons"], broken:"it is cold today i am wearing a scarf.", errors:[
    {wrong:"today i",fix:"today so I",type:"grammar",label:"Run-on",options:["today so I","today. I","today i","today, i"],explain:"Use 'so' to show why you are wearing a scarf."}
  ], fixed:"It is cold today so I am wearing a scarf." },
  { id:"RO11", tags:["run-ons"], broken:"we saw a lion it was very big.", errors:[
    {wrong:"lion it",fix:"lion and it",type:"grammar",label:"Run-on",options:["lion and it","lion. It","lion it","lion, it"],explain:"Join the sentences with 'and'."}
  ], fixed:"We saw a lion and it was very big." },
  { id:"RO12", tags:["run-ons"], broken:"i read a book it was interesting.", errors:[
    {wrong:"book it",fix:"book that",type:"grammar",label:"Run-on",options:["book that","book. It","book it","book, it"],explain:"Use 'that' to describe the book."}
  ], fixed:"I read a book that was interesting." },
  { id:"RO13", tags:["run-ons"], broken:"the flowers are pretty they smell nice.", errors:[
    {wrong:"pretty they",fix:"pretty and they",type:"grammar",label:"Run-on",options:["pretty and they","pretty. They","pretty they","pretty, they"],explain:"Connect the two features with 'and'."}
  ], fixed:"The flowers are pretty and they smell nice." },
  { id:"RO14", tags:["run-ons"], broken:"my bike is broken i can't ride it.", errors:[
    {wrong:"broken i",fix:"broken so I",type:"grammar",label:"Run-on",options:["broken so I","broken. I","broken i","broken, i"],explain:"Use 'so' to show the result."}
  ], fixed:"My bike is broken so I can't ride it." },
  { id:"RO15", tags:["run-ons"], broken:"we went home it was getting late.", errors:[
    {wrong:"home it",fix:"home because it",type:"grammar",label:"Run-on",options:["home because it","home. It","home it","home, it"],explain:"Use 'because' to explain why you went home."}
  ], fixed:"We went home because it was getting late." },

  // 15 × sentence fragments
  { id:"SF01", tags:["fragments"], broken:"went to the park.", errors:[
    {wrong:"went",fix:"I went",type:"grammar",label:"Fragment",options:["I went","We went","They went","Went"],explain:"A sentence needs a subject (who did the action)."}
  ], fixed:"I went to the park." },
  { id:"SF02", tags:["fragments"], broken:"eating an apple.", errors:[
    {wrong:"eating",fix:"He is eating",type:"grammar",label:"Fragment",options:["He is eating","She is eating","I am eating","Eating"],explain:"A sentence needs a subject and a helping verb."}
  ], fixed:"He is eating an apple." },
  { id:"SF03", tags:["fragments"], broken:"the big blue balloon.", errors:[
    {wrong:"balloon.",fix:"balloon popped.",type:"grammar",label:"Fragment",options:["balloon popped.","balloon flew away.","balloon is pretty.","balloon."],explain:"A sentence needs a verb (what the object did)."}
  ], fixed:"The big blue balloon popped." },
  { id:"SF04", tags:["fragments"], broken:"because it was raining.", errors:[
    {wrong:"because",fix:"We stayed inside because",type:"grammar",label:"Fragment",options:["We stayed inside because","I am wet because","It is cold because","Because"],explain:"Fragments starting with 'because' need a main idea."}
  ], fixed:"We stayed inside because it was raining." },
  { id:"SF05", tags:["fragments"], broken:"saw a tiny mouse.", errors:[
    {wrong:"saw",fix:"I saw",type:"grammar",label:"Fragment",options:["I saw","We saw","She saw","Saw"],explain:"A sentence needs a subject."}
  ], fixed:"I saw a tiny mouse." },
  { id:"SF06", tags:["fragments"], broken:"running down the street.", errors:[
    {wrong:"running",fix:"A dog was running",type:"grammar",label:"Fragment",options:["A dog was running","I was running","They were running","Running"],explain:"A sentence needs a subject and a verb."}
  ], fixed:"A dog was running down the street." },
  { id:"SF07", tags:["fragments"], broken:"under the bed.", errors:[
    {wrong:"under",fix:"The shoes are under",type:"grammar",label:"Fragment",options:["The shoes are under","I hid under","The cat is under","Under"],explain:"A sentence needs more information than just a location."}
  ], fixed:"The shoes are under the bed." },
  { id:"SF08", tags:["fragments"], broken:"on top of the hill.", errors:[
    {wrong:"on top",fix:"The castle stands on top",type:"grammar",label:"Fragment",options:["The castle stands on top","We sat on top","There is a tree on top","On top"],explain:"A sentence needs a subject and a verb."}
  ], fixed:"The castle stands on top of the hill." },
  { id:"SF09", tags:["fragments"], broken:"after the school bell rang.", errors:[
    {wrong:"after",fix:"We went home after",type:"grammar",label:"Fragment",options:["We went home after","I packed my bag after","The children shouted after","After"],explain:"A fragment starting with 'after' needs a main idea."}
  ], fixed:"We went home after the school bell rang." },
  { id:"SF10", tags:["fragments"], broken:"very loudly.", errors:[
    {wrong:"very",fix:"The choir sang very",type:"grammar",label:"Fragment",options:["The choir sang very","He shouted very","The dog barked very","Very"],explain:"A sentence needs a subject and a verb."}
  ], fixed:"The choir sang very loudly." },
  { id:"SF11", tags:["fragments"], broken:"with my best friend.", errors:[
    {wrong:"with",fix:"I am playing with",type:"grammar",label:"Fragment",options:["I am playing with","We go to school with","I like to be with","With"],explain:"A sentence needs more than just a phrase."}
  ], fixed:"I am playing with my best friend." },
  { id:"SF12", tags:["fragments"], broken:"in the middle of the night.", errors:[
    {wrong:"in",fix:"I woke up in",type:"grammar",label:"Fragment",options:["I woke up in","The owl hoots in","It is dark in","In"],explain:"A sentence needs an action."}
  ], fixed:"I woke up in the middle of the night." },
  { id:"SF13", tags:["fragments"], broken:"jumping over the fence.", errors:[
    {wrong:"jumping",fix:"The horse is jumping",type:"grammar",label:"Fragment",options:["The horse is jumping","I am jumping","They are jumping","Jumping"],explain:"A sentence needs a subject and a verb."}
  ], fixed:"The horse is jumping over the fence." },
  { id:"SF14", tags:["fragments"], broken:"shining brightly in the sky.", errors:[
    {wrong:"shining",fix:"The stars are shining",type:"grammar",label:"Fragment",options:["The stars are shining","The sun is shining","A light is shining","Shining"],explain:"A sentence needs a subject and a verb."}
  ], fixed:"The stars are shining brightly in the sky." },
  { id:"SF15", tags:["fragments"], broken:"walking through the forest.", errors:[
    {wrong:"walking",fix:"We were walking",type:"grammar",label:"Fragment",options:["We were walking","I am walking","She was walking","Walking"],explain:"A sentence needs a subject and a verb."}
  ], fixed:"We were walking through the forest." },

  // 10 × commas in a list
  { id:"CO01", tags:["commas"], broken:"i bought apples bananas and grapes.", errors:[
    {wrong:"apples bananas",fix:"apples, bananas",type:"punctuation",label:"Comma",options:["apples, bananas","apples bananas","apples; bananas","apples - bananas"],explain:"Use commas to separate items in a list."}
  ], fixed:"I bought apples, bananas and grapes." },
  { id:"CO02", tags:["commas"], broken:"the flags are red white and blue.", errors:[
    {wrong:"red white",fix:"red, white",type:"punctuation",label:"Comma",options:["red, white","red white","red; white","red - white"],explain:"Use a comma to separate colours in a list."}
  ], fixed:"The flags are red, white and blue." },
  { id:"CO03", tags:["commas"], broken:"i have a cat a dog and a rabbit.", errors:[
    {wrong:"cat a",fix:"cat, a",type:"punctuation",label:"Comma",options:["cat, a","cat a","cat; a","cat - a"],explain:"Commas separate different pets in a list."}
  ], fixed:"I have a cat, a dog and a rabbit." },
  { id:"CO04", tags:["commas"], broken:"we saw lions tigers and bears.", errors:[
    {wrong:"lions tigers",fix:"lions, tigers",type:"punctuation",label:"Comma",options:["lions, tigers","lions tigers","lions; tigers","lions - tigers"],explain:"Use a comma between the animals."}
  ], fixed:"We saw lions, tigers and bears." },
  { id:"CO05", tags:["commas"], broken:"i like reading writing and drawing.", errors:[
    {wrong:"reading writing",fix:"reading, writing",type:"punctuation",label:"Comma",options:["reading, writing","reading writing","reading; writing","reading - writing"],explain:"Separate hobbies with a comma."}
  ], fixed:"I like reading, writing and drawing." },
  { id:"CO06", tags:["commas"], broken:"my pencil case has a pen a ruler and an eraser.", errors:[
    {wrong:"pen a",fix:"pen, a",type:"punctuation",label:"Comma",options:["pen, a","pen a","pen; a","pen - a"],explain:"Use a comma to separate school supplies."}
  ], fixed:"My pencil case has a pen, a ruler and an eraser." },
  { id:"CO07", tags:["commas"], broken:"for breakfast i had toast cereal and orange juice.", errors:[
    {wrong:"toast cereal",fix:"toast, cereal",type:"punctuation",label:"Comma",options:["toast, cereal","toast cereal","toast; cereal","toast - cereal"],explain:"Separate breakfast items with a comma."}
  ], fixed:"For breakfast I had toast, cereal and orange juice." },
  { id:"CO08", tags:["commas"], broken:"on monday tuesday and wednesday we go to school.", errors:[
    {wrong:"monday tuesday",fix:"Monday, Tuesday",type:"punctuation",label:"Comma",options:["Monday, Tuesday","monday tuesday","Monday; Tuesday","Monday - Tuesday"],explain:"Separate days of the week in a list."}
  ], fixed:"On Monday, Tuesday and Wednesday we go to school." },
  { id:"CO09", tags:["commas"], broken:"the sandwich had ham cheese and lettuce.", errors:[
    {wrong:"ham cheese",fix:"ham, cheese",type:"punctuation",label:"Comma",options:["ham, cheese","ham cheese","ham; cheese","ham - cheese"],explain:"Use commas between sandwich fillings."}
  ], fixed:"The sandwich had ham, cheese and lettuce." },
  { id:"CO10", tags:["commas"], broken:"i can swim jump and run.", errors:[
    {wrong:"swim jump",fix:"swim, jump",type:"punctuation",label:"Comma",options:["swim, jump","swim jump","swim; jump","swim - jump"],explain:"Use a comma between actions in a list."}
  ], fixed:"I can swim, jump and run." },

  // 15 × speech marks / direct speech
  { id:"SM01", tags:["speech marks"], broken:"hello said the boy.", errors:[
    {wrong:"hello",fix:"\"Hello,\"",type:"punctuation",label:"Speech Marks",options:["\"Hello,\"","hello","Hello","Hello,"],explain:"Put speech marks around the words that are spoken."}
  ], fixed:"\"Hello,\" said the boy." },
  { id:"SM02", tags:["speech marks"], broken:"where are you going asked my mum.", errors:[
    {wrong:"where are you going",fix:"\"Where are you going?\"",type:"punctuation",label:"Speech Marks",options:["\"Where are you going?\"","where are you going","Where are you going?","\"where are you going\""],explain:"Put speech marks around the question."}
  ], fixed:"\"Where are you going?\" asked my mum." },
  { id:"SM03", tags:["speech marks"], broken:"stop shouted the teacher.", errors:[
    {wrong:"stop",fix:"\"Stop!\"",type:"punctuation",label:"Speech Marks",options:["\"Stop!\"","stop","Stop!","\"stop\""],explain:"Put speech marks around the exclamation."}
  ], fixed:"\"Stop!\" shouted the teacher." },
  { id:"SM04", tags:["speech marks"], broken:"i am hungry said the little girl.", errors:[
    {wrong:"i am hungry",fix:"\"I am hungry,\"",type:"punctuation",label:"Speech Marks",options:["\"I am hungry,\"", "i am hungry", "I am hungry", "\"i am hungry\""],explain:"Use speech marks for what she said."}
  ], fixed:"\"I am hungry,\" said the little girl." },
  { id:"SM05", tags:["speech marks"], broken:"please can i have a sweet asked the child.", errors:[
    {wrong:"please can i have a sweet",fix:"\"Please can I have a sweet?\"",type:"punctuation",label:"Speech Marks",options:["\"Please can I have a sweet?\"","please can i have a sweet","Please can I have a sweet?","\"please can i have a sweet\""],explain:"Enclose the request in speech marks."}
  ], fixed:"\"Please can I have a sweet?\" asked the child." },
  { id:"SM06", tags:["speech marks"], broken:"it is time for bed called dad.", errors:[
    {wrong:"it is time for bed",fix:"\"It is time for bed,\"",type:"punctuation",label:"Speech Marks",options:["\"It is time for bed,\"", "it is time for bed", "It is time for bed", "\"it is time for bed\""],explain:"Use speech marks for spoken words."}
  ], fixed:"\"It is time for bed,\" called dad." },
  { id:"SM07", tags:["speech marks"], broken:"i like your new shoes said my friend.", errors:[
    {wrong:"i like your new shoes",fix:"\"I like your new shoes,\"",type:"punctuation",label:"Speech Marks",options:["\"I like your new shoes,\"", "i like your new shoes", "I like your new shoes", "\"i like your new shoes\""],explain:"Use speech marks to show direct speech."}
  ], fixed:"\"I like your new shoes,\" said my friend." },
  { id:"SM08", tags:["speech marks"], broken:"watch out for the cars warned the man.", errors:[
    {wrong:"watch out for the cars",fix:"\"Watch out for the cars!\"",type:"punctuation",label:"Speech Marks",options:["\"Watch out for the cars!\"", "watch out for the cars", "Watch out for the cars!", "\"watch out for the cars\""],explain:"Enclose the warning in speech marks."}
  ], fixed:"\"Watch out for the cars!\" warned the man." },
  { id:"SM09", tags:["speech marks"], broken:"can you help me please asked the lady.", errors:[
    {wrong:"can you help me please",fix:"\"Can you help me please?\"",type:"punctuation",label:"Speech Marks",options:["\"Can you help me please?\"", "can you help me please", "Can you help me please?", "\"can you help me please\""],explain:"Use speech marks for the question."}
  ], fixed:"\"Can you help me please?\" asked the lady." },
  { id:"SM10", tags:["speech marks"], broken:"i finished my dinner said the boy.", errors:[
    {wrong:"i finished my dinner",fix:"\"I finished my dinner,\"",type:"punctuation",label:"Speech Marks",options:["\"I finished my dinner,\"", "i finished my dinner", "I finished my dinner", "\"i finished my dinner\""],explain:"Put speech marks around what the boy said."}
  ], fixed:"\"I finished my dinner,\" said the boy." },
  { id:"SM11", tags:["speech marks"], broken:"get ready for school shouted mum.", errors:[
    {wrong:"get ready for school",fix:"\"Get ready for school!\"",type:"punctuation",label:"Speech Marks",options:["\"Get ready for school!\"", "get ready for school", "Get ready for school!", "\"get ready for school\""],explain:"Use speech marks for the command."}
  ], fixed:"\"Get ready for school!\" shouted mum." },
  { id:"SM12", tags:["speech marks"], broken:"i am so excited whispered the girl.", errors:[
    {wrong:"i am so excited",fix:"\"I am so excited!\"",type:"punctuation",label:"Speech Marks",options:["\"I am so excited!\"", "i am so excited", "I am so excited!", "\"i am so excited\""],explain:"Enclose the whispered words in speech marks."}
  ], fixed:"\"I am so excited!\" whispered the girl." },
  { id:"SM13", tags:["speech marks"], broken:"look at the big plane called the toddler.", errors:[
    {wrong:"look at the big plane",fix:"\"Look at the big plane!\"",type:"punctuation",label:"Speech Marks",options:["\"Look at the big plane!\"", "look at the big plane", "Look at the big plane!", "\"look at the big plane\""],explain:"Put speech marks around the spoken words."}
  ], fixed:"\"Look at the big plane!\" called the toddler." },
  { id:"SM14", tags:["speech marks"], broken:"i want to go home cried the child.", errors:[
    {wrong:"i want to go home",fix:"\"I want to go home,\"",type:"punctuation",label:"Speech Marks",options:["\"I want to go home,\"", "i want to go home", "I want to go home", "\"i want to go home\""],explain:"Use speech marks to show what the child cried."}
  ], fixed:"\"I want to go home,\" cried the child." },
  { id:"SM15", tags:["speech marks"], broken:"don't forget your bag reminded the teacher.", errors:[
    {wrong:"don't forget your bag",fix:"\"Don't forget your bag,\"",type:"punctuation",label:"Speech Marks",options:["\"Don't forget your bag,\"", "don't forget your bag", "Don't forget your bag", "\"don't forget your bag\""],explain:"Enclose the reminder in speech marks."}
  ], fixed:"\"Don't forget your bag,\" reminded the teacher." },

  // 10 × tense (irregular verbs, past/present shifts)
  { id:"T01", tags:["tense & verbs"], broken:"yesterday i go to the shop.", errors:[
    {wrong:"go",fix:"went",type:"grammar",label:"Verb Tense",options:["went","go","goed","gone"],explain:"The past tense of 'go' is 'went'."}
  ], fixed:"Yesterday I went to the shop." },
  { id:"T02", tags:["tense & verbs"], broken:"last week she write a story.", errors:[
    {wrong:"write",fix:"wrote",type:"grammar",label:"Verb Tense",options:["wrote","write","writed","written"],explain:"The past tense of 'write' is 'wrote'."}
  ], fixed:"Last week she wrote a story." },
  { id:"T03", tags:["tense & verbs"], broken:"the boy runned down the hill.", errors:[
    {wrong:"runned",fix:"ran",type:"grammar",label:"Verb Tense",options:["ran","runned","run","running"],explain:"The past tense of 'run' is 'ran'."}
  ], fixed:"The boy ran down the hill." },
  { id:"T04", tags:["tense & verbs"], broken:"i have ate my lunch.", errors:[
    {wrong:"ate",fix:"eaten",type:"grammar",label:"Verb Tense",options:["eaten","ate","eat","eats"],explain:"After 'have', use the past participle 'eaten'."}
  ], fixed:"I have eaten my lunch." },
  { id:"T05", tags:["tense & verbs"], broken:"she swimmed across the pool.", errors:[
    {wrong:"swimmed",fix:"swam",type:"grammar",label:"Verb Tense",options:["swam","swimmed","swum","swimming"],explain:"The past tense of 'swim' is 'swam'."}
  ], fixed:"She swam across the pool." },
  { id:"T06", tags:["tense & verbs"], broken:"they buyed a new car yesterday.", errors:[
    {wrong:"buyed",fix:"bought",type:"grammar",label:"Verb Tense",options:["bought","buyed","buy","buying"],explain:"The past tense of 'buy' is 'bought'."}
  ], fixed:"They bought a new car yesterday." },
  { id:"T07", tags:["tense & verbs"], broken:"i seed a rainbow in the sky.", errors:[
    {wrong:"seed",fix:"saw",type:"grammar",label:"Verb Tense",options:["saw","seed","seen","see"],explain:"The past tense of 'see' is 'saw'."}
  ], fixed:"I saw a rainbow in the sky." },
  { id:"T08", tags:["tense & verbs"], broken:"he drinked all the milk.", errors:[
    {wrong:"drinked",fix:"drank",type:"grammar",label:"Verb Tense",options:["drank","drinked","drunk","drinking"],explain:"The past tense of 'drink' is 'drank'."}
  ], fixed:"He drank all the milk." },
  { id:"T09", tags:["tense & verbs"], broken:"the bird flyed away.", errors:[
    {wrong:"flyed",fix:"flew",type:"grammar",label:"Verb Tense",options:["flew","flyed","flied","flown"],explain:"The past tense of 'fly' is 'flew'."}
  ], fixed:"The bird flew away." },
  { id:"T10", tags:["tense & verbs"], broken:"i comed to school on time.", errors:[
    {wrong:"comed",fix:"came",type:"grammar",label:"Verb Tense",options:["came","comed","come","coming"],explain:"The past tense of 'come' is 'came'."}
  ], fixed:"I came to school on time." },

  // 8 × subject–verb agreement
  { id:"SV01", tags:["subject-verb"], broken:"the dogs is barking.", errors:[
    {wrong:"is",fix:"are",type:"grammar",label:"Agreement",options:["are","is","am","was"],explain:"'Dogs' is plural, so use 'are'."}
  ], fixed:"The dogs are barking." },
  { id:"SV02", tags:["subject-verb"], broken:"she play football.", errors:[
    {wrong:"play",fix:"plays",type:"grammar",label:"Agreement",options:["plays","play","playing","played"],explain:"With 'she', the verb needs an 's'."}
  ], fixed:"She plays football." },
  { id:"SV03", tags:["subject-verb"], broken:"we was at the park.", errors:[
    {wrong:"was",fix:"were",type:"grammar",label:"Agreement",options:["were","was","is","am"],explain:"With 'we', use 'were'."}
  ], fixed:"We were at the park." },
  { id:"SV04", tags:["subject-verb"], broken:"the birds sings in the trees.", errors:[
    {wrong:"sings",fix:"sing",type:"grammar",label:"Agreement",options:["sing","sings","singing","sang"],explain:"'Birds' is plural, so use 'sing' without an 's'."}
  ], fixed:"The birds sing in the trees." },
  { id:"SV05", tags:["subject-verb"], broken:"my brother like chocolate.", errors:[
    {wrong:"like",fix:"likes",type:"grammar",label:"Agreement",options:["likes","like","liking","liked"],explain:"With 'brother' (singular), use 'likes'."}
  ], fixed:"My brother likes chocolate." },
  { id:"SV06", tags:["subject-verb"], broken:"they has a new baby.", errors:[
    {wrong:"has",fix:"have",type:"grammar",label:"Agreement",options:["have","has","had","having"],explain:"With 'they', use 'have'."}
  ], fixed:"They have a new baby." },
  { id:"SV07", tags:["subject-verb"], broken:"the child play with toys.", errors:[
    {wrong:"play",fix:"plays",type:"grammar",label:"Agreement",options:["plays","play","playing","played"],explain:"'Child' is singular, so use 'plays'."}
  ], fixed:"The child plays with toys." },
  { id:"SV08", tags:["subject-verb"], broken:"we goes to the beach in summer.", errors:[
    {wrong:"goes",fix:"go",type:"grammar",label:"Agreement",options:["go","goes","going","gone"],explain:"With 'we', use 'go'."}
  ], fixed:"We go to the beach in summer." },

  // 8 × subordinating conjunctions
  { id:"SC01", tags:["conjunctions"], broken:"i stayed at home i was sick.", errors:[
    {wrong:"home i",fix:"home because I",type:"grammar",label:"Conjunction",options:["home because I","home although I","home if I","home unless I"],explain:"Use 'because' to show the reason."}
  ], fixed:"I stayed at home because I was sick." },
  { id:"SC02", tags:["conjunctions"], broken:"you can play you finish your homework.", errors:[
    {wrong:"play you",fix:"play if you",type:"grammar",label:"Conjunction",options:["play if you","play because you","play although you","play unless you"],explain:"Use 'if' to show a condition."}
  ], fixed:"You can play if you finish your homework." },
  { id:"SC03", tags:["conjunctions"], broken:"it was cold we went outside.", errors:[
    {wrong:"cold we",fix:"cold although we",type:"grammar",label:"Conjunction",options:["cold although we","cold because we","cold so we","cold if we"],explain:"Use 'although' to show contrast."}
  ], fixed:"It was cold although we went outside." },
  { id:"SC04", tags:["conjunctions"], broken:"we can't go to the park it stops raining.", errors:[
    {wrong:"park it",fix:"park until it",type:"grammar",label:"Conjunction",options:["park until it","park because it","park so it","park although it"],explain:"Use 'until' to show when the action can happen."}
  ], fixed:"We can't go to the park until it stops raining." },
  { id:"SC05", tags:["conjunctions"], broken:"i packed my bag the bell rang.", errors:[
    {wrong:"bag the",fix:"bag when the",type:"grammar",label:"Conjunction",options:["bag when the","bag because the","bag although the","bag if the"],explain:"Use 'when' to show the time of an action."}
  ], fixed:"I packed my bag when the bell rang." },
  { id:"SC06", tags:["conjunctions"], broken:"don't cross the road the light is green.", errors:[
    {wrong:"road the",fix:"road unless the",type:"grammar",label:"Conjunction",options:["road unless the","road although the","road because the","road if the"],explain:"Use 'unless' to show an exception."}
  ], fixed:"Don't cross the road unless the light is green." },
  { id:"SC07", tags:["conjunctions"], broken:"i will help you you help me.", errors:[
    {wrong:"you you",fix:"you if you",type:"grammar",label:"Conjunction",options:["you if you","you because you","you although you","you unless you"],explain:"Use 'if' to show a deal."}
  ], fixed:"I will help you if you help me." },
  { id:"SC08", tags:["conjunctions"], broken:"wash your hands you eat dinner.", errors:[
    {wrong:"hands you",fix:"hands before you",type:"grammar",label:"Conjunction",options:["hands before you","hands after you","hands because you","hands if you"],explain:"Use 'before' to show the order of actions."}
  ], fixed:"Wash your hands before you eat dinner." },

  // 7 × adverb placement
  { id:"AP01", tags:["adverbs"], broken:"he ran slow down the street.", errors:[
    {wrong:"slow",fix:"slowly",type:"grammar",label:"Adverb",options:["slowly","slow","slownly","slower"],explain:"Use 'slowly' to describe how he ran."}
  ], fixed:"He ran slowly down the street." },
  { id:"AP02", tags:["adverbs"], broken:"the choir sang beautiful.", errors:[
    {wrong:"beautiful",fix:"beautifully",type:"grammar",label:"Adverb",options:["beautifully","beautiful","beautyfully","beautifull"],explain:"Use 'beautifully' to describe the singing."}
  ], fixed:"The choir sang beautifully." },
  { id:"AP03", tags:["adverbs"], broken:"she did her work good.", errors:[
    {wrong:"good",fix:"well",type:"grammar",label:"Adverb",options:["well","good","goodly","wellly"],explain:"Use 'well' to describe how she did her work."}
  ], fixed:"She did her work well." },
  { id:"AP04", tags:["adverbs"], broken:"the wind blew strong.", errors:[
    {wrong:"strong",fix:"strongly",type:"grammar",label:"Adverb",options:["strongly","strong","stronger","strongness"],explain:"Use 'strongly' to describe the wind."}
  ], fixed:"The wind blew strongly." },
  { id:"AP05", tags:["adverbs"], broken:"they played happy together.", errors:[
    {wrong:"happy",fix:"happily",type:"grammar",label:"Adverb",options:["happily","happy","happyly","happyness"],explain:"Use 'happily' to describe the play."}
  ], fixed:"They played happily together." },
  { id:"AP06", tags:["adverbs"], broken:"he spoke quiet to the baby.", errors:[
    {wrong:"quiet",fix:"quietly",type:"grammar",label:"Adverb",options:["quietly","quiet","quitely","quietlyer"],explain:"Use 'quietly' to describe his speech."}
  ], fixed:"He spoke quietly to the baby." },
  { id:"AP07", tags:["adverbs"], broken:"the sun shone bright.", errors:[
    {wrong:"bright",fix:"brightly",type:"grammar",label:"Adverb",options:["brightly","bright","brighter","brightness"],explain:"Use 'brightly' to describe the sun."}
  ], fixed:"The sun shone brightly." },

  // 6 × comparative adjectives / two-adjective comma
  { id:"AD01", tags:["adjectives"], broken:"my house is biger than yours.", errors:[
    {wrong:"biger",fix:"bigger",type:"spelling",label:"Spelling",options:["bigger","biger","biggest","bigest"],explain:"Double the 'g' in 'bigger'."}
  ], fixed:"My house is bigger than yours." },
  { id:"AD02", tags:["adjectives"], broken:"this book is interestinger than that one.", errors:[
    {wrong:"interestinger",fix:"more interesting",type:"grammar",label:"Comparison",options:["more interesting","interestinger","most interesting","interestingerer"],explain:"For long words, use 'more' instead of 'er'."}
  ], fixed:"This book is more interesting than that one." },
  { id:"AD03", tags:["adjectives"], broken:"the large scary dog barked.", errors:[
    {wrong:"large scary",fix:"large, scary",type:"punctuation",label:"Comma",options:["large, scary","large scary","large; scary","large - scary"],explain:"Use a comma between two adjectives."}
  ], fixed:"The large, scary dog barked." },
  { id:"AD04", tags:["adjectives"], broken:"it was a bright sunny day.", errors:[
    {wrong:"bright sunny",fix:"bright, sunny",type:"punctuation",label:"Comma",options:["bright, sunny","bright sunny","bright; sunny","bright - sunny"],explain:"Use a comma between 'bright' and 'sunny'."}
  ], fixed:"It was a bright, sunny day." },
  { id:"AD05", tags:["adjectives"], broken:"i have a small cute kitten.", errors:[
    {wrong:"small cute",fix:"small, cute",type:"punctuation",label:"Comma",options:["small, cute","small cute","small; cute","small - cute"],explain:"Use a comma to separate the adjectives."}
  ], fixed:"I have a small, cute kitten." },
  { id:"AD06", tags:["adjectives"], broken:"that mountain is high than this one.", errors:[
    {wrong:"high",fix:"higher",type:"grammar",label:"Comparison",options:["higher","high","highest","more high"],explain:"Use 'higher' when comparing two things."}
  ], fixed:"That mountain is higher than this one." },

  // 5 × transition/openers
  { id:"TR01", tags:["transition"], broken:"firstly i brushed my teeth then i went to bed.", errors:[
    {wrong:"firstly",fix:"Firstly,",type:"punctuation",label:"Opener",options:["Firstly,","firstly","First","Firstly -"],explain:"Use a comma after a sentence opener."}
  ], fixed:"Firstly, I brushed my teeth then I went to bed." },
  { id:"TR02", tags:["transition"], broken:"next we went to the playground.", errors:[
    {wrong:"next",fix:"Next,",type:"punctuation",label:"Opener",options:["Next,","next","Then,","Nextly,"],explain:"Use a comma after 'Next'."}
  ], fixed:"Next, we went to the playground." },
  { id:"TR03", tags:["transition"], broken:"finally the cake was ready.", errors:[
    {wrong:"finally",fix:"Finally,",type:"punctuation",label:"Opener",options:["Finally,","finally","Lastly,","Finaly,"],explain:"Use a comma after 'Finally'."}
  ], fixed:"Finally, the cake was ready." },
  { id:"TR04", tags:["transition"], broken:"meanwhile my sister was watching TV.", errors:[
    {wrong:"meanwhile",fix:"Meanwhile,",type:"punctuation",label:"Opener",options:["Meanwhile,","meanwhile","Wait,","Meanwhilely,"],explain:"Use a comma after the transition word."}
  ], fixed:"Meanwhile, my sister was watching TV." },
  { id:"TR05", tags:["transition"], broken:"suddenly the light went out.", errors:[
    {wrong:"suddenly",fix:"Suddenly,",type:"punctuation",label:"Opener",options:["Suddenly,","suddenly","Suddenly -","Sudently,"],explain:"Use a comma after 'Suddenly'."}
  ], fixed:"Suddenly, the light went out." }
];


const DEFAULT_COUNTRIES = [
  { name: "United Kingdom", code: "GB", region: "Europe" },
  { name: "United States", code: "US", region: "Americas" },
  { name: "France", code: "FR", region: "Europe" },
  { name: "Germany", code: "DE", region: "Europe" },
  { name: "Italy", code: "IT", region: "Europe" },
  { name: "Spain", code: "ES", region: "Europe" },
  { name: "China", code: "CN", region: "Asia" },
  { name: "Japan", code: "JP", region: "Asia" },
  { name: "India", code: "IN", region: "Asia" },
  { name: "Brazil", code: "BR", region: "Americas" },
  { name: "Canada", code: "CA", region: "Americas" },
  { name: "Australia", code: "AU", region: "Oceania" },
];


const FH_PUZZLES = [
  { answer:20, clues:[{t:"I am a multiple of 5",tag:"mult"},{t:"I am less than 30",tag:"mult"},{t:"I am a multiple of 4",tag:"mult"},{t:"I am not 10",tag:"elim"}], choices:[10,20,40] },
  { answer:36, clues:[{t:"I am a multiple of 6",tag:"mult"},{t:"I am less than 50",tag:"mult"},{t:"9 is one of my factors",tag:"factor"},{t:"I am not 18",tag:"elim"}], choices:[18,36,54] },
  { answer:24, clues:[{t:"I am a multiple of 3",tag:"mult"},{t:"I am less than 30",tag:"mult"},{t:"I am also a multiple of 8",tag:"mult"},{t:"I am not 3 or 6",tag:"elim"}], choices:[12,24,48] },
  { answer:30, clues:[{t:"I am a multiple of 10",tag:"mult"},{t:"I am also a multiple of 5",tag:"mult"},{t:"I am less than 40",tag:"mult"},{t:"I am not 10 or 20",tag:"elim"}], choices:[20,30,50] },
  { answer:16, clues:[{t:"I am a multiple of 4",tag:"mult"},{t:"I am less than 20",tag:"mult"},{t:"2 is one of my factors",tag:"factor"},{t:"I am not 4 or 8",tag:"elim"}], choices:[8,16,20] },
  { answer:18, clues:[{t:"I am a multiple of 3",tag:"mult"},{t:"I am less than 25",tag:"mult"},{t:"I am also a multiple of 6",tag:"mult"},{t:"I am not 6 or 12",tag:"elim"}], choices:[12,18,24] },
  { answer:40, clues:[{t:"I am a multiple of 10",tag:"mult"},{t:"I am also a multiple of 8",tag:"mult"},{t:"I am less than 50",tag:"mult"},{t:"I am not 10 or 20",tag:"elim"}], choices:[20,40,80] },
  { answer:12, clues:[{t:"I am a multiple of 4",tag:"mult"},{t:"I am less than 15",tag:"mult"},{t:"3 is one of my factors",tag:"factor"},{t:"I am not 4",tag:"elim"}], choices:[8,12,16] },
  { answer:45, clues:[{t:"I am a multiple of 5",tag:"mult"},{t:"I am also a multiple of 9",tag:"mult"},{t:"I am less than 50",tag:"mult"},{t:"I am not 5 or 10",tag:"elim"}], choices:[35,45,90] },
  { answer:50, clues:[{t:"I am a multiple of 10",tag:"mult"},{t:"I am also a multiple of 5",tag:"mult"},{t:"I am less than 60",tag:"mult"},{t:"I am not 10, 20, 30 or 40",tag:"elim"}], choices:[40,50,100] },
  { answer:48, clues:[{t:"I am a multiple of 6",tag:"mult"},{t:"I am also a multiple of 8",tag:"mult"},{t:"I am less than 60",tag:"mult"},{t:"I am not 24",tag:"elim"}], choices:[24,48,96] },
  { answer:32, clues:[{t:"I am a multiple of 4",tag:"mult"},{t:"I am also a multiple of 8",tag:"mult"},{t:"I am less than 40",tag:"mult"},{t:"I am not 8 or 16",tag:"elim"}], choices:[16,32,64] },
];

const FN_SUPPORT = [
  {frac:"½",num:1,den:2,of:10,ans:5},{frac:"½",num:1,den:2,of:8,ans:4},{frac:"¼",num:1,den:4,of:12,ans:3},
  {frac:"¼",num:1,den:4,of:20,ans:5},{frac:"⅓",num:1,den:3,of:9,ans:3},{frac:"⅓",num:1,den:3,of:12,ans:4},
  {frac:"¾",num:3,den:4,of:8,ans:6},{frac:"¾",num:3,den:4,of:12,ans:9},
];
const FN_CORE = [
  {frac:"½",num:1,den:2,of:18,ans:9},{frac:"½",num:1,den:2,of:24,ans:12},{frac:"¼",num:1,den:4,of:16,ans:4},
  {frac:"¼",num:1,den:4,of:24,ans:6},{frac:"¾",num:3,den:4,of:20,ans:15},{frac:"¾",num:3,den:4,of:24,ans:18},
  {frac:"⅓",num:1,den:3,of:15,ans:5},{frac:"⅓",num:1,den:3,of:21,ans:7},{frac:"½",num:1,den:2,of:30,ans:15},
  {frac:"¼",num:1,den:4,of:32,ans:8},
];
const FN_CHALLENGE = [
  {frac:"½",num:1,den:2,of:66,ans:33},{frac:"¼",num:1,den:4,of:60,ans:15},{frac:"¾",num:3,den:4,of:60,ans:45},
  {frac:"⅓",num:1,den:3,of:48,ans:16},{frac:"¾",num:3,den:4,of:80,ans:60},{frac:"½",num:1,den:2,of:90,ans:45},
  {frac:"¼",num:1,den:4,of:96,ans:24},{frac:"⅓",num:1,den:3,of:72,ans:24},{frac:"¾",num:3,den:4,of:96,ans:72},
];

const SM_SUPPORT = [
  {q:"2 × 5 = 12",correct:false,fix:"2 × 5 = 10",explain:"2 groups of 5 is 10."},{q:"10 ÷ 2 = 5",correct:true,fix:"",explain:"Correct. 10 shared into 2 groups gives 5 each."},
  {q:"4 + 6 = 11",correct:false,fix:"4 + 6 = 10",explain:"4 and 6 make 10."},{q:"18 − 9 = 9",correct:true,fix:"",explain:"Correct. Taking 9 away from 18 leaves 9."},
  {q:"3 × 4 = 12",correct:true,fix:"",explain:"Correct. 3 groups of 4 = 12."},{q:"5 × 3 = 20",correct:false,fix:"5 × 3 = 15",explain:"5, 10, 15. Three 5s is 15."},
  {q:"16 ÷ 4 = 3",correct:false,fix:"16 ÷ 4 = 4",explain:"If you share 16 into 4 equal groups, each group has 4."},{q:"Half of 12 is 8",correct:false,fix:"Half of 12 is 6",explain:"Half means split into 2 equal parts."},
  {q:"Quarter of 20 is 5",correct:true,fix:"",explain:"Correct. 20 split into 4 equal groups is 5 each."},{q:"6 × 2 = 12",correct:true,fix:"",explain:"Correct. Double 6 is 12."},
];
const SM_CORE = [
  {q:"7 × 3 = 21",correct:true,fix:"",explain:"Correct. 7, 14, 21."},{q:"8 × 4 = 30",correct:false,fix:"8 × 4 = 32",explain:"4 eights: 8,16,24,32."},
  {q:"24 ÷ 6 = 4",correct:true,fix:"",explain:"Correct. 6 × 4 = 24."},{q:"36 ÷ 4 = 8",correct:false,fix:"36 ÷ 4 = 9",explain:"4 × 9 = 36."},
  {q:"6 × 7 = 42",correct:true,fix:"",explain:"Correct. 6 sevens is 42."},{q:"45 ÷ 5 = 8",correct:false,fix:"45 ÷ 5 = 9",explain:"5 × 9 = 45."},
  {q:"3/4 of 20 is 15",correct:true,fix:"",explain:"Quarter of 20 is 5. Three quarters is 5+5+5=15."},{q:"1/2 of 18 is 8",correct:false,fix:"1/2 of 18 is 9",explain:"Half of 18 is 9."},
  {q:"If 9 × 5 = 45 then 45 ÷ 9 = 5",correct:true,fix:"",explain:"Correct. Multiplication and division are inverse operations."},{q:"If 6 × ? = 48 then ? = 7",correct:false,fix:"If 6 × ? = 48 then ? = 8",explain:"48 ÷ 6 = 8."},
];
const SM_CHALLENGE = [
  {q:"7 × 8 = 54",correct:false,fix:"7 × 8 = 56",explain:"8 sevens: 7,14,21,28,35,42,49,56."},{q:"63 ÷ 7 = 9",correct:true,fix:"",explain:"Correct. 7 × 9 = 63."},
  {q:"72 ÷ 8 = 8",correct:false,fix:"72 ÷ 8 = 9",explain:"8 × 9 = 72."},{q:"0.25 = 1/4",correct:true,fix:"",explain:"Correct. 0.25 is a quarter."},
  {q:"0.75 = 75% = 3/4",correct:true,fix:"",explain:"Correct. 0.75 is three quarters and also 75%."},{q:"3/5 of 40 is 22",correct:false,fix:"3/5 of 40 is 24",explain:"1/5 of 40 is 8. Three fifths is 24."},
  {q:"120 ÷ 10 = 1200",correct:false,fix:"120 ÷ 10 = 12",explain:"Dividing by 10 makes the number 10 times smaller."},{q:"If 4 × ? = 96 then ? = 24",correct:true,fix:"",explain:"96 ÷ 4 = 24."},
];

/* ─── INV tables ─── */
const INV_TABLES = [2,3,4,5,6,8,10];

/* ═══════════════════════════════════════════════════════════
   UTILITY COMPONENTS
═══════════════════════════════════════════════════════════ */

function Btn({ children, onClick, color = C.blue, disabled = false, style = {} }: { children: React.ReactNode; onClick?: () => void; color?: string; disabled?: boolean; style?: React.CSSProperties }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        background: disabled ? C.surface : color,
        color: color === C.yellow || color === C.amber ? "#0d1b2a" : "#fff",
        border: "none", borderRadius: 50, padding: "14px 28px",
        fontFamily: FONT, fontWeight: 400, fontSize: "1.2rem",
        cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.4 : 1,
        transition: "transform .15s", ...style,
      }}
      onMouseEnter={e => { if (!disabled) (e.currentTarget as HTMLButtonElement).style.transform = "scale(1.04)"; }}
      onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.transform = "scale(1)"; }}
    >{children}</button>
  );
}

function MsgBar({ children, color }: { children: React.ReactNode; color?: string }) {
  return (
    <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, padding: "10px 20px", textAlign: "center", fontFamily: "Nunito,sans-serif", fontWeight: 800, fontSize: "1.1rem", color: color || C.text, width: "100%", maxWidth: 680 }}>
      {children}
    </div>
  );
}

function OptBtn({ children, onClick, state }: { children: React.ReactNode; onClick?: () => void; state?: "correct" | "wrong" | "neutral" }) {
  const bg = state === "correct" ? "#4CAF50" : state === "wrong" ? "#e94560" : C.surface;
  return (
    <button
      onClick={onClick}
      style={{
        background: bg,
        border: `2px solid ${state === "correct" ? "#4CAF50" : state === "wrong" ? "#e94560" : C.border}`,
        borderRadius: 18, padding: "18px 24px",
        fontFamily: FONT, fontWeight: 400, fontSize: "1.5rem",
        color: "#fff", cursor: onClick ? "pointer" : "default",
        minWidth: 120, transition: "transform .1s"
      }}
      onMouseEnter={e => { if (onClick) (e.currentTarget as HTMLButtonElement).style.transform = "scale(1.03)"; }}
      onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.transform = "scale(1)"; }}
    >{children}</button>
  );
}

/* ─── STAGE + DIFFICULTY PICKER (shared by new P4-P7 games) ─── */
type Stage = "P4"|"P5"|"P6"|"P7";
type Diff = "support"|"core"|"challenge";
const STAGES: Stage[] = ["P4","P5","P6","P7"];
const DIFFS: Diff[] = ["support","core","challenge"];
const DIFF_COLORS: Record<Diff, string> = { support: C.yellow, core: C.blue, challenge: C.purple };

function StageAndDiffPicker({ stage, setStage, diff, setDiff, color }: { stage: Stage; setStage: (s: Stage) => void; diff: Diff; setDiff: (d: Diff) => void; color: string }) {
  const pill = (active: boolean, bg: string): React.CSSProperties => ({ padding: "5px 12px", borderRadius: 20, border: "none", background: active ? bg : C.surface, color: active ? "#0d1b2a" : C.muted, fontFamily: "Nunito,sans-serif", fontWeight: 900, fontSize: ".82rem", cursor: "pointer" });
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6, width: "100%", maxWidth: 620 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ fontFamily: "Nunito,sans-serif", fontWeight: 800, fontSize: ".78rem", color: C.muted, minWidth: 40 }}>Stage</span>
        {STAGES.map(s => <button key={s} onClick={() => setStage(s)} style={pill(stage === s, color)}>{s}</button>)}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ fontFamily: "Nunito,sans-serif", fontWeight: 800, fontSize: ".78rem", color: C.muted, minWidth: 40 }}>Level</span>
        {DIFFS.map(d => <button key={d} onClick={() => setDiff(d)} style={pill(diff === d, DIFF_COLORS[d])}>{d}</button>)}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   MINI CLOCK SVG
═══════════════════════════════════════════════════════════ */
function MiniClock({ h, m, size = 120 }: { h: number; m: number; size?: number }) {
  const cx = size / 2, cy = size / 2, r = size / 2 - 4;
  const toRad = (a: number) => a * Math.PI / 180;
  const hAngle = ((h % 12) + m / 60) * 30 - 90;
  const mAngle = m * 6 - 90;
  const hx = cx + Math.cos(toRad(hAngle)) * r * 0.5, hy = cy + Math.sin(toRad(hAngle)) * r * 0.5;
  const mx = cx + Math.cos(toRad(mAngle)) * r * 0.75, my = cy + Math.sin(toRad(mAngle)) * r * 0.75;
  const ticks = Array.from({ length: 12 }, (_, i) => {
    const a = i * 30; const ri = i % 3 === 0 ? r - 8 : r - 5; const ro = r - 1;
    return <line key={i} x1={cx + Math.cos(toRad(a - 90)) * ri} y1={cy + Math.sin(toRad(a - 90)) * ri} x2={cx + Math.cos(toRad(a - 90)) * ro} y2={cy + Math.sin(toRad(a - 90)) * ro} stroke={C.border} strokeWidth={i % 3 === 0 ? 3 : 1} />;
  });
  const nums = Array.from({ length: 12 }, (_, i) => {
    const n = i + 1; const a = toRad(n * 30 - 90);
    return <text key={n} x={cx + Math.cos(a) * (r - 18)} y={cy + Math.sin(a) * (r - 18) + 4} textAnchor="middle" fill={C.muted} fontSize={10} fontFamily="Nunito" fontWeight={800}>{n}</text>;
  });
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={cx} cy={cy} r={r} fill={C.bg} stroke={C.border} strokeWidth={3} />
      {ticks}{nums}
      <line x1={cx} y1={cy} x2={hx} y2={hy} stroke="white" strokeWidth={5} strokeLinecap="round" />
      <line x1={cx} y1={cy} x2={mx} y2={my} stroke={C.blue} strokeWidth={3} strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={4} fill={C.blue} />
    </svg>
  );
}

/* ═══════════════════════════════════════════════════════════
   GAME 1 — WORDLE
═══════════════════════════════════════════════════════════ */
const KEYBOARD_ROWS = [["Q","W","E","R","T","Y","U","I","O","P"],["A","S","D","F","G","H","J","K","L"],["ENTER","Z","X","C","V","B","N","M","⌫"]];
const W_MAX = 6;

type TileState = "correct" | "present" | "absent" | "";
interface GuessRow { letters: string[]; states: TileState[] }

function WordleGame() {
  const [secret, setSecret] = useState("");
  const [wordInput, setWordInput] = useState("");
  const [started, setStarted] = useState(false);
  const [rows, setRows] = useState<GuessRow[]>([]);
  const [currentGuess, setCurrentGuess] = useState<string[]>([]);
  const [currentRow, setCurrentRow] = useState(0);
  const [over, setOver] = useState(false);
  const [msg, setMsg] = useState("");
  const [keyStates, setKeyStates] = useState<Record<string, TileState>>({});
  const [won, setWon] = useState(false);

  function startGame() {
    const w = wordInput.trim().toUpperCase().replace(/[^A-Z]/g, "");
    if (w.length < 3 || w.length > 8) { setMsg("Word must be 3–8 letters!"); return; }
    setSecret(w);
    setRows(Array(W_MAX).fill(null).map(() => ({ letters: Array(w.length).fill(""), states: Array(w.length).fill("") as TileState[] })));
    setCurrentGuess([]); setCurrentRow(0); setOver(false); setWon(false); setKeyStates({}); setMsg(""); setStarted(true);
  }

  function processKey(k: string) {
    if (over) return;
    if (k === "⌫" || k === "BACKSPACE") { setCurrentGuess(g => g.slice(0, -1)); return; }
    if (k === "ENTER") { submitGuess(); return; }
    if (/^[A-Z]$/.test(k) && currentGuess.length < secret.length) setCurrentGuess(g => [...g, k]);
  }

  function submitGuess() {
    if (currentGuess.length < secret.length) { setMsg(`Need ${secret.length} letters!`); return; }
    const guess = currentGuess.join("");
    const result = evalGuess(guess);
    const newRows = [...rows];
    newRows[currentRow] = { letters: currentGuess, states: result };
    setRows(newRows);
    const newKeys = { ...keyStates };
    const prio = { correct: 3, present: 2, absent: 1 };
    for (let i = 0; i < secret.length; i++) {
      const l = currentGuess[i], cur = newKeys[l];
      const st = result[i];
      if (st === "correct" || st === "present" || st === "absent") {
        if (!cur || prio[st] > prio[cur]) newKeys[l] = st;
      }
    }
    setKeyStates(newKeys);
    if (result.every(r => r === "correct")) { setOver(true); setWon(true); setMsg("🎉 Well done!"); return; }
    const nr = currentRow + 1;
    if (nr >= W_MAX) { setOver(true); setMsg(`The word was: ${secret}`); return; }
    setCurrentRow(nr); setCurrentGuess([]); setMsg(nr === W_MAX - 1 ? "Last guess!" : "Keep going!");
  }

  function evalGuess(guess: string): TileState[] {
    const res: TileState[] = Array(secret.length).fill("absent");
    const sa = secret.split(""), ga = guess.split(""), used = Array(secret.length).fill(false);
    for (let i = 0; i < secret.length; i++) if (ga[i] === sa[i]) { res[i] = "correct"; used[i] = true; ga[i] = ""; }
    for (let i = 0; i < secret.length; i++) {
      if (res[i] === "correct") continue;
      for (let j = 0; j < secret.length; j++) if (!used[j] && ga[i] === sa[j]) { res[i] = "present"; used[j] = true; break; }
    }
    return res;
  }

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (started && !over) processKey(e.key.toUpperCase()); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [started, over, currentGuess, secret, currentRow]);

  const tileColor = (s: TileState) => s === "correct" ? "#4CAF50" : s === "present" ? "#FFC107" : s === "absent" ? "#607080" : C.surface;
  const keyColor = (k: string) => { const s = keyStates[k]; return s === "correct" ? "#4CAF50" : s === "present" ? "#FFC107" : s === "absent" ? "#3a3a3a" : C.border; };

  if (!started) return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16, padding: 24 }}>
      <h2 style={{ fontFamily: "'Fredoka One',cursive", fontSize: "2rem", color: C.red }}>🔤 Wordle</h2>
      <p style={{ color: C.muted, fontFamily: "Nunito,sans-serif", fontWeight: 700 }}>Teacher: enter the secret word. Class gets 6 guesses!</p>
      <div style={{ background: C.surface, border: `2px solid ${C.border}`, borderRadius: 20, padding: "28px 36px", display: "flex", flexDirection: "column", gap: 14, width: "min(420px,92vw)" }}>
        <input
          type="password" value={wordInput} onChange={e => setWordInput(e.target.value)}
          onKeyDown={e => e.key === "Enter" && startGame()}
          placeholder="Type the secret word…"
          style={{ padding: "12px 16px", borderRadius: 12, border: `2px solid ${C.border}`, background: C.bg, color: C.text, fontFamily: "Nunito,sans-serif", fontWeight: 800, fontSize: "1.1rem", outline: "none" }}
        />
        {msg && <p style={{ color: C.red, fontWeight: 800, fontFamily: "Nunito,sans-serif", margin: 0 }}>{msg}</p>}
        <Btn onClick={startGame} color={C.red}>Start Game →</Btn>
      </div>
    </div>
  );

  const wLen = secret.length;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, padding: "8px 8px 4px", flex: 1 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", maxWidth: 500 }}>
        <span style={{ fontFamily: "'Fredoka One',cursive", fontSize: "1.5rem", color: C.red }}>🔤 Wordle</span>
        <Btn onClick={() => setStarted(false)} color={C.surface} style={{ fontSize: ".85rem", padding: "6px 14px" }}>New Word</Btn>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
        {rows.map((row, ri) => (
          <div key={ri} style={{ display: "flex", gap: 5 }}>
            {Array(wLen).fill(0).map((_, ci) => {
              const letter = ri === currentRow ? (currentGuess[ci] || "") : row.letters[ci];
              const state = ri < currentRow ? row.states[ci] : "";
              return (
                <div key={ci} style={{ width: 52, height: 52, border: `3px solid ${ri === currentRow ? "#aaa" : C.border}`, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.6rem", fontWeight: 900, fontFamily: "Nunito,sans-serif", background: tileColor(state), color: "white", textTransform: "uppercase" }}>
                  {letter}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <MsgBar color={won ? C.green : undefined}>{msg || (currentGuess.length < wLen ? `${wLen - currentGuess.length} more letter${wLen - currentGuess.length !== 1 ? "s" : ""} needed` : "Press ENTER to check!")}</MsgBar>
      {!over && (
        <div style={{ display: "flex", flexDirection: "column", gap: 5, alignItems: "center" }}>
          {KEYBOARD_ROWS.map((row, ri) => (
            <div key={ri} style={{ display: "flex", gap: 4 }}>
              {row.map(k => (
                <button key={k} onClick={() => processKey(k)} style={{ height: 44, minWidth: k.length > 1 ? 52 : 34, padding: "0 4px", borderRadius: 7, border: "none", background: keyColor(k), color: "white", fontFamily: "Nunito,sans-serif", fontSize: ".9rem", fontWeight: 800, cursor: "pointer", textTransform: "uppercase" }}>
                  {k}
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   GAME 2 — COUNTRY GUESSER
═══════════════════════════════════════════════════════════ */
const COUNTRY_GUESSER_LIST = [
  { name: "United Kingdom",   lat: 55.4,  lng: -3.4  },
  { name: "France",           lat: 46.2,  lng:  2.2  },
  { name: "Germany",          lat: 51.2,  lng: 10.4  },
  { name: "Spain",            lat: 40.5,  lng: -3.7  },
  { name: "Italy",            lat: 41.9,  lng: 12.6  },
  { name: "Portugal",         lat: 39.4,  lng: -8.2  },
  { name: "Netherlands",      lat: 52.1,  lng:  5.3  },
  { name: "Belgium",          lat: 50.5,  lng:  4.5  },
  { name: "Sweden",           lat: 60.1,  lng: 18.6  },
  { name: "Norway",           lat: 60.5,  lng:  8.5  },
  { name: "Denmark",          lat: 56.3,  lng:  9.5  },
  { name: "Finland",          lat: 64.0,  lng: 26.0  },
  { name: "Poland",           lat: 51.9,  lng: 19.1  },
  { name: "Greece",           lat: 39.1,  lng: 21.8  },
  { name: "Switzerland",      lat: 46.8,  lng:  8.2  },
  { name: "Austria",          lat: 47.5,  lng: 14.6  },
  { name: "Ireland",          lat: 53.4,  lng: -8.2  },
  { name: "Russia",           lat: 61.5,  lng: 105.3 },
  { name: "Ukraine",          lat: 48.4,  lng: 31.2  },
  { name: "Turkey",           lat: 38.9,  lng: 35.2  },
  { name: "United States",    lat: 37.1,  lng: -95.7 },
  { name: "Canada",           lat: 56.1,  lng: -106.3},
  { name: "Mexico",           lat: 23.6,  lng: -102.6},
  { name: "Brazil",           lat: -14.2, lng: -51.9 },
  { name: "Argentina",        lat: -38.4, lng: -63.6 },
  { name: "Colombia",         lat:  4.6,  lng: -74.3 },
  { name: "Chile",            lat: -35.7, lng: -71.5 },
  { name: "Peru",             lat: -9.2,  lng: -75.0 },
  { name: "Venezuela",        lat:  6.4,  lng: -66.6 },
  { name: "China",            lat: 35.9,  lng: 104.2 },
  { name: "Japan",            lat: 36.2,  lng: 138.3 },
  { name: "India",            lat: 20.6,  lng: 79.1  },
  { name: "South Korea",      lat: 35.9,  lng: 127.8 },
  { name: "Indonesia",        lat: -0.8,  lng: 113.9 },
  { name: "Pakistan",         lat: 30.4,  lng: 69.3  },
  { name: "Bangladesh",       lat: 23.7,  lng: 90.4  },
  { name: "Vietnam",          lat: 14.1,  lng: 108.3 },
  { name: "Thailand",         lat: 15.9,  lng: 100.9 },
  { name: "Philippines",      lat: 12.9,  lng: 121.8 },
  { name: "Saudi Arabia",     lat: 23.9,  lng: 45.1  },
  { name: "Egypt",            lat: 26.8,  lng: 30.8  },
  { name: "Nigeria",          lat:  9.1,  lng:  8.7  },
  { name: "South Africa",     lat: -30.6, lng: 22.9  },
  { name: "Kenya",            lat:  0.0,  lng: 37.9  },
  { name: "Ethiopia",         lat:  9.1,  lng: 40.5  },
  { name: "Ghana",            lat:  7.9,  lng: -1.0  },
  { name: "Morocco",          lat: 31.8,  lng: -7.1  },
  { name: "Tanzania",         lat: -6.4,  lng: 34.9  },
  { name: "Australia",        lat: -25.3, lng: 133.8 },
  { name: "New Zealand",      lat: -40.9, lng: 174.9 },
];

function haversine(lat1: number, lng1: number, lat2: number, lng2: number) {
  const R = 6371, dLat = (lat2 - lat1) * Math.PI / 180, dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
function bearingEmoji(lat1: number, lng1: number, lat2: number, lng2: number) {
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const x = Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng);
  const y = Math.cos(lat1 * Math.PI / 180) * Math.sin(lat2 * Math.PI / 180) - Math.sin(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.cos(dLng);
  const b = (Math.atan2(x, y) * 180 / Math.PI + 360) % 360;
  const dirs = ["⬆️","↗️","➡️","↘️","⬇️","↙️","⬅️","↖️"];
  return dirs[Math.round(b / 45) % 8];
}
function heatColor(dist: number) {
  const t = Math.max(0, Math.min(1, 1 - dist / 20000));
  const hue = t < 0.5 ? 210 - (210 - 55) * (t / 0.5) : 55 - 55 * ((t - 0.5) / 0.5);
  return `hsl(${hue}, 95%, 55%)`;
}
function project(lat: number, lng: number, w = 800, h = 400) {
  return { x: (lng + 180) / 360 * w, y: (90 - lat) / 180 * h };
}

interface Guess { name: string; dist: number; dir: string; correct: boolean }

function CountryGuesserGame() {
  const [secret, setSecret] = useState<typeof COUNTRY_GUESSER_LIST[0] | null>(null);
  const [guesses, setGuesses] = useState<Guess[]>([]);
  const [input, setInput] = useState("");
  const [ac, setAc] = useState<string[]>([]);
  const [over, setOver] = useState(false);
  const [msg, setMsg] = useState("");
  const MAX = 6;

  function newGame() {
    setSecret(COUNTRY_GUESSER_LIST[Math.floor(Math.random() * COUNTRY_GUESSER_LIST.length)]);
    setGuesses([]); setInput(""); setAc([]); setOver(false); setMsg("");
  }

  useEffect(() => { newGame(); }, []);

  function onInput(v: string) {
    setInput(v);
    if (v.length < 1) { setAc([]); return; }
    setAc(COUNTRY_GUESSER_LIST.map(c => c.name).filter(n => n.toLowerCase().startsWith(v.toLowerCase())).slice(0, 6));
  }

  function submitGuess(name: string) {
    if (!secret || over || guesses.length >= MAX) return;
    const country = COUNTRY_GUESSER_LIST.find(c => c.name.toLowerCase() === name.toLowerCase());
    if (!country) { setMsg("Country not found — try again!"); return; }
    if (guesses.some(g => g.name === country.name)) { setMsg("Already guessed!"); setInput(""); setAc([]); return; }
    const dist = Math.round(haversine(secret.lat, secret.lng, country.lat, country.lng));
    const correct = country.name === secret.name;
    const dir = correct ? "🎯" : bearingEmoji(country.lat, country.lng, secret.lat, secret.lng);
    const newGuesses = [...guesses, { name: country.name, dist, dir, correct }];
    setGuesses(newGuesses); setInput(""); setAc([]);
    if (correct) { setOver(true); setMsg(`🎉 Yes! The answer was ${secret.name}!`); }
    else if (newGuesses.length >= MAX) { setOver(true); setMsg(`The answer was ${secret.name}`); }
    else setMsg("");
  }

  const W = 800, H = 400;

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, padding: "10px 12px", flex: 1 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", maxWidth: 900 }}>
        <span style={{ fontFamily: "'Fredoka One',cursive", fontSize: "1.5rem", color: C.blue }}>🌍 Country Guesser</span>
        <Btn onClick={newGame} color={C.surface} style={{ fontSize: ".85rem", padding: "6px 14px" }}>New Game</Btn>
      </div>

      <div style={{ display: "flex", gap: 8, width: "100%", maxWidth: 900, position: "relative" }}>
        <input value={input} onChange={e => onInput(e.target.value)} onKeyDown={e => e.key === "Enter" && submitGuess(input)} disabled={over || guesses.length >= MAX}
          placeholder="Type a country name…"
          style={{ flex: 1, padding: "10px 14px", borderRadius: 11, border: `3px solid ${C.border}`, background: C.surface, color: C.text, fontFamily: "Nunito,sans-serif", fontWeight: 800, fontSize: "1rem", outline: "none" }} />
        <Btn onClick={() => submitGuess(input)} disabled={over || guesses.length >= MAX} color={C.blue}>Guess</Btn>
        {ac.length > 0 && (
          <div style={{ position: "absolute", top: "100%", left: 0, right: 90, background: C.surface, border: `2px solid ${C.blue}`, borderRadius: "0 0 12px 12px", zIndex: 50 }}>
            {ac.map(n => <div key={n} onClick={() => { setInput(n); setAc([]); }} style={{ padding: "8px 14px", cursor: "pointer", fontFamily: "Nunito,sans-serif", fontWeight: 700 }} onMouseEnter={e => (e.currentTarget.style.background = C.border)} onMouseLeave={e => (e.currentTarget.style.background = "")}>{n}</div>)}
          </div>
        )}
      </div>

      <div style={{ display: "flex", gap: 12, width: "100%", maxWidth: 900, flex: 1, minHeight: 0 }}>
        <div style={{ flex: 1.4, background: C.surface, border: `2px solid ${C.border}`, borderRadius: 18, overflow: "hidden", position: "relative" }}>
          <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "100%" }}>
            <rect width={W} height={H} fill="#0a1828" />
            <ellipse cx={W/2} cy={H/2} rx={W*0.45} ry={H*0.42} fill="#1a3a5c" opacity={0.5} />
            {COUNTRY_GUESSER_LIST.map(c => {
              const p = project(c.lat, c.lng, W, H);
              const isGuess = guesses.find(g => g.name === c.name);
              const isSecret = over && secret?.name === c.name;
              return <circle key={c.name} cx={p.x} cy={p.y} r={isGuess ? 6 : 3} fill={isSecret ? C.green : isGuess ? (isGuess.correct ? C.green : heatColor(isGuess.dist)) : "#2e4a6b"} opacity={isGuess || isSecret ? 1 : 0.6} />;
            })}
            {guesses.map((g, i) => {
              const c = COUNTRY_GUESSER_LIST.find(x => x.name === g.name);
              if (!c) return null;
              const p = project(c.lat, c.lng, W, H);
              return <circle key={i} cx={p.x} cy={p.y} r={6 + i * 1.5} fill={heatColor(g.dist)} opacity={0.3} />;
            })}
          </svg>
        </div>

        <div style={{ width: 260, display: "flex", flexDirection: "column", gap: 6, overflowY: "auto" }}>
          {guesses.length === 0 && <p style={{ color: C.muted, fontFamily: "Nunito,sans-serif", fontWeight: 700, textAlign: "center", marginTop: 16 }}>Your guesses will appear here.</p>}
          {guesses.map((g, i) => (
            <div key={i} style={{ background: g.correct ? "rgba(82,183,136,.15)" : C.surface, border: `2px solid ${g.correct ? C.green : C.border}`, borderRadius: 12, padding: "8px 12px", animation: "slideIn .3s ease" }}>
              <div style={{ fontFamily: "Nunito,sans-serif", fontWeight: 900, fontSize: "1rem", color: g.correct ? C.green : C.text }}>{g.name}</div>
              {!g.correct && <div style={{ fontFamily: "Nunito,sans-serif", fontWeight: 700, fontSize: ".8rem", color: C.muted }}>{g.dist.toLocaleString()} km away {g.dir}</div>}
              {!g.correct && (
                <div style={{ marginTop: 4 }}>
                  <div style={{ height: 8, borderRadius: 4, background: C.bg, overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${Math.max(2, Math.min(100, 100 - g.dist / 200))}%`, background: heatColor(g.dist), borderRadius: 4, transition: "width .6s ease" }} />
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <MsgBar color={over ? (guesses.some(g => g.correct) ? C.green : C.red) : undefined}>
        {msg || `${MAX - guesses.length} guess${MAX - guesses.length !== 1 ? "es" : ""} remaining — type a country name!`}
      </MsgBar>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   GAME 3 — SENTENCE FIX
═══════════════════════════════════════════════════════════ */
/* ═══════════════════════════════════════════════════════════
   GAME 3 — SENTENCE FIX
═══════════════════════════════════════════════════════════ */
const CATEGORIES = ["All", "Capitals", "Full Stops", "Question Marks", "Speech Marks", "Run-ons", "Fragments", "Commas", "Tense & Verbs", "Subject-Verb", "Conjunctions", "Adverbs", "Adjectives", "Transition"];

function SentenceFixer() {
  const [cat, setCat] = useState("All");
  const [sIdx, setSIdx] = useState(0);
  const [fixedIndices, setFixedIndices] = useState<number[]>([]);
  const [popup, setPopup] = useState<{ x: number; y: number; errIdx: number; opts: string[] } | null>(null);
  const [msg, setMsg] = useState("Tap the red words to fix the sentence!");

  const filtered = cat === "All" ? SENTENCES : SENTENCES.filter(s => s.tags.some(t => t.toLowerCase() === cat.toLowerCase().replace(" & ", " ").replace("-", " ")));
  const s = filtered[sIdx % filtered.length] || SENTENCES[0];
  const errors = s.errors;
  const isDone = fixedIndices.length === errors.length;

  const nextSentence = () => {
    setSIdx(prev => prev + 1);
    setFixedIndices([]);
    setPopup(null);
    setMsg("Tap the red words to fix the sentence!");
  };

  const pickOption = (opt: string, errIdx: number) => {
    if (opt === errors[errIdx].fix) {
      setFixedIndices([...fixedIndices, errIdx]);
      setMsg(`✅ Correct! ${errors[errIdx].explain}`);
    } else {
      setMsg("❌ Not quite, try again!");
    }
    setPopup(null);
  };

  const renderSentence = () => {
    const raw = s.broken;
    const display = raw.charAt(0).toUpperCase() + raw.slice(1);
    const parts: React.ReactNode[] = [];
    let lastIdx = 0;

    const sortedErrors = [...errors].map((e, i) => ({ ...e, originalIdx: i }))
      .sort((a, b) => raw.indexOf(a.wrong) - raw.indexOf(b.wrong));

    sortedErrors.forEach((err) => {
      const start = raw.indexOf(err.wrong, lastIdx);
      if (start === -1) return;

      parts.push(display.substring(lastIdx, start));

      const isFixed = fixedIndices.includes(err.originalIdx);
      parts.push(
        <span
          key={err.originalIdx}
          onClick={(e) => {
            if (isFixed) return;
            const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
            setPopup({ 
              x: rect.left, 
              y: rect.bottom + window.scrollY, 
              errIdx: err.originalIdx,
              opts: [...err.options].sort(() => Math.random() - 0.5)
            });
          }}
          style={{
            color: isFixed ? C.green : C.red,
            textDecoration: isFixed ? "none" : "underline wavy",
            cursor: isFixed ? "default" : "pointer",
            fontWeight: 800,
            padding: "0 2px",
            background: isFixed ? "transparent" : "rgba(233, 69, 96, 0.1)",
            borderRadius: 4,
            transition: "all .2s"
          }}
        >
          {isFixed ? err.fix : err.wrong}
        </span>
      );
      lastIdx = start + err.wrong.length;
    });

    parts.push(display.substring(lastIdx));
    return parts;
  };

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 24, width: "100%", maxWidth: 900 }}>
      {/* Category Filters */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center", marginBottom: 8 }}>
        {CATEGORIES.map(c => (
          <button
            key={c}
            onClick={() => { setCat(c); setSIdx(0); setFixedIndices([]); setPopup(null); }}
            style={{
              padding: "6px 14px", borderRadius: 20, border: "none",
              background: cat === c ? C.purple : C.surface,
              color: cat === c ? "#fff" : C.muted,
              fontFamily: "Nunito", fontWeight: 800, fontSize: "0.9rem", cursor: "pointer",
              transition: "all .2s"
            }}
          >{c}</button>
        ))}
      </div>

      <div style={{ background: C.surface, border: `3px solid ${C.border}`, borderRadius: 24, padding: "40px 32px", width: "100%", position: "relative", boxShadow: "0 12px 0 rgba(0,0,0,0.2)" }}>
        <div style={{ fontFamily: FONT, fontSize: "2.8rem", color: "#fff", lineHeight: 1.4, textAlign: "center", marginBottom: 24 }}>
          {renderSentence()}
        </div>
        
        {isDone && (
          <div style={{ marginTop: 20, padding: 16, background: "rgba(82, 183, 136, 0.1)", borderRadius: 12, border: `2px dashed ${C.green}`, color: C.green, fontFamily: "Nunito", fontWeight: 800, textAlign: "center", fontSize: "1.2rem" }}>
            🎉 Sentence Fixed! Excellent work.
          </div>
        )}
      </div>

      <MsgBar color={msg.startsWith("✅") ? C.green : msg.startsWith("❌") ? C.red : undefined}>
        {msg}
      </MsgBar>

      <div style={{ display: "flex", gap: 16 }}>
        <Btn onClick={nextSentence} color={C.blue} style={{ fontSize: "1.5rem", padding: "18px 36px" }}>
          {isDone ? "Next Sentence" : "Skip"} ➜
        </Btn>
      </div>

      {popup && (
        <div 
          onClick={() => setPopup(null)}
          style={{ position: "fixed", inset: 0, zIndex: 300 }}
        >
          <div 
            onClick={e => e.stopPropagation()} 
            style={{ 
              position: "absolute", top: popup.y + 10, left: Math.min(popup.x, window.innerWidth - 300), 
              background: C.surface, border: `3px solid ${C.purple}`, borderRadius: 16, padding: "16px", 
              zIndex: 400, minWidth: 220, boxShadow: "0 12px 32px rgba(0,0,0,0.5)" 
            }}
          >
            <div style={{ fontFamily: FONT, fontSize: "1rem", color: C.purple, marginBottom: 12, textAlign: "center" }}>Choose the correct fix:</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {popup.opts.map((opt, i) => (
                <button 
                  key={i} 
                  onClick={() => pickOption(opt, popup.errIdx)} 
                  style={{ 
                    padding: "12px", background: C.bg, border: `2px solid ${C.border}`, borderRadius: 12, 
                    color: "white", fontFamily: "Nunito", fontSize: "1.2rem", fontWeight: 800, cursor: "pointer", textAlign: "left",
                    transition: "all .1s"
                  }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = C.purple; e.currentTarget.style.background = C.surface; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = C.border; e.currentTarget.style.background = C.bg; }}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   GAME 4 — FACTOR HUNTER
═══════════════════════════════════════════════════════════ */
const TAG_COLORS: Record<string, string> = { mult: C.blue, factor: C.amber, elim: C.red, inverse: C.green, discuss: C.purple };

function FactorHunterGame() {
  const [pIdx, setPIdx] = useState(0);
  const [clueIdx, setClueIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const puzzle = FH_PUZZLES[pIdx];

  function nextPuzzle() {
    const ni = (pIdx + 1) % FH_PUZZLES.length;
    setPIdx(ni); setClueIdx(0); setRevealed(false); setSelected(null);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, padding: "10px 12px", flex: 1 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", maxWidth: 680 }}>
        <span style={{ fontFamily: "'Fredoka One',cursive", fontSize: "1.5rem", color: C.amber }}>🔍 Factor Hunter</span>
        <span style={{ fontFamily: "Nunito,sans-serif", fontWeight: 800, fontSize: ".9rem", color: C.muted }}>Puzzle {pIdx + 1} of {FH_PUZZLES.length}</span>
      </div>

      <div style={{ background: C.surface, border: `3px solid ${C.amber}`, borderRadius: 18, padding: "16px 24px", width: "100%", maxWidth: 680, textAlign: "center" }}>
        <div style={{ fontFamily: "Nunito,sans-serif", fontWeight: 900, fontSize: ".8rem", color: C.amber, letterSpacing: 2, textTransform: "uppercase", marginBottom: 8 }}>🔢 Mystery Number</div>
        <div style={{ fontFamily: "'Fredoka One',cursive", fontSize: revealed ? "5rem" : "4rem", color: revealed ? C.amber : "#2e4a6b", lineHeight: 1, letterSpacing: revealed ? 0 : 8 }}>
          {revealed ? puzzle.answer : "? ? ?"}
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 8, width: "100%", maxWidth: 680 }}>
        {puzzle.clues.slice(0, clueIdx).map((c, i) => (
          <div key={i} style={{ background: C.surface, border: `2px solid ${TAG_COLORS[c.tag] || C.border}`, borderRadius: 12, padding: "12px 16px", display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ fontSize: "1.3rem" }}>{c.tag === "mult" ? "✖️" : c.tag === "factor" ? "🔑" : c.tag === "elim" ? "❌" : c.tag === "inverse" ? "🔄" : "🤔"}</span>
            <span style={{ fontFamily: "Nunito,sans-serif", fontWeight: 800, fontSize: "1.05rem", color: C.text, flex: 1 }}>{c.t}</span>
            <span style={{ background: `${TAG_COLORS[c.tag]}22`, color: TAG_COLORS[c.tag], border: `1px solid ${TAG_COLORS[c.tag]}`, borderRadius: 20, padding: "3px 9px", fontSize: ".7rem", fontWeight: 900 }}>{c.tag}</span>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center" }}>
        {puzzle.choices.map(ch => (
          <OptBtn key={ch} onClick={() => setSelected(ch)} state={selected === ch ? (ch === puzzle.answer ? "correct" : "wrong") : "neutral"}>{ch}</OptBtn>
        ))}
      </div>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
        <Btn onClick={() => setClueIdx(Math.min(clueIdx + 1, puzzle.clues.length))} color={C.amber} disabled={clueIdx >= puzzle.clues.length}>💡 Next Clue</Btn>
        <Btn onClick={() => setRevealed(true)} color={C.surface}>👁 Reveal Answer</Btn>
        <Btn onClick={nextPuzzle} color={C.surface}>Next Puzzle ➜</Btn>
      </div>
      <MsgBar>{clueIdx === 0 ? "Reveal clues one at a time — can you guess the mystery number?" : revealed ? `The answer is ${puzzle.answer}!` : `${puzzle.clues.length - clueIdx} clue${puzzle.clues.length - clueIdx !== 1 ? "s" : ""} remaining`}</MsgBar>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   GAME 5 — INVERSE IT
═══════════════════════════════════════════════════════════ */
function InverseItGame() {
  const [score, setScore] = useState(0); const [streak, setStreak] = useState(0);
  const [q, setQ] = useState<{ text: string; ans: number; opts: number[] } | null>(null);
  const [msg, setMsg] = useState(""); const [picked, setPicked] = useState<Record<number, "correct" | "wrong">>({});

  function gen() {
    const t = INV_TABLES[Math.floor(Math.random() * INV_TABLES.length)];
    const b = Math.floor(Math.random() * 10) + 1;
    const prod = t * b;
    const isDivision = Math.random() < 0.5;
    const text = isDivision ? `${prod} ÷ ${t} = ?` : `${t} × ? = ${prod}`;
    const ans = b;
    const wrong = new Set<number>([ans]);
    const opts = [ans];
    while (opts.length < 4) { const w = Math.max(1, ans + (Math.random() < 0.5 ? 1 : -1) * (Math.floor(Math.random() * 4) + 1)); if (!wrong.has(w)) { wrong.add(w); opts.push(w); } }
    opts.sort(() => Math.random() - .5);
    setQ({ text, ans, opts }); setPicked({}); setMsg("");
  }

  useEffect(() => { gen(); }, []);

  function pick(val: number) {
    if (!q || Object.keys(picked).length > 0) return;
    if (val === q.ans) { setPicked({ [val]: "correct" }); setScore(s => s + 1); setStreak(s => s + 1); setMsg("✅ Correct!"); }
    else { setPicked({ [val]: "wrong", [q.ans]: "correct" }); setStreak(0); setMsg("❌ Not quite!"); }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14, padding: "16px 12px", flex: 1 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", maxWidth: 560 }}>
        <span style={{ fontFamily: "'Fredoka One',cursive", fontSize: "1.5rem", color: C.purple }}>⚡ Inverse It</span>
        <div style={{ display: "flex", gap: 10 }}>
          <span style={{ fontFamily: "Nunito,sans-serif", fontWeight: 800, fontSize: ".9rem", color: C.muted, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 20, padding: "4px 12px" }}>Score: {score}</span>
          <span style={{ fontFamily: "Nunito,sans-serif", fontWeight: 800, fontSize: ".9rem", color: C.amber, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 20, padding: "4px 12px" }}>Streak: {streak}</span>
        </div>
      </div>
      <div style={{ background: C.surface, border: `3px solid ${C.purple}`, borderRadius: 18, padding: "28px 40px", textAlign: "center", width: "100%", maxWidth: 560 }}>
        <p style={{ fontFamily: "'Fredoka One',cursive", fontSize: "3.5rem", color: C.purple, margin: 0 }}>{q?.text}</p>
      </div>
      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", justifyContent: "center" }}>
        {q?.opts.map(o => <OptBtn key={o} onClick={() => pick(o)} state={picked[o]}>{o}</OptBtn>)}
      </div>
      <MsgBar color={msg.startsWith("✅") ? C.green : msg.startsWith("❌") ? C.red : undefined}>{msg || "Work it out then tap your answer!"}</MsgBar>
      <Btn onClick={gen} color={C.purple}>Next Question ➜</Btn>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   GAME 6 — FRACTION OF A NUMBER
═══════════════════════════════════════════════════════════ */
function FractionOfNumberGame() {
  const [mode, setMode] = useState<"support"|"core"|"challenge">("core");
  const [score, setScore] = useState(0); const [streak, setStreak] = useState(0);
  const [q, setQ] = useState<typeof FN_CORE[0] | null>(null);
  const [msg, setMsg] = useState(""); const [opts, setOpts] = useState<number[]>([]);
  const [picked, setPicked] = useState<Record<number, "correct"|"wrong">>({});

  function gen(m = mode) {
    const pool = m === "support" ? FN_SUPPORT : m === "challenge" ? FN_CHALLENGE : FN_CORE;
    const item = pool[Math.floor(Math.random() * pool.length)];
    const wrong = new Set<number>([item.ans]);
    const o = [item.ans];
    while (o.length < 3) { const w = Math.max(1, item.ans + (Math.random() < .5 ? 1 : -1) * (Math.floor(Math.random() * 4) + 1)); if (!wrong.has(w)) { wrong.add(w); o.push(w); } }
    setQ(item); setOpts(o.sort(() => Math.random() - .5)); setPicked({}); setMsg("");
  }

  useEffect(() => { gen(); }, []);

  function setModeAndGen(m: "support"|"core"|"challenge") { setMode(m); gen(m); }

  function pick(val: number) {
    if (!q || Object.keys(picked).length > 0) return;
    if (val === q.ans) { setPicked({ [val]: "correct" }); setScore(s => s + 1); setStreak(s => s + 1); setMsg(`✅ Correct! ${q.num > 1 ? `Divide ${q.of} by ${q.den} = ${q.of/q.den}, × ${q.num} = ${q.ans}` : `${q.of} ÷ ${q.den} = ${q.ans}`}`); }
    else { setPicked({ [val]: "wrong", [q.ans]: "correct" }); setStreak(0); setMsg(`❌ The answer is ${q.ans}.`); }
  }

  const modeColors: Record<string, string> = { support: C.yellow, core: C.blue, challenge: C.purple };

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14, padding: "16px 12px", flex: 1 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", maxWidth: 560 }}>
        <span style={{ fontFamily: "'Fredoka One',cursive", fontSize: "1.5rem", color: C.green }}>🍕 Fraction of a Number</span>
        <div style={{ display: "flex", gap: 8 }}>
          {(["support","core","challenge"] as const).map(m => (
            <button key={m} onClick={() => setModeAndGen(m)} style={{ padding: "5px 12px", borderRadius: 20, border: "none", background: mode === m ? modeColors[m] : C.surface, color: mode === m ? "#0d1b2a" : C.muted, fontFamily: "Nunito,sans-serif", fontWeight: 900, fontSize: ".82rem", cursor: "pointer" }}>{m}</button>
          ))}
        </div>
      </div>
      <div style={{ background: C.surface, border: `3px solid ${C.green}`, borderRadius: 18, padding: "28px 40px", textAlign: "center", width: "100%", maxWidth: 560 }}>
        <p style={{ fontFamily: "'Fredoka One',cursive", fontSize: "3rem", color: C.green, margin: 0 }}>Find {q?.frac} of {q?.of}</p>
        {mode === "support" && q && (
          <p style={{ fontFamily: "Nunito,sans-serif", fontWeight: 700, color: C.muted, fontSize: ".9rem", marginTop: 8 }}>Hint: divide {q.of} into {q.den} equal groups</p>
        )}
      </div>
      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", justifyContent: "center" }}>
        {opts.map(o => <OptBtn key={o} onClick={() => pick(o)} state={picked[o]}>{o}</OptBtn>)}
      </div>
      <MsgBar color={msg.startsWith("✅") ? C.green : msg.startsWith("❌") ? C.red : undefined}>{msg || "Work it out then tap your answer!"}</MsgBar>
      <div style={{ display: "flex", gap: 10 }}>
        <span style={{ fontFamily: "Nunito,sans-serif", fontWeight: 800, fontSize: ".9rem", color: C.muted, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 20, padding: "4px 12px" }}>Score: {score}</span>
        <Btn onClick={() => gen()} color={C.green}>Next ➜</Btn>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   GAME 7 — SPOT THE MISTAKE
═══════════════════════════════════════════════════════════ */
function SpotMistakeGame() {
  const [mode, setMode] = useState<"support"|"core"|"challenge">("core");
  const [score, setScore] = useState(0); const [wrong, setWrong] = useState(0);
  const [q, setQ] = useState<typeof SM_CORE[0] | null>(null);
  const [msg, setMsg] = useState(""); const [answered, setAnswered] = useState(false);
  const [revealFix, setRevealFix] = useState(false);

  function gen(m = mode) {
    const pool = m === "support" ? SM_SUPPORT : m === "challenge" ? SM_CHALLENGE : SM_CORE;
    setQ(pool[Math.floor(Math.random() * pool.length)]); setMsg(""); setAnswered(false); setRevealFix(false);
  }
  useEffect(() => { gen(); }, []);

  function pick(isCorrect: boolean) {
    if (!q || answered) return;
    setAnswered(true);
    if (isCorrect === q.correct) { setScore(s => s + 1); setMsg(`✅ ${q.explain}`); }
    else { setWrong(s => s + 1); setMsg(`❌ ${q.explain}`); }
  }

  function setModeAndGen(m: "support"|"core"|"challenge") { setMode(m); gen(m); }
  const modeColors: Record<string, string> = { support: C.yellow, core: C.blue, challenge: C.purple };

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14, padding: "16px 12px", flex: 1 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", maxWidth: 620 }}>
        <span style={{ fontFamily: "'Fredoka One',cursive", fontSize: "1.5rem", color: C.orange }}>🔎 Spot the Mistake</span>
        <div style={{ display: "flex", gap: 8 }}>
          {(["support","core","challenge"] as const).map(m => (
            <button key={m} onClick={() => setModeAndGen(m)} style={{ padding: "5px 12px", borderRadius: 20, border: "none", background: mode === m ? modeColors[m] : C.surface, color: mode === m ? "#0d1b2a" : C.muted, fontFamily: "Nunito,sans-serif", fontWeight: 900, fontSize: ".82rem", cursor: "pointer" }}>{m}</button>
          ))}
        </div>
      </div>
      <div style={{ background: C.surface, border: `3px solid ${C.orange}`, borderRadius: 18, padding: "28px 40px", textAlign: "center", width: "100%", maxWidth: 620 }}>
        <p style={{ fontFamily: "'Fredoka One',cursive", fontSize: "2.8rem", color: C.orange, margin: 0 }}>{q?.q}</p>
        <p style={{ fontFamily: "Nunito,sans-serif", fontWeight: 700, color: C.muted, marginTop: 8 }}>Is this calculation correct or wrong?</p>
      </div>
      <div style={{ display: "flex", gap: 20 }}>
        <OptBtn onClick={() => pick(true)} state={answered ? (q?.correct ? "correct" : "wrong") : "neutral"}>✅ Correct</OptBtn>
        <OptBtn onClick={() => pick(false)} state={answered ? (!q?.correct ? "correct" : "wrong") : "neutral"}>❌ Wrong</OptBtn>
      </div>
      {answered && !q?.correct && q?.fix && (
        <div style={{ background: `${C.green}15`, border: `2px solid ${C.green}`, borderRadius: 12, padding: "10px 20px", fontFamily: "Nunito,sans-serif", fontWeight: 800, color: C.green }}>Fix: {q.fix}</div>
      )}
      <MsgBar color={msg.startsWith("✅") ? C.green : msg.startsWith("❌") ? C.red : undefined}>{msg || "Is this right or wrong?"}</MsgBar>
      <div style={{ display: "flex", gap: 10 }}>
        <span style={{ fontFamily: "Nunito,sans-serif", fontWeight: 800, fontSize: ".9rem", color: C.muted, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 20, padding: "4px 12px" }}>✅ {score} ❌ {wrong}</span>
        <Btn onClick={() => gen()} color={C.orange}>Next ➜</Btn>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   GAME 8 — TIME TRAP (read the clock MCQ)
═══════════════════════════════════════════════════════════ */
const TT_Q_LIST = [
  {h:3,m:0,opts:["3 o'clock","4 o'clock","half past 3","quarter past 3"],ans:"3 o'clock",explain:"Hour hand on 3, minute hand on 12 = 3 o'clock."},
  {h:7,m:30,opts:["half past 7","half past 6","7 o'clock","half past 8"],ans:"half past 7",explain:"Minute hand on 6 = half past. Hour hand between 7 and 8."},
  {h:1,m:15,opts:["quarter past 1","quarter to 1","quarter past 12","1 o'clock"],ans:"quarter past 1",explain:"Minute hand on 3 = quarter past. Hour hand just past 1."},
  {h:5,m:45,opts:["quarter to 6","quarter past 5","quarter to 5","5 o'clock"],ans:"quarter to 6",explain:"Minute hand on 9 = quarter to. Hour hand nearly at 6."},
  {h:2,m:20,opts:["20 past 2","20 to 2","20 past 3","20 to 3"],ans:"20 past 2",explain:"Minute hand on 4 = 20 past. Hour hand just past 2."},
  {h:9,m:5,opts:["5 past 9","5 to 9","5 past 10","9 o'clock"],ans:"5 past 9",explain:"Minute hand on 1 = 5 past. Hour hand just past 9."},
  {h:11,m:30,opts:["half past 11","half past 10","11 o'clock","half past 12"],ans:"half past 11",explain:"Minute hand on 6 = half past. Hour hand between 11 and 12."},
  {h:4,m:10,opts:["10 past 4","10 to 4","10 past 5","10 to 5"],ans:"10 past 4",explain:"Minute hand on 2 = 10 past. Hour hand just past 4."},
  {h:6,m:25,opts:["25 past 6","25 to 6","25 past 7","6 o'clock"],ans:"25 past 6",explain:"Minute hand on 5 = 25 past. Hour hand just past 6."},
  {h:8,m:40,opts:["20 to 9","20 past 8","20 to 8","8 o'clock"],ans:"20 to 9",explain:"Minute hand on 8 = 20 to. Hour hand between 8 and 9 = 20 to 9."},
  {h:12,m:0,opts:["12 o'clock","1 o'clock","half past 12","11 o'clock"],ans:"12 o'clock",explain:"Both hands on 12 = 12 o'clock."},
  {h:3,m:45,opts:["quarter to 4","quarter past 3","3 o'clock","quarter to 3"],ans:"quarter to 4",explain:"Minute hand on 9 = quarter to. Hour hand nearly at 4."},
];

function TimeReadGame() {
  const [idx, setIdx] = useState(0); const [picked, setPicked] = useState<Record<string, "correct"|"wrong">>({});
  const [score, setScore] = useState(0); const [msg, setMsg] = useState("");
  const q = TT_Q_LIST[idx];

  function pick(opt: string) {
    if (Object.keys(picked).length > 0) return;
    if (opt === q.ans) { setPicked({ [opt]: "correct" }); setScore(s => s + 1); setMsg(`✅ ${q.explain}`); }
    else { setPicked({ [opt]: "wrong", [q.ans]: "correct" }); setMsg(`❌ ${q.explain}`); }
  }

  function next() {
    setIdx(i => (i + 1) % TT_Q_LIST.length); setPicked({}); setMsg("");
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14, padding: "16px 12px", flex: 1 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", maxWidth: 560 }}>
        <span style={{ fontFamily: "'Fredoka One',cursive", fontSize: "1.5rem", color: C.red }}>⏰ Time Trap</span>
        <span style={{ fontFamily: "Nunito,sans-serif", fontWeight: 800, fontSize: ".9rem", color: C.muted }}>Score: {score} / {idx}</span>
      </div>
      <MiniClock h={q.h} m={q.m} size={180} />
      <p style={{ fontFamily: "Nunito,sans-serif", fontWeight: 800, fontSize: "1.1rem", color: C.text, textAlign: "center" }}>What time does this clock show?</p>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center" }}>
        {[...q.opts].sort(() => Math.random() - .5).map(o => <OptBtn key={o} onClick={() => pick(o)} state={picked[o]}>{o}</OptBtn>)}
      </div>
      <MsgBar color={msg.startsWith("✅") ? C.green : msg.startsWith("❌") ? C.red : undefined}>{msg || "What time is this?"}</MsgBar>
      <Btn onClick={next} color={C.red}>Next ➜</Btn>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   GAME 4 — GUESS THE FLAG
═══════════════════════════════════════════════════════════ */
interface Country { name: string; code: string; region: string; }
interface FlagSettings { mode: "easy" | "core" | "challenge"; count: number; region: string; timer: boolean; repeat: boolean; }

function GuessTheFlagGame() {
  const [countries, setCountries] = useState<Country[]>([]);
  const [settings, setSettings] = useState<FlagSettings>(() => {
    const saved = localStorage.getItem("gtf_settings_v1");
    return saved ? JSON.parse(saved) : { mode: "core", count: 10, region: "World", timer: true, repeat: true };
  });
  const [game, setGame] = useState<{ queue: Country[]; index: number; score: number; missed: Country[]; over: boolean; repeating: boolean } | null>(null);
  const [choices, setChoices] = useState<Country[]>([]);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [timeLeft, setTimeLeft] = useState(10);
  const [loading, setLoading] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    localStorage.setItem("gtf_settings_v1", JSON.stringify(settings));
  }, [settings]);

  const loadCountries = async () => {
    setLoading(true);
    try {
      const cached = localStorage.getItem("gtf_countries_v1");
      if (cached) {
        const { data, ts } = JSON.parse(cached);
        if (Date.now() - ts < 1000 * 60 * 60 * 24 * 30) {
          setCountries(data);
          setLoading(false);
          return data;
        }
      }
      const res = await fetch("https://restcountries.com/v3.1/all?fields=name,cca2,region");
      const raw = await res.json();
      const data = raw.map((c: any) => ({ name: c.name.common, code: c.cca2, region: c.region }));
      localStorage.setItem("gtf_countries_v1", JSON.stringify({ data, ts: Date.now() }));
      setCountries(data);
      return data;
    } catch (e) {
      setCountries(DEFAULT_COUNTRIES);
      return DEFAULT_COUNTRIES;
    } finally {
      setLoading(false);
    }
  };

  const startNewGame = async () => {
    const pool = countries.length ? countries : await loadCountries();
    const filtered = settings.region === "World" ? pool : pool.filter((c: Country) => c.region === settings.region);
    const queue: Country[] = [];
    const used = new Set();
    const count = Math.min(settings.count, filtered.length);
    
    while (queue.length < count) {
      const pick = filtered[Math.floor(Math.random() * filtered.length)];
      if (!used.has(pick.code)) {
        used.add(pick.code);
        queue.push(pick);
      }
    }

    setGame({ queue, index: 0, score: 0, missed: [], over: false, repeating: false });
    setFeedback(null);
  };

  useEffect(() => {
    if (game && !game.over) {
      const correct = game.queue[game.index];
      const n = settings.mode === "easy" ? 3 : settings.mode === "core" ? 4 : 6;
      let wrongPool = countries.filter(c => c.code !== correct.code);
      if (settings.mode !== "easy") {
        const sameRegion = wrongPool.filter(c => c.region === correct.region);
        if (sameRegion.length >= n - 1) wrongPool = sameRegion;
      }
      const wrongs: Country[] = [];
      const used = new Set([correct.code]);
      while (wrongs.length < n - 1) {
        const pick = wrongPool[Math.floor(Math.random() * wrongPool.length)];
        if (!used.has(pick.code)) {
          used.add(pick.code);
          wrongs.push(pick);
        }
      }
      setChoices([...wrongs, correct].sort(() => Math.random() - 0.5));
      
      if (settings.mode === "challenge" && settings.timer) {
        setTimeLeft(10);
        if (timerRef.current) clearInterval(timerRef.current);
        timerRef.current = setInterval(() => {
          setTimeLeft(t => {
            if (t <= 1) {
              handleTimeout();
              return 0;
            }
            return t - 1;
          });
        }, 1000);
      }
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [game?.index, game?.over]);

  const handleTimeout = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    const correct = game!.queue[game!.index];
    setFeedback({ ok: false, msg: `⏰ Time's up! That was ${correct.name}.` });
    setGame(g => g ? { ...g, missed: [...g.missed, correct] } : null);
  };

  const handleAnswer = (c: Country) => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (feedback) return;
    const correct = game!.queue[game!.index];
    const isCorrect = c.code === correct.code;
    setFeedback({ ok: isCorrect, msg: isCorrect ? `✅ Correct! That is ${correct.name}.` : `❌ Good try! That was ${correct.name}.` });
    setGame(g => {
      if (!g) return null;
      return {
        ...g,
        score: isCorrect ? g.score + 1 : g.score,
        missed: isCorrect ? g.missed : [...g.missed, correct]
      };
    });
  };

  const nextQuestion = () => {
    setFeedback(null);
    setGame(g => {
      if (!g) return null;
      const nextIdx = g.index + 1;
      if (nextIdx >= g.queue.length) {
        if (settings.repeat && g.missed.length && !g.repeating) {
          const uniqueMissed = Array.from(new Set(g.missed.map(m => m.code))).map(code => g.missed.find(m => m.code === code)!);
          return { ...g, queue: [...g.queue, ...uniqueMissed], index: nextIdx, repeating: true };
        }
        return { ...g, over: true };
      }
      return { ...g, index: nextIdx };
    });
  };

  if (!game) return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 24, padding: 40, background: C.surface, borderRadius: 24, border: `2px solid ${C.border}` }}>
      <h2 style={{ fontFamily: FONT, fontSize: "2.5rem", color: C.red }}>🌎 Guess the Flag</h2>
      <p style={{ color: C.muted, fontFamily: "Nunito", fontSize: "1.2rem", textAlign: "center", maxWidth: 400 }}>How many world flags can you recognize? Try to beat your high score!</p>
      <div style={{ display: "flex", gap: 16 }}>
        <Btn onClick={startNewGame} color={C.green} style={{ fontSize: "1.5rem", padding: "18px 36px" }}>{loading ? "Loading..." : "Start Game"}</Btn>
        <Btn onClick={() => setShowSettings(true)} color={C.surface} style={{ border: `2px solid ${C.border}` }}>Settings</Btn>
      </div>
      {showSettings && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.8)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 20 }}>
          <div style={{ background: C.surface, padding: 32, borderRadius: 24, width: "100%", maxWidth: 400, border: `2px solid ${C.border}` }}>
            <h3 style={{ fontFamily: FONT, fontSize: "1.8rem", color: C.blue, marginBottom: 20 }}>Settings</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <label style={{ display: "flex", flexDirection: "column", gap: 4, color: C.text, fontFamily: FONT }}>
                Difficulty
                <select value={settings.mode} onChange={e => setSettings(s => ({ ...s, mode: e.target.value as any }))} style={{ background: C.bg, color: C.text, border: `1px solid ${C.border}`, padding: 8, borderRadius: 8 }}>
                  <option value="easy">Easy (3 choices)</option>
                  <option value="core">Core (4 choices)</option>
                  <option value="challenge">Challenge (6 choices + Timer)</option>
                </select>
              </label>
              <label style={{ display: "flex", flexDirection: "column", gap: 4, color: C.text, fontFamily: FONT }}>
                Questions
                <input type="number" value={settings.count} onChange={e => setSettings(s => ({ ...s, count: parseInt(e.target.value) }))} style={{ background: C.bg, color: C.text, border: `1px solid ${C.border}`, padding: 8, borderRadius: 8 }} />
              </label>
              <label style={{ display: "flex", flexDirection: "column", gap: 4, color: C.text, fontFamily: FONT }}>
                Region
                <select value={settings.region} onChange={e => setSettings(s => ({ ...s, region: e.target.value }))} style={{ background: C.bg, color: C.text, border: `1px solid ${C.border}`, padding: 8, borderRadius: 8 }}>
                  <option value="World">World</option>
                  <option value="Europe">Europe</option>
                  <option value="Americas">Americas</option>
                  <option value="Asia">Asia</option>
                  <option value="Africa">Africa</option>
                  <option value="Oceania">Oceania</option>
                </select>
              </label>
              <div style={{ display: "flex", gap: 8 }}>
                <Btn onClick={() => setShowSettings(false)} color={C.blue} style={{ flex: 1 }}>Save</Btn>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  if (game.over) return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 24, padding: 40, background: C.surface, borderRadius: 24, border: `2px solid ${C.border}` }}>
      <h2 style={{ fontFamily: FONT, fontSize: "3rem", color: C.yellow }}>Game Over!</h2>
      <div style={{ fontSize: "4rem", fontFamily: FONT, color: C.text }}>{game.score} / {game.queue.length}</div>
      <Btn onClick={() => setGame(null)} color={C.blue} style={{ fontSize: "1.5rem" }}>Play Again</Btn>
    </div>
  );

  const correct = game.queue[game.index];
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 24, width: "100%", maxWidth: 800 }}>
      <div style={{ display: "flex", justifyContent: "space-between", width: "100%", alignItems: "center" }}>
        <div style={{ fontFamily: FONT, fontSize: "1.5rem", color: C.muted }}>Question {game.index + 1} of {game.queue.length}</div>
        <div style={{ display: "flex", gap: 20 }}>
          {settings.mode === "challenge" && settings.timer && !feedback && (
            <div style={{ background: timeLeft < 4 ? C.red : C.surface, padding: "8px 16px", borderRadius: 50, fontFamily: FONT, color: "#fff", border: `2px solid ${C.border}` }}>
              ⏱️ {timeLeft}s
            </div>
          )}
          <div style={{ fontFamily: FONT, fontSize: "1.5rem", color: C.green }}>Score: {game.score}</div>
        </div>
      </div>

      <div style={{ background: "#fff", padding: 12, borderRadius: 16, border: `4px solid ${C.border}`, boxShadow: "0 8px 0 rgba(0,0,0,0.2)" }}>
        <img 
          src={`https://flagcdn.com/w320/${correct.code.toLowerCase()}.png`} 
          alt="Guess the flag" 
          style={{ width: "100%", maxWidth: 320, height: "auto", borderRadius: 4 }}
        />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, width: "100%" }}>
        {choices.map((c, i) => (
          <OptBtn 
            key={i} 
            onClick={feedback ? undefined : () => handleAnswer(c)}
            state={feedback ? (c.code === correct.code ? "correct" : (feedback.msg.includes(c.name) ? "wrong" : "neutral")) : "neutral"}
          >
            {i + 1}. {c.name}
          </OptBtn>
        ))}
      </div>

      {feedback && (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16, width: "100%" }}>
          <MsgBar color={feedback.ok ? C.green : C.red}>{feedback.msg}</MsgBar>
          <Btn onClick={nextQuestion} color={C.blue} style={{ fontSize: "1.5rem", padding: "18px 36px" }}>Next Flag <ChevronRight style={{ display: "inline", marginLeft: 8 }} /></Btn>
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   TIMELINE: YEAR GUESSER
═══════════════════════════════════════════════════════════ */

type TLEvent = { id: string; year: number; title: string; desc: string; cat: string; cc: string };

const TL_EVENTS: TLEvent[] = [
  // 🏴󠁧󠁢󠁳󠁣󠁴󠁿 Scotland
  { id:"s01", year:843,  cat:"🏴󠁧󠁢󠁳󠁣󠁴󠁿 Scotland", cc:"#a855f7", title:"Kingdom of Scotland Forms",           desc:"Scotland unites under one king for the very first time." },
  { id:"s02", year:1314, cat:"🏴󠁧󠁢󠁳󠁣󠁴󠁿 Scotland", cc:"#a855f7", title:"Battle of Bannockburn",               desc:"Robert the Bruce leads Scotland to a famous victory over a much larger English army." },
  { id:"s03", year:1542, cat:"🏴󠁧󠁢󠁳󠁣󠁴󠁿 Scotland", cc:"#a855f7", title:"Mary Queen of Scots is Born",         desc:"Mary becomes Queen of Scotland when she is just six days old." },
  { id:"s04", year:1603, cat:"🏴󠁧󠁢󠁳󠁣󠁴󠁿 Scotland", cc:"#a855f7", title:"Union of the Crowns",                 desc:"Scotland's King James VI also becomes James I of England." },
  { id:"s05", year:1707, cat:"🏴󠁧󠁢󠁳󠁣󠁴󠁿 Scotland", cc:"#a855f7", title:"Acts of Union — Great Britain Created", desc:"Scotland and England join together to create the Kingdom of Great Britain." },
  { id:"s06", year:1745, cat:"🏴󠁧󠁢󠁳󠁣󠁴󠁿 Scotland", cc:"#a855f7", title:"Bonnie Prince Charlie's Jacobite Rising", desc:"Prince Charles Edward Stuart leads an uprising to try to win back the throne." },
  { id:"s07", year:1759, cat:"🏴󠁧󠁢󠁳󠁣󠁴󠁿 Scotland", cc:"#a855f7", title:"Robert Burns is Born",                 desc:"Scotland's most famous poet, who wrote Auld Lang Syne, is born in Alloway." },
  { id:"s08", year:1890, cat:"🏴󠁧󠁢󠁳󠁣󠁴󠁿 Scotland", cc:"#a855f7", title:"The Forth Bridge Opens",               desc:"The iconic railway bridge over the Firth of Forth opens in Scotland." },
  { id:"s09", year:1896, cat:"🏴󠁧󠁢󠁳󠁣󠁴󠁿 Scotland", cc:"#a855f7", title:"Glasgow Subway Opens",                 desc:"The world's third oldest underground railway opens its doors in Glasgow." },
  { id:"s10", year:1999, cat:"🏴󠁧󠁢󠁳󠁣󠁴󠁿 Scotland", cc:"#a855f7", title:"Scottish Parliament Meets Again",       desc:"Scotland gets its own parliament back for the first time in nearly 300 years." },
  { id:"s11", year:2014, cat:"🏴󠁧󠁢󠁳󠁣󠁴󠁿 Scotland", cc:"#a855f7", title:"Commonwealth Games Come to Glasgow",   desc:"Athletes from 71 countries compete in Glasgow's spectacular summer games." },
  { id:"s12", year:2021, cat:"🏴󠁧󠁢󠁳󠁣󠁴󠁿 Scotland", cc:"#a855f7", title:"COP26 Climate Summit in Glasgow",      desc:"World leaders meet in Glasgow to discuss how to tackle climate change." },
  // 🌍 World
  { id:"w01", year:-776, cat:"🌍 World", cc:"#00b4d8", title:"First Olympic Games in Ancient Greece",   desc:"Athletes from across Greece race, wrestle and throw at the first ever Olympics." },
  { id:"w02", year:122,  cat:"🌍 World", cc:"#00b4d8", title:"Hadrian's Wall Begins to Be Built",       desc:"The Romans build a huge stone wall across northern England." },
  { id:"w03", year:1066, cat:"🌍 World", cc:"#00b4d8", title:"Battle of Hastings",                     desc:"William the Conqueror defeats King Harold and transforms England forever." },
  { id:"w04", year:1215, cat:"🌍 World", cc:"#00b4d8", title:"Magna Carta is Agreed",                  desc:"For the first time, a document limits the king's power and gives people rights." },
  { id:"w05", year:1492, cat:"🌍 World", cc:"#00b4d8", title:"Columbus Reaches the Americas",           desc:"Christopher Columbus sails west from Spain and arrives in the Caribbean." },
  { id:"w06", year:1666, cat:"🌍 World", cc:"#00b4d8", title:"Great Fire of London",                   desc:"A fire starting in a bakery destroys most of the city of London." },
  { id:"w07", year:1776, cat:"🌍 World", cc:"#00b4d8", title:"USA Declares Independence",               desc:"The American colonies declare they are free from British rule." },
  { id:"w08", year:1815, cat:"🌍 World", cc:"#00b4d8", title:"Battle of Waterloo",                     desc:"Napoleon is defeated and the long European wars finally come to an end." },
  { id:"w09", year:1837, cat:"🌍 World", cc:"#00b4d8", title:"Queen Victoria Becomes Queen",            desc:"18-year-old Victoria is crowned Queen of Britain and rules for over 63 years." },
  { id:"w10", year:1840, cat:"🌍 World", cc:"#00b4d8", title:"The Penny Black — World's First Stamp",  desc:"Britain creates the world's first ever sticky postage stamp." },
  { id:"w11", year:1912, cat:"🌍 World", cc:"#00b4d8", title:"The Titanic Sinks",                      desc:"The huge ocean liner hits an iceberg and sinks on its very first voyage." },
  { id:"w12", year:1939, cat:"🌍 World", cc:"#00b4d8", title:"World War II Begins",                    desc:"Germany invades Poland and the world's biggest ever war begins." },
  { id:"w13", year:1945, cat:"🌍 World", cc:"#00b4d8", title:"World War II Ends",                      desc:"After six years of fighting, peace is declared across the world." },
  { id:"w14", year:1948, cat:"🌍 World", cc:"#00b4d8", title:"The NHS is Created in the UK",           desc:"Free healthcare for everyone in Britain begins — the NHS is born." },
  { id:"w15", year:1953, cat:"🌍 World", cc:"#00b4d8", title:"Queen Elizabeth II is Crowned",          desc:"A young queen is crowned in a grand ceremony at Westminster Abbey." },
  { id:"w16", year:2020, cat:"🌍 World", cc:"#00b4d8", title:"COVID-19 Lockdown Begins in the UK",    desc:"People across Britain are asked to stay at home to stop a spreading virus." },
  { id:"w17", year:2022, cat:"🌍 World", cc:"#00b4d8", title:"Queen Elizabeth II Passes Away",         desc:"Britain's longest-reigning monarch dies at age 96 at Balmoral Castle in Scotland." },
  // 🔬 Science
  { id:"sc01", year:1687, cat:"🔬 Science", cc:"#06b6d4", title:"Newton Publishes His Laws of Gravity",    desc:"Isaac Newton explains how gravity and forces work — changing science forever." },
  { id:"sc02", year:1817, cat:"🔬 Science", cc:"#06b6d4", title:"The First Bicycle is Invented",           desc:"A wooden 'running machine' with no pedals is invented — you push with your feet!" },
  { id:"sc03", year:1825, cat:"🔬 Science", cc:"#06b6d4", title:"First Public Steam Railway Opens",         desc:"The Stockton and Darlington Railway opens and travel by train begins." },
  { id:"sc04", year:1863, cat:"🔬 Science", cc:"#06b6d4", title:"London Underground Opens",                desc:"The world's first underground railway opens beneath the streets of London." },
  { id:"sc05", year:1876, cat:"🔬 Science", cc:"#06b6d4", title:"Alexander Graham Bell Patents the Telephone", desc:"The Scottish-born inventor makes the very first ever telephone call." },
  { id:"sc06", year:1879, cat:"🔬 Science", cc:"#06b6d4", title:"Electric Light Bulb is Demonstrated",     desc:"Thomas Edison shows that electricity can power a light bulb." },
  { id:"sc07", year:1903, cat:"🔬 Science", cc:"#06b6d4", title:"Wright Brothers' First Powered Flight",   desc:"The brothers fly for 12 seconds in a home-built plane — the world's first!" },
  { id:"sc08", year:1926, cat:"🔬 Science", cc:"#06b6d4", title:"Television is Demonstrated for the First Time", desc:"Scottish inventor John Logie Baird shows moving pictures on a screen." },
  { id:"sc09", year:1928, cat:"🔬 Science", cc:"#06b6d4", title:"Penicillin is Discovered",                desc:"Scottish scientist Alexander Fleming accidentally finds the world's first antibiotic." },
  { id:"sc10", year:1957, cat:"🔬 Science", cc:"#06b6d4", title:"Sputnik 1 — First Ever Satellite",         desc:"The Soviet Union launches the first man-made object to orbit the Earth." },
  { id:"sc11", year:1961, cat:"🔬 Science", cc:"#06b6d4", title:"First Human in Space (Yuri Gagarin)",     desc:"Soviet cosmonaut Yuri Gagarin orbits the Earth — the first person ever in space." },
  { id:"sc12", year:1969, cat:"🔬 Science", cc:"#06b6d4", title:"Apollo 11 — First Moon Landing",          desc:"Neil Armstrong and Buzz Aldrin walk on the Moon on 20 July 1969." },
  { id:"sc13", year:1989, cat:"🔬 Science", cc:"#06b6d4", title:"World Wide Web is Invented",              desc:"Tim Berners-Lee proposes a system for sharing information online — the web begins." },
  { id:"sc14", year:1990, cat:"🔬 Science", cc:"#06b6d4", title:"Hubble Space Telescope Launches",         desc:"A giant telescope in space begins sending stunning pictures of far-away galaxies." },
  { id:"sc15", year:2012, cat:"🔬 Science", cc:"#06b6d4", title:"Curiosity Rover Lands on Mars",           desc:"A car-sized robot lands on Mars and begins exploring the red planet." },
  { id:"sc16", year:2019, cat:"🔬 Science", cc:"#06b6d4", title:"First-Ever Photo of a Black Hole",        desc:"Scientists capture the first real image of a black hole, millions of light years away." },
  { id:"sc17", year:2022, cat:"🔬 Science", cc:"#06b6d4", title:"James Webb Telescope First Images",        desc:"The most powerful space telescope ever shows incredible pictures of the early universe." },
  // ⚽ Sport
  { id:"sp01", year:1872, cat:"⚽ Sport", cc:"#22c55e", title:"First International Football Match",   desc:"Scotland play England in the world's very first international football game." },
  { id:"sp02", year:1888, cat:"⚽ Sport", cc:"#22c55e", title:"Celtic FC is Founded",                 desc:"Celtic Football Club is formed in Glasgow to help the poor Irish community." },
  { id:"sp03", year:1896, cat:"⚽ Sport", cc:"#22c55e", title:"Modern Olympic Games Begin",            desc:"The first modern Olympics is held in Athens, Greece with 14 countries taking part." },
  { id:"sp04", year:1930, cat:"⚽ Sport", cc:"#22c55e", title:"First FIFA World Cup",                 desc:"Uruguay wins the very first football World Cup, held in South America." },
  { id:"sp05", year:1966, cat:"⚽ Sport", cc:"#22c55e", title:"England Wins the FIFA World Cup",      desc:"England beat West Germany 4-2 at Wembley — the only time England have won!" },
  { id:"sp06", year:1992, cat:"⚽ Sport", cc:"#22c55e", title:"The Premier League Begins",            desc:"England's top football division is relaunched as the Premier League." },
  { id:"sp07", year:2012, cat:"⚽ Sport", cc:"#22c55e", title:"London Hosts the Olympic Games",       desc:"The UK hosts a spectacular summer Olympics, with Mo Farah winning gold on the track." },
  { id:"sp08", year:2024, cat:"⚽ Sport", cc:"#22c55e", title:"Paris Hosts the Olympic Games",        desc:"France hosts the summer Olympics with the opening ceremony on the River Seine." },
  // 📚 Stories
  { id:"b01", year:1865, cat:"📚 Stories", cc:"#f77f00", title:"Alice's Adventures in Wonderland",    desc:"Lewis Carroll's magical story of Alice falling down a rabbit hole is published." },
  { id:"b02", year:1883, cat:"📚 Stories", cc:"#f77f00", title:"Treasure Island is Published",        desc:"Robert Louis Stevenson's exciting pirate adventure story is published." },
  { id:"b03", year:1902, cat:"📚 Stories", cc:"#f77f00", title:"The Tale of Peter Rabbit",            desc:"Beatrix Potter's little rabbit squeezes under Mr McGregor's fence for the first time." },
  { id:"b04", year:1926, cat:"📚 Stories", cc:"#f77f00", title:"Winnie-the-Pooh is Published",        desc:"A. A. Milne's honey-loving bear and friends in the Hundred Acre Wood appear." },
  { id:"b05", year:1937, cat:"📚 Stories", cc:"#f77f00", title:"The Hobbit is Published",             desc:"J. R. R. Tolkien's adventure of Bilbo Baggins and a dragon's treasure." },
  { id:"b06", year:1943, cat:"📚 Stories", cc:"#f77f00", title:"The Little Prince is Published",      desc:"Antoine de Saint-Exupéry's story of a boy who lives on a tiny planet." },
  { id:"b07", year:1950, cat:"📚 Stories", cc:"#f77f00", title:"The Lion, the Witch and the Wardrobe", desc:"C. S. Lewis sends four children through a wardrobe into the magical land of Narnia." },
  { id:"b08", year:1964, cat:"📚 Stories", cc:"#f77f00", title:"Charlie and the Chocolate Factory",   desc:"Roald Dahl's golden-ticket adventure inside Willy Wonka's amazing factory." },
  { id:"b09", year:1969, cat:"📚 Stories", cc:"#f77f00", title:"The Very Hungry Caterpillar",         desc:"Eric Carle's colourful caterpillar munches through a week of food before becoming a butterfly." },
  { id:"b10", year:1982, cat:"📚 Stories", cc:"#f77f00", title:"The BFG is Published",               desc:"Roald Dahl's Big Friendly Giant takes Sophie to Dream Country." },
  { id:"b11", year:1988, cat:"📚 Stories", cc:"#f77f00", title:"Matilda is Published",               desc:"Roald Dahl writes about a brilliant girl who discovers she has magical powers." },
  { id:"b12", year:1997, cat:"📚 Stories", cc:"#f77f00", title:"Harry Potter and the Philosopher's Stone", desc:"J. K. Rowling's boy wizard arrives at Hogwarts School of Witchcraft and Wizardry." },
  { id:"b13", year:1999, cat:"📚 Stories", cc:"#f77f00", title:"The Gruffalo is Published",           desc:"Julia Donaldson's mouse tricks the forest animals with a made-up monster — that turns out to be real!" },
  // 🎮 Tech & Culture
  { id:"t01", year:1928, cat:"🎮 Culture", cc:"#ec4899", title:"Mickey Mouse Appears in Steamboat Willie", desc:"Walt Disney's famous cartoon mouse makes his very first appearance on screen." },
  { id:"t02", year:1955, cat:"🎮 Culture", cc:"#ec4899", title:"Disneyland Opens in California",          desc:"Walt Disney opens his famous magical theme park in California, USA." },
  { id:"t03", year:1958, cat:"🎮 Culture", cc:"#ec4899", title:"The Modern LEGO Brick is Patented",       desc:"The famous plastic bricks that click together are officially registered as an invention." },
  { id:"t04", year:1959, cat:"🎮 Culture", cc:"#ec4899", title:"The Barbie Doll is Launched",             desc:"Mattel introduces Barbie at the American International Toy Fair in New York." },
  { id:"t05", year:1963, cat:"🎮 Culture", cc:"#ec4899", title:"Doctor Who First Airs on TV",             desc:"The BBC's time-travelling alien in a blue police box makes his exciting TV debut." },
  { id:"t06", year:1977, cat:"🎮 Culture", cc:"#ec4899", title:"The First Star Wars Film is Released",    desc:"George Lucas creates an epic space adventure with Jedi knights and a dark villain." },
  { id:"t07", year:1985, cat:"🎮 Culture", cc:"#ec4899", title:"Super Mario Bros. is Released",           desc:"Nintendo's famous plumber hops and runs through the Mushroom Kingdom." },
  { id:"t08", year:1989, cat:"🎮 Culture", cc:"#ec4899", title:"Nintendo Game Boy is Released",           desc:"Children everywhere can now play video games on the move for the first time." },
  { id:"t09", year:1989, cat:"🎮 Culture", cc:"#ec4899", title:"The Simpsons First Airs on TV",           desc:"Homer, Marge, Bart, Lisa and Maggie appear on television for the very first time." },
  { id:"t10", year:1995, cat:"🎮 Culture", cc:"#ec4899", title:"Toy Story is Released",                   desc:"The world's first fully computer-animated film brings Woody and Buzz Lightyear to life." },
  { id:"t11", year:1996, cat:"🎮 Culture", cc:"#ec4899", title:"First Pokémon Games Released",            desc:"Pokémon Red and Blue launch in Japan — 'Gotta catch 'em all!' begins." },
  { id:"t12", year:2001, cat:"🎮 Culture", cc:"#ec4899", title:"First Harry Potter Film Released",        desc:"Harry Potter and the Philosopher's Stone comes to cinemas around the world." },
  { id:"t13", year:2004, cat:"🎮 Culture", cc:"#ec4899", title:"Facebook is Founded",                    desc:"Mark Zuckerberg launches a social network from his university room in America." },
  { id:"t14", year:2005, cat:"🎮 Culture", cc:"#ec4899", title:"YouTube Launches",                       desc:"A website where anyone can upload and watch videos goes live for the first time." },
  { id:"t15", year:2007, cat:"🎮 Culture", cc:"#ec4899", title:"The First iPhone is Released",           desc:"Apple's Steve Jobs unveils a phone with a touchscreen and no buttons — a revolution!" },
  { id:"t16", year:2011, cat:"🎮 Culture", cc:"#ec4899", title:"Minecraft is Officially Released",       desc:"The blocky, world-building game that lets you build anything becomes a worldwide hit." },
  { id:"t17", year:2013, cat:"🎮 Culture", cc:"#ec4899", title:"Frozen is Released",                     desc:"Elsa and Anna star in Disney's magical ice-princess adventure — 'Let It Go!'" },
  { id:"t18", year:2017, cat:"🎮 Culture", cc:"#ec4899", title:"Nintendo Switch is Released",            desc:"Nintendo's new console lets you play at home or take it anywhere with you." },
];

// ── helpers ──────────────────────────────────────────────
function tlTolerance(year: number): number {
  const age = 2026 - year;
  return Math.min(Math.max(2 + Math.floor(age / 25), 2), 100);
}
function tlPoints(guess: number, actual: number): number {
  const err = Math.abs(guess - actual);
  if (err === 0) return 100;
  return Math.max(0, Math.round(100 * (1 - err / tlTolerance(actual))));
}
function tlLcg<T>(arr: T[], seed: number): T[] {
  const a = arr.slice();
  let s = seed >>> 0;
  for (let i = a.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function tlDateSeed(): number {
  const d = new Date();
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
}
function tlTodayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`;
}
function tlDailyEvents(): TLEvent[] { return tlLcg([...TL_EVENTS], tlDateSeed()).slice(0, 6); }
function tlPracticeEvents(): TLEvent[] { return tlLcg([...TL_EVENTS], Math.floor(Math.random() * 1e7)).slice(0, 6); }
function tlYearStr(y: number): string { return y < 0 ? `${Math.abs(y)} BC` : String(y); }
function tlHeat(pts: number): string { return pts >= 80 ? "#22c55e" : pts >= 40 ? "#f59e0b" : "#ef4444"; }
function tlEmoji(pts: number): string { return pts >= 80 ? "🟩" : pts >= 40 ? "🟨" : "🟥"; }
function tlDateLabel(): string {
  return new Date().toLocaleDateString("en-GB", { day:"numeric", month:"short" });
}
const TL_MIN = -900, TL_MAX = 2025, TL_MID = 1100;

// ── daily save/load ───────────────────────────────────────
const TL_KEY = "timeline_daily_v2";
type TLSave = { date: string; ids: string[]; guesses: number[]; scores: number[]; round: number; complete: boolean };

function tlLoad(): TLSave | null {
  try { const r = localStorage.getItem(TL_KEY); if (!r) return null; const s = JSON.parse(r); return s.date === tlTodayStr() ? s : null; } catch { return null; }
}
function tlSave(s: TLSave) { localStorage.setItem(TL_KEY, JSON.stringify(s)); }

// ── slider CSS injected once ──────────────────────────────
const TL_SLIDER_CSS = `
.tl-slider{width:100%;height:10px;border-radius:999px;cursor:pointer;accent-color:#3b82f6;background:linear-gradient(90deg,#3b82f6 var(--pct),#2e4a6b var(--pct));appearance:none;-webkit-appearance:none;outline:none}
.tl-slider::-webkit-slider-thumb{width:28px;height:28px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#93c5fd,#2563eb);box-shadow:0 0 0 4px rgba(59,130,246,.3),0 4px 12px rgba(0,0,0,.5);-webkit-appearance:none;cursor:grab;transition:transform .1s,box-shadow .1s}
.tl-slider::-webkit-slider-thumb:active{transform:scale(1.15);cursor:grabbing;box-shadow:0 0 0 6px rgba(59,130,246,.4),0 4px 16px rgba(0,0,0,.6)}
.tl-slider::-moz-range-thumb{width:26px;height:26px;border:none;border-radius:50%;background:radial-gradient(circle at 40% 35%,#93c5fd,#2563eb);box-shadow:0 0 0 4px rgba(59,130,246,.3);cursor:grab}
input[data-testid="input-timeline-year"]::-webkit-outer-spin-button,
input[data-testid="input-timeline-year"]::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}
input[data-testid="input-timeline-year"]{-moz-appearance:textfield}
`;

// ── component ─────────────────────────────────────────────
function TimelineYearGame() {
  const [screen, setScreen] = useState<"start"|"round"|"feedback"|"results">("start");
  const [events, setEvents]   = useState<TLEvent[]>([]);
  const [roundIdx, setRoundIdx] = useState(0);
  const [guesses, setGuesses]   = useState<number[]>([]);
  const [scores, setScores]     = useState<number[]>([]);
  const [slider, setSlider]     = useState(TL_MID);
  const [isPractice, setIsPractice] = useState(false);
  const [cardKey, setCardKey]   = useState(0);
  const [copied, setCopied]     = useState(false);
  const [pts, setPts]           = useState(0);
  const [savedComplete, setSavedComplete] = useState<TLSave | null>(null);

  useEffect(() => {
    const s = tlLoad();
    if (s?.complete) setSavedComplete(s);
    // inject slider CSS once
    if (!document.getElementById("tl-slider-css")) {
      const el = document.createElement("style");
      el.id = "tl-slider-css";
      el.textContent = TL_SLIDER_CSS;
      document.head.appendChild(el);
    }
  }, []);

  function startDaily() {
    const saved = tlLoad();
    if (saved?.complete) {
      const evts = TL_EVENTS.filter(e => saved.ids.includes(e.id));
      setEvents(evts);
      setGuesses(saved.guesses);
      setScores(saved.scores);
      setRoundIdx(6);
      setIsPractice(false);
      setScreen("results");
      return;
    }
    if (saved && !saved.complete) {
      const evts = TL_EVENTS.filter(e => saved.ids.includes(e.id));
      setEvents(evts);
      setGuesses(saved.guesses);
      setScores(saved.scores);
      setRoundIdx(saved.round);
      setSlider(TL_MID);
      setIsPractice(false);
      setScreen("round");
      return;
    }
    const evts = tlDailyEvents();
    setEvents(evts);
    setGuesses([]);
    setScores([]);
    setRoundIdx(0);
    setSlider(TL_MID);
    setIsPractice(false);
    setScreen("round");
  }

  function startPractice() {
    const evts = tlPracticeEvents();
    setEvents(evts);
    setGuesses([]);
    setScores([]);
    setRoundIdx(0);
    setSlider(TL_MID);
    setIsPractice(true);
    setScreen("round");
  }

  function submit() {
    if (!events[roundIdx]) return;
    const actual = events[roundIdx].year;
    const p = tlPoints(slider, actual);
    const ng = [...guesses, slider];
    const ns = [...scores, p];
    setPts(p);
    setGuesses(ng);
    setScores(ns);
    if (!isPractice) {
      const complete = ng.length >= 6;
      tlSave({ date: tlTodayStr(), ids: events.map(e=>e.id), guesses: ng, scores: ns, round: ng.length, complete });
    }
    if (p === 100) confetti({ particleCount: 180, spread: 90, origin: { y: 0.55 }, colors: ["#f4d35e","#22c55e","#3b82f6","#ec4899","#a855f7"] });
    setScreen("feedback");
  }

  function next() {
    const ni = roundIdx + 1;
    setRoundIdx(ni);
    setSlider(TL_MID);
    setCardKey(k => k + 1);
    setScreen(ni >= 6 ? "results" : "round");
  }

  function copyShare() {
    const total = scores.reduce((a,b)=>a+b,0);
    const row = scores.map(tlEmoji).join("");
    const text = `📅 TIMELINE ${tlDateLabel()} — ${total}/600\n${row}\nPlay at Ashpark P4!`;
    navigator.clipboard.writeText(text).then(() => { setCopied(true); setTimeout(()=>setCopied(false), 2000); });
  }

  const ev     = events[roundIdx];
  const lastEv = guesses.length > 0 ? (events[guesses.length - 1] ?? null) : null;
  const total  = scores.reduce((a,b)=>a+b,0);
  const pct    = ((slider - TL_MIN) / (TL_MAX - TL_MIN) * 100).toFixed(1);

  const wrap: React.CSSProperties = {
    width:"100%", maxWidth:680, margin:"0 auto", display:"flex", flexDirection:"column", gap:14,
    padding:"0 4px", fontFamily:"Nunito,sans-serif",
  };
  const card: React.CSSProperties = {
    background:C.surface, border:`1px solid ${C.border}`, borderRadius:20,
    padding:"18px 22px", boxShadow:"0 8px 32px rgba(0,0,0,.35)",
  };
  const btn = (bg: string, big?: boolean): React.CSSProperties => ({
    background:bg, border:"none", borderRadius:14, padding: big ? "14px 32px" : "10px 22px",
    fontFamily:FONT, fontSize: big ? "1.3rem" : "1.1rem", color:"#fff",
    cursor:"pointer", transition:"filter .15s, transform .1s", display:"inline-block",
  });

  // ── Start Screen ─────────────────────────────────────────
  if (screen === "start") return (
    <div style={wrap}>
      <motion.div initial={{opacity:0,y:-20}} animate={{opacity:1,y:0}} transition={{duration:.5}} style={{ textAlign:"center", paddingTop:8 }}>
        <div style={{ fontSize:"3.5rem", lineHeight:1 }}>📅</div>
        <h2 style={{ fontFamily:FONT, fontSize:"2.2rem", color:C.yellow, margin:"6px 0 2px" }}>Timeline</h2>
        <p style={{ color:C.muted, fontSize:"1rem", margin:0 }}>Guess the year — how close can you get?</p>
      </motion.div>

      {savedComplete && (
        <motion.div initial={{opacity:0,scale:.9}} animate={{opacity:1,scale:1}} transition={{delay:.2}} style={{ ...card, textAlign:"center", background:"rgba(34,197,94,.1)", borderColor:"#22c55e" }}>
          <div style={{ fontSize:"1.1rem", color:"#86efac", fontWeight:800 }}>✅ Today's game complete!</div>
          <div style={{ fontSize:"1.6rem", fontFamily:FONT, color:C.yellow, margin:"4px 0" }}>
            {savedComplete.scores.reduce((a,b)=>a+b,0)}/600
          </div>
          <div style={{ fontSize:"1.6rem", letterSpacing:4 }}>{savedComplete.scores.map(tlEmoji).join("")}</div>
          <button style={{ ...btn("#22c55e"), marginTop:10 }} onClick={() => { startDaily(); }}>See Results →</button>
        </motion.div>
      )}

      <motion.div initial={{opacity:0,y:20}} animate={{opacity:1,y:0}} transition={{delay:.25}} style={{ ...card }}>
        <div style={{ fontFamily:FONT, fontSize:"1rem", color:C.muted, marginBottom:8 }}>How to play</div>
        <div style={{ display:"flex", flexDirection:"column", gap:6, fontSize:".95rem", color:C.text }}>
          {["📖 You'll see 6 historical events, one at a time.",
            "🎚️ Drag the slider to your best guess for the year.",
            "✅ Score up to 100 points per event — older events are more forgiving!",
            "📊 See your total score and share it at the end."].map((t,i) => (
            <div key={i} style={{ display:"flex", gap:8, alignItems:"flex-start" }}>
              <span>{t}</span>
            </div>
          ))}
        </div>
      </motion.div>

      <motion.div initial={{opacity:0,y:20}} animate={{opacity:1,y:0}} transition={{delay:.35}} style={{ display:"flex", gap:12, justifyContent:"center" }}>
        <button data-testid="btn-timeline-daily" style={{ ...btn("#3b82f6", true), boxShadow:"0 4px 16px rgba(59,130,246,.4)" }}
          onMouseEnter={e=>(e.currentTarget as HTMLElement).style.filter="brightness(1.15)"}
          onMouseLeave={e=>(e.currentTarget as HTMLElement).style.filter=""}
          onClick={startDaily}>📅 Today's Game</button>
        <button data-testid="btn-timeline-practice" style={{ ...btn(C.surface, true), border:`1px solid ${C.border}` }}
          onMouseEnter={e=>(e.currentTarget as HTMLElement).style.filter="brightness(1.2)"}
          onMouseLeave={e=>(e.currentTarget as HTMLElement).style.filter=""}
          onClick={startPractice}>🔀 Practice</button>
      </motion.div>
    </div>
  );

  // ── Round Screen ─────────────────────────────────────────
  if (screen === "round" && ev) return (
    <div style={wrap}>
      {/* Progress dots */}
      <div style={{ display:"flex", justifyContent:"center", gap:8, paddingTop:4 }}>
        {Array.from({length:6}).map((_,i) => {
          const done = i < guesses.length;
          const active = i === roundIdx;
          return (
            <motion.div key={i}
              animate={active ? { scale:[1,1.25,1] } : {}}
              transition={active ? { duration:1.2, repeat:Infinity } : {}}
              style={{ width:active?14:10, height:active?14:10, borderRadius:"50%",
                background: done ? tlHeat(scores[i]) : active ? "#3b82f6" : C.border,
                boxShadow: active ? "0 0 10px #3b82f6" : "none",
                transition:"all .3s" }}
            />
          );
        })}
      </div>

      {/* Event card */}
      <AnimatePresence mode="wait">
        <motion.div key={cardKey}
          initial={{ x: 60, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: -60, opacity: 0 }}
          transition={{ type:"spring", stiffness:300, damping:28 }}
          style={{ ...card }}>
          <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:10 }}>
            <span style={{ background: ev.cc+"22", color: ev.cc, border:`1px solid ${ev.cc}66`,
              borderRadius:999, padding:"4px 12px", fontSize:".85rem", fontWeight:800, whiteSpace:"nowrap" }}>
              {ev.cat}
            </span>
            <span style={{ color:C.muted, fontSize:".85rem" }}>Event {roundIdx+1} of 6</span>
          </div>
          <h3 style={{ fontFamily:FONT, fontSize:"1.5rem", color:"#fff", margin:"0 0 8px", lineHeight:1.25 }}>{ev.title}</h3>
          <p style={{ color:C.muted, fontSize:".95rem", margin:0, lineHeight:1.5 }}>{ev.desc}</p>
        </motion.div>
      </AnimatePresence>

      {/* Slider area */}
      <motion.div initial={{opacity:0,y:16}} animate={{opacity:1,y:0}} transition={{delay:.2}} style={{ ...card, paddingBottom:20 }}>
        {/* Type-in year input */}
        <div style={{ textAlign:"center", marginBottom:14 }}>
          <div style={{ color:C.muted, fontSize:".8rem", marginBottom:6, fontWeight:700, letterSpacing:1 }}>TYPE THE YEAR</div>
          <div style={{ display:"inline-flex", alignItems:"center", gap:8, background:"rgba(0,0,0,.3)", border:`2px solid ${C.border}`, borderRadius:16, padding:"6px 16px", transition:"border-color .2s" }}
            onFocusCapture={e => (e.currentTarget as HTMLElement).style.borderColor="#3b82f6"}
            onBlurCapture={e => (e.currentTarget as HTMLElement).style.borderColor=C.border}>
            <input
              data-testid="input-timeline-year"
              type="number"
              min={TL_MIN} max={TL_MAX}
              value={slider}
              onChange={e => {
                const v = parseInt(e.target.value, 10);
                if (!isNaN(v)) setSlider(Math.min(TL_MAX, Math.max(TL_MIN, v)));
              }}
              onFocus={e => e.target.select()}
              style={{ fontFamily:FONT, fontSize:"2.4rem", color:"#f4d35e", background:"transparent",
                border:"none", outline:"none", width:140, textAlign:"center",
                MozAppearance:"textfield" } as React.CSSProperties}
            />
            <span style={{ fontFamily:FONT, fontSize:"1rem", color:C.muted, minWidth:28 }}>
              {slider < 0 ? "BC" : "AD"}
            </span>
          </div>
          <div style={{ color:C.muted, fontSize:".75rem", marginTop:4 }}>
            Use negative numbers for BC (e.g. −776)
          </div>
        </div>
        {/* Slider */}
        <div style={{ color:C.muted, fontSize:".78rem", textAlign:"center", marginBottom:6, fontWeight:700, letterSpacing:1 }}>OR DRAG THE SLIDER</div>
        <input type="range" className="tl-slider"
          min={TL_MIN} max={TL_MAX} value={slider}
          style={{ "--pct": `${pct}%` } as React.CSSProperties}
          onChange={e => setSlider(Number(e.target.value))}
        />
        <div style={{ display:"flex", justifyContent:"space-between", marginTop:6, color:C.muted, fontSize:".78rem" }}>
          <span>900 BC</span><span>500 AD</span><span>1000 AD</span><span>1500 AD</span><span>2025 AD</span>
        </div>
      </motion.div>

      <motion.div initial={{opacity:0}} animate={{opacity:1}} transition={{delay:.3}} style={{ textAlign:"center" }}>
        <button data-testid="btn-timeline-submit" style={{ ...btn("#3b82f6", true), boxShadow:"0 4px 20px rgba(59,130,246,.5)", minWidth:200 }}
          onMouseEnter={e=>(e.currentTarget as HTMLElement).style.filter="brightness(1.15)"}
          onMouseLeave={e=>(e.currentTarget as HTMLElement).style.filter=""}
          onClick={submit}>Submit my guess ✓</button>
      </motion.div>
    </div>
  );

  // ── Feedback Screen ───────────────────────────────────────
  if (screen === "feedback" && lastEv) {
    const guess = guesses[guesses.length - 1];
    const actual = lastEv.year;
    const error = Math.abs(guess - actual);
    const heat = tlHeat(pts);

    return (
      <div style={wrap}>
        {/* Event title recap */}
        <motion.div initial={{opacity:0,y:-10}} animate={{opacity:1,y:0}} style={{ ...card }}>
          <span style={{ background: lastEv.cc+"22", color: lastEv.cc, border:`1px solid ${lastEv.cc}66`,
            borderRadius:999, padding:"3px 10px", fontSize:".8rem", fontWeight:800 }}>{lastEv.cat}</span>
          <h3 style={{ fontFamily:FONT, fontSize:"1.3rem", color:"#fff", margin:"8px 0 4px" }}>{lastEv.title}</h3>
          <div style={{ display:"flex", gap:24, flexWrap:"wrap", marginTop:10 }}>
            <div style={{ textAlign:"center" }}>
              <div style={{ color:C.muted, fontSize:".75rem", fontWeight:800, letterSpacing:1 }}>YOUR GUESS</div>
              <div style={{ fontFamily:FONT, fontSize:"1.5rem", color:C.text }}>{tlYearStr(guess)}</div>
            </div>
            <div style={{ textAlign:"center" }}>
              <div style={{ color:C.muted, fontSize:".75rem", fontWeight:800, letterSpacing:1 }}>ACTUAL YEAR</div>
              <div style={{ fontFamily:FONT, fontSize:"1.5rem", color:"#fff" }}>{tlYearStr(actual)}</div>
            </div>
            <div style={{ textAlign:"center" }}>
              <div style={{ color:C.muted, fontSize:".75rem", fontWeight:800, letterSpacing:1 }}>OFF BY</div>
              <div style={{ fontFamily:FONT, fontSize:"1.5rem", color: error === 0 ? "#22c55e" : C.text }}>
                {error === 0 ? "Exact! 🎯" : `${error} year${error===1?"":"s"}`}
              </div>
            </div>
          </div>
        </motion.div>

        {/* Points */}
        <motion.div initial={{scale:0.5,opacity:0}} animate={{scale:1,opacity:1}} transition={{type:"spring",stiffness:350,damping:20,delay:.1}}
          style={{ ...card, textAlign:"center", borderColor: heat, background: heat+"18" }}>
          <motion.div
            initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type:"spring", stiffness:400, damping:18, delay:.2 }}
            style={{ fontFamily:FONT, fontSize:"3.5rem", color: heat, lineHeight:1 }}>
            +{pts}
          </motion.div>
          <div style={{ color:C.muted, fontSize:".9rem" }}>points{pts===100?" — PERFECT! 🎯":pts>=80?" — Excellent! 🌟":pts>=40?" — Good guess! 👍":" — Keep trying! 💪"}</div>
          {/* heat bar */}
          <div style={{ height:10, background:C.border, borderRadius:999, marginTop:12, overflow:"hidden" }}>
            <motion.div
              initial={{ width:0 }} animate={{ width:`${pts}%` }}
              transition={{ duration:.8, ease:"easeOut", delay:.3 }}
              style={{ height:"100%", borderRadius:999, background:`linear-gradient(90deg,${heat}99,${heat})` }}
            />
          </div>
          <div style={{ display:"flex", justifyContent:"space-between", fontSize:".75rem", color:C.muted, marginTop:4 }}>
            <span>0</span><span>50</span><span>100</span>
          </div>
        </motion.div>

        {/* Round progress */}
        <div style={{ display:"flex", justifyContent:"center", gap:8 }}>
          {Array.from({length:6}).map((_,i) => (
            <div key={i} style={{ width:10, height:10, borderRadius:"50%",
              background: i < scores.length ? tlHeat(scores[i]) : C.border,
              boxShadow: i < scores.length ? `0 0 8px ${tlHeat(scores[i])}` : "none" }}
            />
          ))}
        </div>

        <motion.div initial={{opacity:0}} animate={{opacity:1}} transition={{delay:.5}} style={{ textAlign:"center" }}>
          <button data-testid="btn-timeline-next" style={{ ...btn(guesses.length >= 6 ? "#22c55e" : "#3b82f6", true), minWidth:180 }}
            onMouseEnter={e=>(e.currentTarget as HTMLElement).style.filter="brightness(1.15)"}
            onMouseLeave={e=>(e.currentTarget as HTMLElement).style.filter=""}
            onClick={next}>{guesses.length >= 6 ? "See Results 🏆" : "Next Event →"}</button>
        </motion.div>
      </div>
    );
  }

  // ── Results Screen ────────────────────────────────────────
  if (screen === "results") return (
    <div style={{ ...wrap, gap:10 }}>
      <motion.div initial={{opacity:0,y:-16}} animate={{opacity:1,y:0}} style={{ textAlign:"center" }}>
        <div style={{ fontFamily:FONT, fontSize:"1.1rem", color:C.muted }}>
          {isPractice ? "🔀 Practice" : `📅 ${tlDateLabel()}`}
        </div>
        <motion.div initial={{scale:0.5}} animate={{scale:1}} transition={{type:"spring",stiffness:260,damping:20,delay:.15}}
          style={{ fontFamily:FONT, fontSize:"3rem", color:C.yellow, lineHeight:1 }}>{total}<span style={{fontSize:"1.5rem",color:C.muted}}>/600</span></motion.div>
        <div style={{ fontSize:"1.8rem", letterSpacing:6, margin:"4px 0" }}>{scores.map(tlEmoji).join("")}</div>
      </motion.div>

      {/* Round-by-round */}
      <div style={{ ...card, padding:"12px 16px" }}>
        <div style={{ display:"grid", gridTemplateColumns:"1fr auto auto auto", gap:"6px 12px", fontSize:".8rem" }}>
          <div style={{ color:C.muted, fontWeight:800 }}>Event</div>
          <div style={{ color:C.muted, fontWeight:800 }}>Guess</div>
          <div style={{ color:C.muted, fontWeight:800 }}>Actual</div>
          <div style={{ color:C.muted, fontWeight:800 }}>Pts</div>
          {events.map((e, i) => {
            const g = guesses[i];
            const s = scores[i];
            if (g === undefined) return null;
            return [
              <motion.div key={`t${i}`} initial={{opacity:0,x:-10}} animate={{opacity:1,x:0}} transition={{delay:.1*i}}
                style={{ color:C.text, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis", maxWidth:300, fontWeight:700 }}>{e.title}</motion.div>,
              <motion.div key={`g${i}`} initial={{opacity:0}} animate={{opacity:1}} transition={{delay:.1*i+.05}}
                style={{ color:C.muted, textAlign:"right" }}>{tlYearStr(g)}</motion.div>,
              <motion.div key={`a${i}`} initial={{opacity:0}} animate={{opacity:1}} transition={{delay:.1*i+.05}}
                style={{ color:"#fff", textAlign:"right", fontWeight:800 }}>{tlYearStr(e.year)}</motion.div>,
              <motion.div key={`p${i}`} initial={{opacity:0,scale:.5}} animate={{opacity:1,scale:1}} transition={{delay:.1*i+.1}}
                style={{ color: tlHeat(s), fontFamily:FONT, textAlign:"right" }}>{s}</motion.div>,
            ];
          })}
        </div>
      </div>

      {/* Share + buttons */}
      <motion.div initial={{opacity:0,y:16}} animate={{opacity:1,y:0}} transition={{delay:.4}} style={{ display:"flex", gap:12, justifyContent:"center", flexWrap:"wrap" }}>
        <button data-testid="btn-timeline-share" style={{ ...btn(copied ? "#22c55e" : "#1d4ed8", true) }}
          onMouseEnter={e=>(e.currentTarget as HTMLElement).style.filter="brightness(1.15)"}
          onMouseLeave={e=>(e.currentTarget as HTMLElement).style.filter=""}
          onClick={copyShare}>{copied ? "✅ Copied!" : "📋 Share Result"}</button>
        <button data-testid="btn-timeline-again" style={{ ...btn(C.surface, true), border:`1px solid ${C.border}` }}
          onMouseEnter={e=>(e.currentTarget as HTMLElement).style.filter="brightness(1.2)"}
          onMouseLeave={e=>(e.currentTarget as HTMLElement).style.filter=""}
          onClick={startPractice}>🔀 Play Again (Practice)</button>
      </motion.div>
    </div>
  );

  return null;
}

/* ═══════════════════════════════════════════════════════════
   CONVINCE THE CLASS — DATA
═══════════════════════════════════════════════════════════ */
const CTC_TOPICS: { cat: string; emoji: string; motion: string }[] = [
  { cat:"School & Learning",    emoji:"🏫", motion:"Homework should be banned." },
  { cat:"School & Learning",    emoji:"🏫", motion:"School should start later in the morning." },
  { cat:"School & Learning",    emoji:"🏫", motion:"School uniform should be optional." },
  { cat:"School & Learning",    emoji:"🏫", motion:"PE should happen every day." },
  { cat:"School & Learning",    emoji:"🏫", motion:"Every class should have a class pet." },
  { cat:"School & Learning",    emoji:"🏫", motion:"Playtime should be longer every day." },
  { cat:"School & Learning",    emoji:"🏫", motion:"Spelling tests should be replaced with spelling games." },
  { cat:"School & Learning",    emoji:"🏫", motion:"Group work is better than working alone." },
  { cat:"School & Learning",    emoji:"🏫", motion:"Schools should have more learning through games." },
  { cat:"School & Learning",    emoji:"🏫", motion:"Pupils should choose their own reading books." },
  { cat:"School & Learning",    emoji:"🏫", motion:"Schools should have no detentions." },
  { cat:"School & Learning",    emoji:"🏫", motion:"Class rewards are better than individual rewards." },
  { cat:"Reading & Writing",    emoji:"📖", motion:"Books are better than films." },
  { cat:"Reading & Writing",    emoji:"📖", motion:"Short sentences can be more powerful than long ones." },
  { cat:"Reading & Writing",    emoji:"📖", motion:"Comics are real reading." },
  { cat:"Reading & Writing",    emoji:"📖", motion:"Poetry should be taught every week." },
  { cat:"Reading & Writing",    emoji:"📖", motion:"Writing by hand is better than typing." },
  { cat:"Reading & Writing",    emoji:"📖", motion:"Ideas matter more than spelling in writing." },
  { cat:"Reading & Writing",    emoji:"📖", motion:"Children should learn to debate in P4." },
  { cat:"Reading & Writing",    emoji:"📖", motion:"Listening is the most important communication skill." },
  { cat:"Reading & Writing",    emoji:"📖", motion:"Everyone should read a book every night." },
  { cat:"Reading & Writing",    emoji:"📖", motion:"Children should practise speaking in front of others every week." },
  { cat:"HWB & Emotions",       emoji:"💛", motion:"It's okay to feel angry." },
  { cat:"HWB & Emotions",       emoji:"💛", motion:"Actions matter more than apologies." },
  { cat:"HWB & Emotions",       emoji:"💛", motion:"Competition can help people try their best." },
  { cat:"HWB & Emotions",       emoji:"💛", motion:"Being kind is more important than being right." },
  { cat:"HWB & Emotions",       emoji:"💛", motion:"Friends should always forgive each other." },
  { cat:"HWB & Emotions",       emoji:"💛", motion:"Embarrassment helps us learn." },
  { cat:"HWB & Emotions",       emoji:"💛", motion:"Sometimes it's okay to take a break from friends." },
  { cat:"HWB & Emotions",       emoji:"💛", motion:"Competition makes people unkind." },
  { cat:"HWB & Emotions",       emoji:"💛", motion:"People should say what they feel, even if it's hard." },
  { cat:"HWB & Emotions",       emoji:"💛", motion:"Jealousy is a useful feeling." },
  { cat:"Digital Life",          emoji:"📱", motion:"Video games are a good hobby." },
  { cat:"Digital Life",          emoji:"📱", motion:"Social media does more harm than good." },
  { cat:"Digital Life",          emoji:"📱", motion:"Children should not have phones until high school." },
  { cat:"Digital Life",          emoji:"📱", motion:"AI tools can help learning." },
  { cat:"Digital Life",          emoji:"📱", motion:"YouTube is better than TV." },
  { cat:"Digital Life",          emoji:"📱", motion:"Children should have screen time limits every day." },
  { cat:"Digital Life",          emoji:"📱", motion:"Influencers have too much power." },
  { cat:"Digital Life",          emoji:"📱", motion:"Online bullying should have stronger consequences." },
  { cat:"Digital Life",          emoji:"📱", motion:"Children should learn to spot fake news in P4." },
  { cat:"Digital Life",          emoji:"📱", motion:"Apps should not be allowed to collect children's data." },
  { cat:"Environment",           emoji:"🌿", motion:"Single-use plastic should be banned." },
  { cat:"Environment",           emoji:"🌿", motion:"Wild animals should not be kept in zoos." },
  { cat:"Environment",           emoji:"🌿", motion:"Planting trees is one of the best ways to help the planet." },
  { cat:"Environment",           emoji:"🌿", motion:"Everyone should have a meat-free day each week." },
  { cat:"Environment",           emoji:"🌿", motion:"Cars should be banned near school gates at pick-up time." },
  { cat:"Environment",           emoji:"🌿", motion:"Fast fashion does more harm than good." },
  { cat:"Environment",           emoji:"🌿", motion:"Fizzy drinks should be banned in schools." },
  { cat:"Environment",           emoji:"🌿", motion:"Animals should never be used for entertainment." },
  { cat:"Environment",           emoji:"🌿", motion:"Everyone should pick up litter once a week." },
  { cat:"Animals & Pets",        emoji:"🐾", motion:"Every family should have a pet." },
  { cat:"Animals & Pets",        emoji:"🐾", motion:"Animal testing should be banned completely." },
  { cat:"Animals & Pets",        emoji:"🐾", motion:"People should adopt pets instead of buying them." },
  { cat:"Animals & Pets",        emoji:"🐾", motion:"Cats should be kept indoors to protect wildlife." },
  { cat:"Animals & Pets",        emoji:"🐾", motion:"Wild animals should never be kept as pets." },
  { cat:"Animals & Pets",        emoji:"🐾", motion:"Dogs should be on leads in parks." },
  { cat:"Animals & Pets",        emoji:"🐾", motion:"Horses should not be used for racing." },
  { cat:"Animals & Pets",        emoji:"🐾", motion:"Animals should have the same rights as humans." },
  { cat:"Food & Health",         emoji:"🍎", motion:"Breakfast is the most important meal of the day." },
  { cat:"Food & Health",         emoji:"🍎", motion:"School meals should always include a vegetarian option." },
  { cat:"Food & Health",         emoji:"🍎", motion:"Children should drink water during lessons." },
  { cat:"Food & Health",         emoji:"🍎", motion:"Energy drinks should be banned for children." },
  { cat:"Food & Health",         emoji:"🍎", motion:"Advertising junk food to children should be banned." },
  { cat:"Food & Health",         emoji:"🍎", motion:"Packed lunches are better than school dinners." },
  { cat:"Food & Health",         emoji:"🍎", motion:"Sleep is more important than screen time." },
  { cat:"Food & Health",         emoji:"🍎", motion:"Sports clubs should be free for all children." },
  { cat:"Sports & Play",         emoji:"⚽", motion:"Competitive sports are good for children." },
  { cat:"Sports & Play",         emoji:"⚽", motion:"Outdoor play is better than indoor play." },
  { cat:"Sports & Play",         emoji:"⚽", motion:"Art is as important as maths and literacy." },
  { cat:"Sports & Play",         emoji:"⚽", motion:"Rain should not stop outdoor play." },
  { cat:"Sports & Play",         emoji:"⚽", motion:"Music lessons should be free for everyone." },
  { cat:"Sports & Play",         emoji:"⚽", motion:"Board games should be part of learning time." },
  { cat:"Sports & Play",         emoji:"⚽", motion:"Sports stars should be paid less than nurses and teachers." },
  { cat:"Sports & Play",         emoji:"⚽", motion:"Risky play is important for learning." },
  { cat:"Community & Scotland",  emoji:"🏴󠁧󠁢󠁳󠁣󠁴󠁿", motion:"Libraries are one of the most important places in a town." },
  { cat:"Community & Scotland",  emoji:"🏴󠁧󠁢󠁳󠁣󠁴󠁿", motion:"People should learn more Scots words in school." },
  { cat:"Community & Scotland",  emoji:"🏴󠁧󠁢󠁳󠁣󠁴󠁿", motion:"Children should have a say in local decisions." },
  { cat:"Community & Scotland",  emoji:"🏴󠁧󠁢󠁳󠁣󠁴󠁿", motion:"Rules are important even when no one is watching." },
  { cat:"Community & Scotland",  emoji:"🏴󠁧󠁢󠁳󠁣󠁴󠁿", motion:"Everyone should do a random act of kindness each week." },
  { cat:"Community & Scotland",  emoji:"🏴󠁧󠁢󠁳󠁣󠁴󠁿", motion:"Scotland should have more renewable energy like wind and tidal." },
  { cat:"Community & Scotland",  emoji:"🏴󠁧󠁢󠁳󠁣󠁴󠁿", motion:"People should say hello to neighbours more often." },
  { cat:"Science & Curiosity",   emoji:"🔬", motion:"Space exploration is worth the money." },
  { cat:"Science & Curiosity",   emoji:"🔬", motion:"Animals can feel emotions like humans do." },
  { cat:"Science & Curiosity",   emoji:"🔬", motion:"Robots will help people more than they harm them." },
  { cat:"Science & Curiosity",   emoji:"🔬", motion:"Dinosaurs are more interesting than modern animals." },
  { cat:"Science & Curiosity",   emoji:"🔬", motion:"Aliens might exist." },
  { cat:"Science & Curiosity",   emoji:"🔬", motion:"Robots should never replace human jobs." },
  { cat:"Science & Curiosity",   emoji:"🔬", motion:"We should spend more money on saving oceans than exploring space." },
  { cat:"Science & Curiosity",   emoji:"🔬", motion:"Science experiments are the best way to learn science." },
];

const CTC_CATS = ["All", ...Array.from(new Set(CTC_TOPICS.map(t => t.cat)))];

const CTC_STEMS: Record<string,string> = {
  support:   "I agree because ___.",
  core:      "I think ___ because ___.",
  challenge: "I believe ___ because ___, which means ___.",
};

const CTC_UPGRADES = [
  { emoji:"⭐", label:"Strong adjective",           hint:'Add a powerful describing word — swap "bad" for "devastating"' },
  { emoji:"🧠", label:"More detail",                hint:"Explain your reason further — zoom in and go deeper!" },
  { emoji:"🔗", label:"Connective",                 hint:'Add: "so" / "therefore" / "which means" / "as a result"' },
  { emoji:"👀", label:"Real-life example",          hint:"Give a real example that proves your point — name it!" },
  { emoji:"🎯", label:"Counterargument + rebuttal", hint:'Start: "Some people think ___, but actually ___"' },
];

const CTC_POWERUPS = [
  { emoji:"🃏", label:"Example Boost",  desc:"Must add a real-life example right now!" },
  { emoji:"🧱", label:"Stronger Word",  desc:"Swap one weak word for a much more powerful one!" },
  { emoji:"🔄", label:"Flip It",        desc:"Take the opponent's reason and make it YOUR reason!" },
  { emoji:"🛡",  label:"Respect Shield", desc:'Must begin: "I understand that ___, but…"' },
];

const CTC_POINT_TYPES = [
  { key:"reason",     label:"Clear reason" },
  { key:"evidence",   label:"Evidence / example" },
  { key:"connective", label:"Uses connective" },
  { key:"rebuttal",   label:"Respectful rebuttal" },
  { key:"upgrade",    label:"Best upgrade" },
];

const CTC_QUIET_IDEAS = [
  "One reason might be…",
  "This matters because…",
  "An example is…",
  "Some people think… but…",
];

/* ═══════════════════════════════════════════════════════════
   CONVINCE THE CLASS — COMPONENT
═══════════════════════════════════════════════════════════ */
function ConvinceTheClass() {
  type CtcScreen = "topic"|"vote1"|"reason"|"upgrade"|"steal"|"vote2"|"writing";
  type StemLevel = "support"|"core"|"challenge";

  const [screen,          setScreen]         = useState<CtcScreen>("topic");
  const [selectedMotion,  setSelectedMotion] = useState("");
  const [customMotion,    setCustomMotion]   = useState("");
  const [catFilter,    setCatFilter]   = useState("All");
  const [vote1,        setVote1]       = useState({agree:0,disagree:0,unsure:0});
  const [vote2,        setVote2]       = useState({agree:0,disagree:0,unsure:0});
  const [stemLevel,    setStemLevel]   = useState<StemLevel>("core");
  const [agreeScore,   setAgreeScore]  = useState(0);
  const [disagreeScore,setDisagreeScore]=useState(0);
  const [agreePU,      setAgreePU]     = useState([2,2,2,2]);
  const [disagreePU,   setDisagreePU]  = useState([2,2,2,2]);
  const [quietOpen,    setQuietOpen]   = useState(false);
  const [thinkRunning, setThinkRunning]= useState(false);
  const [thinkSecs,    setThinkSecs]   = useState(30);
  const [overlay,      setOverlay]     = useState<string|null>(null);

  const thinkRef   = useRef<ReturnType<typeof setInterval>|null>(null);
  const overlayRef = useRef<ReturnType<typeof setTimeout>|null>(null);

  const activeMotion = customMotion.trim() || selectedMotion;
  const mindChanges  = Math.abs(vote2.agree-vote1.agree) + Math.abs(vote2.disagree-vote1.disagree) + Math.abs(vote2.unsure-vote1.unsure);

  useEffect(() => {
    if (thinkRunning) {
      thinkRef.current = setInterval(() => {
        setThinkSecs(s => {
          if (s <= 1) { setThinkRunning(false); return 30; }
          return s - 1;
        });
      }, 1000);
    } else {
      if (thinkRef.current) clearInterval(thinkRef.current);
    }
    return () => { if (thinkRef.current) clearInterval(thinkRef.current); };
  }, [thinkRunning]);

  function showOverlay(text: string) {
    setOverlay(text);
    if (overlayRef.current) clearTimeout(overlayRef.current);
    overlayRef.current = setTimeout(() => setOverlay(null), 3500);
  }

  function resetAll() {
    setScreen("topic"); setSelectedMotion(""); setCustomMotion(""); setCatFilter("All");
    setVote1({agree:0,disagree:0,unsure:0}); setVote2({agree:0,disagree:0,unsure:0});
    setStemLevel("core"); setAgreeScore(0); setDisagreeScore(0);
    setAgreePU([2,2,2,2]); setDisagreePU([2,2,2,2]);
    setQuietOpen(false); setThinkRunning(false); setThinkSecs(30); setOverlay(null);
  }

  const filteredTopics = catFilter === "All" ? CTC_TOPICS : CTC_TOPICS.filter(t => t.cat === catFilter);

  /* ── shared styles ── */
  const wrap:  React.CSSProperties = { width:"100%", height:"100%", overflow:"hidden", display:"flex", flexDirection:"column", position:"relative" };
  const card:  React.CSSProperties = { background:C.surface, border:`1px solid ${C.border}`, borderRadius:18, padding:"12px 18px" };
  const bCard: React.CSSProperties = { ...card, borderColor:"#f4d35e", borderWidth:2 };

  const roundBadge = (label: string) => (
    <div style={{ flexShrink:0, marginBottom:8 }}>
      <span style={{ background:`${C.blue}22`, color:C.blue, border:`1px solid ${C.blue}55`, borderRadius:999, padding:"3px 16px", fontFamily:FONT, fontSize:"1rem" }}>{label}</span>
    </div>
  );

  const motionBar = (
    <div style={{ ...bCard, marginBottom:10, flexShrink:0 }}>
      <p style={{ fontFamily:FONT, fontSize:"1.6rem", color:"#f4d35e", margin:0, lineHeight:1.25 }}>{activeMotion}</p>
    </div>
  );

  const nextBtn = (label: string, cb: () => void, tid?: string) => (
    <button data-testid={tid} onClick={cb}
      style={{ background:C.blue, border:"none", borderRadius:14, padding:"11px 28px", fontFamily:FONT, fontSize:"1.25rem", color:"#fff", cursor:"pointer", flexShrink:0, marginLeft:"auto", display:"block", boxShadow:`0 4px 16px ${C.blue}44` }}
      onMouseEnter={e => (e.currentTarget as HTMLElement).style.filter="brightness(1.18)"}
      onMouseLeave={e => (e.currentTarget as HTMLElement).style.filter=""}>
      {label}
    </button>
  );

  /* ── Points panel (screens 3-5) ── */
  const renderPointsPanel = () => (
    <div style={{ display:"flex", flexDirection:"column", gap:8, height:"100%", overflow:"hidden" }}>
      {/* Scores */}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, flexShrink:0 }}>
        <div style={{ ...card, textAlign:"center", borderColor:C.green }}>
          <div style={{ fontFamily:FONT, fontSize:".8rem", color:C.green }}>✅ AGREE</div>
          <motion.div key={agreeScore} initial={{scale:1.3}} animate={{scale:1}}
            style={{ fontFamily:FONT, fontSize:"3rem", color:C.green, lineHeight:1.1 }}>{agreeScore}</motion.div>
        </div>
        <div style={{ ...card, textAlign:"center", borderColor:C.red }}>
          <div style={{ fontFamily:FONT, fontSize:".8rem", color:C.red }}>❌ DISAGREE</div>
          <motion.div key={disagreeScore} initial={{scale:1.3}} animate={{scale:1}}
            style={{ fontFamily:FONT, fontSize:"3rem", color:C.red, lineHeight:1.1 }}>{disagreeScore}</motion.div>
        </div>
      </div>
      {/* Point buttons */}
      <div style={{ ...card, flexShrink:0 }}>
        <div style={{ fontFamily:FONT, fontSize:".78rem", color:C.muted, marginBottom:6, textAlign:"center", letterSpacing:.5 }}>AWARD POINTS</div>
        {CTC_POINT_TYPES.map(pt => (
          <div key={pt.key} style={{ display:"grid", gridTemplateColumns:"44px 1fr 44px", alignItems:"center", gap:4, marginBottom:5 }}>
            <button data-testid={`btn-agree-${pt.key}`} onClick={() => setAgreeScore(s => s+1)}
              style={{ background:`${C.green}22`, border:`1px solid ${C.green}55`, borderRadius:8, padding:"5px 0", color:C.green, fontFamily:FONT, fontSize:".9rem", cursor:"pointer" }}>+1</button>
            <span style={{ fontFamily:"Nunito,sans-serif", fontSize:".78rem", color:C.muted, textAlign:"center", lineHeight:1.2 }}>{pt.label}</span>
            <button data-testid={`btn-disagree-${pt.key}`} onClick={() => setDisagreeScore(s => s+1)}
              style={{ background:`${C.red}22`, border:`1px solid ${C.red}55`, borderRadius:8, padding:"5px 0", color:C.red, fontFamily:FONT, fontSize:".9rem", cursor:"pointer" }}>+1</button>
          </div>
        ))}
      </div>
      {/* Power-ups */}
      <div style={{ ...card, flex:1, overflowY:"auto" }}>
        <div style={{ fontFamily:FONT, fontSize:".78rem", color:C.muted, marginBottom:6, textAlign:"center", letterSpacing:.5 }}>⚡ POWER-UPS (tap to activate)</div>
        {CTC_POWERUPS.map((pu,i) => (
          <div key={i} style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:5, marginBottom:5 }}>
            <button disabled={agreePU[i]===0} data-testid={`btn-agree-pu-${i}`}
              onClick={() => { setAgreePU(p => p.map((v,j) => j===i ? Math.max(0,v-1) : v)); showOverlay(`${pu.emoji} ${pu.label}\n${pu.desc}`); }}
              style={{ background:`${C.green}18`, border:`1px solid ${agreePU[i]>0?C.green+"55":C.border}`, borderRadius:8, padding:"4px 6px", color:agreePU[i]>0?C.green:C.muted, fontFamily:"Nunito,sans-serif", fontSize:".72rem", cursor:agreePU[i]>0?"pointer":"not-allowed", opacity:agreePU[i]>0?1:.4 }}>
              {pu.emoji} {pu.label} <span style={{ background:`${C.green}33`, borderRadius:999, padding:"0 5px" }}>{agreePU[i]}</span>
            </button>
            <button disabled={disagreePU[i]===0} data-testid={`btn-disagree-pu-${i}`}
              onClick={() => { setDisagreePU(p => p.map((v,j) => j===i ? Math.max(0,v-1) : v)); showOverlay(`${pu.emoji} ${pu.label}\n${pu.desc}`); }}
              style={{ background:`${C.red}18`, border:`1px solid ${disagreePU[i]>0?C.red+"55":C.border}`, borderRadius:8, padding:"4px 6px", color:disagreePU[i]>0?C.red:C.muted, fontFamily:"Nunito,sans-serif", fontSize:".72rem", cursor:disagreePU[i]>0?"pointer":"not-allowed", opacity:disagreePU[i]>0?1:.4 }}>
              {pu.emoji} {pu.label} <span style={{ background:`${C.red}33`, borderRadius:999, padding:"0 5px" }}>{disagreePU[i]}</span>
            </button>
          </div>
        ))}
      </div>
    </div>
  );

  /* ── Upgrade ladder buttons ── */
  const renderUpgradeBtns = () => (
    <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
      {CTC_UPGRADES.map((u,i) => (
        <button key={i} data-testid={`btn-upgrade-${i}`}
          onClick={() => showOverlay(`${u.emoji} ${u.label}\n👉 ${u.hint}`)}
          style={{ ...card, display:"flex", alignItems:"center", gap:14, cursor:"pointer", textAlign:"left", transition:"border-color .15s,background .15s" }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor=C.blue; (e.currentTarget as HTMLElement).style.background="#1a3050"; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor=C.border; (e.currentTarget as HTMLElement).style.background=C.surface; }}>
          <span style={{ fontSize:"2rem", flexShrink:0 }}>{u.emoji}</span>
          <div>
            <div style={{ fontFamily:FONT, fontSize:"1.25rem", color:"#fff" }}>{u.label}</div>
            <div style={{ fontFamily:"Nunito,sans-serif", fontSize:".82rem", color:C.muted }}>{u.hint}</div>
          </div>
        </button>
      ))}
    </div>
  );

  /* ── Screen: Topic Picker ── */
  const renderTopic = () => (
    <div style={{ ...wrap }}>
      <div style={{ textAlign:"center", marginBottom:10, flexShrink:0 }}>
        <div style={{ fontSize:"2.8rem", lineHeight:1 }}>🗣</div>
        <h2 style={{ fontFamily:FONT, fontSize:"2.2rem", color:C.blue, margin:"2px 0 0" }}>Convince the Class</h2>
        <p style={{ fontFamily:"Nunito,sans-serif", color:C.muted, margin:"2px 0 0", fontSize:"1rem" }}>Pick a motion — then debate it with the whole class!</p>
      </div>
      <div style={{ display:"flex", flexWrap:"wrap", gap:5, marginBottom:8, flexShrink:0 }}>
        {CTC_CATS.map(cat => (
          <button key={cat} data-testid={`btn-cat-${cat}`} onClick={() => setCatFilter(cat)}
            style={{ background:catFilter===cat?C.blue:"transparent", border:`1px solid ${catFilter===cat?C.blue:C.border}`, borderRadius:999, padding:"4px 12px", fontFamily:"Nunito,sans-serif", fontSize:".82rem", color:catFilter===cat?"#fff":C.muted, cursor:"pointer" }}>
            {cat}
          </button>
        ))}
      </div>
      <div style={{ flex:1, minHeight:0, overflowY:"auto", display:"flex", flexDirection:"column", gap:5, marginBottom:8 }}>
        {filteredTopics.map((t,i) => (
          <button key={i} data-testid={`btn-motion-${i}`}
            onClick={() => { setSelectedMotion(t.motion); setCustomMotion(""); }}
            style={{ background:selectedMotion===t.motion&&!customMotion?"#1c3a5e":C.surface, border:`2px solid ${selectedMotion===t.motion&&!customMotion?"#f4d35e":C.border}`, borderRadius:14, padding:"10px 16px", cursor:"pointer", textAlign:"left", display:"flex", alignItems:"center", gap:12, flexShrink:0, transition:"border-color .12s,background .12s" }}>
            <span style={{ fontSize:"1.4rem" }}>{t.emoji}</span>
            <span style={{ fontFamily:FONT, fontSize:"1.2rem", color:"#fff", lineHeight:1.3 }}>{t.motion}</span>
          </button>
        ))}
      </div>
      <div style={{ flexShrink:0, display:"flex", flexDirection:"column", gap:7 }}>
        <input data-testid="input-custom-motion" type="text" value={customMotion}
          onChange={e => { setCustomMotion(e.target.value); if (e.target.value) setSelectedMotion(""); }}
          placeholder="Or type your own motion here…"
          style={{ background:C.surface, border:`2px solid ${customMotion?"#f4d35e":C.border}`, borderRadius:14, padding:"11px 16px", fontFamily:FONT, fontSize:"1.15rem", color:"#fff", outline:"none", width:"100%", boxSizing:"border-box" }} />
        <div style={{ display:"flex", gap:8 }}>
          <button data-testid="btn-random-motion"
            onClick={() => { const r=CTC_TOPICS[Math.floor(Math.random()*CTC_TOPICS.length)]; setSelectedMotion(r.motion); setCustomMotion(""); setCatFilter("All"); }}
            style={{ background:C.surface, border:`1px solid ${C.border}`, borderRadius:12, padding:"10px 16px", fontFamily:FONT, fontSize:"1.1rem", color:C.muted, cursor:"pointer" }}>
            🎲 Random
          </button>
          <button data-testid="btn-start-debate" disabled={!activeMotion} onClick={() => setScreen("vote1")}
            style={{ flex:1, background:activeMotion?C.green:"transparent", border:"none", borderRadius:12, padding:"10px 20px", fontFamily:FONT, fontSize:"1.3rem", color:activeMotion?"#fff":C.muted, cursor:activeMotion?"pointer":"not-allowed", opacity:activeMotion?1:.5, transition:"background .15s" }}>
            Start Debate →
          </button>
        </div>
      </div>
    </div>
  );

  /* ── Screen: Vote 1 ── */
  const renderVote1 = () => {
    const vBtn = (label: string, k: "agree"|"disagree"|"unsure", col: string, tid: string) => (
      <button data-testid={tid} onClick={() => setVote1(v => ({...v,[k]:v[k]+1}))}
        style={{ background:`${col}22`, border:`2px solid ${col}44`, borderRadius:20, padding:"14px 10px", cursor:"pointer", display:"flex", flexDirection:"column", alignItems:"center", gap:4, flex:1, transition:"background .12s,border-color .12s" }}
        onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background=col+"44"; (e.currentTarget as HTMLElement).style.borderColor=col; }}
        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background=col+"22"; (e.currentTarget as HTMLElement).style.borderColor=col+"44"; }}>
        <span style={{ fontFamily:FONT, fontSize:"2.2rem" }}>{label}</span>
        <motion.span key={vote1[k]} initial={{scale:1.4,color:"#fff"}} animate={{scale:1,color:col}}
          style={{ fontFamily:FONT, fontSize:"4rem", lineHeight:1 }}>{vote1[k]}</motion.span>
        <span style={{ fontFamily:"Nunito,sans-serif", fontSize:".85rem", color:col, opacity:.8 }}>votes</span>
      </button>
    );
    return (
      <div style={{ ...wrap, gap:8 }}>
        {roundBadge("Round 1 of 5 · Pick a Side")}
        {motionBar}
        <p style={{ fontFamily:"Nunito,sans-serif", color:C.muted, fontSize:".92rem", margin:0, flexShrink:0 }}>Ask for hands — tap to count each vote</p>
        <div style={{ display:"flex", gap:10, flex:1, minHeight:0 }}>
          {vBtn("✅ Agree","agree",C.green,"btn-vote1-agree")}
          {vBtn("❌ Disagree","disagree",C.red,"btn-vote1-disagree")}
          {vBtn("🤔 Unsure","unsure",C.amber,"btn-vote1-unsure")}
        </div>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", flexShrink:0 }}>
          <span style={{ fontFamily:"Nunito,sans-serif", color:C.muted, fontSize:".9rem" }}>
            Total: <strong style={{color:C.text}}>{vote1.agree+vote1.disagree+vote1.unsure}</strong>
          </span>
          {nextBtn("Round 2 →", () => setScreen("reason"), "btn-vote1-next")}
        </div>
      </div>
    );
  };

  /* ── Screen: Reason (Round 2) ── */
  const renderReason = () => {
    const stemCols: Record<string,string> = { support:C.green, core:C.blue, challenge:C.purple };
    const sc = stemCols[stemLevel];
    return (
      <div style={{ ...wrap }}>
        {roundBadge("Round 2 of 5 · Build One Reason")}
        <div style={{ flex:1, minHeight:0, display:"grid", gridTemplateColumns:"56% 44%", gap:10 }}>
          {/* Left */}
          <div style={{ display:"flex", flexDirection:"column", gap:7, overflow:"hidden" }}>
            <p style={{ fontFamily:FONT, fontSize:".9rem", color:"#f4d35e", margin:0, flexShrink:0 }}>"{activeMotion}"</p>
            {/* Stem level selector */}
            <div style={{ display:"flex", gap:7, flexShrink:0 }}>
              {(["support","core","challenge"] as const).map(lvl => (
                <button key={lvl} data-testid={`btn-stem-${lvl}`} onClick={() => setStemLevel(lvl)}
                  style={{ flex:1, background:stemLevel===lvl?`${stemCols[lvl]}33`:"transparent", border:`2px solid ${stemLevel===lvl?stemCols[lvl]:C.border}`, borderRadius:12, padding:"8px 4px", fontFamily:FONT, fontSize:".9rem", color:stemLevel===lvl?stemCols[lvl]:C.muted, cursor:"pointer", transition:"all .12s" }}>
                  {lvl==="support"?"⭐ Support":lvl==="core"?"🌟 Core":"💫 Challenge"}
                </button>
              ))}
            </div>
            {/* Stem display */}
            <div style={{ ...card, background:`${sc}15`, border:`2px solid ${sc}66`, flexShrink:0 }}>
              <p style={{ fontFamily:FONT, fontSize:"1.7rem", color:sc, margin:0, lineHeight:1.45 }}>
                {CTC_STEMS[stemLevel].split("___").map((part,i,arr) => (
                  <span key={i}>{part}{i<arr.length-1&&<span style={{color:"#fff888",textDecoration:"underline dotted"}}> ___ </span>}</span>
                ))}
              </p>
            </div>
            <p style={{ fontFamily:"Nunito,sans-serif", fontSize:".88rem", color:C.muted, margin:0, flexShrink:0 }}>
              One sentence only · Must include <strong style={{color:"#f4d35e"}}>"because"</strong>
            </p>
            {/* Quiet Ideas */}
            <div style={{ flexShrink:0 }}>
              <button data-testid="btn-quiet-ideas" onClick={() => setQuietOpen(q => !q)}
                style={{ ...card, background:"transparent", borderRadius:10, padding:"7px 14px", fontFamily:FONT, fontSize:".95rem", color:C.muted, cursor:"pointer", width:"auto" }}>
                {quietOpen?"▲ Hide Quiet Ideas":"👂 Quiet Ideas — show starters"}
              </button>
              {quietOpen && (
                <div style={{ display:"flex", flexDirection:"column", gap:5, marginTop:6 }}>
                  {CTC_QUIET_IDEAS.map((s,i) => (
                    <div key={i} style={{ ...card, padding:"8px 14px", background:"#152840" }}>
                      <span style={{ fontFamily:FONT, fontSize:"1.1rem", color:"#a8d8f0" }}>{s}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            {/* Think Time */}
            <div style={{ ...card, display:"flex", alignItems:"center", gap:14, flexShrink:0, marginTop:"auto" }}>
              <button data-testid="btn-think-time"
                onClick={() => { if (thinkRunning) { setThinkRunning(false); setThinkSecs(30); } else setThinkRunning(true); }}
                style={{ background:thinkRunning?`${C.red}33`:`${C.blue}33`, border:`2px solid ${thinkRunning?C.red:C.blue}`, borderRadius:10, padding:"8px 14px", fontFamily:FONT, fontSize:"1rem", color:thinkRunning?C.red:C.blue, cursor:"pointer" }}>
                {thinkRunning?"⏹ Stop":"⏱ Think Time"}
              </button>
              <motion.span
                animate={{ color: thinkSecs<=10&&thinkRunning ? C.red : C.blue }}
                style={{ fontFamily:FONT, fontSize:"2.8rem", minWidth:56, lineHeight:1 }}>
                {thinkRunning ? thinkSecs : "30"}s
              </motion.span>
              {!thinkRunning && <span style={{ fontFamily:"Nunito,sans-serif", color:C.muted, fontSize:".85rem" }}>30 seconds silent think</span>}
            </div>
          </div>
          {/* Right — points */}
          {renderPointsPanel()}
        </div>
        <div style={{ marginTop:8, flexShrink:0 }}>{nextBtn("Round 3 →", () => setScreen("upgrade"), "btn-reason-next")}</div>
      </div>
    );
  };

  /* ── Screen: Upgrade (Round 3) ── */
  const renderUpgrade = () => (
    <div style={{ ...wrap }}>
      {roundBadge("Round 3 of 5 · Upgrade the Reason")}
      <div style={{ flex:1, minHeight:0, display:"grid", gridTemplateColumns:"56% 44%", gap:10 }}>
        <div style={{ display:"flex", flexDirection:"column", gap:8, overflow:"hidden" }}>
          <p style={{ fontFamily:FONT, fontSize:".9rem", color:"#f4d35e", margin:0, flexShrink:0 }}>"{activeMotion}"</p>
          <div style={{ ...card, background:"#0f2540", border:`2px solid ${C.blue}55`, flexShrink:0 }}>
            <p style={{ fontFamily:FONT, fontSize:"1.25rem", color:C.blue, margin:"0 0 3px" }}>🚀 Make your reason EVEN BETTER!</p>
            <p style={{ fontFamily:"Nunito,sans-serif", fontSize:".85rem", color:C.muted, margin:0 }}>Tap an upgrade — the class adds it to their reason</p>
          </div>
          <div style={{ ...card, padding:"8px 14px", background:"#0d1f14", flexShrink:0 }}>
            <p style={{ fontFamily:"Nunito,sans-serif", fontSize:".82rem", color:C.muted, margin:0 }}>
              e.g. "Homework should be banned because it is boring."<br/>
              → <span style={{color:"#a8f0b4"}}>"…because it can be stressful after a long school day, so children feel tired and fed up."</span>
            </p>
          </div>
          <div style={{ flex:1, minHeight:0, overflowY:"auto" }}>
            {renderUpgradeBtns()}
          </div>
        </div>
        {renderPointsPanel()}
      </div>
      <div style={{ marginTop:8, flexShrink:0 }}>{nextBtn("Round 4 →", () => setScreen("steal"), "btn-upgrade-next")}</div>
    </div>
  );

  /* ── Screen: Steal & Improve (Round 4) ── */
  const renderSteal = () => (
    <div style={{ ...wrap }}>
      {roundBadge("Round 4 of 5 · Steal & Improve")}
      <div style={{ flex:1, minHeight:0, display:"grid", gridTemplateColumns:"56% 44%", gap:10 }}>
        <div style={{ display:"flex", flexDirection:"column", gap:8, overflow:"hidden" }}>
          <div style={{ ...card, border:`2px solid #f4d35e`, background:"#1a2008", flexShrink:0 }}>
            <p style={{ fontFamily:FONT, fontSize:"1.7rem", color:"#f4d35e", margin:"0 0 5px", lineHeight:1.3 }}>🔄 The AGREE SIDE must take the DISAGREE side's best reason…</p>
            <p style={{ fontFamily:FONT, fontSize:"1.3rem", color:"#c8f59a", margin:"0 0 4px" }}>…and make it EVEN STRONGER! 💪</p>
            <p style={{ fontFamily:"Nunito,sans-serif", fontSize:".9rem", color:C.muted, margin:0 }}>Even if you disagree — be fair and improve the argument!</p>
          </div>
          <p style={{ fontFamily:FONT, fontSize:"1rem", color:C.muted, margin:0, flexShrink:0 }}>Use these upgrades for reference:</p>
          <div style={{ flex:1, minHeight:0, overflowY:"auto" }}>
            {renderUpgradeBtns()}
          </div>
        </div>
        {renderPointsPanel()}
      </div>
      <div style={{ marginTop:8, flexShrink:0 }}>{nextBtn("Round 5 →", () => setScreen("vote2"), "btn-steal-next")}</div>
    </div>
  );

  /* ── Screen: Final Vote (Round 5) ── */
  const renderVote2 = () => {
    const vBtn2 = (label: string, k: "agree"|"disagree"|"unsure", col: string, tid: string) => (
      <button data-testid={tid} onClick={() => setVote2(v => ({...v,[k]:v[k]+1}))}
        style={{ background:`${col}22`, border:`2px solid ${col}44`, borderRadius:18, padding:"12px 8px", cursor:"pointer", display:"flex", flexDirection:"column", alignItems:"center", gap:3, flex:1, transition:"background .12s" }}
        onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background=col+"44"; (e.currentTarget as HTMLElement).style.borderColor=col; }}
        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background=col+"22"; (e.currentTarget as HTMLElement).style.borderColor=col+"44"; }}>
        <span style={{ fontFamily:FONT, fontSize:"1.8rem" }}>{label}</span>
        <motion.span key={vote2[k]} initial={{scale:1.4,color:"#fff"}} animate={{scale:1,color:col}}
          style={{ fontFamily:FONT, fontSize:"3.5rem", lineHeight:1 }}>{vote2[k]}</motion.span>
      </button>
    );
    return (
      <div style={{ ...wrap, gap:8 }}>
        {roundBadge("Round 5 of 5 · Final Vote")}
        {motionBar}
        <div style={{ display:"flex", gap:10, flex:1, minHeight:0 }}>
          <div style={{ display:"flex", flexDirection:"column", gap:7, flex:"0 0 54%" }}>
            <div style={{ display:"flex", gap:8, flex:1 }}>
              {vBtn2("✅ Agree","agree",C.green,"btn-vote2-agree")}
              {vBtn2("❌ Disagree","disagree",C.red,"btn-vote2-disagree")}
              {vBtn2("🤔 Unsure","unsure",C.amber,"btn-vote2-unsure")}
            </div>
            <span style={{ fontFamily:"Nunito,sans-serif", color:C.muted, fontSize:".88rem" }}>
              Total: <strong style={{color:C.text}}>{vote2.agree+vote2.disagree+vote2.unsure}</strong>
            </span>
          </div>
          <div style={{ flex:1, display:"flex", flexDirection:"column", gap:8 }}>
            <div style={{ ...card, flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:6 }}>
              <motion.div key={mindChanges} initial={{scale:1.35}} animate={{scale:1}}
                style={{ fontFamily:FONT, fontSize:"3.5rem", color:C.yellow, lineHeight:1 }}>🔄 {mindChanges}</motion.div>
              <div style={{ fontFamily:FONT, fontSize:"1.2rem", color:C.muted }}>minds changed!</div>
              <div style={{ fontFamily:"Nunito,sans-serif", fontSize:".85rem", color:C.muted, textAlign:"center" }}>Most mind-changes wins — not loudness! 🧠</div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, width:"100%", marginTop:4 }}>
                <div style={{ ...card, padding:"8px", textAlign:"center" }}>
                  <div style={{ fontFamily:"Nunito,sans-serif", fontSize:".72rem", color:C.muted }}>Start</div>
                  <div style={{ fontFamily:FONT, fontSize:".9rem", color:C.text }}>✅{vote1.agree} ❌{vote1.disagree} 🤔{vote1.unsure}</div>
                </div>
                <div style={{ ...card, padding:"8px", textAlign:"center" }}>
                  <div style={{ fontFamily:"Nunito,sans-serif", fontSize:".72rem", color:C.muted }}>Final</div>
                  <div style={{ fontFamily:FONT, fontSize:".9rem", color:C.text }}>✅{vote2.agree} ❌{vote2.disagree} 🤔{vote2.unsure}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
        {nextBtn("See Writing Frame →", () => setScreen("writing"), "btn-vote2-next")}
      </div>
    );
  };

  /* ── Screen: Writing Frame ── */
  const renderWriting = () => {
    const frameRows = [
      { color:"#3b82f6", label:"POINT",           text: activeMotion },
      { color:C.green,   label:"REASON",          text: CTC_STEMS[stemLevel].replace("___","…") },
      { color:"#f4d35e", label:"EXAMPLE",         text: "For example, …" },
      { color:C.orange,  label:"COUNTERARGUMENT", text: "Some people think …, but …" },
      { color:C.red,     label:"CONCLUSION",      text: "Therefore, …" },
    ];
    const copyFrame = () => {
      const txt = `📝 CONVINCE THE CLASS\n\nMotion: ${activeMotion}\n\n` +
        frameRows.map(r => `${r.label}: ${r.text}`).join("\n") +
        `\n\n✅ Agree: ${agreeScore} pts  ❌ Disagree: ${disagreeScore} pts  🔄 ${mindChanges} minds changed`;
      navigator.clipboard.writeText(txt).catch(() => {});
    };
    return (
      <div style={{ ...wrap }}>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:8, flexShrink:0 }}>
          <h2 style={{ fontFamily:FONT, fontSize:"2rem", color:C.blue, margin:0 }}>📝 Debate to Writing</h2>
          <div style={{ display:"flex", gap:14, fontFamily:FONT, fontSize:".95rem" }}>
            <span style={{color:C.green}}>✅ {agreeScore} pts</span>
            <span style={{color:C.red}}>❌ {disagreeScore} pts</span>
            <span style={{color:C.yellow}}>🔄 {mindChanges} changed</span>
          </div>
        </div>
        <p style={{ fontFamily:"Nunito,sans-serif", fontSize:".9rem", color:C.muted, margin:"0 0 8px", flexShrink:0 }}>Use this persuasive paragraph frame with the class:</p>
        <div style={{ flex:1, minHeight:0, display:"flex", flexDirection:"column", gap:8, marginBottom:10 }}>
          {frameRows.map((row,i) => (
            <motion.div key={i} initial={{opacity:0,x:-18}} animate={{opacity:1,x:0}} transition={{delay:i*.08}}
              style={{ display:"flex", alignItems:"center", gap:14, padding:"12px 16px", background:`${row.color}11`, borderRadius:16, border:`1px solid ${row.color}44`, flex:1 }}>
              <span style={{ fontFamily:FONT, fontSize:".82rem", color:row.color, minWidth:148, background:`${row.color}22`, padding:"4px 10px", borderRadius:999, textAlign:"center", flexShrink:0 }}>{row.label}</span>
              <span style={{ fontFamily:FONT, fontSize:"1.35rem", color:"#fff", lineHeight:1.3 }}>{row.text}</span>
            </motion.div>
          ))}
        </div>
        <div style={{ display:"flex", gap:10, flexShrink:0 }}>
          <button data-testid="btn-copy-frame" onClick={copyFrame}
            style={{ background:`${C.blue}22`, border:`1px solid ${C.blue}`, borderRadius:12, padding:"10px 20px", fontFamily:FONT, fontSize:"1.1rem", color:C.blue, cursor:"pointer" }}>
            📋 Copy Frame
          </button>
          <button data-testid="btn-play-again-ctc" onClick={resetAll}
            style={{ background:`${C.green}22`, border:`1px solid ${C.green}`, borderRadius:12, padding:"10px 20px", fontFamily:FONT, fontSize:"1.1rem", color:C.green, cursor:"pointer" }}>
            🔄 Play Again
          </button>
        </div>
      </div>
    );
  };

  /* ── Render ── */
  return (
    <div style={{ width:"100%", height:"100%", overflow:"hidden", position:"relative" }}>
      <div style={{ width:"100%", height:"100%", overflow:"hidden", display:"flex", flexDirection:"column", padding:"0 4px" }}>
        {screen==="topic"   && renderTopic()}
        {screen==="vote1"   && renderVote1()}
        {screen==="reason"  && renderReason()}
        {screen==="upgrade" && renderUpgrade()}
        {screen==="steal"   && renderSteal()}
        {screen==="vote2"   && renderVote2()}
        {screen==="writing" && renderWriting()}
      </div>
      {/* Full-screen overlay for power-up / upgrade prompts */}
      {overlay && (
        <div onClick={() => setOverlay(null)}
          style={{ position:"absolute", inset:0, background:"rgba(0,0,0,.82)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:999, cursor:"pointer" }}>
          <motion.div initial={{scale:.85,opacity:0}} animate={{scale:1,opacity:1}} transition={{type:"spring",stiffness:280,damping:22}}
            style={{ ...card, maxWidth:620, textAlign:"center", padding:"44px 52px", border:`2px solid ${C.yellow}` }}>
            {overlay.split("\n").map((line,i) => (
              <p key={i} style={{ fontFamily:FONT, fontSize:i===0?"2.2rem":"1.6rem", color:i===0?"#f4d35e":C.text, margin:"0 0 8px", lineHeight:1.3 }}>{line}</p>
            ))}
            <p style={{ fontFamily:"Nunito,sans-serif", color:C.muted, fontSize:".85rem", margin:"14px 0 0" }}>Tap anywhere to dismiss</p>
          </motion.div>
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   FIND IT FAST — data & component
═══════════════════════════════════════════════════════════ */

const FIF_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  "Noun":            { bg:"#fde68a", text:"#92400e", border:"#f59e0b" },
  "Verb":            { bg:"#bbf7d0", text:"#14532d", border:"#22c55e" },
  "Describing word": { bg:"#ddd6fe", text:"#3b0764", border:"#a855f7" },
  "Connective":      { bg:"#fed7aa", text:"#7c2d12", border:"#f97316" },
  "Fact":            { bg:"#bfdbfe", text:"#1e3a8a", border:"#3b82f6" },
};
const FIF_ROUND_TYPES = ["Noun","Verb","Describing word","Connective","Fact"] as const;

type FifTargets = { [K in typeof FIF_ROUND_TYPES[number]]: string[] };

interface FifText { id: string; title: string; body: string; targets: FifTargets; }

const FIF_TEXTS: FifText[] = [
  {
    id:"t1", title:"The Red Kite",
    body:"The red kite soared gracefully above the misty Scottish hills. It swooped and dived, searching carefully for food below. Red kites are magnificent birds of prey because they have a distinctive forked tail. However, they almost disappeared from Scotland. Fortunately, they were reintroduced and their numbers are slowly growing.",
    targets:{
      Noun:["kite","hills","food","birds","prey","tail","Scotland","numbers"],
      Verb:["soared","swooped","dived","searching","disappeared","reintroduced","growing"],
      "Describing word":["red","gracefully","misty","Scottish","carefully","magnificent","distinctive","forked","slowly"],
      Connective:["because","However","Fortunately","and"],
      Fact:["birds of prey","forked tail","reintroduced to Scotland"],
    }
  },
  {
    id:"t2", title:"Loch Ness",
    body:"Loch Ness is a deep, dark lake in the Scottish Highlands. It contains more water than all the lakes in England and Wales combined. Many tourists visit every year because they hope to spot the famous Nessie monster. Although no one has found proof, the legend continues to fascinate people worldwide.",
    targets:{
      Noun:["Loch","lake","Highlands","water","lakes","tourists","monster","proof","legend","people"],
      Verb:["contains","visit","hope","spot","found","continues","fascinate"],
      "Describing word":["deep","dark","Scottish","famous","worldwide","combined"],
      Connective:["because","Although","and"],
      Fact:["Scottish Highlands","more water","many tourists visit"],
    }
  },
  {
    id:"t3", title:"Recycling Matters",
    body:"Every day, families throw away huge amounts of rubbish. If we recycle paper, plastic and glass, we can protect our planet. Recycling saves energy because it uses fewer raw materials. Moreover, it reduces the amount of waste sent to landfill. Small actions can make a big difference when everyone joins in.",
    targets:{
      Noun:["families","amounts","rubbish","paper","plastic","glass","planet","energy","materials","waste","landfill","actions","difference"],
      Verb:["throw","recycle","protect","saves","uses","reduces","sent","make","joins"],
      "Describing word":["huge","raw","big","Small","fewer"],
      Connective:["If","because","Moreover","when","and"],
      Fact:["recycling saves energy","reduces waste","protect our planet"],
    }
  },
  {
    id:"t4", title:"Glasgow Subway",
    body:"The Glasgow Subway is an underground train that travels in a circle. People use it to get around the city quickly because the stations are close together. In the past, many workers walked long distances, but the subway helped them travel faster. Today, it is still useful for shopping trips and museum visits.",
    targets:{
      Noun:["Glasgow","Subway","train","circle","People","city","stations","past","workers","distances","subway","shopping","trips","museum","visits"],
      Verb:["travels","use","get","are","walked","helped","travel","is"],
      "Describing word":["underground","close","quickly","long","faster","useful","still"],
      Connective:["because","but","Today","and"],
      Fact:["underground train","travels in a circle","stations are close"],
    }
  },
  {
    id:"t5", title:"Past and Present Transport",
    body:"Long ago, people in Glasgow used horses and carts to carry goods. Now, lorries and vans deliver food to shops every day. Transport has changed because roads and engines improved. However, walking and cycling are still important for short journeys.",
    targets:{
      Noun:["people","Glasgow","horses","carts","goods","lorries","vans","food","shops","day","Transport","roads","engines","walking","cycling","journeys"],
      Verb:["used","carry","deliver","changed","improved","are"],
      "Describing word":["Long","ago","every","still","important","short"],
      Connective:["because","However","and","Now"],
      Fact:["horses and carts","lorries and vans","walking and cycling"],
    }
  },
  {
    id:"t6", title:"Report Writing",
    body:"A report shares facts about a topic. It often has a title, headings and short paragraphs. Report writers use clear language because they want the reader to understand quickly. They avoid opinions and include information that can be checked.",
    targets:{
      Noun:["report","facts","topic","title","headings","paragraphs","writers","language","reader","opinions","information"],
      Verb:["shares","has","use","want","understand","avoid","include","checked"],
      "Describing word":["short","clear","quickly"],
      Connective:["because","and","often"],
      Fact:["reports share facts","has headings","avoid opinions"],
    }
  },
  {
    id:"t7", title:"Discussion Writing",
    body:"In a discussion, we look at two sides of an issue. Some pupils think homework helps because it gives extra practice. Others think homework is unfair if children do not have quiet space. A good discussion uses reasons and examples, then it reaches a balanced conclusion.",
    targets:{
      Noun:["discussion","sides","issue","pupils","homework","practice","children","space","reasons","examples","conclusion"],
      Verb:["look","think","helps","gives","think","have","uses","reaches"],
      "Describing word":["extra","unfair","quiet","good","balanced"],
      Connective:["because","if","then","and","Others"],
      Fact:["two sides","uses reasons","balanced conclusion"],
    }
  },
  {
    id:"t8", title:"Explanation Writing",
    body:"An explanation tells how or why something happens. For example, a seed grows into a plant when it gets water, warmth and light. First, the seed absorbs water and swells. Then, a small root pushes down into the soil, so the plant can take in more water.",
    targets:{
      Noun:["explanation","seed","plant","water","warmth","light","root","soil"],
      Verb:["tells","happens","grows","gets","absorbs","swells","pushes","take"],
      "Describing word":["small","more"],
      Connective:["when","First","Then","so","and"],
      Fact:["needs water","root pushes down","absorbs water"],
    }
  },
  {
    id:"t9", title:"Halves and Quarters",
    body:"If a pizza is cut into two equal parts, each part is a half. If it is cut into four equal parts, each part is a quarter. We can find a half of 12 by sharing into two groups of 6. We can find a quarter of 12 by sharing into four groups of 3.",
    targets:{
      Noun:["pizza","parts","half","quarter","groups"],
      Verb:["is","cut","find","sharing"],
      "Describing word":["two","four","equal"],
      Connective:["If","by","into","and"],
      Fact:["two equal parts","four equal parts","half of 12 is 6"],
    }
  },
  {
    id:"t10", title:"Quarter Past and Quarter To",
    body:"Quarter past means 15 minutes after the hour. Quarter to means 15 minutes before the next hour. The minute hand points to the 3 at quarter past, but it points to the 9 at quarter to. We use this language often because it helps us read clocks quickly.",
    targets:{
      Noun:["Quarter","minutes","hour","minute","hand","language","clocks"],
      Verb:["means","points","use","helps","read"],
      "Describing word":["next","often","quickly"],
      Connective:["but","because","before","after"],
      Fact:["15 minutes","points to 3","points to 9"],
    }
  },
  {
    id:"t11", title:"Calendars and Months",
    body:"A calendar helps us organise time. We can count days, weeks and months to plan events. February is shorter than March, so it has fewer days. When we look ahead, we can work out what day of the week a holiday will be.",
    targets:{
      Noun:["calendar","time","days","weeks","months","events","February","March","week","holiday"],
      Verb:["helps","organise","count","plan","is","has","look","work"],
      "Describing word":["shorter","fewer"],
      Connective:["so","When","and"],
      Fact:["count weeks","February is shorter","plan events"],
    }
  },
  {
    id:"t12", title:"Arrays for Multiplication",
    body:"An array is an arrangement of objects in equal rows and columns. It helps us see multiplication clearly. For example, 4 rows of 3 make 12 altogether. If we know 4 × 3, we also know 12 ÷ 3, because multiplication and division are linked.",
    targets:{
      Noun:["array","arrangement","objects","rows","columns","multiplication","division"],
      Verb:["is","helps","see","make","know","are","linked"],
      "Describing word":["equal","clearly","altogether"],
      Connective:["For","If","also","because","and"],
      Fact:["equal rows","4 rows of 3","inverse operations"],
    }
  },
  {
    id:"t13", title:"Checking with the Inverse",
    body:"When we divide, we can check our answer by multiplying. If 24 ÷ 6 = 4, then 4 × 6 should equal 24. This is useful because it helps us spot mistakes. However, we still need to be careful with our times tables.",
    targets:{
      Noun:["divide","answer","times","tables","mistakes"],
      Verb:["check","multiplying","equal","is","helps","spot","need"],
      "Describing word":["useful","careful"],
      Connective:["If","then","because","However"],
      Fact:["check by multiplying","4 × 6 = 24","inverse operations"],
    }
  },
  {
    id:"t14", title:"Skimming and Scanning",
    body:"Skimming means reading quickly to get the main idea. Scanning means looking for a key word or number. We use these skills when we read timetables and information texts. For example, you can scan for 'Friday' to find the right line fast.",
    targets:{
      Noun:["Skimming","reading","idea","Scanning","word","number","skills","timetables","texts","example","line"],
      Verb:["means","reading","means","looking","use","read","scan","find"],
      "Describing word":["quickly","main","key","right","fast"],
      Connective:["when","For","and"],
      Fact:["skimming for main idea","scanning for key word","use in timetables"],
    }
  },
  {
    id:"t15", title:"Fact or Opinion?",
    body:"A fact can be proved, but an opinion is what someone thinks. 'The Glasgow Subway is underground' is a fact. 'The subway is the best way to travel' is an opinion. When we read, we should look for evidence so we do not get tricked.",
    targets:{
      Noun:["fact","opinion","someone","Glasgow","Subway","way","evidence"],
      Verb:["proved","is","thinks","read","look","get"],
      "Describing word":["best","underground"],
      Connective:["but","When","so"],
      Fact:["facts can be proved","opinions are thoughts","look for evidence"],
    }
  },
  {
    id:"t16", title:"Character Motivation",
    body:"Sometimes a character makes a choice for an important reason. In a story, a brave child might run back to help a friend, even though they feel scared. We can use clues from the text because the author does not always tell us everything.",
    targets:{
      Noun:["character","choice","reason","story","child","friend","clues","text","author"],
      Verb:["makes","run","help","feel","use","tell"],
      "Describing word":["important","brave","scared","always"],
      Connective:["because","even","though","Sometimes"],
      Fact:["use clues","characters have reasons","author does not always tell"],
    }
  },
  {
    id:"t17", title:"Extreme Earth",
    body:"Earth can change suddenly during an earthquake. Buildings may shake, and people might feel frightened. A volcano can erupt and send hot ash into the sky. Because these events can be dangerous, scientists study them to help keep people safe.",
    targets:{
      Noun:["Earth","earthquake","Buildings","people","volcano","ash","sky","events","scientists"],
      Verb:["change","shake","feel","erupt","send","study","help","keep"],
      "Describing word":["suddenly","frightened","hot","dangerous","safe"],
      Connective:["and","Because","to"],
      Fact:["earthquakes shake buildings","volcanoes erupt","scientists study events"],
    }
  },
  {
    id:"t18", title:"Processes of the Planet",
    body:"Over time, wind and rain can wear down rocks. This is called weathering. Pieces of rock can be carried away by water, and this is erosion. These processes change the land slowly, so rivers and hills can look different after many years.",
    targets:{
      Noun:["time","wind","rain","rocks","weathering","Pieces","rock","water","erosion","processes","land","rivers","hills","years"],
      Verb:["wear","called","carried","change","look"],
      "Describing word":["slowly","different","many"],
      Connective:["and","so","after"],
      Fact:["weathering wears rocks","erosion carries rock","changes land"],
    }
  },
  {
    id:"t19", title:"Healthy Choices",
    body:"A healthy snack can give us energy for learning. Fruit, yoghurt and water help our bodies work well. Sugary drinks taste nice, but they can harm teeth if we have them too often. Therefore, it is smart to choose water most of the time.",
    targets:{
      Noun:["snack","energy","learning","Fruit","yoghurt","water","bodies","drinks","teeth","time"],
      Verb:["give","help","work","taste","harm","have","choose","is"],
      "Describing word":["healthy","Sugary","nice","smart","often","most"],
      Connective:["but","if","Therefore","and"],
      Fact:["water helps bodies","sugary drinks harm teeth","choose water"],
    }
  },
  {
    id:"t20", title:"Museum Preparation",
    body:"Before a museum visit, we can write questions to help us learn. We might ask, 'What did people use before cars?' or 'How did the subway change the city?' If we take notes carefully, we can use them later to write a report with headings.",
    targets:{
      Noun:["museum","visit","questions","cars","subway","city","notes","report","headings"],
      Verb:["write","help","learn","ask","change","take","use"],
      "Describing word":["Before","carefully","later"],
      Connective:["Before","or","If","to","with"],
      Fact:["write questions","take notes","use headings"],
    }
  },
];

function FindItFastGame() {
  const ROUND_TYPES = [...FIF_ROUND_TYPES];
  const [textIdx, setTextIdx] = useState(0);
  const [roundIdx, setRoundIdx] = useState(0);
  const [highlights, setHighlights] = useState<Record<string, string>>({});
  const [revealed, setRevealed] = useState(false);
  const [checkResult, setCheckResult] = useState<{ correct: number; missed: string[]; extra: string[] } | null>(null);
  const [timeLeft, setTimeLeft] = useState(90);
  const [timerDuration, setTimerDuration] = useState(90);
  const [timerRunning, setTimerRunning] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (timerRunning) {
      timerRef.current = setInterval(() => {
        setTimeLeft(t => { if (t <= 1) { setTimerRunning(false); return 0; } return t - 1; });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [timerRunning]);

  const text = FIF_TEXTS[textIdx];
  const currentRound = ROUND_TYPES[roundIdx];
  const rc = FIF_COLORS[currentRound];
  const targets: string[] = (text.targets as Record<string, string[]>)[currentRound] || [];
  const words = text.body.split(/(\s+)/);

  const toggleWord = (w: string) => {
    const clean = w.replace(/[^a-zA-Z'-]/g, "").toLowerCase();
    if (!clean) return;
    const next = { ...highlights };
    if (next[clean]) { delete next[clean]; } else { next[clean] = currentRound; }
    setHighlights(next); setCheckResult(null);
  };

  const doCheck = () => {
    const tLower = targets.map(t => t.toLowerCase().replace(/[^a-zA-Z' -]/g, ""));
    const hArr = Object.keys(highlights);
    const correct = hArr.filter(h => tLower.some(t => t.includes(h) || h.includes(t))).length;
    const missed = tLower.filter(t => !hArr.some(h => t.includes(h) || h.includes(t)));
    const extra = hArr.filter(h => !tLower.some(t => t.includes(h) || h.includes(t)));
    setCheckResult({ correct, missed, extra });
    if (missed.length === 0 && extra.length === 0) confetti({ particleCount: 150, spread: 90, origin: { y: 0.5 } });
  };

  const resetText = () => { setHighlights({}); setCheckResult(null); setRevealed(false); };
  const nextText = () => { setTextIdx(i => (i + 1) % FIF_TEXTS.length); resetText(); };
  const randText = () => { setTextIdx(Math.floor(Math.random() * FIF_TEXTS.length)); resetText(); };
  const setPreset = (p: number) => { setTimeLeft(p); setTimerDuration(p); setTimerRunning(false); };

  const R = 38, cx = 50, cy = 50;
  const circumference = 2 * Math.PI * R;
  const pct = timerDuration > 0 ? timeLeft / timerDuration : 0;
  const dash = circumference * pct;
  const arcColor = timeLeft === 0 ? "#ef4444" : timeLeft <= 15 ? "#f97316" : pct > 0.5 ? "#22c55e" : "#eab308";
  const mins = Math.floor(timeLeft / 60);
  const secs = timeLeft % 60;

  const bStyle = (bg: string): React.CSSProperties => ({
    background: bg, border: "none", color: "#fff", padding: "10px 20px", borderRadius: 50,
    fontFamily: FONT, fontSize: "1rem", cursor: "pointer", whiteSpace: "nowrap" as const,
  });

  return (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", gap: 10, overflow: "hidden" }}>
      {/* Row 1: title + round pills */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", flexShrink: 0 }}>
        <span style={{ fontFamily: FONT, fontSize: "1.8rem", color: C.purple }}>🔍 Find It Fast</span>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", flex: 1 }}>
          {ROUND_TYPES.map((r, i) => {
            const col = FIF_COLORS[r];
            const active = i === roundIdx;
            return (
              <button key={r} data-testid={`fif-round-${r.replace(/ /g, "-")}`}
                onClick={() => { setRoundIdx(i); setCheckResult(null); }}
                style={{
                  padding: "8px 16px", borderRadius: 50, border: `2px solid ${active ? col.border : "transparent"}`,
                  background: active ? col.bg : C.surface, color: active ? col.text : C.muted,
                  fontFamily: "Nunito,sans-serif", fontWeight: 900, fontSize: "1rem", cursor: "pointer",
                  boxShadow: active ? `0 0 16px ${col.border}88` : "none", transition: "all .2s",
                }}>
                {r}
              </button>
            );
          })}
        </div>
        <span style={{ fontFamily: "Nunito,sans-serif", fontWeight: 700, color: C.muted, fontSize: "0.95rem", flexShrink: 0 }}>
          {textIdx + 1} / {FIF_TEXTS.length}
        </span>
      </div>

      {/* Row 2: main area */}
      <div style={{ flex: 1, minHeight: 0, display: "flex", gap: 12, overflow: "hidden" }}>
        {/* Text card */}
        <div style={{ flex: 1, background: C.surface, border: `2px solid ${C.border}`, borderRadius: 20, padding: "18px 22px", overflowY: "auto" }}>
          <div style={{ fontFamily: FONT, fontSize: "1.4rem", color: C.yellow, marginBottom: 14 }}>{text.title}</div>
          <div style={{ fontFamily: "Nunito,sans-serif", fontWeight: 700, fontSize: "1.55rem", lineHeight: 2.3, userSelect: "none" }}>
            {words.map((w, i) => {
              const clean = w.replace(/[^a-zA-Z'-]/g, "").toLowerCase();
              const hlRound = clean ? highlights[clean] : undefined;
              const hc = hlRound ? FIF_COLORS[hlRound] : null;
              const isTarget = revealed && clean ? targets.some(t => {
                const tl = t.toLowerCase().replace(/[^a-zA-Z' -]/g, "");
                return tl.includes(clean) || clean.includes(tl);
              }) : false;
              return (
                <span key={i} onClick={() => toggleWord(w)}
                  style={{
                    background: hc ? hc.bg : isTarget ? "rgba(255,255,255,0.18)" : "transparent",
                    color: hc ? hc.text : C.text,
                    borderRadius: 7, padding: clean ? "2px 5px" : 0,
                    cursor: clean ? "pointer" : "default",
                    fontWeight: hlRound ? 900 : 700,
                    border: hc ? `2px solid ${hc.border}` : isTarget ? "2px dashed rgba(255,255,255,0.5)" : "2px solid transparent",
                    transition: "background .15s", display: "inline",
                  }}>
                  {w}
                </span>
              );
            })}
          </div>
        </div>

        {/* Sidebar */}
        <div style={{ width: 190, display: "flex", flexDirection: "column", gap: 10, flexShrink: 0, overflow: "hidden" }}>
          {/* Arc timer */}
          <div style={{ background: C.surface, border: `2px solid ${C.border}`, borderRadius: 18, padding: "12px 8px", display: "flex", flexDirection: "column", alignItems: "center", gap: 8, flexShrink: 0 }}>
            <div style={{ position: "relative", width: 96, height: 96 }}>
              <svg width="96" height="96" style={{ transform: "rotate(-90deg)" }}>
                <circle cx={cx} cy={cy} r={R} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="8" />
                <circle cx={cx} cy={cy} r={R} fill="none" stroke={arcColor} strokeWidth="8" strokeLinecap="round"
                  strokeDasharray={`${dash} ${circumference}`}
                  style={{ transition: "stroke-dasharray 0.9s linear, stroke 0.4s" }} />
              </svg>
              <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <span style={{ fontFamily: FONT, fontSize: timeLeft === 0 ? "1.1rem" : "1.5rem", color: timeLeft === 0 ? "#ef4444" : timeLeft <= 15 ? "#fb923c" : "#fff" }}>
                  {timeLeft === 0 ? "⏰" : `${mins}:${secs.toString().padStart(2, "0")}`}
                </span>
              </div>
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              <button data-testid="fif-timer-toggle" onClick={() => setTimerRunning(v => !v)}
                style={{ background: timerRunning ? "#dc2626" : "#059669", border: "none", color: "#fff", padding: "6px 14px", borderRadius: 50, cursor: "pointer", fontFamily: FONT, fontSize: "0.95rem" }}>
                {timerRunning ? "⏸" : timeLeft === 0 ? "↺" : "▶"}
              </button>
              <button onClick={() => { setTimeLeft(timerDuration); setTimerRunning(false); }}
                style={{ background: C.border, border: "none", color: "#fff", padding: "6px 10px", borderRadius: 50, cursor: "pointer", fontFamily: "Nunito,sans-serif", fontSize: "0.9rem" }}>↺</button>
            </div>
            <div style={{ display: "flex", gap: 4, flexWrap: "wrap", justifyContent: "center" }}>
              {[30, 60, 90, 120].map(p => (
                <button key={p} onClick={() => setPreset(p)}
                  style={{ background: timerDuration === p ? "#6366f1" : C.border, border: "none", color: "#fff", padding: "3px 8px", borderRadius: 50, cursor: "pointer", fontFamily: "Nunito,sans-serif", fontSize: "0.75rem" }}>
                  {p < 60 ? `${p}s` : `${p / 60}m`}
                </button>
              ))}
            </div>
          </div>

          {/* Results */}
          {checkResult && (
            <div style={{ background: C.surface, border: `2px solid ${C.border}`, borderRadius: 14, padding: "12px 14px", flexShrink: 0 }}>
              <div style={{ color: "#34d399", fontWeight: 700, fontFamily: "Nunito,sans-serif", fontSize: "1rem" }}>✔ {checkResult.correct} correct</div>
              {checkResult.missed.length > 0 && <div style={{ color: "#f87171", fontFamily: "Nunito,sans-serif", fontSize: "0.88rem", marginTop: 6 }}><b>Missed:</b> {checkResult.missed.join(", ")}</div>}
              {checkResult.extra.length > 0 && <div style={{ color: "#fbbf24", fontFamily: "Nunito,sans-serif", fontSize: "0.88rem", marginTop: 6 }}><b>Extra:</b> {checkResult.extra.join(", ")}</div>}
              {checkResult.missed.length === 0 && checkResult.extra.length === 0 && (
                <div style={{ fontFamily: FONT, fontSize: "1.4rem", color: C.yellow, marginTop: 6 }}>🌟 Perfect!</div>
              )}
            </div>
          )}

          {/* Revealed answers */}
          {revealed && (
            <div style={{ background: C.surface, border: `2px solid ${rc.border}`, borderRadius: 14, padding: "12px 14px", flex: 1, overflowY: "auto", minHeight: 0 }}>
              <div style={{ fontFamily: FONT, fontSize: "1rem", color: rc.border, marginBottom: 8 }}>Answers — {currentRound}</div>
              {targets.map((t, i) => (
                <div key={i} style={{ background: rc.bg, color: rc.text, borderRadius: 6, padding: "4px 8px", marginBottom: 4, fontFamily: "Nunito,sans-serif", fontWeight: 700, fontSize: "0.88rem" }}>{t}</div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Row 3: footer buttons */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", flexShrink: 0, alignItems: "center" }}>
        <button data-testid="fif-next-text" onClick={nextText} style={bStyle(C.blue)}>Next Text ▶</button>
        <button data-testid="fif-random" onClick={randText} style={bStyle(C.purple)}>🎲 Random</button>
        <button data-testid="fif-clear" onClick={resetText} style={{ ...bStyle(C.surface), border: `1px solid ${C.border}`, color: C.muted }}>Clear</button>
        <button data-testid="fif-check" onClick={doCheck} style={bStyle(C.green)}>✔ Check</button>
        <button data-testid="fif-reveal" onClick={() => setRevealed(v => !v)} style={bStyle(revealed ? C.amber : "#92400e")}>
          {revealed ? "🙈 Hide" : "👁 Reveal"}
        </button>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   FEELINGS THERMOMETER — data & component
═══════════════════════════════════════════════════════════ */

const FEELS_LEVEL_COLORS = ["", "#22c55e", "#84cc16", "#eab308", "#f97316", "#ef4444"];
const FEELS_LEVEL_EMOJIS = ["", "😊", "😐", "😟", "😢", "😰"];
const FEELS_LEVEL_LABELS = ["", "Really good", "Okay", "A bit upset", "Quite upset", "Very upset"];

interface FeelsScenario { id: string; title: string; text: string; suggested_levels: number[]; good_strategy_ids: string[]; }
interface FeelsStrategy { id: string; label: string; emoji: string; steps: string[]; }

const FEELS_SCENARIOS: FeelsScenario[] = [
  { id:"s1",  title:"Left Out at Lunch",      text:"Your friends started a new game at lunch but didn't ask you to join. You're standing alone on the playground.", suggested_levels:[3,4], good_strategy_ids:["str1","str3","str10"] },
  { id:"s2",  title:"The Tricky Test",         text:"You've studied hard but when you see the maths test, your mind goes blank and you can't remember anything.", suggested_levels:[3,4,5], good_strategy_ids:["str2","str4","str8","str9"] },
  { id:"s3",  title:"Argument with a Friend",  text:"You and your best friend had a big argument. Now they're not speaking to you and you don't know what to do.", suggested_levels:[3,4], good_strategy_ids:["str1","str3","str6","str10"] },
  { id:"s4",  title:"Something Exciting!",     text:"You've just found out you're going on a school trip to the museum. You can hardly wait!", suggested_levels:[1,2], good_strategy_ids:["str5","str10"] },
  { id:"s5",  title:"Nervous Performance",     text:"You have to read your story aloud in front of the whole school at assembly tomorrow.", suggested_levels:[3,4], good_strategy_ids:["str2","str4","str8"] },
  { id:"s6",  title:"Forgotten Homework",      text:"You arrive at school and realise you left your homework at home. Your tummy feels tight.", suggested_levels:[3,4], good_strategy_ids:["str2","str6","str9"] },
  { id:"s7",  title:"Someone Laughed",         text:"You answered a question in class and someone laughed. You feel embarrassed and cross.", suggested_levels:[3,4,5], good_strategy_ids:["str2","str1","str10"] },
  { id:"s8",  title:"Teamwork Trouble",        text:"Your group keeps talking over you and your idea is not being heard.", suggested_levels:[3,4], good_strategy_ids:["str1","str6","str4"] },
  { id:"s9",  title:"Lost Pencil Case",        text:"You can't find your pencil case anywhere and the lesson is starting.", suggested_levels:[2,3,4], good_strategy_ids:["str3","str9","str2"] },
  { id:"s10", title:"Planting Responsibility", text:"You forgot to water the class plant and the leaves look droopy. You feel worried.", suggested_levels:[3,4], good_strategy_ids:["str6","str9","str4"] },
  { id:"s11", title:"Playground Bump",         text:"Someone bumped into you by accident and you both got a fright.", suggested_levels:[2,3], good_strategy_ids:["str2","str1","str10"] },
  { id:"s12", title:"A Kind Compliment",       text:"A teacher tells you they noticed your effort and says you should feel proud.", suggested_levels:[1,2], good_strategy_ids:["str4","str5","str10"] },
  { id:"s13", title:"Saying No",               text:"Someone tells you to do something unsafe just to look cool. You feel pressured.", suggested_levels:[4,5], good_strategy_ids:["str9","str6","str4"] },
  { id:"s14", title:"Waiting Your Turn",       text:"You want to speak, but the teacher is helping someone else. Waiting feels hard.", suggested_levels:[2,3], good_strategy_ids:["str8","str2","str4"] },
  { id:"s15", title:"Big Change of Plan",      text:"You were looking forward to an activity, but it gets cancelled at the last minute.", suggested_levels:[3,4], good_strategy_ids:["str3","str5","str4"] },
  { id:"s16", title:"Friendship Mix-Up",       text:"You saw your friend playing with someone else and you felt jealous.", suggested_levels:[3,4], good_strategy_ids:["str1","str6","str10"] },
  { id:"s17", title:"Noise Overload",          text:"The classroom is very noisy and it is hard to concentrate on your work.", suggested_levels:[3,4], good_strategy_ids:["str2","str3","str7"] },
  { id:"s18", title:"Mistake in Your Work",    text:"You tried your best, but you made a mistake and you feel like giving up.", suggested_levels:[3,4,5], good_strategy_ids:["str4","str6","str9"] },
  { id:"s19", title:"Someone Needs Help",      text:"You notice someone sitting alone and looking sad. You are not sure what to do.", suggested_levels:[2,3,4], good_strategy_ids:["str10","str1","str6"] },
  { id:"s20", title:"Worried About Safety",    text:"You found medicine at home and you are not sure what it is for. You feel worried.", suggested_levels:[3,4], good_strategy_ids:["str9","str1","str2"] },
];

const FEELS_STRATEGIES: FeelsStrategy[] = [
  { id:"str1",  label:"Talk to Someone",    emoji:"💬", steps:["Find a trusted person (friend, teacher, parent)","Use a calm voice: 'I feel… because…'","Listen to the other person","Decide one helpful next step"] },
  { id:"str2",  label:"Breathe & Calm",     emoji:"🌬️", steps:["Breathe in slowly for 4 counts","Hold for 4 counts","Breathe out for 4 counts","Repeat 3 times until calmer"] },
  { id:"str3",  label:"Take a Break",       emoji:"☕", steps:["Move away from the situation (if you can)","Do something quiet for a minute","Think: What is the problem?","Return when ready"] },
  { id:"str4",  label:"Positive Self-Talk", emoji:"⭐", steps:["Notice the unkind thought","Swap it for a helpful thought","Remind yourself: 'I can try again'","Take one small next step"] },
  { id:"str5",  label:"Write or Draw",      emoji:"✏️", steps:["Get paper","Write or draw how you feel","Circle one thing that might help","Notice if your body feels calmer"] },
  { id:"str6",  label:"Problem-Solve",      emoji:"🧩", steps:["Stop and name the problem","Think of 2 choices","Pick the safest/kindest choice","Try it and see what happens"] },
  { id:"str7",  label:"Move Your Body",     emoji:"🏃", steps:["Stand up tall and stretch","Roll shoulders slowly","Take 10 calm steps (if possible)","Sit back down and refocus"] },
  { id:"str8",  label:"Count Backwards",    emoji:"🔢", steps:["Look at one spot on the wall","Count backwards from 20 to 0","Breathe out slowly as you count","Check: How do I feel now?"] },
  { id:"str9",  label:"Ask for Help",       emoji:"🙋", steps:["Put your hand up or find an adult","Say clearly what you need","Listen to the help you are given","Say thank you and try again"] },
  { id:"str10", label:"Kind Action",        emoji:"🤝", steps:["Choose one small kind action","Use kind words and a gentle voice","Notice how the other person feels","Notice how you feel afterwards"] },
];

const FEELS_FRIEND_STEMS = {
  support: [
    "I can see you're feeling… and that's okay.",
    "That sounds hard. I'm here with you.",
    "Do you want to sit with me for a minute?",
    "It's okay to feel like this. Let's breathe together.",
    "I'm glad you told me.",
    "You're not alone. We can ask an adult.",
    "Would you like a wee break with me?",
    "I'm listening. Tell me what happened.",
    "We can fix this together.",
    "You are safe right now.",
  ],
  core: [
    "When this happens to me, I try to…",
    "Have you thought about talking to…?",
    "One thing that might help is…",
    "What do you need right now: help, space, or a chat?",
    "Let's think of two choices and pick the best one.",
    "Do you want to practise what to say?",
    "Could you take three slow breaths with me?",
    "What is one small step you can take next?",
    "Let's check the facts: what do we know for sure?",
    "I can stay with you while you sort it out.",
  ],
  challenge: [
    "I wonder if there's another way to look at this…",
    "What do you think might happen if you tried…?",
    "Could you look at it from their point of view?",
    "Which choice is safest and kindest, and why?",
    "What could you say using: 'I feel… because…'?",
    "What evidence do you have for that thought?",
    "How might you feel in 10 minutes if you use a strategy?",
    "What could you do next time if this happens again?",
    "What advice would you give a friend in the same situation?",
    "How can you solve it and still respect others?",
  ],
};

type FeelsStemTab = "support" | "core" | "challenge";

function FeelingsThermometerGame() {
  const [scIdx, setScIdx] = useState(0);
  const [step, setStep] = useState(1);
  const [level, setLevel] = useState<number | null>(null);
  const [stratId, setStratId] = useState<string | null>(null);
  const [stemTab, setStemTab] = useState<FeelsStemTab>("core");
  const [revealLevels, setRevealLevels] = useState(false);
  const [revealStrats, setRevealStrats] = useState(false);
  const [breathRunning, setBreathRunning] = useState(false);
  const [breathPhase, setBreathPhase] = useState<"in" | "hold" | "out">("in");
  const [breathCount, setBreathCount] = useState(4);
  const [breathTotal, setBreathTotal] = useState(0);
  const breathRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const scenario = FEELS_SCENARIOS[scIdx];
  const STRAT_GRADS = ["linear-gradient(135deg,#3b82f6,#1d4ed8)","linear-gradient(135deg,#14b8a6,#0f766e)","linear-gradient(135deg,#f59e0b,#b45309)","linear-gradient(135deg,#a855f7,#7e22ce)","linear-gradient(135deg,#ec4899,#be185d)","linear-gradient(135deg,#22c55e,#15803d)","linear-gradient(135deg,#f97316,#c2410c)","linear-gradient(135deg,#06b6d4,#0e7490)","linear-gradient(135deg,#f43f5e,#be123c)","linear-gradient(135deg,#8b5cf6,#6d28d9)"];

  const resetRound = () => { setStep(1); setLevel(null); setStratId(null); setRevealLevels(false); setRevealStrats(false); };
  const nextSc = () => { setScIdx(i => (i + 1) % FEELS_SCENARIOS.length); resetRound(); };
  const randSc = () => { setScIdx(Math.floor(Math.random() * FEELS_SCENARIOS.length)); resetRound(); };

  const BREATH_SEQ: Array<{ ph: "in" | "hold" | "out"; secs: number }> = [
    { ph:"in", secs:4 }, { ph:"hold", secs:4 }, { ph:"out", secs:4 }
  ];

  useEffect(() => {
    if (!breathRunning) { if (breathRef.current) clearInterval(breathRef.current); return; }
    const phaseIdx = breathTotal % 3;
    const { ph, secs } = BREATH_SEQ[phaseIdx];
    setBreathPhase(ph); setBreathCount(secs);
    let c = secs;
    breathRef.current = setInterval(() => {
      c--; setBreathCount(c);
      if (c <= 0) {
        clearInterval(breathRef.current!);
        const nextTotal = breathTotal + 1;
        if (nextTotal >= 9) { setBreathRunning(false); setBreathTotal(0); }
        else { setBreathTotal(nextTotal); }
      }
    }, 1000);
    return () => { if (breathRef.current) clearInterval(breathRef.current); };
  }, [breathRunning, breathTotal]);

  const STEPS = ["📖 Scenario", "🌡️ Feeling", "🛟 Strategy", "💬 Support"];
  const levelFillPct = level ? (level / 5) * 100 : 3;
  const levelColor = level ? FEELS_LEVEL_COLORS[level] : "rgba(255,255,255,0.15)";

  const bStyle = (bg: string, extra: React.CSSProperties = {}): React.CSSProperties => ({
    background: bg, border: "none", color: "#fff", padding: "10px 20px", borderRadius: 50,
    fontFamily: FONT, fontSize: "1rem", cursor: "pointer", ...extra,
  });
  const tabStyle = (t: FeelsStemTab): React.CSSProperties => ({
    background: stemTab === t ? C.blue : C.surface, border: `2px solid ${stemTab === t ? C.blue : C.border}`,
    color: stemTab === t ? "#fff" : C.muted, padding: "8px 18px", borderRadius: 50,
    fontFamily: "Nunito,sans-serif", fontWeight: 900, fontSize: "0.95rem", cursor: "pointer",
  });

  return (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", gap: 10, overflow: "hidden" }}>
      {/* Breathing overlay */}
      {breathRunning && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(13,27,42,0.95)", zIndex: 500, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "1.5rem" }}>
          <div style={{ fontFamily: FONT, fontSize: "2rem", color: "#a5f3fc" }}>
            {breathPhase === "in" ? "Breathe In 🌬️" : breathPhase === "hold" ? "Hold… 🤫" : "Breathe Out 😌"}
          </div>
          <div style={{ width: 160, height: 160, borderRadius: "50%", background: "radial-gradient(circle, #67e8f9, #0e7490)", boxShadow: "0 0 60px #67e8f9aa", display: "flex", alignItems: "center", justifyContent: "center", transform: breathPhase !== "out" ? "scale(1.4)" : "scale(1)", transition: "transform 1s ease-in-out" }}>
            <span style={{ fontFamily: FONT, fontSize: "3rem", color: "#fff" }}>{breathCount}</span>
          </div>
          <p style={{ color: C.muted, fontFamily: "Nunito,sans-serif" }}>Close your eyes and follow along…</p>
          <button onClick={() => { setBreathRunning(false); setBreathTotal(0); }} style={bStyle(C.border)}>Skip</button>
        </div>
      )}

      {/* Header: step tabs + controls */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0, flexWrap: "wrap" }}>
        {STEPS.map((s, i) => (
          <button key={i} data-testid={`feels-step-${i + 1}`} onClick={() => setStep(i + 1)}
            style={{ padding: "8px 18px", borderRadius: 50, border: "none", cursor: "pointer", fontFamily: "Nunito,sans-serif", fontWeight: 900, fontSize: "0.95rem", background: step === i + 1 ? "#f43f5e" : step > i + 1 ? "#065f46" : C.surface, color: step >= i + 1 ? "#fff" : C.muted, transition: "all .2s" }}>
            {s}
          </button>
        ))}
        <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
          <button data-testid="feels-next" onClick={nextSc} style={bStyle(C.blue, { fontSize: "0.9rem", padding: "8px 16px" })}>Next ▶</button>
          <button data-testid="feels-random" onClick={randSc} style={bStyle(C.purple, { fontSize: "0.9rem", padding: "8px 16px" })}>🎲</button>
          <button data-testid="feels-reset" onClick={resetRound} style={bStyle(C.border, { fontSize: "0.9rem", padding: "8px 16px" })}>↺</button>
          <button data-testid="feels-breathe" onClick={() => { setBreathTotal(0); setBreathRunning(true); }} style={bStyle("#0e7490", { fontSize: "0.9rem", padding: "8px 16px" })}>🌬️</button>
        </div>
      </div>

      {/* Compact scenario reminder (steps 2-4) */}
      {step > 1 && (
        <div style={{ background: "linear-gradient(135deg,rgba(244,63,94,0.18),rgba(99,102,241,0.18))", border: "2px solid rgba(244,63,94,0.4)", borderRadius: 14, padding: "10px 18px", flexShrink: 0, display: "flex", gap: 12, alignItems: "flex-start" }}>
          <span style={{ fontSize: "1.4rem", flexShrink: 0 }}>📖</span>
          <div>
            <div style={{ fontFamily: FONT, fontSize: "0.85rem", color: "#f9a8d4", marginBottom: 2 }}>{scenario.title}</div>
            <div style={{ fontFamily: "Nunito,sans-serif", fontWeight: 700, fontSize: "1.05rem", color: C.text, lineHeight: 1.45 }}>{scenario.text}</div>
          </div>
        </div>
      )}

      {/* Main content area */}
      <div style={{ flex: 1, minHeight: 0, overflow: "hidden" }}>

        {/* STEP 1 — Scenario */}
        {step === 1 && (
          <div style={{ height: "100%", background: "linear-gradient(135deg,rgba(244,63,94,0.12),rgba(99,102,241,0.12))", borderRadius: 20, border: `2px solid rgba(244,63,94,0.35)`, padding: "28px 36px", display: "flex", flexDirection: "column", justifyContent: "center" }}>
            <div style={{ fontFamily: "Nunito,sans-serif", fontWeight: 700, color: C.muted, fontSize: "1rem", marginBottom: 8 }}>Scenario {scIdx + 1} of {FEELS_SCENARIOS.length}</div>
            <div style={{ fontFamily: FONT, fontSize: "2rem", color: "#f43f5e", marginBottom: 18 }}>{scenario.title}</div>
            <div style={{ fontFamily: "Nunito,sans-serif", fontWeight: 900, fontSize: "1.65rem", lineHeight: 1.65, color: C.text, marginBottom: 28 }}>{scenario.text}</div>
            <button data-testid="feels-to-step2" onClick={() => setStep(2)}
              style={{ ...bStyle("linear-gradient(90deg,#f43f5e,#fb923c)"), fontSize: "1.2rem", padding: "14px 32px", alignSelf: "flex-start" }}>
              How does it make you feel? →
            </button>
          </div>
        )}

        {/* STEP 2 — Thermometer */}
        {step === 2 && (
          <div style={{ height: "100%", display: "flex", gap: 28, alignItems: "center", padding: "0 12px" }}>
            {/* Thermometer visual */}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, flexShrink: 0 }}>
              <div style={{ position: "relative", width: 48, height: 240, borderRadius: "24px 24px 0 0", background: "rgba(255,255,255,0.08)", border: "3px solid rgba(255,255,255,0.2)", overflow: "hidden", boxShadow: "inset 0 0 20px rgba(0,0,0,0.4)" }}>
                <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: `${levelFillPct}%`, background: level ? `linear-gradient(180deg, ${levelColor}, ${FEELS_LEVEL_COLORS[Math.max(1, level - 1)]})` : "rgba(255,255,255,0.12)", transition: "height 0.6s cubic-bezier(0.34,1.56,0.64,1), background 0.4s", borderRadius: level && level >= 5 ? "22px 22px 0 0" : "0" }} />
                <div style={{ position: "absolute", top: 0, left: 7, width: 8, height: "100%", background: "linear-gradient(180deg,rgba(255,255,255,0.18),transparent)", borderRadius: 999, pointerEvents: "none" }} />
              </div>
              <div style={{ width: 64, height: 64, borderRadius: "50%", background: level ? `radial-gradient(circle at 35% 35%, ${levelColor}cc, ${levelColor})` : "radial-gradient(circle at 35% 35%,rgba(255,255,255,0.3),rgba(255,255,255,0.1))", border: "3px solid rgba(255,255,255,0.2)", boxShadow: level ? `0 0 28px ${levelColor}88` : "none", transition: "all 0.5s", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.8rem", marginTop: -4 }}>
                {level ? FEELS_LEVEL_EMOJIS[level] : "?"}
              </div>
            </div>

            {/* Level buttons */}
            <div style={{ display: "flex", flexDirection: "column", gap: 10, flex: 1 }}>
              <div style={{ fontFamily: FONT, fontSize: "1.6rem", color: C.text, marginBottom: 4 }}>How does this feel?</div>
              {[5, 4, 3, 2, 1].map(lv => {
                const col = FEELS_LEVEL_COLORS[lv];
                const isSuggested = revealLevels && scenario.suggested_levels.includes(lv);
                const isSelected = level === lv;
                return (
                  <button key={lv} data-testid={`feels-level-${lv}`} onClick={() => setLevel(lv)}
                    style={{ display: "flex", alignItems: "center", gap: 16, padding: "14px 24px", borderRadius: 16, cursor: "pointer", border: `3px solid ${isSelected ? col : isSuggested ? col + "88" : "transparent"}`, background: isSelected ? col + "33" : isSuggested ? col + "18" : C.surface, transition: "all .2s", boxShadow: isSelected ? `0 0 24px ${col}66` : "none" }}>
                    <span style={{ fontSize: "2rem" }}>{FEELS_LEVEL_EMOJIS[lv]}</span>
                    <div style={{ textAlign: "left" }}>
                      <div style={{ fontFamily: FONT, fontSize: "1.4rem", color: isSelected ? col : C.text }}>{lv} — {FEELS_LEVEL_LABELS[lv]}</div>
                      {isSuggested && <div style={{ fontFamily: "Nunito,sans-serif", fontSize: "0.8rem", color: col, fontWeight: 700 }}>★ Suggested level</div>}
                    </div>
                  </button>
                );
              })}
              <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
                <button onClick={() => setRevealLevels(v => !v)} style={bStyle(revealLevels ? C.amber : "#92400e", { fontSize: "0.9rem", padding: "8px 18px" })}>{revealLevels ? "Hide" : "★ Show"} Suggested</button>
                {level && <button onClick={() => setStep(3)} style={bStyle(C.green, { fontSize: "0.9rem", padding: "8px 18px" })}>Next → Strategy</button>}
              </div>
            </div>
          </div>
        )}

        {/* STEP 3 — Strategies */}
        {step === 3 && (
          <div style={{ height: "100%", display: "flex", flexDirection: "column", gap: 12, overflow: "hidden" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
              <span style={{ fontFamily: FONT, fontSize: "1.5rem", color: C.text }}>🛟 Pick a strategy</span>
              <button onClick={() => setRevealStrats(v => !v)} style={bStyle(revealStrats ? C.amber : "#92400e", { fontSize: "0.85rem", padding: "7px 16px" })}>{revealStrats ? "Hide" : "★ Show"} Recommended</button>
              {stratId && <button onClick={() => setStep(4)} style={bStyle(C.green, { fontSize: "0.85rem", padding: "7px 16px", marginLeft: "auto" })}>Next → Support 💬</button>}
            </div>
            <div style={{ flex: 1, minHeight: 0, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))", gap: 10, overflowY: "auto" }}>
              {FEELS_STRATEGIES.map((s, si) => {
                const isSelected = stratId === s.id;
                const isRecommended = revealStrats && scenario.good_strategy_ids.includes(s.id);
                return (
                  <button key={s.id} data-testid={`feels-strat-${s.id}`} onClick={() => setStratId(isSelected ? null : s.id)}
                    style={{ background: isSelected ? STRAT_GRADS[si % STRAT_GRADS.length] : isRecommended ? "rgba(255,255,255,0.1)" : C.surface, border: `3px solid ${isSelected ? "rgba(255,255,255,0.4)" : isRecommended ? "#f4d35e" : C.border}`, borderRadius: 18, padding: "16px 14px", cursor: "pointer", textAlign: "left", boxShadow: isSelected ? "0 8px 24px rgba(0,0,0,0.3)" : "none", transition: "all .2s" }}>
                    <div style={{ fontSize: "2rem", marginBottom: 6 }}>{s.emoji}</div>
                    <div style={{ fontFamily: FONT, fontSize: "1.1rem", color: "#fff", marginBottom: isSelected ? 10 : 0 }}>{s.label}</div>
                    {isRecommended && !isSelected && <div style={{ fontFamily: "Nunito,sans-serif", fontSize: "0.78rem", color: C.yellow, fontWeight: 700 }}>★ Recommended</div>}
                    {isSelected && (
                      <div style={{ marginTop: 8 }}>
                        {s.steps.map((st, j) => (
                          <div key={j} style={{ display: "flex", gap: 8, marginBottom: 6, alignItems: "flex-start" }}>
                            <span style={{ fontFamily: FONT, fontSize: "1.1rem", color: "#fff", flexShrink: 0 }}>{j + 1}.</span>
                            <span style={{ fontFamily: "Nunito,sans-serif", fontWeight: 700, fontSize: "0.95rem", color: "rgba(255,255,255,0.92)", lineHeight: 1.35 }}>{st}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* STEP 4 — Support stems */}
        {step === 4 && (
          <div style={{ height: "100%", display: "flex", flexDirection: "column", gap: 12, overflow: "hidden" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0, flexWrap: "wrap" }}>
              <span style={{ fontFamily: FONT, fontSize: "1.5rem", color: C.text }}>💬 What could you say?</span>
              {(["support", "core", "challenge"] as FeelsStemTab[]).map(t => (
                <button key={t} data-testid={`feels-stem-${t}`} onClick={() => setStemTab(t)} style={tabStyle(t)}>
                  {t === "support" ? "🌱 Support" : t === "core" ? "💡 Core" : "🚀 Challenge"}
                </button>
              ))}
              <button onClick={() => { nextSc(); setStep(1); }} style={bStyle(C.green, { marginLeft: "auto", fontSize: "0.9rem", padding: "8px 16px" })}>↺ New Scenario</button>
            </div>
            <div style={{ flex: 1, minHeight: 0, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 10, overflowY: "auto" }}>
              {FEELS_FRIEND_STEMS[stemTab].map((stem, i) => (
                <div key={i} data-testid={`feels-stem-card-${i}`}
                  style={{ background: C.surface, border: `2px solid ${C.border}`, borderRadius: 18, padding: "18px 20px", display: "flex", alignItems: "flex-start", gap: 12 }}>
                  <span style={{ fontSize: "1.8rem", flexShrink: 0 }}>💬</span>
                  <span style={{ fontFamily: "Nunito,sans-serif", fontWeight: 900, fontSize: "1.2rem", color: C.text, lineHeight: 1.5 }}>{stem}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   GAME — PLACE VALUE POPPER
═══════════════════════════════════════════════════════════ */
function PlaceValuePopperGame() {
  const [stage, setStage] = useState<Stage>("P4");
  const [diff, setDiff] = useState<Diff>("core");
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [msg, setMsg] = useState("");
  const [answered, setAnswered] = useState(false);
  const [inputVal, setInputVal] = useState("");
  const [q, setQ] = useState<{ display: string; digitIdx: number; digitValue: number; placeLabel: string } | null>(null);
  const [opts, setOpts] = useState<number[]>([]);

  const gen = useCallback((s = stage, d = diff) => {
    const ranges: Record<Stage, [number, number]> = { P4: [100, 9999], P5: [1000, 99999], P6: [10000, 999999], P7: [100000, 9999999] };
    const [lo, hi] = d === "support" ? [ranges[s][0], Math.floor((ranges[s][0] + ranges[s][1]) / 3)] : d === "challenge" ? [Math.floor(ranges[s][1] / 2), ranges[s][1]] : ranges[s];
    const num = Math.floor(Math.random() * (hi - lo + 1)) + lo;
    const display = num.toLocaleString("en-GB");
    const digits = String(num).split("");
    const idx = Math.floor(Math.random() * digits.length);
    const place = Math.pow(10, digits.length - 1 - idx);
    const digitValue = parseInt(digits[idx]) * place;
    const labels: Record<number, string> = { 1: "ones", 10: "tens", 100: "hundreds", 1000: "thousands", 10000: "ten thousands", 100000: "hundred thousands", 1000000: "millions" };
    const placeLabel = labels[place] || `×${place}`;
    // generate MC options for support
    const wrong = new Set([digitValue]);
    const options = [digitValue];
    while (options.length < 4) {
      const fake = parseInt(digits[idx]) * Math.pow(10, Math.floor(Math.random() * digits.length));
      if (!wrong.has(fake) && fake >= 0) { wrong.add(fake); options.push(fake); }
      if (wrong.size > 20) break;
    }
    while (options.length < 4) { const r = Math.floor(Math.random() * (hi / 10)); if (!wrong.has(r)) { wrong.add(r); options.push(r); } }
    setQ({ display, digitIdx: idx, digitValue, placeLabel });
    setOpts(options.sort(() => Math.random() - 0.5));
    setAnswered(false); setMsg(""); setInputVal("");
  }, [stage, diff]);

  useEffect(() => { gen(); }, []);

  function changeSettings(s: Stage, d: Diff) { setStage(s); setDiff(d); setScore(0); setStreak(0); gen(s, d); }
  function check(val: number) {
    if (answered) return;
    setAnswered(true);
    if (val === q!.digitValue) { setScore(s => s + 1); setStreak(s => s + 1); setMsg(`✅ Correct! The ${q!.placeLabel} digit is worth ${q!.digitValue.toLocaleString("en-GB")}`); if (streak + 1 >= 5) confetti({ particleCount: 80, spread: 70 }); }
    else { setStreak(0); setMsg(`❌ It was ${q!.digitValue.toLocaleString("en-GB")} (the ${q!.placeLabel} place)`); }
  }
  function submitTyped() { check(parseInt(inputVal) || -1); }

  // render the number with highlighted digit
  const renderNumber = () => {
    if (!q) return null;
    const raw = q.display.replace(/,/g, "");
    let charIdx = 0; let targetCharIdx = 0;
    for (let i = 0; i < q.display.length; i++) { if (q.display[i] !== ",") { if (charIdx === q.digitIdx) { targetCharIdx = i; break; } charIdx++; } }
    return (
      <span>{q.display.split("").map((ch, i) => (
        <span key={i} style={i === targetCharIdx ? { background: C.blue, color: "#fff", borderRadius: 6, padding: "2px 6px" } : {}}>{ch}</span>
      ))}</span>
    );
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14, padding: "16px 12px", flex: 1 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", maxWidth: 620 }}>
        <span style={{ fontFamily: FONT, fontSize: "1.5rem", color: C.blue }}>💥 Place Value Popper</span>
      </div>
      <StageAndDiffPicker stage={stage} setStage={s => changeSettings(s, diff)} diff={diff} setDiff={d => changeSettings(stage, d)} color={C.blue} />
      <div style={{ background: C.surface, border: `3px solid ${C.blue}`, borderRadius: 18, padding: "28px 40px", textAlign: "center", width: "100%", maxWidth: 620 }}>
        <p style={{ fontFamily: FONT, fontSize: "3.5rem", color: C.text, margin: 0, letterSpacing: 4 }}>{renderNumber()}</p>
        <p style={{ fontFamily: "Nunito,sans-serif", fontWeight: 700, color: C.muted, marginTop: 8 }}>What is the value of the highlighted digit?</p>
      </div>
      {diff === "support" ? (
        <div style={{ display: "flex", gap: 14, flexWrap: "wrap", justifyContent: "center" }}>
          {opts.map(o => <OptBtn key={o} onClick={() => check(o)} state={answered ? (o === q?.digitValue ? "correct" : "wrong") : "neutral"}>{o.toLocaleString("en-GB")}</OptBtn>)}
        </div>
      ) : (
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <input value={inputVal} onChange={e => setInputVal(e.target.value)} onKeyDown={e => e.key === "Enter" && submitTyped()} placeholder="Type the value…" disabled={answered}
            style={{ background: C.surface, border: `2px solid ${C.border}`, borderRadius: 12, padding: "12px 18px", fontFamily: FONT, fontSize: "1.5rem", color: C.text, width: 200, textAlign: "center", outline: "none" }} />
          <Btn onClick={submitTyped} color={C.blue} disabled={answered}>Check</Btn>
        </div>
      )}
      <MsgBar color={msg.startsWith("✅") ? C.green : msg.startsWith("❌") ? C.red : undefined}>{msg || "Look at the highlighted digit!"}</MsgBar>
      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <span style={{ fontFamily: "Nunito,sans-serif", fontWeight: 800, fontSize: ".9rem", color: C.muted, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 20, padding: "4px 12px" }}>Score: {score} | Streak: {streak}</span>
        <Btn onClick={() => gen()} color={C.blue}>Next ➜</Btn>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   GAME — WHAT COMES NEXT?
═══════════════════════════════════════════════════════════ */
function WhatComesNextGame() {
  const [stage, setStage] = useState<Stage>("P4");
  const [diff, setDiff] = useState<Diff>("core");
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [msg, setMsg] = useState("");
  const [answered, setAnswered] = useState(false);
  const [inputVal, setInputVal] = useState("");
  const [seq, setSeq] = useState<number[]>([]);
  const [blankIdx, setBlankIdx] = useState(0);
  const [answer, setAnswer] = useState(0);
  const [rule, setRule] = useState("");

  const gen = useCallback((s = stage, d = diff) => {
    let step = 0, start = 0, len = 6, ruleText = "";
    if (s === "P4") {
      const steps = [2, 5, 10, 25, 100];
      step = steps[Math.floor(Math.random() * steps.length)];
      start = Math.floor(Math.random() * 5) * step;
      ruleText = `Add ${step} each time`;
    } else if (s === "P5") {
      const steps = [3, 4, 6, 7, 8, 9];
      step = steps[Math.floor(Math.random() * steps.length)];
      start = Math.floor(Math.random() * 5) * step;
      ruleText = `Add ${step} each time`;
    } else if (s === "P6") {
      const neg = Math.random() < 0.4;
      if (neg) {
        step = -([2, 3, 5, 10][Math.floor(Math.random() * 4)]);
        start = Math.floor(Math.random() * 20) + 20;
        ruleText = `Subtract ${-step} each time`;
      } else {
        const dSteps = [0.5, 0.25, 0.1, 1.5];
        const ds = dSteps[Math.floor(Math.random() * dSteps.length)];
        step = ds;
        start = Math.round(Math.random() * 5 * 10) / 10;
        ruleText = `Add ${ds} each time`;
      }
    } else { // P7
      const type = Math.floor(Math.random() * 3);
      if (type === 0) { // squares
        const sq = [1,4,9,16,25,36,49,64,81,100];
        const startI = Math.floor(Math.random() * 4);
        const full = sq.slice(startI, startI + len);
        const bi = d === "challenge" ? Math.floor(Math.random() * (len - 2)) + 1 : len - 1;
        const ans = full[bi];
        setSeq(full); setBlankIdx(bi); setAnswer(ans); setRule("Square numbers");
        setAnswered(false); setMsg(""); setInputVal("");
        return;
      } else if (type === 1) { // two-step
        step = [2, 3][Math.floor(Math.random() * 2)];
        const add = [1, -1, 2][Math.floor(Math.random() * 3)];
        start = Math.floor(Math.random() * 5) + 1;
        const full: number[] = [start];
        for (let i = 1; i < len; i++) full.push(full[i - 1] * step + add);
        const bi = d === "challenge" ? Math.floor(Math.random() * (len - 2)) + 1 : len - 1;
        setSeq(full); setBlankIdx(bi); setAnswer(full[bi]); setRule(`×${step} then ${add >= 0 ? "+" : ""}${add}`);
        setAnswered(false); setMsg(""); setInputVal("");
        return;
      } else { // negative counting
        step = -([3, 5, 7, 11][Math.floor(Math.random() * 4)]);
        start = Math.floor(Math.random() * 30) + 30;
        ruleText = `Subtract ${-step} each time`;
      }
    }
    const full: number[] = [];
    for (let i = 0; i < len; i++) full.push(Math.round((start + step * i) * 100) / 100);
    const bi = d === "challenge" ? Math.floor(Math.random() * (len - 2)) + 1 : len - 1;
    setSeq(full); setBlankIdx(bi); setAnswer(full[bi]); setRule(ruleText);
    setAnswered(false); setMsg(""); setInputVal("");
  }, [stage, diff]);

  useEffect(() => { gen(); }, []);

  function changeSettings(s: Stage, d: Diff) { setStage(s); setDiff(d); setScore(0); setStreak(0); gen(s, d); }
  function check() {
    if (answered) return;
    setAnswered(true);
    const val = parseFloat(inputVal);
    if (val === answer) { setScore(s => s + 1); setStreak(s => s + 1); setMsg(`✅ Correct! The rule is: ${rule}`); if (streak + 1 >= 5) confetti({ particleCount: 80, spread: 70 }); }
    else { setStreak(0); setMsg(`❌ The answer was ${answer}. Rule: ${rule}`); }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14, padding: "16px 12px", flex: 1 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", maxWidth: 620 }}>
        <span style={{ fontFamily: FONT, fontSize: "1.5rem", color: C.amber }}>🔢 What Comes Next?</span>
      </div>
      <StageAndDiffPicker stage={stage} setStage={s => changeSettings(s, diff)} diff={diff} setDiff={d => changeSettings(stage, d)} color={C.amber} />
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
        {seq.map((n, i) => (
          <div key={i} style={{ background: i === blankIdx ? "transparent" : C.surface, border: `3px solid ${i === blankIdx ? C.amber : C.border}`, borderRadius: 14, padding: "14px 18px", minWidth: 70, textAlign: "center", fontFamily: FONT, fontSize: "1.8rem", color: i === blankIdx ? (answered ? C.amber : C.muted) : C.text, animation: i === blankIdx && !answered ? "pulse 1.5s infinite" : undefined }}>
            {i === blankIdx ? (answered ? answer : "?") : n}
          </div>
        ))}
      </div>
      {diff === "support" && <p style={{ fontFamily: "Nunito,sans-serif", fontWeight: 700, color: C.muted, margin: 0 }}>Rule: {rule}</p>}
      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <input value={inputVal} onChange={e => setInputVal(e.target.value)} onKeyDown={e => e.key === "Enter" && check()} placeholder="Your answer…" disabled={answered}
          style={{ background: C.surface, border: `2px solid ${C.border}`, borderRadius: 12, padding: "12px 18px", fontFamily: FONT, fontSize: "1.5rem", color: C.text, width: 160, textAlign: "center", outline: "none" }} />
        <Btn onClick={check} color={C.amber} disabled={answered}>Check</Btn>
      </div>
      <MsgBar color={msg.startsWith("✅") ? C.green : msg.startsWith("❌") ? C.red : undefined}>{msg || "Find the missing number in the pattern!"}</MsgBar>
      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <span style={{ fontFamily: "Nunito,sans-serif", fontWeight: 800, fontSize: ".9rem", color: C.muted, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 20, padding: "4px 12px" }}>Score: {score} | Streak: {streak}</span>
        <Btn onClick={() => gen()} color={C.amber}>Next ➜</Btn>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   GAME — COIN COUNTER
═══════════════════════════════════════════════════════════ */
const COIN_VALS = [1, 2, 5, 10, 20, 50, 100, 200];
const COIN_LABELS: Record<number, string> = { 1: "1p", 2: "2p", 5: "5p", 10: "10p", 20: "20p", 50: "50p", 100: "£1", 200: "£2" };
const COIN_COLORS: Record<number, string> = { 1: "#b87333", 2: "#b87333", 5: "#b87333", 10: "#C0C0C0", 20: "#C0C0C0", 50: "#C0C0C0", 100: "#FFD700", 200: "#FFD700" };

function formatPence(p: number) { return p >= 100 ? `£${(p / 100).toFixed(2)}` : `${p}p`; }

function CoinCounterGame() {
  const [stage, setStage] = useState<Stage>("P4");
  const [diff, setDiff] = useState<Diff>("core");
  const [score, setScore] = useState(0);
  const [msg, setMsg] = useState("");
  const [answered, setAnswered] = useState(false);
  const [target, setTarget] = useState(0);
  const [qType, setQType] = useState<"make"|"change">("make");
  const [changeFrom, setChangeFrom] = useState(0);
  const [selected, setSelected] = useState<number[]>([]);
  const [fewest, setFewest] = useState(false);
  const availableCoins = stage === "P4" ? [1,2,5,10,20,50,100] : COIN_VALS;

  const gen = useCallback((s = stage, d = diff) => {
    const maxP: Record<Stage, number> = { P4: 100, P5: 500, P6: 1000, P7: 2000 };
    const max = d === "support" ? Math.floor(maxP[s] / 2) : d === "challenge" ? maxP[s] : Math.floor(maxP[s] * 0.75);
    const isChange = (s === "P5" || s === "P6" || s === "P7") && Math.random() < 0.4;
    let t: number;
    if (d === "support") {
      t = (Math.floor(Math.random() * (max / 10)) + 1) * 10;
    } else {
      t = Math.floor(Math.random() * (max - 5)) + 5;
    }
    if (isChange) {
      const from = s === "P5" ? 500 : s === "P6" ? (Math.random() < 0.5 ? 500 : 1000) : (Math.random() < 0.5 ? 1000 : 2000);
      const itemCost = Math.floor(Math.random() * (from - 50)) + 50;
      setTarget(from - itemCost);
      setChangeFrom(from);
      setQType("change");
    } else {
      setTarget(t);
      setQType("make");
      setChangeFrom(0);
    }
    setFewest(d === "challenge");
    setSelected([]); setAnswered(false); setMsg("");
  }, [stage, diff]);

  useEffect(() => { gen(); }, []);

  function changeSettings(s: Stage, d: Diff) { setStage(s); setDiff(d); setScore(0); gen(s, d); }
  function addCoin(val: number) { if (!answered) setSelected(prev => [...prev, val]); }
  function removeCoin(idx: number) { if (!answered) setSelected(prev => prev.filter((_, i) => i !== idx)); }
  const total = selected.reduce((a, b) => a + b, 0);

  function check() {
    if (answered) return;
    setAnswered(true);
    if (total === target) {
      if (fewest) {
        // calculate min coins greedily
        let rem = target; let count = 0;
        const av = (stage === "P4" ? [1,2,5,10,20,50,100] : COIN_VALS).slice().sort((a,b) => b - a);
        for (const c of av) { while (rem >= c) { rem -= c; count++; } }
        if (selected.length <= count) { setScore(s => s + 1); setMsg(`✅ Perfect! ${selected.length} coins — the fewest possible!`); confetti({ particleCount: 80, spread: 70 }); }
        else { setScore(s => s + 1); setMsg(`✅ Correct total! But you used ${selected.length} coins — the fewest is ${count}.`); }
      } else { setScore(s => s + 1); setMsg(`✅ Correct! ${formatPence(target)}`); }
    } else { setMsg(`❌ You made ${formatPence(total)} — the target was ${formatPence(target)}`); }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14, padding: "16px 12px", flex: 1 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", maxWidth: 620 }}>
        <span style={{ fontFamily: FONT, fontSize: "1.5rem", color: C.yellow }}>🪙 Coin Counter</span>
      </div>
      <StageAndDiffPicker stage={stage} setStage={s => changeSettings(s, diff)} diff={diff} setDiff={d => changeSettings(stage, d)} color={C.yellow} />
      <div style={{ background: C.surface, border: `3px solid ${C.yellow}`, borderRadius: 18, padding: "20px 30px", textAlign: "center", width: "100%", maxWidth: 620 }}>
        {qType === "make" ? (
          <p style={{ fontFamily: FONT, fontSize: "2.5rem", color: C.yellow, margin: 0 }}>Make {formatPence(target)}</p>
        ) : (
          <p style={{ fontFamily: FONT, fontSize: "2rem", color: C.yellow, margin: 0 }}>Change from {formatPence(changeFrom)}<br/><span style={{ fontSize: "1.2rem", color: C.muted }}>Give back {formatPence(target)}</span></p>
        )}
        {fewest && <p style={{ fontFamily: "Nunito,sans-serif", fontWeight: 700, color: C.purple, margin: "6px 0 0" }}>⭐ Use the fewest coins possible!</p>}
      </div>
      {/* Coins to pick */}
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
        {availableCoins.map(v => (
          <button key={v} onClick={() => addCoin(v)} disabled={answered} style={{ width: 64, height: 64, borderRadius: "50%", border: `3px solid ${COIN_COLORS[v]}`, background: `${COIN_COLORS[v]}22`, fontFamily: FONT, fontSize: "1rem", color: COIN_COLORS[v], cursor: answered ? "not-allowed" : "pointer", opacity: answered ? 0.5 : 1, transition: "transform .1s" }}
            onMouseEnter={e => { if (!answered) (e.currentTarget as HTMLElement).style.transform = "scale(1.1)"; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = "scale(1)"; }}
          >{COIN_LABELS[v]}</button>
        ))}
      </div>
      {/* Selected coins (purse) */}
      <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 14, padding: "10px 16px", minHeight: 50, width: "100%", maxWidth: 620, display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
        <span style={{ fontFamily: "Nunito,sans-serif", fontWeight: 800, fontSize: ".85rem", color: C.muted, marginRight: 8 }}>Purse:</span>
        {selected.length === 0 && <span style={{ fontFamily: "Nunito,sans-serif", color: C.muted, fontSize: ".85rem" }}>Tap coins to add them</span>}
        {selected.map((v, i) => (
          <button key={i} onClick={() => removeCoin(i)} disabled={answered} style={{ width: 40, height: 40, borderRadius: "50%", border: `2px solid ${COIN_COLORS[v]}`, background: `${COIN_COLORS[v]}33`, fontFamily: "Nunito,sans-serif", fontWeight: 900, fontSize: ".7rem", color: COIN_COLORS[v], cursor: answered ? "default" : "pointer" }}>{COIN_LABELS[v]}</button>
        ))}
        <span style={{ marginLeft: "auto", fontFamily: FONT, fontSize: "1.2rem", color: total === target ? C.green : C.text }}>= {formatPence(total)}</span>
      </div>
      <Btn onClick={check} color={C.yellow} disabled={answered || selected.length === 0}>Check</Btn>
      <MsgBar color={msg.startsWith("✅") ? C.green : msg.startsWith("❌") ? C.red : undefined}>{msg || "Pick coins to make the amount!"}</MsgBar>
      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <span style={{ fontFamily: "Nunito,sans-serif", fontWeight: 800, fontSize: ".9rem", color: C.muted, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 20, padding: "4px 12px" }}>Score: {score}</span>
        <Btn onClick={() => gen()} color={C.yellow}>Next ➜</Btn>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   GAME — SPELLING BEE BUZZ
═══════════════════════════════════════════════════════════ */
const SPELL_WORDS: Record<Stage, { word: string; hint?: string }[]> = {
  P4: [
    {word:"because",hint:"b-e-c…"},{word:"friend",hint:"f-r-i…"},{word:"said",hint:"s-a…"},{word:"people",hint:"p-e-o…"},{word:"their",hint:"t-h-e…"},
    {word:"would",hint:"w-o-u…"},{word:"could",hint:"c-o-u…"},{word:"should",hint:"s-h-o…"},{word:"water",hint:"w-a…"},{word:"again",hint:"a-g…"},
    {word:"beautiful",hint:"b-e-a…"},{word:"different",hint:"d-i-f…"},{word:"every",hint:"e-v…"},{word:"through",hint:"t-h-r…"},{word:"though",hint:"t-h-o…"},
    {word:"thought",hint:"t-h-o…"},{word:"where",hint:"w-h-e…"},{word:"there",hint:"t-h-e…"},{word:"which",hint:"w-h-i…"},{word:"enough",hint:"e-n-o…"},
    {word:"school",hint:"s-c-h…"},{word:"caught",hint:"c-a-u…"},{word:"brother",hint:"b-r-o…"},{word:"tongue",hint:"t-o-n…"},{word:"surprise",hint:"s-u-r…"},
  ],
  P5: [
    {word:"disappear"},{word:"unfriendly"},{word:"rewriting"},{word:"carefully"},{word:"happily"},
    {word:"government"},{word:"environment"},{word:"beginning"},{word:"February"},{word:"Wednesday"},
    {word:"definitely"},{word:"separate"},{word:"recognise"},{word:"opportunity"},{word:"especially"},
    {word:"immediately"},{word:"regularly"},{word:"accidentally"},{word:"occasionally"},{word:"necessary"},
    {word:"impossible"},{word:"uncomfortable"},{word:"unbelievable"},{word:"disappointed"},{word:"remembering"},
  ],
  P6: [
    {word:"knight"},{word:"gnome"},{word:"wrinkle"},{word:"autumn"},{word:"whistle"},
    {word:"scissors"},{word:"rhythm"},{word:"knowledge"},{word:"guarantee"},{word:"parliament"},
    {word:"conscience"},{word:"fascinate"},{word:"physical"},{word:"restaurant"},{word:"programme"},
    {word:"atmosphere"},{word:"communicate"},{word:"pronunciation"},{word:"embarrass"},{word:"committee"},
    {word:"possession"},{word:"accommodation"},{word:"exaggerate"},{word:"mischievous"},{word:"privilege"},
  ],
  P7: [
    {word:"phenomenon"},{word:"questionnaire"},{word:"correspondence"},{word:"particularly"},{word:"sufficient"},
    {word:"acknowledge"},{word:"assassination"},{word:"bureaucracy"},{word:"catastrophe"},{word:"entrepreneur"},
    {word:"maintenance"},{word:"occasionally"},{word:"surveillance"},{word:"lieutenant"},{word:"refrigerator"},
    {word:"sophisticated"},{word:"miscellaneous"},{word:"extraordinary"},{word:"acquaintance"},{word:"conscientious"},
    {word:"superintendent"},{word:"manoeuvre"},{word:"reconnaissance"},{word:"millennium"},{word:"perpendicular"},
  ],
};

function SpellingBeeBuzzGame() {
  const [stage, setStage] = useState<Stage>("P4");
  const [diff, setDiff] = useState<Diff>("core");
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [msg, setMsg] = useState("");
  const [phase, setPhase] = useState<"show"|"type"|"result">("show");
  const [word, setWord] = useState<{ word: string; hint?: string } | null>(null);
  const [inputVal, setInputVal] = useState("");
  const [showTimer, setShowTimer] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const getDuration = (d: Diff) => d === "support" ? 5000 : d === "core" ? 3000 : 1500;

  const gen = useCallback((s = stage, d = diff) => {
    const pool = SPELL_WORDS[s];
    const w = pool[Math.floor(Math.random() * pool.length)];
    setWord(w); setPhase("show"); setInputVal(""); setMsg(""); setShowTimer(100);
    // start countdown
    if (timerRef.current) clearInterval(timerRef.current);
    const dur = getDuration(d);
    const step = 50;
    let elapsed = 0;
    timerRef.current = setInterval(() => {
      elapsed += step;
      setShowTimer(Math.max(0, 100 - (elapsed / dur) * 100));
      if (elapsed >= dur) {
        clearInterval(timerRef.current!);
        timerRef.current = null;
        setPhase("type");
      }
    }, step);
  }, [stage, diff]);

  useEffect(() => { gen(); return () => { if (timerRef.current) clearInterval(timerRef.current); }; }, []);

  function changeSettings(s: Stage, d: Diff) { setStage(s); setDiff(d); setScore(0); setStreak(0); gen(s, d); }

  function check() {
    if (phase !== "type" || !word) return;
    setPhase("result");
    if (inputVal.trim().toLowerCase() === word.word.toLowerCase()) {
      setScore(s => s + 1); setStreak(s => s + 1);
      setMsg(`✅ Correct! "${word.word}"`);
      if (streak + 1 >= 5) confetti({ particleCount: 80, spread: 70 });
    } else {
      setStreak(0);
      setMsg(`❌ The correct spelling is "${word.word}"`);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14, padding: "16px 12px", flex: 1 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", maxWidth: 620 }}>
        <span style={{ fontFamily: FONT, fontSize: "1.5rem", color: C.amber }}>🐝 Spelling Bee Buzz</span>
      </div>
      <StageAndDiffPicker stage={stage} setStage={s => changeSettings(s, diff)} diff={diff} setDiff={d => changeSettings(stage, d)} color={C.amber} />
      <div style={{ background: C.surface, border: `3px solid ${C.amber}`, borderRadius: 18, padding: "28px 40px", textAlign: "center", width: "100%", maxWidth: 620, position: "relative", overflow: "hidden" }}>
        {/* Timer bar */}
        {phase === "show" && <div style={{ position: "absolute", top: 0, left: 0, height: 4, width: `${showTimer}%`, background: C.amber, transition: "width 50ms linear" }} />}
        {phase === "show" && word && (
          <p style={{ fontFamily: FONT, fontSize: "3rem", color: C.amber, margin: 0, letterSpacing: 6 }}>{word.word}</p>
        )}
        {phase === "type" && (
          <div>
            <p style={{ fontFamily: FONT, fontSize: "1.8rem", color: C.muted, margin: 0 }}>Now spell it!</p>
            <p style={{ fontFamily: "Nunito,sans-serif", fontWeight: 700, color: C.muted, fontSize: ".85rem", marginTop: 4 }}>{word?.word.length} letters</p>
          </div>
        )}
        {phase === "result" && word && (
          <p style={{ fontFamily: FONT, fontSize: "3rem", color: inputVal.trim().toLowerCase() === word.word.toLowerCase() ? C.green : C.red, margin: 0, letterSpacing: 4 }}>{word.word}</p>
        )}
      </div>
      {phase === "type" && (
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <input value={inputVal} onChange={e => setInputVal(e.target.value)} onKeyDown={e => e.key === "Enter" && check()} autoFocus placeholder="Type the word…"
            style={{ background: C.surface, border: `2px solid ${C.border}`, borderRadius: 12, padding: "12px 18px", fontFamily: FONT, fontSize: "1.5rem", color: C.text, width: 260, textAlign: "center", outline: "none" }} />
          <Btn onClick={check} color={C.amber}>Check</Btn>
          {diff === "support" && word?.hint && <span style={{ fontFamily: "Nunito,sans-serif", fontWeight: 700, color: C.muted }}>Hint: {word.hint}</span>}
        </div>
      )}
      <MsgBar color={msg.startsWith("✅") ? C.green : msg.startsWith("❌") ? C.red : undefined}>{msg || (phase === "show" ? "Look carefully at the word!" : phase === "type" ? "Type the word from memory!" : "")}</MsgBar>
      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <span style={{ fontFamily: "Nunito,sans-serif", fontWeight: 800, fontSize: ".9rem", color: C.muted, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 20, padding: "4px 12px" }}>Score: {score} | Streak: {streak}</span>
        {phase === "result" && <Btn onClick={() => gen()} color={C.amber}>Next Word ➜</Btn>}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   GAME — SYNONYM SWAP
═══════════════════════════════════════════════════════════ */
const SYNSW_DATA: Record<Stage, { word: string; type: "synonym"|"antonym"; correct: string; distractors: string[] }[]> = {
  P4: [
    {word:"big",type:"synonym",correct:"large",distractors:["small","thin","round"]},
    {word:"happy",type:"synonym",correct:"glad",distractors:["sad","angry","tired"]},
    {word:"sad",type:"synonym",correct:"unhappy",distractors:["glad","sleepy","calm"]},
    {word:"fast",type:"synonym",correct:"quick",distractors:["slow","heavy","long"]},
    {word:"small",type:"synonym",correct:"tiny",distractors:["huge","tall","wide"]},
    {word:"nice",type:"synonym",correct:"kind",distractors:["mean","loud","dull"]},
    {word:"scared",type:"synonym",correct:"afraid",distractors:["brave","calm","strong"]},
    {word:"angry",type:"synonym",correct:"cross",distractors:["happy","quiet","gentle"]},
    {word:"cold",type:"synonym",correct:"chilly",distractors:["warm","bright","soft"]},
    {word:"start",type:"synonym",correct:"begin",distractors:["stop","end","wait"]},
    {word:"shut",type:"synonym",correct:"close",distractors:["open","lock","push"]},
    {word:"loud",type:"synonym",correct:"noisy",distractors:["quiet","soft","calm"]},
    {word:"easy",type:"synonym",correct:"simple",distractors:["hard","long","tricky"]},
    {word:"pretty",type:"synonym",correct:"beautiful",distractors:["ugly","plain","dark"]},
    {word:"slim",type:"synonym",correct:"thin",distractors:["fat","wide","round"]},
    {word:"wet",type:"synonym",correct:"damp",distractors:["dry","hot","dusty"]},
    {word:"shout",type:"synonym",correct:"yell",distractors:["whisper","sing","talk"]},
    {word:"look",type:"synonym",correct:"gaze",distractors:["hear","smell","taste"]},
    {word:"run",type:"synonym",correct:"sprint",distractors:["walk","sit","crawl"]},
    {word:"cry",type:"synonym",correct:"weep",distractors:["laugh","smile","grin"]},
  ],
  P5: [
    {word:"enormous",type:"synonym",correct:"huge",distractors:["tiny","narrow","short"]},
    {word:"furious",type:"synonym",correct:"angry",distractors:["calm","happy","bored"]},
    {word:"timid",type:"synonym",correct:"shy",distractors:["bold","loud","brave"]},
    {word:"weary",type:"synonym",correct:"tired",distractors:["awake","excited","fresh"]},
    {word:"brave",type:"synonym",correct:"courageous",distractors:["scared","weak","timid"]},
    {word:"gloomy",type:"synonym",correct:"miserable",distractors:["cheerful","bright","sunny"]},
    {word:"wealthy",type:"synonym",correct:"rich",distractors:["poor","cheap","free"]},
    {word:"ancient",type:"synonym",correct:"old",distractors:["modern","new","fresh"]},
    {word:"swift",type:"synonym",correct:"rapid",distractors:["sluggish","still","lazy"]},
    {word:"dreadful",type:"synonym",correct:"terrible",distractors:["wonderful","decent","fine"]},
    {word:"feeble",type:"synonym",correct:"weak",distractors:["strong","firm","tough"]},
    {word:"gigantic",type:"synonym",correct:"massive",distractors:["miniature","slim","petite"]},
    {word:"cunning",type:"synonym",correct:"clever",distractors:["foolish","honest","dull"]},
    {word:"mend",type:"synonym",correct:"repair",distractors:["break","damage","ruin"]},
    {word:"vanish",type:"synonym",correct:"disappear",distractors:["appear","arrive","grow"]},
    {word:"reply",type:"synonym",correct:"answer",distractors:["ask","ignore","forget"]},
    {word:"tremble",type:"synonym",correct:"shake",distractors:["freeze","stand","balance"]},
    {word:"perhaps",type:"synonym",correct:"maybe",distractors:["never","always","certainly"]},
    {word:"occur",type:"synonym",correct:"happen",distractors:["prevent","avoid","miss"]},
    {word:"assist",type:"synonym",correct:"help",distractors:["hinder","block","stop"]},
  ],
  P6: [
    {word:"brave",type:"antonym",correct:"cowardly",distractors:["bold","heroic","daring"]},
    {word:"generous",type:"antonym",correct:"selfish",distractors:["kind","giving","helpful"]},
    {word:"purchase",type:"synonym",correct:"buy",distractors:["sell","borrow","rent"]},
    {word:"commence",type:"synonym",correct:"begin",distractors:["finish","pause","halt"]},
    {word:"transparent",type:"antonym",correct:"opaque",distractors:["clear","visible","shiny"]},
    {word:"expand",type:"antonym",correct:"shrink",distractors:["grow","stretch","swell"]},
    {word:"temporary",type:"antonym",correct:"permanent",distractors:["brief","short","passing"]},
    {word:"victory",type:"antonym",correct:"defeat",distractors:["win","triumph","success"]},
    {word:"demolish",type:"synonym",correct:"destroy",distractors:["build","create","repair"]},
    {word:"peculiar",type:"synonym",correct:"strange",distractors:["normal","usual","common"]},
    {word:"seldom",type:"synonym",correct:"rarely",distractors:["often","always","usually"]},
    {word:"exterior",type:"antonym",correct:"interior",distractors:["outside","surface","edge"]},
    {word:"ascend",type:"antonym",correct:"descend",distractors:["climb","rise","soar"]},
    {word:"genuine",type:"antonym",correct:"fake",distractors:["real","true","honest"]},
    {word:"maximum",type:"antonym",correct:"minimum",distractors:["most","highest","greatest"]},
    {word:"occupied",type:"antonym",correct:"vacant",distractors:["busy","full","taken"]},
    {word:"abundant",type:"synonym",correct:"plentiful",distractors:["scarce","rare","sparse"]},
    {word:"cautious",type:"synonym",correct:"careful",distractors:["reckless","hasty","bold"]},
    {word:"detest",type:"synonym",correct:"hate",distractors:["love","enjoy","admire"]},
    {word:"permit",type:"synonym",correct:"allow",distractors:["forbid","block","ban"]},
  ],
  P7: [
    {word:"benevolent",type:"synonym",correct:"kind",distractors:["cruel","harsh","wicked"]},
    {word:"loquacious",type:"synonym",correct:"talkative",distractors:["silent","quiet","reserved"]},
    {word:"meticulous",type:"synonym",correct:"thorough",distractors:["careless","sloppy","hasty"]},
    {word:"vindictive",type:"synonym",correct:"spiteful",distractors:["forgiving","gentle","merciful"]},
    {word:"resilient",type:"synonym",correct:"tough",distractors:["fragile","delicate","weak"]},
    {word:"ambiguous",type:"antonym",correct:"clear",distractors:["vague","uncertain","hazy"]},
    {word:"audacious",type:"synonym",correct:"bold",distractors:["timid","cautious","meek"]},
    {word:"frugal",type:"synonym",correct:"thrifty",distractors:["wasteful","extravagant","lavish"]},
    {word:"jubilant",type:"synonym",correct:"joyful",distractors:["gloomy","miserable","sombre"]},
    {word:"obsolete",type:"synonym",correct:"outdated",distractors:["modern","current","new"]},
    {word:"precarious",type:"antonym",correct:"safe",distractors:["risky","dangerous","unstable"]},
    {word:"eloquent",type:"synonym",correct:"articulate",distractors:["unclear","stuttering","mumbling"]},
    {word:"adversity",type:"antonym",correct:"prosperity",distractors:["hardship","struggle","misfortune"]},
    {word:"conceal",type:"antonym",correct:"reveal",distractors:["hide","cover","mask"]},
    {word:"replenish",type:"synonym",correct:"refill",distractors:["empty","drain","deplete"]},
    {word:"imminent",type:"synonym",correct:"approaching",distractors:["distant","remote","unlikely"]},
    {word:"pinnacle",type:"synonym",correct:"peak",distractors:["base","bottom","valley"]},
    {word:"tranquil",type:"antonym",correct:"chaotic",distractors:["peaceful","calm","serene"]},
    {word:"profound",type:"synonym",correct:"deep",distractors:["shallow","trivial","slight"]},
    {word:"elaborate",type:"synonym",correct:"detailed",distractors:["simple","plain","basic"]},
  ],
};

function SynonymSwapGame() {
  const [stage, setStage] = useState<Stage>("P4");
  const [diff, setDiff] = useState<Diff>("core");
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [msg, setMsg] = useState("");
  const [answered, setAnswered] = useState(false);
  const [q, setQ] = useState<typeof SYNSW_DATA["P4"][0] | null>(null);
  const [opts, setOpts] = useState<string[]>([]);
  const [picked, setPicked] = useState<Record<string, "correct"|"wrong">>({});
  const [timeLeft, setTimeLeft] = useState(100);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const getTimerMs = (d: Diff) => d === "support" ? 15000 : d === "core" ? 10000 : 7000;

  const gen = useCallback((s = stage, d = diff) => {
    const pool = SYNSW_DATA[s];
    const item = pool[Math.floor(Math.random() * pool.length)];
    const numOpts = d === "support" ? 3 : d === "challenge" ? 5 : 4;
    const options = [item.correct, ...item.distractors.slice(0, numOpts - 1)].sort(() => Math.random() - 0.5);
    setQ(item); setOpts(options); setPicked({}); setMsg(""); setAnswered(false); setTimeLeft(100);
    // start timer
    if (timerRef.current) clearInterval(timerRef.current);
    const dur = getTimerMs(d);
    const step = 100;
    let elapsed = 0;
    timerRef.current = setInterval(() => {
      elapsed += step;
      const tl = Math.max(0, 100 - (elapsed / dur) * 100);
      setTimeLeft(tl);
      if (tl <= 0) {
        clearInterval(timerRef.current!);
        timerRef.current = null;
        // auto-fail: use functional updates to avoid stale closure
        setAnswered(true);
        setPicked(prev => ({ ...prev, [item.correct]: "correct" }));
        setMsg(`⏰ Time's up! The answer was "${item.correct}"`);
        setStreak(0);
      }
    }, step);
  }, [stage, diff]);

  useEffect(() => { gen(); return () => { if (timerRef.current) clearInterval(timerRef.current); }; }, []);

  function changeSettings(s: Stage, d: Diff) { setStage(s); setDiff(d); setScore(0); setStreak(0); gen(s, d); }

  function pick(val: string) {
    if (answered || !q) return;
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    setAnswered(true);
    if (val === q.correct) {
      setPicked({ [val]: "correct" }); setScore(s => s + 1); setStreak(s => s + 1);
      setMsg(`✅ Correct! "${q.word}" → "${q.correct}"`);
      if (streak + 1 >= 5) confetti({ particleCount: 80, spread: 70 });
    } else {
      setPicked({ [val]: "wrong", [q.correct]: "correct" }); setStreak(0);
      setMsg(`❌ The answer was "${q.correct}"`);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14, padding: "16px 12px", flex: 1 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", maxWidth: 620 }}>
        <span style={{ fontFamily: FONT, fontSize: "1.5rem", color: C.green }}>🔄 Synonym Swap</span>
      </div>
      <StageAndDiffPicker stage={stage} setStage={s => changeSettings(s, diff)} diff={diff} setDiff={d => changeSettings(stage, d)} color={C.green} />
      <div style={{ background: C.surface, border: `3px solid ${C.green}`, borderRadius: 18, padding: "24px 40px", textAlign: "center", width: "100%", maxWidth: 620, position: "relative", overflow: "hidden" }}>
        {/* Timer bar */}
        <div style={{ position: "absolute", top: 0, left: 0, height: 4, width: `${timeLeft}%`, background: timeLeft > 30 ? C.green : C.red, transition: "width 100ms linear" }} />
        <p style={{ fontFamily: "Nunito,sans-serif", fontWeight: 700, color: C.muted, margin: "0 0 6px", fontSize: ".9rem" }}>
          Find {q?.type === "antonym" ? "an antonym" : "a synonym"} for:
        </p>
        <p style={{ fontFamily: FONT, fontSize: "3rem", color: C.green, margin: 0 }}>{q?.word}</p>
      </div>
      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", justifyContent: "center" }}>
        {opts.map(o => <OptBtn key={o} onClick={() => pick(o)} state={picked[o]}>{o}</OptBtn>)}
      </div>
      <MsgBar color={msg.startsWith("✅") ? C.green : msg.startsWith("❌") || msg.startsWith("⏰") ? C.red : undefined}>{msg || "Pick the best match!"}</MsgBar>
      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <span style={{ fontFamily: "Nunito,sans-serif", fontWeight: 800, fontSize: ".9rem", color: C.muted, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 20, padding: "4px 12px" }}>Score: {score} | Streak: {streak}</span>
        <Btn onClick={() => gen()} color={C.green}>Next ➜</Btn>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   HUB & NAVIGATION
═══════════════════════════════════════════════════════════ */
const LIT_GAMES = [
  { id: "wordle",      name: "Wordle",               icon: "🔤", desc: "Teacher sets the word — class guesses in 6 tries",              color: C.red    },
  { id: "flags",       name: "Guess the Flag",       icon: "🏳️", desc: "Look at the flag and pick the right country!",                  color: C.green  },
  { id: "country",     name: "Country Guesser",      icon: "🌍", desc: "Guess the secret country — distance and direction clues!",      color: C.blue   },
  { id: "sentence",    name: "Sentence Fix",         icon: "✏️", desc: "Tap the red error words and fix the sentence",                  color: C.purple },
  { id: "spelling",    name: "Spelling Bee Buzz",    icon: "🐝", desc: "See the word, remember it, spell it right!",                     color: C.amber },
  { id: "timeline",    name: "Timeline",             icon: "📅", desc: "Guess the year — how close can you get?",                       color: C.orange },
  { id: "convince",    name: "Convince the Class",   icon: "🗣", desc: "Pick a motion and debate it — persuasive oracy for the whole class!", color: C.green },
  { id: "finditfast",  name: "Find It Fast",         icon: "🔍", desc: "Tap the nouns, verbs, connectives and more — spot them fast!",  color: C.purple },
  { id: "feelings",    name: "Feelings Thermometer", icon: "🌡️", desc: "Read the scenario — how does it make you feel?",               color: "#f43f5e" },
  { id: "synonymswap", name: "Synonym Swap",         icon: "🔄", desc: "Match words to their synonyms and antonyms!",                    color: C.green },
];
const NUM_GAMES = [
  { id: "factor", name: "Factor Hunter", icon: "🔍", desc: "Reveal clues to find the mystery number", color: C.purple },
  { id: "inverse", name: "Inverse It", icon: "⚡", desc: "Quick-fire multiplication and division recall", color: C.purple },
  { id: "fracnum", name: "Fraction of a Number", icon: "🍕", desc: "Find ½, ¼, ¾, ⅓ of quantities", color: C.green },
  { id: "spotmistake", name: "Spot the Mistake", icon: "🔎", desc: "Correct or wrong? Spot the calculation error", color: C.orange },
  { id: "timeread", name: "Time Trap", icon: "⏰", desc: "Read the clock — pick the right time", color: C.red },
  { id: "placevalue", name: "Place Value Popper", icon: "💥", desc: "What is the highlighted digit worth?", color: C.blue },
  { id: "sequence", name: "What Comes Next?", icon: "🔢", desc: "Complete the number pattern!", color: C.amber },
  { id: "coins", name: "Coin Counter", icon: "🪙", desc: "Make amounts and give change with coins", color: C.yellow },
];

function GameCard({ game, onClick }: { game: typeof LIT_GAMES[0]; onClick: () => void }) {
  return (
    <button onClick={onClick} style={{ background: C.surface, border: `2px solid ${C.border}`, borderRadius: 24, padding: 24, cursor: "pointer", transition: "transform .2s, border-color .2s", display: "flex", flexDirection: "column", alignItems: "center", gap: 16, minHeight: 180, boxShadow: "0 8px 0 rgba(0,0,0,0.2)" }}
      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = "translateY(-4px)"; (e.currentTarget as HTMLElement).style.borderColor = game.color; }}
      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = "translateY(0)"; (e.currentTarget as HTMLElement).style.borderColor = C.border; }}
    >
      <span style={{ fontSize: "3.5rem" }}>{game.icon}</span>
      <span style={{ fontFamily: FONT, fontSize: "1.5rem", color: "#fff" }}>{game.name}</span>
      <span style={{ fontFamily: "Nunito,sans-serif", fontWeight: 700, fontSize: ".9rem", color: C.muted, textAlign: "center" }}>{game.desc}</span>
    </button>
  );
}

type GameId = "wordle"|"flags"|"country"|"sentence"|"timeline"|"convince"|"factor"|"inverse"|"fracnum"|"spotmistake"|"timeread"|"finditfast"|"feelings"|"spelling"|"synonymswap"|"placevalue"|"sequence"|"coins"|null;

export default function GamesHub() {
  const [, setLocation] = useLocation();
  const [tab, setTab] = useState<"lit"|"num">("lit");
  const [activeGame, setActiveGame] = useState<GameId>(null);

  function renderGame() {
    if (activeGame === "wordle") return <WordleGame />;
    if (activeGame === "flags") return <GuessTheFlagGame />;
    if (activeGame === "country") return <CountryGuesserGame />;
    if (activeGame === "sentence") return <SentenceFixer />;
    if (activeGame === "timeline") return <TimelineYearGame />;
    if (activeGame === "convince") return <ConvinceTheClass />;
    if (activeGame === "factor") return <FactorHunterGame />;
    if (activeGame === "inverse") return <InverseItGame />;
    if (activeGame === "fracnum") return <FractionOfNumberGame />;
    if (activeGame === "spotmistake") return <SpotMistakeGame />;
    if (activeGame === "timeread") return <TimeReadGame />;
    if (activeGame === "finditfast") return <FindItFastGame />;
    if (activeGame === "feelings") return <FeelingsThermometerGame />;
    if (activeGame === "placevalue") return <PlaceValuePopperGame />;
    if (activeGame === "sequence") return <WhatComesNextGame />;
    if (activeGame === "coins") return <CoinCounterGame />;
    if (activeGame === "spelling") return <SpellingBeeBuzzGame />;
    if (activeGame === "synonymswap") return <SynonymSwapGame />;
    return null;
  }

  const tabStyle = (t: "lit"|"num") => ({
    padding: "10px 24px", borderRadius: 50, border: "none",
    background: tab === t ? C.blue : "transparent",
    color: tab === t ? "#fff" : C.muted,
    fontFamily: FONT, fontSize: "1.2rem", cursor: "pointer"
  } as React.CSSProperties);

  return (
    <div className="fixed inset-0 overflow-hidden flex flex-col" style={{ background: C.bg, color: C.text, fontFamily: "Nunito,sans-serif" }}>
      {/* Top Bar */}
      <header style={{ padding: "12px 24px", background: C.surface, borderBottom: `2px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <button onClick={() => activeGame ? setActiveGame(null) : setLocation("/")} style={{ background: "none", border: "none", color: C.text, cursor: "pointer" }}><ChevronLeft size={32}/></button>
          <h1 style={{ fontFamily: FONT, fontSize: "2rem", color: C.blue, margin: 0 }}>Games Hub</h1>
        </div>
        {!activeGame && (
          <div style={{ display: "flex", background: C.bg, padding: 4, borderRadius: 50, border: `1px solid ${C.border}` }}>
            <button onClick={() => setTab("lit")} style={tabStyle("lit")}>Literacy</button>
            <button onClick={() => setTab("num")} style={tabStyle("num")}>Numeracy</button>
          </div>
        )}
      </header>

      {/* Content */}
      <main style={{ flex: 1, minHeight: 0, overflowY: activeGame ? "hidden" : "auto", display: "flex", flexDirection: "column", padding: 24, alignItems: "center" }}>
        {activeGame ? renderGame() : (
          <div style={{ width: "100%", maxWidth: 1000, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px,1fr))", gap: 24 }}>
            {(tab === "lit" ? LIT_GAMES : NUM_GAMES).map(g => (
              <GameCard key={g.id} game={g} onClick={() => setActiveGame(g.id as GameId)} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
