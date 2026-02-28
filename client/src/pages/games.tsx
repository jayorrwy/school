import { useState, useEffect, useRef, useCallback } from "react";
import { useLocation } from "wouter";
import { ChevronLeft, Home, RotateCcw, ChevronRight } from "lucide-react";

/* ─── COLOURS ─── */
const C = {
  bg: "#0d1b2a", surface: "#1b2a3b", border: "#2e4a6b",
  blue: "#00b4d8", red: "#e94560", green: "#52b788",
  yellow: "#f4d35e", orange: "#f77f00", muted: "#7a9abf", text: "#e0e7ef",
  amber: "#f59e0b", purple: "#a855f7",
};

/* ═══════════════════════════════════════════════════════════
   DATA
═══════════════════════════════════════════════════════════ */

const SENTENCES = [
  { broken:"the big fluffy dog runned down the street and chased it's tail.", errors:[{wrong:"the",fix:"The",type:"missing-capital",label:"Capital letter",options:["The","the","THE","Thee"],explain:"Sentences start with a capital letter."},{wrong:"runned",fix:"ran",type:"spelling",label:"Spelling",options:["ran","runned","runed","running"],explain:"The past tense of run is ran."},{wrong:"it's",fix:"its",type:"homophone",label:"Homophone",options:["its","it's","its'","it"],explain:'"It\'s" means "it is". Use "its" to show possession.'}], fixed:"The big fluffy dog ran down the street and chased its tail." },
  { broken:"yesterday i saw to horses a cow and a sheep in the field.", errors:[{wrong:"i",fix:"I",type:"missing-capital",label:"Capital letter",options:["I","i","Ii","me"],explain:'The word "I" is always a capital letter.'},{wrong:"to",fix:"two",type:"homophone",label:"Homophone",options:["two","to","too","2"],explain:'"To" is a preposition. "Two" is the number 2.'},{wrong:"horses a",fix:"horses, a",type:"missing-comma",label:"Missing comma",options:["horses, a","horses a","horses; a","horses - a"],explain:"Commas separate items in a list."}], fixed:"Yesterday I saw two horses, a cow and a sheep in the field." },
  { broken:"my frend has a knew bike witch is red and silver.", errors:[{wrong:"my",fix:"My",type:"missing-capital",label:"Capital letter",options:["My","my","MY","Me"],explain:"Sentences start with a capital letter."},{wrong:"frend",fix:"friend",type:"spelling",label:"Spelling",options:["friend","frend","freind","frind"],explain:"Friend is spelled f-r-i-e-n-d."},{wrong:"knew",fix:"new",type:"homophone",label:"Homophone",options:["new","knew","nu","knew"],explain:'"Knew" is past tense of know. "New" means brand new.'},{wrong:"witch",fix:"which",type:"homophone",label:"Homophone",options:["which","witch","wich","whitch"],explain:'"Witch" is a person. "Which" is a conjunction.'}], fixed:"My friend has a new bike which is red and silver." },
  { broken:"on monday we went to the park and we brung sandwiches juice and biscits.", errors:[{wrong:"monday",fix:"Monday",type:"missing-capital",label:"Capital letter",options:["Monday","monday","MONDAY","Munday"],explain:"Days of the week are proper nouns."},{wrong:"brung",fix:"brought",type:"spelling",label:"Spelling",options:["brought","brung","bringed","brunged"],explain:"The past tense of bring is brought."},{wrong:"sandwiches juice",fix:"sandwiches, juice",type:"missing-comma",label:"Missing comma",options:["sandwiches, juice","sandwiches juice","sandwiches; juice","sandwiches and juice"],explain:"Commas separate items in a list."},{wrong:"biscits",fix:"biscuits",type:"spelling",label:"Spelling",options:["biscuits","biscits","biscutes","biscuts"],explain:"Biscuit is spelled b-i-s-c-u-i-t."}], fixed:"On Monday we went to the park and we brought sandwiches, juice and biscuits." },
  { broken:"the whether was cold so we worn are coats.", errors:[{wrong:"the",fix:"The",type:"missing-capital",label:"Capital letter",options:["The","the","Thee","A"],explain:"Sentences start with a capital letter."},{wrong:"whether",fix:"weather",type:"homophone",label:"Homophone",options:["weather","whether","wether","wheather"],explain:'"Whether" means if. "Weather" is rain, sun, snow etc.'},{wrong:"worn",fix:"wore",type:"spelling",label:"Spelling",options:["wore","worn","weared","wored"],explain:'"Worn" is a past participle. Simple past is wore.'},{wrong:"are",fix:"our",type:"homophone",label:"Homophone",options:["our","are","ours","hour"],explain:'"Are" is a verb. "Our" shows belonging.'}], fixed:"The weather was cold so we wore our coats." },
  { broken:"she sayed that the hole class past there test with flying colours.", errors:[{wrong:"sayed",fix:"said",type:"spelling",label:"Spelling",options:["said","sayed","saied","sied"],explain:"The past tense of say is said."},{wrong:"hole",fix:"whole",type:"homophone",label:"Homophone",options:["whole","hole","holl","whol"],explain:'"Hole" is a gap. "Whole" means all or complete.'},{wrong:"past",fix:"passed",type:"homophone",label:"Homophone",options:["passed","past","past","pasted"],explain:'"Past" is a time word. "Passed" is the verb to pass.'},{wrong:"there",fix:"their",type:"homophone",label:"Homophone",options:["their","there","they're","the"],explain:'"There" is a place. "Their" shows belonging.'}], fixed:"She said that the whole class passed their test with flying colours." },
  { broken:"i eight a peace of meet and sum bread for lunch.", errors:[{wrong:"i",fix:"I",type:"missing-capital",label:"Capital letter",options:["I","i","me","Ii"],explain:'The word "I" is always a capital letter.'},{wrong:"eight",fix:"ate",type:"homophone",label:"Homophone",options:["ate","eight","eat","ait"],explain:'"Eight" is the number 8. "Ate" is the past tense of eat.'},{wrong:"peace",fix:"piece",type:"homophone",label:"Homophone",options:["piece","peace","peice","pece"],explain:'"Peace" is quiet. "Piece" is a part of something.'},{wrong:"meet",fix:"meat",type:"homophone",label:"Homophone",options:["meat","meet","mete","meit"],explain:'"Meet" is to come together. "Meat" is food.'},{wrong:"sum",fix:"some",type:"homophone",label:"Homophone",options:["some","sum","som","sume"],explain:'"Sum" is an addition. "Some" means a few.'}], fixed:"I ate a piece of meat and some bread for lunch." },
  { broken:"we learnned that plants need lite water and write temperature.", errors:[{wrong:"we",fix:"We",type:"missing-capital",label:"Capital letter",options:["We","we","They","Plants"],explain:"Sentences start with a capital letter."},{wrong:"learnned",fix:"learned",type:"spelling",label:"Spelling",options:["learned","learnned","learnt","lernned"],explain:"Learned: double the n is not needed."},{wrong:"lite",fix:"light",type:"homophone",label:"Homophone",options:["light","lite","lyght","lyte"],explain:'"Lite" is informal. The correct word is light.'},{wrong:"write",fix:"right",type:"homophone",label:"Homophone",options:["right","write","wright","rite"],explain:'"Write" means to form words. "Right" means correct.'}], fixed:"We learned that plants need light, water and the right temperature." },
  { broken:"my frend and i went too edinburgh last sommer to see the castel.", errors:[{wrong:"my",fix:"My",type:"missing-capital",label:"Capital letter",options:["My","my","Me","Our"],explain:"Sentences start with a capital letter."},{wrong:"frend",fix:"friend",type:"spelling",label:"Spelling",options:["friend","frend","freind","frand"],explain:"Friend is spelled f-r-i-e-n-d."},{wrong:"i",fix:"I",type:"missing-capital",label:"Capital letter",options:["I","i","me","Ii"],explain:'The word "I" is always a capital letter.'},{wrong:"too",fix:"to",type:"homophone",label:"Homophone",options:["to","too","two","To"],explain:'"Too" means also. "To" shows destination.'},{wrong:"edinburgh",fix:"Edinburgh",type:"missing-capital",label:"Capital letter",options:["Edinburgh","edinburgh","EDINBURGH","Glasgow"],explain:"Edinburgh is a proper noun — a place name."},{wrong:"sommer",fix:"summer",type:"spelling",label:"Spelling",options:["summer","sommer","sumer","sommmer"],explain:"Summer is spelled s-u-m-m-e-r."},{wrong:"castel",fix:"castle",type:"spelling",label:"Spelling",options:["castle","castel","casttle","castil"],explain:"Castle is spelled c-a-s-t-l-e."}], fixed:"My friend and I went to Edinburgh last summer to see the castle." },
  { broken:"it was a brite morning the birds were singing and the flours were open.", errors:[{wrong:"it",fix:"It",type:"missing-capital",label:"Capital letter",options:["It","it","The","A"],explain:"Sentences start with a capital letter."},{wrong:"brite",fix:"bright",type:"spelling",label:"Spelling",options:["bright","brite","briht","brigt"],explain:"Bright is spelled b-r-i-g-h-t."},{wrong:"flours",fix:"flowers",type:"homophone",label:"Homophone",options:["flowers","flours","flowres","flouwers"],explain:'"Flour" is for baking. "Flowers" are plants.'}], fixed:"It was a bright morning, the birds were singing and the flowers were open." },
];

