export type Category = "Ready" | "Respectful" | "Safe" | "Learning" | "Friendships" | "Transitions" | "Digital";

export interface Expectation {
  id: string;
  title: string;
  statement: string;
  icon: string;
  stickerId?: string;
  tags: Category[];
  looksLike: string[];
  soundsLike: string[];
  notYet: string[];
}

export interface Scenario {
  id: string;
  text: string;
  helpedBy: string[];
}

export const EXPECTATIONS: Expectation[] = [
  {
    id: "exp-ready-1", title: "Ready to Learn", statement: "We are ready to learn straight away.",
    icon: "pencil", stickerId: "pencil", tags: ["Ready", "Learning"],
    looksLike: ["Jotter and pencil out", "Eyes looking this way", "Sitting still and calm"],
    soundsLike: ["Quiet voices", "'I'm ready'", "Listening to instructions"],
    notYet: ["Fiddling with equipment", "Chatting over the teacher", "Getting up without asking"],
  },
  {
    id: "exp-respect-1", title: "Respectful Listening", statement: "We listen and respond respectfully.",
    icon: "ear", stickerId: "ear", tags: ["Respectful", "Learning"],
    looksLike: ["Looking at the speaker", "Hands still", "Waiting your turn"],
    soundsLike: ["'I agree because…'", "'I think…'", "Using polite words"],
    notYet: ["Interrupting", "Calling out", "Eye-rolling or sighing"],
  },
  {
    id: "exp-safe-1", title: "Safe Hands", statement: "We keep hands and feet to ourselves.",
    icon: "hand", stickerId: "hand", tags: ["Safe", "Friendships"],
    looksLike: ["Personal space", "Walking around others", "Hands down unless invited"],
    soundsLike: ["'Excuse me'", "'Can I get past, please?'"],
    notYet: ["Pushing in line", "Messing about near others", "Grabbing resources"],
  },
  {
    id: "exp-learning-1", title: "Try Even When Tricky", statement: "We try our best even when it's tricky.",
    icon: "brain", stickerId: "brain", tags: ["Learning"],
    looksLike: ["Having a go first", "Using a strategy", "Checking work"],
    soundsLike: ["'I'll try another way'", "'Can I have a hint?'"],
    notYet: ["Giving up quickly", "Ripping paper / scribbling", "Saying 'I can't' without trying"],
  },
  {
    id: "exp-friend-1", title: "Kind Words", statement: "We use kind words and actions.",
    icon: "heart", stickerId: "heart", tags: ["Friendships", "Respectful"],
    looksLike: ["Including others", "Helping politely", "Sharing space fairly"],
    soundsLike: ["'Do you want to join us?'", "'Well done!'", "'Are you okay?'"],
    notYet: ["Teasing", "Whispering about someone", "Excluding on purpose"],
  },
  {
    id: "exp-ready-2", title: "Follow First Time", statement: "We follow instructions the first time.",
    icon: "check", stickerId: "tick", tags: ["Ready", "Transitions"],
    looksLike: ["Stop and look", "Do it straight away", "Stay in your space"],
    soundsLike: ["'Okay'", "'Got it'"],
    notYet: ["'In a minute…'", "Doing something else first", "Needing repeated reminders"],
  },
  {
    id: "exp-room-1", title: "Look After Our Room", statement: "We look after our classroom and resources.",
    icon: "sparkles", stickerId: "sparkles", tags: ["Safe", "Ready"],
    looksLike: ["Tidy table", "Put lids on pens", "Push chair in"],
    soundsLike: ["'Where does this go?'", "'I'll fix it'"],
    notYet: ["Snapping pencils", "Leaving rubbish", "Dropping items and walking away"],
  },
  {
    id: "exp-trans-1", title: "Calm Movement", statement: "We move calmly and safely.",
    icon: "footprints", stickerId: "walk", tags: ["Transitions", "Safe"],
    looksLike: ["Walking feet", "Hands by sides", "Space between people"],
    soundsLike: ["Quiet voices", "'After you'"],
    notYet: ["Running", "Bumping others", "Shouting across the room"],
  },
  {
    id: "exp-digital-1", title: "Smart Device Use", statement: "We use digital tools safely and responsibly.",
    icon: "tablet", stickerId: "tablet", tags: ["Digital", "Respectful"],
    looksLike: ["On the right app", "Careful hands", "Screen facing you"],
    soundsLike: ["'I'm stuck—can you help?'", "Quiet working voice"],
    notYet: ["Clicking random links", "Taking photos without permission", "Changing settings"],
  },
  {
    id: "exp-ready-3", title: "Pencils Ready", statement: "Our pencils are sharp and ready to go.",
    icon: "pencil", stickerId: "pencil", tags: ["Ready"],
    looksLike: ["Pencil on desk", "Eraser nearby", "Jotter open to the right page"],
    soundsLike: ["'I'm ready to start'"],
    notYet: ["Sharpening during teaching", "No pencil at table", "Wrong page open"],
  },
  {
    id: "exp-ready-4", title: "Best Sitting", statement: "We sit with great posture and focus.",
    icon: "star", stickerId: "star", tags: ["Ready"],
    looksLike: ["Feet flat", "Straight back", "Eyes on the teacher or task"],
    soundsLike: ["Calm breathing", "No fidgeting sounds"],
    notYet: ["Slouching", "Leaning on neighbours", "Spinning on chair"],
  },
  {
    id: "exp-respect-2", title: "Taking Turns", statement: "We take turns and share fairly.",
    icon: "hands", stickerId: "hands", tags: ["Respectful", "Friendships"],
    looksLike: ["One speaker at a time", "Passing materials fairly", "Waiting patiently"],
    soundsLike: ["'Your turn'", "'After you'", "'Would you like a go?'"],
    notYet: ["Grabbing", "Talking over people", "Racing to answer"],
  },
  {
    id: "exp-respect-3", title: "Polite Responses", statement: "We respond politely in all situations.",
    icon: "bubble", stickerId: "bubble", tags: ["Respectful"],
    looksLike: ["Calm face", "Nodding", "Using full sentences"],
    soundsLike: ["'Thank you'", "'Please'", "'Excuse me'", "'Sorry'"],
    notYet: ["Huffing", "One-word grumpy answers", "Ignoring the question"],
  },
  {
    id: "exp-safe-2", title: "Indoor Walking", statement: "We walk safely and calmly indoors.",
    icon: "walk", stickerId: "walk", tags: ["Safe", "Transitions"],
    looksLike: ["Slow measured steps", "Hands by sides", "Staying to the left"],
    soundsLike: ["Quiet footsteps", "'Excuse me'"],
    notYet: ["Running", "Skipping or jumping", "Zigzagging through crowds"],
  },
  {
    id: "exp-learning-2", title: "Partner Talk", statement: "We talk with partners respectfully and helpfully.",
    icon: "bubble", stickerId: "bubble", tags: ["Learning", "Respectful"],
    looksLike: ["Turned to face partner", "Both contribute ideas", "Writing down ideas together"],
    soundsLike: ["'What do you think?'", "'I agree / I disagree because…'"],
    notYet: ["One person doing all talking", "Off-task chat", "Whispering about others"],
  },
  {
    id: "exp-learning-3", title: "Show Your Thinking", statement: "We show our thinking in our work.",
    icon: "bulb", stickerId: "bulb", tags: ["Learning"],
    looksLike: ["Working shown in jotter", "Diagrams or labels", "More than one line of explanation"],
    soundsLike: ["'I think this because…'", "'My evidence is…'"],
    notYet: ["Just an answer with no working", "Blank page", "Copying without thinking"],
  },
  {
    id: "exp-friend-2", title: "Include Everyone", statement: "We make sure everyone is included.",
    icon: "friends", stickerId: "friends", tags: ["Friendships"],
    looksLike: ["Inviting others in", "Looking out for someone alone", "Making space in groups"],
    soundsLike: ["'Come and join us'", "'Do you want to be in our group?'"],
    notYet: ["Turning away from someone", "Leaving someone out on purpose", "Ignoring a new face"],
  },
  {
    id: "exp-friend-3", title: "Problem-Solving Together", statement: "We solve problems calmly together.",
    icon: "smile", stickerId: "smile", tags: ["Friendships", "Learning"],
    looksLike: ["Stop and think", "Listening to both sides", "Agreeing on a solution"],
    soundsLike: ["'How can we fix this?'", "'That's not fair because…'", "'Let's find a solution'"],
    notYet: ["Shouting", "Walking away from the problem", "Telling tales without trying first"],
  },
  {
    id: "exp-trans-2", title: "Tidy Time", statement: "We tidy up quickly and responsibly.",
    icon: "sparkles", stickerId: "sparkles", tags: ["Transitions", "Safe"],
    looksLike: ["Everything back in its place", "Chair pushed in", "Floor clear of litter"],
    soundsLike: ["'I'll help'", "'Where does this go?'", "Working in silence"],
    notYet: ["Leaving mess for others", "Sitting while others tidy", "Throwing things"],
  },
  {
    id: "exp-digital-2", title: "Online Kindness", statement: "We are kind and respectful online.",
    icon: "heart", stickerId: "heart", tags: ["Digital", "Friendships"],
    looksLike: ["Positive comments only", "Not sharing others' work without asking", "Reporting unkind content"],
    soundsLike: ["'I'll ask before I share'", "'Would I say this in person?'"],
    notYet: ["Unkind messages", "Sharing without permission", "Laughing at online content about others"],
  },
];

