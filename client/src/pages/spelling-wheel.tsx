import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useHubSettings } from "@/modules/hub-settings/context";

// ─── WORD DATA ────────────────────────────────────────────────────────────────
interface Word { w: string; e: string; h: string; s: string; clue: string; sen: string; }

const SS: Word[] = [
  {w:'nation',    e:'🌍',h:'ti=/sh/',s:'Set 14',clue:'A whole country of people living under one flag and government.',sen:'Scotland is a proud nation with its own culture and traditions.'},
  {w:'station',   e:'🚂',h:'ti=/sh/',s:'Set 14',clue:'A building where you wait to board a train.',sen:'We arrived at Glasgow Central station just in time for the train.'},
  {w:'action',    e:'🎬',h:'ti=/sh/',s:'Set 14',clue:'Doing something rather than just talking about it.',sen:'The director shouted "action!" and the filming began.'},
  {w:'mention',   e:'💬',h:'ti=/sh/',s:'Set 14',clue:'When you briefly bring up a topic in conversation.',sen:'Did you hear them mention the school trip? I nearly missed it.'},
  {w:'attention', e:'👁️',h:'ti=/sh/',s:'Set 14',clue:'Watching and listening carefully — focusing completely.',sen:'The teacher asked for everyone\'s full attention before starting.'},
  {w:'fiction',   e:'📚',h:'ti=/sh/',s:'Set 14',clue:'Made-up stories that are not true, like fantasy novels.',sen:'Harry Potter is one of the most famous works of fiction ever written.'},
  {w:'direction', e:'🧭',h:'ti=/sh/',s:'Set 14',clue:'The way something is heading — north, south, east or west.',sen:'Can you point me in the right direction to the library?'},
  {w:'caution',   e:'⚠️',h:'ti=/sh/',s:'Set 14',clue:'A warning that something nearby could be dangerous.',sen:'Drivers were told to proceed with caution due to ice on the road.'},
  {w:'patient',   e:'🏥',h:'ti=/sh/',s:'Set 14',clue:'A person receiving care from a doctor in hospital.',sen:'The nurse checked on each patient in the ward every hour.'},
  {w:'fraction',  e:'🍕',h:'ti=/sh/',s:'Set 14',clue:'Part of a whole — like a half or a quarter of something.',sen:'A half is a fraction — one part out of two equal parts.'},
  {w:'section',   e:'📄',h:'ti=/sh/',s:'Set 14',clue:'One separate part of a larger piece of work or text.',sen:'Please open your jotter and turn to the numeracy section.'},
  {w:'question',  e:'❓',h:'ti=/sh/',s:'Set 14',clue:'Something you ask when you want to find out information.',sen:'If you are unsure, raise your hand and ask a question.'},
  {w:'mansion',   e:'🏰',h:'si=/sh/',s:'Set 15',clue:'A very large, grand house — much bigger than a normal home.',sen:'The old mansion at the top of the hill had twenty bedrooms.'},
  {w:'tension',   e:'🪢',h:'si=/sh/',s:'Set 15',clue:'The tight feeling in a rope being pulled hard at both ends.',sen:'You could feel the tension in the room before the results were read out.'},
  {w:'occasion',  e:'🎉',h:'si=/zh/',s:'Set 15',clue:'A special event or celebration worth remembering.',sen:'A birthday is a joyful occasion for the whole family.'},
  {w:'television',e:'📺',h:'si=/zh/',s:'Set 15',clue:'A screen in your living room that shows programmes and films.',sen:'We watched the football match live on television last night.'},
  {w:'explosion', e:'💥',h:'si=/zh/',s:'Set 15',clue:'A sudden, very loud burst — like a firework going off.',sen:'The volcano caused a massive explosion that was heard for miles.'},
  {w:'confusion', e:'😵',h:'si=/zh/',s:'Set 15',clue:'The muddled feeling when nothing makes sense.',sen:'There was total confusion when both teams wore the same colour.'},
  {w:'decision',  e:'⚖️',h:'si=/zh/',s:'Set 15',clue:'When you make up your mind and choose between options.',sen:'It was a tough decision — the judge had to think for a long time.'},
  {w:'division',  e:'➗',h:'si=/zh/',s:'Set 15',clue:'Sharing a number into equal groups — a maths operation.',sen:'We are practising division this week — sharing numbers into equal parts.'},
  {w:'collision', e:'💥',h:'si=/zh/',s:'Set 15',clue:'When two moving objects crash hard into each other.',sen:'Luckily nobody was hurt in the collision between the two bicycles.'},
  {w:'invasion',  e:'⚔️',h:'si=/zh/',s:'Set 15',clue:'When an army enters another country by force.',sen:'The Romans launched an invasion of Britain over two thousand years ago.'},
  {w:'eight',     e:'8️⃣',h:'eigh=/ai/',s:'Set 16',clue:'The number after seven — a spider has this many legs.',sen:'There are eight planets in our solar system.'},
  {w:'weight',    e:'⚖️',h:'eigh=/ai/',s:'Set 16',clue:'How heavy something is — measured in kilograms.',sen:'The vet checked the puppy\'s weight to make sure it was growing well.'},
  {w:'freight',   e:'🚢',h:'eigh=/ai/',s:'Set 16',clue:'Goods and cargo transported by ship, lorry or train.',sen:'The large ship carried freight — hundreds of containers of goods.'},
  {w:'neighbour', e:'🏘️',h:'eigh=/ai/',s:'Set 16',clue:'The person who lives in the house right next door to you.',sen:'Our kind neighbour looked after our cat while we were on holiday.'},
  {w:'reign',     e:'👑',h:'ei=/ai/',s:'Set 16',clue:'The time period when a king or queen rules their country.',sen:'Queen Victoria had one of the longest reigns in British history.'},
  {w:'vein',      e:'💉',h:'ei=/ai/',s:'Set 16',clue:'A thin tube inside your body that carries blood to your heart.',sen:'The nurse found a vein in her arm before giving the injection.'},
  {w:'reindeer',  e:'🦌',h:'ei=/ai/',s:'Set 16',clue:'An Arctic animal with large antlers — said to pull Santa\'s sleigh.',sen:'In Norway, reindeer roam freely across the frozen tundra.'},
  {w:'eighteen',  e:'🎂',h:'eigh=/ai/',s:'Set 16',clue:'The number after seventeen — the voting age in Scotland.',sen:'In Scotland you can vote in elections when you turn eighteen.'},
  {w:'sleigh',    e:'🛷',h:'eigh=/ai/',s:'Set 16',clue:'A vehicle with runners that slides across snow.',sen:'Santa travels in a sleigh pulled by eight reindeer on Christmas Eve.'},
  {w:'beige',     e:'🟤',h:'ei=/ai/',s:'Set 16',clue:'A very pale, creamy brownish colour — like sand or oatmeal.',sen:'The walls were painted a light beige to make the room feel bigger.'},
  {w:'mother',    e:'👩',h:'o=/u/',s:'Set 17',clue:'The female parent in a family — also called mum.',sen:'His mother taught him to tie his shoelaces when he was four.'},
  {w:'brother',   e:'👦',h:'o=/u/',s:'Set 17',clue:'A boy who has the same parents as you.',sen:'Her brother in P7 helped her with her reading every evening.'},
  {w:'other',     e:'🔄',h:'o=/u/',s:'Set 17',clue:'A different one from what you already have or mentioned.',sen:'I have one glove — where is the other one?'},
  {w:'another',   e:'➕',h:'o=/u/',s:'Set 17',clue:'One more — an extra one of the same thing.',sen:'She finished her book and chose another one from the library shelf.'},
  {w:'wonder',    e:'🌟',h:'o=/u/',s:'Set 17',clue:'To think curiously about something, or a feeling of amazement.',sen:'I wonder what the weather will be like for our trip tomorrow.'},
  {w:'money',     e:'💰',h:'o=/u/',s:'Set 17',clue:'Coins and notes used to pay for things in shops.',sen:'The children raised money for charity by holding a bake sale.'},
  {w:'monkey',    e:'🐒',h:'o=/u/',s:'Set 17',clue:'A clever primate that swings through trees in the jungle.',sen:'The cheeky monkey grabbed the tourist\'s hat and ran up the tree.'},
  {w:'honey',     e:'🍯',h:'o=/u/',s:'Set 17',clue:'A sweet golden liquid made by bees — used to sweeten food.',sen:'She drizzled honey on her porridge every single morning.'},
  {w:'month',     e:'📅',h:'o=/u/',s:'Set 17',clue:'One of the twelve sections of a year, like January or March.',sen:'November is the eleventh month of the year.'},
  {w:'nothing',   e:'📦',h:'o=/u/',s:'Set 17',clue:'Not a single thing — completely empty.',sen:'She looked in the box but there was nothing inside it at all.'},
  {w:'love',      e:'❤️',h:'o=/u/',s:'Set 17',clue:'A very strong warm feeling you have for someone you care deeply about.',sen:'The dog\'s wagging tail showed how much it loved its owner.'},
  {w:'above',     e:'⬆️',h:'o=/u/',s:'Set 17',clue:'Higher than something else — over the top of it.',sen:'The eagle soared high above the mountain tops.'},
  {w:'picture',   e:'🖼️',h:'ture=/chə/',s:'Set 18',clue:'A drawing, painting or photograph showing something.',sen:'She painted a beautiful picture of a Scottish loch at sunset.'},
  {w:'nature',    e:'🌿',h:'ture=/chə/',s:'Set 18',clue:'The natural world — plants, animals, rivers and weather.',sen:'We went on a nature walk to observe birds and wildflowers.'},
  {w:'feature',   e:'⭐',h:'ture=/chə/',s:'Set 18',clue:'An important or interesting characteristic of something.',sen:'The best feature of our school is the fantastic library.'},
  {w:'creature',  e:'🐉',h:'ture=/chə/',s:'Set 18',clue:'Any living animal or being — real or imaginary.',sen:'A dragon is an imaginary creature from fantasy stories.'},
  {w:'future',    e:'🚀',h:'ture=/chə/',s:'Set 18',clue:'The time ahead that has not happened yet — what is to come.',sen:'In the future, scientists hope that humans will live on Mars.'},
  {w:'adventure', e:'🗺️',h:'ture=/chə/',s:'Set 18',clue:'An exciting journey full of unexpected events.',sen:'The explorers set off on a great adventure into the unknown jungle.'},
  {w:'furniture', e:'🪑',h:'ture=/chə/',s:'Set 18',clue:'Objects like chairs, tables and sofas that go inside a building.',sen:'The classroom furniture was rearranged for the group activity.'},
  {w:'mixture',   e:'🧪',h:'ture=/chə/',s:'Set 18',clue:'A combination of two or more things stirred together.',sen:'Add the eggs to the cake mixture and stir well before baking.'},
  {w:'capture',   e:'📸',h:'ture=/chə/',s:'Set 18',clue:'To catch something, or to take a photograph of a moment.',sen:'The photographer managed to capture the waterfall perfectly.'},
  {w:'texture',   e:'🧱',h:'ture=/chə/',s:'Set 18',clue:'What a surface feels like when you touch it.',sen:'Sandpaper has a rough texture while silk feels very smooth.'},
  {w:'temperature',e:'🌡️',h:'ture=/chə/',s:'Set 18',clue:'A measurement of how hot or cold something is.',sen:'The temperature outside dropped to minus five degrees last night.'},
  {w:'pasture',   e:'🐄',h:'ture=/chə/',s:'Set 18',clue:'A grassy field where farm animals graze outdoors.',sen:'The highland cows grazed peacefully in the lush green pasture.'},
  {w:'field',     e:'🌾',h:'ie=/ee/',s:'Set 19',clue:'A large flat area of land used for crops or playing sport.',sen:'The farmer harvested the golden field of wheat in early autumn.'},
  {w:'shield',    e:'🛡️',h:'ie=/ee/',s:'Set 19',clue:'A flat piece of armour a knight holds to protect themselves.',sen:'The knight raised his shield just in time to block the blow.'},
  {w:'belief',    e:'💡',h:'ie=/ee/',s:'Set 19',clue:'Something you think is true — even without full proof.',sen:'It is my belief that every child deserves a great education.'},
  {w:'chief',     e:'🧢',h:'ie=/ee/',s:'Set 19',clue:'The most senior leader of a group or organisation.',sen:'The fire chief directed the crew into the burning building.'},
  {w:'piece',     e:'🍕',h:'ie=/ee/',s:'Set 19',clue:'One separate part of something — like a slice of something bigger.',sen:'May I have a piece of paper to write my notes on, please?'},
  {w:'grief',     e:'😢',h:'ie=/ee/',s:'Set 19',clue:'Deep sadness felt when you lose someone you love very much.',sen:'The family felt enormous grief after the loss of their beloved dog.'},
  {w:'brief',     e:'📝',h:'ie=/ee/',s:'Set 19',clue:'Short and lasting only a very small amount of time.',sen:'The headteacher gave a brief speech before assembly began.'},
  {w:'achieve',   e:'🏅',h:'ie=/ee/',s:'Set 19',clue:'To succeed at something through hard work and effort.',sen:'With practice every day, you can achieve your goals.'},
  {w:'niece',     e:'👧',h:'ie=/ee/',s:'Set 19',clue:'Your brother\'s or sister\'s daughter.',sen:'My niece visited us at the weekend — she is only two years old.'},
  {w:'thief',     e:'🦹',h:'ie=/ee/',s:'Set 19',clue:'A person who secretly steals things that do not belong to them.',sen:'The jewel thief crept silently through the museum at midnight.'},
  {w:'relief',    e:'😌',h:'ie=/ee/',s:'Set 19',clue:'The good feeling you get when something worrying is finally over.',sen:'It was a huge relief when the lost child was found safe and well.'},
  {w:'fierce',    e:'🦁',h:'ie=/ee/',s:'Set 19',clue:'Very strong, aggressive or intense — like a lion\'s roar.',sen:'The fierce storm battered the Scottish coast all weekend.'},
];