const COUNTRIES = [
  {name:"Afghanistan",lat:34.52,lng:69.18},{name:"Argentina",lat:-34.61,lng:-58.38},{name:"Australia",lat:-35.28,lng:149.13},{name:"Austria",lat:48.21,lng:16.37},
  {name:"Belgium",lat:50.85,lng:4.35},{name:"Brazil",lat:-15.78,lng:-47.93},{name:"Canada",lat:45.42,lng:-75.70},{name:"Chile",lat:-33.46,lng:-70.65},
  {name:"China",lat:39.93,lng:116.39},{name:"Colombia",lat:4.71,lng:-74.07},{name:"Cuba",lat:23.13,lng:-82.38},{name:"Denmark",lat:55.68,lng:12.57},
  {name:"Egypt",lat:30.06,lng:31.25},{name:"Ethiopia",lat:9.03,lng:38.74},{name:"Finland",lat:60.17,lng:24.94},{name:"France",lat:48.87,lng:2.33},
  {name:"Germany",lat:52.52,lng:13.40},{name:"Ghana",lat:5.56,lng:-0.20},{name:"Greece",lat:37.98,lng:23.73},{name:"Iceland",lat:64.13,lng:-21.82},
  {name:"India",lat:28.64,lng:77.22},{name:"Indonesia",lat:-6.21,lng:106.85},{name:"Ireland",lat:53.33,lng:-6.25},{name:"Italy",lat:41.90,lng:12.48},
  {name:"Jamaica",lat:18.00,lng:-76.79},{name:"Japan",lat:35.69,lng:139.69},{name:"Kenya",lat:-1.28,lng:36.82},{name:"Mexico",lat:19.43,lng:-99.13},
  {name:"Morocco",lat:33.99,lng:-6.85},{name:"Netherlands",lat:52.37,lng:4.89},{name:"New Zealand",lat:-41.29,lng:174.78},{name:"Nigeria",lat:9.07,lng:7.40},
  {name:"Norway",lat:59.91,lng:10.75},{name:"Pakistan",lat:33.72,lng:73.04},{name:"Peru",lat:-12.05,lng:-77.05},{name:"Poland",lat:52.23,lng:21.01},
  {name:"Portugal",lat:38.72,lng:-9.14},{name:"Russia",lat:55.75,lng:37.62},{name:"Saudi Arabia",lat:24.69,lng:46.72},{name:"Scotland",lat:55.95,lng:-3.19},
  {name:"South Africa",lat:-25.74,lng:28.19},{name:"South Korea",lat:37.57,lng:126.98},{name:"Spain",lat:40.42,lng:-3.70},{name:"Sweden",lat:59.33,lng:18.07},
  {name:"Switzerland",lat:46.95,lng:7.45},{name:"Thailand",lat:13.75,lng:100.52},{name:"Turkey",lat:39.93,lng:32.86},{name:"Ukraine",lat:50.45,lng:30.52},
  {name:"United Kingdom",lat:51.51,lng:-0.13},{name:"United States",lat:38.90,lng:-77.04},{name:"Vietnam",lat:21.03,lng:105.85},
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
        border: "none", borderRadius: 50, padding: "10px 22px",
        fontFamily: "'Nunito',sans-serif", fontWeight: 900, fontSize: "1rem",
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
    <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, padding: "10px 20px", textAlign: "center", fontFamily: "'Nunito',sans-serif", fontWeight: 800, fontSize: "1rem", color: color || C.text, width: "100%", maxWidth: 680 }}>
      {children}
    </div>
  );
}