export const SCENARIOS: Scenario[] = [
  { id: "sc-1", text: "Hamish keeps tapping his pencil loudly while the teacher is explaining something.", helpedBy: ["exp-ready-1", "exp-respect-1"] },
  { id: "sc-2", text: "Ava is trying to join a group game at break time but the others keep running away.", helpedBy: ["exp-friend-2", "exp-friend-1"] },
  { id: "sc-3", text: "During partner talk, one person is doing all the talking and the other is just listening.", helpedBy: ["exp-respect-2", "exp-learning-2"] },
  { id: "sc-4", text: "A pupil finishes quickly and starts running around the classroom.", helpedBy: ["exp-safe-2", "exp-trans-1"] },
  { id: "sc-5", text: "Someone finds maths really hard today and wants to give up.", helpedBy: ["exp-learning-1"] },
  { id: "sc-6", text: "At the end of art, supplies are left everywhere and chairs not pushed in.", helpedBy: ["exp-room-1", "exp-trans-2"] },
  { id: "sc-7", text: "A pupil is on the wrong app during iPad time and clicking random things.", helpedBy: ["exp-digital-1"] },
  { id: "sc-8", text: "When the teacher gives an instruction, some pupils need it repeated four times.", helpedBy: ["exp-ready-2", "exp-respect-1"] },
  { id: "sc-9", text: "Two friends have a disagreement and are now not talking to each other.", helpedBy: ["exp-friend-3", "exp-friend-1"] },
  { id: "sc-10", text: "Someone calls out an answer before others have had a chance to think.", helpedBy: ["exp-respect-2", "exp-respect-1"] },
];

