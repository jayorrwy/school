import { useState, useEffect } from "react";

const P4_WORDS = ["after","again","always","am","ask","another","any","away","baby","ball","best","black","blue","book","boy","bring","children","day","dinner","don't","door","each","egg","end","every","farm","fast","fell","find","five","fly","four","found","girl","gave","give","good","green","hand","head","help","home","house","how","jump","just","keep","know","last","left","live","long","many","never","next","once","open","own","play","put","read","room","round","saw","say","school","should","soon","stop","take","tell","than","these","thing","think","three","time","too","tree","under","very","walk","white","why","wish","work","woman","would","year","your"];
const P3_WORDS = ["about","an","back","because","been","before","go","going","her","here","into","like","little","look","made","make","me","more","much","some","their","them","then","there","up","want","went","were","what","where"];

const SENTENCES = {
  after: ["We played football **after** school on Friday.","She felt much better **after** drinking some water.","**After** lunch, we went out to the playground."],
  again: ["Can you please say that **again**?","The dog ran away and came back **again**.","We scored a goal and the crowd cheered **again**."],
  always: ["My mum **always** makes porridge on cold mornings.","He **always** remembers to feed the class fish.","The cat is **always** sleeping on the sofa."],
  am: ["I **am** really excited about the school trip.","**Am** I allowed to borrow this book?","I **am** the fastest runner in my group."],
  ask: ["You should **ask** your teacher if you are not sure.","She decided to **ask** her friend for help.","Don't forget to **ask** before you borrow something."],
  another: ["Can I have **another** piece of toast please?","We need **another** player for our team.","She read **another** chapter before bedtime."],
  any: ["Is there **any** milk left in the carton?","I don't have **any** homework tonight.","Has **any**one seen my red pencil case?"],
  away: ["The bird flew **away** before I could photograph it.","He kicked the ball and it rolled **away**.","We are going **away** to the seaside this weekend."],
  baby: ["The **baby** laughed when the dog licked its nose.","A **baby** deer is called a fawn.","The **baby** fell asleep in the pram."],
  ball: ["She kicked the **ball** straight into the goal.","The **ball** bounced off the wall and hit me.","We need a **ball** to play football at break time."],
  best: ["That was the **best** pizza I have ever eaten.","She is my **best** friend in the whole school.","He tried his **best** in the spelling test."],
  black: ["The cat had a **black** patch over one eye.","I need a **black** pen to fill in the form.","The sky turned **black** before the storm arrived."],
  blue: ["The sky was bright **blue** with no clouds.","She wore a **blue** jumper to school today.","The sea looked a deep **blue** from the cliff."],
  book: ["I borrowed a **book** about dinosaurs from the library.","She wrote her name on the front of her **book**.","That **book** has over three hundred pages in it."],
  boy: ["The **boy** in the red coat is called Sam.","Every **boy** and girl must line up outside.","One **boy** found a frog near the pond."],
  bring: ["Please **bring** your reading book to school tomorrow.","She forgot to **bring** her lunch box again.","Can you **bring** your wellingtons on Tuesday please?"],
  children: ["The **children** cheered when it started to snow.","All the **children** sat on the carpet quietly.","The **children** made bird feeders out of pine cones."],
  day: ["It was the best **day** of the whole holiday.","Every **day** we have reading time after lunch.","The **day** started with bright sunshine and warm air."],
  dinner: ["We had pasta and salad for **dinner** last night.","She ate all her **dinner** before pudding was served.","What are we having for **dinner** on Thursday?"],
  "don't": ["Please **don't** leave your coat on the floor.","I **don't** know the answer to that question yet.","**Don't** forget to bring your library book back."],
  door: ["Please close the **door** when you come inside.","He knocked on the **door** and waited quietly.","The **door** blew open when the wind picked up."],
  each: ["**Each** pupil got a sticker for their work.","We take turns helping **each** other in our group.","She gave **each** child a pencil and a ruler."],
  egg: ["The bird laid one **egg** in the nest.","She cracked the **egg** into the bowl carefully.","We found a tiny **egg** on our nature walk."],
  end: ["I cried at the **end** of that film.","We ran to the **end** of the street and back.","The **end** of term is only two weeks away."],
  every: ["**Every** morning we do ten minutes of reading.","She cleans her teeth **every** night before bed.","**Every** child in the class got a prize."],
  farm: ["We visited a **farm** and held a baby lamb.","The **farm** had cows, pigs, and chickens.","Wheat is grown on a **farm** near our town."],
  fast: ["The cheetah is the **fast**est land animal on earth.","He ran so **fast** that he won the race easily.","The train went so **fast** the trees were a blur."],
  fell: ["She tripped on the step and **fell** over.","A big apple **fell** from the tree with a thud.","He **fell** asleep on the sofa after tea."],
  find: ["Can you **find** the word 'volcano' in the text?","She went to **find** her jumper before going outside.","I always **find** Maths easier after a good sleep."],
  five: ["There are **five** days in a school week.","She counted **five** ducks on the pond.","He blew out **five** candles on his birthday cake."],
  fly: ["The eagle can **fly** higher than any other bird.","She watched a butterfly **fly** from flower to flower.","I would love to **fly** in a hot air balloon."],
  four: ["We scored **four** goals in the football match today.","A table has **four** legs and a dog has four too.","She cut the apple into **four** equal pieces."],
  found: ["He **found** a ten pence coin under the sofa.","The explorer **found** a new route through the mountains.","I **found** my missing sock behind the radiator."],
  girl: ["The **girl** with the plaits is called Amara.","Every **girl** and boy got a turn on the balance beam.","A **girl** in P5 won the art competition."],
  gave: ["She **gave** her friend half of her biscuit.","The teacher **gave** everyone a sticker for trying hard.","Gran **gave** me a book about space for my birthday."],
  give: ["Please **give** your jotter to the person next to you.","Can you **give** me a hand carrying these boxes?","I want to **give** something nice to the food bank."],
  good: ["She did a really **good** job on her report.","It is **good** to eat vegetables every single day.","He felt **good** after a long sleep."],
  green: ["The park was covered in **green** grass after the rain.","She picked a **green** apple from the bowl.","The frog sat very still on a **green** lily pad."],
  hand: ["She put her **hand** up to answer the question.","He washed his **hand**s before eating his lunch.","Hold my **hand** when we cross the road please."],
  head: ["He bumped his **head** on the low shelf.","She shook her **head** to say no.","The **head** teacher spoke to us in assembly today."],
  help: ["Can you **help** me carry these books please?","She asked her partner to **help** with the tricky word.","It is kind to **help** someone when they are stuck."],
  home: ["We walked **home** through the park after school.","She was glad to be **home** after the long trip.","Our **home** is on the third floor of the flats."],
  house: ["The old **house** at the end of the street was empty.","They built a new **house** near the woods.","Our **house** has a bright red door."],
  how: ["She showed me **how** to tie a reef knot.","**How** many legs does a spider have?","I wonder **how** long it takes to build a bridge."],
  jump: ["The dog can **jump** over the low fence easily.","She made a huge **jump** across the puddle.","**Jump** as high as you can and count your score."],
  just: ["I have **just** finished reading the last page.","She **just** made it to school before the bell rang.","It is **just** a little scratch — nothing to worry about."],
  keep: ["Please **keep** your desk tidy at all times.","She decided to **keep** the shiny stone she found.","**Keep** going — you are nearly at the top!"],
  know: ["I **know** all my times tables up to ten.","Do you **know** what time the film starts tonight?","She didn't **know** the answer but she had a good try."],
  last: ["She was the **last** person to finish the race.","That was the **last** biscuit in the tin.","**Last** week we went on a brilliant nature walk."],
  left: ["Turn **left** at the corner to find the library.","She **left** her bag on the bus by mistake.","There are only three slices of pizza **left**."],
  live: ["Polar bears **live** in cold Arctic regions.","I **live** near the park with the big oak tree.","Fish can only **live** in water."],
  long: ["The snake was incredibly **long** — over a metre!","It was a **long** walk up to the top of the hill.","How **long** does it take to bake a cake?"],
  many: ["How **many** legs does an octopus have?","There are too **many** books to fit on one shelf.","**Many** animals hibernate during the cold winter months."],
  never: ["She has **never** been on an aeroplane before.","**Never** run near the swimming pool.","I have **never** eaten octopus but I might try it."],
  next: ["Who is sitting **next** to you on the carpet?","**Next** week we are starting our new topic.","She moved to the **next** page in her jotter."],
  once: ["**Once** upon a time there lived a clever fox.","I have only been to the cinema **once** this year.","She read the instructions **once** and then began."],
  open: ["Can you **open** the window please? It is hot.","The shop does not **open** until nine o'clock.","She had to **open** the box very carefully."],
  own: ["Everyone should tidy up their **own** area.","He made up his **own** song about the rain.","She has her very **own** library card now."],
  play: ["We went outside to **play** after lunch.","She loves to **play** the violin in the school band.","The **play** they performed was about the rainforest."],
  put: ["**Put** your name at the top of the page please.","She **put** the book back on the shelf when done.","Can you **put** the chairs out before the visitors arrive?"],
  read: ["I **read** three chapters of my book last night.","She loves to **read** non-fiction books about animals.","Can you **read** this sentence aloud please?"],
  room: ["There is not enough **room** for all the chairs.","Her bedroom is the smallest **room** in the house.","The whole **room** went quiet when she walked in."],
  round: ["The Earth is **round** like a ball.","We sat **round** the table and shared our ideas.","She ran **round** the track twice without stopping."],
  saw: ["We **saw** a family of deer on our walk.","She **saw** the shooting star just before it faded.","I **saw** that film twice and loved it both times."],
  say: ["What did you **say**? I couldn't hear you.","She had something important to **say** in the meeting.","Remember to **say** please and thank you."],
  school: ["Our **school** has a pond and a wildlife garden.","She walked to **school** in the rain this morning.","**School** finishes early on a Friday afternoon."],
  should: ["You **should** drink water throughout the day.","She **should** bring her wellies for the outdoor session.","We **should** be kind to everyone in our school."],
  soon: ["The holidays will be here very **soon**.","She will be back **soon** — she just popped out.","The rain stopped and the sun came out **soon** after."],
  stop: ["The bus did not **stop** at our usual place.","**Stop** what you are doing and listen carefully.","She had to **stop** running because her shoe came off."],
  take: ["Please **take** a book from the shelf and begin.","She had to **take** her dog to the vet today.","How long does it **take** to travel to Edinburgh?"],
  tell: ["Can you **tell** me what you found out?","She asked her dad to **tell** her a bedtime story.","**Tell** me three facts about the Glasgow Subway."],
  than: ["A blue whale is much bigger **than** an elephant.","She is taller **than** her brother by five centimetres.","This book is better **than** the last one I read."],
  these: ["**These** are my favourite types of biscuits.","Can you put **these** books away on the shelf?","**These** questions are much trickier than the last ones."],
  thing: ["The best **thing** about our school is the library.","What is the first **thing** you do in the morning?","A strange **thing** happened on the way to school."],
  think: ["I **think** the answer might be forty-two.","She had to **think** carefully before giving her answer.","**Think** before you speak — is it kind and true?"],
  three: ["A triangle has exactly **three** sides and corners.","She has **three** pets — a dog, a cat, and a fish.","We had **three** minutes to finish the quiz."],
  time: ["What **time** does the school bus arrive?","It is **time** to pack away and get ready for lunch.","She checked the **time** on the classroom clock."],
  too: ["The soup was far **too** hot to eat straight away.","Can I come on the trip **too**?","She was tired **too** after such a long busy day."],
  tree: ["A squirrel ran up the **tree** in the park.","The oldest **tree** in Scotland is over a thousand years old.","We planted a **tree** to help the school wildlife area."],
  under: ["The cat hid **under** the table during the thunder.","She found her pencil **under** her reading book.","The tunnel goes **under** the river to the other side."],
  very: ["The experiment was **very** exciting to watch.","She worked **very** hard on her project this week.","It was **very** cold outside when we went for our walk."],
  walk: ["We went for a **walk** along the canal path.","She likes to **walk** to school when it is dry.","The baby was just learning to **walk** on her own."],
  white: ["The rabbit had soft **white** fur and pink eyes.","She wrote the title in **white** chalk on the board.","Snow makes everything look bright and **white**."],
  why: ["**Why** do leaves change colour in autumn?","She asked **why** the sky is blue and I didn't know.","**Why** does ice melt when you hold it in your hand?"],
  wish: ["I **wish** it would snow so we could sledge.","She closed her eyes to make a birthday **wish**.","What would you **wish** for if you found a lamp?"],
  work: ["We have to **work** together to solve this problem.","She did all her **work** neatly and quickly.","The builders came to **work** on the road outside."],
  woman: ["The **woman** in the red coat helped us find the way.","A **woman** from NASA came to talk to our class.","She grew up to become a **woman** who explored the ocean."],
  would: ["**Would** you like to be a scientist one day?","She said she **would** help tidy up after the lesson.","I **would** love to visit the rainforest one day."],
  year: ["P4 is my favourite **year** at school so far.","A **year** has three hundred and sixty-five days.","Next **year** we will move up to Primary Five."],
  your: ["Please write **your** name at the top of the page.","Is this **your** pencil case on the floor?","**Your** writing has really improved this term."],
  about: ["Tell me **about** your favourite animal.","She told us **about** her holiday in Spain.","The book was **about** a brave young explorer."],
  an: ["She ate **an** apple and **an** orange for snack.","I would like **an** extra five minutes please.","He is **an** excellent swimmer."],
  back: ["She ran to the **back** of the line.","He hurt his **back** carrying the heavy bag.","We walked **back** home through the park."],
  because: ["I like Fridays **because** we have PE.","She was happy **because** she got full marks.","He wore his coat **because** it was raining."],
  been: ["Have you ever **been** to Edinburgh Castle?","She has **been** learning piano for two years.","I have **been** waiting for this book for ages."],
  before: ["Wash your hands **before** you eat your lunch.","She had never seen snow **before** this winter.","**Before** we start, let's recap last week."],
  go: ["It is time to **go** in from the playground.","She wants to **go** to the library after school.","**Go** to the top of the stairs and turn left."],
  going: ["We are **going** on a school trip next week.","She is **going** to be in the school play.","I am **going** to try my very best today."],
  her: ["I gave **her** the pencil she needed.","**Her** drawing was the best in the class.","She put **her** bag on the peg by the door."],
  here: ["Come over **here** and look at this closely.","**Here** is the book you were looking for.","She sat **here** yesterday and left her jumper."],
  into: ["She dived **into** the swimming pool headfirst.","The caterpillar turned **into** a butterfly.","He walked **into** the wrong classroom by mistake."],
  like: ["I **like** reading books about animals.","She looks just **like** her older sister.","What is it **like** to live on a farm?"],
  little: ["A **little** hedgehog was curled up in the leaves.","She wrote in very **little** writing to fit it all in.","He had just a **little** bit of pasta left."],
  look: ["**Look** carefully at the map before you decide.","She had a **look** at the new display in the hall.","That does not **look** right — check it again."],
  made: ["She **made** a model of the Subway from card.","He **made** his mum a card for her birthday.","The children **made** bird feeders out of bottles."],
  make: ["Let's **make** a list of what we already know.","She wants to **make** a poster about recycling.","Can you **make** this sentence more interesting?"],
  me: ["Can you help **me** with this question please?","She sat next to **me** on the school bus.","**Me** and my friend found a frog in the garden."],
  more: ["Can I have **more** time to finish my writing?","She knows **more** facts about sharks than anyone.","There are **more** pupils in P4b than in our class."],
  much: ["How **much** does a baby elephant weigh?","She worked so **much** harder this week.","Thank you so **much** for helping me."],
  some: ["Can I have **some** of your crisps please?","She found **some** interesting stones on the beach.","**Some** animals sleep for the whole winter."],
  their: ["The birds flew back to **their** nest.","All the children hung up **their** coats.","They packed **their** bags and headed to school."],
  them: ["Have you seen **them** anywhere in the playground?","She gave **them** each a sticker for great work.","I left **them** on the table after lunch."],
  then: ["First we read, and **then** we write our answer.","She had a shower and **then** went straight to bed.","**Then** the volcano erupted — it was brilliant!"],
  there: ["Put your bag over **there** by the door.","**There** is a spider on the window sill.","She looked over **there** but saw nothing."],
  up: ["She climbed **up** to the top of the climbing frame.","**Up** went the balloon into the bright blue sky.","Can you add **up** these numbers in your head?"],
  want: ["I **want** to be an astronaut when I grow up.","Do you **want** to swap reading books today?","She didn't **want** to miss the end of the story."],
  went: ["We **went** to the science museum last Tuesday.","She **went** home early because she felt unwell.","He **went** to the shop to buy milk and bread."],
  were: ["The children **were** excited about the snow.","**Were** you in school on Monday morning?","There **were** five ducks sitting by the pond."],
  what: ["**What** is the capital city of Scotland?","She asked **what** the homework was for tonight.","**What** a fantastic piece of writing that is!"],
  where: ["**Where** did you put the scissors and glue?","She didn't know **where** to start with the task.","Do you know **where** the library books go?"],
};