const GG: Word[] = [
  {w:'blue',    e:'🔵',h:'ue',s:'Set 13',clue:'The colour of a clear sky on a sunny day.',sen:'The sky turned a deep blue as the clouds cleared away.'},
  {w:'clue',    e:'🔍',h:'ue',s:'Set 13',clue:'A piece of information that helps solve a mystery.',sen:'The detective found one important clue hidden under the floorboards.'},
  {w:'glue',    e:'🧴',h:'ue',s:'Set 13',clue:'A sticky substance used to join things together in craft.',sen:'Use the glue stick to attach your picture to the card.'},
  {w:'true',    e:'✅',h:'ue',s:'Set 13',clue:'Something that is correct and actually happened.',sen:'Is it true that you have a pet rabbit at home?'},
  {w:'value',   e:'💎',h:'ue',s:'Set 13',clue:'How much something is worth — in money or importance.',sen:'Old coins can have great value to a collector.'},
  {w:'flew',    e:'✈️',h:'ew',s:'Set 13',clue:'Past tense of fly — what a bird or plane did through the air.',sen:'The red kite flew gracefully over the Scottish hillside.'},
  {w:'drew',    e:'🎨',h:'ew',s:'Set 13',clue:'Past tense of draw — made a picture with a pencil.',sen:'She drew a detailed map of the Glasgow Subway for her project.'},
  {w:'new',     e:'✨',h:'ew',s:'Set 13',clue:'Something that has just been made or bought — not old.',sen:'Everyone admired her new school shoes on the first day back.'},
  {w:'chew',    e:'🍬',h:'ew',s:'Set 13',clue:'What you do with your teeth to break up food before swallowing.',sen:'Always chew your food properly before swallowing it.'},
  {w:'stew',    e:'🍲',h:'ew',s:'Set 13',clue:'A warm dish of meat or vegetables cooked slowly in liquid.',sen:'Gran made a thick vegetable stew that warmed everyone up.'},
  {w:'blew',    e:'💨',h:'ew',s:'Set 13',clue:'Past tense of blow — what the wind did to the leaves.',sen:'The gust of wind blew her hat right off her head.'},
  {w:'grew',    e:'🌱',h:'ew',s:'Set 13',clue:'Past tense of grow — got bigger over time.',sen:'The sunflower grew taller than the fence by the end of summer.'},
  {w:'cloud',   e:'☁️',h:'ou',s:'Set 14',clue:'A fluffy white or grey shape in the sky made of water droplets.',sen:'A dark cloud covered the sun just as we started our picnic.'},
  {w:'shout',   e:'📣',h:'ou',s:'Set 14',clue:'To speak very loudly — the opposite of whispering.',sen:'Please do not shout in the corridor — use your indoor voice.'},
  {w:'found',   e:'🔎',h:'ou',s:'Set 14',clue:'Past tense of find — discovered something that was lost.',sen:'She found her missing pencil case at the bottom of her bag.'},
  {w:'ground',  e:'🌱',h:'ou',s:'Set 14',clue:'The surface of the earth — what you stand on outside.',sen:'The ground was frozen solid after the overnight frost.'},
  {w:'sound',   e:'🔊',h:'ou',s:'Set 14',clue:'Something your ears detect — like music or a bang.',sen:'I heard a strange sound coming from outside the classroom door.'},
  {w:'round',   e:'⭕',h:'ou',s:'Set 14',clue:'Shaped like a circle — no corners or sharp edges.',sen:'A coin is round — it has no corners at all.'},
  {w:'crown',   e:'👑',h:'ow',s:'Set 14',clue:'A circular decoration worn on a monarch\'s head.',sen:'The crown was decorated with rubies, sapphires and diamonds.'},
  {w:'brown',   e:'🟫',h:'ow',s:'Set 14',clue:'The colour of chocolate, soil and tree trunks.',sen:'The deer had soft brown fur and bright curious eyes.'},
  {w:'flower',  e:'🌸',h:'ow',s:'Set 14',clue:'The colourful bloom on a plant — bees love collecting its nectar.',sen:'She picked a bright yellow flower from the garden for her teacher.'},
  {w:'tower',   e:'🗼',h:'ow',s:'Set 14',clue:'A very tall, narrow structure.',sen:'The old castle tower could be seen for miles across the valley.'},
  {w:'power',   e:'⚡',h:'ow',s:'Set 14',clue:'Energy or electricity — the ability to make things work.',sen:'The storm knocked out the power and the whole street went dark.'},
  {w:'town',    e:'🏙️',h:'ow',s:'Set 14',clue:'A place with homes and shops — bigger than a village.',sen:'Livingston is a town in West Lothian, not far from Edinburgh.'},
  {w:'knock',   e:'🚪',h:'silent k',s:'Set 15',clue:'To tap on a door with your knuckles to announce yourself.',sen:'Always knock before entering the headteacher\'s office.'},
  {w:'knife',   e:'🔪',h:'silent k',s:'Set 15',clue:'A sharp tool with a handle used in the kitchen for cutting.',sen:'The chef used a sharp knife to chop the vegetables finely.'},
  {w:'know',    e:'🙋',h:'silent k',s:'Set 15',clue:'To be sure of a fact or have information in your memory.',sen:'Do you know the answer to number five? Put up your hand.'},
  {w:'knee',    e:'🦵',h:'silent k',s:'Set 15',clue:'The joint in the middle of your leg that bends when you walk.',sen:'She scraped her knee when she tripped on the playground.'},
  {w:'lamb',    e:'🐑',h:'silent b',s:'Set 15',clue:'A baby sheep — often born in spring on Scottish farms.',sen:'The tiny lamb wobbled on its legs just minutes after being born.'},
  {w:'climb',   e:'🧗',h:'silent b',s:'Set 15',clue:'To go upward using your hands and feet.',sen:'We had to climb a very steep hill before we could see the loch.'},
  {w:'write',   e:'✍️',h:'silent w',s:'Set 15',clue:'To use a pen or pencil to put words on paper.',sen:'Please write the date and learning intention at the top of the page.'},
  {w:'wrap',    e:'🎁',h:'silent w',s:'Set 15',clue:'To cover something all over — like a birthday present.',sen:'Can you help me wrap this present before the party starts?'},
  {w:'wrong',   e:'❌',h:'silent w',s:'Set 15',clue:'Not correct — the opposite of right.',sen:'I got that one wrong so I checked my working and tried again.'},
  {w:'catch',   e:'⚾',h:'tch',s:'Set 16',clue:'To grab something flying through the air with your hands.',sen:'Stand ready and try to catch the ball before it hits the ground.'},
  {w:'match',   e:'⚽',h:'tch',s:'Set 16',clue:'A game between two teams — or two identical things.',sen:'We won the football match three goals to one on Saturday.'},
  {w:'watch',   e:'⌚',h:'tch',s:'Set 16',clue:'A small clock worn on your wrist, or to look at something carefully.',sen:'His gran gave him a silver watch for his birthday.'},
  {w:'fetch',   e:'🐕',h:'tch',s:'Set 16',clue:'To go and get something and bring it back.',sen:'Throw the ball and the dog will fetch it and drop it at your feet.'},
  {w:'witch',   e:'🧙',h:'tch',s:'Set 16',clue:'A magical character in stories who casts spells.',sen:'The witch in the fairy tale turned the prince into a frog.'},
  {w:'stretch', e:'🤸',h:'tch',s:'Set 16',clue:'To extend or lengthen — like pulling something bigger.',sen:'Always stretch your muscles before you start running.'},
  {w:'switch',  e:'💡',h:'tch',s:'Set 16',clue:'A small button on a wall used to turn lights on and off.',sen:'Turn off the light switch when you leave the room.'},
  {w:'sketch',  e:'✏️',h:'tch',s:'Set 16',clue:'A quick, rough drawing made in pencil.',sen:'The artist made a pencil sketch before starting the oil painting.'},
  {w:'wren',    e:'🐦',h:'wr',s:'Set 17',clue:'One of the tiniest birds in Britain — brown with a short upright tail.',sen:'A little wren was singing loudly from the hedge in our garden.'},
  {w:'wrist',   e:'💪',h:'wr',s:'Set 17',clue:'The joint that connects your hand to your arm.',sen:'She wore a colourful friendship bracelet around her wrist.'},
  {w:'wreck',   e:'💥',h:'wr',s:'Set 17',clue:'Something completely destroyed — or a sunken ship on the sea floor.',sen:'Divers explored the ancient wreck lying at the bottom of the loch.'},
  {w:'head',    e:'🗣️',h:'ea=/e/',s:'Set 18',clue:'The top part of your body — where your brain, eyes and ears are.',sen:'She put her head down and focused quietly on finishing her work.'},
  {w:'bread',   e:'🍞',h:'ea=/e/',s:'Set 18',clue:'A baked food made from flour and water — used to make toast.',sen:'The smell of freshly baked bread filled the whole kitchen.'},
  {w:'feather', e:'🪶',h:'ea=/e/',s:'Set 18',clue:'One of the light, soft things that covers a bird\'s body.',sen:'She found a beautiful peacock feather on her walk through the park.'},
  {w:'weather', e:'🌤️',h:'ea=/e/',s:'Set 18',clue:'What it is like outside — sun, rain, wind or snow.',sen:'Scottish weather can change from sunshine to rain within minutes.'},
  {w:'heavy',   e:'🏋️',h:'ea=/e/',s:'Set 18',clue:'Weighing a lot — difficult to lift or carry.',sen:'The bag of books was so heavy she could barely lift it.'},
  {w:'ready',   e:'🎒',h:'ea=/e/',s:'Set 18',clue:'Prepared and able to begin — not still waiting.',sen:'Are you ready to start? Pens down and eyes on the board, please.'},
  {w:'spread',  e:'🧈',h:'ea=/e/',s:'Set 18',clue:'To cover a surface with something — like butter on toast.',sen:'He used a knife to spread peanut butter all the way to the edges.'},
  {w:'breath',  e:'💨',h:'ea=/e/',s:'Set 18',clue:'The air that moves in and out of your lungs when you breathe.',sen:'Take a deep breath before you begin your presentation.'},
  {w:'water',   e:'💧',h:'wa',s:'Set 19',clue:'A clear liquid we drink — it falls from clouds as rain.',sen:'Remember to drink plenty of water throughout the school day.'},
  {w:'want',    e:'🙏',h:'wa',s:'Set 19',clue:'To wish for something or hope to have it.',sen:'I want to learn how to play the guitar when I am older.'},
  {w:'wash',    e:'🧼',h:'wa',s:'Set 19',clue:'To clean something using water and soap.',sen:'Always wash your hands with soap before eating your lunch.'},
  {w:'wasp',    e:'🐝',h:'wa',s:'Set 19',clue:'A yellow and black flying insect that can sting — not a bee.',sen:'A wasp flew in through the window and landed on my sandwich.'},
  {w:'wander',  e:'🚶',h:'wa',s:'Set 19',clue:'To walk slowly with no fixed destination — just exploring.',sen:'On sunny days I love to wander through the park looking at nature.'},
  {w:'wallet',  e:'👛',h:'wa',s:'Set 19',clue:'A small flat case that holds your money and bank cards.',sen:'He left his wallet on the bus and had to call lost property.'},
];

