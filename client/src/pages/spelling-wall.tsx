import { useState, useMemo, useEffect, useRef } from "react";
import { Link } from "wouter";
import { ArrowLeft, Volume2, Info } from "lucide-react";

const DATA = {
  4: {
    ss: { set:"Set 14", pattern:"ti = /sh/", hl:"ti", words:["patient","station","position","fraction","national"], mistakes:["payshent","stashon","poshition","frackshon","nashonal"], dictation:"I was patient at the busy station." },
    mm: { set:"Set 14", pattern:"ti = /sh/", hl:"ti", words:["nation","action","option","mention","section"], mistakes:["nashon","acshon","opshon","menshon","secshon"], dictation:"The best option was to take action." },
    gg: { set:"Set 14", pattern:"ou/ow = /ow/", hl:["ou","ow"], words:["out","shout","cloud","down","town"], mistakes:["owt","showt","clowd","doun","toun"], dictation:"A big cloud came down over the town." },
  },
  5: {
    ss: { set:"Set 15", pattern:"si = /sh//zh/", hl:"si", words:["mansion","expansion","dimension","television","occasion"], mistakes:["manshon","expanshon","dimenshon","televishon","ocashon"], dictation:"We watched television on a special occasion." },
    mm: { set:"Set 15", pattern:"si = /sh//zh/", hl:"si", words:["session","mission","vision","pension","tension"], mistakes:["seshon","mishon","vishon","penshon","tenshon"], dictation:"The team felt tension during the long session." },
    gg: { set:"Set 15", pattern:"Silent Letters", hl:null, words:["know","knock","wrap","lamb","sign"], mistakes:["no","nock","rap","lam","sine"], dictation:"I know how to wrap a gift." },
  },
  6: {
    ss: { set:"Set 16", pattern:"ei/eigh = /ai/", hl:["eigh","ei"], words:["neighbour","freight","reindeer","eighteen","eighty"], mistakes:["naybour","frayt","rayndeer","ayteen","ayty"], dictation:"My neighbour is eighty years old." },
    mm: { set:"Set 16", pattern:"ei/eigh = /ai/", hl:["eigh","ei"], words:["eight","weigh","sleigh","neigh","weight"], mistakes:["ayt","way","slay","nay","wayt"], dictation:"The horse began to neigh when it felt the weight." },
    gg: { set:"Set 16", pattern:"tch = /ch/", hl:"tch", words:["catch","match","fetch","witch","hutch"], mistakes:["cach","mach","fech","wich","huch"], dictation:"I had to fetch the ball to catch it." },
  },
  8: {
    ss: { set:"Set 18", pattern:"ture = /chə/", hl:"ture", words:["adventure","temperature","architecture","manufacture","literature"], mistakes:["adventcher","tempercher","arkitekcher","manufacher","literacher"], dictation:"We read some literature about a big adventure." },
    mm: { set:"Set 18", pattern:"ture = /chə/", hl:"ture", words:["picture","nature","creature","mixture","capture"], mistakes:["pikcher","naicher","creacher","mixcher","capcher"], dictation:"I took a picture of the creature in nature." },
    gg: { set:"Set 17", pattern:"wr = /r/", hl:"wr", words:["write","wrong","wrap","wrist","wrote"], mistakes:["rite","rong","rap","rist","rote"], dictation:"She wrote the wrong word on her wrist." },
  },
  9: {
    ss: { set:"Set 17", pattern:"o = /u/", hl:"o", words:["stomach","accomplish","comfort","frontier","government"], mistakes:["stumack","acumplish","cumfort","frunteer","guvurnment"], dictation:"The government worked hard to comfort the people." },
    mm: { set:"Set 17", pattern:"o = /u/", hl:"o", words:["come","some","mother","other","brother"], mistakes:["cum","sum","muther","uther","bruther"], dictation:"My mother asked my brother and some others to come in." },
    gg: { set:"Set 18", pattern:"ea = /e/", hl:"ea", words:["head","bread","dead","ready","heavy"], mistakes:["hed","bred","ded","reddy","hevy"], dictation:"The heavy bread was ready to eat." },
  },
  10: {
    ss: { set:"Set 19", pattern:"ie = /ee/", hl:"ie", words:["achieve","retrieve","believe","relieve","grief"], mistakes:["acheeve","retreeve","beleeve","releeve","greef"], dictation:"I believe we can achieve great things." },
    mm: { set:"Set 19", pattern:"ie = /ee/", hl:"ie", words:["chief","field","shield","yield","brief"], mistakes:["cheef","feeld","sheeld","yeeld","breef"], dictation:"The chief held a brief talk in the field." },
    gg: { set:"Set 19", pattern:"wa = /wo/", hl:"wa", words:["want","wash","water","watch","wasp"], mistakes:["wont","wosh","woter","wotch","wosp"], dictation:"I want to watch the wasp near the water." },
  },
  11: {
    ss: { set:"Consolidation", pattern:"ti·si·eigh·ture·ie", hl:null, words:["station","dimension","neighbour","adventure","achieve"], mistakes:["stashon","dimenshon","naybour","adventcher","acheeve"], dictation:"My neighbour went on an adventure to achieve something great." },
    mm: { set:"Consolidation", pattern:"ti·si·eigh·ture·ie", hl:null, words:["nation","session","eight","picture","chief"], mistakes:["nashon","seshon","ayt","pikcher","cheef"], dictation:"The chief held a session and drew a picture for eight people." },
    gg: { set:"Set 20", pattern:"ve = /v/", hl:"ve", words:["have","give","live","love","move"], mistakes:["hav","giv","liv","luv","muv"], dictation:"I love to give and live in a nice place." },
  },
  12: {
    ss: { set:"Consolidation", pattern:"ti·si·eigh·ture·ie", hl:null, words:["position","expansion","freight","manufacture","retrieve"], mistakes:["poshition","expanshon","frayt","manufacher","retreeve"], dictation:"We had to retrieve the freight from a new position." },
    mm: { set:"Consolidation", pattern:"ti·si·eigh·ture·ie", hl:null, words:["action","vision","weight","nature","field"], mistakes:["acshon","vishon","wayt","naicher","feeld"], dictation:"His vision was to take action in the field." },
    gg: { set:"Set 21", pattern:"Soft g", hl:["ge","gi"], words:["gem","giraffe","gentle","general","giant"], mistakes:["jem","jiraff","jentle","jeneral","jiant"], dictation:"The gentle giant found a shiny gem." },
  },
};