const DISPLAY_TIMES = [2,3,5,99];
const DISPLAY_LABELS = ["2s","3s","5s","Hold"];
const COLORS = [
  {bg:"#FF6B6B",text:"#fff",shadow:"#c0392b"},{bg:"#4ECDC4",text:"#fff",shadow:"#1a9e95"},
  {bg:"#FFE66D",text:"#333",shadow:"#d4a800"},{bg:"#A8E6CF",text:"#333",shadow:"#55a87a"},
  {bg:"#C3A6FF",text:"#fff",shadow:"#7b4fc9"},{bg:"#FF9A9E",text:"#fff",shadow:"#d63c42"},
  {bg:"#74b9ff",text:"#fff",shadow:"#1a6ab5"},{bg:"#fd79a8",text:"#fff",shadow:"#b0245b"},
];
const CONFETTI = ["⭐","🌟","✨","💫","🎉","🎊","⚡","🌈"];

function shuffle(arr){const a=[...arr];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}

export default function App() {
  const [wordSet,setWordSet]=useState("P4");
  const [words,setWords]=useState(()=>shuffle(P4_WORDS));
  const [index,setIndex]=useState(0);
  const [phase,setPhase]=useState("ready");
  const [timeIdx,setTimeIdx]=useState(1);
  const [score,setScore]=useState({yes:0,no:0});
  const [colorIdx,setColorIdx]=useState(0);
  const [confetti,setConfetti]=useState([]);
  const [progress,setProgress]=useState(100);
  const [timerActive,setTimerActive]=useState(false);
  const [sentence,setSentence]=useState(null);
  const [sentIdx,setSentIdx]=useState(0);
  const color=COLORS[colorIdx%COLORS.length];

  function loadSet(set){
    const list=set==="P3"?P3_WORDS:set==="ALL"?[...P4_WORDS,...P3_WORDS]:P4_WORDS;
    setWords(shuffle(list));setIndex(0);setPhase("ready");setScore({yes:0,no:0});
    setWordSet(set);setConfetti([]);setSentence(null);
  }
  function showWord(){setPhase("showing");setColorIdx(c=>c+1);setProgress(100);setSentence(null);if(DISPLAY_TIMES[timeIdx]!==99)setTimerActive(true);}
  useEffect(()=>{
    if(!timerActive||phase!=="showing"){setTimerActive(false);return;}
    const total=DISPLAY_TIMES[timeIdx]*1000,interval=50,step=(interval/total)*100;
    const t=setInterval(()=>{setProgress(p=>{if(p<=0){clearInterval(t);setTimerActive(false);setPhase("hidden");return 0;}return p-step;});},interval);
    return()=>clearInterval(t);
  },[timerActive,phase]);

  function reveal(){setPhase("revealed");}

  function getSentence(){
    const w=words[index];
    const pool=SENTENCES[w];
    if(!pool){setSentence(`Can you make up your own sentence using the word "${w}"?`);return;}
    const next=(sentIdx)%pool.length;
    setSentence(pool[next]);
    setSentIdx(next+1);
  }

  function anotherSentence(){
    const w=words[index];
    const pool=SENTENCES[w];
    if(!pool) return;
    const next=sentIdx%pool.length;
    setSentence(pool[next]);
    setSentIdx(next+1);
  }

  function scoreIt(correct){
    if(correct){spawnConfetti();setScore(s=>({...s,yes:s.yes+1}));}
    else setScore(s=>({...s,no:s.no+1}));
    setTimeout(()=>nextWord(),correct?600:300);
  }
  function nextWord(){setIndex(i=>(i+1)%words.length);setPhase("ready");setConfetti([]);setProgress(100);setTimerActive(false);setSentence(null);setSentIdx(0);}
  function spawnConfetti(){
    const items=Array.from({length:10},(_,i)=>({id:i,char:CONFETTI[Math.floor(Math.random()*CONFETTI.length)],x:10+Math.random()*80,delay:Math.random()*0.3}));
    setConfetti(items);setTimeout(()=>setConfetti([]),1500);
  }
  function restart(){setWords(shuffle(words));setIndex(0);setPhase("ready");setScore({yes:0,no:0});setConfetti([]);setProgress(100);setTimerActive(false);setSentence(null);setSentIdx(0);}

  function renderSentence(text){
    return text.split(/\*\*(.*?)\*\*/g).map((p,i)=>i%2===1
      ?<strong key={i} style={{color:color.bg,background:"#fff",borderRadius:"6px",padding:"0 5px",fontSize:"1.05em"}}>{p}</strong>
      :p
    );
  }
  const w=words[index];

  return(<>
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Fredoka+One&family=Nunito:wght@700;800&display=swap');
      *{box-sizing:border-box;margin:0;padding:0;}
      body,#root{min-height:100vh;}
      .app{min-height:100vh;background:linear-gradient(135deg,#667eea,#764ba2,#f093fb);display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:16px;position:relative;overflow:hidden;}
      .app::before{content:'';position:absolute;inset:0;background:radial-gradient(circle at 20% 20%,rgba(255,255,255,.15),transparent 50%),radial-gradient(circle at 80% 80%,rgba(255,255,255,.1),transparent 50%);pointer-events:none;}
      .blob{position:absolute;border-radius:50%;opacity:.12;pointer-events:none;animation:float 6s ease-in-out infinite;}
      .b1{width:200px;height:200px;background:#fff;top:-50px;left:-50px;}
      .b2{width:150px;height:150px;background:#FFE66D;bottom:-30px;right:10%;animation-delay:2s;}
      .b3{width:100px;height:100px;background:#4ECDC4;top:30%;right:-20px;animation-delay:4s;}
      @keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-20px)}}
      .top{width:100%;max-width:900px;display:flex;align-items:center;justify-content:space-between;gap:12px;z-index:10;}
      .title{font-family:'Fredoka One',cursive;font-size:clamp(1.2rem,3vw,1.8rem);color:#fff;text-shadow:2px 3px 0 rgba(0,0,0,.2);white-space:nowrap;}
      .sets{display:flex;gap:6px;}
      .sbtn{font-family:'Nunito',sans-serif;font-weight:800;font-size:.8rem;padding:6px 14px;border-radius:50px;border:3px solid rgba(255,255,255,.5);cursor:pointer;color:#fff;background:rgba(255,255,255,.2);transition:all .2s;}
      .sbtn.on{background:#fff;color:#764ba2;border-color:#fff;box-shadow:0 4px 12px rgba(0,0,0,.2);}
      .scores{display:flex;gap:8px;}
      .sp{font-family:'Fredoka One',cursive;font-size:1rem;padding:5px 14px;border-radius:50px;color:#fff;border:3px solid rgba(255,255,255,.4);}
      .sy{background:rgba(46,213,115,.6);} .sn{background:rgba(255,107,107,.6);}
      .mid{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;width:100%;max-width:900px;z-index:10;gap:16px;}
      .card{border-radius:32px;padding:clamp(28px,5vw,55px) clamp(36px,9vw,90px);text-align:center;position:relative;animation:pop .3s cubic-bezier(.34,1.56,.64,1);box-shadow:0 12px 0 rgba(0,0,0,.15),0 20px 40px rgba(0,0,0,.2);min-width:clamp(260px,65vw,660px);}
      @keyframes pop{0%{transform:scale(.8);opacity:0}100%{transform:scale(1);opacity:1}}
      .wt{font-family:'Fredoka One',cursive;font-size:clamp(3rem,9vw,6.5rem);line-height:1.1;letter-spacing:2px;user-select:none;transition:all .3s;}
      .hidden .wt{opacity:0;transform:scale(.7);}
      .wc{font-family:'Nunito',sans-serif;font-weight:700;font-size:1rem;opacity:.6;margin-top:8px;}
      .sl{font-family:'Fredoka One',cursive;font-size:clamp(.85rem,2vw,1.2rem);margin-bottom:8px;opacity:.8;}
      .rp{font-family:'Nunito',sans-serif;font-weight:800;font-size:clamp(1.1rem,3.5vw,1.8rem);animation:pulse 1.5s ease-in-out infinite;}
      @keyframes pulse{0%,100%{opacity:.7}50%{opacity:1}}
      .pw{position:absolute;bottom:0;left:0;right:0;height:10px;background:rgba(0,0,0,.15);border-radius:0 0 24px 24px;overflow:hidden;}
      .pb{height:100%;border-radius:0 0 24px 24px;background:rgba(255,255,255,.7);transition:width .05s linear;}
      .sbox{background:rgba(255,255,255,.97);border-radius:20px;padding:14px 22px;width:clamp(260px,65vw,660px);box-shadow:0 8px 0 rgba(0,0,0,.1),0 12px 30px rgba(0,0,0,.15);animation:up .4s cubic-bezier(.34,1.56,.64,1);text-align:center;}
      @keyframes up{0%{transform:translateY(20px);opacity:0}100%{transform:translateY(0);opacity:1}}
      .sh{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;}
      .slbl{font-family:'Fredoka One',cursive;font-size:.75rem;color:#bbb;text-transform:uppercase;letter-spacing:1px;}
      .stxt{font-family:'Nunito',sans-serif;font-size:clamp(1.6rem,3.5vw,2.2rem);font-weight:800;color:#333;line-height:1.4;}
      .gbtn{font-family:'Fredoka One',cursive;font-size:.8rem;padding:5px 14px;border-radius:50px;border:2px solid #e0e0e0;background:#f5f5f5;color:#764ba2;cursor:pointer;transition:all .15s;}
      .gbtn:hover{background:#ede9ff;border-color:#764ba2;}
      .btns{width:100%;max-width:900px;display:flex;gap:10px;justify-content:center;align-items:center;flex-wrap:wrap;z-index:10;padding-bottom:8px;}
      .btn{font-family:'Fredoka One',cursive;font-size:clamp(.85rem,2.3vw,1.15rem);padding:clamp(9px,1.8vw,13px) clamp(15px,3vw,26px);border:none;border-radius:50px;cursor:pointer;transition:all .15s;box-shadow:0 6px 0 rgba(0,0,0,.2);display:flex;align-items:center;gap:6px;}
      .btn:hover{transform:translateY(-2px);box-shadow:0 8px 0 rgba(0,0,0,.2);}
      .btn:active{transform:translateY(2px);box-shadow:0 3px 0 rgba(0,0,0,.2);}
      .bshow{background:#fff;color:#764ba2;} .breveal{background:#FFE66D;color:#333;}
      .byes{background:#2ed573;color:#fff;} .bno{background:#ff4757;color:#fff;}
      .bnext{background:rgba(255,255,255,.3);color:#fff;border:3px solid rgba(255,255,255,.5);}
      .brst{background:rgba(255,255,255,.2);color:#fff;border:3px solid rgba(255,255,255,.4);font-size:.9rem;}
      .tr{display:flex;gap:6px;align-items:center;background:rgba(255,255,255,.15);border-radius:50px;padding:4px 8px;}
      .tlbl{font-family:'Nunito',sans-serif;font-weight:700;font-size:.75rem;color:rgba(255,255,255,.8);margin-right:4px;}
      .tbtn{font-family:'Fredoka One',cursive;font-size:.75rem;padding:4px 10px;border-radius:50px;border:2px solid rgba(255,255,255,.4);background:transparent;color:rgba(255,255,255,.8);cursor:pointer;transition:all .15s;}
      .tbtn.on{background:#fff;color:#764ba2;border-color:#fff;}
      .cf{position:fixed;font-size:2rem;pointer-events:none;z-index:50;animation:cf 1.2s ease-out forwards;}
      @keyframes cf{0%{transform:translateY(-20px) scale(0);opacity:1}60%{opacity:1}100%{transform:translateY(120px) scale(1.2) rotate(20deg);opacity:0}}
      .fin{text-align:center;padding:40px;}
      .ftitle{font-family:'Fredoka One',cursive;font-size:3rem;color:#fff;text-shadow:2px 3px 0 rgba(0,0,0,.2);margin-bottom:16px;}
      .fstats{font-family:'Nunito',sans-serif;font-size:1.3rem;color:rgba(255,255,255,.9);font-weight:700;margin-bottom:24px;}
    `}</style>
    <div className="app">
      <div className="blob b1"/><div className="blob b2"/><div className="blob b3"/>
      {confetti.map(c=><div key={c.id} className="cf" style={{left:`${c.x}%`,top:"30%",animationDelay:`${c.delay}s`}}>{c.char}</div>)}
      <div className="top">
        <div className="title">⭐ Flash & Recall</div>
        <div className="sets">{["P3","P4","ALL"].map(s=><button key={s} className={`sbtn ${wordSet===s?"on":""}`} onClick={()=>loadSet(s)}>{s}</button>)}</div>
        <div className="scores"><div className="sp sy">✓ {score.yes}</div><div className="sp sn">✗ {score.no}</div></div>
      </div>
      <div className="mid">
        {index>=words.length?(
          <div className="fin"><div className="ftitle">🎉 All Done!</div><div className="fstats">✅ {score.yes} got it &nbsp;|&nbsp; ❌ {score.no} missed</div></div>
        ):(
          <>
            <div className={`card ${phase==="hidden"?"hidden":""}`} style={{background:color.bg,color:color.text}}>
              {phase==="ready"&&<div className="rp" style={{color:color.text}}>Ready? Press Show! 👀</div>}
              {(phase==="showing"||phase==="hidden"||phase==="revealed")&&<>
                {phase==="hidden"&&<div className="sl" style={{color:color.text}}>✏️ Write it down!</div>}
                {phase==="revealed"&&<div className="sl" style={{color:color.text}}>👀 Check your answer!</div>}
                <div className="wt" style={{color:color.text,textShadow:`3px 4px 0 ${color.shadow}`}}>{w}</div>
                <div className="wc" style={{color:color.text}}>{index+1} / {words.length}</div>
              </>}
              {phase==="showing"&&DISPLAY_TIMES[timeIdx]!==99&&<div className="pw"><div className="pb" style={{width:`${progress}%`}}/></div>}
            </div>
            {phase==="revealed"&&(
              <div className="sbox">
                {!sentence&&(
                  <div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:10}}>
                    <span className="slbl">💬 Example sentence</span>
                    <button className="gbtn" onClick={getSentence}>✨ Show sentence</button>
                  </div>
                )}
                {sentence&&<>
                  <div className="sh">
                    <span className="slbl">💬 Example sentence</span>
                    <button className="gbtn" onClick={anotherSentence}>🔄 Another</button>
                  </div>
                  <div className="stxt">{renderSentence(sentence)}</div>
                </>}
              </div>
            )}
          </>
        )}
      </div>
      <div className="btns">
        {index<words.length&&<>
          {phase==="ready"&&<button className="btn bshow" onClick={showWord}>👁️ Show Word</button>}
          {phase==="showing"&&DISPLAY_TIMES[timeIdx]===99&&<button className="btn breveal" onClick={()=>setPhase("hidden")}>✏️ Hide It!</button>}
          {phase==="hidden"&&<button className="btn breveal" onClick={reveal}>💡 Reveal</button>}
          {phase==="revealed"&&<>
            <button className="btn byes" onClick={()=>scoreIt(true)}>✅ Got it!</button>
            <button className="btn bno" onClick={()=>scoreIt(false)}>❌ Missed</button>
            <button className="btn bnext" onClick={nextWord}>Skip →</button>
          </>}
        </>}
        {index>=words.length&&<button className="btn bshow" onClick={restart}>🔄 Play Again</button>}
        <button className="btn brst" onClick={restart}>🔀</button>
        <div className="tr">
          <span className="tlbl">⏱</span>
          {DISPLAY_LABELS.map((l,i)=><button key={i} className={`tbtn ${timeIdx===i?"on":""}`} onClick={()=>setTimeIdx(i)}>{l}</button>)}
        </div>
      </div>
    </div>
  </>);
}