const MM: Word[] = [...SS,
  {w:'constitution', e:'📜',h:'ti=/sh/',s:'Set 14',clue:'The most important written laws that run a whole country.',sen:'The constitution of a country sets out the rights of all its citizens.'},
  {w:'information',  e:'📋',h:'ti=/sh/',s:'Set 14',clue:'Facts and knowledge about a topic found through research.',sen:'The leaflet contained useful information about recycling at home.'},
  {w:'comprehension',e:'📖',h:'si=/sh/',s:'Set 15',clue:'Understanding what you have read — a common classroom task.',sen:'We completed a reading comprehension about the Glasgow Subway.'},
  {w:'conclusion',   e:'🎯',h:'si=/zh/',s:'Set 15',clue:'The final decision you reach at the end of an investigation.',sen:'At the end of the experiment, we wrote up our conclusion in our jotters.'},
  {w:'neighbourhood',e:'🏘️',h:'eigh=/ai/',s:'Set 16',clue:'The streets and area around where you live — your local community.',sen:'We drew a map of our neighbourhood showing all the local landmarks.'},
  {w:'overweight',   e:'⚖️',h:'eigh=/ai/',s:'Set 16',clue:'Too heavy — weighing more than the expected amount.',sen:'The suitcase was overweight at the airport so we removed some clothes.'},
  {w:'discovery',    e:'🔭',h:'o=/u/',s:'Set 17',clue:'Finding out something new that was not known before.',sen:'The discovery of penicillin by Alexander Fleming saved millions of lives.'},
  {w:'comfortable',  e:'🛋️',h:'o=/u/',s:'Set 17',clue:'Feeling relaxed and at ease — pleasant and without discomfort.',sen:'The reading corner is the most comfortable spot in our classroom.'},
  {w:'manufacture',  e:'🏭',h:'ture=/chə/',s:'Set 18',clue:'To make or produce goods in a factory using machines.',sen:'The factory will manufacture one thousand cars each day.'},
  {w:'achievement',  e:'🏆',h:'ie=/ee/',s:'Set 19',clue:'Something impressive you managed to do through hard work.',sen:'Passing your spelling test is a real achievement to be proud of.'},
  {w:'mischief',     e:'😈',h:'ie=/ee/',s:'Set 19',clue:'Playful naughty behaviour that causes minor trouble.',sen:'The twins were always getting into mischief behind the teacher\'s back.'},
];

const ALL_MAP = new Map([...SS,...MM,...GG].map(x=>[x.w,x]));
const ALL: Word[] = Array.from(ALL_MAP.values());

const WORD_SETS: Record<string, Word[]> = { ss: SS, mm: MM, gg: GG, all: ALL };

const GROUP_SETS: Record<string, string[]> = {
  ss: ['Set 14','Set 15','Set 16','Set 17','Set 18','Set 19'],
  mm: ['Set 14','Set 15','Set 16','Set 17','Set 18','Set 19'],
  gg: ['Set 13','Set 14','Set 15','Set 16','Set 17','Set 18','Set 19'],
};

const CLASS_NAMES = ['Michael','Mark','Erin','Leo','Leah','Aurora','Radin','Aizah','Olivia','Jayden','Abbie','Mia','Harper','Cila','Minniegh','Emeli','Ryan','Rocco','Jay','Jessica','Muhannad','Mehmet','Marley','Brielle','Zayan','Joey','Libby','Liana'];

// ─── WHEEL CONFIG ─────────────────────────────────────────────────────────────
const SEGS = 12;
const SEG_LABELS = [1,2,3,4,5,2,3,1,4,5,'BANKRUPT','FREE SPIN'];
const SEG_COLORS = ['#e74c3c','#e67e22','#f1c40f','#2ecc71','#3498db','#9b59b6','#1abc9c','#e91e63','#ff5722','#00bcd4','#c0392b','#FFD700'];
const SA = (2*Math.PI)/SEGS;

// ─── HELPERS ──────────────────────────────────────────────────────────────────
function shuffle<T>(arr: T[]): T[] { return [...arr].sort(()=>Math.random()-0.5); }

function playTone(freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.12) {
  try {
    const ac = new (window.AudioContext||((window as any).webkitAudioContext))();
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.connect(gain); gain.connect(ac.destination);
    osc.type = type; osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.start(); osc.stop(ac.currentTime + dur);
  } catch {}
}

function playSuccess() {
  [523, 659, 784, 988, 1047].forEach((f,i) => setTimeout(()=>playTone(f, 0.4, 'sine', 0.15), i*70));
}
function playBuzz() {
  playTone(175, 0.5, 'sawtooth', 0.18);
  setTimeout(()=>playTone(140, 0.4, 'sawtooth', 0.14), 220);
}
function playChord() {
  [392, 494, 587].forEach((f,i) => setTimeout(()=>playTone(f, 0.5, 'sine', 0.13), i*50));
}

function drawWheel(canvas: HTMLCanvasElement, angle: number) {
  const csz = canvas.width;
  const ctx = canvas.getContext('2d')!;
  const cx = csz/2, cy = csz/2, r = csz/2-4;
  ctx.clearRect(0,0,csz,csz);
  for (let i=0; i<SEGS; i++) {
    const s = angle + i*SA - Math.PI/2;
    const e = s + SA;
    const m = s + SA/2;
    ctx.beginPath(); ctx.moveTo(cx,cy); ctx.arc(cx,cy,r,s,e); ctx.closePath();
    ctx.fillStyle = SEG_COLORS[i]; ctx.fill();
    ctx.strokeStyle = 'rgba(255,215,0,0.55)'; ctx.lineWidth = 2.5; ctx.stroke();
    // sheen
    const g = ctx.createRadialGradient(cx+Math.cos(m)*r*.28, cy+Math.sin(m)*r*.28, 0, cx, cy, r);
    g.addColorStop(0,'rgba(255,255,255,0.22)'); g.addColorStop(1,'rgba(255,255,255,0)');
    ctx.beginPath(); ctx.moveTo(cx,cy); ctx.arc(cx,cy,r,s,e); ctx.closePath();
    ctx.fillStyle=g; ctx.fill();
    // label
    ctx.save(); ctx.translate(cx,cy); ctx.rotate(m);
    ctx.textAlign='right'; ctx.fillStyle='#fff';
    ctx.shadowColor='rgba(0,0,0,0.6)'; ctx.shadowBlur=5;
    const lbl = SEG_LABELS[i];
    if (typeof lbl === 'number') {
      ctx.font=`bold ${csz*0.09}px Fredoka One,cursive`; ctx.fillText(String(lbl), r*0.82, csz*0.034);
      ctx.font=`bold ${csz*0.038}px Nunito,sans-serif`; ctx.fillText('pts', r*0.82, csz*0.075);
    } else if (lbl === 'BANKRUPT') {
      ctx.font=`bold ${csz*0.055}px Fredoka One,cursive`; ctx.fillText('💀', r*0.52, csz*0.024);
      ctx.font=`bold ${csz*0.038}px Fredoka One,cursive`; ctx.fillText('BANKRUPT', r*0.82, csz*0.068);
    } else {
      ctx.font=`bold ${csz*0.043}px Fredoka One,cursive`; ctx.fillText('🎫 FREE', r*0.82, csz*0.026);
      ctx.font=`bold ${csz*0.038}px Fredoka One,cursive`; ctx.fillText('SPIN', r*0.82, csz*0.068);
    }
    ctx.restore();
  }
}

function easeOut(t: number): number { return 1 - Math.pow(1-t, 4); }