const WEEKS = [
  { id:4,  label:"Wk 4",  dates:"26 Jan" },
  { id:5,  label:"Wk 5",  dates:"2 Feb"  },
  { id:6,  label:"Wk 6",  dates:"9 Feb"  },
  { id:8,  label:"Wk 8",  dates:"23 Feb" },
  { id:9,  label:"Wk 9",  dates:"2 Mar"  },
  { id:10, label:"Wk 10", dates:"9 Mar"  },
  { id:11, label:"Wk 11", dates:"16 Mar" },
  { id:12, label:"Wk 12", dates:"23 Mar" },
];

const GROUPS = [
  { key:"ss", name:"Super Spellers", emoji:"⭐", from:"#7C3AED", to:"#A855F7", glow:"#A855F780", num:"#C4B5FD" },
  { key:"mm", name:"Masterminds",   emoji:"🧠", from:"#0369A1", to:"#06B6D4", glow:"#06B6D480", num:"#67E8F9" },
  { key:"gg", name:"Genius Gems",   emoji:"💎", from:"#B45309", to:"#F59E0B", glow:"#F59E0B80", num:"#FCD34D" },
];

const LESSON_MODES = [
  { id:"look",      label:"👁️ Look & Learn",   sub:"Mon - Tue", col:"#10B981" },
  { id:"sentence",  label:"✍️ Sentences",       sub:"Wednesday", col:"#A855F7" },
  { id:"dictation", label:"🎤 Dictation",       sub:"Thursday",  col:"#F59E0B" },
  { id:"test",      label:"📋 Test",            sub:"Friday",    col:"#EF4444" },
];

const BONUS_MODES = [
  { id:"build",     label:"🧩 Build the Word",  sub:"Fill the Gap",   col:"#06B6D4" },
  { id:"spot",      label:"🔍 Spot the Mistake",sub:"Find & Fix",     col:"#F43F5E" },
  { id:"sort",      label:"🔀 Word Sort",        sub:"Which Group?",   col:"#84CC16" },
  { id:"syllables", label:"👏 Syllable Clap",   sub:"Say & Split",    col:"#22C55E" },
];

const LI_TEXT = {
  look:      p=>`I can read and spell words with the ${p} pattern.`,
  sentence:  p=>`I can use words with the ${p} pattern in a sentence.`,
  dictation: p=>`I can write words with the ${p} pattern in a sentence.`,
  test:      p=>`I can spell words with the ${p} pattern correctly.`,
  build:     p=>`I can complete words by adding the ${p} pattern.`,
  spot:      p=>`I can spot and correct a mistake with the ${p} pattern.`,
  sort:      ()=>`I can sort words by their spelling group.`,
  syllables: ()=>`I can clap and split words into syllables.`,
};