export const CATEGORY_COLORS: Record<Category, { bg: string; border: string; text: string; blob: string; stroke: string }> = {
  Ready:       { bg: "#fef9c3", border: "#fbbf24", text: "#78350f", blob: "#fef9c3", stroke: "#d97706" },
  Respectful:  { bg: "#ede9fe", border: "#a78bfa", text: "#4c1d95", blob: "#ede9fe", stroke: "#7c3aed" },
  Safe:        { bg: "#d1fae5", border: "#34d399", text: "#064e3b", blob: "#d1fae5", stroke: "#059669" },
  Learning:    { bg: "#fce7f3", border: "#f472b6", text: "#831843", blob: "#fce7f3", stroke: "#db2777" },
  Friendships: { bg: "#fee2e2", border: "#f87171", text: "#7f1d1d", blob: "#fee2e2", stroke: "#dc2626" },
  Transitions: { bg: "#e0f2fe", border: "#38bdf8", text: "#0c4a6e", blob: "#e0f2fe", stroke: "#0284c7" },
  Digital:     { bg: "#f3e8ff", border: "#c084fc", text: "#581c87", blob: "#f3e8ff", stroke: "#9333ea" },
};

export const THEMES: Record<string, { bg: string; card: string; accent: string; soft: string; text: string; border: string }> = {
  "Cotton Candy": { bg: "#fdf2f8", card: "#fce7f3", accent: "#ec4899", soft: "#fbcfe8", text: "#831843", border: "#f9a8d4" },
  "Ocean Pops":   { bg: "#eff6ff", card: "#dbeafe", accent: "#3b82f6", soft: "#bfdbfe", text: "#1e3a8a", border: "#93c5fd" },
  "Sunny Sorbet": { bg: "#fffbeb", card: "#fef3c7", accent: "#f59e0b", soft: "#fde68a", text: "#78350f", border: "#fcd34d" },
  "Berry Milk":   { bg: "#f5f3ff", card: "#ede9fe", accent: "#8b5cf6", soft: "#ddd6fe", text: "#4c1d95", border: "#c4b5fd" },
  "Minty Cloud":  { bg: "#f0fdf4", card: "#dcfce7", accent: "#10b981", soft: "#a7f3d0", text: "#064e3b", border: "#6ee7b7" },
};

export const CONFETTI_COLORS: Record<string, string[]> = {
  "Cotton Candy": ["#fbcfe8","#f9a8d4","#e879f9","#c084fc","#818cf8"],
  "Ocean Pops":   ["#bfdbfe","#7dd3fc","#38bdf8","#6ee7b7","#a5f3fc"],
  "Sunny Sorbet": ["#fde68a","#fcd34d","#fb923c","#f87171","#86efac"],
  "Berry Milk":   ["#ddd6fe","#c4b5fd","#a78bfa","#f0abfc","#fbcfe8"],
  "Minty Cloud":  ["#a7f3d0","#6ee7b7","#86efac","#bef264","#fde68a"],
};