function OptBtn({ children, onClick, state }: { children: React.ReactNode; onClick?: () => void; state?: "correct" | "wrong" | "neutral" }) {
  const bg = state === "correct" ? "#4CAF50" : state === "wrong" ? "#e94560" : C.surface;
  return (
    <button
      onClick={onClick}
      style={{ background: bg, border: `2px solid ${state === "correct" ? "#4CAF50" : state === "wrong" ? "#e94560" : C.border}`, borderRadius: 14, padding: "14px 24px", fontFamily: "'Nunito',sans-serif", fontWeight: 900, fontSize: "1.2rem", color: "#fff", cursor: onClick ? "pointer" : "default", minWidth: 120, transition: "transform .1s" }}
      onMouseEnter={e => { if (onClick) (e.currentTarget as HTMLButtonElement).style.transform = "scale(1.03)"; }}
      onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.transform = "scale(1)"; }}
    >{children}</button>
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
      if (!cur || prio[result[i]] > prio[cur]) newKeys[l] = result[i];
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
  const [secret, setSecret] = useState<typeof COUNTRIES[0] | null>(null);
  const [guesses, setGuesses] = useState<Guess[]>([]);
  const [input, setInput] = useState("");
  const [ac, setAc] = useState<string[]>([]);
  const [over, setOver] = useState(false);
  const [msg, setMsg] = useState("");
  const MAX = 6;

  function newGame() {
    setSecret(COUNTRIES[Math.floor(Math.random() * COUNTRIES.length)]);
    setGuesses([]); setInput(""); setAc([]); setOver(false); setMsg("");
  }

  useEffect(() => { newGame(); }, []);

  function onInput(v: string) {
    setInput(v);
    if (v.length < 1) { setAc([]); return; }
    setAc(COUNTRIES.map(c => c.name).filter(n => n.toLowerCase().startsWith(v.toLowerCase())).slice(0, 6));
  }

  function submitGuess(name: string) {
    if (!secret || over || guesses.length >= MAX) return;
    const country = COUNTRIES.find(c => c.name.toLowerCase() === name.toLowerCase());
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
            {COUNTRIES.map(c => {
              const p = project(c.lat, c.lng, W, H);
              const isGuess = guesses.find(g => g.name === c.name);
              const isSecret = over && secret?.name === c.name;
              return <circle key={c.name} cx={p.x} cy={p.y} r={isGuess ? 6 : 3} fill={isSecret ? C.green : isGuess ? (isGuess.correct ? C.green : heatColor(isGuess.dist)) : "#2e4a6b"} opacity={isGuess || isSecret ? 1 : 0.6} />;
            })}
            {guesses.map((g, i) => {
              const c = COUNTRIES.find(x => x.name === g.name);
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
const ERR_COLORS: Record<string, string> = { "missing-capital": "#f4d35e", "missing-comma": "#00b4d8", spelling: "#f77f00", homophone: "#a855f7" };

interface SentErr { wrong: string; fix: string; type: string; label: string; options: string[]; explain: string; solved: boolean }

function SentenceFixGame() {
  const [order, setOrder] = useState<number[]>([]);
  const [idx, setIdx] = useState(0);
  const [errors, setErrors] = useState<SentErr[]>([]);
  const [popup, setPopup] = useState<{ errIdx: number; x: number; y: number } | null>(null);
  const [fixed, setFixed] = useState(false);
  const [msg, setMsg] = useState("");

  function shuffle() {
    const o = [...Array(SENTENCES.length).keys()].sort(() => Math.random() - .5);
    setOrder(o); setIdx(0); loadSentence(o[0]); setPopup(null);
  }

  function loadSentence(sIdx: number) {
    const s = SENTENCES[sIdx];
    setErrors(s.errors.map(e => ({ ...e, solved: false }))); setFixed(false); setMsg("Tap the highlighted words to fix them!");
  }

  useEffect(() => { shuffle(); }, []);

  function handleWordClick(errIdx: number, e: React.MouseEvent) {
    if (errors[errIdx].solved) return;
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    setPopup({ errIdx, x: rect.left, y: rect.bottom + 8 });
  }

  function pickOption(option: string, errIdx: number) {
    const err = errors[errIdx];
    const newErrors = [...errors];
    if (option === err.fix) {
      newErrors[errIdx] = { ...err, solved: true };
      setErrors(newErrors); setPopup(null); setMsg(`✅ ${err.explain}`);
      if (newErrors.every(e => e.solved)) setFixed(true);
    } else {
      setMsg(`❌ Not quite — try again!`);
      setPopup(null);
    }
  }

  function nextSentence() {
    if (idx < order.length - 1) { const ni = idx + 1; setIdx(ni); loadSentence(order[ni]); }
    else { shuffle(); }
  }

  const s = SENTENCES[order[idx] ?? 0];
  if (!s) return null;

  function renderSentence() {
    let text = s.broken;
    const parts: React.ReactNode[] = [];
    let remaining = text;
    const solvedErrors = [...errors].filter(e => !e.solved);
    let safety = 0;
    while (remaining.length > 0 && safety < 200) {
      safety++;
      let earliest = -1, earliestErr: SentErr | null = null, earliestIdx = -1;
      errors.forEach((err, i) => {
        if (err.solved) return;
        const pos = remaining.indexOf(err.wrong);
        if (pos !== -1 && (earliest === -1 || pos < earliest)) { earliest = pos; earliestErr = err; earliestIdx = i; }
      });
      if (!earliestErr || earliest === -1) { parts.push(<span key={`t${parts.length}`}>{remaining}</span>); break; }
      if (earliest > 0) parts.push(<span key={`t${parts.length}`}>{remaining.slice(0, earliest)}</span>);
      const col = ERR_COLORS[earliestErr.type] || C.red;
      const localIdx = earliestIdx;
      parts.push(
        <span key={`e${localIdx}`} onClick={e => handleWordClick(localIdx, e)} style={{ color: "#fff", background: `${col}33`, border: `2px dashed ${col}`, borderRadius: 8, padding: "2px 7px", cursor: "pointer", display: "inline-block", margin: "0 2px" }}>
          {earliestErr.wrong}
        </span>
      );
      remaining = remaining.slice(earliest + earliestErr.wrong.length);
    }
    return parts;
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, padding: "10px 12px", flex: 1 }} onClick={() => setPopup(null)}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", maxWidth: 720 }}>
        <span style={{ fontFamily: "'Fredoka One',cursive", fontSize: "1.5rem", color: C.purple }}>✏️ Sentence Fix</span>
        <span style={{ fontFamily: "Nunito,sans-serif", fontWeight: 800, fontSize: ".9rem", color: C.muted }}>Sentence {(order[idx] !== undefined ? idx : 0) + 1} of {SENTENCES.length}</span>
      </div>

      <div style={{ background: C.surface, border: `2px solid ${C.border}`, borderRadius: 16, padding: "22px 28px", width: "100%", maxWidth: 720, textAlign: "center" }}>
        <div style={{ fontFamily: "Nunito,sans-serif", fontWeight: 800, fontSize: "1.5rem", lineHeight: 2.2, color: "#fff" }}>{renderSentence()}</div>
      </div>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center", maxWidth: 720, width: "100%" }}>
        {errors.map((err, i) => (
          <span key={i} style={{ padding: "6px 14px", borderRadius: 30, fontSize: ".84rem", fontWeight: 900, border: `2px solid ${ERR_COLORS[err.type]}`, color: err.solved ? "#555" : ERR_COLORS[err.type], background: `${ERR_COLORS[err.type]}15`, opacity: err.solved ? 0.4 : 1, textDecoration: err.solved ? "line-through" : "none", fontFamily: "Nunito,sans-serif" }}>
            {err.label}
          </span>
        ))}
      </div>

      {fixed && (
        <div style={{ background: "rgba(82,183,136,.12)", border: `2px solid ${C.green}`, borderRadius: 14, padding: "14px 20px", maxWidth: 720, width: "100%", fontFamily: "Nunito,sans-serif", fontWeight: 800, fontSize: "1.1rem", color: C.green, textAlign: "center" }}>
          ✅ Fixed: {s.fixed}
        </div>
      )}

      <MsgBar color={msg.startsWith("✅") ? C.green : msg.startsWith("❌") ? C.red : undefined}>{msg}</MsgBar>

      <div style={{ display: "flex", gap: 10 }}>
        {fixed && <Btn onClick={nextSentence} color={C.purple}>Next Sentence ➜</Btn>}
        <Btn onClick={shuffle} color={C.surface}>🔀 Shuffle</Btn>
        <Btn onClick={nextSentence} color={C.surface} style={{ fontSize: ".85rem" }}>Skip ⏭</Btn>
      </div>

      {popup && (
        <div onClick={e => e.stopPropagation()} style={{ position: "fixed", top: Math.min(popup.y, window.innerHeight - 220), left: Math.min(popup.x, window.innerWidth - 300), background: C.surface, border: `3px solid ${C.purple}`, borderRadius: 16, padding: "14px 16px", zIndex: 400, minWidth: 200, maxWidth: 290, boxShadow: "0 8px 32px rgba(0,0,0,.6)" }}>
          <div style={{ fontFamily: "Nunito,sans-serif", fontWeight: 900, fontSize: ".75rem", color: C.purple, marginBottom: 10, textAlign: "center", textTransform: "uppercase", letterSpacing: ".5px" }}>Choose the correct word:</div>
          {[...errors[popup.errIdx].options].sort(() => Math.random() - .5).map((opt, i) => (
            <button key={i} onClick={() => pickOption(opt, popup.errIdx)} style={{ display: "block", width: "100%", padding: "10px 14px", marginBottom: 6, background: C.bg, border: `2px solid ${C.border}`, borderRadius: 10, color: "white", fontFamily: "Nunito,sans-serif", fontSize: "1.05rem", fontWeight: 800, cursor: "pointer", textAlign: "left" }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = C.purple; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = C.border; }}
            >{opt}</button>
          ))}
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
   HUB HOME GRIDS
═══════════════════════════════════════════════════════════ */
const LIT_GAMES = [
  { id: "wordle", name: "Wordle", icon: "🔤", desc: "Teacher sets the word — class guesses in 6 tries", color: C.red },
  { id: "country", name: "Country Guesser", icon: "🌍", desc: "Guess the secret country using hot/cold hints on a world map", color: C.blue },
  { id: "sentence", name: "Sentence Fix", icon: "✏️", desc: "Tap the red error words and fix them one by one", color: C.purple },
];
const NUM_GAMES = [
  { id: "factor", name: "Factor Hunter", icon: "🔍", desc: "Reveal clues to find the mystery number", color: C.amber },
  { id: "inverse", name: "Inverse It", icon: "⚡", desc: "Quick-fire multiplication and division recall", color: C.purple },
  { id: "fracnum", name: "Fraction of a Number", icon: "🍕", desc: "Find ½, ¼, ¾, ⅓ of quantities", color: C.green },
  { id: "spotmistake", name: "Spot the Mistake", icon: "🔎", desc: "Correct or wrong? Spot the calculation error", color: C.orange },
  { id: "timeread", name: "Time Trap", icon: "⏰", desc: "Read the clock — pick the right time", color: C.red },
];

function GameCard({ game, onClick }: { game: typeof LIT_GAMES[0]; onClick: () => void }) {
  return (
    <button onClick={onClick} style={{ background: C.surface, border: `2px solid ${game.color}33`, borderRadius: 18, padding: "20px 24px", textAlign: "left", cursor: "pointer", transition: "transform .2s, border-color .2s", display: "flex", flexDirection: "column", gap: 8 }}
      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = "scale(1.03)"; (e.currentTarget as HTMLElement).style.borderColor = game.color; }}
      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = "scale(1)"; (e.currentTarget as HTMLElement).style.borderColor = `${game.color}33`; }}
    >
      <span style={{ fontSize: "2.5rem" }}>{game.icon}</span>
      <span style={{ fontFamily: "'Fredoka One',cursive", fontSize: "1.3rem", color: game.color }}>{game.name}</span>
      <span style={{ fontFamily: "Nunito,sans-serif", fontWeight: 700, fontSize: ".9rem", color: C.muted }}>{game.desc}</span>
    </button>
  );
}

/* ═══════════════════════════════════════════════════════════
   MAIN PAGE
═══════════════════════════════════════════════════════════ */
type GameId = "wordle"|"country"|"sentence"|"factor"|"inverse"|"fracnum"|"spotmistake"|"timeread"|null;

export default function GamesHub() {
  const [, setLocation] = useLocation();
  const [tab, setTab] = useState<"lit"|"num">("lit");
  const [activeGame, setActiveGame] = useState<GameId>(null);

  function renderGame() {
    if (activeGame === "wordle") return <WordleGame />;
    if (activeGame === "country") return <CountryGuesserGame />;
    if (activeGame === "sentence") return <SentenceFixGame />;
    if (activeGame === "factor") return <FactorHunterGame />;
    if (activeGame === "inverse") return <InverseItGame />;
    if (activeGame === "fracnum") return <FractionOfNumberGame />;
    if (activeGame === "spotmistake") return <SpotMistakeGame />;
    if (activeGame === "timeread") return <TimeReadGame />;
    return null;
  }

  const tabStyle = (t: "lit"|"num", color: string) => ({
    flex: 1, padding: "12px 6px", fontFamily: "Nunito,sans-serif", fontSize: "1rem", fontWeight: 900,
    border: "none", borderBottom: `4px solid ${tab === t ? color : "transparent"}`,
    background: tab === t ? `${color}15` : "transparent",
    color: tab === t ? "#fff" : C.muted, cursor: "pointer", transition: "all .2s",
  } as React.CSSProperties);

  return (
    <div className="fixed inset-0 overflow-hidden flex flex-col" style={{ background: C.bg, color: C.text, fontFamily: "Nunito,sans-serif" }}>
      <style>{`@keyframes slideIn{from{opacity:0;transform:translateY(-7px)}to{opacity:1;transform:translateY(0)}}`}</style>

      {/* Top bar */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 16px", background: "#080f18", borderBottom: `3px solid ${C.border}`, flexShrink: 0 }}>
        <button onClick={() => setLocation("/")} style={{ display: "flex", alignItems: "center", gap: 6, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 20, padding: "6px 14px", color: C.text, fontFamily: "Nunito,sans-serif", fontWeight: 800, cursor: "pointer", fontSize: ".9rem" }}>
          <Home size={14} /> Hub
        </button>
        <span style={{ fontFamily: "'Fredoka One',cursive", fontSize: "1.4rem", color: C.blue, flex: 1 }}>🎮 P4 Games</span>
        {activeGame && (
          <button onClick={() => setActiveGame(null)} style={{ display: "flex", alignItems: "center", gap: 6, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 20, padding: "6px 14px", color: C.muted, fontFamily: "Nunito,sans-serif", fontWeight: 800, cursor: "pointer", fontSize: ".9rem" }}>
            <ChevronLeft size={14} /> Back to games
          </button>
        )}
      </div>

      {/* Tabs */}
      {!activeGame && (
        <div style={{ display: "flex", background: "#080f18", borderBottom: `3px solid ${C.border}`, flexShrink: 0 }}>
          <button onClick={() => setTab("lit")} style={tabStyle("lit", C.red)}>📚 Literacy Hub</button>
          <button onClick={() => setTab("num")} style={tabStyle("num", C.amber)}>🔢 Numeracy Hub</button>
        </div>
      )}

      {/* Content */}
      <div style={{ flex: 1, minHeight: 0, overflowY: activeGame ? "hidden" : "auto", display: "flex", flexDirection: "column" }}>
        {activeGame ? renderGame() : (
          <div style={{ padding: "24px 32px" }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px,1fr))", gap: 16, maxWidth: 900, margin: "0 auto" }}>
              {(tab === "lit" ? LIT_GAMES : NUM_GAMES).map(g => (
                <GameCard key={g.id} game={g} onClick={() => setActiveGame(g.id as GameId)} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