const memImageCache = new Map();

async function fetchCandidateImage(word, offset, signal) {
  try {
    const t = word.trim();
    const res = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(t)}`, { signal });
    if (res.ok) {
      const d = await res.json();
      const url = d?.thumbnail?.source || d?.originalimage?.source;
      if (url) return url;
    }
    const api = "https://commons.wikimedia.org/w/api.php?origin=*&action=query&format=json&generator=search"
      + `&gsrsearch=${encodeURIComponent(word+" filetype:bitmap")}&gsrlimit=1&gsroffset=${offset||0}`
      + "&prop=imageinfo&iiprop=url&iiurlwidth=420";
    const res2 = await fetch(api, { signal });
    if (res2.ok) {
      const d2 = await res2.json();
      const pages = d2?.query?.pages;
      if (pages) {
        const p = pages[Object.keys(pages)[0]];
        return p?.imageinfo?.[0]?.thumburl || p?.imageinfo?.[0]?.url;
      }
    }
  } catch (e) { }
  return null;
}

function HL({ word, hl, size=52 }) {
  if (!hl) return <span style={{fontSize:size}} className="font-fredoka text-white">{word}</span>;
  const pats = Array.isArray(hl)?hl:[hl];
  const lw = String(word).toLowerCase();
  for (const p of pats) {
    const pat = String(p).toLowerCase();
    const idx = lw.indexOf(pat);
    if (idx!==-1) return (
      <span style={{fontSize:size}} className="font-fredoka text-white">
        {word.slice(0,idx)}
        <span className="text-yellow-300 underline underline-offset-4 decoration-[4px]">{word.slice(idx,idx+pat.length)}</span>
        {word.slice(idx+pat.length)}
      </span>
    );
  }
  return <span style={{fontSize:size}} className="font-fredoka text-white">{word}</span>;
}

function WordImage({ word, size, teacherMode, approvedImages, setApprovedImages, imageOffsets, setImageOffsets }) {
  const key = String(word).toLowerCase().trim();
  const pinned = approvedImages[key];
  const [imgUrl, setImgUrl] = useState(pinned || (memImageCache.get(key) !== "loading" ? memImageCache.get(key) : null));
  const [loading, setLoading] = useState(!pinned && !imgUrl);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    if (pinned) { setImgUrl(pinned); setLoading(false); return; }
    const cached = memImageCache.get(key);
    if (cached && cached !== "loading") { setImgUrl(cached); setLoading(false); return; }
    const ctrl = new AbortController();
    setLoading(true);
    memImageCache.set(key, "loading");
    fetchCandidateImage(word, imageOffsets[key]||0, ctrl.signal).then(url => {
      if (mounted.current) {
        memImageCache.set(key, url);
        setImgUrl(url);
        setLoading(false);
      }
    });
    return () => { mounted.current = false; ctrl.abort(); };
  }, [word, pinned, imageOffsets[key]]);

  const pin = () => { if (imgUrl) setApprovedImages(p => ({...p, [key]: imgUrl})); };
  const next = () => { setImageOffsets(p => ({...p, [key]: (p[key]||0) + 1})); memImageCache.delete(key); };

  const boxStyle = { width:size, height:size, borderRadius:12, flexShrink:0, display:"flex", alignItems:"center", justifyContent:"center", overflow:"hidden", background:"rgba(255,255,255,0.05)", border: "2px solid rgba(255,255,255,0.1)" };

  if (loading) return <div style={boxStyle} className="animate-pulse"><span className="text-2xl opacity-20">🖼️</span></div>;
  if (!imgUrl) return <div style={boxStyle}><span className="text-2xl opacity-20">📖</span></div>;

  return (
    <div style={{...boxStyle, position:"relative", border:"2px solid rgba(255,255,255,0.2)"}}>
      <img src={imgUrl} alt={word} style={{width:"100%",height:"100%",objectFit:"cover"}} onError={() => setImgUrl(null)} />
      {teacherMode && !pinned && (
        <div className="absolute inset-0 bg-black/60 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
          <button onClick={pin} className="bg-green-500 text-white px-2 py-1 rounded text-[10px] font-bold">✅ Pin</button>
          <button onClick={next} className="bg-white/20 text-white px-2 py-1 rounded text-[10px] font-bold">🔄 Next</button>
        </div>
      )}
    </div>
  );
}

function autoSyllables(word) {
  const w = word.toLowerCase();
  const vowels = "aeiouy";
  const parts = [];
  let cur = "";
  let prevVowel = false;
  for (let i=0; i<w.length; i++) {
    const ch = w[i];
    const isV = vowels.includes(ch);
    if (cur && !prevVowel && isV) { parts.push(cur); cur=ch; }
    else { cur+=ch; }
    prevVowel = isV;
  }
  if (cur) parts.push(cur);
  let idx=0;
  return parts.map(p=>{ const s=word.slice(idx,idx+p.length); idx+=p.length; return s; });
}

export default function SpellingWall() {
  const [week, setWeek] = useState(8);
  const [mode, setMode] = useState("look");
  const [teacherMode, setTeacherMode] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [infoWord, setInfoWord] = useState(null);
  const [approvedImages, setApprovedImages] = useState({});
  const [imageOffsets, setImageOffsets] = useState({});
  const [notes, setNotes] = useState({});

  const wd = DATA[week] || DATA[8];
  const patternSummary = useMemo(() => {
    const pats = [...new Set(Object.values(wd).map(g => g.pattern).filter(Boolean))];
    return pats.length <= 1 ? pats[0] || "spelling" : pats[0];
  }, [wd]);

  const speakWord = (text) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.9;
    window.speechSynthesis.speak(u);
  };

  const getWordStems = (word) => {
    const w = word.toLowerCase();
    const stems = {
      "adventure": ["We went on an exciting adventure.", "The map led us to a hidden adventure.", "I love to read about a space adventure."],
      "picture": ["I drew a colorful picture.", "The picture is hanging on the wall.", "Can you take a picture of us?"],
      "write": ["I will write a letter to my friend.", "Please write your name at the top.", "She likes to write stories about dragons."],
      "patient": ["The doctor was very patient.", "You must be patient while waiting.", "He is a patient person."],
      "station": ["The train pulled into the station.", "We waited at the bus station.", "The police station is nearby."],
      "position": ["The athlete took his position.", "What is your position on the team?", "The star's position changed in the sky."],
      "fraction": ["A half is a common fraction.", "We learned about a simple fraction.", "Only a small fraction of people came."],
      "national": ["Today is a national holiday.", "The national anthem was played.", "It is a matter of national pride."],
      "nation": ["Our nation is very large.", "Every nation has its own flag.", "The leader spoke to the whole nation."],
      "action": ["The movie was full of action.", "It is time to take action.", "Her kind action helped many people."],
      "option": ["Ice cream is a tasty option.", "You have more than one option.", "The best option is to stay calm."],
      "mention": ["Did he mention the party?", "Don't forget to mention the gift.", "I should mention my new hobby."],
      "section": ["This section of the book is fun.", "The library has a quiet section.", "Cut the cake into a small section."],
      "out": ["The sun came out today.", "Please take the trash out.", "We are going out to play."],
      "shout": ["Don't shout in the hallway.", "I heard a loud shout.", "She had to shout to be heard."],
      "cloud": ["A white cloud moved slowly.", "The sun hid behind a dark cloud.", "Look at that fluffy cloud."],
      "down": ["The ball rolled down the hill.", "Sit down on the chair.", "We walked down the street."],
      "town": ["Our town has a new park.", "He lives in a small town.", "We went to town to shop."],
      "mansion": ["The old mansion was spooky.", "He lives in a huge mansion.", "The mansion had many rooms."],
      "expansion": ["The school is planning an expansion.", "Heat causes the expansion of metal.", "The business saw a rapid expansion."],
      "dimension": ["The box has a third dimension.", "We entered a new dimension.", "Measure every dimension carefully."],
      "television": ["We watched a show on television.", "The television is in the lounge.", "Turn off the television now."],
      "occasion": ["It was a very special occasion.", "She wore a dress for the occasion.", "We meet on every happy occasion."],
      "session": ["The morning session was long.", "We had a music session today.", "The training session starts at ten."],
      "mission": ["The astronauts are on a mission.", "Their mission was to help others.", "It was a difficult secret mission."],
      "vision": ["The glasses improved his vision.", "She had a clear vision for the future.", "A cat has great night vision."],
      "pension": ["My grandpa receives a pension.", "He saved money for his pension.", "The government pays a small pension."],
      "tension": ["There was tension in the room.", "The rope was under high tension.", "She felt the tension in her neck."],
      "know": ["I know the answer!", "Do you know where he is?", "I know how to ride a bike."],
      "knock": ["I heard a knock at the door.", "Please knock before entering.", "The wind made the tree knock."],
      "wrap": ["I will wrap the present.", "Use this paper to wrap it.", "Wrap the scarf around your neck."],
      "lamb": ["The little lamb was soft.", "The lamb followed its mother.", "We saw a newborn lamb today."],
      "sign": ["Look at the stop sign.", "Please sign your name here.", "A rainbow is a beautiful sign."],
      "neighbour": ["My neighbour is very kind.", "Our neighbour has a cute dog.", "Say hello to your neighbour."],
      "freight": ["The freight train was long.", "They moved the heavy freight.", "The ship carries a lot of freight."],
      "reindeer": ["Santa has eight reindeer.", "We saw a reindeer in the snow.", "The reindeer has big antlers."],
      "eighteen": ["I have eighteen marbles.", "She is eighteen years old.", "Eighteen is a large number."],
      "eighty": ["My grandma is eighty.", "There are eighty pages left.", "Eighty people came to the show."],
      "eight": ["I ate eight apples.", "Spiders have eight legs.", "There are eight planets."],
      "weigh": ["How much do you weigh?", "Weigh the flour on the scale.", "The butcher will weigh the meat."],
      "sleigh": ["The sleigh slid on the ice.", "Horses pulled the wooden sleigh.", "They went for a ride in a sleigh."],
      "neigh": ["I heard the horse neigh.", "The horse gave a loud neigh.", "Do horses always neigh?"],
      "weight": ["The weight was too heavy.", "Lift the weight carefully.", "Check the weight of the bag."],
      "catch": ["I can catch the ball.", "Did you catch any fish?", "Try to catch the butterfly."],
      "match": ["The socks do not match.", "We won the football match.", "Be careful with a lit match."],
      "fetch": ["Go fetch the stick!", "I will fetch my coat.", "Can you fetch some water?"],
      "witch": ["The witch had a green hat.", "A friendly witch lived there.", "She dressed up as a witch."],
      "hutch": ["The rabbit is in the hutch.", "Clean the wooden rabbit hutch.", "We built a new hutch."],
      "temperature": ["The temperature is rising.", "Check the water temperature.", "It is a cold temperature today."],
      "architecture": ["The architecture is beautiful.", "He is studying old architecture.", "Modern architecture uses glass."],
      "manufacture": ["They manufacture toy cars.", "The factory will manufacture parts.", "We manufacture local goods."],
      "literature": ["We study classic literature.", "The library has great literature.", "She enjoys reading literature."],
      "nature": ["I love to walk in nature.", "Protect the beauty of nature.", "Nature is full of surprises."],
      "creature": ["What a strange creature!", "Every creature needs water.", "A tiny creature lived there."],
      "mixture": ["Stir the cake mixture.", "It was a strange mixture.", "Add water to the dry mixture."],
      "capture": ["Capture the moment!", "They tried to capture the flag.", "The camera will capture the light."],
      "wrong": ["That is the wrong answer.", "Something felt very wrong.", "I took the wrong bus."],
      "wrist": ["He wore a watch on his wrist.", "I hurt my wrist playing ball.", "Twist your wrist slowly."],
      "wrote": ["She wrote a long poem.", "He wrote his name in the sand.", "They wrote a thank you note."],
      "stomach": ["My stomach is full.", "I have a tiny stomach ache.", "The food reached his stomach."],
      "accomplish": ["We can accomplish anything.", "I want to accomplish my goal.", "They worked hard to accomplish it."],
      "comfort": ["The blanket gave me comfort.", "I will comfort my friend.", "Home is a place of comfort."],
      "frontier": ["They explored the frontier.", "A new frontier was reached.", "Life on the frontier was hard."],
      "government": ["The government made a law.", "Who runs the local government?", "The government helps people."],
      "come": ["Please come to my party.", "When will the bus come?", "Come and see this!"],
      "some": ["I would like some cake.", "Some birds can swim.", "Give me some of that."],
      "mother": ["My mother is the best.", "Her mother is a teacher.", "I love my mother."],
      "other": ["The other shoe is missing.", "Try the other way.", "Some are big, others are small."],
      "brother": ["My brother is older.", "His brother plays football.", "Do you have a brother?"],
      "head": ["My head is feeling better.", "Shake your head 'no'.", "Wear a hat on your head."],
      "bread": ["The bread is fresh.", "I like brown bread.", "Toast the bread for lunch."],
      "dead": ["The leaves are dead.", "The battery is dead.", "Is that plant dead?"],
      "ready": ["Are you ready to go?", "Get ready for school.", "The food is ready."],
      "heavy": ["The box is very heavy.", "It was a heavy rain.", "This bag feels heavy."],
      "achieve": ["You can achieve your dreams.", "Work hard to achieve more.", "I hope to achieve an award."],
      "retrieve": ["The dog will retrieve it.", "I need to retrieve my bag.", "Go and retrieve the data."],
      "believe": ["I believe in you.", "Do you believe in magic?", "I believe it is true."],
      "relieve": ["The medicine will relieve pain.", "I want to relieve the stress.", "Rest will relieve your tired legs."],
      "grief": ["They felt a lot of grief.", "Grief is a sad feeling.", "Time helps with grief."],
      "chief": ["The chief gave an order.", "He is the chief of police.", "The fire chief is here."],
      "field": ["The cows are in the field.", "We played in the green field.", "The corn field is huge."],
      "shield": ["The knight held a shield.", "A shield protects the hero.", "The glass acts as a shield."],
      "yield": ["The farm had a good yield.", "Drivers must yield here.", "The tree will yield fruit."],
      "brief": ["It was a very brief talk.", "Keep your answer brief.", "The meeting was brief."],
      "want": ["I want a new bike.", "What do you want to eat?", "I want to go home."],
      "wash": ["Wash your hands.", "I will wash the car.", "Wash the dishes."],
      "water": ["Drink some water.", "The water is cold.", "Water the plants."],
      "watch": ["I have a new watch.", "Watch the movie.", "Watch out!"],
      "wasp": ["A wasp is yellow.", "Don't touch the wasp.", "A wasp can sting."],
      "have": ["I have a cat.", "Do you have a pen?", "I have to go."],
      "give": ["Give me a high five.", "Give a gift.", "Give it back."],
      "live": ["I live in a house.", "Where do you live?", "Fish live in water."],
      "love": ["I love my family.", "I love pizza.", "They love to dance."],
      "move": ["Move the chair.", "Don't move!", "We will move house."],
      "gem": ["The gem is shiny.", "A rare red gem.", "She found a gem."],
      "giraffe": ["The giraffe is tall.", "Look at the giraffe.", "A giraffe has a long neck."],
      "gentle": ["Be gentle with the baby.", "A gentle breeze.", "The giant was gentle."],
      "general": ["In general, it is true.", "The general gave a speech.", "A general store."],
      "giant": ["The giant was huge.", "A giant beanstalk.", "A giant spider."]
    };
    return stems[w] || [`I can see the ${word}.`, `The ${word} was ________.`, `I went to the ${word} because ________.`];
  };

  const setNote = (word, update) => {
    const key = word.toLowerCase();
    setNotes(prev => ({ ...prev, [key]: { ...(prev[key] || {}), ...update } }));
  };

  return (
    <div className="fixed inset-0 bg-[#0F0A2E] text-white flex flex-col overflow-hidden font-nunito">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fredoka+One&family=Nunito:wght@400;700;800;900&display=swap');
        .font-fredoka { font-family: 'Fredoka One', cursive; }
        .btn-h:hover { transform: translateY(-1px); filter: brightness(1.1); }
        .btn-h:active { transform: translateY(0) scale(0.98); }
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 10px; }
      `}</style>

      {/* HEADER */}
      <header className="flex items-center justify-between px-8 py-4 bg-black/20 border-b border-white/5 z-20">
        <div className="flex items-center gap-4">
          <Link href="/">
            <button className="flex items-center gap-3 group">
              <ArrowLeft size={28} className="text-white/40 group-hover:text-white transition-colors" />
              <div className="flex flex-col items-start leading-none text-left">
                <h1 className="font-fredoka text-4xl text-white">P4a Spelling Wall</h1>
                <span className="text-[12px] font-black uppercase tracking-wider opacity-40 mt-1">Ashpark Primary School</span>
              </div>
            </button>
          </Link>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-[12px] font-black opacity-30 tracking-[0.2em] mr-4 uppercase">Week</span>
          {WEEKS.map(w => (
            <button key={w.id} onClick={() => setWeek(w.id)}
              className={`flex flex-col items-center justify-center w-[84px] h-[54px] rounded-xl border-2 transition-all font-fredoka text-[16px] ${week === w.id ? 'border-purple-500 bg-purple-500/30 text-white shadow-[0_0_25px_rgba(168,85,247,0.5)]' : 'border-white/5 bg-white/5 text-white/30 hover:bg-white/10'}`}>
              {w.label}
              <span className="text-[10px] opacity-60 font-nunito font-bold leading-none mt-1">{w.dates}</span>
            </button>
          ))}
        </div>
      </header>

      {/* SUB-HEADER MODES */}
      <div className="bg-black/10 px-10 py-8 border-b border-white/5 flex flex-col gap-6">
        <div className="flex items-center gap-14">
          <span className="text-[12px] font-black opacity-30 tracking-[0.2em] w-14">DAILY</span>
          <div className="flex gap-4">
            {LESSON_MODES.map(m => (
              <button key={m.id} onClick={() => setMode(m.id)}
                className={`flex flex-col items-center justify-center w-56 py-3.5 rounded-full border-[4px] transition-all btn-h ${mode === m.id ? 'border-current bg-current/10 shadow-[0_0_30px_rgba(0,0,0,0.3)]' : 'border-white/5 bg-white/5 opacity-40'}`}
                style={{ color: mode === m.id ? m.col : 'rgba(255,255,255,0.4)' }}>
                <span className="text-[18px] font-fredoka leading-none">{m.label}</span>
                <span className="text-[12px] font-bold opacity-60 font-nunito mt-1.5 uppercase tracking-wider">{m.sub}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-14">
          <span className="text-[12px] font-black opacity-30 tracking-[0.2em] w-14">BONUS</span>
          <div className="flex gap-4">
            {BONUS_MODES.map(m => (
              <button key={m.id} onClick={() => setMode(m.id)}
                className={`flex flex-col items-center justify-center w-56 py-3.5 rounded-full border-[4px] transition-all btn-h ${mode === m.id ? 'border-current bg-current/10 shadow-[0_0_30px_rgba(0,0,0,0.3)]' : 'border-white/5 bg-white/5 opacity-40'}`}
                style={{ color: mode === m.id ? m.col : 'rgba(255,255,255,0.4)' }}>
                <span className="text-[18px] font-fredoka leading-none">{m.label}</span>
                <span className="text-[12px] font-bold opacity-60 font-nunito mt-1.5 uppercase tracking-wider">{m.sub}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* LI BAR */}
      <div className="bg-purple-600/15 border-b border-white/10 px-10 py-3.5 flex items-center gap-4">
        <span className="text-2xl">📌</span>
        <span className="text-lg font-black text-purple-300">
          Li: <span className="font-bold text-white/95 tracking-wide uppercase text-[15px]">{LI_TEXT[mode]?.(patternSummary)}</span>
        </span>
      </div>

      {/* COLUMNS AREA */}
      <div className="flex-1 flex gap-6 p-8 overflow-hidden">
        {GROUPS.map(g => (
          <div key={g.key} className="flex-1 flex flex-col gap-6 rounded-[56px] border-[3px] border-white/10 p-9 shadow-2xl" style={{ background: `linear-gradient(180deg, ${g.from}30, ${g.to}15)` }}>
            <div className="flex items-center justify-center gap-4 mb-4">
              <span className="text-4xl">{g.emoji}</span>
              <div className="flex flex-col items-center leading-tight">
                <span className="font-fredoka text-3xl uppercase tracking-widest" style={{ color: g.num }}>{g.name}</span>
                <div className="flex gap-6 items-center opacity-60 text-[13px] font-black uppercase tracking-[0.25em] mt-2">
                   <span className="bg-white/10 px-4 py-1 rounded-full border border-white/10">{wd[g.key].set}</span>
                   <span>{wd[g.key].pattern}</span>
                </div>
              </div>
            </div>

            <div className="flex-1 flex flex-col gap-4 overflow-y-auto pr-3 custom-scrollbar">
              {wd[g.key].words.map((w, i) => (
                <div key={w} className="flex items-center gap-7 bg-white/[0.06] border-[3px] border-white/5 rounded-[36px] p-5 group transition-all min-h-[135px] hover:bg-white/[0.09] hover:border-white/20 hover:scale-[1.02] shadow-xl">
                  <div className="font-fredoka text-3xl opacity-20 w-10 flex-shrink-0 text-center">{i + 1}</div>
                  <WordImage word={w} size={105} teacherMode={teacherMode} approvedImages={approvedImages} setApprovedImages={setApprovedImages} imageOffsets={imageOffsets} setImageOffsets={setImageOffsets} />
                  <div className="flex-1 flex flex-col">
                    <HL word={w} hl={wd[g.key].hl} size={68} />
                    <div className="text-[11px] font-black text-white/20 uppercase tracking-[0.3em] mt-3 font-nunito leading-none">tap: cover · dbl: info</div>
                  </div>
                  <div className="flex flex-col gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => speakWord(w)} className="p-4 rounded-2xl bg-white/5 hover:bg-white/10 transition-all text-white/40 hover:text-white shadow-inner">
                      <Volume2 size={26} />
                    </button>
                    <button onClick={() => { setInfoWord(w); setInfoOpen(true); }} className="p-4 rounded-2xl bg-white/5 hover:bg-white/10 transition-all text-white/40 hover:text-white shadow-inner">
                      <Info size={26} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* FOOTER */}
      <footer className="bg-black/60 border-t border-white/20 px-12 py-8 flex items-center justify-between z-20">
        <button onClick={() => setTeacherMode(!teacherMode)}
          className={`flex items-center gap-4 px-12 py-4.5 rounded-full border-2 transition-all font-black text-base tracking-widest shadow-2xl ${teacherMode ? 'bg-yellow-400 border-yellow-300 text-black shadow-[0_0_30px_rgba(250,204,21,0.5)] scale-105' : 'bg-white/5 border-white/5 text-white/30 hover:bg-white/10 hover:text-white'}`}>
          {teacherMode ? '👩‍🏫 TEACHER MODE ON' : '🎓 STUDENT VIEW'}
        </button>

        <div className="flex items-center gap-16">
           <div className="flex items-center gap-4">
             <span className="text-[14px] font-black opacity-30 tracking-[0.3em] uppercase">Tap:</span>
             <span className="text-[14px] font-black text-purple-400 tracking-[0.3em] uppercase border-b-2 border-purple-500/30 pb-1">Pattern Reveal</span>
           </div>
           <button onClick={() => window.print()} className="px-12 py-4.5 rounded-full bg-white/5 border-2 border-white/5 text-white/30 hover:text-white hover:bg-white/10 transition-all font-black text-base tracking-widest uppercase shadow-2xl">
             🖨️ Print Word Lists
           </button>
        </div>
      </footer>

      {/* MODAL */}
      {infoOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-8 bg-black/80 backdrop-blur-md" onClick={() => setInfoOpen(false)}>
           <div className="w-full max-w-4xl bg-[#1A153D] border-[3px] border-white/10 rounded-[64px] shadow-3xl overflow-hidden p-14 animate-in zoom-in-95 duration-300 shadow-[0_0_100px_rgba(0,0,0,0.8)]" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-12">
                <h3 className="text-5xl font-fredoka text-white">Word Info: {infoWord}</h3>
                <button onClick={() => setInfoOpen(false)} className="text-white/20 hover:text-white text-4xl p-2 transition-colors">✕</button>
              </div>
                  <div className="flex gap-12 mb-12">
                <WordImage word={infoWord} size={240} teacherMode={teacherMode} approvedImages={approvedImages} setApprovedImages={setApprovedImages} imageOffsets={imageOffsets} setImageOffsets={setImageOffsets} />
                <div className="flex-1 space-y-6">
                  <div className="flex flex-col gap-3">
                    <div className="text-[12px] font-black opacity-40 tracking-[0.4em] uppercase text-purple-400">Sentences</div>
                    <div className="flex flex-col gap-3">
                      {getWordStems(infoWord).map((stem, idx) => (
                        <button key={idx} onClick={() => speakWord(stem)} 
                          className="flex items-center gap-4 bg-white/[0.04] border-2 border-white/5 rounded-2xl p-4 text-left hover:bg-white/[0.08] transition-all group/stem">
                          <span className="text-xl opacity-30 group-hover/stem:opacity-100 transition-opacity">✍️</span>
                          <span className="text-xl font-bold text-white/90">{stem}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-6">
                    <div className="p-8 rounded-[36px] bg-white/[0.04] border-2 border-white/10 shadow-inner text-left">
                      <div className="text-[12px] font-black opacity-40 tracking-[0.4em] mb-4 uppercase text-purple-400">Child-Friendly Meaning</div>
                      {teacherMode ? (
                        <textarea value={notes[infoWord.toLowerCase()]?.meaning || ""} onChange={e => setNote(infoWord, { meaning: e.target.value })} 
                          className="w-full bg-black/40 border-2 border-white/10 rounded-2xl p-5 text-lg focus:outline-none focus:border-purple-500 transition-all text-white" rows={3} />
                      ) : (
                        <p className="text-2xl font-bold text-white/95 leading-relaxed italic">"{notes[infoWord.toLowerCase()]?.meaning || "The definition for this word will be shared in class."}"</p>
                      )}
                    </div>
                    <div className="p-8 rounded-[36px] bg-white/[0.04] border-2 border-white/10 shadow-inner text-left">
                      <div className="text-[12px] font-black opacity-40 tracking-[0.4em] mb-4 uppercase text-green-400">Syllable Split</div>
                      <div className="flex gap-4">
                         {autoSyllables(infoWord).map((s, idx) => (
                           <span key={idx} className="font-fredoka text-5xl text-white drop-shadow-[0_4px_10px_rgba(0,0,0,0.5)]">{s}</span>
                         ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <button onClick={() => setInfoOpen(false)} className="w-full py-6 rounded-[32px] bg-purple-600 font-black text-2xl hover:bg-purple-500 transition-all shadow-2xl active:scale-[0.98] uppercase tracking-[0.1em]">Close Word Info</button>
           </div>
        </div>
      )}
    </div>
  );
}