function redactSen(sen: string, word: string): string {
  return sen.replace(new RegExp('\\b' + word.replace(/[-\/\\^$*+?.()|[\]{}]/g,'\\$&') + '\\b', 'gi'), '____');
}

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
export default function SpellingWheel() {
  const { schoolName, classYear } = useHubSettings();
  const ff = "'Fredoka One',cursive";

  // Game state
  const [phase, setPhase] = useState<'group'|'idle'|'active'>('group');
  const [group, setGroup] = useState<string>('ss');
  const [teamMode, setTeamMode] = useState(false);
  const [teamNames, setTeamNames] = useState(['Team 1','Team 2']);
  const [teamScores, setTeamScores] = useState([0,0]);
  const [words, setWords] = useState<Word[]>([]);
  const [wi, setWi] = useState(0);
  const [curWord, setCurWord] = useState<Word|null>(null);
  const [basePot, setBasePot] = useState(0);
  const [pot, setPot] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [wheelAngle, setWheelAngle] = useState(0);
  const [landedSeg, setLandedSeg] = useState<number|null>(null);
  const [pendingGroup, setPendingGroup] = useState<string|null>(null);
  const [selectedSets, setSelectedSets] = useState<string[]>([]);
  const [streak, setStreak] = useState(0);
  const [timeMode, setTimeMode] = useState(false);
  const [timeLimit, setTimeLimit] = useState(30);
  const [timeLeft, setTimeLeft] = useState<number|null>(null);

  // Clues
  const [hintedIdxs, setHintedIdxs] = useState<Set<number>>(new Set([0]));
  const [senUnlocked, setSenUnlocked] = useState(false);
  const [picUnlocked, setPicUnlocked] = useState(false);

  // Settings
  const [penalty, setPenalty] = useState(true);
  const [clueToggles, setClueToggles] = useState({ sentence: true, picture: true, letter: true, reveal: true });

  // Input
  const [typed, setTyped] = useState('');
  const [tiles, setTiles] = useState<string[]>([]);
  const [flash, setFlash] = useState<null|'ok'|'bad'>(null);
  const [revealed, setRevealed] = useState(false);

  // Overlays
  const [showNames, setShowNames] = useState(false);
  const [nameReeling, setNameReeling] = useState(false);
  const [reelIdx, setReelIdx] = useState(0);
  const [pickedName, setPickedName] = useState('');
  const [showCelebrate, setShowCelebrate] = useState(false);
  const [celebData, setCelebData] = useState<{word:string;pts:number;team:string;clues:number}>({word:'',pts:0,team:'',clues:0});
  const [showDrawer, setShowDrawer] = useState(false);
  const [hist, setHist] = useState<{w:string;result:'ok'|'bad'|'skip'}[]>([]);

  // Bankrupt / Free Spin overlay
  const [specialOverlay, setSpecialOverlay] = useState<null|'bankrupt'|'freespin'>(null);

  // Confetti
  const [confetti, setConfetti] = useState<{id:number;x:number;color:string;size:number;delay:number}[]>([]);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const animRef = useRef<number>(0);
  const angleRef = useRef(0);
  const cfIdRef = useRef(0);
  const nameQueueRef = useRef<string[]>([]);
  const timerRef = useRef<NodeJS.Timeout|null>(null);

  // ── CANVAS INIT ─────────────────────────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement!;
    const sz = Math.min(parent.clientWidth, parent.clientHeight);
    canvas.width = sz; canvas.height = sz;
    drawWheel(canvas, angleRef.current);
  }, [phase]);

  useEffect(() => {
    const handle = () => {
      const canvas = canvasRef.current; if (!canvas) return;
      const parent = canvas.parentElement!;
      const sz = Math.min(parent.clientWidth, parent.clientHeight);
      canvas.width = sz; canvas.height = sz;
      drawWheel(canvas, angleRef.current);
    };
    window.addEventListener('resize', handle);
    return () => window.removeEventListener('resize', handle);
  }, []);

  // ── KEYBOARD ────────────────────────────────────────────────────────────────
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.code === 'Space' && phase === 'idle' && !spinning) { e.preventDefault(); handleSpin(); }
      if (e.code === 'Enter' && curWord && !spinning) submitAnswer();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [phase, spinning, curWord, typed]);

  // Focus input when word appears
  useEffect(() => { if (curWord && inputRef.current) setTimeout(() => inputRef.current?.focus(), 80); }, [curWord]);

  // ── TIMER ───────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    if (!timeMode || phase !== 'active' || !curWord || specialOverlay || showCelebrate) {
      setTimeLeft(null); return;
    }
    setTimeLeft(timeLimit);
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev === null) return null;
        if (prev <= 1) {
          clearInterval(timerRef.current!); timerRef.current = null;
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => { if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; } };
  }, [timeMode, phase, curWord, specialOverlay, showCelebrate]);

  // Auto-fail when timer hits 0
  useEffect(() => {
    if (timeLeft === 0 && phase === 'active' && curWord) {
      setFlash('bad'); playBuzz(); addHist(curWord.w, 'skip');
      setStreak(0);
      setTimeout(() => { setFlash(null); setPhase('idle'); setCurWord(null); setTimeLeft(null); }, 2000);
    }
  }, [timeLeft]);

  // ── GAME SETUP ──────────────────────────────────────────────────────────────
  function startGame(g: string, sets?: string[]) {
    const base = WORD_SETS[g];
    const filtered = sets && sets.length ? base.filter(w => sets.includes(w.s)) : base;
    const ws = shuffle([...filtered]);
    setGroup(g); setWords(ws); setWi(0); setHist([]);
    setTeamScores([0,0]); setCurWord(null); setPhase('idle');
    setLandedSeg(null); setFlash(null); setTyped('');
    setStreak(0); setPendingGroup(null); setSelectedSets([]);
    setTimeout(() => {
      const canvas = canvasRef.current; if (!canvas) return;
      const parent = canvas.parentElement!;
      const sz = Math.min(parent.clientWidth, parent.clientHeight);
      canvas.width = sz; canvas.height = sz;
      drawWheel(canvas, angleRef.current);
    }, 100);
  }

  // ── SPIN ────────────────────────────────────────────────────────────────────
  function handleSpin() {
    if (spinning || phase !== 'idle') return;
    setSpinning(true); setCurWord(null); setFlash(null); setTyped('');
    setLandedSeg(null); setSenUnlocked(false); setPicUnlocked(false);
    setHintedIdxs(new Set([0]));
    const totalR = Math.PI*2*(6+Math.random()*5);
    const startAngle = angleRef.current;
    const dur = 4200 + Math.random()*1600;
    const t0 = performance.now();
    let lastSeg = -1;

    const frame = (now: number) => {
      const elapsed = now-t0, p = Math.min(elapsed/dur, 1), ea = easeOut(p);
      const a = startAngle + ea*totalR;
      angleRef.current = a;
      if (canvasRef.current) drawWheel(canvasRef.current, a);
      const n = ((a%(Math.PI*2))+(Math.PI*2))%(Math.PI*2);
      const seg = Math.floor((n/(Math.PI*2))*SEGS)%SEGS;
      if (seg !== lastSeg) { lastSeg = seg; playTone(400+Math.random()*400, 0.08, 'sine', 0.08); }
      if (p < 1) { animRef.current = requestAnimationFrame(frame); return; }
      // Land
      setSpinning(false);
      const n2 = ((a%(Math.PI*2))+(Math.PI*2))%(Math.PI*2);
      const landed = Math.floor(((Math.PI*2-n2+Math.PI*2)%(Math.PI*2))/SA)%SEGS;
      setLandedSeg(landed);
      const lbl = SEG_LABELS[landed];
      if (lbl === 'BANKRUPT') {
        setSpecialOverlay('bankrupt');
        if (teamMode) setTeamScores(prev => { const n=[...prev]; n[0]=0; n[1]=0; return n; });
        playBuzz();
        setTimeout(() => { setSpecialOverlay(null); }, 2200);
      } else if (lbl === 'FREE SPIN') {
        setSpecialOverlay('freespin');
        playChord();
        setTimeout(() => { setSpecialOverlay(null); showWordCard(landed); }, 1800);
      } else {
        showWordCard(landed);
      }
    };
    animRef.current = requestAnimationFrame(frame);
  }

  function showWordCard(seg: number) {
    let pool = words; let idx = wi;
    if (idx >= pool.length) { pool = shuffle([...WORD_SETS[group]]); setWords(pool); idx = 0; }
    const word = pool[idx];
    setWords(pool); setWi(idx+1);
    setBasePot(SEG_LABELS[seg] as number);
    setPot(SEG_LABELS[seg] as number);
    setCurWord(word);
    setHintedIdxs(new Set([0]));
    setSenUnlocked(false); setPicUnlocked(false);
    setTyped(''); setFlash(null); setRevealed(false);
    setTiles(Array(word.w.length).fill(''));
    setPhase('active');
  }

  // ── TYPING ──────────────────────────────────────────────────────────────────
  function onType(val: string) {
    const v = val.toLowerCase().replace(/[^a-z]/g,'');
    setTyped(v);
    if (!curWord) return;
    const t = Array(curWord.w.length).fill('');
    for (let i=0; i<Math.min(v.length, curWord.w.length); i++) t[i] = v[i];
    setTiles(t);
  }

  function submitAnswer(teamIdx?: number) {
    if (!curWord) return;
    const correct = typed.toLowerCase().trim() === curWord.w.toLowerCase();
    if (correct) {
      setFlash('ok');
      setStreak(s => {
        const next = s + 1;
        if (next >= 5) {
          setTimeout(() => { [1200,1500].forEach((f,i) => setTimeout(()=>playTone(f,0.35,'sine',0.12), i*80)); }, 350);
        }
        return next;
      });
      playSuccess();
      addHist(curWord.w, 'ok');
      // Celebration
      const pts = pot;
      const tm = teamMode ? (teamIdx !== undefined ? teamNames[teamIdx] : teamNames[0]) : '';
      if (teamMode && teamIdx !== undefined) {
        setTeamScores(prev => { const n=[...prev]; n[teamIdx]+=pts; return n; });
      }
      spawnConfetti();
      setCelebData({word:curWord.w, pts, team:tm, clues: (senUnlocked?1:0)+(picUnlocked?1:0)});
      setTimeout(() => setShowCelebrate(true), 400);
    } else {
      setFlash('bad');
      setStreak(0);
      playBuzz();
      addHist(curWord.w, 'bad');
      setTimeout(() => { setFlash(null); setPhase('idle'); setCurWord(null); }, 2000);
    }
  }

  function skipWord() {
    if (!curWord) return;
    addHist(curWord.w, 'skip');
    setStreak(0);
    setFlash(null); setCurWord(null); setPhase('idle'); setTyped('');
  }

  function addHist(w: string, result: 'ok'|'bad'|'skip') {
    setHist(prev => [{w,result},...prev].slice(0,12));
  }

  // ── CLUES ───────────────────────────────────────────────────────────────────
  function useClue(type: 'sentence'|'picture'|'letter'|'reveal') {
    if (!curWord) return;
    const pen = penalty && pot > 0;
    if (type==='sentence' && clueToggles.sentence && !senUnlocked) {
      if (pen) setPot(p => Math.max(0,p-1));
      setSenUnlocked(true);
    }
    if (type==='picture' && clueToggles.picture && !picUnlocked) {
      if (pen) setPot(p => Math.max(0,p-1));
      setPicUnlocked(true);
    }
    if (type==='letter' && clueToggles.letter) {
      const w = curWord.w;
      for (let i=1; i<w.length; i++) {
        if (!hintedIdxs.has(i)) {
          if (pen) setPot(p => Math.max(0,p-1));
          setHintedIdxs(prev => new Set([...Array.from(prev), i])); break;
        }
      }
    }
    if (type==='reveal' && clueToggles.reveal) {
      setPot(0);
      setHintedIdxs(new Set(Array.from({length:curWord.w.length},(_,i)=>i)));
      setRevealed(true);
    }
  }

  // ── CONFETTI ─────────────────────────────────────────────────────────────────
  function spawnConfetti() {
    const items = Array.from({length:80},(_,i)=>({
      id: cfIdRef.current++,
      x: Math.random()*100,
      color: ['#FFD700','#FF6B35','#FF1493','#00E5FF','#7c3aed','#22c55e','#f97316','#ec4899'][i%8],
      size: 8+Math.random()*10,
      delay: Math.random()*0.6,
    }));
    setConfetti(items);
    setTimeout(()=>setConfetti([]),4000);
  }

  // ── NAME PICKER ─────────────────────────────────────────────────────────────
  const reelRef = useRef<NodeJS.Timeout|null>(null);

  function fisherYates(arr: string[]): string[] {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function resetNameRound() {
    nameQueueRef.current = fisherYates(CLASS_NAMES);
  }

  function spinNames() {
    if (nameQueueRef.current.length === 0) resetNameRound();
    setNameReeling(true); setPickedName('');
    const total = 30 + Math.floor(Math.random()*20);
    let count = 0;
    const tick = () => {
      setReelIdx(Math.floor(Math.random()*CLASS_NAMES.length));
      count++;
      const delay = count<total*0.6 ? 80 : count<total*0.85 ? 140 : 220;
      if (count < total) { reelRef.current = setTimeout(tick, delay); }
      else {
        if (nameQueueRef.current.length === 0) resetNameRound();
        const chosen = nameQueueRef.current.pop()!;
        const finalIdx = CLASS_NAMES.indexOf(chosen);
        setReelIdx(finalIdx >= 0 ? finalIdx : 0);
        setPickedName(chosen);
        setNameReeling(false); playChord();
      }
    };
    tick();
  }

  // ── CELEBRATE CLOSE ─────────────────────────────────────────────────────────
  function closeCelebrate() {
    setShowCelebrate(false); setPhase('idle'); setCurWord(null);
    setTyped(''); setFlash(null);
  }

  // ── RESET ───────────────────────────────────────────────────────────────────
  function resetAll() {
    setWords(shuffle([...WORD_SETS[group]])); setWi(0); setHist([]);
    setTeamScores([0,0]); setCurWord(null); setPhase('idle');
    setFlash(null); setTyped('');
  }

  // ── TILE RENDER ─────────────────────────────────────────────────────────────
  function renderTiles() {
    if (!curWord) return null;
    const w = curWord.w;
    return (
      <div style={{ display:'flex', gap:5, flexWrap:'wrap', justifyContent:'center', padding:'4px 0' }}>
        {Array.from(w).map((letter, i) => {
          const isShown = i===0 || hintedIdxs.has(i);
          const isHinted = i!==0 && hintedIdxs.has(i) && !flash;
          const isTyped = !isShown && typed[i] !== undefined;
          const isOk = flash==='ok';
          const isBad = flash==='bad';
          const display = isShown ? letter.toUpperCase() : (isOk||isBad) ? letter.toUpperCase() : (typed[i]||'');
          const bg = isOk ? 'rgba(80,255,120,0.22)' : isBad ? 'rgba(255,80,80,0.22)' : isShown ? 'rgba(255,215,0,0.12)' : isHinted ? 'rgba(100,120,255,0.13)' : isTyped ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.04)';
          const border = isOk ? '#00e676' : isBad ? '#ff5252' : isShown ? '#FFD700' : isHinted ? 'rgba(180,200,255,0.55)' : isTyped ? 'rgba(255,255,255,0.4)' : 'rgba(255,255,255,0.1)';
          const color = isShown ? '#FFD700' : isHinted ? 'rgba(180,200,255,0.9)' : (isOk||isBad) ? '#fff' : 'rgba(255,255,255,0.9)';
          return (
            <div key={i} style={{ width:'clamp(40px,5.5vw,68px)', height:'clamp(50px,7vh,76px)', borderBottom:`5px solid ${border}`, display:'flex', alignItems:'center', justifyContent:'center', fontFamily:ff, fontSize:'clamp(1.4rem,3vw,2.3rem)', color, background:bg, borderRadius:'5px 5px 0 0', transition:'all 0.2s', textTransform:'uppercase' }}>
              {display}
            </div>
          );
        })}
      </div>
    );
  }

  const potClass = pot >= basePot ? '#FFD700' : pot >= 2 ? '#FF8C00' : '#ff4444';
  const potGlow = pot >= basePot ? 'rgba(255,215,0,0.9)' : pot >= 2 ? 'rgba(255,140,0,0.8)' : 'rgba(255,68,68,0.8)';

  const GROUP_INFO: Record<string,{n:string;c:string;d:string}> = {
    ss: { n:'⭐ Super Spellers', c:'#e74c3c', d:'Sets 14–19 · 68 words' },
    mm: { n:'🧠 Masterminds',   c:'#3498db', d:'Sets 14–19 extended · 79 words' },
    gg: { n:'💎 Genius Gems',   c:'#27ae60', d:'Sets 13–19 · 56 words' },
    all:{ n:'🌟 All Words',     c:'#FFD700', d:'Every word combined' },
  };

  const curGroupInfo = GROUP_INFO[group] || GROUP_INFO['ss'];

  // ─── CSS ─────────────────────────────────────────────────────────────────────
  const CSS = `
    @import url('https://fonts.googleapis.com/css2?family=Fredoka+One&family=Nunito:wght@700;900&display=swap');
    * { box-sizing:border-box; margin:0; padding:0; }
    body { overflow:hidden; }
    @keyframes shim { to { background-position:300% center } }
    @keyframes glowPulse { 0%,100%{opacity:.4;filter:blur(14px)} 50%{opacity:.75;filter:blur(22px)} }
    @keyframes twinkle { 0%,100%{opacity:.1;transform:scale(1)} 50%{opacity:.7;transform:scale(1.6)} }
    @keyframes bangIn { 0%{transform:scale(.5);opacity:0} 100%{transform:scale(1);opacity:1} }
    @keyframes bigPop { 0%{transform:scale(0) rotate(-8deg);opacity:0} 100%{transform:scale(1) rotate(0);opacity:1} }
    @keyframes confFall { 0%{transform:translateY(-20px) rotate(0deg);opacity:1} 100%{transform:translateY(110vh) rotate(720deg);opacity:0} }
    @keyframes btnPulse { 0%,100%{box-shadow:0 6px 0 rgba(0,0,0,.4),0 0 20px rgba(255,140,0,.3)} 50%{box-shadow:0 6px 0 rgba(0,0,0,.4),0 0 44px rgba(255,215,0,.6)} }
    @keyframes reelSpin { 0%{transform:translateY(0)} 100%{transform:translateY(-110px)} }
    @keyframes streakPulse { 0%,100%{box-shadow:0 0 8px rgba(255,215,0,.4)} 50%{box-shadow:0 0 22px rgba(255,215,0,.9)} }
    .sw-btn { cursor:pointer; transition:transform .12s, box-shadow .12s; }
    .sw-btn:hover:not(:disabled) { transform:translateY(-2px); }
    .sw-btn:active:not(:disabled) { transform:translateY(2px); }
    .sw-btn:disabled { opacity:.28; cursor:not-allowed; }
    .spin-glow { animation:btnPulse 2s ease-in-out infinite; }
    .w-glow-ring { animation:glowPulse 2.5s ease-in-out infinite; }
    input:focus { outline:none; }
  `;

  return (
    <div style={{ position:'fixed', inset:0, overflow:'hidden', background:'#07001a', color:'#fff', fontFamily:"'Nunito',sans-serif", userSelect:'none', display:'flex', flexDirection:'column' }}>
      <style>{CSS}</style>

      {/* Confetti */}
      {confetti.map(c => (
        <div key={c.id} style={{ position:'fixed', pointerEvents:'none', zIndex:9999, left:`${c.x}%`, top:-20, width:c.size, height:c.size, background:c.color, borderRadius: c.id%3===0?'50%':'2px', animation:`confFall ${2.5+Math.random()}s ${c.delay}s linear forwards` }} />
      ))}

      {/* Background glows */}
      <div style={{ position:'absolute', inset:0, zIndex:0, pointerEvents:'none',
        background:`radial-gradient(ellipse 65% 70% at 10% 50%,rgba(110,0,200,.28) 0%,transparent 65%),
                    radial-gradient(ellipse 55% 60% at 90% 50%,rgba(0,70,210,.22) 0%,transparent 65%),
                    radial-gradient(ellipse 45% 40% at 50% 110%,rgba(210,0,90,.18) 0%,transparent 65%)` }} />

      {/* Star particles */}
      {Array.from({length:25},(_,i)=>(
        <div key={i} style={{ position:'absolute', borderRadius:'50%', pointerEvents:'none', zIndex:1,
          width:`${1.5+Math.random()*2.5}px`, height:`${1.5+Math.random()*2.5}px`,
          left:`${(i*3.97+2.1)%100}%`, top:`${(i*4.13+1.7)%100}%`,
          background:['#FFD700','#FF1493','#00E5FF','#7c3aed','#fff'][i%5],
          animation:`twinkle ${2+((i*1.7)%3)}s ease-in-out infinite`,
          animationDelay:`${(i*0.37)%4}s` }} />
      ))}

      {/* ══ HEADER ══════════════════════════════════════════════════════════════ */}
      <header style={{ position:'relative', zIndex:10, flexShrink:0, background:'linear-gradient(90deg,#110026,#200048,#110026)', borderBottom:'3px solid #FFD700', boxShadow:'0 3px 28px rgba(255,215,0,.35)', padding:'5px 12px', display:'flex', alignItems:'center', justifyContent:'space-between', gap:8 }}>
        <div style={{ display:'flex', alignItems:'center', gap:8, flexShrink:0 }}>
          <Link href="/">
            <button className="sw-btn" data-testid="btn-home" style={{ fontFamily:ff, fontSize:'clamp(.5rem,.9vw,.7rem)', padding:'4px 9px', borderRadius:9, background:'rgba(255,255,255,.1)', border:'1.5px solid rgba(255,255,255,.2)', color:'#fff' }}>← Hub</button>
          </Link>
          <div style={{ fontFamily:ff, fontSize:'clamp(.9rem,1.9vw,1.5rem)', background:'linear-gradient(90deg,#FFD700,#FF6B35,#FF1493,#00E5FF,#FFD700)', backgroundSize:'300%', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent', backgroundClip:'text', animation:'shim 4s linear infinite', whiteSpace:'nowrap' }}>
            🎡 Spelling Wheel of Fortune
          </div>
        </div>

        {/* Team scores */}
        <div style={{ display:'flex', alignItems:'center', gap:10, flex:1, justifyContent:'center' }}>
          {teamMode && (
            <div style={{ display:'flex', gap:10, alignItems:'center' }}>
              {[0,1].map(ti=>(
                <div key={ti} style={{ display:'flex', flexDirection:'column', alignItems:'center', padding:'3px 12px', borderRadius:10, border:`2.5px solid ${ti===0?'#FF6B35':'#00E5FF'}`, background:ti===0?'rgba(255,107,53,.12)':'rgba(0,229,255,.12)', minWidth:80 }}>
                  <div style={{ fontFamily:ff, fontSize:'clamp(.55rem,1vw,.75rem)', opacity:.82 }}>{teamNames[ti]}</div>
                  <div style={{ fontFamily:ff, fontSize:'clamp(1rem,2vw,1.5rem)', color:ti===0?'#FF6B35':'#00E5FF', textShadow:`0 0 10px ${ti===0?'rgba(255,107,53,.6)':'rgba(0,229,255,.6)'}` }}>{teamScores[ti]}</div>
                </div>
              ))}
              <span style={{ fontFamily:ff, opacity:.35, fontSize:'1.1rem' }}>VS</span>
            </div>
          )}
          <div style={{ fontFamily:ff, fontSize:'clamp(.55rem,1vw,.78rem)', padding:'3px 10px', borderRadius:30, border:'2px solid rgba(255,215,0,.4)', background:'rgba(255,255,255,.07)', color:curGroupInfo.c }}>
            {curGroupInfo.n}
          </div>
          {streak >= 2 && (
            <div data-testid="streak-pill" style={{ fontFamily:ff, fontSize:'clamp(.6rem,1.1vw,.82rem)', padding:'3px 11px', borderRadius:30, border:`2px solid #FFD700`, background:'rgba(255,215,0,.18)', color:'#FFD700', animation: streak >= 3 ? 'streakPulse 1.2s ease-in-out infinite' : 'none' }}>
              🔥 {streak}
            </div>
          )}
        </div>

        <div style={{ display:'flex', gap:6, flexShrink:0, alignItems:'center' }}>
          <button className="sw-btn" data-testid="btn-names" onClick={()=>setShowNames(true)} style={{ fontFamily:ff, fontSize:'clamp(.5rem,.95vw,.72rem)', padding:'4px 9px', border:'none', borderRadius:9, background:'linear-gradient(135deg,#e91e63,#9c27b0)', color:'#fff' }}>👤 Names</button>
          <button className="sw-btn" data-testid="btn-settings" onClick={()=>setShowDrawer(true)} style={{ fontFamily:ff, fontSize:'clamp(.5rem,.95vw,.72rem)', padding:'4px 9px', borderRadius:9, background:'rgba(255,255,255,.1)', border:'1.5px solid rgba(255,255,255,.2)', color:'#fff' }}>⚙️ Settings</button>
          <button className="sw-btn" data-testid="btn-group" onClick={()=>setPhase('group')} style={{ fontFamily:ff, fontSize:'clamp(.5rem,.95vw,.72rem)', padding:'4px 9px', border:'none', borderRadius:9, background:'linear-gradient(135deg,#8e44ad,#6c3483)', color:'#fff' }}>🔄 Group</button>
        </div>
      </header>

      {/* ══ MAIN AREA ════════════════════════════════════════════════════════════ */}
      <div style={{ position:'relative', zIndex:2, flex:1, minHeight:0, display:'grid', gridTemplateColumns:'1fr min(44vh,420px)', gap:0, padding:'8px 10px 10px', alignItems:'stretch', overflow:'hidden' }}>

        {/* ── LEFT: WORD CARD ────────────────────────────────────────────────── */}
        <div style={{ display:'flex', flexDirection:'column', paddingRight:12, height:'100%', minWidth:0 }}>
          <div style={{ flex:1, minHeight:0, background:'linear-gradient(145deg,rgba(20,6,48,.97),rgba(40,14,72,.97))', border:'2.5px solid rgba(255,215,0,.3)', borderRadius:20, padding:'16px 20px', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'flex-start', gap:10, boxShadow:'0 0 40px rgba(80,0,180,.3)', overflowY:'auto', overflowX:'hidden', position:'relative' }}>
            <div style={{ position:'absolute', top:0, left:0, right:0, height:'33%', background:'linear-gradient(180deg,rgba(255,255,255,.05) 0%,transparent 100%)', pointerEvents:'none', borderRadius:'18px 18px 0 0' }} />

            {!curWord && phase==='idle' && (
              <div style={{ fontFamily:ff, fontSize:'clamp(2rem,5vw,4rem)', color:'rgba(255,255,255,.2)', textAlign:'center', lineHeight:1.7, padding:'40px 0' }}>
                🎡<br/>Spin the wheel<br/>to reveal your word!
              </div>
            )}

            {curWord && (
              <>
                {/* Points display */}
                <div style={{ display:'flex', alignItems:'center', gap:16, width:'100%', background:'rgba(255,215,0,.06)', border:'1.5px solid rgba(255,215,0,.2)', borderRadius:14, padding:'10px 20px', flexShrink:0 }}>
                  <div style={{ display:'flex', flexDirection:'column', alignItems:'center' }}>
                    <div style={{ fontFamily:ff, fontSize:'clamp(3.5rem,7vw,6rem)', lineHeight:1, color:potClass, textShadow:`0 0 28px ${potGlow}`, transition:'color .3s' }}>{pot}</div>
                    <div style={{ fontSize:'.65rem', fontWeight:900, letterSpacing:2, textTransform:'uppercase', color:'rgba(255,255,255,.38)' }}>Points Available</div>
                  </div>
                  <div style={{ fontSize:'clamp(1.4rem,3vw,2.5rem)', letterSpacing:5, transition:'all .3s' }}>{'⭐'.repeat(Math.max(0,pot))}</div>
                </div>

                {/* Picture / emoji */}
                {picUnlocked && (
                  <motion.div initial={{opacity:0,scale:0.8}} animate={{opacity:1,scale:1}} style={{ fontSize:'5rem', lineHeight:1, textAlign:'center' }}>
                    {curWord.e}
                  </motion.div>
                )}

                {/* Clue ladder */}
                <div style={{ display:'flex', width:'100%', flexDirection:'column', gap:5 }}>
                  <div style={{ background:'rgba(255,215,0,.09)', border:'1.5px solid rgba(255,215,0,.38)', borderRadius:14, padding:'10px 16px', fontSize:'clamp(.95rem,1.9vw,1.3rem)', fontWeight:700, lineHeight:1.4 }}>
                    <span style={{ fontSize:'.65rem', fontWeight:900, letterSpacing:1.5, textTransform:'uppercase', display:'block', marginBottom:4, color:'#FFD700' }}>🔎 Riddle Clue — always free</span>
                    {curWord.clue}
                  </div>
                  <div style={{ background:senUnlocked?'rgba(255,215,0,.08)':'rgba(255,255,255,.03)', border:`1.5px solid ${senUnlocked?'rgba(255,215,0,.38)':'rgba(255,255,255,.06)'}`, borderRadius:14, padding:'10px 16px', fontSize:'clamp(.95rem,1.9vw,1.3rem)', fontWeight:700, lineHeight:1.4, color:senUnlocked?'rgba(255,255,255,.94)':'rgba(255,255,255,.22)', fontStyle:senUnlocked?'italic':'normal', transition:'.3s' }}>
                    <span style={{ fontSize:'.65rem', fontWeight:900, letterSpacing:1.5, textTransform:'uppercase', display:'block', marginBottom:4, color:senUnlocked?'#FFD700':'rgba(255,255,255,.22)' }}>📖 Example Sentence {penalty&&!senUnlocked?' — costs 1pt':senUnlocked?'':' — free'}</span>
                    {senUnlocked ? redactSen(curWord.sen, curWord.w) : '— unlock with button below —'}
                  </div>
                </div>

                {/* Phonics badge */}
                <div style={{ background:'linear-gradient(135deg,rgba(255,215,0,.14),rgba(255,165,0,.08))', border:'1.5px solid rgba(255,215,0,.5)', borderRadius:30, padding:'6px 18px', fontSize:'clamp(.85rem,1.7vw,1.15rem)', fontWeight:900, color:'#FFD700', letterSpacing:1, textAlign:'center', flexShrink:0 }}>
                  {curWord.s} · Pattern: {curWord.h}
                </div>

                {/* Letter tiles */}
                {renderTiles()}

                {/* Timer bar */}
                {timeMode && timeLeft !== null && phase === 'active' && !flash && (
                  <div style={{ width:'100%', position:'relative', height:28, borderRadius:12, overflow:'hidden', background:'rgba(255,255,255,.08)', border:'1.5px solid rgba(255,255,255,.12)', flexShrink:0 }}>
                    <div style={{
                      position:'absolute', top:0, left:0, bottom:0,
                      width:`${(timeLeft/timeLimit)*100}%`,
                      background: timeLeft / timeLimit > 0.5 ? '#27ae60' : timeLeft / timeLimit > 0.25 ? '#e67e22' : '#e74c3c',
                      borderRadius:12, transition:'width 1s linear, background .5s'
                    }} />
                    <div style={{ position:'absolute', inset:0, display:'flex', alignItems:'center', justifyContent:'center', fontFamily:ff, fontSize:'.85rem', color:'#fff', fontWeight:900, textShadow:'0 1px 3px rgba(0,0,0,.7)' }}>
                      {timeLeft}s
                    </div>
                  </div>
                )}

                {/* Result flash */}
                <AnimatePresence>
                  {flash && (
                    <motion.div initial={{scale:.5,opacity:0}} animate={{scale:1,opacity:1}} exit={{opacity:0}} style={{ width:'100%', padding:'12px 16px', borderRadius:16, textAlign:'center', fontFamily:ff, fontSize:'clamp(1.1rem,2.3vw,1.7rem)', background:flash==='ok'?'linear-gradient(135deg,#27ae60,#1a7a42)':'linear-gradient(135deg,#c0392b,#922b21)', boxShadow:flash==='ok'?'0 0 22px rgba(39,174,96,.5)':'0 0 22px rgba(192,57,43,.5)' }}>
                      {flash==='ok' ? `✅ Correct!` : `❌ The word was: ${curWord.w.toUpperCase()}`}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Clue buttons */}
                {!flash && (
                  <div style={{ display:'flex', gap:7, flexWrap:'wrap', justifyContent:'center', width:'100%' }}>
                    {clueToggles.sentence && !senUnlocked && <button className="sw-btn" onClick={()=>useClue('sentence')} style={{ fontFamily:ff, fontSize:'clamp(.85rem,1.6vw,1.1rem)', padding:'9px 14px', border:'none', borderRadius:10, color:'#fff', background:'linear-gradient(135deg,#16a085,#1abc9c)', boxShadow:'0 3px 0 rgba(0,0,0,.4)' }}>📖 Sentence {penalty&&<span style={{fontSize:'.6rem',opacity:.75}}> (-1pt)</span>}</button>}
                    {clueToggles.picture && !picUnlocked && <button className="sw-btn" onClick={()=>useClue('picture')} style={{ fontFamily:ff, fontSize:'clamp(.85rem,1.6vw,1.1rem)', padding:'9px 14px', border:'none', borderRadius:10, color:'#fff', background:'linear-gradient(135deg,#8e44ad,#9b59b6)', boxShadow:'0 3px 0 rgba(0,0,0,.4)' }}>🖼️ Picture {penalty&&<span style={{fontSize:'.6rem',opacity:.75}}> (-1pt)</span>}</button>}
                    {clueToggles.letter && hintedIdxs.size<(curWord?.w.length||1) && <button className="sw-btn" onClick={()=>useClue('letter')} style={{ fontFamily:ff, fontSize:'clamp(.85rem,1.6vw,1.1rem)', padding:'9px 14px', border:'none', borderRadius:10, color:'#fff', background:'linear-gradient(135deg,#2980b9,#3498db)', boxShadow:'0 3px 0 rgba(0,0,0,.4)' }}>🔤 Letter {penalty&&<span style={{fontSize:'.6rem',opacity:.75}}> (-1pt)</span>}</button>}
                    {clueToggles.reveal && !revealed && <button className="sw-btn" onClick={()=>useClue('reveal')} style={{ fontFamily:ff, fontSize:'clamp(.85rem,1.6vw,1.1rem)', padding:'9px 14px', border:'none', borderRadius:10, color:'#fff', background:'linear-gradient(135deg,#c0392b,#e74c3c)', boxShadow:'0 3px 0 rgba(0,0,0,.4)' }}>👁️ Reveal</button>}
                    <button className="sw-btn" onClick={skipWord} style={{ fontFamily:ff, fontSize:'clamp(.85rem,1.6vw,1.1rem)', padding:'9px 14px', border:'none', borderRadius:10, color:'#fff', background:'linear-gradient(135deg,#7f8c8d,#95a5a6)', boxShadow:'0 3px 0 rgba(0,0,0,.4)' }}>⏭ Skip</button>
                  </div>
                )}

                {/* Input */}
                {!flash && (
                  <input ref={inputRef} data-testid="spell-input" type="text" autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} placeholder="Type the spelling here…" value={typed} onChange={e=>onType(e.target.value)} onKeyDown={e=>{ if(e.key==='Enter') submitAnswer(); }}
                    style={{ fontFamily:ff, fontSize:'clamp(1.6rem,3.5vw,2.6rem)', textAlign:'center', textTransform:'lowercase', letterSpacing:8, width:'100%', maxWidth:500, padding:'12px 18px', background:'rgba(255,255,255,.08)', border:'2.5px solid rgba(255,215,0,.5)', borderRadius:14, color:'#fff', caretColor:'#FFD700', display:'block', transition:'.2s' }} />
                )}

                {/* Submit row */}
                {!flash && (
                  <div style={{ display:'flex', gap:8, width:'100%', flexWrap:'wrap', justifyContent:'center' }}>
                    {teamMode ? (
                      <>
                        {[0,1].map(ti=>(
                          <button key={ti} className="sw-btn" data-testid={`btn-team-${ti}`} onClick={()=>submitAnswer(ti)} style={{ fontFamily:ff, fontSize:'clamp(.95rem,1.9vw,1.3rem)', padding:'12px 18px', border:'none', borderRadius:14, color:'#fff', background:ti===0?'linear-gradient(135deg,#c0392b,#e74c3c)':'linear-gradient(135deg,#16a085,#1abc9c)', boxShadow:'0 5px 0 rgba(0,0,0,.4)', flex:1, minWidth:110, maxWidth:200 }}>
                            {teamNames[ti]} ✓
                          </button>
                        ))}
                        <button className="sw-btn" data-testid="btn-wrong" onClick={()=>{setFlash('bad');setStreak(0);playBuzz();addHist(curWord.w,'bad');setTimeout(()=>{setFlash(null);setPhase('idle');setCurWord(null);},2000);}} style={{ fontFamily:ff, fontSize:'clamp(.95rem,1.9vw,1.3rem)', padding:'12px 18px', border:'none', borderRadius:14, color:'#fff', background:'linear-gradient(135deg,#7f8c8d,#95a5a6)', boxShadow:'0 5px 0 rgba(0,0,0,.4)', flex:1, minWidth:110, maxWidth:200 }}>❌ Wrong</button>
                      </>
                    ) : (
                      <button className="sw-btn" data-testid="btn-check" onClick={()=>submitAnswer()} style={{ fontFamily:ff, fontSize:'clamp(.95rem,1.9vw,1.3rem)', padding:'12px 24px', border:'none', borderRadius:14, color:'#1a0000', background:'linear-gradient(135deg,#FFD700,#FF8C00)', boxShadow:'0 5px 0 rgba(0,0,0,.4)', flex:1, maxWidth:280 }}>✅ Check Answer</button>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* ── RIGHT: WHEEL ──────────────────────────────────────────────────────── */}
        <div style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:12, flexShrink:0, width:'100%' }}>
          {/* Wheel frame */}
          <div style={{ position:'relative', width:'min(38vh,390px)', height:'min(38vh,390px)', minWidth:200, minHeight:200, flexShrink:0 }}>
            {/* Glow ring */}
            <div className="w-glow-ring" style={{ position:'absolute', inset:-10, borderRadius:'50%', background:'conic-gradient(#e74c3c,#e67e22,#f1c40f,#2ecc71,#3498db,#9b59b6,#1abc9c,#e91e63,#ff5722,#00bcd4,#c0392b,#FFD700,#e74c3c)', filter:'blur(14px)', opacity:.55, zIndex:0 }} />
            {/* Gold rim */}
            <div style={{ position:'absolute', inset:-5, borderRadius:'50%', zIndex:1, background:'conic-gradient(#FFD700 0deg,#fff 15deg,#FFD700 30deg,#fff 45deg,#FFD700 60deg,#fff 75deg,#FFD700 90deg,#fff 105deg,#FFD700 120deg,#fff 135deg,#FFD700 150deg,#fff 165deg,#FFD700 180deg,#fff 195deg,#FFD700 210deg,#fff 225deg,#FFD700 240deg,#fff 255deg,#FFD700 270deg,#fff 285deg,#FFD700 300deg,#fff 315deg,#FFD700 330deg,#fff 345deg,#FFD700 360deg)', boxShadow:'0 0 14px rgba(255,215,0,.5)' }} />
            <canvas ref={canvasRef} style={{ position:'relative', zIndex:2, borderRadius:'50%', display:'block', width:'100%', height:'100%' }} />
            {/* Pointer */}
            <div style={{ position:'absolute', top:-14, left:'50%', transform:'translateX(-50%)', width:0, height:0, borderLeft:'15px solid transparent', borderRight:'15px solid transparent', borderTop:'35px solid #FFD700', filter:'drop-shadow(0 3px 5px rgba(0,0,0,.6))', zIndex:10 }} />
            {/* Hub */}
            <div style={{ position:'absolute', top:'50%', left:'50%', transform:'translate(-50%,-50%)', width:42, height:42, background:'radial-gradient(circle,#fff 0%,#FFD700 40%,#b8860b 100%)', borderRadius:'50%', zIndex:10, boxShadow:'0 0 14px rgba(255,215,0,.8)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'1.2rem' }}>🌟</div>
          </div>

          {/* SPIN button */}
          <button className={`sw-btn${!spinning&&phase!=='group'?' spin-glow':''}`} data-testid="btn-spin" disabled={spinning||phase==='group'} onClick={handleSpin}
            style={{ fontFamily:ff, fontSize:'clamp(1.3rem,2.8vw,2.1rem)', padding:'13px clamp(32px,5.5vw,65px)', background:'linear-gradient(135deg,#FFD700,#FF8C00,#FF1493)', border:'none', borderRadius:50, color:'#fff', boxShadow:'0 6px 0 rgba(0,0,0,.4),0 0 26px rgba(255,140,0,.4)', textShadow:'0 2px 4px rgba(0,0,0,.4)', letterSpacing:2 }}>
            {spinning ? '⏳ SPINNING…' : 'SPIN! 🎡'}
          </button>

          <div style={{ fontSize:'.62rem', fontWeight:900, letterSpacing:2, textTransform:'uppercase', color:'rgba(255,255,255,.28)', textAlign:'center' }}>
            {words.length ? `${Math.min(wi,words.length)} / ${words.length} words · ${curGroupInfo.d}` : curGroupInfo.d}
          </div>
        </div>
      </div>

      {/* ══ GROUP CHOOSER OVERLAY ════════════════════════════════════════════════ */}
      <AnimatePresence>
        {phase==='group' && (
          <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} style={{ position:'fixed', inset:0, zIndex:100, background:'rgba(3,0,10,.96)', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:18 }}>
            <div style={{ fontFamily:ff, fontSize:'clamp(1.3rem,3.2vw,2.2rem)', color:'#FFD700', textShadow:'0 0 26px rgba(255,215,0,.5)', textAlign:'center' }}>🎡 Spelling Wheel of Fortune</div>
            <div style={{ fontSize:'.65rem', fontWeight:900, letterSpacing:3, textTransform:'uppercase', color:'rgba(255,255,255,.3)' }}>{classYear} · {schoolName} · Choose your group</div>

            <div style={{ display:'flex', gap:10, flexWrap:'wrap', justifyContent:'center' }}>
              {[['ss','⭐ Super Spellers','#e74c3c'],['mm','🧠 Masterminds','#3498db'],['gg','💎 Genius Gems','#27ae60']].map(([g,label,bg])=>(
                <button key={g} className="sw-btn" data-testid={`btn-group-${g}`} onClick={()=>{ setPendingGroup(g); setSelectedSets([...GROUP_SETS[g]]); }} style={{ fontFamily:ff, fontSize:'clamp(.8rem,1.7vw,1.2rem)', padding:'14px 26px', border:`3px solid ${pendingGroup===g?'#FFD700':'transparent'}`, borderRadius:15, color:'#fff', background:bg, boxShadow:'0 6px 0 rgba(0,0,0,.5)', letterSpacing:1 }}>{label}</button>
              ))}
              <button className="sw-btn" data-testid="btn-group-all" onClick={()=>startGame('all')} style={{ fontFamily:ff, fontSize:'clamp(.8rem,1.7vw,1.2rem)', padding:'14px 26px', border:'3px solid transparent', borderRadius:15, color:'#fff', background:'#b8860b', boxShadow:'0 6px 0 rgba(0,0,0,.5)', letterSpacing:1 }}>🌟 All Words</button>
            </div>

            {pendingGroup && pendingGroup !== 'all' && (() => {
              const availSets = GROUP_SETS[pendingGroup] || [];
              const filteredWords = WORD_SETS[pendingGroup].filter(w => selectedSets.includes(w.s));
              return (
                <div style={{ background:'rgba(255,255,255,.06)', border:'1.5px solid rgba(255,215,0,.25)', borderRadius:16, padding:'16px 20px', display:'flex', flexDirection:'column', gap:12, alignItems:'center', minWidth:320, maxWidth:480 }}>
                  <div style={{ fontFamily:ff, fontSize:'1rem', color:'#FFD700' }}>📅 Which sets to play?</div>
                  <div style={{ display:'flex', gap:8, flexWrap:'wrap', justifyContent:'center' }}>
                    {availSets.map(set => {
                      const active = selectedSets.includes(set);
                      return (
                        <button key={set} className="sw-btn" data-testid={`btn-set-${set.replace(' ','-')}`}
                          onClick={() => {
                            if (active && selectedSets.length === 1) return;
                            setSelectedSets(prev => active ? prev.filter(s=>s!==set) : [...prev, set]);
                          }}
                          style={{ fontFamily:ff, fontSize:'.85rem', padding:'7px 14px', border:`2px solid ${active?'#FFD700':'rgba(255,255,255,.2)'}`, borderRadius:20, color: active?'#FFD700':'rgba(255,255,255,.5)', background: active?'rgba(255,215,0,.15)':'transparent', cursor:'pointer' }}>
                          {set}
                        </button>
                      );
                    })}
                  </div>
                  <div style={{ fontFamily:ff, fontSize:'.8rem', color:'rgba(255,255,255,.4)' }}>
                    {filteredWords.length} words selected
                  </div>
                  <div style={{ display:'flex', gap:10 }}>
                    <button className="sw-btn" onClick={()=>{setPendingGroup(null);setSelectedSets([]);}} style={{ fontFamily:ff, fontSize:'.88rem', padding:'9px 18px', border:'1.5px solid rgba(255,255,255,.2)', borderRadius:12, color:'rgba(255,255,255,.7)', background:'rgba(255,255,255,.07)' }}>← Back</button>
                    <button className="sw-btn" data-testid="btn-start-game" onClick={()=>startGame(pendingGroup, selectedSets)} style={{ fontFamily:ff, fontSize:'.88rem', padding:'9px 22px', border:'none', borderRadius:12, color:'#1a0000', background:'linear-gradient(135deg,#FFD700,#FF8C00)', boxShadow:'0 4px 0 rgba(0,0,0,.4)', fontWeight:900 }}>▶ Play ({filteredWords.length} words)</button>
                  </div>
                </div>
              );
            })()}

            <div style={{ display:'flex', flexDirection:'column', gap:10, alignItems:'center' }}>
              <div style={{ display:'flex', alignItems:'center', gap:12, background:'rgba(255,255,255,.06)', border:'1.5px solid rgba(255,215,0,.2)', borderRadius:12, padding:'8px 16px' }}>
                <span style={{ fontFamily:ff, fontSize:'.92rem', color:'#FFD700' }}>🏆 Team Mode</span>
                <div style={{ position:'relative', width:40, height:22, cursor:'pointer' }} onClick={()=>setTeamMode(t=>!t)}>
                  <div style={{ position:'absolute', inset:0, background:teamMode?'linear-gradient(135deg,#e91e63,#9c27b0)':'rgba(255,255,255,.15)', borderRadius:20, transition:'.25s' }} />
                  <div style={{ position:'absolute', top:3, left:teamMode?20:3, width:16, height:16, background:'#fff', borderRadius:'50%', transition:'.25s' }} />
                </div>
              </div>
              {teamMode && (
                <div style={{ display:'flex', gap:10, alignItems:'center' }}>
                  {[0,1].map(ti=>(
                    <input key={ti} data-testid={`input-team-${ti}`} value={teamNames[ti]} onChange={e=>{const n=[...teamNames];n[ti]=e.target.value;setTeamNames(n);}} style={{ fontFamily:ff, fontSize:'.88rem', padding:'6px 11px', background:'rgba(255,255,255,.08)', border:`2px solid ${ti===0?'rgba(255,107,53,.5)':'rgba(0,229,255,.5)'}`, borderRadius:9, color:'#fff', width:125, textAlign:'center' }} />
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ══ SPECIAL OVERLAY (BANKRUPT / FREE SPIN) ══════════════════════════════ */}
      <AnimatePresence>
        {specialOverlay && (
          <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} style={{ position:'fixed', inset:0, zIndex:200, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:16, background:specialOverlay==='bankrupt'?'rgba(180,0,0,.55)':'rgba(0,80,0,.45)', backdropFilter:'blur(4px)' }}>
            <motion.div initial={{scale:0,rotate:-10}} animate={{scale:1,rotate:0}} transition={{type:'spring',stiffness:300,damping:20}} style={{ fontFamily:ff, fontSize:'clamp(4rem,12vw,9rem)', textShadow:`0 0 60px ${specialOverlay==='bankrupt'?'rgba(255,50,50,.9)':'rgba(255,215,0,.9)'}` }}>
              {specialOverlay==='bankrupt'?'💀':'🎫'}
            </motion.div>
            <div style={{ fontFamily:ff, fontSize:'clamp(2rem,5vw,4rem)', color:specialOverlay==='bankrupt'?'#ff5252':'#FFD700', textShadow:`0 0 30px ${specialOverlay==='bankrupt'?'rgba(255,82,82,.8)':'rgba(255,215,0,.8)'}` }}>
              {specialOverlay==='bankrupt'?'BANKRUPT!':'FREE SPIN!'}
            </div>
            <div style={{ fontFamily:ff, fontSize:'clamp(.9rem,2vw,1.4rem)', color:'rgba(255,255,255,.7)' }}>
              {specialOverlay==='bankrupt'?'All points lost — spin again!':'No deduction — spinning again…'}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ══ CELEBRATION OVERLAY ══════════════════════════════════════════════════ */}
      <AnimatePresence>
        {showCelebrate && (
          <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onClick={closeCelebrate} style={{ position:'fixed', inset:0, zIndex:300, background:'rgba(0,0,0,.9)', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:10, cursor:'pointer' }}>
            <motion.div initial={{scale:0,rotate:-8,opacity:0}} animate={{scale:1,rotate:0,opacity:1}} transition={{type:'spring',stiffness:280,damping:18}} style={{ fontFamily:ff, fontSize:'clamp(4rem,12vw,9.5rem)', color:'#FFD700', textShadow:'0 0 40px rgba(255,215,0,.9),0 0 80px rgba(255,165,0,.6)', lineHeight:1 }}>
              {celebData.word.toUpperCase()}
            </motion.div>
            <motion.div initial={{opacity:0}} animate={{opacity:1}} transition={{delay:.2}} style={{ fontFamily:ff, fontSize:'clamp(1.8rem,4.5vw,3.2rem)', color:'#fff' }}>
              +{celebData.pts} {celebData.pts===1?'point':'points'} ⭐
            </motion.div>
            {celebData.team && <motion.div initial={{opacity:0}} animate={{opacity:1}} transition={{delay:.35}} style={{ fontFamily:ff, fontSize:'clamp(1.1rem,2.5vw,1.8rem)', color:'#FFD700' }}>{celebData.team}</motion.div>}
            {celebData.clues > 0 && <motion.div initial={{opacity:0}} animate={{opacity:1}} transition={{delay:.5}} style={{ fontFamily:ff, fontSize:'clamp(.75rem,1.5vw,1rem)', color:'rgba(255,255,255,.45)' }}>{celebData.clues} clue{celebData.clues!==1?'s':''} used</motion.div>}
            <motion.div initial={{opacity:0}} animate={{opacity:1}} transition={{delay:.7}} style={{ fontSize:'.85rem', color:'rgba(255,255,255,.28)', marginTop:6 }}>Tap anywhere to continue →</motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ══ NAME PICKER MODAL ════════════════════════════════════════════════════ */}
      <AnimatePresence>
        {showNames && (
          <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} style={{ position:'fixed', inset:0, zIndex:200, background:'rgba(3,0,10,.94)', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:14 }}>
            <div style={{ fontFamily:ff, fontSize:'clamp(1.2rem,2.8vw,1.9rem)', color:'#FFD700', textShadow:'0 0 22px rgba(255,215,0,.5)' }}>🎲 Who's Next?</div>
            <div style={{ position:'relative', width:270, height:110, overflow:'hidden', borderRadius:13, background:'rgba(255,255,255,.06)', border:'2px solid rgba(255,215,0,.3)' }}>
              <div style={{ position:'absolute', width:'100%', display:'flex', flexDirection:'column', alignItems:'center', top:`${55 - reelIdx*55}px`, transition:nameReeling?'none':'top 0.3s' }}>
                {CLASS_NAMES.map((n,i) => (
                  <div key={n} style={{ fontFamily:ff, fontSize: i===reelIdx?'2rem':'1.7rem', color: i===reelIdx?'#FFD700':'rgba(255,255,255,.3)', height:55, display:'flex', alignItems:'center', justifyContent:'center', width:'100%', textShadow: i===reelIdx?'0 0 16px rgba(255,215,0,.7)':'none' }}>{n}</div>
                ))}
              </div>
              <div style={{ position:'absolute', top:'50%', left:0, right:0, height:55, transform:'translateY(-50%)', borderTop:'2px solid rgba(255,215,0,.45)', borderBottom:'2px solid rgba(255,215,0,.45)', pointerEvents:'none' }} />
            </div>
            {pickedName && <div style={{ fontFamily:ff, fontSize:'clamp(1.6rem,4vw,2.6rem)', color:'#FFD700', textShadow:'0 0 22px rgba(255,215,0,.8)', textAlign:'center' }}>🎉 {pickedName}!</div>}
            {pickedName && (
              <div data-testid="names-deck-status" style={{ fontFamily:ff, fontSize:'.75rem', color:'rgba(255,255,255,.45)', textAlign:'center' }}>
                ✅ {CLASS_NAMES.length - nameQueueRef.current.length} picked · {nameQueueRef.current.length} remaining this round
              </div>
            )}
            <div style={{ display:'flex', gap:10 }}>
              <button className="sw-btn" data-testid="btn-spin-names" onClick={spinNames} disabled={nameReeling} style={{ fontFamily:ff, fontSize:'.9rem', padding:'8px 20px', border:'none', borderRadius:11, color:'#fff', background:'linear-gradient(135deg,#e91e63,#9c27b0)', boxShadow:'0 4px 0 rgba(0,0,0,.4)' }}>🎲 Spin!</button>
              <button className="sw-btn" data-testid="btn-reset-names" onClick={()=>{ resetNameRound(); setPickedName(''); }} style={{ fontFamily:ff, fontSize:'.9rem', padding:'8px 20px', border:'1.5px solid rgba(255,255,255,.2)', borderRadius:11, color:'rgba(255,255,255,.7)', background:'rgba(255,255,255,.08)' }}>🔁 Reset</button>
              <button className="sw-btn" data-testid="btn-close-names" onClick={()=>setShowNames(false)} style={{ fontFamily:ff, fontSize:'.9rem', padding:'8px 20px', border:'none', borderRadius:11, color:'#fff', background:'linear-gradient(135deg,#546e7a,#37474f)', boxShadow:'0 4px 0 rgba(0,0,0,.4)' }}>✕ Close</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ══ SETTINGS DRAWER ══════════════════════════════════════════════════════ */}
      <AnimatePresence>
        {showDrawer && (
          <>
            <motion.div initial={{opacity:0}} animate={{opacity:.4}} exit={{opacity:0}} onClick={()=>setShowDrawer(false)} style={{ position:'fixed', inset:0, zIndex:79, background:'#000', cursor:'pointer' }} />
            <motion.div initial={{x:'100%'}} animate={{x:0}} exit={{x:'100%'}} transition={{type:'spring',stiffness:300,damping:35}} style={{ position:'fixed', top:0, right:0, bottom:0, width:300, zIndex:80, background:'linear-gradient(180deg,#150030,#1e0044)', borderLeft:'2px solid rgba(255,215,0,.3)', boxShadow:'-8px 0 32px rgba(0,0,0,.6)', display:'flex', flexDirection:'column', padding:12, gap:8 }}>
              <div style={{ fontFamily:ff, fontSize:'1rem', color:'#FFD700', paddingBottom:8, borderBottom:'1px solid rgba(255,215,0,.2)' }}>⚙️ Settings &amp; History</div>

              <div style={{ fontSize:'.56rem', fontWeight:900, letterSpacing:2, textTransform:'uppercase', color:'rgba(255,215,0,.45)', marginTop:4 }}>Time Pressure</div>
              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
                <span style={{ fontSize:'.78rem', fontWeight:900, color:'rgba(255,255,255,.78)' }}>⏱ Enable timer</span>
                <button data-testid="toggle-timemode" className="sw-btn" onClick={()=>setTimeMode(t=>!t)} style={{ position:'relative', width:40, height:22, padding:0, background:'none', border:'none' }}>
                  <div style={{ position:'absolute', inset:0, background:timeMode?'linear-gradient(135deg,#e91e63,#9c27b0)':'rgba(255,255,255,.15)', borderRadius:20, transition:'.25s' }} />
                  <div style={{ position:'absolute', top:3, left:timeMode?20:3, width:16, height:16, background:'#fff', borderRadius:'50%', transition:'.25s' }} />
                </button>
              </div>
              {timeMode && (
                <div style={{ display:'flex', gap:5 }}>
                  {[15,30,45].map(t => (
                    <button key={t} data-testid={`btn-timelimit-${t}`} className="sw-btn" onClick={()=>setTimeLimit(t)} style={{ flex:1, fontFamily:ff, fontSize:'.72rem', padding:'5px 4px', border:`1.5px solid ${timeLimit===t?'#FFD700':'rgba(255,255,255,.2)'}`, borderRadius:8, color: timeLimit===t?'#FFD700':'rgba(255,255,255,.6)', background: timeLimit===t?'rgba(255,215,0,.12)':'rgba(255,255,255,.05)' }}>{t}s</button>
                  ))}
                </div>
              )}

              <div style={{ fontSize:'.56rem', fontWeight:900, letterSpacing:2, textTransform:'uppercase', color:'rgba(255,215,0,.45)', marginTop:4 }}>Clue Penalties</div>
              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
                <span style={{ fontSize:'.78rem', fontWeight:900, color:'rgba(255,255,255,.78)' }}>Penalty points</span>
                <div style={{ position:'relative', width:40, height:22, cursor:'pointer' }} onClick={()=>setPenalty(p=>!p)}>
                  <div style={{ position:'absolute', inset:0, background:penalty?'linear-gradient(135deg,#e91e63,#9c27b0)':'rgba(255,255,255,.15)', borderRadius:20, transition:'.25s' }} />
                  <div style={{ position:'absolute', top:3, left:penalty?20:3, width:16, height:16, background:'#fff', borderRadius:'50%', transition:'.25s' }} />
                </div>
              </div>

              <div style={{ fontSize:'.56rem', fontWeight:900, letterSpacing:2, textTransform:'uppercase', color:'rgba(255,215,0,.45)', marginTop:4 }}>Available Clues</div>
              {(['sentence','picture','letter','reveal'] as const).map(c=>(
                <div key={c} style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
                  <span style={{ fontSize:'.78rem', fontWeight:900, color:'rgba(255,255,255,.78)' }}>
                    {c==='sentence'?'📖 Sentences':c==='picture'?'🖼️ Pictures':c==='letter'?'🔤 Extra letters':'👁️ Full reveal'}
                  </span>
                  <div style={{ position:'relative', width:40, height:22, cursor:'pointer' }} onClick={()=>setClueToggles(prev=>({...prev,[c]:!prev[c]}))}>
                    <div style={{ position:'absolute', inset:0, background:clueToggles[c]?'linear-gradient(135deg,#e91e63,#9c27b0)':'rgba(255,255,255,.15)', borderRadius:20, transition:'.25s' }} />
                    <div style={{ position:'absolute', top:3, left:clueToggles[c]?20:3, width:16, height:16, background:'#fff', borderRadius:'50%', transition:'.25s' }} />
                  </div>
                </div>
              ))}

              {/* History */}
              <div style={{ flex:1, minHeight:0, overflow:'hidden', background:'rgba(0,0,0,.25)', border:'1px solid rgba(255,215,0,.1)', borderRadius:10, padding:'7px 9px', marginTop:4 }}>
                <div style={{ fontSize:'.54rem', fontWeight:900, letterSpacing:2, textTransform:'uppercase', color:'rgba(255,215,0,.45)', marginBottom:5 }}>📋 Recent Words</div>
                {hist.map((h,i)=>(
                  <div key={i} style={{ display:'flex', justifyContent:'space-between', padding:'3px 5px', borderRadius:6, fontSize:'.64rem', fontWeight:900, marginBottom:2, background:h.result==='ok'?'rgba(39,174,96,.17)':h.result==='bad'?'rgba(192,57,43,.17)':'rgba(120,120,120,.17)' }}>
                    <span>{h.w}</span>
                    <span>{h.result==='ok'?'✅':h.result==='bad'?'❌':'⏭'}</span>
                  </div>
                ))}
                {!hist.length && <div style={{ fontSize:'.62rem', color:'rgba(255,255,255,.3)' }}>No words yet</div>}
              </div>

              <div style={{ display:'flex', gap:6, flexShrink:0, marginTop:4 }}>
                <button className="sw-btn" onClick={()=>setShowDrawer(false)} style={{ flex:1, fontFamily:ff, fontSize:'.78rem', padding:'8px 4px', border:'1px solid rgba(255,255,255,.2)', borderRadius:10, color:'#fff', background:'rgba(255,255,255,.1)', boxShadow:'0 3px 0 rgba(0,0,0,.4)' }}>✕ Close</button>
                <button className="sw-btn" onClick={()=>{setShowDrawer(false);setPhase('group');}} style={{ flex:1, fontFamily:ff, fontSize:'.78rem', padding:'8px 4px', border:'none', borderRadius:10, color:'#fff', background:'linear-gradient(135deg,#8e44ad,#6c3483)', boxShadow:'0 3px 0 rgba(0,0,0,.4)' }}>🔄 Group</button>
                <button className="sw-btn" onClick={resetAll} style={{ flex:1, fontFamily:ff, fontSize:'.78rem', padding:'8px 4px', border:'none', borderRadius:10, color:'#fff', background:'linear-gradient(135deg,#e67e22,#ca6f1e)', boxShadow:'0 3px 0 rgba(0,0,0,.4)' }}>🔁 Reset</button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
