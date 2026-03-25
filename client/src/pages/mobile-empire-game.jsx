import { useState, useEffect, useRef } from "react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line } from "recharts";

// ─── CSS ─────────────────────────────────────────────────────────────────────
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Syne:wght@600;700;800&family=DM+Mono:wght@400;500&family=DM+Sans:wght@400;500;600&display=swap');
*{box-sizing:border-box;margin:0;padding:0;}
html,body{height:100%;background:#040a14;}
::-webkit-scrollbar{width:3px;}::-webkit-scrollbar-track{background:transparent;}::-webkit-scrollbar-thumb{background:#1a2840;border-radius:2px;}
@keyframes in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
@keyframes pulse{0%,100%{opacity:.6}50%{opacity:1}}
@keyframes crisis{0%,100%{background:rgba(240,58,75,0.07)}50%{background:rgba(240,58,75,0.16)}}
@keyframes ticker{0%{transform:translateX(0)}100%{transform:translateX(-50%)}}
@keyframes bidglow{0%,100%{box-shadow:0 0 8px rgba(245,167,42,.3)}50%{box-shadow:0 0 24px rgba(245,167,42,.7)}}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes typewriter{from{width:0}to{width:100%}}
@keyframes reelIn{from{opacity:0;transform:scale(.92)}to{opacity:1;transform:scale(1)}}
@keyframes badgePop{0%{opacity:0;transform:translateY(-20px) scale(.8)}60%{transform:translateY(4px) scale(1.05)}100%{opacity:1;transform:translateY(0) scale(1)}}
@keyframes numCount{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
@keyframes slideUp{from{opacity:0;transform:translateY(30px)}to{opacity:1;transform:translateY(0)}}
@keyframes newsIn{from{opacity:0;transform:perspective(600px) rotateX(8deg) translateY(20px)}to{opacity:1;transform:perspective(600px) rotateX(0deg) translateY(0)}}
@keyframes synergyPulse{0%,100%{box-shadow:0 0 8px rgba(245,167,42,.3)}50%{box-shadow:0 0 22px rgba(245,167,42,.7)}}
.in{animation:in .2s ease both;}
.pulse{animation:pulse 1.5s ease infinite;}
.crisis-bg{animation:crisis 1s ease infinite;}
.bid-glow{animation:bidglow 1.2s ease infinite;}
.spin{animation:spin .8s linear infinite;}
.reel-in{animation:reelIn .35s cubic-bezier(.22,1,.36,1) both;}
.badge-pop{animation:badgePop .4s cubic-bezier(.22,1,.36,1) both;}
.num-count{animation:numCount .4s ease both;}
.slide-up{animation:slideUp .4s ease both;}
.news-in{animation:newsIn .5s cubic-bezier(.22,1,.36,1) both;}
.synergy-pulse{animation:synergyPulse 1.4s ease infinite;}
button:focus{outline:none;}
button:active{transform:scale(.96)!important;}

/* ── Responsive layout ── */
.game-root{height:100dvh;display:flex;flex-direction:column;overflow:hidden;}
.game-body{display:grid;grid-template-columns:240px 1fr 260px;flex:1;min-height:0;}
.panel-left{border-right:1px solid #1c2d44;overflow-y:auto;padding:10px;display:flex;flex-direction:column;gap:7px;}
.panel-centre{overflow-y:auto;padding:10px;display:flex;flex-direction:column;gap:7px;}
.panel-right{border-left:1px solid #1c2d44;overflow-y:auto;padding:10px;display:flex;flex-direction:column;gap:6px;}
.tab-bar{display:none;}

@media(max-width:900px){
  .game-body{grid-template-columns:1fr;padding-bottom:60px;}
  .panel-left,.panel-centre,.panel-right{display:none;border:none;}
  .panel-left.active,.panel-centre.active,.panel-right.active{display:flex;}
  .tab-bar{display:flex;position:fixed;bottom:0;left:0;right:0;height:56px;background:#09111e;border-top:1px solid #1c2d44;z-index:200;}
  .tab-btn{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;border:none;background:transparent;cursor:pointer;color:#7a9bbf;font-family:'DM Mono',monospace;font-size:8px;letter-spacing:1px;transition:color .15s;}
  .tab-btn.active{color:#00e5cc;}
  .tab-btn .tab-icon{font-size:18px;}
  .tab-btn.active .tab-dot{display:block;}
  .tab-dot{display:none;width:4px;height:4px;border-radius:50%;background:#00e5cc;margin-top:1px;}
  /* Bigger touch targets on iPad */
  button{min-height:36px;}
  .action-grid{grid-template-columns:1fr!important;}
}
@media(min-width:901px) and (max-width:1100px){
  .game-body{grid-template-columns:220px 1fr 240px;}
}
`;

// ─── Theme ────────────────────────────────────────────────────────────────────
const C = {
  bg:'#040a14', s1:'#09111e', s2:'#0e192b', s3:'#132135',
  b1:'#1c2d44', b2:'#243a56',
  teal:'#00e5cc', tA:'rgba(0,229,204,.12)',
  green:'#22e06b', gA:'rgba(34,224,107,.12)',
  red:'#f03a4b', rA:'rgba(240,58,75,.12)',
  amber:'#f5a72a', aA:'rgba(245,167,42,.12)',
  violet:'#a374ff', vA:'rgba(163,116,255,.12)',
  pink:'#ff2d8a', sky:'#38c8ff',
  t:'#e8f0fb', d:'#7a9bbf', d2:'#3a5270', d3:'#0c1624',
};
const TC={'1G':'#f5a72a','2G':'#22e06b','2.5G':'#00e5cc','3G':'#a374ff','3.5G':'#ff2d8a','4G':'#38c8ff','5G':'#ff6b35'};

// ─── Data ────────────────────────────────────────────────────────────────────
const MKT={1993:780000,1994:1650000,1995:3100000,1996:5900000,1997:10200000,1998:16500000,1999:26000000,2000:40000000,2001:48000000,2002:54000000,2003:59000000,2004:63000000,2005:65500000,2006:68000000,2007:72000000,2008:75500000,2009:77000000,2010:79000000,2011:80000000,2012:81000000,2013:82000000,2014:83500000,2015:84000000,2016:84500000,2017:85000000,2018:85500000,2019:86000000,2020:86200000,2021:86500000,2022:86800000,2023:87000000,2024:87200000,2025:87500000,2026:87800000,2027:88000000,2028:88200000,2029:88400000,2030:88500000};
// Post-2015 the market consolidates: rivals rebrand to modern UK operators
const RIVALS=[
  {id:'voda', name:'Vodafone',   color:'#e63946', subs:42000,arpu:49,cov:12,qual:5,brand:38,tech:'1G',agg:.9, lastMove:''},
  {id:'bt',   name:'BT Cellnet', color:'#4a9edd', subs:38000,arpu:47,cov:11,qual:5,brand:35,tech:'1G',agg:.7, lastMove:''},
  {id:'orange',name:'Orange',    color:'#f4a261', subs:28000,arpu:44,cov: 8,qual:4,brand:32,tech:'1G',agg:.8, lastMove:''},
];
// Rival name transitions at key consolidation moments (used in growRival)
const RIVAL_ERA_NAMES={
  bt:    {before2010:'BT Cellnet', from2010:'EE',       from2017:'BT/EE'},
  orange:{before2010:'Orange',     from2010:'Three',     from2017:'Three UK'},
  voda:  {before2010:'Vodafone',   from2010:'Vodafone',  from2017:'Vodafone'},
};
function getRivalEraName(id, yr){
  const map=RIVAL_ERA_NAMES[id];
  if(!map) return id;
  if(yr>=2017) return map.from2017;
  if(yr>=2010) return map.from2010;
  return map.before2010;
}
const TECH={
  '1G': {next:'2G',   yr:1996,cost:160e6, name:'GSM Digital',    arpu:8,  cov:5, qual:2},
  '2G': {next:'2.5G', yr:1999,cost:80e6,  name:'GPRS Data',      arpu:7,  cov:3, qual:1},
  '2.5G':{next:'3G',  yr:2001,cost:320e6, name:'3G Spectrum',    arpu:19, cov:8, qual:3},
  '3G': {next:'3.5G', yr:2006,cost:100e6, name:'HSDPA',          arpu:13, cov:5, qual:2},
  '3.5G':{next:'4G',  yr:2012,cost:250e6, name:'4G LTE',         arpu:23, cov:10,qual:3},
  '4G': {next:'5G',   yr:2019,cost:480e6, name:'5G NSA Launch',  arpu:18, cov:12,qual:4},
  '5G': {next:null,   yr:9999,cost:0,     name:'5G Leader',      arpu:0,  cov:0, qual:0},
};

const SEGMENTS={
  consumer:{label:'Consumer', baseShare:.5, priceWeight:.7, brandWeight:1.1, qualityWeight:.8, coverageWeight:.7, techWeight:.65, repWeight:.4},
  business:{label:'Business', baseShare:.2, priceWeight:.35, brandWeight:.6, qualityWeight:1.3, coverageWeight:.8, techWeight:1.1, repWeight:.45},
  value:{label:'Value', baseShare:.3, priceWeight:1.2, brandWeight:.35, qualityWeight:.45, coverageWeight:.45, techWeight:.3, repWeight:.2},
};
const DEFAULT_SEGMENT_SHARE={consumer:.5,business:.2,value:.3};

const STRATEGY_POSTURES={
  growth:{label:'Growth', desc:'Push acquisition and brand momentum.', demand:1.08, brand:1.1, arpu:.97, capacityBias:1.02, board:['subs','share']},
  profitability:{label:'Profitability', desc:'Protect margins and cash generation.', demand:.94, brand:.95, arpu:1.08, churn:.92, board:['revenue','cash']},
  network:{label:'Network Leadership', desc:'Lead on quality and infrastructure.', demand:1.01, quality:1.15, capacityBias:1.12, board:['quality','share']},
  defense:{label:'Takeover Defense', desc:'Harden the balance sheet and reputation.', demand:.97, arpu:1.02, debtCost:.9, gov:1.1, board:['cash','debt']},
};

const RIVAL_PROFILES={
  premium:{label:'Premium', priceBias:1.08, marketingBias:.9, buildBias:1.05, brandBias:1.12, qualityBias:1.08, valueBias:.82},
  mass_market:{label:'Mass Market', priceBias:.92, marketingBias:1.1, buildBias:.98, brandBias:1.0, qualityBias:.95, valueBias:1.18},
  network_first:{label:'Network First', priceBias:1.0, marketingBias:.88, buildBias:1.18, brandBias:.94, qualityBias:1.15, valueBias:.96},
};

const TECH_ORDER=['1G','2G','2.5G','3G','3.5G','4G','5G'];
const TECH_CAPACITY={'1G':250000,'2G':650000,'2.5G':1400000,'3G':4000000,'3.5G':7000000,'4G':15000000,'5G':40000000};

// ─── Device Program ───────────────────────────────────────────────────────────
const DEVICE_GENERATIONS={
  1:{name:'BrickPhone 100',  era:'Feature phone', minYr:1997,minTech:'1G',  rdCost:40e6,  baseDQ:72,baseArpu:3, brandBoost:8, churnBoost:1.2,segBoost:{consumer:.12,value:.08,business:.04},desc:'SMS, calls, basic menu. Your first branded handset.'},
  2:{name:'ConnectPhone 200',era:'WAP/colour',    minYr:2001,minTech:'2G',  rdCost:65e6,  baseDQ:75,baseArpu:6, brandBoost:12,churnBoost:1.8,segBoost:{consumer:.18,value:.06,business:.10},desc:'Camera, MMS, colour screen, polyphonic ringtones.'},
  3:{name:'TouchPhone X',   era:'Smartphone',    minYr:2007,minTech:'3G',  rdCost:120e6, baseDQ:78,baseArpu:11,brandBoost:18,churnBoost:2.5,segBoost:{consumer:.22,business:.18,value:.05},desc:'Touchscreen, app store, GPS. Competes with iPhone.'},
  4:{name:'ProPhone LTE',   era:'4G flagship',   minYr:2013,minTech:'4G',  rdCost:180e6, baseDQ:80,baseArpu:16,brandBoost:22,churnBoost:3.0,segBoost:{consumer:.20,business:.28,value:.04},desc:'4G native, HD display, biometrics, 4K video.'},
  5:{name:'UltraPhone 5G',  era:'5G native',     minYr:2019,minTech:'5G',  rdCost:280e6, baseDQ:85,baseArpu:22,brandBoost:28,churnBoost:3.5,segBoost:{consumer:.18,business:.35,value:.02},desc:'5G, eSIM, AI chip. Unlocks Full Device Stack synergy.'},
};
const DEVICE_EVENTS=[
  {id:'battery_recall',  head:'Battery safety recall',          body:'A manufacturing defect in your latest handset has triggered a safety recall. Regulators want action within 24 hours.',
    opts:[{l:'Full recall — replace all units',fx:{cash_d:-18e6,rep_d:3,gov_d:2,dq_d:-8}},{l:'Targeted recall — affected batches',fx:{cash_d:-8e6,rep_d:-1,gov_d:1,dq_d:-5}},{l:'Deny and monitor',fx:{cash_d:0,rep_d:-12,brand_d:-8,dq_d:-15}}]},
  {id:'supply_shortage', head:'Component shortage hits production',body:'A global chip shortage is cutting into your device manufacturing capacity. Rivals are stockpiling aggressively.',
    opts:[{l:'Pay premium for priority supply',fx:{cash_d:-12e6,dq_d:0,brand_d:2}},{l:'Delay and absorb the gap',fx:{cash_d:0,subs_d:-8000,rep_d:-2,dq_d:-4}},{l:'Source alternative components',fx:{cash_d:-5e6,dq_d:-6,brand_d:-1}}]},
  {id:'patent_lawsuit',  head:'Patent lawsuit from a rival',     body:'A competitor claims your latest handset infringes three of their registered patents. Legal costs are mounting fast.',
    opts:[{l:'Settle and license their IP',fx:{cash_d:-14e6,rep_d:1,gov_d:1}},{l:'Fight it in court',fx:{cash_d:-6e6,rep_d:-2,gov_d:-1,dq_d:-3}},{l:'Redesign and refile',fx:{cash_d:-9e6,dq_d:5,brand_d:1}}]},
  {id:'glowing_review',  head:'Press loves your new device',     body:'Tech press has given your latest handset a 9/10 — calling it the best device a UK operator has ever produced.',
    opts:[{l:'Launch a big marketing push',fx:{cash_d:-8e6,brand_d:10,subs_d:18000,dq_d:5}},{l:'Let the coverage do the work',fx:{cash_d:0,brand_d:5,subs_d:8000,dq_d:3}},{l:'Convert it into premium tariff upgrades',fx:{cash_d:-3e6,arpu_d:4,brand_d:4,dq_d:2}}]},
  {id:'clone_threat',    head:'Rival clones your design',        body:'A competitor has launched a suspiciously similar handset at a lower price. Your retail advantage is shrinking fast.',
    opts:[{l:'Accelerate next-gen R&D',fx:{cash_d:-20e6,dq_d:12,brand_d:3}},{l:'Drop price to hold volume',fx:{cash_d:0,arpu_d:-4,subs_d:10000,dq_d:-2}},{l:'Double down on brand and quality story',fx:{cash_d:-5e6,brand_d:8,rep_d:2}}]},
  {id:'ofcom_esim',      head:'Ofcom mandates eSIM portability', body:'New regulations require all UK handsets to support full eSIM portability. Your proprietary lock-in model is at risk.',
    opts:[{l:'Comply proactively and market it',fx:{cash_d:-6e6,gov_d:3,rep_d:2,churn_d:.3}},{l:'Comply minimally, delay',fx:{cash_d:-2e6,gov_d:0,churn_d:.5}},{l:'Lobby against the ruling',fx:{cash_d:-4e6,gov_d:-3,rep_d:-1}}]},
];
function getDeviceGen(yr, currentTech){
  const techIdx=TECH_ORDER.indexOf(currentTech||'1G');
  return Object.entries(DEVICE_GENERATIONS)
    .filter(([,d])=>TECH_ORDER.indexOf(d.minTech)<=techIdx&&yr>=d.minYr)
    .reduce((best,[g])=>Math.max(best,parseInt(g)),0)||0;
}
function calcDeviceEffects(deviceProgram){
  if(!deviceProgram?.active) return {arpu:0,brand:0,churnReduction:0,segBoost:{}};
  const gen=DEVICE_GENERATIONS[deviceProgram.generation];
  if(!gen) return {arpu:0,brand:0,churnReduction:0,segBoost:{}};
  const dqFactor=Math.max(0,(deviceProgram.dq||0)/100);
  const modeFactor=deviceProgram.licensed?0.45:1;
  return {
    arpu:gen.baseArpu*dqFactor*modeFactor,
    brand:gen.brandBoost*dqFactor*modeFactor,
    churnReduction:gen.churnBoost*dqFactor*modeFactor,
    segBoost:Object.fromEntries(Object.entries(gen.segBoost).map(([k,v])=>[k,v*dqFactor*modeFactor])),
  };
}

const ACTION_OVERRIDES={
  tv:{type:'campaign',duration:3,targetSystem:'brand',segmentEffects:{consumer:1.1,business:.2,value:.35},brandPulse:7},
  digital:{type:'campaign',duration:2,targetSystem:'demand',segmentEffects:{consumer:.7,business:.25,value:.45},brandPulse:2},
  sponsor:{type:'campaign',duration:5,targetSystem:'brand',segmentEffects:{consumer:.8,business:.3,value:.1},brandPulse:10},
  retail:{type:'initiative',duration:6,targetSystem:'distribution',coveragePulse:1.2,segmentEffects:{consumer:.6,business:.1,value:.7}},
  price_cut:{type:'pricing',duration:4,targetSystem:'pricing',segmentEffects:{consumer:.35,business:.05,value:1.2},arpuShift:-6,churnShift:.2},
  enterprise:{type:'campaign',duration:4,targetSystem:'business',segmentEffects:{consumer:0,business:1.2,value:0},arpuShift:6},
  mvno:{type:'commercial',duration:6,targetSystem:'wholesale',segmentEffects:{consumer:.1,business:.2,value:.7},arpuShift:-4},
  loyalty:{type:'initiative',duration:5,targetSystem:'retention',segmentEffects:{consumer:.45,business:.25,value:.25},churnShift:-.6},
  handsets:{type:'initiative',duration:4,targetSystem:'acquisition',segmentEffects:{consumer:.8,business:.2,value:.45},arpuShift:2,churnShift:-.4},
  roaming:{type:'initiative',duration:4,targetSystem:'business',segmentEffects:{consumer:.1,business:.7,value:0},arpuShift:3},
  urban:{type:'build',duration:3,targetSystem:'coverage',coveragePulse:3.5,capacityAdd:260000},
  rural:{type:'build',duration:4,targetSystem:'coverage',coveragePulse:5.5,capacityAdd:120000,govPulse:5},
  capacity:{type:'build',duration:3,targetSystem:'capacity',capacityAdd:420000,qualityPulse:.5},
  jv:{type:'finance',duration:6,targetSystem:'network',capacityAdd:180000,cashPulse:2e6},
  fibre:{type:'build',duration:4,targetSystem:'quality',capacityAdd:280000,qualityPulse:1.3},
  rd:{type:'initiative',duration:6,targetSystem:'innovation',qualityPulse:.5,techProgress:12},
  loan:{type:'finance',duration:1,targetSystem:'balance_sheet',debtAdd:30e6,cashPulse:30e6},
  bonds:{type:'finance',duration:1,targetSystem:'balance_sheet',debtAdd:80e6,cashPulse:80e6},
  equity:{type:'finance',duration:1,targetSystem:'balance_sheet',cashPulse:50e6,brandPulse:-1},
  towers:{type:'finance',duration:6,targetSystem:'balance_sheet',cashPulse:45e6,coveragePulse:-1.5,capacityAdd:-140000},
  paydebt:{type:'finance',duration:1,targetSystem:'balance_sheet',debtAdd:-25e6,cashPulse:-25e6},
  costcut:{type:'finance',duration:4,targetSystem:'opex',cashPulse:6e6,qualityPulse:-.4,churnShift:.45},
  cs:{type:'initiative',duration:5,targetSystem:'retention',qualityPulse:.2,churnShift:-.7},
  lobby:{type:'gov',duration:4,targetSystem:'regulatory',govPulse:10},
  compliance:{type:'gov',duration:6,targetSystem:'regulatory',govPulse:7,repPulse:1},
  charity:{type:'gov',duration:4,targetSystem:'reputation',govPulse:4,repPulse:5},
  spectrum_bid:{type:'special',duration:0,targetSystem:'auction'},
  ma_scan:{type:'special',duration:0,targetSystem:'ma'},
  // 5G era overrides
  iot_platform:{type:'initiative',duration:6,targetSystem:'business',segmentEffects:{consumer:.05,business:1.4,value:0},arpuShift:18,brandPulse:5},
  private_net:{type:'build',duration:5,targetSystem:'capacity',capacityAdd:350000,qualityPulse:3,segmentEffects:{consumer:0,business:1.8,value:0},arpuShift:22},
  spectrum_refarming:{type:'build',duration:3,targetSystem:'capacity',capacityAdd:520000,qualityPulse:4,coveragePulse:3},
  esim_push:{type:'initiative',duration:4,targetSystem:'acquisition',segmentEffects:{consumer:.7,business:.3,value:.4},arpuShift:2,churnShift:.3},
  open_ran:{type:'build',duration:6,targetSystem:'quality',capacityAdd:480000,qualityPulse:5,cashPulse:4e6},
  device_rd:{type:'special',duration:0,targetSystem:'device_rd'},
  device_scale:{type:'initiative',duration:3,targetSystem:'device_mfg',capacityAdd:80000},
  device_license:{type:'special',duration:0,targetSystem:'device_license'},
};

const MARKET_STANCES={
  premium_push:{label:'Premium Push', desc:'Higher-value customers and brand-led growth.', brand:3, arpu:2, demand:{business:.25,consumer:.1}},
  mass_market:{label:'Mass Market', desc:'Chase subscriber scale with sharper pricing.', arpu:-2, demand:{value:.35,consumer:.15}},
  business_defense:{label:'Business Defense', desc:'Protect enterprise accounts and service levels.', quality:.6, demand:{business:.35}},
  retention_drive:{label:'Retention Drive', desc:'Hold the base, lower churn, and defend reputation.', churn:-.45, demand:{consumer:.12,value:.1}},
};

const EXEC_ASSIGNMENTS={
  network:{label:'Network', desc:'Best at outages, congestion, and rollout choices.'},
  regulatory:{label:'Regulatory', desc:'Improves settlements, waivers, and approval odds.'},
  commercial:{label:'Commercial', desc:'Improves partnerships, rival responses, and offers.'},
  finance:{label:'Finance', desc:'Best at emergency funding, debt, and board support.'},
};

const PRICE_POSTURES={
  budget:{label:'Budget Tariffs', desc:'Sharper headline pricing for value-segment land-grabs.', basePrice:-4, arpu:-3, brand:-1, demand:{value:.45,consumer:.12}},
  balanced:{label:'Balanced Grid', desc:'A middle-market book with no extreme trade-off.', basePrice:0, arpu:0, demand:{consumer:.08,business:.04,value:.08}},
  premium:{label:'Premium Tariffs', desc:'Higher price, cleaner economics, better business optics.', basePrice:3, arpu:2, brand:1, demand:{business:.32,consumer:.08}},
};

const DEVICE_SUBSIDIES={
  lean:{label:'Lean Subsidy', desc:'Protect cash and margin, slower gross adds.', cash:-1e6, arpu:1, demand:{business:.08}},
  launch:{label:'Launch Subsidy', desc:'Healthy handset support with manageable cost.', cash:-3e6, demand:{consumer:.18,value:.15}},
  aggressive:{label:'Aggressive Subsidy', desc:'Pull demand forward hard, but burn cash and margin.', cash:-6e6, arpu:-2, demand:{consumer:.3,value:.35}, follow:'subsidy_bill'},
};

const SERVICE_PROMISES={
  standard:{label:'Standard Care', desc:'Default service promise and delivery window.', churn:0, demand:{consumer:.05,value:.05}},
  reliability:{label:'Reliability Promise', desc:'Prioritise uptime, retention, and business trust.', cash:-2e6, quality:.4, churn:-.35, demand:{business:.28,consumer:.08}},
  concierge:{label:'White-Glove Service', desc:'Premium response and account handling for reputation-led play.', cash:-3e6, brand:2, quality:.25, churn:-.2, demand:{business:.22,consumer:.1}},
};

const DEFAULT_OFFER_CONFIG={pricePosture:'balanced',deviceSubsidy:'launch',servicePromise:'standard'};

const BIG_BET_LIBRARY={
  enterprise_platform:{
    id:'enterprise_platform',
    label:'Enterprise Platform',
    desc:'Build a high-value B2B machine around fleets, SLAs, and account lock-in.',
    color:C.green,
    duration:3,
    passive:{business:.18,arpu:1},
    milestones:[
      {head:'Enterprise platform kickoff',body:'Large accounts want proof that this is more than a sales campaign. Your opening move shapes the whole programme.',opts:[
        {l:'Hire named account teams',desc:'Better pipeline, higher cost.',fx:{cash_d:-5e6,subs_d:9000,arpu_d:1,rep_d:1},arcDelta:1},
        {l:'Lead with tailored service guarantees',desc:'Sharper offer for premium contracts.',fx:{cash_d:-3e6,qual_d:.3,churn_d:-.15,arpu_d:1},arcDelta:1,followUp:'service_guarantee'},
        {l:'Keep it narrow and opportunistic',desc:'Cheaper start, softer long-term upside.',fx:{cash_d:-1e6,arpu_d:.5},arcDelta:1},
      ]},
      {head:'A flagship enterprise pitch is live',body:'A national logistics operator wants price certainty and network uptime clauses before signing.',opts:[
        {l:'Overbuild for the deal',desc:'Win the account by proving capacity.',fx:{cash_d:-6e6,capacity_d:140000,subs_d:12000,arpu_d:2},arcDelta:1},
        {l:'Bundle analytics and support',desc:'Less raw volume, better economics.',fx:{cash_d:-3e6,subs_d:7000,arpu_d:2,rep_d:1},arcDelta:1},
        {l:'Pass on the tougher clauses',desc:'Preserve flexibility, weaker momentum.',fx:{rep_d:-1,arpu_d:-1},arcDelta:1},
      ]},
      {head:'The enterprise platform reaches the market',body:'Now the board wants to know whether this has changed your company or just added cost.',opts:[
        {l:'Scale the winning playbook nationally',desc:'Convert momentum into durable business share.',fx:{cash_d:-4e6,subs_d:16000,arpu_d:3,rep_d:2},arcDelta:1,arcComplete:true},
        {l:'Harvest profit from the new book',desc:'Take the margin and cool the pace.',fx:{cash_d:5e6,arpu_d:2,rep_d:1},arcDelta:1,arcComplete:true},
      ]},
    ],
    payoff:{cash_d:8e6,arpu_d:2,rep_d:2},
  },
  sports_rights:{
    id:'sports_rights',
    label:'Sports Rights Push',
    desc:'Chase national buzz with sponsorship, launch nights, and retail theatre.',
    color:C.pink,
    duration:3,
    passive:{consumer:.22,brand:1.5},
    milestones:[
      {head:'A major sports package is available',body:'The rights window is open and rivals are circling. The first statement matters.',opts:[
        {l:'Go all-in on the headline rights',desc:'Big risk, huge awareness.',fx:{cash_d:-8e6,brand_d:6,subs_d:10000},arcDelta:1,followUp:'media_backlash'},
        {l:'Take regional packages only',desc:'Cheaper, steadier local buzz.',fx:{cash_d:-4e6,brand_d:3,subs_d:7000},arcDelta:1},
        {l:'Use ambush marketing instead',desc:'Lower cost, lower certainty.',fx:{cash_d:-2e6,brand_d:1,rep_d:-1},arcDelta:1},
      ]},
      {head:'Launch week needs a face',body:'The sponsorship is booked. Now the campaign needs a public tone and conversion plan.',opts:[
        {l:'Lead with celebrity creative',desc:'Huge splash, volatile press cycle.',fx:{cash_d:-5e6,brand_d:4,subs_d:12000,rep_d:-1},arcDelta:1},
        {l:'Lead with retail offers and bundles',desc:'More direct conversion, less theatre.',fx:{cash_d:-3e6,subs_d:14000,arpu_d:-1},arcDelta:1},
        {l:'Keep the brand prestige-led',desc:'Better halo, less gross-add urgency.',fx:{cash_d:-2e6,brand_d:3,arpu_d:1},arcDelta:1},
      ]},
      {head:'The sports rights strategy peaks',body:'Fans know your brand. The final call is whether to bank the equity or keep feeding the machine.',opts:[
        {l:'Milk the momentum with one more surge',desc:'Convert buzz into a national land-grab.',fx:{cash_d:-4e6,subs_d:18000,brand_d:2},arcDelta:1,arcComplete:true},
        {l:'Take the brand lift and refocus',desc:'Lock in reputation and economics.',fx:{rep_d:2,brand_d:2,cash_d:3e6},arcDelta:1,arcComplete:true},
      ]},
    ],
    payoff:{brand_d:4,rep_d:2},
  },
  rural_subsidy:{
    id:'rural_subsidy',
    label:'Rural Subsidy Push',
    desc:'Trade capex discipline for regulatory protection and overlooked growth.',
    color:C.amber,
    duration:3,
    passive:{value:.12,gov:10},
    milestones:[
      {head:'A rural subsidy framework is forming',body:'Whitehall wants commitments before support terms are final.',opts:[
        {l:'Commit to broad rural coverage',desc:'Better subsidy odds, heavier capex path.',fx:{cash_d:-5e6,cov_d:1.4,gov_d:2},arcDelta:1},
        {l:'Bid for a focused cluster strategy',desc:'Smarter economics, smaller political win.',fx:{cash_d:-2e6,cov_d:.8,gov_d:1},arcDelta:1},
        {l:'Lobby for softer milestones',desc:'Preserve cash, weaker public story.',fx:{gov_d:-1,rep_d:-1},arcDelta:1},
      ]},
      {head:'Local councils want visible progress',body:'The programme is real now, but mast access and local politics are slowing delivery.',opts:[
        {l:'Spend to accelerate permits',desc:'Keeps momentum and goodwill high.',fx:{cash_d:-4e6,cov_d:1.2,gov_d:1,rep_d:1},arcDelta:1},
        {l:'Stage the rollout around easier wins',desc:'Looks clever but invites scrutiny.',fx:{cash_d:-1e6,cov_d:.6,rep_d:-1},arcDelta:1,followUp:'rural_audit'},
        {l:'Bring in a JV partner',desc:'Less control, lighter capital burden.',fx:{cash_d:3e6,cov_d:.8,brand_d:-1},arcDelta:1},
      ]},
      {head:'The subsidy push reaches decision day',body:'The board wants either a disciplined finish or a final shove to lock political credit.',opts:[
        {l:'Finish with a national proof-point',desc:'Expensive, but powerful with regulators.',fx:{cash_d:-4e6,cov_d:1.8,gov_d:2,rep_d:2},arcDelta:1,arcComplete:true},
        {l:'Bank the subsidy and stop at good-enough',desc:'Take the cash and accept some criticism.',fx:{cash_d:6e6,rep_d:-1,gov_d:1},arcDelta:1,arcComplete:true},
      ]},
    ],
    payoff:{gov_d:2,rep_d:1,cov_d:1},
  },
  takeover_defense:{
    id:'takeover_defense',
    label:'Takeover Defense',
    desc:'Build a tougher balance sheet and sharper story before predators move.',
    color:C.violet,
    duration:3,
    passive:{cash:3e6,rep:1},
    milestones:[
      {head:'Advisers smell a potential bid',body:'The board wants credible defenses before rumours hit the front pages.',opts:[
        {l:'Run a hard balance-sheet defense',desc:'Raise confidence with lenders and the board.',fx:{cash_d:6e6,debt_d:-6e6,rep_d:1},arcDelta:1},
        {l:'Launch a public independence narrative',desc:'Brand boost with higher press risk.',fx:{brand_d:3,rep_d:1},arcDelta:1},
        {l:'Quietly sound out friendly capital',desc:'Less drama, more optionality.',fx:{cash_d:4e6,rep_d:1},arcDelta:1},
      ]},
      {head:'Rumours reach the market',body:'Analysts and rivals are gaming out your future. The market wants a response.',opts:[
        {l:'Promise an aggressive standalone plan',desc:'Good for momentum, tougher to execute.',fx:{brand_d:2,subs_d:8000,rep_d:1},arcDelta:1},
        {l:'Defend value through buybacks and cash discipline',desc:'Improves board trust, slows growth.',fx:{cash_d:-5e6,rep_d:2},arcDelta:1},
        {l:'Leak that you have options too',desc:'Raises intrigue and feud heat.',fx:{rep_d:1,brand_d:1},arcDelta:1,followUp:'deal_rumour'},
      ]},
      {head:'The takeover defense reaches its test',body:'The board is ready to judge whether the campaign bought freedom or just postponed the problem.',opts:[
        {l:'Use the stronger footing to attack again',desc:'Turn defense into a market statement.',fx:{cash_d:-4e6,subs_d:12000,brand_d:2,rep_d:1},arcDelta:1,arcComplete:true},
        {l:'Lock in stability and credibility',desc:'Take the quieter win.',fx:{cash_d:7e6,debt_d:-8e6,rep_d:2},arcDelta:1,arcComplete:true},
      ]},
    ],
    payoff:{cash_d:6e6,rep_d:2},
  },
};

const REGIONS=[
  {id:'london',label:'London', bias:'network', col:'#38c8ff', localTrait:'High-value urban usage', businessDensity:92, regulatoryPressure:48, basePressure:58},
  {id:'south_east',label:'South East', bias:'commercial', col:'#22e06b', localTrait:'Retail-rich commuter belt', businessDensity:74, regulatoryPressure:38, basePressure:42},
  {id:'south_west',label:'South West', bias:'regulatory', col:'#00e5cc', localTrait:'Patchy coverage and tourism swings', businessDensity:44, regulatoryPressure:61, basePressure:40},
  {id:'midlands',label:'Midlands', bias:'commercial', col:'#7dff7a', localTrait:'Distribution and SME corridor', businessDensity:68, regulatoryPressure:41, basePressure:44},
  {id:'north',label:'North', bias:'value', col:'#f5a72a', localTrait:'Price-sensitive volume market', businessDensity:56, regulatoryPressure:37, basePressure:46},
  {id:'scotland',label:'Scotland', bias:'regulatory', col:'#a374ff', localTrait:'Political scrutiny and sparse build-outs', businessDensity:49, regulatoryPressure:66, basePressure:50},
  {id:'wales',label:'Wales', bias:'regulatory', col:'#ff7f50', localTrait:'Rural obligations bite hard here', businessDensity:36, regulatoryPressure:72, basePressure:48},
  {id:'n_ireland',label:'N. Ireland', bias:'network', col:'#ffcc38', localTrait:'Fragile capacity and local press heat', businessDensity:33, regulatoryPressure:58, basePressure:45},
];

const REGIONAL_CONTROL_STATES={
  contested:{label:'CONTESTED',col:C.amber},
  defended:{label:'DEFENDED',col:C.teal},
  dominant:{label:'DOMINANT',col:C.green},
};

const RIVAL_SIGNATURE_LIBRARY={
  local_undercut:{label:'Local Undercut',frontType:'rival',preview:'Rival cuts prices in a target region to force a response.'},
  enterprise_raid:{label:'Enterprise Raid',frontType:'commercial',preview:'Rival poaches a strategic business account.'},
  handset_exclusive:{label:'Handset Exclusive',frontType:'rival',preview:'Rival locks a high-demand device launch.'},
  mast_race:{label:'Mast Race',frontType:'network',preview:'Rival accelerates build permits in your growth region.'},
  press_hit:{label:'Press Hit',frontType:'regulatory',preview:'Rival amplifies negative coverage and compliance questions.'},
};

// ─── Staff pool ───────────────────────────────────────────────────────────────
const STAFF_POOL=[
  {id:'s1',name:'Sarah Chen',  role:'CMO',      salary:2e6, brandMult:.15, subsBoost:.04, desc:'Former Nike exec. Brand building specialist.'},
  {id:'s2',name:'James Wright',role:'CTO',      salary:2.5e6,qualMult:.2,  covBoost:.02, desc:'BT veteran. Network architecture expert.'},
  {id:'s3',name:'Priya Patel', role:'CFO',      salary:1.8e6,debtMult:.08, cashMult:.05, desc:'Goldman Sachs background. Debt restructuring.'},
  {id:'s4',name:'Tom Hargreaves',role:'COO',    salary:2.2e6,churnMult:.12,opexMult:.06, desc:'Operations genius. Reduces churn and costs.'},
  {id:'s5',name:'Zoe Barnes',  role:'Head Sales',salary:1.5e6,subsMult:.08,arpuBoost:3,  desc:'Aggressive B2B closer. Enterprise contracts.'},
  {id:'s6',name:'Marcus Webb', role:'Regulator',salary:1.6e6,govBoost:.15, fineReduce:.4,desc:'Ex-Oftel. Navigates regulatory environment.'},
  {id:'s7',name:'Nina Foster', role:'PR Director',salary:1.4e6,repMult:.2, crisisReduce:.3,desc:'Crisis comms expert. Protects reputation.'},
  {id:'s8',name:'Dev Sharma',  role:'Product',  salary:1.6e6,arpuBoost:5, loyaltyBoost:.1,desc:'Smartphone era product visionary.'},
];

// ─── Actions ─────────────────────────────────────────────────────────────────
const ACTIONS={
  tv:       {cat:'Grow',  icon:'📺',name:'TV Campaign',      desc:'Mass-market TV blitz. Big reach.',                  cost:12e6, sd:.09,bd:7, ad:0, cd:0,qd:0,ud:-.2,dd:0,rep:true},
  digital:  {cat:'Grow',  icon:'💻',name:'Digital Marketing',desc:'Social and search targeting.',                      cost:4e6,  sd:.05,bd:3, ad:0, cd:0,qd:0,ud:-.1,dd:0,rep:true},
  sponsor:  {cat:'Grow',  icon:'⚽',name:'Sports Sponsorship',desc:'Stadium naming rights. Huge brand.',               cost:20e6, sd:.04,bd:15,ad:0, cd:0,qd:0,ud:-.3,dd:0,rep:false},
  retail:   {cat:'Grow',  icon:'🏪',name:'50 New Stores',    desc:'High-street retail expansion.',                     cost:16e6, sd:.09,bd:4, ad:0, cd:0,qd:0,ud:0, dd:0,rep:false},
  price_cut:{cat:'Grow',  icon:'💸',name:'Tariff Price War', desc:'Slash prices. Massive subs, low ARPU.',             cost:0,    sd:.24,bd:-4,ad:-11,cd:0,qd:0,ud:-.5,dd:0,rep:true},
  enterprise:{cat:'Grow', icon:'🏢',name:'Enterprise Sales', desc:'B2B force. Corporate contracts, high ARPU.',        cost:14e6, sd:.05,bd:5, ad:13,cd:0,qd:0,ud:-.8,dd:0,rep:true},
  mvno:     {cat:'Grow',  icon:'🤝',name:'MVNO Wholesale',   desc:'Sell network access. Passive revenue.',             cost:0,    sd:.12,bd:2, ad:-8,cd:0,qd:0,ud:0, dd:0,rep:false},
  loyalty:  {cat:'Grow',  icon:'🎁',name:'Loyalty Scheme',   desc:'Rewards and perks. Kills churn.',                   cost:9e6,  sd:.02,bd:5, ad:4, cd:0,qd:0,ud:-1.3,dd:0,rep:true},
  handsets: {cat:'Grow',  icon:'📲',name:'Handset Subsidies',desc:'Heavy subsidies lock subscribers in.',              cost:22e6, sd:.08,bd:4, ad:5, cd:0,qd:0,ud:-.9,dd:0,rep:true},
  roaming:  {cat:'Grow',  icon:'✈',name:'EU Roaming Deal',  desc:'Business traveller attraction.',                    cost:7e6,  sd:.03,bd:4, ad:7, cd:0,qd:0,ud:-.4,dd:0,rep:false},
  urban:    {cat:'Build', icon:'🗼',name:'Urban Mast Build', desc:'Dense city coverage. Huge addressable market.',     cost:28e6, sd:0,  bd:2, ad:0, cd:4,qd:2,ud:-.3,dd:0,rep:true},
  rural:    {cat:'Build', icon:'📡',name:'Rural Coverage',   desc:'Rural expansion. Regulatory goodwill.',             cost:18e6, sd:0,  bd:4, ad:0, cd:6,qd:0,ud:0, dd:0,rep:true},
  capacity: {cat:'Build', icon:'⚡',name:'Capacity Upgrade', desc:'Kill congestion. Better speeds.',                   cost:14e6, sd:0,  bd:2, ad:3, cd:0,qd:3,ud:-.5,dd:0,rep:true},
  jv:       {cat:'Build', icon:'🔗',name:'Network JV',       desc:'Share infra with rival. Earns £8M.',               cost:-8e6, sd:0,  bd:-1,ad:0, cd:2,qd:0,ud:0, dd:0,rep:false},
  fibre:    {cat:'Build', icon:'🌐',name:'Fibre Backhaul',   desc:'Replace microwave with fibre. Quality.',            cost:24e6, sd:0,  bd:3, ad:0, cd:0,qd:4,ud:-.4,dd:0,rep:false},
  rd:       {cat:'Build', icon:'🔬',name:'R&D Lab',          desc:'Patents and next-gen research.',                    cost:9e6,  sd:0,  bd:3, ad:0, cd:0,qd:1,ud:0, dd:0,rep:true},
  loan:     {cat:'Finance',icon:'🏦',name:'Bank Loan £30M',  desc:'Short-term debt at 7% annual.',                    cost:-30e6,sd:0,  bd:0, ad:0, cd:0,qd:0,ud:0, dd:30e6,rep:true},
  bonds:    {cat:'Finance',icon:'📄',name:'Bond Issue £80M', desc:'Corporate bonds. Large capital raise.',             cost:-80e6,sd:0,  bd:-2,ad:0, cd:0,qd:0,ud:0, dd:80e6,rep:false},
  equity:   {cat:'Finance',icon:'📈',name:'Rights Issue £50M',desc:'Equity raise. No interest cost.',                 cost:-50e6,sd:0,  bd:-1,ad:0, cd:0,qd:0,ud:0, dd:0,rep:false},
  towers:   {cat:'Finance',icon:'🏗',name:'Sell Towers £45M',desc:'Sale and leaseback of mast portfolio.',            cost:-45e6,sd:0,  bd:-2,ad:0, cd:-3,qd:0,ud:.2,dd:0,rep:false},
  paydebt:  {cat:'Finance',icon:'💳',name:'Pay Debt £25M',   desc:'Reduce debt. Cut interest burden.',                cost:25e6, sd:0,  bd:2, ad:0, cd:0,qd:0,ud:0, dd:-25e6,rep:true},
  costcut:  {cat:'Finance',icon:'✂',name:'Cost Restructure', desc:'Freeze pay, cut contractors. Saves £6M opex.',     cost:-6e6, sd:-.02,bd:-5,ad:0,cd:0,qd:-1,ud:.6,dd:0,rep:false},
  cs:       {cat:'Finance',icon:'🎧',name:'Customer Service', desc:'Invest in support. Churn collapses.',              cost:5e6,  sd:0,  bd:3, ad:1, cd:0,qd:0,ud:-.9,dd:0,rep:true},
  lobby:    {cat:'Gov',   icon:'🏛',name:'Lobby Government', desc:'Political relationships. Regulatory protection.',   cost:8e6,  sd:0,  bd:2, ad:0, cd:0,qd:0,ud:0, dd:0,rep:true,gov:3},
  compliance:{cat:'Gov',  icon:'📋',name:'Compliance Team',  desc:'Dedicated regulatory team. Avoid fines.',          cost:6e6,  sd:0,  bd:1, ad:0, cd:0,qd:0,ud:0, dd:0,rep:true,gov:2},
  charity:  {cat:'Gov',   icon:'💝',name:'Community Fund',   desc:'Public goodwill. Brand and government favour.',    cost:4e6,  sd:0,  bd:6, ad:0, cd:0,qd:0,ud:-.2,dd:0,rep:true,gov:1},
  spectrum_bid:{cat:'Gov',icon:'📻',name:'Spectrum Auction', desc:'Opens the spectrum bidding room.',                  cost:0,    sd:0,  bd:0, ad:0, cd:0,qd:0,ud:0, dd:0,rep:true,special:'auction'},
  ma_scan:  {cat:'Gov',   icon:'🤝',name:'M&A Scout',        desc:'Identify acquisition targets or suitors.',         cost:5e6,  sd:0,  bd:0, ad:0, cd:0,qd:0,ud:0, dd:0,rep:true,special:'ma'},
  // ── 5G era actions (2019+) ──────────────────────────────────────────────────
  iot_platform:{cat:'Grow',icon:'🔌',name:'IoT Platform',    desc:'Smart cities, fleet tracking, utility deals. Business ARPU rocket.',cost:28e6,sd:.03,bd:5,ad:18,cd:0,qd:1,ud:-.4,dd:0,rep:false},
  private_net:{cat:'Build',icon:'🏭',name:'Private 5G Net',  desc:'Dedicated enterprise 5G slices. Premium contracts.', cost:35e6,sd:.02,bd:6,ad:22,cd:0,qd:3,ud:-.5,dd:0,rep:false},
  spectrum_refarming:{cat:'Build',icon:'🔄',name:'Spectrum Re-farm',desc:'Repurpose 3G bands for 5G. Cheap capacity boost.',cost:12e6,sd:0,bd:1,ad:0,cd:3,qd:4,ud:-.3,dd:0,rep:false},
  esim_push:{cat:'Grow',  icon:'💾',name:'eSIM Push',        desc:'Remove SIM barriers. Easier switching — but higher churn risk.',cost:8e6,sd:.07,bd:4,ad:2,cd:0,qd:0,ud:.3,dd:0,rep:false},
  // ── Device manufacturing actions (1997+) ───────────────────────────────────
  device_rd:   {cat:'Build',icon:'📱',name:'Device R&D',      desc:'Invest in next-gen device. Launches or upgrades your handset program.',cost:0,sd:0,bd:3,ad:0,cd:0,qd:0,ud:0,dd:0,rep:true,special:'device_rd'},
  device_scale:{cat:'Build',icon:'🏭',name:'Scale Manufacturing',desc:'Expand device production capacity. Required to serve large subscriber bases.',cost:20e6,sd:.04,bd:2,ad:0,cd:0,qd:0,ud:-.2,dd:0,rep:true},
  device_license:{cat:'Finance',icon:'📜',name:'License Device IP',desc:'License your handset brand to a third party. Passive royalty, no manufacturing risk.',cost:0,sd:0,bd:-1,ad:2,cd:0,qd:0,ud:.3,dd:0,rep:false,special:'device_license'},
  open_ran:  {cat:'Build',icon:'📶',name:'Open RAN',         desc:'Virtualised network. High upfront, huge long-term savings.',cost:45e6,sd:0,bd:4,ad:0,cd:2,qd:5,ud:-.4,dd:0,rep:false},
};
const CATS=['Grow','Build','Finance','Gov'];

// ─── Synergy combos ───────────────────────────────────────────────────────────
const SYNERGIES={
  'digital+loyalty':    {label:'Digital Retention',  bonus:'+3% sub growth',         subsBonus:.03},
  'enterprise+roaming': {label:'Corporate Pack',      bonus:'+£6 ARPU',               arpuBonus:6},
  'tv+retail':          {label:'Brand Blitz',         bonus:'+8 brand',               brandBonus:8},
  'sponsor+tv':         {label:'Mega Brand',          bonus:'+12 brand',              brandBonus:12},
  'enterprise+tv':      {label:'Full Court Press',    bonus:'+£4 ARPU',               arpuBonus:4},
  'urban+capacity':     {label:'Network Supremacy',   bonus:'+3% coverage',           covBonus:3},
  'fibre+urban':        {label:'City Grid',           bonus:'+2 quality',             qualBonus:2},
  'cs+loyalty':         {label:'Retention Wall',      bonus:'-0.5% churn',            churnBonus:-.5},
  'compliance+lobby':   {label:'Regulatory Shield',   bonus:'+25 gov relations',      govBonus:25},
  'fibre+rd':           {label:'Future Network',      bonus:'+3 quality',             qualBonus:3},
  'handsets+loyalty':   {label:'Golden Handcuffs',    bonus:'-1% churn',              churnBonus:-1},
  'price_cut+retail':   {label:'Volume Play',         bonus:'+5% sub growth',         subsBonus:.05},
  'capacity+rural':     {label:'Full Coverage',       bonus:'+4% coverage',           covBonus:4},
  'enterprise+mvno':    {label:'B2B Empire',          bonus:'+£5 ARPU',               arpuBonus:5},
  'iot_platform+private_net':{label:'5G Enterprise Stack',bonus:'+£10 ARPU',          arpuBonus:10},
  'open_ran+capacity':  {label:'Network Efficiency',   bonus:'+4 quality',             qualBonus:4},
  'esim_push+digital':  {label:'Digital First',        bonus:'+5% sub growth',         subsBonus:.05},
  'spectrum_refarming+urban':{label:'5G City Blitz',   bonus:'+3% coverage',           covBonus:3},
  'iot_platform+enterprise':{label:'Full B2B Suite',   bonus:'+£12 ARPU',              arpuBonus:12},
  'device_rd+enterprise':    {label:'Business Handset Deal', bonus:'+£8 ARPU',             arpuBonus:8},
  'device_rd+urban':         {label:'Network Showcase',      bonus:'+10 brand',            brandBonus:10},
  'device_rd+iot_platform':  {label:'Full Device Stack',     bonus:'+£14 ARPU',            arpuBonus:14},
  'device_rd+loyalty':       {label:'Device Loyalty Pack',   bonus:'-1.5% churn',          churnBonus:-1.5},
  'device_scale+handsets':   {label:'Volume Offensive',      bonus:'+7% sub growth',       subsBonus:.07},
  'device_rd+private_net':   {label:'Enterprise Device Net', bonus:'+£18 ARPU',            arpuBonus:18},
};

function getActiveSynergies(selSet){
  const arr=Array.from(selSet),found=[];
  for(let i=0;i<arr.length;i++) for(let j=i+1;j<arr.length;j++){
    const key=[arr[i],arr[j]].sort().join('+');
    if(SYNERGIES[key]) found.push({key,...SYNERGIES[key]});
  }
  return found;
}

// ─── Achievements ─────────────────────────────────────────────────────────────
const ACHIEVEMENT_DEFS=[
  {id:'first_500k',   icon:'📱', label:'Half a Million',   desc:'Reach 500K subscribers'},
  {id:'first_million',icon:'💎', label:'Million Club',      desc:'Reach 1M subscribers'},
  {id:'five_million', icon:'🌟', label:'National Operator', desc:'Reach 5M subscribers'},
  {id:'market_leader',icon:'👑', label:'Market Leader',     desc:'Hold #1 market position'},
  {id:'first_3g',     icon:'📡', label:'3G Pioneer',        desc:'First operator to reach 3G'},
  {id:'first_4g',     icon:'🚀', label:'4G Vanguard',       desc:'First operator to reach 4G'},
  {id:'first_5g',     icon:'⚡', label:'5G Pathfinder',     desc:'First operator to reach 5G'},
  {id:'debt_free',    icon:'💚', label:'Debt Free',         desc:'Eliminate all debt'},
  {id:'brand_power',  icon:'⭐', label:'Brand Powerhouse',  desc:'Reach 90+ brand score'},
  {id:'cash_mountain',icon:'💰', label:'Cash Mountain',     desc:'Hold £500M+ cash'},
  {id:'crisis_hero',  icon:'🛡', label:'Crisis Survivor',   desc:'Survived a crisis event'},
  {id:'acquisitor',   icon:'🤝', label:'Takeover Tycoon',   desc:'Acquired a competitor'},
  {id:'synergy_king', icon:'⚡', label:'Synergy King',      desc:'Triggered 5 action synergies'},
  {id:'decade_run',   icon:'📅', label:'Decade Strong',     desc:'Survived 10 years (40 turns)'},
  {id:'device_pioneer',icon:'📱', label:'Device Pioneer',    desc:'Launch your first own-brand handset'},
  {id:'handset_empire',icon:'🏆', label:'Handset Empire',    desc:'Reach Generation 5 UltraPhone'},
  {id:'recall_survivor',icon:'🛡',label:'Recall Survivor',   desc:'Survived a battery recall crisis'},
  {id:'full_stack',    icon:'⚡', label:'Full Stack',         desc:'Gen 5 device + IoT + 5G simultaneously'},
];


// ─── AI helper ───────────────────────────────────────────────────────────────
async function aiCall(prompt, maxTokens=600){
  try{
    const r=await fetch('https://api.anthropic.com/v1/messages',{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({model:'claude-sonnet-4-20250514',max_tokens:maxTokens,
        messages:[{role:'user',content:prompt}]})
    });
    const d=await r.json();
    return d.content[0].text.trim();
  }catch(e){ return null; }
}

async function aiJSON(prompt, maxTokens=800){
  const txt=await aiCall(prompt,maxTokens);
  if(!txt) return null;
  try{ return JSON.parse(txt.replace(/```json\n?|```/g,'').trim()); }
  catch{ return null; }
}

// Streaming AI call — calls onChunk(partialText) as tokens arrive
async function aiStream(prompt, maxTokens=300, onChunk){
  try{
    const r=await fetch('https://api.anthropic.com/v1/messages',{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({model:'claude-sonnet-4-20250514',max_tokens:maxTokens,stream:true,
        messages:[{role:'user',content:prompt}]})
    });
    const reader=r.body.getReader();
    const decoder=new TextDecoder();
    let full='';
    while(true){
      const {done,value}=await reader.read();
      if(done) break;
      const chunk=decoder.decode(value);
      const lines=chunk.split('\n').filter(l=>l.startsWith('data: '));
      for(const line of lines){
        try{
          const json=JSON.parse(line.slice(6));
          if(json.type==='content_block_delta'&&json.delta?.text){
            full+=json.delta.text;
            onChunk(full);
          }
        }catch{}
      }
    }
    return full||null;
  }catch(e){ return null; }
}

// Build a compact narrative context string from game history
function buildNarrativeContext(hist, co, rivals, yr, q, lastQ, activeArc, usedActions){
  if(!co) return '';
  const recentHistory=hist.slice(-6);
  const trend=recentHistory.length>=2
    ? (recentHistory[recentHistory.length-1].subs > recentHistory[0].subs ? 'growing' : 'shrinking')
    : 'early stage';
  const leader=rivals&&rivals.length? [...rivals].sort((a,b)=>b.subs-a.subs)[0] : null;
  const ahead=leader&&leader.subs>co.subs;
  const bigActions=Array.from(usedActions||[]).slice(-5).map(id=>ACTIONS[id]?.name).filter(Boolean);
  const arcNote=activeArc?.id?`Active big bet: ${BIG_BET_LIBRARY[activeArc.id]?.label||activeArc.id} (stage ${(activeArc.progress||0)+1}).`:'No active big bet.';
  const deviceNote=co._deviceActive?`Own device: Gen ${co._deviceGen} at DQ ${co._deviceDQ}.`:'No device program.'
  const recentQNote=lastQ?`Last quarter: ${fN(lastQ.newSubs)} joined, ${fN(lastQ.lost)} churned, net flow ${fC(lastQ.netF)}.`:'';
  return `NARRATIVE CONTEXT: ${yr} Q${q}. ${co.name} is ${trend} with ${fN(co.subs)} subscribers (${((co.subs/(MKT[yr]||84e6))*100).toFixed(1)}% share). Cash: ${fC(co.cash)}. Debt: ${fC(co.debt)}. Tech: ${co.tech}. Brand: ${Math.round(co.brand)}/100. Churn: ${co.churn.toFixed(1)}%. ${ahead?`${leader.name} leads with ${fN(leader.subs)} subs.`:'You are market leader.'} Recent actions: ${bigActions.join(', ')||'none'}. ${arcNote} ${deviceNote} ${recentQNote}`.trim();
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
const fC=n=>{if(n==null)return'£—';const s=n<0?'-':'',a=Math.abs(n);if(a>=1e9)return`${s}£${(a/1e9).toFixed(2)}B`;if(a>=1e6)return`${s}£${(a/1e6).toFixed(1)}M`;if(a>=1e3)return`${s}£${(a/1e3).toFixed(0)}K`;return`${s}£${a.toFixed(0)}`;};
const fN=n=>{if(!n&&n!==0)return'—';if(n>=1e6)return`${(n/1e6).toFixed(2)}M`;if(n>=1e3)return`${(n/1e3).toFixed(1)}K`;return Math.round(n).toLocaleString();};
const cl=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
const rnd=(lo,hi)=>lo+Math.random()*(hi-lo);

function calcSimLegacy(co,yr){
  const mkt=MKT[yr]||84e6,c={...co};
  c.revenue=c.subs*c.arpu*3;
  c.opex=2400000+c.subs*5+c.cov*80000;
  c.interest=c.debt*0.0125;
  c.ebitda=c.revenue-c.opex;
  c.flow=c.ebitda-c.interest;
  const tm={'1G':.032,'2G':.05,'2.5G':.065,'3G':.08,'3.5G':.095,'4G':.12}[c.tech]||.032;
  const addr=mkt*(c.cov/100),unc=Math.max(0,addr-c.subs);
  const bf=Math.max(.35,c.brand/80),qf=Math.max(.4,c.qual/7);
  c.organic=Math.max(120,Math.floor(unc*tm*bf*qf));
  c.churnN=Math.floor(c.subs*(c.churn/100));
  c.mktShare=(c.subs/mkt)*100;
  c.mkt=mkt; c.opex_raw=c.opex; c.interest_raw=c.interest;
  return c;
}

function growRivalLegacy(r,yr,playerTech,playerActions){
  const mkt=MKT[yr]||84e6;
  const cap=mkt*(0.15+r.agg*0.22);
  const tm={'1G':.025,'2G':.042,'2.5G':.055,'3G':.07,'3.5G':.088,'4G':.11}[r.tech]||.025;
  // Reactivity: if player cut prices, rivals respond aggressively
  const aggBoost=playerActions?.has('price_cut')?1.15:1;
  r.subs=Math.min(r.subs+Math.floor(Math.max(0,cap-r.subs)*tm*(1+rnd(-.1,.1))*aggBoost),cap);
  r.arpu=Math.min(r.arpu+.4+rnd(-.2,.3),82);
  // If player price-warred, rival cuts ARPU to compete
  if(playerActions?.has('price_cut')&&Math.random()<.5) r.arpu=Math.max(30,r.arpu-rnd(2,6));
  // Tech upgrade schedule — accelerate if player just upgraded past them
  const techOrder=['1G','2G','2.5G','3G','3.5G','4G'];
  const playerIdx=techOrder.indexOf(playerTech||'1G');
  const rivalIdx=techOrder.indexOf(r.tech);
  const behindBy=playerIdx-rivalIdx;
  const upgradeChance=behindBy>1?0.4:behindBy===1?0.2:0; // chance to catch up
  const autoUpgrade=(yr>=1997&&r.tech==='1G')||(yr>=2000&&r.tech==='2G')||(yr>=2003&&r.tech==='2.5G')||(yr>=2007&&r.tech==='3G')||(yr>=2013&&r.tech==='3.5G')||(yr>=2021&&r.tech==='4G');
  if(autoUpgrade||(behindBy>0&&Math.random()<upgradeChance)){
    const cur=techOrder.indexOf(r.tech);
    if(cur<techOrder.length-1) r.tech=techOrder[cur+1];
    r.lastMove=`Upgraded to ${r.tech}`;
  } else if(playerActions?.has('tv')||playerActions?.has('sponsor')){
    r.lastMove=r.agg>.8?'Launched counter-campaign':'Monitoring market closely';
  } else if(playerActions?.has('urban')||playerActions?.has('rural')){
    r.lastMove='Accelerating network build';
  }
  return r;
}

// Layered strategy sim helpers. These intentionally shadow the simpler
// early-game formulas above so the existing UI can migrate without a full rewrite.
function getActionMeta(id){
  return {...ACTIONS[id], ...(ACTION_OVERRIDES[id]||{})};
}

function eraSegmentShares(yr){
  if(yr<1998) return {consumer:.42,business:.33,value:.25};
  if(yr<2004) return {consumer:.48,business:.24,value:.28};
  if(yr<2009) return {consumer:.5,business:.2,value:.3};
  if(yr<2019) return {consumer:.52,business:.17,value:.31};
  // 5G era: business/IoT grows sharply, value shrinks as market matures
  if(yr<2025) return {consumer:.50,business:.28,value:.22};
  return {consumer:.48,business:.34,value:.18};
}

function ensureInitiative(init){
  return {
    id:init.id,
    name:init.name,
    type:init.type||'initiative',
    targetSystem:init.targetSystem||'commercial',
    remaining:init.remaining??init.duration??1,
    duration:init.duration??1,
    segmentEffects:init.segmentEffects||{},
    brandPulse:init.brandPulse||0,
    qualityPulse:init.qualityPulse||0,
    coveragePulse:init.coveragePulse||0,
    capacityAdd:init.capacityAdd||0,
    arpuShift:init.arpuShift||0,
    churnShift:init.churnShift||0,
    cashPulse:init.cashPulse||0,
    debtAdd:init.debtAdd||0,
    govPulse:init.govPulse||0,
    repPulse:init.repPulse||0,
    techProgress:init.techProgress||0,
  };
}

function createInitiative(id, source='player'){
  const meta=getActionMeta(id);
  return ensureInitiative({
    id,
    name:meta.name,
    type:meta.type,
    targetSystem:meta.targetSystem,
    duration:meta.duration||1,
    remaining:meta.duration||1,
    segmentEffects:meta.segmentEffects,
    brandPulse:meta.brandPulse,
    qualityPulse:meta.qualityPulse,
    coveragePulse:meta.coveragePulse,
    capacityAdd:meta.capacityAdd,
    arpuShift:meta.arpuShift,
    churnShift:meta.churnShift,
    cashPulse:meta.cashPulse,
    debtAdd:meta.debtAdd,
    govPulse:meta.govPulse,
    repPulse:meta.repPulse,
    techProgress:meta.techProgress,
    source,
  });
}

function getTechTier(tech){
  return TECH_ORDER.indexOf(tech)+1;
}

function getBaseCapacity(tech,cov){
  return Math.max(80000,Math.round((TECH_CAPACITY[tech]||250000)*(0.55+cov/100)));
}

function sumDemandProfiles(...profiles){
  return profiles.reduce((acc,profile)=>{
    Object.entries(profile||{}).forEach(([segment,val])=>{
      acc[segment]=(acc[segment]||0)+val;
    });
    return acc;
  },{consumer:0,business:0,value:0});
}

function getOfferMaps(offerConfig){
  const price=PRICE_POSTURES[offerConfig?.pricePosture]||PRICE_POSTURES.balanced;
  const device=DEVICE_SUBSIDIES[offerConfig?.deviceSubsidy]||DEVICE_SUBSIDIES.launch;
  const service=SERVICE_PROMISES[offerConfig?.servicePromise]||SERVICE_PROMISES.standard;
  return {price,device,service};
}

function applyOfferConfig(company,offerConfig){
  const c=ensureCompanyState(company);
  const {price,device,service}=getOfferMaps(offerConfig||DEFAULT_OFFER_CONFIG);
  c.offerConfig={...(offerConfig||DEFAULT_OFFER_CONFIG)};
  c.commercial.basePrice=Math.max(8,c.commercial.basePrice+(price.basePrice||0));
  c.commercial.arpu=Math.max(8,c.commercial.arpu+(price.arpu||0)+(device.arpu||0));
  c.commercial.brand=cl(c.commercial.brand+(price.brand||0)+(device.brand||0)+(service.brand||0),0,100);
  c.commercial.churn=cl(c.commercial.churn+(service.churn||0),.3,12);
  c.network.quality=cl(c.network.quality+(service.quality||0),1,10);
  c.metrics.cash+=(device.cash||0)+(service.cash||0);
  c._offerDemand=sumDemandProfiles(price.demand,device.demand,service.demand);
  c._offerRisk=device.follow||null;
  return flattenCompanyState(c);
}

function createInitialRegions(){
  return REGIONS.map((region,index)=>({
    ...region,
    share:2.2+index*.22,
    capacity:80+index*3,
    utilization:55+index*4,
    brandMood:48+index*2,
    rivalLeader:index<2?'Vodafone':index<5?'BT Cellnet':'Orange',
    pressure:cl(region.basePressure+(index===0?8:0),8,95),
    level:index===0?'HOT':index<4?'WATCH':'CALM',
    issue:region.bias==='network'?'Congestion complaints':region.bias==='commercial'?'Retail fight opening':region.bias==='value'?'Value churn risk':'Coverage scrutiny',
    controlScore:42-index*2,
    controlState:index<2?'contested':'defended',
    localCooldowns:{},
    incidentRisk:cl(22+index*4,8,80),
    demandPulse:0,
  }));
}

function getControlState(score){
  if(score>=68) return 'dominant';
  if(score>=45) return 'defended';
  return 'contested';
}

function getRegionalControlSummary(regions){
  const list=regions||[];
  const summary={dominant:0,defended:0,contested:0,avgScore:0,hotspots:0};
  if(!list.length) return summary;
  list.forEach(r=>{
    summary[r.controlState]=Math.max(0,(summary[r.controlState]||0)+1);
    if((r.pressure||0)>=72||r.level==='HOT') summary.hotspots+=1;
    summary.avgScore+=r.controlScore||0;
  });
  summary.avgScore=summary.avgScore/list.length;
  return summary;
}

function decayLocalCooldowns(map={}){
  const next={};
  Object.entries(map).forEach(([key,val])=>{
    const rem=(val||0)-1;
    if(rem>0) next[key]=rem;
  });
  return next;
}

function pickRegionalLeader(region,rivals,feudMap={}){
  if(!rivals?.length) return 'You';
  const sorted=[...rivals].sort((a,b)=>{
    const aPref=(a.preferredRegions||[]).includes(region.id)?8:0;
    const bPref=(b.preferredRegions||[]).includes(region.id)?8:0;
    return (b.subs+b.brand*300+b.qual*400+(feudMap[b.id]||0)*7000+bPref*6000)-(a.subs+a.brand*300+a.qual*400+(feudMap[a.id]||0)*7000+aPref*6000);
  });
  return sorted[0]?.name||'You';
}

function refreshRegions(prevRegions,company,rivals,year,marketStance,offerConfig,feudMap={}){
  const c=ensureCompanyState(company);
  const overallShare=(c.subs/Math.max(1,(MKT[year]||84e6)))*100;
  const {price,device,service}=getOfferMaps(offerConfig||DEFAULT_OFFER_CONFIG);
  return (prevRegions?.length?prevRegions:createInitialRegions()).map((region,index)=>{
    const shareBias=region.bias==='network'?(c.qual-5)*.3:region.bias==='commercial'?(c.brand-45)*.06:region.bias==='value'?(40-c.basePrice)*.08:(c.govRel-50)*.03;
    const stanceBias=marketStance==='mass_market'&&region.bias==='value'?1.1:marketStance==='business_defense'&&region.businessDensity>65?.9:marketStance==='premium_push'&&region.businessDensity>70?.7:0;
    const offerBias=(price.demand?.value||0)*(region.bias==='value'?2:.45)+(service.demand?.business||0)*(region.businessDensity/150)+(device.demand?.consumer||0)*.8;
    const utilization=cl(Math.round((c.utilization*100)+(region.bias==='network'?12:region.bias==='regulatory'?-4:0)+(index%2===0?3:-2)),18,99);
    const brandMood=cl(Math.round(c.brand+(service.brand||0)*4+(marketStance==='retention_drive'?4:0)+(region.bias==='commercial'?3:0)-Math.max(0,utilization-84)*.35),10,99);
    const pressure=cl(Math.round(region.basePressure+Math.max(0,utilization-72)*.9+(100-brandMood)*.12+(region.regulatoryPressure-Math.max(40,c.govRel))*.18+(feudMap[Object.keys(feudMap).sort((a,b)=>(feudMap[b]||0)-(feudMap[a]||0))[0]]||0)*2),6,98);
    const level=pressure>76?'HOT':pressure>48?'WATCH':'CALM';
    const issue=region.bias==='network'&&utilization>86?'Capacity redline':region.bias==='commercial'&&brandMood<45?'Retail share slipping':region.bias==='value'?'Discount fighters active':'Regulator asking questions';
    const controlScore=cl(Math.round(50+(overallShare*1.2)+(brandMood-50)*.28-(pressure-40)*.42+(100-utilization)*.18-(region.regulatoryPressure-50)*.25),5,95);
    const controlState=getControlState(controlScore);
    const incidentRisk=cl(Math.round(Math.max(8,pressure*.65+Math.max(0,utilization-74)*.9+(controlState==='contested'?8:controlState==='defended'?2:-4))),5,95);
    const demandPulse=cl(parseFloat((((price.demand?.value||0)+(service.demand?.business||0)*.75+(device.demand?.consumer||0)*.8+((marketStance==='mass_market'&&region.bias==='value')?.25:0))*10).toFixed(1)),-8,15);
    return {
      ...region,
      share:cl(parseFloat((overallShare*.72+region.businessDensity*.018+shareBias+stanceBias+offerBias).toFixed(1)),0.6,45),
      capacity:cl(Math.round(100-utilization+region.businessDensity*.2),18,130),
      utilization,
      brandMood,
      rivalLeader:pickRegionalLeader(region,rivals,feudMap),
      pressure,
      level,
      issue,
      controlScore,
      controlState,
      localCooldowns:region.localCooldowns||{},
      incidentRisk,
      demandPulse,
    };
  });
}

function getDecisionStep(item){
  if(!item) return null;
  if(!item.steps?.length) return item;
  const stepIndex=item.stepIndex||0;
  return {...item,...item.steps[stepIndex],stepIndex};
}

function getDecisionCostLabel(opt){
  const parts=[];
  if(opt.attentionCost) parts.push(`${opt.attentionCost} AP`);
  if(opt.goodwillCost||opt.requiresGoodwill) parts.push(`${opt.goodwillCost||opt.requiresGoodwill} GOODWILL`);
  if(opt.budgetCost) parts.push(fC(opt.budgetCost));
  return parts.join(' | ');
}

function pickBigBetOptions(year){
  const arcs=Object.values(BIG_BET_LIBRARY);
  const start=year%arcs.length;
  return [arcs[start],arcs[(start+1)%arcs.length],arcs[(start+2)%arcs.length]];
}

function buildArcPitchDecision(year){
  const options=pickBigBetOptions(year);
  return {
    id:`arc-pitch-${year}`,
    category:'response',
    decisionType:'big_bet',
    urgent:false,
    preview:'The board wants one major strategic bet for the year.',
    telegraph:'Annual strategy choice',
    rewardPreview:'Choose one arc that will trigger multi-quarter milestone decisions.',
    steps:[
      {
        head:`Board wants a big bet for ${year}`,
        body:'You cannot fund every grand idea. Pick one annual bet that will shape live scenarios, future payoffs, and board expectations.',
        opts:options.map(arc=>({
          l:arc.label,
          desc:arc.desc,
          costTag:`${arc.duration}Q ARC`,
          nextStep:1,
          statePatch:{selectedArcId:arc.id},
        })),
      },
      {
        head:'Set the launch tempo',
        body:'Now choose how hard to push the opening quarter. Harder launches increase upside, but they also burn board patience and cash.',
        opts:[
          {l:'Full tilt launch',desc:'Spend cash and board capital for a fast start.',costTag:'1 GOODWILL',goodwillCost:1,fx:{cash_d:-6e6,brand_d:2,rep_d:1},arcCommitment:'full',arcDelta:1},
          {l:'Measured rollout',desc:'Balanced risk, balanced momentum.',fx:{cash_d:-3e6,rep_d:1},arcCommitment:'steady',arcDelta:1},
          {l:'Quiet incubation',desc:'Keep the option alive with limited downside.',fx:{cash_d:-1e6},arcCommitment:'quiet',arcDelta:1},
        ],
      },
    ],
  };
}

function buildArcMilestoneDecision(activeArc,year,quarter){
  if(!activeArc?.id) return null;
  const arc=BIG_BET_LIBRARY[activeArc.id];
  if(!arc) return null;
  const milestone=arc.milestones[Math.min(activeArc.progress||0,arc.milestones.length-1)];
  if(!milestone) return null;
  return {
    id:`arc-${activeArc.id}-${year}-${quarter}-${activeArc.progress||0}`,
    category:'commercial',
    decisionType:'arc_milestone',
    arcId:activeArc.id,
    urgent:(activeArc.progress||0)>=arc.milestones.length-1,
    preview:`${arc.label} milestone ${(activeArc.progress||0)+1}/${arc.milestones.length}`,
    telegraph:`${arc.label} is active`,
    rewardPreview:'Resolve the milestone to move the annual bet forward.',
    head:milestone.head,
    body:milestone.body,
    opts:milestone.opts.map(opt=>({...opt,arcId:activeArc.id,costTag:opt.costTag||getDecisionCostLabel(opt)})),
  };
}

function flattenCompanyState(c){
  const subs=Object.values(c.segmentSubs||{}).reduce((t,v)=>t+v,0);
  const flow=(c.metrics.ebitda||0)-(c.metrics.interest||0);
  return {
    ...c,
    cash:c.metrics.cash,
    debt:c.metrics.debt,
    reputation:c.metrics.reputation,
    govRel:c.metrics.govRel,
    tech:c.network.tech,
    cov:c.network.coverage,
    qual:c.network.quality,
    capacity:c.network.capacity,
    utilization:c.network.capacity>0?subs/c.network.capacity:1,
    outages:c.network.outages,
    brand:c.commercial.brand,
    arpu:c.commercial.arpu,
    churn:c.commercial.churn,
    basePrice:c.commercial.basePrice,
    segmentShare:c.commercial.segmentShare,
    revenue:c.metrics.revenue||0,
    opex:c.metrics.opex||0,
    interest:c.metrics.interest||0,
    ebitda:c.metrics.ebitda||0,
    flow,
    organic:c.metrics.organic||0,
    churnN:c.metrics.churnN||0,
    mktShare:c.metrics.mktShare||0,
    mkt:c.metrics.mkt||0,
    opex_raw:c.metrics.opex||0,
    interest_raw:c.metrics.interest||0,
    subs,
    strategy:c.strategy||'growth',
  };
}

function ensureCompanyState(co){
  if(!co) return null;
  if(co.metrics&&co.network&&co.commercial) return flattenCompanyState({...co,initiatives:(co.initiatives||[]).map(ensureInitiative)});
  const tech=co.tech||'1G';
  const cov=co.cov??8;
  const subs=co.subs??0;
  const segmentShare=co.segmentShare||DEFAULT_SEGMENT_SHARE;
  const consumerSubs=Math.round(subs*(segmentShare.consumer||DEFAULT_SEGMENT_SHARE.consumer));
  const businessSubs=Math.round(subs*(segmentShare.business||DEFAULT_SEGMENT_SHARE.business));
  return flattenCompanyState({
    id:co.id,
    name:co.name,
    color:co.color||C.teal,
    metrics:{cash:co.cash||0,debt:co.debt||0,reputation:co.reputation??55,govRel:co.govRel??50,revenue:co.revenue||0,opex:co.opex||0,interest:co.interest||0,ebitda:co.ebitda||0,mktShare:co.mktShare||0,mkt:co.mkt||0,organic:co.organic||0,churnN:co.churnN||0},
    network:{tech,coverage:cov,capacity:co.capacity||getBaseCapacity(tech,cov),quality:co.qual||4,outages:co.outages||0,techProgress:co.techProgress||0},
    commercial:{basePrice:co.basePrice||co.arpu||46,arpu:co.arpu||46,brand:co.brand||26,churn:co.churn||3,segmentShare},
    strategy:co.strategy||'growth',
    initiatives:(co.initiatives||[]).map(ensureInitiative),
    segmentSubs:co.segmentSubs||{
      consumer:consumerSubs,
      business:businessSubs,
      value:Math.max(0,subs-consumerSubs-businessSubs),
    },
    profile:co.profile,
    agg:co.agg,
    decisionWeights:co.decisionWeights||{},
    lastMove:co.lastMove||'',
    personality:co.personality,
    preferredRegions:co.preferredRegions||[],
    signatureMoves:co.signatureMoves||[],
    targetRules:co.targetRules||'balanced',
    feudThreshold:co.feudThreshold||2,
    regionalPriorities:co.regionalPriorities||co.preferredRegions||[],
    feud:co.feud||0,
    offerConfig:co.offerConfig||DEFAULT_OFFER_CONFIG,
    marketMomentum:co.marketMomentum||0,
    boardConfidence:co.boardConfidence||50,
    mediaHeat:co.mediaHeat||0,
    intel:co.intel||0,
    responseStreak:co.responseStreak||0,
  });
}

function getInitiativeTotals(company){
  return (company.initiatives||[]).reduce((acc,init)=>{
    acc.brand+=init.brandPulse||0;
    acc.quality+=init.qualityPulse||0;
    acc.coverage+=init.coveragePulse||0;
    acc.capacity+=init.capacityAdd||0;
    acc.arpu+=init.arpuShift||0;
    acc.churn+=init.churnShift||0;
    acc.cash+=init.cashPulse||0;
    acc.debt+=init.debtAdd||0;
    acc.gov+=init.govPulse||0;
    acc.rep+=init.repPulse||0;
    acc.techProgress+=init.techProgress||0;
    Object.entries(init.segmentEffects||{}).forEach(([k,v])=>{acc.segment[k]=(acc.segment[k]||0)+v;});
    return acc;
  },{brand:0,quality:0,coverage:0,capacity:0,arpu:0,churn:0,cash:0,debt:0,gov:0,rep:0,techProgress:0,segment:{consumer:0,business:0,value:0}});
}

function advanceInitiatives(initiatives){
  return (initiatives||[]).map(init=>ensureInitiative({...init,remaining:init.remaining-1})).filter(init=>init.remaining>0);
}

function applyInitiatives(company){
  const c=ensureCompanyState(company);
  const totals=getInitiativeTotals(c);
  c.commercial.brand=cl(c.commercial.brand+totals.brand*0.45,0,100);
  c.network.quality=cl(c.network.quality+totals.quality*0.35,1,10);
  c.network.coverage=cl(c.network.coverage+totals.coverage*0.25,1,99);
  c.network.capacity=Math.max(50000,c.network.capacity+Math.round(totals.capacity*0.45));
  c.commercial.arpu=Math.max(8,c.commercial.arpu+totals.arpu*0.18);
  c.commercial.basePrice=Math.max(8,c.commercial.basePrice+totals.arpu*0.12);
  c.commercial.churn=cl(c.commercial.churn+totals.churn*0.22,.4,12);
  c.metrics.cash+=totals.cash*0.35;
  c.metrics.debt=Math.max(0,c.metrics.debt+totals.debt*0.15);
  c.metrics.govRel=cl(c.metrics.govRel+totals.gov*0.45,0,100);
  c.metrics.reputation=cl(c.metrics.reputation+totals.rep*0.35,0,100);
  c.network.techProgress=(c.network.techProgress||0)+totals.techProgress;
  c._initiativeTotals=totals;
  c.initiatives=advanceInitiatives(c.initiatives);
  return flattenCompanyState(c);
}

function getStrategyEffects(strategy){
  return STRATEGY_POSTURES[strategy]||STRATEGY_POSTURES.growth;
}

function scoreOperatorForSegment(company,segment,year){
  const c=ensureCompanyState(company);
  const seg=SEGMENTS[segment];
  const prof=RIVAL_PROFILES[c.profile]||{priceBias:1,brandBias:1,qualityBias:1};
  const strat=getStrategyEffects(c.strategy);
  const techTier=getTechTier(c.network.tech);
  const priceScore=cl(1.4-(c.commercial.basePrice/65),.25,1.35)*(seg.priceWeight||1)*(prof.priceBias||1);
  const brandScore=(c.commercial.brand/100)*(seg.brandWeight||1)*(prof.brandBias||1);
  const qualityScore=(c.network.quality/10)*(seg.qualityWeight||1)*(prof.qualityBias||1);
  const coverageScore=(c.network.coverage/100)*(seg.coverageWeight||1);
  const techScore=(techTier/6)*(seg.techWeight||1);
  const repScore=((c.metrics.reputation||50)/100)*(seg.repWeight||1);
  const initiativeScore=((c._initiativeTotals?.segment?.[segment])||0)*0.12;
  const offerBoost=((c._offerDemand?.[segment])||0)*0.1;
  const momentumBoost=((c.marketMomentum||0)*0.018)*(segment==='consumer'?1:segment==='business'?.85:.7);
  const intelBoost=((c.intel||0)*0.015)*(segment==='business'?1:.45);
  const mediaDrag=Math.max(0,(c.mediaHeat||0)-2)*0.04*(segment==='consumer'?1:.6);
  const arcBoost=(c.activeArc?.focus===segment?0.08:0)+((c.activeArc?.passive?.[segment])||0)*0.08;
  const strategyBoost=segment==='business'&&c.strategy==='profitability'?0.12:segment==='value'&&c.strategy==='growth'?0.1:c.strategy==='network'&&segment==='consumer'?0.06:0;
  const yearBonus=year>=2007&&segment==='business'&&techTier>=4?0.15:0;
  const deviceBonus=company._deviceActive?(company._deviceSegBoost?.[segment]||0)*0.5:0;
  return Math.max(.05,(priceScore+brandScore+qualityScore+coverageScore+techScore+repScore+initiativeScore+offerBoost+momentumBoost+intelBoost+arcBoost+deviceBonus-mediaDrag+strategyBoost+yearBonus)*(strat.demand||1));
}

function computeMarketDemand(operators,year){
  const mkt=MKT[year]||84e6;
  const segShares=eraSegmentShares(year);
  const demand={};
  Object.keys(SEGMENTS).forEach(segment=>{
    const totalScore=operators.reduce((sum,op)=>sum+scoreOperatorForSegment(op,segment,year),0);
    demand[segment]=operators.map(op=>{
      const score=scoreOperatorForSegment(op,segment,year);
      const segmentMarket=mkt*(segShares[segment]||0);
      const targetShare=totalScore>0?score/totalScore:1/operators.length;
      return {id:op.id||op.name,segment,targetShare,targetSubs:segmentMarket*targetShare,score};
    });
  });
  return {market:mkt,segmentShares:segShares,demand};
}

function applyCapacityConstraints(company){
  const c=ensureCompanyState(company);
  const util=c.capacity>0?c.subs/c.capacity:1;
  let qualityPenalty=0,churnPenalty=0,outageRisk=0;
  if(util>.82){qualityPenalty+=(util-.82)*8;churnPenalty+=(util-.82)*6;}
  if(util>1){qualityPenalty+=(util-1)*16;churnPenalty+=(util-1)*11;outageRisk=Math.min(.55,(util-1)*1.8);}
  c.network.quality=cl(c.network.quality-qualityPenalty,1,10);
  c.commercial.churn=cl(c.commercial.churn+churnPenalty,.4,12);
  if(outageRisk>0&&Math.random()<outageRisk){
    c.network.outages=(c.network.outages||0)+1;
    c.metrics.reputation=cl(c.metrics.reputation-4,0,100);
  }
  return flattenCompanyState(c);
}

function resolveFinancials(company,year,staffCost=0){
  const c=ensureCompanyState(company);
  const strat=getStrategyEffects(c.strategy);
  const util=c.capacity>0?c.subs/c.capacity:1;
  const opex=(2800000+c.subs*5.6+c.network.coverage*70000+(c.network.capacity/50))*(util>1?1+(util-1)*.18:1);
  const rateBase=.0115+(c.metrics.debt>350e6?.004:0)+(c.strategy==='defense'?-0.001:0);
  const interest=c.metrics.debt*rateBase*(strat.debtCost||1);
  c.metrics.revenue=c.subs*c.commercial.arpu*3;
  c.metrics.opex=opex+staffCost;
  c.metrics.interest=interest;
  c.metrics.ebitda=c.metrics.revenue-c.metrics.opex;
  c.metrics.cash+=c.metrics.ebitda-interest;
  c.metrics.mkt=MKT[year]||84e6;
  c.metrics.mktShare=c.metrics.mkt>0?(c.subs/c.metrics.mkt)*100:0;
  return flattenCompanyState(c);
}

function calcSim(co,yr){
  let c=ensureCompanyState(co);
  c=applyCapacityConstraints(c);
  c=resolveFinancials(c,yr,0);
  const mkt=MKT[yr]||84e6;
  const addr=mkt*(c.network.coverage/100);
  const unc=Math.max(0,Math.min(addr,c.network.capacity)-c.subs);
  const tm={'1G':.018,'2G':.028,'2.5G':.04,'3G':.055,'3.5G':.07,'4G':.09}[c.network.tech]||.018;
  const bf=Math.max(.35,c.commercial.brand/90),qf=Math.max(.4,c.network.quality/8.5);
  c.metrics.organic=Math.max(60,Math.floor(unc*tm*bf*qf));
  c.metrics.churnN=Math.floor(c.subs*(c.commercial.churn/100));
  return flattenCompanyState(c);
}

function getRivalFocus(profile,playerActions){
  if(playerActions?.has('price_cut')) return profile==='premium'?'loyalty':'price_cut';
  if(playerActions?.has('urban')||playerActions?.has('capacity')) return profile==='network_first'?'capacity':'urban';
  if(profile==='premium') return 'enterprise';
  if(profile==='network_first') return 'capacity';
  return 'digital';
}

function maybeUpgradeTech(r,yr,playerTech){
  const c=ensureCompanyState(r);
  const playerIdx=TECH_ORDER.indexOf(playerTech||'1G');
  const rivalIdx=TECH_ORDER.indexOf(c.network.tech);
  const behindBy=playerIdx-rivalIdx;
  const autoUpgrade=(yr>=1997&&c.network.tech==='1G')||(yr>=2000&&c.network.tech==='2G')||(yr>=2003&&c.network.tech==='2.5G')||(yr>=2007&&c.network.tech==='3G')||(yr>=2013&&c.network.tech==='3.5G')||(yr>=2021&&c.network.tech==='4G');
  const shouldUpgrade=autoUpgrade||(behindBy>0&&Math.random()<(behindBy>1?.45:.2));
  if(shouldUpgrade){
    const curTech=c.network.tech;
    const next=TECH[curTech]?.next;
    if(next){
      c.network.tech=next;
      c.network.capacity+=Math.round(Math.max(120000,(TECH_CAPACITY[next]-TECH_CAPACITY[curTech])*.35));
      c.network.quality=cl(c.network.quality+(TECH[curTech]?.qual||1),1,10);
      c.lastMove=`Upgraded to ${next}`;
    }
  }
  return flattenCompanyState(c);
}

function buildRivalInitiatives(r,playerActions){
  const focus=getRivalFocus(r.profile,playerActions);
  const ids=[focus];
  if(r.profile==='network_first'&&Math.random()<.55) ids.push('fibre');
  else if(r.profile==='premium'&&Math.random()<.5) ids.push('enterprise');
  else if(Math.random()<.45) ids.push('digital');
  return [...new Set(ids)].map(id=>createInitiative(id,'rival'));
}

function growRival(r,yr,playerTech,playerActions){
  let rival=ensureCompanyState(r);
  rival=applyInitiatives(rival);
  rival=maybeUpgradeTech(rival,yr,playerTech);
  const newInitiatives=buildRivalInitiatives(rival,playerActions);
  rival.initiatives=[...(rival.initiatives||[]),...newInitiatives].slice(-6);
  const focus=newInitiatives[0]?.id;
  if(focus==='price_cut'){
    rival.commercial.basePrice=Math.max(20,rival.commercial.basePrice-2.5);
    rival.commercial.arpu=Math.max(18,rival.commercial.arpu-1.5);
    rival.lastMove='Cut tariffs to defend the value segment';
  }else if(focus==='capacity'||focus==='fibre'||focus==='urban'){
    rival.network.capacity+=focus==='capacity'?280000:180000;
    rival.network.coverage=cl(rival.network.coverage+(focus==='urban'?2:1),1,99);
    rival.lastMove=rival.lastMove||'Accelerating network build';
  }else if(focus==='enterprise'){
    rival.commercial.arpu=Math.min(95,rival.commercial.arpu+1.5);
    rival.lastMove='Pushing corporate contracts';
  }else{
    rival.commercial.brand=cl(rival.commercial.brand+1.2,0,100);
    rival.lastMove=rival.lastMove||'Launched a fresh campaign';
  }
  // Update rival display name for consolidation eras (Orange→EE 2010, BT Cellnet→EE→BT/EE)
  if(r.id) rival.name = getRivalEraName(r.id, yr);
  return flattenCompanyState(rival);
}

function resolveCompetition(player,rivals,year){
  const operators=[ensureCompanyState(player),...rivals.map(ensureCompanyState)];
  const {market,demand}=computeMarketDemand(operators,year);
  const results=new Map();
  operators.forEach(op=>{
    const segSubs={...op.segmentSubs};
    let totalNew=0,totalLost=0;
    Object.keys(SEGMENTS).forEach(segment=>{
      const entry=demand[segment].find(x=>x.id===(op.id||op.name));
      const current=segSubs[segment]||0;
      const target=entry?.targetSubs||current;
      const moveCap=Math.max(600,Math.round((market*(eraSegmentShares(year)[segment]||0))*0.045));
      const delta=cl(Math.round((target-current)*0.12),-moveCap,moveCap);
      const churnBase=current*(op.commercial.churn/100)*(segment==='business'?.75:segment==='value'?1.15:1);
      const retained=Math.max(0,current-Math.round(churnBase));
      const next=Math.max(0,retained+Math.max(0,delta));
      totalNew+=Math.max(0,next-retained);
      totalLost+=Math.max(0,current-retained);
      segSubs[segment]=next;
    });
    results.set(op.id||op.name,{segmentSubs:segSubs,newSubs:totalNew,lost:totalLost});
  });
  return results;
}

function resolveRegulatoryState(company,year){
  const c=ensureCompanyState(company);
  const lowGov=c.metrics.govRel<35;
  const ruralGap=Math.max(0,22-c.network.coverage);
  let pendingFine=0;
  if(lowGov&&Math.random()<.22) pendingFine=Math.round((4e6+ruralGap*350000)/1e6)*1e6;
  if(year>=2000&&c.metrics.govRel>65) c.metrics.reputation=cl(c.metrics.reputation+1.4,0,100);
  if(ruralGap>10&&year>=1999) c.metrics.govRel=cl(c.metrics.govRel-1.5,0,100);
  return {company:flattenCompanyState(c),pendingFine};
}

// ─── UI atoms ────────────────────────────────────────────────────────────────
function Spinner({size=16}){
  return <div style={{width:size,height:size,border:`2px solid ${C.b2}`,borderTopColor:C.teal,borderRadius:'50%'}} className="spin"/>;
}

function Chip({label,col}){
  return <span style={{fontSize:7.5,fontFamily:'DM Mono',color:col,background:`${col}18`,border:`1px solid ${col}28`,padding:'1px 5px',borderRadius:2}}>{label}</span>;
}

function Bar_({val,max,col,inv=false,h=4}){
  const pct=Math.min(100,(inv?(1-val/max):val/max)*100);
  return <div style={{height:h,background:C.b1,borderRadius:2,overflow:'hidden'}}>
    <div style={{height:'100%',width:`${pct}%`,background:col,borderRadius:2,transition:'width .5s ease',boxShadow:`0 0 6px ${col}60`}}/>
  </div>;
}

function Stat({label,val,col,format='n',max,inv=false}){
  const txt=format==='c'?fC(val):format==='p'?`${typeof val==='number'?val.toFixed(1):val}%`:`${val}/10`;
  return <div style={{marginBottom:8}}>
    <div style={{display:'flex',justifyContent:'space-between',marginBottom:3}}>
      <span style={{fontFamily:'DM Mono',fontSize:7.5,color:C.d,letterSpacing:1}}>{label}</span>
      <span style={{fontFamily:'DM Mono',fontSize:8.5,color:col,fontWeight:600}}>{txt}</span>
    </div>
    {max&&<Bar_ val={val} max={max} col={col} inv={inv}/>}
  </div>;
}

// ─── Ticker ───────────────────────────────────────────────────────────────────
function Ticker({items}){
  if(!items.length) return null;
  const txt=items.join('   ·   ');
  return <div style={{overflow:'hidden',background:C.d3,borderBottom:`1px solid ${C.b1}`,height:22,flexShrink:0}}>
    <div style={{whiteSpace:'nowrap',animation:'ticker 50s linear infinite',display:'inline-block',paddingLeft:'100%'}}>
      <span style={{fontFamily:'DM Mono',fontSize:9,color:'#5a7a9a',letterSpacing:.3}}>{txt}&nbsp;&nbsp;·&nbsp;&nbsp;{txt}</span>
    </div>
  </div>;
}

// ─── MarketRace ───────────────────────────────────────────────────────────────
function MarketRace({co,rivals,mkt}){
  const all=[{name:co.name,subs:co.subs,col:C.teal,you:true,tech:co.tech},...rivals.map(r=>({name:r.name,subs:r.subs,col:r.color,you:false,tech:r.tech}))].sort((a,b)=>b.subs-a.subs);
  const top=all[0].subs;
  return <div style={{padding:'10px 12px',background:C.s1,borderRadius:8,border:`1px solid ${C.b1}`}}>
    <div style={{fontFamily:'DM Mono',fontSize:7.5,color:'#5a7a9a',letterSpacing:2,marginBottom:9}}>MARKET RACE</div>
    {all.map((p,i)=><div key={p.name} style={{marginBottom:i<all.length-1?8:0}}>
      <div style={{display:'flex',justifyContent:'space-between',marginBottom:3}}>
        <div style={{display:'flex',gap:6,alignItems:'center'}}>
          {i===0&&<span style={{fontSize:9}}>👑</span>}
          <span style={{fontSize:10.5,fontWeight:p.you?700:500,color:p.you?p.col:C.t}}>{p.name}</span>
          {p.you&&<span style={{background:`${C.teal}20`,color:C.teal,fontSize:7,fontFamily:'DM Mono',padding:'1px 5px',borderRadius:2,letterSpacing:1}}>YOU</span>}
          <span style={{fontFamily:'DM Mono',fontSize:7.5,color:TC[p.tech]||C.d,background:`${TC[p.tech]||C.d}18`,padding:'1px 4px',borderRadius:2}}>{p.tech}</span>
        </div>
        <span style={{fontFamily:'DM Mono',fontSize:9.5,color:p.col,fontWeight:600}}>{fN(p.subs)}</span>
      </div>
      <div style={{height:6,background:C.b1,borderRadius:3,overflow:'hidden'}}>
        <div style={{height:'100%',width:`${(p.subs/top)*100}%`,background:p.col,borderRadius:3,transition:'width .6s ease',boxShadow:p.you?`0 0 10px ${p.col}70`:'none'}}/>
      </div>
    </div>)}
    <div style={{marginTop:7,fontFamily:'DM Mono',fontSize:8,color:C.d}}>Total market: <span style={{color:C.t}}>{fN(mkt)}</span></div>
  </div>;
}

// ─── TechRing ─────────────────────────────────────────────────────────────────
function TechRing({tech,yr}){
  const tiers=['1G','2G','2.5G','3G','3.5G','4G'];
  const cur=tiers.indexOf(tech);
  return <div style={{display:'flex',alignItems:'center',padding:'7px 10px',background:C.s1,borderRadius:7,border:`1px solid ${C.b1}`}}>
    {tiers.map((t,i)=>{
      const done=i<cur,active=i===cur,col=TC[t],ti=TECH[t];
      return <div key={t} style={{display:'flex',alignItems:'center',flex:i<tiers.length-1?1:'none'}}>
        <div style={{display:'flex',flexDirection:'column',alignItems:'center',gap:2}}>
          <div style={{width:active?24:17,height:active?24:17,borderRadius:'50%',background:done||active?col:C.b1,border:`2px solid ${done||active?col:C.b2}`,display:'flex',alignItems:'center',justifyContent:'center',boxShadow:active?`0 0 14px ${col}`:'none',transition:'all .3s',flexShrink:0}}>
            {done&&<span style={{fontSize:7,color:'#000'}}>✓</span>}
            {active&&<div style={{width:6,height:6,borderRadius:'50%',background:'#000'}}/>}
          </div>
          <span style={{fontFamily:'DM Mono',fontSize:6.5,color:active?col:done?col+'88':C.d2,fontWeight:active?700:400,whiteSpace:'nowrap'}}>{t}</span>
          {!done&&!active&&ti?.yr<9999&&<span style={{fontFamily:'DM Mono',fontSize:5.5,color:C.d2}}>{ti.yr}</span>}
        </div>
        {i<tiers.length-1&&<div style={{flex:1,height:1.5,background:done?TC[t]+'55':C.b2,margin:'0 2px',marginBottom:12,transition:'background .3s'}}/>}
      </div>;
    })}
  </div>;
}

// ─── ActionCard ───────────────────────────────────────────────────────────────
function ActionCard({id,a,sel,onToggle,canAfford,used,co,yr}){
  const earns=a.cost<0&&(a.dd||0)<=0;
  const free=a.cost===0&&!(a.dd>0);
  const chips=[];
  if(a.sd>0)chips.push([`+subs`,C.green]);if(a.sd<0)chips.push([`subs`,C.red]);
  if(a.ad>0)chips.push([`+£${a.ad} ARPU`,C.green]);if(a.ad<0)chips.push([`${a.ad} ARPU`,C.amber]);
  if(a.bd>0)chips.push([`+${a.bd} brand`,C.teal]);if(a.bd<0)chips.push([`${a.bd} brand`,C.red]);
  if(a.cd>0)chips.push([`+${a.cd}% cov`,C.sky]);if(a.cd<0)chips.push([`${a.cd}% cov`,C.red]);
  if(a.qd>0)chips.push([`+${a.qd} qual`,C.violet]);if(a.qd<0)chips.push([`${a.qd} qual`,C.red]);
  if(a.ud<0)chips.push([`${a.ud}% churn`,C.green]);if(a.ud>0)chips.push([`+${a.ud}% churn`,C.red]);
  if(a.dd>0)chips.push([`+${fC(a.dd)} debt`,C.amber]);if(a.dd<0)chips.push([`${fC(a.dd)} debt`,C.green]);
  if(a.gov)chips.push([`+${a.gov} gov`,C.violet]);
  // Contextual impact — smart insight based on current company state
  let contextTip=null;
  if(co&&a.ud<0&&co.churn>4){
    const savedSubs=Math.floor(co.subs*(Math.abs(a.ud)/100)*0.8);
    contextTip={text:`≈ saves ${fN(savedSubs)} subs/qtr at your churn rate`,col:C.green};
  }else if(co&&a.ad>0){
    const revenueBoost=Math.floor(co.subs*a.ad*3);
    contextTip={text:`≈ +${fC(revenueBoost)}/qtr revenue`,col:C.green};
  }else if(co&&a.ad<0){
    const revLoss=Math.floor(co.subs*Math.abs(a.ad)*3);
    contextTip={text:`≈ -${fC(revLoss)}/qtr revenue`,col:C.amber};
  }else if(co&&a.cd>0&&co.cov<60){
    contextTip={text:`Coverage is ${co.cov.toFixed(0)}% — this directly unlocks growth`,col:C.sky};
  }else if(co&&a.bd>0&&co.brand<40){
    contextTip={text:`Brand at ${Math.round(co.brand)} — high-leverage moment`,col:C.teal};
  }else if(co&&id==='costcut'&&co.cash<30e6){
    contextTip={text:`Cash is tight — savings are critical right now`,col:C.amber};
  }
  const blocked=(!a.rep&&used)||(!canAfford&&!sel);
  const isSpecial=!!a.special;
  return <div onClick={()=>!blocked&&onToggle(id)} style={{background:sel?`${C.teal}0d`:isSpecial?`${C.amber}08`:C.s2,border:`1.5px solid ${sel?C.teal:isSpecial?C.amber+'44':blocked?C.b1:C.b2}`,borderRadius:9,padding:'10px 12px',cursor:blocked?'not-allowed':'pointer',opacity:blocked?0.32:1,transition:'all .13s',userSelect:'none',boxShadow:sel?`0 0 16px ${C.teal}20`:isSpecial?`0 0 12px ${C.amber}18`:'none',position:'relative'}}
    onMouseEnter={e=>{if(!blocked){e.currentTarget.style.borderColor=sel?C.teal:isSpecial?C.amber:C.b2;e.currentTarget.style.background=sel?`${C.teal}14`:isSpecial?`${C.amber}12`:C.s3;}}}
    onMouseLeave={e=>{if(!blocked){e.currentTarget.style.borderColor=sel?C.teal:isSpecial?C.amber+'44':C.b2;e.currentTarget.style.background=sel?`${C.teal}0d`:isSpecial?`${C.amber}08`:C.s2;}}}>
    {!a.rep&&used&&<div style={{position:'absolute',top:6,right:7,fontFamily:'DM Mono',fontSize:6.5,color:C.d2,letterSpacing:1}}>USED</div>}
    {isSpecial&&<div style={{position:'absolute',top:6,right:7,fontFamily:'DM Mono',fontSize:6.5,color:C.amber,letterSpacing:1}}>SPECIAL</div>}
    <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:3}}>
      <div style={{display:'flex',gap:6,alignItems:'center'}}>
        <span style={{fontSize:13}}>{a.icon}</span>
        <span style={{fontSize:12,fontWeight:600,color:sel?C.teal:isSpecial?C.amber:C.t,lineHeight:1.2}}>{a.name}</span>
      </div>
      <span style={{fontFamily:'DM Mono',fontSize:11,fontWeight:700,color:earns?C.green:free?C.d:sel?C.teal:C.amber,flexShrink:0,marginLeft:6}}>{earns?`+${fC(-a.cost)}`:free?'free':fC(a.cost)}</span>
    </div>
    <div style={{fontSize:10,color:'#8fb3d4',lineHeight:1.5,marginBottom:6}}>{a.desc}</div>
    <div style={{display:'flex',flexWrap:'wrap',gap:3}}>{chips.map(([l,c],i)=><Chip key={i} label={l} col={c}/>)}</div>
    {contextTip&&<div style={{marginTop:5,background:`${contextTip.col}12`,border:`1px solid ${contextTip.col}30`,borderRadius:4,padding:'3px 7px',fontFamily:'DM Mono',fontSize:7.5,color:contextTip.col}}>⟳ {contextTip.text}</div>}
  </div>;
}

// ─── Staff Card ───────────────────────────────────────────────────────────────
function StaffCard({person,hired,onHire,onFire,canAfford}){
  return <div style={{background:hired?`${C.green}0a`:C.s2,border:`1.5px solid ${hired?C.green+'50':C.b2}`,borderRadius:9,padding:'10px 12px'}}>
    <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:4}}>
      <div>
        <div style={{fontSize:12,fontWeight:700,color:hired?C.green:C.t}}>{person.name}</div>
        <div style={{fontFamily:'DM Mono',fontSize:8.5,color:C.d,marginTop:1}}>{person.role} · {fC(person.salary)}/yr</div>
      </div>
      {hired
        ?<button onClick={()=>onFire(person.id)} style={{background:C.rA,color:C.red,border:`1px solid ${C.red}40`,borderRadius:5,padding:'4px 9px',cursor:'pointer',fontSize:9,fontFamily:'DM Mono',fontWeight:600}}>FIRE</button>
        :<button onClick={()=>onHire(person.id)} disabled={!canAfford} style={{background:canAfford?C.tA:C.b1,color:canAfford?C.teal:C.d2,border:`1px solid ${canAfford?C.teal+'40':C.b1}`,borderRadius:5,padding:'4px 9px',cursor:canAfford?'pointer':'default',fontSize:9,fontFamily:'DM Mono',fontWeight:600}}>HIRE</button>}
    </div>
    <div style={{fontSize:9.5,color:C.d,lineHeight:1.5}}>{person.desc}</div>
  </div>;
}

// ─── Advisor panel ────────────────────────────────────────────────────────────
// ─── Accordion ───────────────────────────────────────────────────────────────
function Accordion({label,color,children,defaultOpen=false,badge=null,urgent=false}){
  const [open,setOpen]=useState(defaultOpen);
  const col=color||'#5a7a9a';
  return <div style={{background:C.s1,border:`1px solid ${urgent?col+'70':C.b1}`,borderRadius:9,overflow:'hidden'}}>
    <button onClick={()=>setOpen(o=>!o)} style={{width:'100%',background:'transparent',border:'none',padding:'9px 12px',display:'flex',alignItems:'center',justifyContent:'space-between',cursor:'pointer',gap:6}}>
      <div style={{display:'flex',alignItems:'center',gap:7}}>
        <span style={{fontFamily:'DM Mono',fontSize:7.5,color:col,letterSpacing:2,fontWeight:600}}>{label}</span>
        {badge!=null&&badge!==undefined&&String(badge).length>0&&<span style={{background:`${col}20`,color:col,fontFamily:'DM Mono',fontSize:7,padding:'1px 6px',borderRadius:10,fontWeight:700}}>{badge}</span>}
        {urgent&&<span style={{background:C.rA,color:C.red,fontFamily:'DM Mono',fontSize:7,padding:'1px 6px',borderRadius:10}}>URGENT</span>}
      </div>
      <span style={{color:C.d2,fontSize:10,transition:'transform .15s',display:'inline-block',transform:open?'rotate(180deg)':'rotate(0deg)'}}>▼</span>
    </button>
    {open&&<div style={{padding:'0 12px 10px'}}>{children}</div>}
  </div>;
}

// ─── Device R&D Modal ─────────────────────────────────────────────────────────
function DeviceRDModal({co,yr,deviceProgram,onCommit,onClose}){
  const techIdx=TECH_ORDER.indexOf(co?.tech||'1G');
  const maxGen=Object.entries(DEVICE_GENERATIONS).filter(([,d])=>TECH_ORDER.indexOf(d.minTech)<=techIdx&&yr>=d.minYr).reduce((best,[g])=>Math.max(best,parseInt(g)),0)||0;
  const currentGen=deviceProgram?.generation||0;
  const nextGen=currentGen>0?Math.min(currentGen+1,5):1;
  const targetGen=Math.min(nextGen,maxGen||0);
  const def=targetGen?DEVICE_GENERATIONS[targetGen]:null;
  const isUpgrade=currentGen>0&&deviceProgram?.active;
  const isUpkeep=isUpgrade&&targetGen===currentGen;
  const cost=isUpkeep?Math.round(def?.rdCost*0.18||0):def?.rdCost||0;
  const canAfford=co&&co.cash>=cost;
  const locked=!def||(targetGen===0);
  const col=C.violet;
  return <div style={{position:'fixed',inset:0,background:'rgba(4,10,20,.95)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:400,backdropFilter:'blur(10px)'}}>
    <div className="in" style={{background:C.s1,border:`1px solid ${col}55`,borderRadius:18,padding:28,width:540,boxShadow:`0 0 100px ${col}18`}}>
      <div style={{fontFamily:'DM Mono',fontSize:8,color:col,letterSpacing:4,marginBottom:14}}>DEVICE DIVISION · R&D INVESTMENT</div>
      {locked
        ? <div style={{fontSize:13,color:C.d,marginBottom:20}}>No device generation is available yet. Reach {yr<1997?'1997':yr<2001?'2G network (2001)':yr<2007?'3G network (2007)':yr<2013?'4G network (2013)':'5G network (2019)'} to unlock the next tier.</div>
        : <>
          <div style={{fontFamily:'Syne',fontSize:22,fontWeight:800,color:C.t,marginBottom:6}}>
            {isUpkeep?'Software Update & Upkeep':isUpgrade?`Upgrade to Gen ${targetGen}`:def.name}
          </div>
          <div style={{fontFamily:'DM Mono',fontSize:10,color:col,marginBottom:10}}>{def?.era?.toUpperCase()} · GEN {targetGen}</div>
          <div style={{fontSize:12,color:C.d,lineHeight:1.8,marginBottom:16}}>{isUpkeep?`Push firmware and feature updates to your ${DEVICE_GENERATIONS[currentGen]?.name}. Prevents DQ decay and keeps press sentiment positive.`:isUpgrade?`Upgrade from ${DEVICE_GENERATIONS[currentGen]?.name} to the ${def.name}. Existing subscriber lock-in is preserved during transition.`:def?.desc}</div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:8,marginBottom:20}}>
            {[['COST',fC(isUpkeep?cost:cost),'c',canAfford?C.t:C.red],
              ['+ARPU',`£${def?.baseArpu||0}/mo`,'v',C.green],
              ['+BRAND',`+${def?.brandBoost||0}`,'v',col],
              ['−CHURN',`−${def?.churnBoost||0}%`,'v',C.teal]
            ].map(([l,v,t,c])=>(
              <div key={l} style={{background:C.bg,border:`1px solid ${C.b1}`,borderRadius:7,padding:'9px 8px',textAlign:'center'}}>
                <div style={{fontFamily:'DM Mono',fontSize:7,color:C.d,letterSpacing:1.5,marginBottom:4}}>{l}</div>
                <div style={{fontFamily:'DM Mono',fontSize:12,color:c,fontWeight:600}}>{v}</div>
              </div>
            ))}
          </div>
          {!canAfford&&<div style={{background:C.rA,border:`1px solid ${C.red}40`,borderRadius:7,padding:'9px 12px',marginBottom:14,fontSize:12,color:C.red}}>⚠ Need {fC(cost-(co?.cash||0))} more cash.</div>}
          {deviceProgram?.active&&!isUpkeep&&<div style={{background:C.aA,border:`1px solid ${C.amber}40`,borderRadius:7,padding:'9px 12px',marginBottom:14,fontSize:11,color:C.amber}}>Current: {DEVICE_GENERATIONS[currentGen]?.name} · DQ {Math.round(deviceProgram.dq||0)}/100 — upgrade carries existing subscriber lock-in forward.</div>}
        </>
      }
      <div style={{display:'flex',gap:9}}>
        {!locked&&<button onClick={()=>canAfford&&onCommit(targetGen,cost,isUpkeep)} disabled={!canAfford} style={{flex:2,background:canAfford?col:C.d2,color:canAfford?'#000':C.d,border:'none',borderRadius:8,padding:'13px 0',fontSize:12,fontWeight:700,cursor:canAfford?'pointer':'default',fontFamily:'DM Mono',letterSpacing:1.5,boxShadow:canAfford?`0 0 24px ${col}50`:'none'}}>
          {isUpkeep?'PUSH UPDATE':'COMMIT INVESTMENT'} — {fC(cost)}
        </button>}
        <button onClick={onClose} style={{flex:1,background:'transparent',color:C.d,border:`1px solid ${C.b2}`,borderRadius:8,padding:'13px 0',fontSize:11,cursor:'pointer',fontFamily:'DM Mono'}}>CANCEL</button>
      </div>
    </div>
  </div>;
}

// ─── Device Division Panel ────────────────────────────────────────────────────
function DeviceDivisionPanel({deviceProgram,yr,co,onOpenRD}){
  if(!deviceProgram?.active&&yr<1997) return null;
  const gen=deviceProgram?.active?DEVICE_GENERATIONS[deviceProgram.generation]:null;
  const dq=Math.round(deviceProgram?.dq||0);
  const dqCol=dq>65?C.green:dq>35?C.amber:C.red;
  const techI=TECH_ORDER.indexOf(co?.tech||'1G');
  const maxGen=Object.entries(DEVICE_GENERATIONS).filter(([,d])=>TECH_ORDER.indexOf(d.minTech)<=techI&&yr>=d.minYr).reduce((best,[g])=>Math.max(best,parseInt(g)),0)||0;
  const canUpgrade=!deviceProgram?.active||(deviceProgram.generation<(maxGen||0));
  return <div>
    {!deviceProgram?.active
      ? <div style={{background:C.rA,border:`1px solid ${C.red}30`,borderRadius:7,padding:'8px 10px',marginBottom:8}}>
          <div style={{fontSize:9.5,color:C.amber,fontWeight:600,marginBottom:3}}>No device program</div>
          <div style={{fontSize:8.5,color:C.d,lineHeight:1.5}}>{yr>=1997?'Use Device R&D action to launch your first handset.':'Available from 1997.'}</div>
        </div>
      : <>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:5}}>
            <div>
              <div style={{fontSize:11,fontWeight:700,color:C.violet}}>{gen?.name}</div>
              <div style={{fontFamily:'DM Mono',fontSize:7.5,color:C.d,marginTop:2}}>{gen?.era?.toUpperCase()} · GEN {deviceProgram.generation} {deviceProgram.licensed?'· LICENSED':''}</div>
            </div>
            <div style={{textAlign:'right'}}>
              <div style={{fontFamily:'DM Mono',fontSize:13,color:dqCol,fontWeight:700}}>{dq}/100</div>
              <div style={{fontFamily:'DM Mono',fontSize:7,color:C.d}}>DEVICE QUALITY</div>
            </div>
          </div>
          <div style={{height:5,background:C.b1,borderRadius:3,overflow:'hidden',marginBottom:8}}>
            <div style={{height:'100%',width:`${dq}%`,background:dqCol,borderRadius:3,transition:'width .5s'}}/>
          </div>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:5,marginBottom:8}}>
            {[['ARPU BOOST',`+£${((gen?.baseArpu||0)*(dq/100)).toFixed(1)}`,C.green],
              ['BRAND',`+${Math.round((gen?.brandBoost||0)*(dq/100))}`,C.violet],
              ['CHURN −',`${((gen?.churnBoost||0)*(dq/100)).toFixed(1)}%`,C.teal],
            ].map(([l,v,c])=>(
              <div key={l} style={{background:C.s2,borderRadius:5,padding:'5px 6px',textAlign:'center'}}>
                <div style={{fontFamily:'DM Mono',fontSize:6.5,color:C.d,marginBottom:2}}>{l}</div>
                <div style={{fontFamily:'DM Mono',fontSize:10,color:c,fontWeight:700}}>{v}</div>
              </div>
            ))}
          </div>
          {dq<45&&<div style={{background:C.rA,border:`1px solid ${C.red}30`,borderRadius:5,padding:'5px 8px',marginBottom:8,fontSize:8.5,color:C.red}}>⚠ DQ critical — push a software update to prevent further decay.</div>}
        </>
    }
    <button onClick={onOpenRD} style={{width:'100%',background:canUpgrade?`${C.violet}18`:C.s2,color:canUpgrade?C.violet:C.d,border:`1px solid ${canUpgrade?C.violet+'55':C.b1}`,borderRadius:7,padding:'8px 0',cursor:'pointer',fontFamily:'DM Mono',fontSize:9,fontWeight:700,letterSpacing:1}}>
      {!deviceProgram?.active?'LAUNCH DEVICE PROGRAM →':canUpgrade&&deviceProgram.generation<5?`UPGRADE TO GEN ${(deviceProgram.generation||0)+1} →`:'PUSH SOFTWARE UPDATE →'}
    </button>
  </div>;
}

function AdvisorPanel({advice,loading,advisorHistory}){
  const [showHistory,setShowHistory]=useState(false);
  // Cursor blink while streaming
  const showCursor=loading&&advice;
  return <div style={{background:C.s1,border:`1px solid ${C.violet}40`,borderRadius:8,padding:'10px 12px'}}>
    <div style={{display:'flex',gap:7,alignItems:'center',marginBottom:7}}>
      <span style={{fontSize:13}}>🧠</span>
      <span style={{fontFamily:'DM Mono',fontSize:7.5,color:C.violet,letterSpacing:2}}>GORDON · AI ADVISOR</span>
      {loading&&<Spinner size={12}/>}
      {advisorHistory&&advisorHistory.length>1&&<button onClick={()=>setShowHistory(h=>!h)} style={{marginLeft:'auto',background:'transparent',border:`1px solid ${C.b2}`,borderRadius:4,padding:'2px 7px',cursor:'pointer',fontFamily:'DM Mono',fontSize:7,color:C.d}}>{showHistory?'LATEST':'HISTORY'}</button>}
    </div>
    {!showHistory&&<div style={{fontSize:10.5,color:C.t,lineHeight:1.7,minHeight:40}}>
      {!advice&&!loading&&<span style={{color:C.d}}>End a quarter to receive strategic advice.</span>}
      {(advice||loading)&&<span>
        {advice}
        {showCursor&&<span style={{display:'inline-block',width:2,height:'1em',background:C.violet,marginLeft:2,verticalAlign:'text-bottom',animation:'pulse 1s ease infinite'}}/>}
      </span>}
    </div>}
    {showHistory&&advisorHistory&&<div style={{maxHeight:160,overflowY:'auto'}}>
      {advisorHistory.slice().reverse().map((h,i)=><div key={i} style={{padding:'6px 0',borderBottom:i<advisorHistory.length-1?`1px solid ${C.b1}`:'none'}}>
        <div style={{fontFamily:'DM Mono',fontSize:7,color:C.d2,marginBottom:3}}>{h.when}</div>
        <div style={{fontSize:9.5,color:i===0?C.t:C.d,lineHeight:1.6}}>{h.text}</div>
      </div>)}
    </div>}
  </div>;
}

// ─── Competitor Feed ──────────────────────────────────────────────────────────
function CompFeed({items}){
  if(!items.length) return null;
  return <div>
    {items.slice(-4).reverse().map((item,i)=>(
      <div key={i} style={{padding:'5px 0',borderBottom:i<Math.min(items.length,4)-1?`1px solid ${C.b1}`:'none'}}>
        <div style={{display:'flex',gap:6,alignItems:'baseline',marginBottom:2}}>
          <span style={{fontFamily:'DM Mono',fontSize:8,color:item.col,fontWeight:600}}>{item.name}</span>
          <span style={{fontFamily:'DM Mono',fontSize:7,color:C.d2}}>{item.yr} Q{item.q}</span>
        </div>
        <div style={{fontSize:9.5,color:C.d,lineHeight:1.5}}>{item.text}</div>
      </div>
    ))}
  </div>;
}

// ─── Reputation gauge ─────────────────────────────────────────────────────────
function RepGauge({rep,press}){
  const col=rep>70?C.green:rep>40?C.amber:C.red;
  return <div style={{background:C.s1,border:`1px solid ${C.b1}`,borderRadius:8,padding:'10px 12px'}}>
    <div style={{display:'flex',justifyContent:'space-between',marginBottom:6}}>
      <span style={{fontFamily:'DM Mono',fontSize:7.5,color:'#5a7a9a',letterSpacing:2}}>REPUTATION</span>
      <span style={{fontFamily:'DM Mono',fontSize:9,color:col,fontWeight:700}}>{Math.round(rep)}/100</span>
    </div>
    <Bar_ val={rep} max={100} col={col} h={6}/>
    {press&&<div style={{marginTop:7,fontSize:9,color:C.d,lineHeight:1.5,fontStyle:'italic'}}>"{press}"</div>}
  </div>;
}

// ─── Gov Relations ────────────────────────────────────────────────────────────
function GovPanel({govRel,pendingFine,onLobby}){
  const col=govRel>60?C.green:govRel>30?C.amber:C.red;
  return <div style={{background:C.s1,border:`1px solid ${C.b1}`,borderRadius:8,padding:'10px 12px'}}>
    <div style={{display:'flex',justifyContent:'space-between',marginBottom:5}}>
      <span style={{fontFamily:'DM Mono',fontSize:7.5,color:'#5a7a9a',letterSpacing:2}}>GOVT RELATIONS</span>
      <span style={{fontFamily:'DM Mono',fontSize:9,color:col,fontWeight:700}}>{Math.round(govRel)}/100</span>
    </div>
    <Bar_ val={govRel} max={100} col={col} h={5}/>
    {pendingFine>0&&<div style={{marginTop:6,background:C.rA,border:`1px solid ${C.red}40`,borderRadius:5,padding:'5px 8px',fontFamily:'DM Mono',fontSize:9,color:C.red}}>⚠ Pending fine: {fC(pendingFine)}</div>}
    <div style={{marginTop:6,fontSize:9,color:C.d}}>
      {govRel>60?'Excellent regulatory standing. Fines unlikely.':govRel>30?'Watchful regulators. Maintain compliance.':'High regulatory risk. Fines imminent.'}
    </div>
  </div>;
}

// ─── Spectrum Auction Modal ────────────────────────────────────────────────────
function AuctionModal({tech,yr,rivalBids,onBid,onSkip}){
  const [myBid,setMyBid]=useState(TECH[tech]?.cost||100e6);
  const [rounds,setRounds]=useState([]);
  const [done,setDone]=useState(false);
  const [winner,setWinner]=useState(null);
  const t=TECH[tech]; const col=TC[TECH[tech]?.next||'2G']||C.teal;
  const minBid=t?.cost||100e6; const maxBid=minBid*3;

  function submitBid(){
    const allBids=[{name:'You',bid:myBid,col:C.teal},...rivalBids.map(r=>({name:r.name,bid:r.bid,col:r.color}))];
    allBids.sort((a,b)=>b.bid-a.bid);
    const w=allBids[0];
    setRounds(allBids);
    setWinner(w);
    setDone(true);
  }

  return <div style={{position:'fixed',inset:0,background:'rgba(4,10,20,.95)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:300,backdropFilter:'blur(10px)'}}>
    <div className="in" style={{background:C.s1,border:`1px solid ${col}55`,borderRadius:18,padding:32,width:540,boxShadow:`0 0 120px ${col}20,0 24px 80px rgba(0,0,0,.9)`}}>
      <div style={{fontFamily:'DM Mono',fontSize:8,color:col,letterSpacing:4,marginBottom:14}}>SPECTRUM AUCTION · {yr}</div>
      <div style={{fontFamily:'Syne',fontSize:24,fontWeight:800,color:C.t,marginBottom:6}}>{t?.name} Licence Bidding</div>
      <div style={{color:C.d,fontSize:12,lineHeight:1.8,marginBottom:22}}>
        You are bidding against {rivalBids.length} rival operators. The highest bid wins the licence. Overpay and you may cripple your balance sheet. Underbid and lose the upgrade.
      </div>
      {!done?<>
        <div style={{marginBottom:18}}>
          <div style={{display:'flex',justifyContent:'space-between',marginBottom:8}}>
            <span style={{fontFamily:'DM Mono',fontSize:10,color:C.d}}>Your bid</span>
            <span style={{fontFamily:'DM Mono',fontSize:14,color:col,fontWeight:700}}>{fC(myBid)}</span>
          </div>
          <input type="range" min={minBid} max={maxBid} step={5e6} value={myBid} onChange={e=>setMyBid(Number(e.target.value))}
            style={{width:'100%',accentColor:col}}/>
          <div style={{display:'flex',justifyContent:'space-between',marginTop:4}}>
            <span style={{fontFamily:'DM Mono',fontSize:8,color:C.d2}}>{fC(minBid)} (reserve)</span>
            <span style={{fontFamily:'DM Mono',fontSize:8,color:C.d2}}>{fC(maxBid)} (max)</span>
          </div>
        </div>
        <div style={{background:C.s2,borderRadius:7,padding:'8px 12px',marginBottom:18}}>
          <div style={{fontFamily:'DM Mono',fontSize:8,color:C.d,marginBottom:6}}>KNOWN RIVAL INTEREST</div>
          {rivalBids.map(r=><div key={r.id} style={{display:'flex',justifyContent:'space-between',padding:'3px 0'}}>
            <span style={{fontSize:9.5,color:r.color}}>{r.name}</span>
            <span style={{fontFamily:'DM Mono',fontSize:9,color:C.d}}>Rumoured: {fC(r.rumour)}</span>
          </div>)}
        </div>
        <div style={{display:'flex',gap:10}}>
          <button onClick={submitBid} className="bid-glow" style={{flex:2,background:`linear-gradient(135deg,${col},${col}cc)`,color:'#000',border:'none',borderRadius:8,padding:'13px 0',fontSize:12,fontWeight:700,cursor:'pointer',fontFamily:'DM Mono',letterSpacing:2}}>SUBMIT BID</button>
          <button onClick={onSkip} style={{flex:1,background:'transparent',color:C.d,border:`1px solid ${C.b2}`,borderRadius:8,padding:'13px 0',fontSize:11,cursor:'pointer',fontFamily:'DM Mono'}}>SKIP AUCTION</button>
        </div>
      </>:<>
        <div style={{marginBottom:18}}>
          {rounds.map((b,i)=><div key={b.name} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'7px 0',borderBottom:`1px solid ${C.b1}`}}>
            <div style={{display:'flex',gap:8,alignItems:'center'}}>
              {i===0&&<span style={{fontSize:11}}>🏆</span>}
              <span style={{fontSize:11,fontWeight:i===0?700:400,color:b.col}}>{b.name}</span>
            </div>
            <span style={{fontFamily:'DM Mono',fontSize:11,color:b.col,fontWeight:i===0?700:400}}>{fC(b.bid)}</span>
          </div>)}
        </div>
        <div style={{background:winner?.name==='You'?C.gA:C.rA,border:`1px solid ${winner?.name==='You'?C.green:C.red}40`,borderRadius:8,padding:'10px 14px',marginBottom:18,fontSize:13,color:winner?.name==='You'?C.green:C.red,fontWeight:600}}>
          {winner?.name==='You'?`You won the licence for ${fC(myBid)}!`:`${winner?.name} won the auction. You were outbid.`}
        </div>
        <button onClick={()=>onBid(winner?.name==='You'?myBid:0)} style={{width:'100%',background:C.teal,color:'#000',border:'none',borderRadius:8,padding:'13px 0',fontSize:12,fontWeight:700,cursor:'pointer',fontFamily:'DM Mono',letterSpacing:2}}>CONTINUE →</button>
      </>}
    </div>
  </div>;
}

// ─── M&A Modal ────────────────────────────────────────────────────────────────
function MAModal({target,yr,onDeal,onWalk}){
  const [offer,setOffer]=useState(Math.round(target.valuation/10)*10);
  const [round,setRound]=useState(1);
  const [status,setStatus]=useState('negotiating');
  const minOffer=target.valuation*0.7;
  const maxOffer=target.valuation*1.6;

  function makeOffer(){
    const ratio=offer/target.valuation;
    if(ratio>=1.25) setStatus('accepted');
    else if(round>=3) setStatus('rejected');
    else{ setRound(r=>r+1); setOffer(o=>Math.min(o+target.valuation*.15,maxOffer)); }
  }

  return <div style={{position:'fixed',inset:0,background:'rgba(4,10,20,.95)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:300,backdropFilter:'blur(10px)'}}>
    <div className="in" style={{background:C.s1,border:`1px solid ${C.violet}55`,borderRadius:18,padding:32,width:520,boxShadow:`0 0 120px ${C.violet}18`}}>
      <div style={{fontFamily:'DM Mono',fontSize:8,color:C.violet,letterSpacing:4,marginBottom:14}}>M&A NEGOTIATION · ROUND {round}/3</div>
      <div style={{fontFamily:'Syne',fontSize:22,fontWeight:800,color:C.t,marginBottom:6}}>Acquire {target.name}?</div>
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8,marginBottom:18}}>
        {[['Subscribers',fN(target.subs)],['Technology',target.tech],['Coverage',`${target.cov}%`],['Est. Valuation',fC(target.valuation)]].map(([l,v])=>(
          <div key={l} style={{background:C.s2,borderRadius:6,padding:'8px 10px'}}>
            <div style={{fontFamily:'DM Mono',fontSize:7.5,color:C.d,marginBottom:2}}>{l}</div>
            <div style={{fontFamily:'DM Mono',fontSize:11,color:C.t,fontWeight:600}}>{v}</div>
          </div>
        ))}
      </div>
      {status==='negotiating'&&<>
        <div style={{marginBottom:18}}>
          <div style={{display:'flex',justifyContent:'space-between',marginBottom:8}}>
            <span style={{fontFamily:'DM Mono',fontSize:10,color:C.d}}>Your offer</span>
            <span style={{fontFamily:'DM Mono',fontSize:14,color:C.violet,fontWeight:700}}>{fC(offer)}</span>
          </div>
          <input type="range" min={minOffer} max={maxOffer} step={10e6} value={offer} onChange={e=>setOffer(Number(e.target.value))} style={{width:'100%',accentColor:C.violet}}/>
          <div style={{marginTop:4,fontSize:9,color:C.d}}>Premium over valuation: <span style={{color:offer>target.valuation?C.green:C.amber}}>{((offer/target.valuation-1)*100).toFixed(0)}%</span> — needs ~25% to accept</div>
        </div>
        <div style={{display:'flex',gap:10}}>
          <button onClick={makeOffer} style={{flex:2,background:C.violet,color:'#000',border:'none',borderRadius:8,padding:'13px 0',fontSize:12,fontWeight:700,cursor:'pointer',fontFamily:'DM Mono',letterSpacing:2}}>MAKE OFFER</button>
          <button onClick={onWalk} style={{flex:1,background:'transparent',color:C.d,border:`1px solid ${C.b2}`,borderRadius:8,padding:'13px 0',fontSize:11,cursor:'pointer',fontFamily:'DM Mono'}}>WALK AWAY</button>
        </div>
      </>}
      {status==='accepted'&&<>
        <div style={{background:C.gA,border:`1px solid ${C.green}40`,borderRadius:8,padding:'12px',marginBottom:18,color:C.green,fontWeight:600,fontSize:13}}>Deal accepted at {fC(offer)}!</div>
        <button onClick={()=>onDeal(offer,target)} style={{width:'100%',background:C.green,color:'#000',border:'none',borderRadius:8,padding:'13px 0',fontSize:12,fontWeight:700,cursor:'pointer',fontFamily:'DM Mono',letterSpacing:2}}>COMPLETE ACQUISITION →</button>
      </>}
      {status==='rejected'&&<>
        <div style={{background:C.rA,border:`1px solid ${C.red}40`,borderRadius:8,padding:'12px',marginBottom:18,color:C.red,fontWeight:600,fontSize:13}}>Negotiations broke down. {target.name} walked away.</div>
        <button onClick={onWalk} style={{width:'100%',background:C.s2,color:C.d,border:`1px solid ${C.b2}`,borderRadius:8,padding:'13px 0',fontSize:12,cursor:'pointer',fontFamily:'DM Mono',letterSpacing:2}}>CLOSE</button>
      </>}
    </div>
  </div>;
}

// ─── Crisis Modal ─────────────────────────────────────────────────────────────
function CrisisModal({crisis,onChoose}){
  const [timer,setTimer]=useState(30);
  const cc=C.red;
  useEffect(()=>{
    const t=setInterval(()=>setTimer(x=>{if(x<=1){clearInterval(t);onChoose(crisis.opts[2]);return 0;}return x-1;}),1000);
    return()=>clearInterval(t);
  },[]);
  return <div style={{position:'fixed',inset:0,background:'rgba(4,10,20,.97)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:400,backdropFilter:'blur(12px)'}}>
    <div className="in crisis-bg" style={{background:C.s1,border:`2px solid ${cc}66`,borderRadius:18,padding:32,width:540,boxShadow:`0 0 140px ${cc}25`}}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:16}}>
        <div style={{background:C.rA,color:C.red,border:`1px solid ${C.red}50`,fontFamily:'DM Mono',fontSize:9,letterSpacing:2.5,padding:'4px 10px',borderRadius:4}}>🚨 CRISIS — RESPOND NOW</div>
        <div style={{fontFamily:'DM Mono',fontSize:22,color:timer<10?C.red:C.amber,fontWeight:700}}>{timer}s</div>
      </div>
      <div style={{fontFamily:'Syne',fontSize:20,fontWeight:800,color:C.red,marginBottom:10}}>{crisis.head}</div>
      <div style={{fontSize:13,color:C.d,lineHeight:1.8,marginBottom:22}}>{crisis.body}</div>
      <div style={{display:'flex',flexDirection:'column',gap:8}}>
        {crisis.opts.map((o,i)=><button key={i} onClick={()=>onChoose(o)} style={{background:C.s2,border:`1px solid ${C.b2}`,borderRadius:9,padding:'11px 14px',textAlign:'left',cursor:'pointer',color:C.t,transition:'all .12s',width:'100%'}}
          onMouseEnter={e=>{e.currentTarget.style.borderColor=cc;e.currentTarget.style.background=C.s3;}}
          onMouseLeave={e=>{e.currentTarget.style.borderColor=C.b2;e.currentTarget.style.background=C.s2;}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
            <span style={{fontSize:12.5,fontWeight:600}}>{o.l}</span>
            <span style={{fontFamily:'DM Mono',fontSize:10,color:o.fx.cash_d<0?C.red:C.green}}>{o.fx.cash_d?fC(o.fx.cash_d):'free'}</span>
          </div>
        </button>)}
      </div>
    </div>
  </div>;
}

// ─── AI Event Modal ───────────────────────────────────────────────────────────
function EventModal({ev,yr,q,onChoose}){
  const cc={Commercial:C.pink,Regulatory:C.amber,Network:C.teal,Technology:C.green,Corporate:C.violet,Market:C.red,Crisis:C.red}[ev.cat]||C.teal;
  return <div style={{position:'fixed',inset:0,background:'rgba(4,10,20,.93)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:300,backdropFilter:'blur(10px)'}}>
    <div className="in" style={{background:C.s1,border:`1px solid ${cc}50`,borderRadius:18,padding:30,width:540,boxShadow:`0 0 110px ${cc}18,0 24px 80px rgba(0,0,0,.9)`,maxHeight:'90vh',overflowY:'auto'}}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:18}}>
        <div style={{display:'flex',gap:8}}>
          {ev.urgent&&<div style={{background:C.rA,color:C.red,border:`1px solid ${C.red}40`,fontFamily:'DM Mono',fontSize:7.5,letterSpacing:2,padding:'3px 8px',borderRadius:3}}>URGENT</div>}
          <div style={{background:`${cc}1e`,color:cc,border:`1px solid ${cc}38`,fontFamily:'DM Mono',fontSize:7.5,letterSpacing:2.5,padding:'3px 8px',borderRadius:3}}>{ev.cat.toUpperCase()}</div>
        </div>
        <span style={{fontFamily:'DM Mono',fontSize:9,color:C.d}}>{yr} Q{q}</span>
      </div>
      <div style={{fontFamily:'Syne',fontSize:19,fontWeight:700,color:C.t,lineHeight:1.3,marginBottom:10}}>{ev.head}</div>
      <div style={{fontSize:12.5,color:C.d,lineHeight:1.9,marginBottom:22}}>{ev.body}</div>
      <div style={{display:'flex',flexDirection:'column',gap:8}}>
        {ev.opts.map((o,i)=>{
          const fx=o.fx;
          const gains=[],costs=[];
          if(fx.subs_d>0)gains.push(`+${fN(fx.subs_d)} subs`);if(fx.subs_d<0)costs.push(`${fN(fx.subs_d)} subs`);
          if(fx.arpu_d>0)gains.push(`+£${fx.arpu_d} ARPU`);if(fx.arpu_d<0)costs.push(`${fx.arpu_d} ARPU`);
          if(fx.brand_d>0)gains.push(`+${fx.brand_d} brand`);if(fx.brand_d<0)costs.push(`${fx.brand_d} brand`);
          if(fx.rep_d>0)gains.push(`+${fx.rep_d} rep`);if(fx.rep_d<0)costs.push(`${fx.rep_d} rep`);
          if(fx.gov_d>0)gains.push(`+${fx.gov_d} gov`);if(fx.gov_d<0)costs.push(`${fx.gov_d} gov`);
          if(fx.qual_d>0)gains.push(`+${fx.qual_d} qual`);
          if(fx.churn_d<0)gains.push(`${fx.churn_d}% churn`);if(fx.churn_d>0)costs.push(`+${fx.churn_d}% churn`);
          if(fx.cov_d>0)gains.push(`+${fx.cov_d}% cov`);
          if(fx.debt_d>0)costs.push(`+${fC(fx.debt_d)} debt`);
          return <button key={i} onClick={()=>onChoose(o)} style={{background:C.s2,border:`1px solid ${C.b2}`,borderRadius:10,padding:'12px 14px',textAlign:'left',cursor:'pointer',color:C.t,transition:'all .13s',width:'100%'}}
            onMouseEnter={e=>{e.currentTarget.style.borderColor=cc;e.currentTarget.style.background=C.s3;e.currentTarget.style.transform='translateX(3px)';}}
            onMouseLeave={e=>{e.currentTarget.style.borderColor=C.b2;e.currentTarget.style.background=C.s2;e.currentTarget.style.transform='none';}}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:7}}>
              <div style={{display:'flex',gap:8,alignItems:'center'}}>
                <span style={{fontFamily:'DM Mono',fontSize:12,color:cc,fontWeight:700}}>{String.fromCharCode(65+i)}</span>
                <span style={{fontSize:12.5,fontWeight:600}}>{o.l}</span>
              </div>
              <div style={{display:'flex',gap:6,alignItems:'center'}}>
                {o.bonus&&<span style={{fontFamily:'DM Mono',fontSize:8,color:C.d,background:C.s3,padding:'2px 7px',borderRadius:4}}>{o.bonus}</span>}
                <span style={{fontFamily:'DM Mono',fontSize:10.5,color:fx.cash_d<0?C.red:fx.cash_d>0?C.green:C.d}}>{fx.cash_d?`${fx.cash_d>0?'+':''}${fC(fx.cash_d)}`:'no cost'}</span>
              </div>
            </div>
            <div style={{display:'flex',flexWrap:'wrap',gap:4}}>
              {gains.map((g,j)=><Chip key={j} label={g} col={C.green}/>)}
              {costs.map((c,j)=><Chip key={j} label={c} col={C.red}/>)}
            </div>
          </button>;
        })}
      </div>
    </div>
  </div>;
}

// ─── TechModal ────────────────────────────────────────────────────────────────
function TechModal({tech,cash,onConfirm,onSkip,openAuction}){
  const t=TECH[tech];const col=TC[t.next]||C.teal;const can=cash>=t.cost;
  return <div style={{position:'fixed',inset:0,background:'rgba(4,10,20,.93)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:300,backdropFilter:'blur(10px)'}}>
    <div className="in" style={{background:C.s1,border:`1px solid ${col}50`,borderRadius:18,padding:32,width:480,boxShadow:`0 0 110px ${col}20`}}>
      <div style={{fontFamily:'DM Mono',fontSize:8,color:col,letterSpacing:4,marginBottom:14}}>UPGRADE AVAILABLE</div>
      <div style={{fontFamily:'Syne',fontSize:28,fontWeight:800,color:C.t,marginBottom:6}}>{tech} <span style={{color:col}}>→ {t.next}</span></div>
      <div style={{fontFamily:'DM Mono',fontSize:11,color:col,marginBottom:14,letterSpacing:1}}>{t.name}</div>
      <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:8,marginBottom:20}}>
        {[['COST',fC(t.cost),can?C.t:C.red],['+ARPU',`£${t.arpu}/mo`,C.green],['+COV',`${t.cov}%`,col],['+QUAL',`+${t.qual}`,C.violet]].map(([l,v,c])=>(
          <div key={l} style={{background:C.bg,border:`1px solid ${C.b1}`,borderRadius:7,padding:'9px 8px',textAlign:'center'}}>
            <div style={{fontFamily:'DM Mono',fontSize:7,color:C.d,letterSpacing:1.5,marginBottom:4}}>{l}</div>
            <div style={{fontFamily:'DM Mono',fontSize:13,color:c,fontWeight:600}}>{v}</div>
          </div>
        ))}
      </div>
      {!can&&<div style={{background:C.rA,border:`1px solid ${C.red}40`,borderRadius:7,padding:'9px 12px',marginBottom:14,fontSize:12,color:C.red}}>⚠ Need {fC(t.cost-cash)} more.</div>}
      <div style={{display:'flex',gap:9}}>
        <button onClick={onConfirm} disabled={!can} style={{flex:2,background:can?col:C.d2,color:can?'#000':C.d,border:'none',borderRadius:8,padding:'12px 0',fontSize:12,fontWeight:700,cursor:can?'pointer':'default',fontFamily:'DM Mono',letterSpacing:2,boxShadow:can?`0 0 24px ${col}50`:'none'}}>BUY DIRECT</button>
        <button onClick={openAuction} style={{flex:2,background:C.aA,color:C.amber,border:`1px solid ${C.amber}44`,borderRadius:8,padding:'12px 0',fontSize:12,fontWeight:700,cursor:'pointer',fontFamily:'DM Mono',letterSpacing:1}}>AUCTION 🏛</button>
        <button onClick={onSkip} style={{flex:1,background:'transparent',color:C.d,border:`1px solid ${C.b2}`,borderRadius:8,padding:'12px 0',fontSize:11,cursor:'pointer',fontFamily:'DM Mono'}}>SKIP</button>
      </div>
    </div>
  </div>;
}

// ─── QuarterReel ──────────────────────────────────────────────────────────────
function QuarterReel({data,yr,q,rivalMoves,synergies,onClose}){
  const [phase,setPhase]=useState(0);
  const won=data.newSubs>data.lost;
  const netSubs=data.newSubs-data.lost;

  useEffect(()=>{
    const t1=setTimeout(()=>setPhase(1),200);
    const t2=setTimeout(()=>setPhase(2),1400);
    const t3=setTimeout(()=>setPhase(3),2400);
    return()=>{clearTimeout(t1);clearTimeout(t2);clearTimeout(t3);};
  },[]);

  return <div onClick={onClose} style={{position:'fixed',inset:0,background:'rgba(4,10,20,.97)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:600,backdropFilter:'blur(16px)',cursor:'pointer'}}>
    <div className="reel-in" onClick={e=>e.stopPropagation()} style={{width:520,background:C.s1,border:`1px solid ${C.b2}`,borderRadius:20,padding:36,boxShadow:'0 32px 120px rgba(0,0,0,.9)'}}>
      <div style={{fontFamily:'DM Mono',fontSize:8,color:C.d,letterSpacing:4,marginBottom:6}}>{yr} Q{q} — QUARTER RESULTS</div>
      <div style={{fontFamily:'Syne',fontSize:32,fontWeight:800,color:C.t,marginBottom:24}}>END OF<br/><span style={{color:C.teal}}>QUARTER {q}</span></div>

      {phase>=1&&<div className="num-count" style={{background:C.s2,borderRadius:12,padding:20,marginBottom:14}}>
        <div style={{fontFamily:'DM Mono',fontSize:8,color:'#5a7a9a',letterSpacing:2,marginBottom:12}}>SUBSCRIBER MOVEMENT</div>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
          <div style={{textAlign:'center'}}>
            <div style={{fontFamily:'Syne',fontSize:28,fontWeight:800,color:C.green}}>+{fN(data.newSubs)}</div>
            <div style={{fontFamily:'DM Mono',fontSize:8,color:C.d,marginTop:3}}>JOINED</div>
          </div>
          <div style={{fontFamily:'Syne',fontSize:20,color:C.b2}}>vs</div>
          <div style={{textAlign:'center'}}>
            <div style={{fontFamily:'Syne',fontSize:28,fontWeight:800,color:C.red}}>-{fN(data.lost)}</div>
            <div style={{fontFamily:'DM Mono',fontSize:8,color:C.d,marginTop:3}}>CHURNED</div>
          </div>
          <div style={{borderLeft:`2px solid ${C.b2}`,paddingLeft:20,textAlign:'center'}}>
            <div style={{fontFamily:'Syne',fontSize:28,fontWeight:800,color:won?C.green:C.red}}>{netSubs>=0?'+':''}{fN(netSubs)}</div>
            <div style={{fontFamily:'DM Mono',fontSize:8,color:C.d,marginTop:3}}>NET</div>
          </div>
        </div>
      </div>}

      {phase>=2&&<div className="num-count" style={{background:C.s2,borderRadius:12,padding:20,marginBottom:14}}>
        <div style={{fontFamily:'DM Mono',fontSize:8,color:'#5a7a9a',letterSpacing:2,marginBottom:12}}>FINANCIALS</div>
        {[['Revenue',fC(data.revenue),C.green],['Opex + Interest',`-${fC(data.opex+data.interest)}`,C.red],['Actions',data.invSpend>0?`-${fC(data.invSpend)}`:'—',data.invSpend>0?C.amber:C.d2],['NET FLOW',`${data.netF>=0?'+':''}${fC(data.netF)}`,data.netF>=0?C.green:C.red]].map(([l,v,c],i)=>(
          <div key={l} style={{display:'flex',justifyContent:'space-between',padding:'5px 0',borderBottom:i<3?`1px solid ${C.b1}`:'none'}}>
            <span style={{fontSize:i===3?12:10.5,color:i===3?C.t:C.d,fontWeight:i===3?600:400}}>{l}</span>
            <span style={{fontFamily:'DM Mono',fontSize:i===3?14:11,color:c,fontWeight:i===3?700:400}}>{v}</span>
          </div>
        ))}
      </div>}

      {phase>=3&&<>
        {synergies.length>0&&<div className="slide-up" style={{background:`${C.amber}10`,border:`1px solid ${C.amber}40`,borderRadius:9,padding:'9px 14px',marginBottom:10}}>
          {synergies.map((s,i)=><div key={i} style={{display:'flex',gap:8,alignItems:'center',marginBottom:i<synergies.length-1?5:0}}>
            <span style={{fontSize:11}}>⚡</span>
            <span style={{fontFamily:'DM Mono',fontSize:9,color:C.amber,fontWeight:700}}>{s.label}</span>
            <span style={{fontSize:9,color:C.d}}>{s.bonus} applied</span>
          </div>)}
        </div>}
        {rivalMoves.length>0&&<div className="slide-up" style={{marginBottom:14}}>
          {rivalMoves.map((m,i)=><div key={i} style={{display:'flex',gap:8,alignItems:'center',padding:'5px 0',borderBottom:i<rivalMoves.length-1?`1px solid ${C.b1}`:'none'}}>
            <div style={{width:6,height:6,borderRadius:'50%',background:m.col,flexShrink:0}}/>
            <span style={{fontSize:9.5,color:C.d,flex:1}}><span style={{color:m.col,fontWeight:600}}>{m.name}:</span> {m.move}</span>
          </div>)}
        </div>}
      </>}

      <div style={{textAlign:'center',marginTop:4}}>
        <button onClick={onClose} style={{background:`linear-gradient(135deg,${C.teal},${C.sky})`,color:'#000',border:'none',borderRadius:9,padding:'13px 40px',fontSize:12,fontWeight:700,cursor:'pointer',fontFamily:'DM Mono',letterSpacing:2.5,boxShadow:`0 0 28px ${C.teal}45`}}>
          CONTINUE →
        </button>
        <div style={{fontFamily:'DM Mono',fontSize:8,color:C.d2,marginTop:8}}>click anywhere to skip</div>
      </div>
    </div>
  </div>;
}

// ─── NewsModal ────────────────────────────────────────────────────────────────
function NewsModal({headline,subhead,yr,q,co,onClose}){
  if(!headline) return null;
  return <div style={{position:'fixed',inset:0,background:'rgba(4,10,20,.9)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:500,backdropFilter:'blur(12px)'}} onClick={onClose}>
    <div className="news-in" onClick={e=>e.stopPropagation()} style={{width:500,background:'#f5f0e8',borderRadius:4,boxShadow:'0 40px 120px rgba(0,0,0,.95),inset 0 0 0 6px #e8e3d0',overflow:'hidden'}}>
      {/* Masthead */}
      <div style={{background:'#1a1008',padding:'10px 20px',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
        <div style={{fontFamily:'Georgia,serif',fontSize:22,fontWeight:700,color:'#f5f0e8',letterSpacing:3}}>THE MOBILE TIMES</div>
        <div style={{fontFamily:'DM Mono',fontSize:9,color:'#a89060'}}>EST. 1993 · {yr} Q{q}</div>
      </div>
      <div style={{height:2,background:`repeating-linear-gradient(90deg,#1a1008 0,#1a1008 8px,transparent 8px,transparent 12px)`}}/>
      {/* Content */}
      <div style={{padding:'20px 24px 24px'}}>
        <div style={{fontFamily:'DM Mono',fontSize:7,color:'#666',letterSpacing:2,marginBottom:8,borderBottom:'1px solid #ccc',paddingBottom:5}}>TELECOMS — EXCLUSIVE REPORT</div>
        <div style={{fontFamily:'Georgia,serif',fontSize:26,fontWeight:700,color:'#1a1008',lineHeight:1.25,marginBottom:10}}>{headline}</div>
        {subhead&&<div style={{fontFamily:'Georgia,serif',fontSize:14,color:'#3a3020',lineHeight:1.6,marginBottom:16,borderLeft:'3px solid #a89060',paddingLeft:12,fontStyle:'italic'}}>{subhead}</div>}
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',borderTop:'1px solid #ccc',paddingTop:12,marginTop:4}}>
          <div style={{fontFamily:'DM Mono',fontSize:8,color:'#888'}}>By our City Correspondent · {yr}</div>
          <button onClick={onClose} style={{background:'#1a1008',color:'#f5f0e8',border:'none',borderRadius:3,padding:'7px 18px',cursor:'pointer',fontFamily:'DM Mono',fontSize:9,fontWeight:700,letterSpacing:1}}>CLOSE ×</button>
        </div>
      </div>
    </div>
  </div>;
}

// ─── AchievementPopup ─────────────────────────────────────────────────────────
function AchievementPopup({ach,onClose}){
  useEffect(()=>{const t=setTimeout(onClose,4500);return()=>clearTimeout(t);},[]);
  return <div className="badge-pop" style={{position:'fixed',top:70,right:18,background:C.s1,border:`2px solid ${C.amber}60`,borderRadius:14,padding:'14px 18px',zIndex:550,boxShadow:`0 8px 40px rgba(0,0,0,.8),0 0 30px ${C.amber}25`,width:260}}>
    <div style={{display:'flex',gap:12,alignItems:'center'}}>
      <div style={{fontSize:28,flexShrink:0}}>{ach.icon}</div>
      <div style={{flex:1}}>
        <div style={{fontFamily:'DM Mono',fontSize:7.5,color:C.amber,letterSpacing:2,marginBottom:2}}>ACHIEVEMENT UNLOCKED</div>
        <div style={{fontSize:13,fontWeight:700,color:C.t,marginBottom:2}}>{ach.label}</div>
        <div style={{fontSize:9.5,color:C.d}}>{ach.desc}</div>
      </div>
    </div>
  </div>;
}

// ─── BoardTargetsPanel ────────────────────────────────────────────────────────
function BoardTargetsPanel({targets,co,yr}){
  if(!targets||!targets.length) return null;
  return <div style={{background:C.s1,border:`1px solid ${C.violet}40`,borderRadius:8,padding:'10px 12px'}}>
    <div style={{fontFamily:'DM Mono',fontSize:7.5,color:C.violet,letterSpacing:2,marginBottom:8}}>BOARD TARGETS · {yr}</div>
    {targets.map((t,i)=>{
      const val=t.metric==='subs'?co.subs:t.metric==='revenue'?co.revenue:t.metric==='qual'?co.qual:t.metric==='mktShare'?co.mktShare:t.metric==='debt'?co.debt:co.cash;
      const pct=t.inverse?Math.min(100,(t.target/Math.max(val,1))*100):Math.min(100,(val/t.target)*100);
      const done=t.achieved;const fail=t.failed;
      const col=done?C.green:fail?C.red:pct>70?C.amber:C.violet;
      return <div key={i} style={{marginBottom:i<targets.length-1?10:0}}>
        <div style={{display:'flex',justifyContent:'space-between',marginBottom:3}}>
          <span style={{fontSize:9.5,color:done?C.green:fail?C.red:C.d,lineHeight:1.3,flex:1,paddingRight:8}}>{t.label}</span>
          <span style={{fontFamily:'DM Mono',fontSize:9,color:col,fontWeight:700,flexShrink:0}}>{done?'✓':fail?'✗':`${Math.round(pct)}%`}</span>
        </div>
        <div style={{height:4,background:C.b1,borderRadius:2,overflow:'hidden'}}>
          <div style={{height:'100%',width:`${pct}%`,background:col,borderRadius:2,transition:'width .5s ease'}}/>
        </div>
        <div style={{fontFamily:'DM Mono',fontSize:7.5,color:C.d2,marginTop:2}}>
          {t.metric==='revenue'||t.metric==='cash'||t.metric==='debt'?`${fC(val)} / ${fC(t.target)}`:t.metric==='qual'||t.metric==='mktShare'?`${val.toFixed(1)} / ${t.target.toFixed(1)}`:fN(val)+' / '+fN(t.target)}
        </div>
      </div>;
    })}
    <div style={{marginTop:8,fontSize:8.5,color:C.d,lineHeight:1.5}}>
      {targets.every(t=>t.achieved)?'🎉 All targets met! Board is impressed.':targets.some(t=>t.failed)?'⚠ Missed targets — board pressure building.':'Hit targets for a cash bonus next quarter.'}
    </div>
  </div>;
}

function DecisionQueuePanel({quarterPhase,decisionQueue,pendingConsequences,boardGoodwill,attentionPoints,emergencyBudget,marketStance,executiveAssignments,activeArc,frontTracker,crisisPressure,tacticalWindows,onOpenDecision}){
  return <div style={{background:C.s1,border:`1px solid ${C.pink}40`,borderRadius:8,padding:'10px 12px'}}>
    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:8}}>
      <span style={{fontFamily:'DM Mono',fontSize:7.5,color:C.pink,letterSpacing:2}}>DECISION QUEUE</span>
      <span style={{fontFamily:'DM Mono',fontSize:8,color:C.amber}}>AP {attentionPoints} · GOODWILL {boardGoodwill}</span>
    </div>
    <div style={{fontSize:9.5,color:C.d,marginBottom:8}}>
      {quarterPhase==='planning'?'Pick actions, then advance into live scenarios.':quarterPhase==='live_scenario'?'Handle live decisions before quarter resolution.':quarterPhase==='response'?'Spend goodwill or emergency budget to stabilise the quarter.':'Quarter results are ready.'}
    </div>
    <div style={{display:'flex',gap:5,flexWrap:'wrap',marginBottom:8}}>
      <Chip label={`Stance: ${MARKET_STANCES[marketStance]?.label||'Balanced'}`} col={C.teal}/>
      <Chip label={`Exec: ${EXEC_ASSIGNMENTS[executiveAssignments.primary]?.label||'Unassigned'}`} col={C.violet}/>
      <Chip label={`Budget: ${fC(emergencyBudget)}`} col={C.green}/>
      <Chip label={`${decisionQueue.length} live`} col={decisionQueue.length?C.amber:C.d}/>
      <Chip label={`${pendingConsequences.length} follow-up`} col={pendingConsequences.length?C.red:C.d}/>
      <Chip label={`Fronts ${frontTracker?.resolved||0}/${frontTracker?.required||0}`} col={(frontTracker?.resolved||0)>=(frontTracker?.required||0)&&frontTracker?.required>0?C.green:C.amber}/>
      <Chip label={`Pressure ${crisisPressure||0}/12`} col={(crisisPressure||0)>=8?C.red:C.amber}/>
      <Chip label={`Windows ${tacticalWindows?.length||0}`} col={tacticalWindows?.length?C.violet:C.d}/>
      {activeArc?.id&&<Chip label={`Arc: ${BIG_BET_LIBRARY[activeArc.id]?.label||activeArc.id}`} col={BIG_BET_LIBRARY[activeArc.id]?.color||C.violet}/>}
    </div>
    {decisionQueue.length===0
      ?<div style={{fontSize:9,color:C.d2}}>No unresolved items in the queue.</div>
      :decisionQueue.slice(0,4).map((item,i)=>{
        const step=getDecisionStep(item);
        return <button key={item.id||i} onClick={()=>onOpenDecision(item)} style={{width:'100%',background:C.s2,border:`1px solid ${item.urgent?C.red+'55':C.b1}`,borderRadius:7,padding:'8px 10px',textAlign:'left',cursor:'pointer',marginBottom:i<Math.min(4,decisionQueue.length)-1?6:0}}>
        <div style={{display:'flex',justifyContent:'space-between',marginBottom:2}}>
          <span style={{fontSize:10.5,color:C.t,fontWeight:600}}>{step?.head||item.head}</span>
          <span style={{fontFamily:'DM Mono',fontSize:7.5,color:item.urgent?C.red:C.d}}>{item.category?.toUpperCase()}</span>
        </div>
        <div style={{fontSize:8.5,color:C.d,lineHeight:1.5,marginBottom:step?.telegraph?4:0}}>{item.preview||step?.preview||step?.body||item.body}</div>
        <div style={{display:'flex',gap:5,flexWrap:'wrap'}}>
          {step?.telegraph&&<Chip label={step.telegraph} col={C.amber}/>}
          {step?.rewardPreview&&<Chip label={step.rewardPreview} col={C.green}/>}
          {item.frontType&&<Chip label={`Front ${item.frontType}`} col={C.violet}/>}
          {item.urgency!=null&&<Chip label={`Urgency ${item.urgency}`} col={item.urgency>=3?C.red:C.amber}/>}
          {item.regionId&&<Chip label={REGIONS.find(r=>r.id===item.regionId)?.label||item.regionId} col={C.sky}/>}
        </div>
      </button>;
      })}
  </div>;
}

function CommandCenterPanel({selectedRegion,selectedRival,quarterFronts,attentionPoints,boardGoodwill,emergencyBudget,regionalControl,crisisPressure,tacticalWindows,onRegionAction,onRivalAction,onFocusRegion,onFocusRival,onScoutRival}){
  const regionCol=selectedRegion?.col||C.sky;
  const rivalCol=selectedRival?.color||C.pink;
  return <div style={{background:C.s1,border:`1px solid ${C.teal}33`,borderRadius:8,padding:'10px 12px'}}>
    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:8}}>
      <span style={{fontFamily:'DM Mono',fontSize:7.5,color:C.teal,letterSpacing:2}}>COMMAND CENTER</span>
      <span style={{fontFamily:'DM Mono',fontSize:8,color:C.amber}}>AP {attentionPoints} · {fC(emergencyBudget)}</span>
    </div>
    <div style={{fontSize:9.5,color:C.d,marginBottom:10,lineHeight:1.5}}>
      Click a region or rival to lock the quarter's focus, then spend attention on the response you want.
    </div>
    <div style={{display:'grid',gap:8}}>
      <div style={{background:C.s2,border:`1px solid ${regionCol}35`,borderRadius:7,padding:'8px 9px'}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:4}}>
          <div>
            <div style={{fontSize:10.5,fontWeight:700,color:regionCol}}>{selectedRegion?.label||'No region selected'}</div>
            <div style={{fontSize:8,color:C.d}}>{selectedRegion?.localTrait||'Pick a region to focus it.'}</div>
          </div>
          {selectedRegion&&<button onClick={()=>onFocusRegion?.(selectedRegion)} style={{background:'transparent',border:`1px solid ${regionCol}35`,borderRadius:5,padding:'4px 7px',cursor:'pointer',fontFamily:'DM Mono',fontSize:7.5,color:regionCol}}>FOCUS</button>}
        </div>
        {selectedRegion&&<div style={{display:'flex',gap:5,flexWrap:'wrap',marginBottom:8}}>
          <Chip label={`${selectedRegion.share.toFixed(1)}% share`} col={C.green}/>
          <Chip label={`Pressure ${selectedRegion.pressure}`} col={selectedRegion.pressure>72?C.red:selectedRegion.pressure>48?C.amber:C.teal}/>
          <Chip label={`Lead: ${selectedRegion.rivalLeader}`} col={selectedRegion.rivalLeader==='You'?C.green:C.pink}/>
          <Chip label={`${(REGIONAL_CONTROL_STATES[selectedRegion.controlState]?.label||'CONTESTED')}`} col={REGIONAL_CONTROL_STATES[selectedRegion.controlState]?.col||C.amber}/>
        </div>}
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr 1fr 1fr',gap:4}}>
          {[
            {id:'surge',label:'SURGE',col:C.teal},
            {id:'promo',label:'PROMO',col:C.green},
            {id:'retention',label:'RET',col:C.violet},
            {id:'regulator',label:'REG',col:C.amber},
            {id:'contain',label:'PR',col:C.pink},
          ].map(action=><button key={action.id} onClick={()=>selectedRegion&&onRegionAction?.(selectedRegion,action.id)} disabled={!selectedRegion} style={{background:selectedRegion?`${action.col}12`:C.b1,border:`1px solid ${action.col}35`,borderRadius:5,padding:'5px 0',cursor:selectedRegion?'pointer':'default',fontFamily:'DM Mono',fontSize:7.5,color:selectedRegion?action.col:C.d2}}>{action.label}</button>)}
        </div>
      </div>
      <div style={{background:C.s2,border:`1px solid ${rivalCol}35`,borderRadius:7,padding:'8px 9px'}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:4}}>
          <div>
            <div style={{fontSize:10.5,fontWeight:700,color:rivalCol}}>{selectedRival?.name||'No rival selected'}</div>
            <div style={{fontSize:8,color:C.d}}>{selectedRival?.personality||'Pick a rival to pressure or scout.'}</div>
          </div>
          {selectedRival&&<button onClick={()=>onFocusRival?.(selectedRival)} style={{background:'transparent',border:`1px solid ${rivalCol}35`,borderRadius:5,padding:'4px 7px',cursor:'pointer',fontFamily:'DM Mono',fontSize:7.5,color:rivalCol}}>FOCUS</button>}
        </div>
        {selectedRival&&<div style={{display:'flex',gap:5,flexWrap:'wrap',marginBottom:8}}>
          <Chip label={`Feud ${Math.max(0,selectedRival.feud||0)}/5`} col={C.amber}/>
          <Chip label={`${selectedRival.tech||'1G'} tech`} col={TC[selectedRival.tech]||C.sky}/>
          <Chip label={`${fN(selectedRival.subs)} subs`} col={rivalCol}/>
        </div>}
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:4}}>
          <button onClick={()=>selectedRival&&onScoutRival?.(selectedRival)} disabled={!selectedRival} style={{background:selectedRival?`${rivalCol}12`:C.b1,border:`1px solid ${rivalCol}35`,borderRadius:5,padding:'5px 0',cursor:selectedRival?'pointer':'default',fontFamily:'DM Mono',fontSize:7.5,color:selectedRival?rivalCol:C.d2}}>SCOUT</button>
          <button onClick={()=>selectedRival&&onRivalAction?.(selectedRival,'undercut')} disabled={!selectedRival} style={{background:selectedRival?`${C.pink}12`:C.b1,border:`1px solid ${C.pink}35`,borderRadius:5,padding:'5px 0',cursor:selectedRival?'pointer':'default',fontFamily:'DM Mono',fontSize:7.5,color:selectedRival?C.pink:C.d2}}>UNDERCUT</button>
          <button onClick={()=>selectedRival&&onRivalAction?.(selectedRival,'poach')} disabled={!selectedRival} style={{background:selectedRival?`${C.green}12`:C.b1,border:`1px solid ${C.green}35`,borderRadius:5,padding:'5px 0',cursor:selectedRival?'pointer':'default',fontFamily:'DM Mono',fontSize:7.5,color:selectedRival?C.green:C.d2}}>POACH</button>
        </div>
      </div>
    </div>
    {quarterFronts.length>0&&<div style={{marginTop:8}}>
      <div style={{fontFamily:'DM Mono',fontSize:7,color:C.d,letterSpacing:1.5,marginBottom:5}}>ACTIVE FRONTS</div>
      <div style={{display:'flex',flexWrap:'wrap',gap:5}}>
        {quarterFronts.map(front=><Chip key={front.id} label={`${front.label}: ${front.detail}`} col={front.col||C.d}/>)}
      </div>
    </div>}
    <div style={{display:'flex',gap:5,flexWrap:'wrap',marginTop:8}}>
      <Chip label={`Goodwill ${boardGoodwill}`} col={C.amber}/>
      <Chip label={`AP ${attentionPoints}`} col={attentionPoints?C.green:C.d}/>
      <Chip label={`Control ${Math.round(regionalControl?.avgScore||0)}`} col={C.sky}/>
      <Chip label={`Contested ${regionalControl?.contested||0}`} col={(regionalControl?.contested||0)>=3?C.red:C.amber}/>
      <Chip label={`Pressure ${crisisPressure||0}/12`} col={(crisisPressure||0)>=8?C.red:C.amber}/>
      <Chip label={`Windows ${tacticalWindows?.length||0}`} col={tacticalWindows?.length?C.violet:C.d}/>
    </div>
  </div>;
}

function InteractiveDecisionModal({item,onChoose,onClose}){
  if(!item) return null;
  const step=getDecisionStep(item);
  const col={rival:C.pink,regulatory:C.amber,commercial:C.green,network:C.teal,response:C.violet,follow_up:C.red}[item.category]||C.teal;
  return <div style={{position:'fixed',inset:0,background:'rgba(4,10,20,.94)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:450,backdropFilter:'blur(12px)'}}>
    <div className="in" style={{background:C.s1,border:`1px solid ${col}55`,borderRadius:18,padding:28,width:560,boxShadow:`0 0 100px ${col}18`}}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:14}}>
        <div style={{display:'flex',gap:8,alignItems:'center'}}>
          <span style={{background:`${col}18`,border:`1px solid ${col}40`,borderRadius:4,padding:'3px 8px',fontFamily:'DM Mono',fontSize:7.5,color:col,letterSpacing:2}}>{(item.category||'decision').toUpperCase()}</span>
          {item.urgent&&<span style={{background:C.rA,border:`1px solid ${C.red}40`,borderRadius:4,padding:'3px 8px',fontFamily:'DM Mono',fontSize:7.5,color:C.red,letterSpacing:2}}>URGENT</span>}
          {item.steps?.length>1&&<span style={{background:C.s2,border:`1px solid ${C.b2}`,borderRadius:4,padding:'3px 8px',fontFamily:'DM Mono',fontSize:7.5,color:C.d,letterSpacing:2}}>STEP {(step?.stepIndex||0)+1}/{item.steps.length}</span>}
        </div>
        <button onClick={onClose} style={{background:'transparent',color:C.d,border:`1px solid ${C.b2}`,borderRadius:6,padding:'5px 10px',cursor:'pointer',fontFamily:'DM Mono',fontSize:8}}>LATER</button>
      </div>
      <div style={{fontFamily:'Syne',fontSize:22,fontWeight:800,color:C.t,marginBottom:8}}>{step?.head||item.head}</div>
      <div style={{display:'flex',gap:6,flexWrap:'wrap',marginBottom:10}}>
        {step?.telegraph&&<Chip label={step.telegraph} col={C.amber}/>}
        {step?.rewardPreview&&<Chip label={step.rewardPreview} col={C.green}/>}
        {item.rivalId&&<Chip label={(item.rivalName||item.rivalId).toUpperCase()} col={C.pink}/>}
        {item.regionId&&<Chip label={(REGIONS.find(r=>r.id===item.regionId)?.label||item.regionId).toUpperCase()} col={C.sky}/>}
        {item.frontType&&<Chip label={`FRONT ${item.frontType.toUpperCase()}`} col={C.violet}/>}
        {item.urgency!=null&&<Chip label={`URGENCY ${item.urgency}`} col={item.urgency>=3?C.red:C.amber}/>}
      </div>
      <div style={{fontSize:11.5,color:C.d,lineHeight:1.8,marginBottom:18}}>{step?.body||item.body}</div>
      <div style={{display:'flex',flexDirection:'column',gap:8}}>
        {(step?.opts||item.opts||[]).map((opt,i)=><button key={i} onClick={()=>onChoose(opt)} style={{background:C.s2,border:`1px solid ${C.b2}`,borderRadius:9,padding:'10px 12px',textAlign:'left',cursor:'pointer'}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:5}}>
            <span style={{fontSize:11.5,color:C.t,fontWeight:600}}>{opt.l}</span>
            {(opt.costTag||getDecisionCostLabel(opt))&&<span style={{fontFamily:'DM Mono',fontSize:8,color:C.amber}}>{opt.costTag||getDecisionCostLabel(opt)}</span>}
          </div>
          <div style={{fontSize:9,color:C.d,lineHeight:1.5,marginBottom:(opt.telegraph||opt.rewardPreview)?5:0}}>{opt.desc||opt.bonus||'Take this line.'}</div>
          <div style={{display:'flex',gap:5,flexWrap:'wrap'}}>
            {opt.telegraph&&<Chip label={opt.telegraph} col={C.red}/>}
            {opt.rewardPreview&&<Chip label={opt.rewardPreview} col={C.green}/>}
          </div>
        </button>)}
      </div>
      {item.canDefer&&<button onClick={()=>onChoose({l:'Defer this decision',desc:'Take smaller immediate relief, accept delayed risk.',__defer:true})} style={{marginTop:10,background:'transparent',border:`1px dashed ${C.amber}66`,borderRadius:8,padding:'8px 10px',cursor:'pointer',fontFamily:'DM Mono',fontSize:8,color:C.amber,letterSpacing:1.2}}>
        DEFER TO NEXT QUARTER
      </button>}
    </div>
  </div>;
}

function WarRoomPanel({boardGoodwill,attentionPoints,emergencyBudget,onPulse,onInterrupt,onBoost}){
  return <div style={{background:C.s1,border:`1px solid ${C.red}35`,borderRadius:8,padding:'10px 12px'}}>
    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:8}}>
      <span style={{fontFamily:'DM Mono',fontSize:7.5,color:C.red,letterSpacing:2}}>WAR ROOM</span>
      <span style={{fontFamily:'DM Mono',fontSize:8,color:C.amber}}>AP {attentionPoints} · {fC(emergencyBudget)}</span>
    </div>
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:6}}>
      <button onClick={()=>onPulse('network')} style={{background:C.s2,border:`1px solid ${C.b1}`,borderRadius:7,padding:'8px 9px',cursor:'pointer',textAlign:'left'}}>
        <div style={{fontSize:10,fontWeight:700,color:C.teal,marginBottom:2}}>Boost Network</div>
        <div style={{fontSize:8,color:C.d}}>1 AP · emergency budget for a quick quality burst.</div>
      </button>
      <button onClick={()=>onPulse('brand')} style={{background:C.s2,border:`1px solid ${C.b1}`,borderRadius:7,padding:'8px 9px',cursor:'pointer',textAlign:'left'}}>
        <div style={{fontSize:10,fontWeight:700,color:C.pink,marginBottom:2}}>Spin The Story</div>
        <div style={{fontSize:8,color:C.d}}>1 AP to cool media heat and lift mood.</div>
      </button>
      <button onClick={onInterrupt} style={{background:C.s2,border:`1px solid ${C.b1}`,borderRadius:7,padding:'8px 9px',cursor:'pointer',textAlign:'left'}}>
        <div style={{fontSize:10,fontWeight:700,color:C.amber,marginBottom:2}}>Counter Rival</div>
        <div style={{fontSize:8,color:C.d}}>1 AP to generate a live tactical counter-move.</div>
      </button>
      <button onClick={onBoost} style={{background:C.s2,border:`1px solid ${C.b1}`,borderRadius:7,padding:'8px 9px',cursor:'pointer',textAlign:'left'}}>
        <div style={{fontSize:10,fontWeight:700,color:C.green,marginBottom:2}}>Spend Goodwill</div>
        <div style={{fontSize:8,color:C.d}}>Board cash or confidence top-up. {boardGoodwill} left.</div>
      </button>
    </div>
  </div>;
}

function RegionPressurePanel({regions,selectedRegionId,attentionPoints,onAct,onSelectRegion}){
  return <div>
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:6}}>
      {regions.map(region=><div key={region.id} onClick={()=>onSelectRegion?.(region)} role="button" tabIndex={0} style={{background:selectedRegionId===region.id?`${region.col}18`:C.s2,border:`1px solid ${selectedRegionId===region.id?region.col+'70':region.col+'35'}`,borderRadius:7,padding:'8px 9px',cursor:'pointer',boxShadow:selectedRegionId===region.id?`0 0 0 1px ${region.col}40 inset`:'none'}}>
        <div style={{display:'flex',justifyContent:'space-between',marginBottom:2}}>
          <span style={{fontSize:10,fontWeight:700,color:region.col}}>{region.label}{selectedRegionId===region.id?' · FOCUS':''}</span>
          <span style={{fontFamily:'DM Mono',fontSize:7,color:C.d}}>{region.level}</span>
        </div>
        <div style={{fontSize:8,color:C.d,marginBottom:4,lineHeight:1.45}}>{region.localTrait}</div>
        <div style={{display:'flex',gap:5,flexWrap:'wrap',marginBottom:6}}>
          <Chip label={`${region.share.toFixed(1)}% share`} col={C.green}/>
          <Chip label={`Lead: ${region.rivalLeader}`} col={region.rivalLeader==='You'?C.green:C.pink}/>
          <Chip label={`Mood ${Math.round(region.brandMood)}`} col={C.teal}/>
          <Chip label={`${(REGIONAL_CONTROL_STATES[region.controlState]?.label||'CONTESTED')}`} col={REGIONAL_CONTROL_STATES[region.controlState]?.col||C.amber}/>
          <Chip label={`Risk ${Math.round(region.incidentRisk||0)}`} col={(region.incidentRisk||0)>65?C.red:C.amber}/>
        </div>
        <div style={{fontSize:8,color:C.d,marginBottom:4}}>{region.issue}</div>
        <div style={{height:4,background:C.b1,borderRadius:2,overflow:'hidden',marginBottom:6}}>
          <div style={{height:'100%',width:`${region.pressure}%`,background:region.col,borderRadius:2}}/>
        </div>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr 1fr 1fr',gap:4}}>
          {[
            {id:'surge',label:'SURGE',col:C.teal},
            {id:'promo',label:'PROMO',col:C.green},
            {id:'retention',label:'RET',col:C.violet},
            {id:'regulator',label:'REG',col:C.amber},
            {id:'contain',label:'PR',col:C.pink},
          ].map(action=><button key={action.id} onClick={e=>{e.stopPropagation();onAct(region,action.id);}} style={{background:'transparent',border:`1px solid ${action.col}35`,borderRadius:5,padding:'5px 0',cursor:'pointer',fontFamily:'DM Mono',fontSize:7.5,color:action.col}}>
            {action.label}
          </button>)}
        </div>
      </div>)}
    </div>
  </div>;
}

function OfferBuilderPanel({offerConfig,onSelect}){
  const groups=[
    {key:'pricePosture',label:'PRICE POSTURE',options:PRICE_POSTURES},
    {key:'deviceSubsidy',label:'DEVICE SUBSIDY',options:DEVICE_SUBSIDIES},
    {key:'servicePromise',label:'SERVICE PROMISE',options:SERVICE_PROMISES},
  ];
  return <div>
    {groups.map((group,groupIndex)=><div key={group.key} style={{marginBottom:groupIndex<groups.length-1?10:0}}>
      <div style={{fontFamily:'DM Mono',fontSize:7,color:C.d,letterSpacing:1.5,marginBottom:5}}>{group.label}</div>
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:5}}>
        {Object.entries(group.options).map(([id,meta])=><button key={id} onClick={()=>onSelect(group.key,id)} style={{background:offerConfig[group.key]===id?`${C.green}18`:C.s2,color:offerConfig[group.key]===id?C.green:C.d,border:`1px solid ${offerConfig[group.key]===id?C.green+'55':C.b1}`,borderRadius:6,padding:'7px 8px',cursor:'pointer',textAlign:'left'}}>
          <div style={{fontSize:8.5,fontWeight:700,marginBottom:2}}>{meta.label}</div>
          <div style={{fontSize:7.2,lineHeight:1.35,opacity:.9}}>{meta.desc}</div>
        </button>)}
      </div>
    </div>)}
  </div>;
}

function RivalHeatPanel({rivals,rivalFeuds,intel,selectedRivalId,onScout,onSelectRival,onRivalAction}){
  return <div>
    <div style={{fontFamily:'DM Mono',fontSize:7,color:C.d,marginBottom:6}}>INTEL {intel}</div>
    <div style={{display:'grid',gap:6}}>
      {rivals.map(r=>{
        const feud=rivalFeuds[r.id]||0;
        const isSelected=selectedRivalId===r.id;
        return <div key={r.id} onClick={()=>onSelectRival?.(r)} role="button" tabIndex={0} style={{background:isSelected?`${r.color}12`:C.s2,border:`1px solid ${isSelected?r.color+'70':r.color+'25'}`,borderRadius:7,padding:'7px 8px',cursor:'pointer',boxShadow:isSelected?`0 0 0 1px ${r.color}40 inset`:'none'}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:4}}>
            <div>
              <div style={{fontSize:10,color:r.color,fontWeight:700}}>{r.name}{isSelected?' · FOCUS':''}</div>
              <div style={{fontSize:8,color:C.d}}>{r.personality||'Measured'} · {(r.preferredRegions||[]).slice(0,2).map(id=>REGIONS.find(x=>x.id===id)?.label||id).join(', ')||'National'}</div>
            </div>
            <button onClick={e=>{e.stopPropagation();onScout(r);}} style={{background:'transparent',border:`1px solid ${r.color}35`,borderRadius:5,padding:'4px 7px',cursor:'pointer',fontFamily:'DM Mono',fontSize:7.5,color:r.color}}>SCOUT</button>
          </div>
          <div style={{display:'flex',gap:4,flexWrap:'wrap',marginBottom:4}}>
            {(r.signatureMoves||[]).slice(0,2).map(sig=><Chip key={sig} label={RIVAL_SIGNATURE_LIBRARY[sig]?.label||sig} col={r.color}/>)}
          </div>
          <div style={{display:'flex',justifyContent:'space-between',marginBottom:3}}>
            <span style={{fontFamily:'DM Mono',fontSize:7.5,color:C.d}}>FEUD</span>
            <span style={{fontFamily:'DM Mono',fontSize:7.5,color:feud>2?C.red:C.amber}}>{feud}/5</span>
          </div>
          <Bar_ val={feud} max={5} col={feud>2?C.red:C.amber}/>
          {isSelected&&<div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:4,marginTop:6}}>
            <button onClick={e=>{e.stopPropagation();onRivalAction?.(r,'undercut');}} style={{background:`${C.pink}10`,border:`1px solid ${C.pink}30`,borderRadius:5,padding:'4px 0',cursor:'pointer',fontFamily:'DM Mono',fontSize:7.5,color:C.pink}}>UNDERCUT</button>
            <button onClick={e=>{e.stopPropagation();onRivalAction?.(r,'poach');}} style={{background:`${C.green}10`,border:`1px solid ${C.green}30`,borderRadius:5,padding:'4px 0',cursor:'pointer',fontFamily:'DM Mono',fontSize:7.5,color:C.green}}>POACH</button>
          </div>}
        </div>;
      })}
    </div>
  </div>;
}

function BigBetPanel({activeArc,arcMilestones,yr,marketMomentum,boardConfidence,mediaHeat,responseStreak}){
  const arc=activeArc?.id?BIG_BET_LIBRARY[activeArc.id]:null;
  return <div style={{background:C.s1,border:`1px solid ${C.violet}35`,borderRadius:8,padding:'10px 12px'}}>
    <div style={{fontFamily:'DM Mono',fontSize:7.5,color:C.violet,letterSpacing:2,marginBottom:8}}>BIG BETS & MOMENTUM</div>
    {arc?<div style={{background:C.s2,border:`1px solid ${arc.color}35`,borderRadius:7,padding:'8px 9px',marginBottom:8}}>
      <div style={{display:'flex',justifyContent:'space-between',marginBottom:3}}>
        <span style={{fontSize:10.5,color:arc.color,fontWeight:700}}>{arc.label}</span>
        <span style={{fontFamily:'DM Mono',fontSize:7.5,color:C.d}}>STAGE {(activeArc.progress||0)+1}/{arc.milestones.length}</span>
      </div>
      <div style={{fontSize:8.2,color:C.d,lineHeight:1.45,marginBottom:5}}>{arc.desc}</div>
      <Bar_ val={activeArc.progress||0} max={Math.max(1,arc.milestones.length-1)} col={arc.color}/>
    </div>:<div style={{fontSize:9,color:C.d,marginBottom:8}}>The next annual big-bet pitch will appear when the board resets priorities.</div>}
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:5,marginBottom:arcMilestones.length?8:0}}>
      <div style={{background:C.gA,borderRadius:6,padding:'6px 7px'}}>
        <div style={{fontFamily:'DM Mono',fontSize:7,color:C.d}}>MOMENTUM</div>
        <div style={{fontFamily:'DM Mono',fontSize:11,color:C.green,fontWeight:700}}>{marketMomentum}</div>
      </div>
      <div style={{background:C.aA,borderRadius:6,padding:'6px 7px'}}>
        <div style={{fontFamily:'DM Mono',fontSize:7,color:C.d}}>BOARD</div>
        <div style={{fontFamily:'DM Mono',fontSize:11,color:C.amber,fontWeight:700}}>{boardConfidence}</div>
      </div>
      <div style={{background:C.rA,borderRadius:6,padding:'6px 7px'}}>
        <div style={{fontFamily:'DM Mono',fontSize:7,color:C.d}}>MEDIA</div>
        <div style={{fontFamily:'DM Mono',fontSize:11,color:C.red,fontWeight:700}}>{mediaHeat}</div>
      </div>
      <div style={{background:C.vA,borderRadius:6,padding:'6px 7px'}}>
        <div style={{fontFamily:'DM Mono',fontSize:7,color:C.d}}>STREAK</div>
        <div style={{fontFamily:'DM Mono',fontSize:11,color:C.violet,fontWeight:700}}>{responseStreak}</div>
      </div>
    </div>
    {arcMilestones.length>0&&<div>
      <div style={{fontFamily:'DM Mono',fontSize:7,color:C.d,letterSpacing:1.5,marginBottom:5}}>RECENT ARC MILESTONES · {yr}</div>
      {arcMilestones.slice(-3).reverse().map((milestone,i)=><div key={`${milestone.arcId}-${i}`} style={{fontSize:8.2,color:C.d,lineHeight:1.45,marginBottom:i<Math.min(2,arcMilestones.length-1)?4:0}}>
        <span style={{color:BIG_BET_LIBRARY[milestone.arcId]?.color||C.violet,fontWeight:700}}>{BIG_BET_LIBRARY[milestone.arcId]?.label||milestone.arcId}:</span> {milestone.label}
      </div>)}
    </div>}
  </div>;
}

function FeedbackQueuePanel({items}){
  return <div>
    {items.length===0?<div style={{fontSize:9,color:C.d2}}>Clicks and quarter events will leave a visible trail here.</div>:items.slice(-5).reverse().map((item,i)=><div key={`${item.label}-${i}`} style={{padding:'5px 0',borderBottom:i<Math.min(4,items.length-1)?`1px solid ${C.b1}`:'none'}}>
      <div style={{display:'flex',justifyContent:'space-between',gap:8,marginBottom:2}}>
        <span style={{fontSize:9.2,color:item.col||C.t,fontWeight:700}}>{item.label}</span>
        <span style={{fontFamily:'DM Mono',fontSize:7,color:C.d}}>{item.when}</span>
      </div>
      <div style={{fontSize:8.2,color:C.d,lineHeight:1.45}}>{item.detail}</div>
    </div>)}
  </div>;
}

// ─── TutorialOverlay ─────────────────────────────────────────────────────────
const TUTORIAL_STEPS=[
  {title:'Welcome to Mobile Empire! 📱',body:'You\'re running a UK mobile operator from 1993 to 2030. Build from 1G to 5G, outmanoeuvre rivals, build your own handsets, and survive 37 years of market forces.',pos:'centre'},
  {title:'Left panel — your company',body:'Track coverage, brand, quality, churn, and government relations here. Watch your reputation — it affects subscriber growth and press coverage.',pos:'left'},
  {title:'Centre — your actions',body:'Each quarter, pick actions to grow subscribers, build infrastructure, or manage finances. Some actions are one-time only. Look for ⚡ SYNERGY bonuses when combining two complementary actions.',pos:'centre'},
  {title:'AI Advisor & Board Targets',body:'Gordon, your AI analyst, gives real strategic advice after each quarter. Above him, your board sets growth and revenue targets — hit them for cash bonuses.',pos:'right'},
  {title:'Ready to build your empire!',body:'Hit END QUARTER when your plan is set. Rivals react to your moves, crises happen randomly, and spectrum auctions can change everything. Good luck.',pos:'centre'},
];

function TutorialOverlay({step,onNext,onSkip}){
  if(step<=0||step>TUTORIAL_STEPS.length) return null;
  const s=TUTORIAL_STEPS[step-1];
  return <div style={{position:'fixed',inset:0,background:'rgba(4,10,20,.82)',zIndex:700,pointerEvents:'none'}}>
    <div style={{position:'absolute',bottom:80,left:'50%',transform:'translateX(-50%)',background:C.s1,border:`1.5px solid ${C.teal}55`,borderRadius:16,padding:28,width:420,boxShadow:`0 0 80px ${C.teal}20,0 24px 80px rgba(0,0,0,.9)`,pointerEvents:'all'}} className="slide-up">
      <div style={{fontFamily:'DM Mono',fontSize:7.5,color:C.teal,letterSpacing:2,marginBottom:8}}>TUTORIAL · STEP {step}/{TUTORIAL_STEPS.length}</div>
      <div style={{fontSize:15,fontWeight:700,color:C.t,marginBottom:8}}>{s.title}</div>
      <div style={{fontSize:11.5,color:C.d,lineHeight:1.7,marginBottom:20}}>{s.body}</div>
      <div style={{display:'flex',gap:8,justifyContent:'flex-end'}}>
        <button onClick={onSkip} style={{background:'transparent',color:C.d,border:`1px solid ${C.b2}`,borderRadius:7,padding:'8px 16px',cursor:'pointer',fontFamily:'DM Mono',fontSize:9}}>SKIP ALL</button>
        <button onClick={onNext} style={{background:step===TUTORIAL_STEPS.length?C.green:C.teal,color:'#000',border:'none',borderRadius:7,padding:'8px 20px',cursor:'pointer',fontFamily:'DM Mono',fontSize:9,fontWeight:700,letterSpacing:1}}>
          {step===TUTORIAL_STEPS.length?'LET\'S GO →':'NEXT →'}
        </button>
      </div>
    </div>
  </div>;
}

// ─── Setup ────────────────────────────────────────────────────────────────────
// ─── Setup ────────────────────────────────────────────────────────────────────
const DIFFICULTY_OPTS=[
  {id:'normal',  label:'Normal',    desc:'£90M cash · 28K subs · Standard rivals', icon:'📱', cash:90e6, subs:28000, debt:75e6, brand:26, rivalMult:1.0},
  {id:'startup', label:'Startup',   desc:'£30M cash · 8K subs · Hungry for growth', icon:'🌱', cash:30e6, subs:8000, debt:20e6, brand:15, rivalMult:1.0},
  {id:'turnaround',label:'Turnaround',desc:'£40M cash · 200M debt · Fix the mess',icon:'🔥', cash:40e6, subs:45000, debt:200e6, brand:30, rivalMult:1.1},
  {id:'easy',    label:'Easy Mode', desc:'£160M cash · 50K subs · Learning the ropes', icon:'🎓', cash:160e6, subs:50000, debt:20e6, brand:40, rivalMult:0.8},
];

function Setup({onStart}){
  const [name,setName]=useState('');
  const [diff,setDiff]=useState('normal');
  const go=()=>name.trim()&&onStart(name.trim(),diff);
  return <div style={{minHeight:'100vh',background:C.bg,display:'flex',alignItems:'center',justifyContent:'center',position:'relative',overflow:'hidden',fontFamily:'DM Sans,sans-serif'}}>
    <style>{CSS}</style>
    <div style={{position:'absolute',inset:0,opacity:.08,backgroundImage:`linear-gradient(${C.b1} 1px,transparent 1px),linear-gradient(90deg,${C.b1} 1px,transparent 1px)`,backgroundSize:'52px 52px'}}/>
    <div style={{position:'absolute',top:'28%',left:'50%',transform:'translate(-50%,-50%)',width:1000,height:1000,borderRadius:'50%',background:'radial-gradient(circle,rgba(0,229,204,.1) 0%,transparent 55%)',pointerEvents:'none'}}/>
    <div style={{position:'absolute',bottom:'-15%',right:'-8%',width:600,height:600,borderRadius:'50%',background:'radial-gradient(circle,rgba(163,116,255,.07) 0%,transparent 55%)',pointerEvents:'none'}}/>
    <div style={{width:560,position:'relative',zIndex:1}}>
      <div style={{textAlign:'center',marginBottom:36}}>
        <div style={{fontFamily:'DM Mono',color:C.teal,fontSize:8,letterSpacing:8,marginBottom:16,opacity:.55}}>UK MOBILE INDUSTRY · 1993–2030</div>
        <div style={{fontFamily:'Syne',fontSize:70,fontWeight:800,letterSpacing:-5,lineHeight:.88,color:C.t}}>MOBILE<br/><span style={{color:C.teal,textShadow:`0 0 40px ${C.teal}60`}}>EMPIRE</span></div>
        <div style={{color:C.d,fontSize:13,marginTop:24,lineHeight:2.2}}>
          AI-powered events. Real spectrum auctions. Staff to hire and fire.<br/>
          <span style={{color:C.teal+'88'}}>Beat 3 rivals from 1G to 5G dominance.</span>
        </div>
      </div>
      <div style={{background:C.s1,border:`1px solid ${C.b2}`,borderRadius:16,padding:28,marginBottom:14}}>
        <div style={{fontFamily:'DM Mono',fontSize:8,color:C.d,letterSpacing:2.5,marginBottom:9}}>YOUR COMPANY NAME</div>
        <input value={name} onChange={e=>setName(e.target.value)} onKeyDown={e=>e.key==='Enter'&&go()} placeholder="e.g. BritCell, NovaTel, SignalUK..."
          style={{width:'100%',background:C.s2,fontFamily:'DM Mono',border:`1px solid ${name?C.teal+'55':C.b2}`,borderRadius:8,color:C.t,fontSize:17,padding:'13px 15px',outline:'none',marginBottom:20,transition:'border-color .2s'}}/>
        <div style={{fontFamily:'DM Mono',fontSize:8,color:C.d,letterSpacing:2.5,marginBottom:10}}>DIFFICULTY</div>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8,marginBottom:22}}>
          {DIFFICULTY_OPTS.map(d=>(
            <div key={d.id} onClick={()=>setDiff(d.id)} style={{background:diff===d.id?`${C.teal}12`:C.s2,border:`1.5px solid ${diff===d.id?C.teal:C.b2}`,borderRadius:9,padding:'10px 12px',cursor:'pointer',transition:'all .15s'}}>
              <div style={{display:'flex',gap:7,alignItems:'center',marginBottom:4}}>
                <span style={{fontSize:14}}>{d.icon}</span>
                <span style={{fontSize:12,fontWeight:700,color:diff===d.id?C.teal:C.t}}>{d.label}</span>
              </div>
              <div style={{fontSize:9.5,color:C.d,lineHeight:1.4}}>{d.desc}</div>
            </div>
          ))}
        </div>
        <button onClick={go} style={{width:'100%',background:name.trim()?`linear-gradient(135deg,${C.teal},${C.sky})`:C.d2,color:name.trim()?'#000':C.d,border:'none',borderRadius:9,padding:'14px 0',fontSize:13,fontWeight:700,cursor:name.trim()?'pointer':'default',fontFamily:'DM Mono',letterSpacing:3,transition:'all .2s',boxShadow:name.trim()?`0 0 36px ${C.teal}50`:'none'}}>
          LAUNCH COMPANY →
        </button>
      </div>
      <div style={{textAlign:'center',marginTop:16,fontFamily:'DM Mono',fontSize:7.5,color:C.d2,letterSpacing:3}}>AI-POWERED · SPECTRUM AUCTIONS · 1G TO 5G · M&A · REACTIVE RIVALS</div>
    </div>
  </div>;
}

// ─── End Screen ───────────────────────────────────────────────────────────────
function EndScreen({co,rivals,yr,turn,reason,score,achievements,hist,onRestart}){
  const won=reason==='won';const col=won?C.green:C.red;
  const mkt=MKT[yr]||84e6;
  const all=[{name:co.name,subs:co.subs,col:C.teal,you:true},...rivals.map(r=>({name:r.name,subs:r.subs,col:r.color,you:false}))].sort((a,b)=>b.subs-a.subs);
  const rank=all.findIndex(a=>a.you)+1;
  const [debrief,setDebrief]=useState('');
  const [debriefLoading,setDebriefLoading]=useState(false);

  useEffect(()=>{
    async function fetchDebrief(){
      setDebriefLoading(true);
      const recentHist=hist.slice(-8);
      const peakSubs=Math.max(...hist.map(h=>h.subs*1000));
      const peakCash=Math.max(...hist.map(h=>h.cash*1e6));
      const turns=hist.length;
      const prompt=`You are a senior UK telecoms industry analyst writing a post-game debrief for "${co.name}", a mobile operator simulation.

FINAL STATE: ${yr} | ${reason==='won'?'Reached 2030 — simulation complete':'Went bankrupt'} | Rank: #${rank} of ${all.length}
Subscribers: ${fN(co.subs)} (${((co.subs/mkt)*100).toFixed(1)}% market share) | Cash: ${fC(co.cash)} | Debt: ${fC(co.debt)} | Tech: ${co.tech}
Peak subs: ${fN(peakSubs)} | Peak cash: ${fC(peakCash)} | Quarters played: ${turns}

FINAL STANDINGS: ${all.map((p,i)=>`#${i+1} ${p.name}: ${fN(p.subs)}`).join(', ')}

Write a sharp 3-sentence debrief of this company's story arc. Identify: (1) their defining strategic moment or pattern, (2) their biggest missed opportunity or mistake, (3) their legacy in the UK market. Be specific to the numbers. Write in past tense. No bullet points — flowing prose only.`;
      await aiStream(prompt,350,(partial)=>setDebrief(partial));
      setDebriefLoading(false);
    }
    fetchDebrief();
  },[]);

  return <div style={{minHeight:'100vh',background:C.bg,display:'flex',alignItems:'center',justifyContent:'center',fontFamily:'DM Sans',position:'relative',overflow:'hidden'}}>
    <style>{CSS}</style>
    <div style={{position:'absolute',top:'35%',left:'50%',transform:'translate(-50%,-50%)',width:1100,height:1100,borderRadius:'50%',background:`radial-gradient(circle,${col}0c 0%,transparent 55%)`,pointerEvents:'none'}}/>
    <div style={{width:580,position:'relative',zIndex:1,textAlign:'center'}}>
      <div style={{fontFamily:'DM Mono',color:col,fontSize:8,letterSpacing:6,marginBottom:16}}>{won?'SIMULATION COMPLETE · 2030':'GAME OVER'}</div>
      <div style={{fontFamily:'Syne',fontSize:54,fontWeight:800,color:col,marginBottom:6,textShadow:`0 0 40px ${col}60`}}>{won?'EMPIRE BUILT':'COLLAPSE'}</div>
      <div style={{fontSize:16,fontFamily:'DM Mono',color:C.t,marginBottom:4}}>#{rank} in UK market</div>
      <div style={{color:C.d,fontSize:12.5,lineHeight:2,marginBottom:24}}>{won?`${co.name} navigated every crisis and built a 5G empire.`:`${co.name} ran out of runway. The administrator has been called.`}</div>

      {/* AI Debrief */}
      <div style={{background:C.s1,border:`1px solid ${C.violet}40`,borderRadius:14,padding:20,marginBottom:20,textAlign:'left'}}>
        <div style={{display:'flex',gap:7,alignItems:'center',marginBottom:10}}>
          <span style={{fontSize:13}}>🧠</span>
          <span style={{fontFamily:'DM Mono',fontSize:7.5,color:C.violet,letterSpacing:2}}>GORDON'S VERDICT</span>
          {debriefLoading&&<Spinner size={12}/>}
        </div>
        <div style={{fontSize:11.5,color:C.t,lineHeight:1.9,minHeight:50}}>
          {debrief||(!debriefLoading&&<span style={{color:C.d}}>Analysing your empire...</span>)}
          {debriefLoading&&debrief&&<span style={{display:'inline-block',width:2,height:'1em',background:C.violet,marginLeft:2,verticalAlign:'text-bottom',animation:'pulse 1s ease infinite'}}/>}
        </div>
      </div>

      <div style={{background:C.s1,border:`1px solid ${C.b1}`,borderRadius:14,padding:20,marginBottom:20}}>
        <div style={{fontFamily:'DM Mono',fontSize:7,color:C.d,letterSpacing:3,marginBottom:12}}>FINAL STANDINGS</div>
        {all.map((p,i)=>(
          <div key={p.name} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'8px 0',borderBottom:i<all.length-1?`1px solid ${C.b1}`:'none'}}>
            <div style={{display:'flex',gap:10,alignItems:'center'}}>
              <span style={{fontFamily:'DM Mono',fontSize:11,color:i===0?C.amber:C.d}}>#{i+1}</span>
              <span style={{fontSize:12,fontWeight:p.you?700:400,color:p.you?p.col:C.t}}>{p.name}{p.you?' (YOU)':''}</span>
            </div>
            <div style={{display:'flex',gap:16}}>
              <span style={{fontFamily:'DM Mono',fontSize:11,color:p.col}}>{fN(p.subs)}</span>
              <span style={{fontFamily:'DM Mono',fontSize:10,color:C.d}}>{((p.subs/mkt)*100).toFixed(1)}%</span>
            </div>
          </div>
        ))}
      </div>
      <div style={{fontFamily:'DM Mono',fontSize:11,color:C.amber,marginBottom:achievements?.length?16:22}}>SCORE: {score.toLocaleString()}</div>
      {achievements?.length>0&&<div style={{background:C.s1,border:`1px solid ${C.b1}`,borderRadius:12,padding:16,marginBottom:22,textAlign:'left'}}>
        <div style={{fontFamily:'DM Mono',fontSize:7,color:C.d,letterSpacing:3,marginBottom:10}}>ACHIEVEMENTS UNLOCKED — {achievements.length}/{ACHIEVEMENT_DEFS.length}</div>
        <div style={{display:'flex',flexWrap:'wrap',gap:8}}>
          {achievements.map(id=>{const a=ACHIEVEMENT_DEFS.find(x=>x.id===id);return a?<div key={id} title={a.desc} style={{background:C.s2,border:`1px solid ${C.amber}30`,borderRadius:8,padding:'6px 10px',display:'flex',gap:6,alignItems:'center'}}>
            <span style={{fontSize:14}}>{a.icon}</span>
            <span style={{fontFamily:'DM Mono',fontSize:8,color:C.amber}}>{a.label}</span>
          </div>:null;})}
        </div>
      </div>}
      <button onClick={onRestart} style={{background:`linear-gradient(135deg,${col},${col}cc)`,color:'#000',border:'none',borderRadius:10,padding:'14px 44px',fontSize:13,fontWeight:700,cursor:'pointer',fontFamily:'DM Mono',letterSpacing:3,boxShadow:`0 0 36px ${col}55`}}>PLAY AGAIN →</button>
    </div>
  </div>;
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App(){
  const [screen,setScreen]=useState('setup');
  const [co,setCo]=useState(null);
  const [rivals,setRivals]=useState(null);
  const [yr,setYr]=useState(1993);
  const [q,setQ]=useState(1);
  const [turn,setTurn]=useState(1);
  const [hist,setHist]=useState([]);
  const [usedEvs,setUsedEvs]=useState(new Set());
  const [cat,setCat]=useState('Grow');
  const [sel,setSel]=useState(new Set());
  const [usedActions,setUsedActions]=useState(new Set());
  const [staff,setStaff]=useState([]);
  const [event,setEvent]=useState(null);
  const [crisis,setCrisis]=useState(null);
  const [showTech,setShowTech]=useState(false);
  const [showAuction,setShowAuction]=useState(false);
  const [showMA,setShowMA]=useState(null);
  const [endReason,setEndReason]=useState(null);
  const [lastQ,setLastQ]=useState(null);
  const [ticker,setTicker]=useState([]);
  const [compFeed,setCompFeed]=useState([]);
  const [advisor,setAdvisor]=useState('');
  const [advisorLoading,setAdvisorLoading]=useState(false);
  const [advisorHistory,setAdvisorHistory]=useState([]);
  const [reputation,setReputation]=useState(55);
  const [pressQuote,setPressQuote]=useState('');
  const [govRel,setGovRel]=useState(50);
  const [pendingFine,setPendingFine]=useState(0);
  const [toast,setToast]=useState(null);
  const [score,setScore]=useState(0);
  const [eventLoading,setEventLoading]=useState(false);
  const [subScreen,setSubScreen]=useState('actions');
  // ─── New state ───────────────────────────────────────────────────────────────
  const [showReel,setShowReel]=useState(false);
  const [reelData,setReelData]=useState(null);
  const [achievements,setAchievements]=useState([]);
  const [newAchievement,setNewAchievement]=useState(null);
  const [boardTargets,setBoardTargets]=useState([]);
  const [targetYear,setTargetYear]=useState(1993);
  const [showNews,setShowNews]=useState(false);
  const [newsData,setNewsData]=useState(null);
  const [tutorialStep,setTutorialStep]=useState(0);
  const [synergyCount,setSynergyCount]=useState(0);
  const [difficulty,setDifficulty]=useState('normal');
  const [quarterPhase,setQuarterPhase]=useState('planning');
  const [decisionQueue,setDecisionQueue]=useState([]);
  const [pendingConsequences,setPendingConsequences]=useState([]);
  const [boardGoodwill,setBoardGoodwill]=useState(2);
  const [attentionPoints,setAttentionPoints]=useState(3);
  const [emergencyBudget,setEmergencyBudget]=useState(8e6);
  const [marketStance,setMarketStance]=useState('premium_push');
  const [offerConfig,setOfferConfig]=useState(DEFAULT_OFFER_CONFIG);
  const [executiveAssignments,setExecutiveAssignments]=useState({primary:'commercial'});
  const [activeDecision,setActiveDecision]=useState(null);
  const [turnDraft,setTurnDraft]=useState(null);
  const [quarterFronts,setQuarterFronts]=useState([]);
  const [regions,setRegions]=useState(createInitialRegions());
  const [regionalControl,setRegionalControl]=useState(getRegionalControlSummary(createInitialRegions()));
  const [crisisPressure,setCrisisPressure]=useState(2);
  const [frontTracker,setFrontTracker]=useState({required:0,resolved:0,deferred:0,types:{}});
  const [signatureMoveCooldowns,setSignatureMoveCooldowns]=useState({});
  const [tacticalWindows,setTacticalWindows]=useState([]);
  const [quarterClimaxPending,setQuarterClimaxPending]=useState(false);
  const [deferredCards,setDeferredCards]=useState([]);
  const [selectedRegionId,setSelectedRegionId]=useState('london');
  const [selectedRivalId,setSelectedRivalId]=useState('voda');
  const [activeArc,setActiveArc]=useState(null);
  const [arcMilestones,setArcMilestones]=useState([]);
  const [marketMomentum,setMarketMomentum]=useState(1);
  const [boardConfidence,setBoardConfidence]=useState(50);
  const [mediaHeat,setMediaHeat]=useState(1);
  const [intel,setIntel]=useState(0);
  const [responseStreak,setResponseStreak]=useState(0);
  const [rivalFeuds,setRivalFeuds]=useState({voda:1,bt:0,orange:0});
  const [instantFeedbackQueue,setInstantFeedbackQueue]=useState([]);
  const [deviceProgram,setDeviceProgram]=useState(null);
  const [showDeviceRD,setShowDeviceRD]=useState(false);
  const [activeTab,setActiveTab]=useState('actions');

  const s=co?calcSim(co,yr):null;
  const totalCost=co?Array.from(sel).reduce((t,id)=>{const a=ACTIONS[id];return t+(a&&a.cost>0?a.cost:0);},0):0;
  const activeSynergies=co?getActiveSynergies(sel):[];

  // Stock price: synthetic metric driven by subs, ARPU, brand, debt
  const stockPrice=co?Math.max(0.1,parseFloat(((co.subs/10000)*(co.arpu/40)*(1+co.brand/200)*(co.debt<100e6?1.2:co.debt>500e6?0.75:1.0)*(co.cash>0?1:0.6)).toFixed(2))):0;

  function generateBoardTargets(c,year){
    const posture=getStrategyEffects(c.strategy||'growth');
    const shareT=Math.max(3,Math.round((c.mktShare||1.5)*1.2*10)/10);
    const cashT=Math.round(Math.max(15e6,c.cash*.18)/1e6)*1e6;
    const qualityT=Math.min(9.5,Math.round((c.qual+.8)*10)/10);
    const growthT=Math.round(c.subs*(c.strategy==='growth'?1.34:1.2)/10000)*10000;
    const revT=Math.round((c.subs*c.arpu*3.25*(posture.arpu||1))/1e6)*1e6;
    const debtT=Math.round(Math.max(0,c.debt*0.88)/1e6)*1e6;
    const menu={
      subs:{id:'growth',type:'Subscribers',metric:'subs',target:growthT,label:`Reach ${fN(growthT)} subscribers`},
      revenue:{id:'revenue',type:'Revenue',metric:'revenue',target:revT,label:`Hit ${fC(revT)} quarterly revenue`},
      cash:{id:'cash',type:'Cash',metric:'cash',target:cashT,label:`Hold ${fC(cashT)} cash reserve`},
      quality:{id:'quality',type:'Network Quality',metric:'qual',target:qualityT,label:`Reach ${qualityT.toFixed(1)}/10 quality`},
      debt:{id:'debt',type:'Debt',metric:'debt',target:debtT,label:`Cut debt below ${fC(debtT)}`,inverse:true},
      share:{id:'share',type:'Market Share',metric:'mktShare',target:shareT,label:`Reach ${shareT.toFixed(1)}% market share`},
    };
    return (posture.board||['subs','revenue']).map(key=>({...menu[key],achieved:false,failed:false}));
  }

  function unlockAchievement(id){
    setAchievements(prev=>{
      if(prev.includes(id)) return prev;
      const a=ACHIEVEMENT_DEFS.find(x=>x.id===id);
      if(a) setNewAchievement(a);
      return [...prev,id];
    });
  }

  function checkAchievements(c,rivs,newTurn,newSynCount){
    if(c.subs>=500000) unlockAchievement('first_500k');
    if(c.subs>=1e6) unlockAchievement('first_million');
    if(c.subs>=5e6) unlockAchievement('five_million');
    if(rivs&&c.subs>Math.max(...rivs.map(r=>r.subs))) unlockAchievement('market_leader');
    if(c.tech==='3G'&&rivs&&rivs.every(r=>r.tech!=='3G'&&r.tech!=='3.5G'&&r.tech!=='4G')) unlockAchievement('first_3g');
    if(c.tech==='4G'&&rivs&&rivs.every(r=>r.tech!=='4G')) unlockAchievement('first_4g');
    if(c.tech==='5G'&&rivs&&rivs.every(r=>r.tech!=='5G')) unlockAchievement('first_5g');
    if(c.debt<1e6) unlockAchievement('debt_free');
    if(c.brand>=90) unlockAchievement('brand_power');
    if(c.cash>=500e6) unlockAchievement('cash_mountain');
    if(newTurn>=40) unlockAchievement('decade_run');
    if(newSynCount>=5) unlockAchievement('synergy_king');
    if(deviceProgram?.active&&deviceProgram.generation>=1) unlockAchievement('device_pioneer');
    if(deviceProgram?.active&&deviceProgram.generation>=5) unlockAchievement('handset_empire');
    if(deviceProgram?.active&&deviceProgram.generation>=5&&c.tech==='5G') unlockAchievement('full_stack');
  }

  function checkBoardTargets(c,newQ,newYr,curTargets){
    const updated=curTargets.map(t=>{
      const val=t.metric==='subs'?c.subs:t.metric==='revenue'?c.revenue:t.metric==='qual'?c.qual:t.metric==='mktShare'?c.mktShare:t.metric==='debt'?c.debt:c.cash;
      if(!t.achieved&&((t.inverse&&val<=t.target)||(!t.inverse&&val>=t.target))) return{...t,achieved:true};
      if(!t.achieved&&!t.failed&&newQ===4&&newYr>targetYear) return{...t,failed:true};
      return t;
    });
    const bonusEarned=updated.filter((t,i)=>t.achieved&&!curTargets[i].achieved).length;
    return{updated,bonusEarned};
  }

  async function fetchNewsHeadline(c,year,quarter,actions,netF){
    const prompt=`UK tabloid headline for ${c.name} telecom company, ${year} Q${quarter}. Key: subs ${fN(c.subs)}, ${netF>=0?'profitable':'loss-making'} quarter, actions: ${actions.slice(0,3).join(', ')||'quiet quarter'}. Rivals: Vodafone, BT Cellnet, Orange in market.
Return ONLY JSON: {"headline":"8 words max, punchy UK tabloid style","subhead":"one sentence, 15 words max, specific detail"}`;
    const d=await aiJSON(prompt,120);
    return d||{
      headline:netF>=0?`${c.name} Presses For National Scale`:`${c.name} Faces Margin Squeeze`,
      subhead:`${actions[0]||'Management'} defines the quarter as ${netF>=0?'growth-led':'defensive'} into ${year}.`
    };
  }

  const preview=co?(()=>{
    let p=ensureCompanyState(co);
    p.marketMomentum=marketMomentum;
    p.boardConfidence=boardConfidence;
    p.mediaHeat=mediaHeat;
    p.intel=intel;
    p.responseStreak=responseStreak;
    p.activeArc=activeArc?{...activeArc,passive:BIG_BET_LIBRARY[activeArc.id]?.passive||{}}:null;
    p=applyOfferConfig(p,offerConfig);
    Array.from(sel).forEach(id=>{
      const meta=getActionMeta(id);if(!meta)return;
      p.metrics.cash-=Math.max(0,meta.cost||0);
      if(meta.type==='finance'){
        p.metrics.cash+=Math.max(0,meta.cashPulse||0);
        p.metrics.debt=Math.max(0,p.metrics.debt+(meta.debtAdd||0));
      }else{
        p.initiatives=[...(p.initiatives||[]),createInitiative(id)];
      }
    });
    p=applyInitiatives(p);
    const ps=calcSim(p,yr);
    ps.totalNew=Math.round(ps.organic+Math.max(0,(ps.capacity-ps.subs)*0.02));
    return ps;
  })():null;

  function toast_(msg,col=C.teal){setToast({msg,col});setTimeout(()=>setToast(null),3500);}
  function pushFeedback(label,detail,col=C.teal){
    const when=`${yr} Q${q}`;
    setInstantFeedbackQueue(prev=>[...prev,{label,detail,col,when}].slice(-10));
    toast_(label,col);
  }

  function updateOfferChoice(key,value){
    setOfferConfig(prev=>({...prev,[key]:value}));
    pushFeedback('Offer book adjusted',`${key.replace(/([A-Z])/g,' $1')} set to ${(PRICE_POSTURES[value]||DEVICE_SUBSIDIES[value]||SERVICE_PROMISES[value])?.label||value}.`,C.green);
  }

  // Staff bonuses applied to company each turn
  function applyStaffBonuses(c,yr){
    const next=ensureCompanyState(c);
    const hired=STAFF_POOL.filter(p=>staff.includes(p.id));
    hired.forEach(p=>{
      if(p.brandMult) next.commercial.brand=cl(next.commercial.brand+p.brandMult*7,0,100);
      if(p.qualMult) next.network.quality=cl(next.network.quality+p.qualMult*1.4,1,10);
      if(p.churnMult) next.commercial.churn=cl(next.commercial.churn-p.churnMult*1.5,.3,12);
      if(p.arpuBoost) next.commercial.arpu=Math.min(120,next.commercial.arpu+p.arpuBoost*.25);
      if(p.govBoost) next.metrics.govRel=cl(next.metrics.govRel+p.govBoost*20,0,100);
      if(p.repMult) next.metrics.reputation=cl(next.metrics.reputation+p.repMult*10,0,100);
      if(p.covBoost) next.network.coverage=cl(next.network.coverage+p.covBoost*20,1,99);
      if(p.loyaltyBoost) next.commercial.churn=cl(next.commercial.churn-p.loyaltyBoost*1.1,.3,12);
    });
    return flattenCompanyState(next);
  }

  async function fetchAIEvent(co,yr,q){
    setEventLoading(true);
    const mkt=MKT[yr]||84e6;
    const narrative=buildNarrativeContext(hist,co,rivals,yr,q,lastQ,activeArc,usedActions);
    // Determine difficulty bias from recent performance
    const recentHist=hist.slice(-4);
    const recentGrowth=recentHist.length>=2
      ? recentHist[recentHist.length-1].subs - recentHist[0].subs : 0;
    const isOnARoll=recentGrowth>50&&co.cash>80e6;
    const isStruggling=co.cash<20e6||co.debt>400e6||co.churn>6;
    const difficultyNote=isOnARoll
      ? 'Player is performing strongly — generate a tough challenge that tests their lead (regulatory scrutiny, aggressive rival move, market disruption).'
      : isStruggling
      ? 'Player is under pressure — generate an event with a genuine recovery path or unexpected opportunity mixed in.'
      : 'Balance challenge and opportunity.';

    const prompt=`You are the game engine for "Mobile Empire", a UK telecom business simulation.

GAME STATE: ${yr} Q${q}
${narrative}
Company: ${co.name} | Tech: ${co.tech} | Subs: ${fN(co.subs)} | Cash: ${fC(co.cash)} | Coverage: ${co.cov.toFixed(1)}% | Brand: ${co.brand}/100 | ARPU: £${co.arpu}/mo | Churn: ${co.churn.toFixed(1)}% | Debt: ${fC(co.debt)} | Market share: ${((co.subs/mkt)*100).toFixed(1)}%

${difficultyNote}

Generate a realistic UK telecom event for ${yr}. Era context: ${yr<1997?'Analogue 1G era, Oftel regulation, early mobile':yr<2001?'GSM/2G, SMS explosion, WAP hype, pre-pay revolution':yr<2005?'3G debt crisis, GPRS, consolidation':yr<2009?'Smartphones, BlackBerry, iPhone, mobile internet':yr<2013?'Financial crisis, app stores, 4G planning':yr<2019?'4G era, EE competition, EU roaming changes, streaming wars':yr<2024?'5G rollout, IoT, covid-19 aftermath, post-Brexit regulation, Ofcom scrutiny':'5G mature era, private network deals, AI-driven services, spectrum re-farming'}.

Make the event SPECIFIC to this company's situation (e.g. if they have low coverage mention it, if they have high brand reference it). Reference the narrative context — for example, if they recently ran a price cut, a rival might be reacting to that specifically.

Return ONLY valid JSON:
{"cat":"Commercial|Regulatory|Network|Technology|Corporate|Market","head":"headline max 8 words","body":"2-3 sentences. Present tense. Specific to ${co.name} and ${yr}. Reference real UK context.","urgent":${Math.random()>.7?'true':'false'},"opts":[{"l":"option label","bonus":"strategy type","fx":{"cash_d":0,"subs_d":0,"arpu_d":0,"brand_d":0,"cov_d":0,"qual_d":0,"churn_d":0,"debt_d":0,"rep_d":0,"gov_d":0}},{"l":"option label","bonus":"strategy type","fx":{"cash_d":0,"subs_d":0,"arpu_d":0,"brand_d":0,"cov_d":0,"qual_d":0,"churn_d":0,"debt_d":0,"rep_d":0,"gov_d":0}},{"l":"option label","bonus":"strategy type","fx":{"cash_d":0,"subs_d":0,"arpu_d":0,"brand_d":0,"cov_d":0,"qual_d":0,"churn_d":0,"debt_d":0,"rep_d":0,"gov_d":0}}]}

Make the financial effects realistic and meaningful. cash_d in millions (e.g. -18000000). subs_d in thousands range. Use rep_d (-10 to +10) and gov_d (-5 to +5) for reputation/government effects.`;
    const data=await aiJSON(prompt,900);
    setEventLoading(false);
    return data;
  }

  async function fetchAdvisorComment(co,yr,lastQ){
    setAdvisorLoading(true);
    setAdvisor('');
    const mkt=MKT[yr]||84e6;
    const narrative=buildNarrativeContext(hist,co,rivals,yr,q,lastQ,activeArc,usedActions);
    const prompt=`You are Gordon, a sharp UK telecom industry analyst advising ${co.name}.

${narrative}

DETAILED STATE: Tech: ${co.tech} | Subs: ${fN(co.subs)} (${((co.subs/mkt)*100).toFixed(1)}% market share) | Cash: ${fC(co.cash)} | ARPU: £${co.arpu} | Churn: ${co.churn.toFixed(1)}% | Brand: ${co.brand}/100 | Debt: ${fC(co.debt)}
${lastQ?`Last quarter: Revenue ${fC(lastQ.revenue)}, Net flow ${fC(lastQ.netF)}, ${fN(lastQ.newSubs)} new subs, ${fN(lastQ.lost)} churned`:''}

Give 2 sentences of sharp, specific strategic advice. Reference actual numbers from the narrative context above where relevant — do NOT give generic advice. Be direct and opinionated. Point out the single biggest risk or opportunity. Sound like a real City analyst who has been watching this company closely. Plain text only, no JSON.`;
    await aiStream(prompt, 250, (partial)=>{
      setAdvisor(partial);
    });
    setAdvisorLoading(false);
    // Store final version in history
    setAdvisor(prev=>{
      if(prev) setAdvisorHistory(h=>[...h,{text:prev,when:`${yr} Q${q}`}].slice(-8));
      return prev;
    });
  }

  async function fetchCompetitorReaction(co,rivals,yr,q,selActions){
    const selNames=Array.from(selActions).map(id=>ACTIONS[id]?.name).filter(Boolean);
    if(!selNames.length) return;
    const narrative=buildNarrativeContext(hist,co,rivals,yr,q,lastQ,activeArc,usedActions);
    const prompt=`UK telecom game. ${co.name} just chose these actions: ${selNames.join(', ')}.

${narrative}

Generate SHORT competitor reactions (1 sentence each, news style) for 1-2 of these rivals: ${rivals.map(r=>`${r.name} (${fN(r.subs)} subs, ${r.tech}, personality: ${r.personality||'measured'})`).join(', ')}.

Consider the full narrative context — if ${co.name} has been on a growth run, rivals might react more defensively. If they're struggling, rivals might pile on.

Return JSON array: [{"id":"voda|bt|orange","name":"Vodafone|BT Cellnet|Orange","text":"their reaction in 1 sentence","tone":"aggressive|defensive|dismissive"}]

Be specific. Reference what ${co.name} did. Make it feel like a real industry news feed.`;
    const data=await aiJSON(prompt,300);
    if(data&&Array.isArray(data)){
      const newItems=data.map(d=>{
        const r=rivals.find(rv=>rv.id===d.id);
        return{...d,col:r?.color||C.d,yr,q};
      });
      setCompFeed(prev=>[...prev,...newItems].slice(-12));
      newItems.forEach(item=>{
        setTicker(prev=>[...prev,`${item.name}: "${item.text}"`].slice(-20));
      });
    }
  }

  async function fetchPressQuote(co,yr,rep){
    const prompt=`UK press coverage for ${co.name} telecom company in ${yr}. Reputation score: ${Math.round(rep)}/100.
Write ONE short newspaper quote (15 words max) that would appear in a UK broadsheet. ${rep>70?'Positive coverage.':rep>40?'Mixed/neutral.':'Negative critical coverage.'} Plain text only.`;
    const txt=await aiCall(prompt,80);
    if(txt) setPressQuote(txt.replace(/^"|"$/g,''));
  }

  function startGame(name,diff='normal'){
    const d=DIFFICULTY_OPTS.find(x=>x.id===diff)||DIFFICULTY_OPTS[0];
    const init={name,cash:d.cash,subs:d.subs,cov:8,qual:4,brand:d.brand,arpu:46,basePrice:44,churn:3.0,debt:d.debt,tech:'1G',capacity:Math.round(d.subs*1.45),strategy:'growth',offerConfig:DEFAULT_OFFER_CONFIG,marketMomentum:1,boardConfidence:50,mediaHeat:1,intel:0,responseStreak:0};
    const initCo=calcSim(init,1993);
    setCo(initCo);
    setRivals(RIVALS.map((r,i)=>calcSim({
      ...r,
      color:r.color,
      capacity:Math.round(r.subs*1.4),
      basePrice:r.arpu-2,
      strategy:i===0?'profitability':i===1?'network':'growth',
      profile:i===0?'premium':i===1?'network_first':'mass_market',
      personality:i===0?'Predatory closer':i===1?'Cold infrastructure machine':'Flashy challenger',
      preferredRegions:i===0?['london','south_east']:i===1?['midlands','scotland']:['north','wales'],
      signatureMoves:i===0?['local_undercut','enterprise_raid']:i===1?['mast_race','press_hit']:['handset_exclusive','local_undercut'],
      targetRules:i===0?'attack-player-stronghold':i===1?'network-denial':'value-undercut',
      feudThreshold:i===0?2:i===1?3:2,
      regionalPriorities:i===0?['london','south_east','midlands']:i===1?['midlands','scotland','n_ireland']:['north','wales','south_west'],
      initiatives:[],
      agg:r.agg*d.rivalMult,
    },1993)));
    setYr(1993);setQ(1);setTurn(1);setDifficulty(diff);
    setHist([]);setUsedEvs(new Set());setUsedActions(new Set());
    setSel(new Set());setCat('Grow');setStaff([]);
    setEvent(null);setCrisis(null);setShowTech(false);setShowAuction(false);setShowMA(null);
    setLastQ(null);setTicker(['Welcome to Mobile Empire. Build your UK telecoms empire from 1G to 4G.']);
    setCompFeed([]);setAdvisor('');setReputation(55);setPressQuote('');setGovRel(50);setPendingFine(0);
    setToast(null);setScore(0);setEventLoading(false);setAdvisorHistory([]);
    // New state reset
    setShowReel(false);setReelData(null);setAchievements([]);setNewAchievement(null);
    setBoardTargets(generateBoardTargets(initCo,1993));setTargetYear(1993);
    setShowNews(false);setNewsData(null);setSynergyCount(0);
    setQuarterPhase('planning');setDecisionQueue([]);setPendingConsequences([]);
    setBoardGoodwill(2);setAttentionPoints(3);setEmergencyBudget(8e6);setMarketStance('premium_push');setOfferConfig(DEFAULT_OFFER_CONFIG);setExecutiveAssignments({primary:'commercial'});
    setActiveDecision(null);setTurnDraft(null);setQuarterFronts([]);
    const initialRegions=createInitialRegions();
    setRegions(initialRegions);
    setRegionalControl(getRegionalControlSummary(initialRegions));
    setCrisisPressure(2);
    setFrontTracker({required:0,resolved:0,deferred:0,types:{}});
    setSignatureMoveCooldowns({});
    setTacticalWindows([]);
    setQuarterClimaxPending(false);
    setDeferredCards([]);
    setSelectedRegionId('london');
    setSelectedRivalId('voda');
    setActiveArc(null);setArcMilestones([]);
    setMarketMomentum(1);setBoardConfidence(50);setMediaHeat(1);setIntel(0);setResponseStreak(0);
    setRivalFeuds({voda:1,bt:0,orange:0});
    setInstantFeedbackQueue([]);
    setDeviceProgram(null);setShowDeviceRD(false);
    setTutorialStep(1); // start tutorial
    setScreen('game');
  }

  function handleDeviceRDCommit(targetGen, cost, isUpkeep){
    if(!co||co.cash<cost) return;
    const cur=ensureCompanyState(co);
    cur.metrics.cash-=cost;
    const gen=DEVICE_GENERATIONS[targetGen];
    const newDQ=isUpkeep
      ? Math.min(100,(deviceProgram?.dq||0)+14)
      : gen?.baseDQ||75;
    const newProgram={
      active:true,
      generation:targetGen,
      dq:newDQ,
      licensed:deviceProgram?.licensed||false,
      launchYr:yr,
      launchQ:q,
      unitsMfg:isUpkeep?deviceProgram?.unitsMfg||0:0,
      upkeepStreak:(deviceProgram?.upkeepStreak||0)+(isUpkeep?1:0),
    };
    setDeviceProgram(newProgram);
    setCo(calcSim(cur,yr));
    setShowDeviceRD(false);
    const msg=isUpkeep
      ? `${gen?.name} updated — DQ now ${Math.round(newDQ)}/100`
      : targetGen===1
        ? `${gen?.name} launched! Your device program has begun.`
        : `Upgraded to ${gen?.name}! Generation ${targetGen} is live.`;
    toast_(msg, C.violet);
    setTicker(prev=>[...prev, `${co.name} ${isUpkeep?'updates':'launches'} ${gen?.name}`].slice(-20));
    if(targetGen===1) unlockAchievement('device_pioneer');
    if(targetGen===5) unlockAchievement('handset_empire');
  }


  function toggleSel(id){
    const a=ACTIONS[id];if(!a)return;
    if(a.special==='auction'){setShowAuction(true);return;}
    if(a.special==='ma'){
      const target=rivals[Math.floor(Math.random()*rivals.length)];
      setShowMA({...target,valuation:target.subs*800+target.cov*1e6});
      return;
    }
    if(a.special==='device_rd'){setShowDeviceRD(true);return;}
    if(a.special==='device_license'){
      if(!deviceProgram?.active){toast_('No active device program to license.',C.red);return;}
      if(deviceProgram?.licensed){
        setDeviceProgram(prev=>({...prev,licensed:false}));
        toast_('Reverted to in-house manufacturing.',C.green);
      }else{
        setDeviceProgram(prev=>({...prev,licensed:true}));
        toast_('Device IP licensed. Passive royalty mode active.',C.violet);
      }
      return;
    }
    setSel(prev=>{
      const next=new Set(prev);
      if(next.has(id)){next.delete(id);return next;}
      if(!a.rep&&usedActions.has(id))return prev;
      const cur=Array.from(next).reduce((t,sid)=>{const s=ACTIONS[sid];return t+(s&&s.cost>0?s.cost:0);},0);
      const add=a.cost>0?a.cost:0;
      if(co&&cur+add>co.cash+12e6)return prev;
      next.add(id);return next;
    });
  }

  function hireStaff(id){
    const p=STAFF_POOL.find(x=>x.id===id);if(!p)return;
    if(co.cash<p.salary*2){toast_('Not enough cash to hire.',C.red);return;}
    setStaff(prev=>[...prev,id]);
    setCo(prev=>calcSim({...ensureCompanyState(prev),metrics:{...ensureCompanyState(prev).metrics,cash:ensureCompanyState(prev).cash-p.salary*2}},yr));
    toast_(`${p.name} joined as ${p.role}!`,C.green);
    setTicker(prev=>[...prev,`${co.name} appoints ${p.name} as ${p.role}`].slice(-20));
  }

  function fireStaff(id){
    const p=STAFF_POOL.find(x=>x.id===id);
    setStaff(prev=>prev.filter(x=>x!==id));
    toast_(`${p?.name} departed.`,C.amber);
  }

  async function endQuarter(){
    if(!co)return;
    let c={...co};
    const mkt=MKT[yr]||84e6;
    let invS=0;
    const selArr=Array.from(sel);
    const selNames=selArr.map(id=>ACTIONS[id]?.name).filter(Boolean);

    // Apply actions
    selArr.forEach(id=>{
      const a=ACTIONS[id];if(!a)return;
      c.cash-=a.cost;c.debt=Math.max(0,c.debt+(a.dd||0));
      c.brand=cl(c.brand+(a.bd||0),0,100);c.cov=cl(c.cov+(a.cd||0),1,97);
      c.qual=cl(c.qual+(a.qd||0),1,10);c.churn=cl(c.churn+(a.ud||0),.3,12);
      c.arpu=Math.max(8,c.arpu+(a.ad||0));
      if(a.gov) setGovRel(g=>cl(g+a.gov*8,0,100));
      if(a.sd){const addr=mkt*(c.cov/100),unc=Math.max(0,addr-c.subs);invS+=Math.floor(unc*a.sd);}
    });

    // Apply synergy bonuses
    const curSyns=getActiveSynergies(sel);
    const newSynTotal=synergyCount+curSyns.length;
    setSynergyCount(newSynTotal);
    curSyns.forEach(syn=>{
      if(syn.arpuBonus) c.arpu=Math.min(c.arpu+syn.arpuBonus,130);
      if(syn.brandBonus) c.brand=cl(c.brand+syn.brandBonus,0,100);
      if(syn.covBonus) c.cov=cl(c.cov+syn.covBonus,1,97);
      if(syn.qualBonus) c.qual=cl(c.qual+syn.qualBonus,1,10);
      if(syn.churnBonus) c.churn=cl(c.churn+syn.churnBonus,.3,12);
      if(syn.govBonus) setGovRel(g=>cl(g+syn.govBonus,0,100));
      if(syn.subsBonus) invS+=Math.floor((mkt*(c.cov/100)-c.subs)*Math.max(0,syn.subsBonus));
    });
    if(curSyns.length>0) setTicker(prev=>[...prev,...curSyns.map(s=>`⚡ ${co.name}: ${s.label} synergy — ${s.bonus}`)].slice(-20));

    // Apply staff bonuses
    c=applyStaffBonuses(c,yr);

    // Staff salary drain
    const staffCost=STAFF_POOL.filter(p=>staff.includes(p.id)).reduce((t,p)=>t+p.salary/4,0);
    c.cash-=staffCost;

    // Apply pending fine
    if(pendingFine>0){c.cash-=pendingFine;setPendingFine(0);toast_(`Regulatory fine paid: ${fC(pendingFine)}`,C.red);}

    // Mark used non-repeat actions
    const newUsed=new Set(usedActions);
    selArr.forEach(id=>{if(!ACTIONS[id]?.rep)newUsed.add(id);});

    // Growth
    const tm={'1G':.032,'2G':.05,'2.5G':.065,'3G':.08,'3.5G':.095,'4G':.12}[c.tech]||.032;
    const addr=mkt*(c.cov/100),unc=Math.max(0,addr-c.subs);
    const bf=Math.max(.35,c.brand/80),qf=Math.max(.4,c.qual/7);
    const repBonus=Math.max(0,(reputation-50)/500);
    const org=Math.max(120,Math.floor(unc*tm*bf*qf*(1+repBonus)));
    const newSubs=org+invS;
    const lost=Math.floor(c.subs*(c.churn/100));
    c.subs=Math.max(0,c.subs+newSubs-lost);

    // P&L
    c.revenue=c.subs*c.arpu*3;
    const opexMult=(c.opex_adjust||1);
    const opex=(2400000+c.subs*5+c.cov*80000)*opexMult;
    const interest=c.debt*0.0125;
    c.ebitda=c.revenue-opex;
    const netF=c.ebitda-interest;
    c.cash+=netF;

    // Reputation drift
    let newRep=reputation;
    if(c.churn>5) newRep=cl(newRep-3,0,100);
    if(c.brand>70) newRep=cl(newRep+2,0,100);
    if(netF<0) newRep=cl(newRep-1,0,100);
    if(selArr.some(id=>['charity','loyalty'].includes(id))) newRep=cl(newRep+4,0,100);
    setReputation(newRep);

    // Gov relations drift
    if(!selArr.includes('lobby')&&!selArr.includes('compliance')) setGovRel(g=>cl(g-.5,0,100));
    if(govRel<30&&Math.random()<.3){
      const fine=Math.floor(rnd(5e6,25e6)/1e6)*1e6;
      setPendingFine(fine);
      toast_(`Regulatory fine incoming: ${fC(fine)}`,C.red);
      setTicker(prev=>[...prev,`${co.name} faces regulatory fine of ${fC(fine)} from Ofcom`].slice(-20));
    }

    const nq=q>=4?1:q+1,ny=q>=4?yr+1:yr;
    const newRivals=rivals.map(r=>growRival({...r},ny,c.tech,sel));
    const newTurn=turn+1;
    const newScore=score+Math.max(0,Math.floor(c.subs/1000+c.cash/1e6+c.brand*50+newRep));

    // Board targets check
    const{updated:updatedTargets,bonusEarned}=checkBoardTargets(calcSim(c,ny),nq,ny,boardTargets);
    if(bonusEarned>0){
      const bonus=bonusEarned*15e6;
      c.cash+=bonus;
      toast_(`Board target hit! £${bonus/1e6}M bonus earned`,C.green);
    }
    // Refresh targets on new year
    const newTargets=ny!==yr?generateBoardTargets(calcSim(c,ny),ny):updatedTargets;
    if(ny!==yr){setTargetYear(ny);}
    setBoardTargets(newTargets);

    const qData={newSubs,lost,netF,revenue:c.revenue,opex,interest,invSpend:totalCost,selCount:sel.size};
    setLastQ(qData);
    setHist(h=>[...h,{label:`Q${q}'${String(yr).slice(2)}`,subs:Math.round(c.subs/1000),rev:Math.round(c.revenue/1e6),cash:Math.round(c.cash/1e6),rival:Math.round((newRivals.length?(newRivals.length?Math.max(...newRivals.map(r=>r.subs)):0):0)/1000),rep:Math.round(newRep)}]);
    setUsedActions(newUsed);
    setCo(calcSim(c,ny));setRivals(newRivals);
    setYr(ny);setQ(nq);setTurn(newTurn);
    setSel(new Set());setScore(newScore);

    // Rival move highlights for reel
    const rivalMoves=newRivals.filter(r=>r.lastMove).map(r=>({name:r.name,col:r.color,move:r.lastMove}));
    newRivals.forEach(r=>{r.lastMove='';});

    // Show quarter reel
    setReelData({...qData,rivalMoves,synergies:curSyns});
    setShowReel(true);

    // Check achievements (after state settled)
    setTimeout(()=>{checkAchievements(calcSim(c,ny),newRivals,newTurn,newSynTotal);},200);

    if(c.cash<-180e6||c.debt>1400e6){setTimeout(()=>{setEndReason('bankrupt');setScreen('end');},4500);return;}
    if(ny>=2031){setTimeout(()=>{setEndReason('won');setScreen('end');},4500);return;}

    // Async: competitor reactions, advisor, press, events (after reel)
    if(sel.size>0) fetchCompetitorReaction(c,newRivals,ny,nq,sel);
    fetchAdvisorComment(c,ny,qData);
    if(turn%4===0) fetchPressQuote(c,ny,newRep);

    // Fetch news headline for modal (shown after reel)
    if(turn%2===0||curSyns.length>0||newSubs>50000){
      fetchNewsHeadline(c,ny,nq,selNames,netF).then(nd=>{if(nd?.headline){setNewsData(nd);}});
    }

    // AI Event every 2 turns
    if(turn%2===0){
      fetchAIEvent(c,ny,nq).then(ev=>{
        if(ev&&ev.head&&ev.opts) setEvent(ev);
      });
    }

    // Crisis random chance
    if(Math.random()<.12&&!crisis){
      const crises=[
        {head:'Network Outage: London Down',body:`Your network has failed across central London. ${fN(Math.floor(c.subs*.05))} subscribers cannot make calls. Press are calling.`,
          opts:[{l:'Emergency response team — fix now',fx:{cash_d:-8e6,qual_d:1,churn_d:-.3,rep_d:3}},{l:'Reroute through BT infrastructure',fx:{cash_d:-3e6,qual_d:0,churn_d:.2,rep_d:-1}},{l:'Issue statement and wait',fx:{cash_d:0,brand_d:-5,churn_d:1.2,rep_d:-5}}]},
        {head:'Data Breach Detected',body:`Security researchers have found a vulnerability in your billing systems. Customer data may be at risk. You have 24 hours before it goes public.`,
          opts:[{l:'Full disclosure and fix',fx:{cash_d:-12e6,rep_d:2,gov_d:2}},{l:'Quiet patch, no announcement',fx:{cash_d:-4e6,rep_d:-3,gov_d:-3}},{l:'Ignore — probably nothing',fx:{cash_d:0,rep_d:-8,brand_d:-6}}]},
        {head:'Key Executive Arrested',body:`Your Head of Sales has been arrested on fraud charges unrelated to the company. Press are asking for comment.`,
          opts:[{l:'Immediate termination, full statement',fx:{cash_d:-2e6,rep_d:1,brand_d:-2}},{l:'Suspend pending investigation',fx:{cash_d:0,rep_d:-2}},{l:'Stand by them publicly',fx:{cash_d:0,rep_d:-6,brand_d:-8}}]},
      ];
      setCrisis(crises[Math.floor(Math.random()*crises.length)]);
      unlockAchievement('crisis_hero');
    }

    // Tech upgrade check
    const ti=TECH[c.tech];
    if(ti?.next&&ny>=ti.yr) setTimeout(()=>setShowTech(true),4800);
  }

  function handleEvent(opt){
    if(!co)return;
    let c={...co};const fx=opt.fx;
    if(fx.cash_d)c.cash+=fx.cash_d;if(fx.debt_d)c.debt=Math.max(0,c.debt+fx.debt_d);
    if(fx.subs_d)c.subs=Math.max(0,c.subs+fx.subs_d);if(fx.arpu_d)c.arpu=Math.max(8,c.arpu+fx.arpu_d);
    if(fx.brand_d)c.brand=cl(c.brand+fx.brand_d,0,100);if(fx.cov_d)c.cov=cl(c.cov+fx.cov_d,1,97);
    if(fx.qual_d)c.qual=cl(c.qual+fx.qual_d,1,10);if(fx.churn_d)c.churn=cl(c.churn+fx.churn_d,.3,12);
    if(fx.rep_d)setReputation(r=>cl(r+fx.rep_d,0,100));
    if(fx.gov_d)setGovRel(g=>cl(g+fx.gov_d*10,0,100));
    setCo(calcSim(c,yr));setEvent(null);
    if(opt.bonus) toast_(`${opt.bonus} chosen`,C.teal);
  }

  function handleCrisis(opt){
    handleEvent(opt);setCrisis(null);
    const fx=opt.fx;
    if(fx.rep_d)setReputation(r=>cl(r+fx.rep_d,0,100));
    if(fx.gov_d)setGovRel(g=>cl(g+fx.gov_d*10,0,100));
  }

  function doUpgrade(){
    if(!co)return;
    const t=TECH[co.tech],c={...co};
    c.cash-=t.cost;c.arpu=Math.min(c.arpu+t.arpu,130);
    c.cov=cl(c.cov+t.cov,1,97);c.qual=cl(c.qual+t.qual,1,10);c.tech=t.next;
    setCo(calcSim(c,yr));setShowTech(false);
    toast_(`Upgraded to ${t.next}!`,TC[t.next]);
    setTicker(prev=>[...prev,`${co.name} completes ${t.name} rollout`].slice(-20));
  }

  function handleAuction(amountPaid){
    if(!co)return;
    setShowAuction(false);setShowTech(false);
    if(amountPaid>0){
      const t=TECH[co.tech],c={...co};
      c.cash-=amountPaid;c.arpu=Math.min(c.arpu+t.arpu,130);
      c.cov=cl(c.cov+t.cov,1,97);c.qual=cl(c.qual+t.qual,1,10);c.tech=t.next;
      setCo(calcSim(c,yr));
      toast_(`Won auction! Upgraded to ${t.next}`,TC[t.next]);
      setTicker(prev=>[...prev,`${co.name} wins spectrum auction for ${fC(amountPaid)}`].slice(-20));
    }else{
      toast_('Lost the auction.',C.amber);
    }
  }

  function handleMA(offerPrice,target){
    if(!co)return;
    const c={...co};
    c.cash-=offerPrice;
    c.subs+=target.subs;
    c.cov=cl(c.cov+target.cov*.5,1,97);
    c.brand=cl(c.brand+5,0,100);
    setRivals(prev=>prev.filter(r=>r.id!==target.id));
    setCo(calcSim(c,yr));setShowMA(null);
    toast_(`${target.name} acquired!`,C.green);
    unlockAchievement('acquisitor');
    setTicker(prev=>[...prev,`BREAKING: ${co.name} acquires ${target.name} in £${(offerPrice/1e9).toFixed(2)}B deal`].slice(-20));
  }

  function applyFxToCompany(base,fx){
    const c=ensureCompanyState(base);
    if(fx.cash_d) c.metrics.cash+=fx.cash_d;
    if(fx.debt_d) c.metrics.debt=Math.max(0,c.metrics.debt+fx.debt_d);
    if(fx.subs_d){
      c.segmentSubs.consumer=Math.max(0,c.segmentSubs.consumer+Math.round(fx.subs_d*.45));
      c.segmentSubs.business=Math.max(0,c.segmentSubs.business+Math.round(fx.subs_d*.15));
      c.segmentSubs.value=Math.max(0,c.segmentSubs.value+Math.round(fx.subs_d*.4));
    }
    if(fx.arpu_d) c.commercial.arpu=Math.max(8,c.commercial.arpu+fx.arpu_d);
    if(fx.brand_d) c.commercial.brand=cl(c.commercial.brand+fx.brand_d,0,100);
    if(fx.cov_d) c.network.coverage=cl(c.network.coverage+fx.cov_d,1,99);
    if(fx.qual_d) c.network.quality=cl(c.network.quality+fx.qual_d,1,10);
    if(fx.churn_d) c.commercial.churn=cl(c.commercial.churn+fx.churn_d,.3,12);
    if(fx.rep_d) c.metrics.reputation=cl(c.metrics.reputation+fx.rep_d,0,100);
    if(fx.gov_d) c.metrics.govRel=cl(c.metrics.govRel+fx.gov_d*10,0,100);
    if(fx.capacity_d) c.network.capacity=Math.max(50000,c.network.capacity+fx.capacity_d);
    if(fx.goodwill_d) setBoardGoodwill(g=>cl(g+fx.goodwill_d,0,5));
    if(fx.momentum_d) c.marketMomentum=cl((c.marketMomentum||marketMomentum)+fx.momentum_d,0,12);
    if(fx.confidence_d) c.boardConfidence=cl((c.boardConfidence||boardConfidence)+fx.confidence_d,0,100);
    if(fx.media_d) c.mediaHeat=cl((c.mediaHeat||mediaHeat)+fx.media_d,0,10);
    if(fx.intel_d) c.intel=cl((c.intel||intel)+fx.intel_d,0,10);
    if(fx.streak_d) c.responseStreak=Math.max(0,(c.responseStreak||responseStreak)+fx.streak_d);
    return calcSim(c,yr);
  }

  function getQuarterIndex(year,quarter){
    return year*4+quarter;
  }

  function buildQuarterExpiry(year,quarter,duration=1){
    let y=year;
    let qtr=quarter;
    for(let i=0;i<duration;i++){
      qtr+=1;
      if(qtr>4){qtr=1;y+=1;}
    }
    return {year:y,quarter:qtr};
  }

  function isBeforeOrEqualQuarter(a,b){
    return getQuarterIndex(a.year,a.quarter)<=getQuarterIndex(b.year,b.quarter);
  }

  function getActiveWindows(windows,year,quarter){
    const now={year,quarter};
    return (windows||[]).filter(w=>!w.expiresAt||isBeforeOrEqualQuarter(now,w.expiresAt));
  }

  function getWindowEffectTotals(windows){
    return (windows||[]).reduce((acc,w)=>{
      const fx=w.effects||{};
      acc.costDiscount=Math.min(.28,acc.costDiscount+(fx.costDiscount||0));
      acc.brand+=fx.brand||0;
      acc.quality+=fx.quality||0;
      acc.churn+=fx.churn||0;
      acc.rep+=fx.rep||0;
      acc.arpu+=fx.arpu||0;
      acc.gov+=fx.gov||0;
      return acc;
    },{costDiscount:0,brand:0,quality:0,churn:0,rep:0,arpu:0,gov:0});
  }

  function applyWindowEffects(company,windows){
    const c=ensureCompanyState(company);
    const totals=getWindowEffectTotals(windows);
    c.commercial.brand=cl(c.commercial.brand+totals.brand,0,100);
    c.network.quality=cl(c.network.quality+totals.quality,1,10);
    c.commercial.churn=cl(c.commercial.churn+totals.churn,.3,12);
    c.metrics.reputation=cl(c.metrics.reputation+totals.rep,0,100);
    c.commercial.arpu=Math.max(8,c.commercial.arpu+totals.arpu);
    c.metrics.govRel=cl(c.metrics.govRel+totals.gov,0,100);
    return {company:flattenCompanyState(c),totals};
  }

  function createTacticalWindow(kind,year,quarter,duration=1){
    const expiresAt=buildQuarterExpiry(year,quarter,duration);
    const map={
      counter_edge:{label:'Counter Edge',effects:{costDiscount:.08,brand:1,rep:1,churn:-.08}},
      launch_window:{label:'Launch Window',effects:{costDiscount:.06,quality:.25,arpu:.4}},
      regulator_goodwill:{label:'Regulator Goodwill',effects:{gov:4,rep:1}},
      retention_lock:{label:'Retention Lock',effects:{churn:-.14,brand:1}},
      scramble_drag:{label:'Scramble Drag',effects:{costDiscount:-.04,brand:-1,rep:-1,churn:.12}},
    };
    const base=map[kind]||map.counter_edge;
    return {
      id:`${kind}-${year}-${quarter}-${Math.random().toString(36).slice(2,7)}`,
      kind,
      label:base.label,
      effects:base.effects,
      expiresAt,
    };
  }

  function getQuarterFronts(company,nextRivals){
    const fronts=[];
    if((company.utilization||0)>.88) fronts.push({id:'network',label:'Network',detail:`Utilisation at ${Math.round(company.utilization*100)}%`,col:C.teal});
    if((company.govRel||50)<42) fronts.push({id:'regulator',label:'Regulator',detail:`Gov relations ${Math.round(company.govRel)}/100`,col:C.amber});
    if(nextRivals&&company.subs<Math.max(...nextRivals.map(r=>r.subs))) fronts.push({id:'rival',label:'Rival',detail:'A competitor is ahead on subscriber scale',col:C.pink});
    if((company.churn||0)>4.5) fronts.push({id:'brand',label:'Brand',detail:`Churn running at ${company.churn.toFixed(1)}%`,col:C.red});
    if(regionalControl?.contested>=3) fronts.push({id:'regional',label:'Regional',detail:`${regionalControl.contested} regions contested`,col:C.sky});
    if(crisisPressure>=7) fronts.push({id:'crisis',label:'Crisis',detail:`Pressure ${crisisPressure}/12`,col:C.red});
    return fronts;
  }

  function buildScenarioDeck(context){
    const {company,nextRivals,nextYear,nextQuarter,selectedActions,fronts,consequences,regions:regionalMap,activeArc:arcInPlay,rivalFeuds:feudMap,offerConfig:quarterOffer,deferredCards:queuedDeferred}=context;
    const queue=[];
    const leader=nextRivals.find(r=>r.subs===Math.max(...nextRivals.map(x=>x.subs)));
    const regionPool=[...(regionalMap||regions)];
    const focusRegion=regionPool.find(r=>r.id===selectedRegionId);
    const hotRegion=focusRegion||[...regionPool].sort((a,b)=>b.pressure-a.pressure)[0];
    const businessRegion=[...regionPool].sort((a,b)=>b.businessDensity-a.businessDensity)[0];
    const focusRival=nextRivals.find(r=>r.id===selectedRivalId);
    const heatedRival=focusRival||[...nextRivals].sort((a,b)=>(feudMap?.[b.id]||0)-(feudMap?.[a.id]||0) || b.subs-a.subs)[0]||leader;

    if(nextQuarter===1&&!arcInPlay){
      const arcPitch=buildArcPitchDecision(nextYear);
      queue.push({...arcPitch,frontType:'commercial',urgency:1});
    }else if(arcInPlay){
      const milestoneDecision=buildArcMilestoneDecision(arcInPlay,nextYear,nextQuarter);
      if(milestoneDecision) queue.push({...milestoneDecision,frontType:'commercial',urgency:2,canDefer:false});
    }

    if(selectedActions.has('price_cut')||marketStance==='mass_market'||(feudMap?.[heatedRival?.id]||0)>1){
      queue.push({
        id:`rival-price-${nextYear}-${nextQuarter}`,
        category:'rival',
        frontType:'rival',
        urgency:3,
        decisionType:'rival_chain',
        rivalId:heatedRival?.id,
        rivalName:heatedRival?.name,
        regionId:hotRegion?.id,
        urgent:true,
        canDefer:true,
        deferEffects:{fx:{subs_d:-6000,rep_d:-1},crisis_d:1,followUp:'margin_pressure'},
        preview:`${heatedRival?.name||'A rival'} is probing ${hotRegion?.label||'your strongest market'}.`,
        telegraph:'Rival feud is heating up',
        rewardPreview:'A good response can build momentum and streaks.',
        steps:[
          {
            head:`${heatedRival?.name||'A rival'} raids ${hotRegion?.label||'a key region'}`,
            body:`Your current offer mix has triggered a direct response. Dealers in ${hotRegion?.label||'the market'} say ${heatedRival?.name||'a rival'} is dangling a flashy handset and lower tariff to take your best customers.`,
            opts:[
              {l:'Meet them head-on',desc:'Defend the region directly.',nextStep:1,statePatch:{battlePlan:'hold'},telegraph:'Direct confrontation'},
              {l:'Counter somewhere else',desc:'Let them spend there, you break another front.',nextStep:2,statePatch:{battlePlan:'flank'},telegraph:'Redirect the fight'},
              {l:'Ignore the bait',desc:'Keep focus, but lose tempo.',fx:{subs_d:-7000,rep_d:-1,media_d:1},momentum_d:-1,streak_d:-1},
            ],
          },
          {
            head:'Choose the defense package',
            body:'If you are going to hold the line, decide what customers see first.',
            opts:[
              {l:'Price shield in the region',desc:'Protect scale, hit margin.',costTag:fC(5e6),attentionCost:1,budgetCost:5e6,fx:{cash_d:-5e6,subs_d:16000,arpu_d:-1},followUp:'margin_pressure',momentum_d:1,streak_d:1,windowReward:'counter_edge',rewardPreview:'+subs now, weaker margin later'},
              {l:'Reliability blitz',desc:'Use network confidence instead of a pure discount.',attentionCost:1,budgetCost:4e6,fx:{cash_d:-4e6,qual_d:.6,churn_d:-.2,rep_d:1},requiresExec:'network',momentum_d:1,streak_d:1,windowReward:'retention_lock'},
              {l:'VIP retention calls',desc:'Save the best accounts with a smaller spend.',attentionCost:1,budgetCost:3e6,fx:{cash_d:-3e6,subs_d:7000,arpu_d:1,churn_d:-.25},requiresExec:'commercial',momentum_d:1,windowReward:'counter_edge'},
            ],
          },
          {
            head:'Pick the counter-market',
            body:`If ${heatedRival?.name||'they'} want noise in ${hotRegion?.label||'their target'}, you can punch back in a region they quietly rely on.`,
            opts:[
              {l:`Attack ${businessRegion?.label||'the business corridor'}`,desc:'A sharper enterprise play with slower volume.',attentionCost:1,budgetCost:4e6,fx:{cash_d:-4e6,subs_d:9000,arpu_d:2},requiresExec:'commercial',momentum_d:1,intel_d:1,streak_d:1,windowReward:'launch_window'},
              {l:'Leak a handset exclusivity story',desc:'Heat up the press cycle and unsettle them.',attentionCost:1,budgetCost:2e6,fx:{cash_d:-2e6,brand_d:2,rep_d:1},media_d:1,momentum_d:1},
              {l:'Sabotage the narrative with data',desc:'Use intel to undermine their claims.',attentionCost:1,fx:{rep_d:1},intel_d:2,momentum_d:1},
            ],
          },
        ],
      });
    }

    const rivalSignature=(heatedRival?.signatureMoves||[]).find(sig=>!signatureMoveCooldowns[`${heatedRival.id}:${sig}`]);
    if(rivalSignature){
      const sigMeta=RIVAL_SIGNATURE_LIBRARY[rivalSignature]||RIVAL_SIGNATURE_LIBRARY.local_undercut;
      queue.push({
        id:`sig-${heatedRival?.id}-${rivalSignature}-${nextYear}-${nextQuarter}`,
        category:'rival',
        frontType:sigMeta.frontType||'rival',
        urgency:2,
        decisionType:'rival_signature',
        signatureMoveId:rivalSignature,
        rivalId:heatedRival?.id,
        rivalName:heatedRival?.name,
        regionId:hotRegion?.id,
        urgent:(feudMap?.[heatedRival?.id]||0)>=(heatedRival?.feudThreshold||2),
        canDefer:true,
        deferEffects:{fx:{rep_d:-1,subs_d:-4500},crisis_d:1,followUp:'deal_rumour'},
        head:`${heatedRival?.name||'A rival'} launches ${sigMeta.label}`,
        preview:sigMeta.preview,
        telegraph:'Signature move on the board',
        rewardPreview:'Countering signature moves creates short tactical windows.',
        body:`${heatedRival?.name||'A rival'} is forcing a focused play in ${hotRegion?.label||'a key region'}. If you respond now, you can blunt their narrative before it compounds.`,
        opts:[
          {l:'Counter immediately',desc:'Fast response with budget burn.',attentionCost:1,budgetCost:3e6,fx:{cash_d:-3e6,subs_d:6500,rep_d:1},windowReward:'counter_edge',momentum_d:1,streak_d:1},
          {l:'Contain and gather intel',desc:'Lower upside but builds future leverage.',attentionCost:1,fx:{rep_d:1},intel_d:2,windowReward:'launch_window'},
          {l:'Absorb the hit this quarter',desc:'Preserve budget and AP, accept local damage.',fx:{subs_d:-4000,brand_d:-1},windowPenalty:'scramble_drag',streak_d:-1},
        ],
      });
    }

    if((company.utilization||0)>.88||fronts.some(f=>f.id==='network')||hotRegion?.pressure>72){
      queue.push({
        id:`network-hotspot-${nextYear}-${nextQuarter}`,
        category:'network',
        frontType:'network',
        urgency:(company.utilization||0)>1?3:2,
        decisionType:'regional_incident',
        regionId:hotRegion?.id,
        urgent:(company.utilization||0)>1,
        canDefer:true,
        deferEffects:{fx:{rep_d:-2,churn_d:.35},crisis_d:2,followUp:'vendor_delay'},
        head:`${hotRegion?.label||'A key region'} is overheating`,
        preview:'Congestion is building and social complaints are rising.',
        telegraph:'Capacity stress is visible',
        rewardPreview:'Fast action protects churn and your response streak.',
        body:`${hotRegion?.label||'One of your urban clusters'} is running hot. Utilisation is pushing social complaints into the press cycle, and the wrong choice could turn this into a full outage story.`,
        opts:[
          {l:'Deploy emergency cells',desc:'Expensive but protects quality and churn.',costTag:fC(7e6),attentionCost:1,budgetCost:7e6,fx:{cash_d:-7e6,qual_d:.8,churn_d:-.35,capacity_d:180000},momentum_d:1,streak_d:1,windowReward:'retention_lock'},
          {l:'Throttle heavy users temporarily',desc:'Cheaper, but risks reputation and business accounts.',attentionCost:1,budgetCost:1e6,fx:{cash_d:-1e6,qual_d:.2,rep_d:-2,subs_d:-5000},media_d:1,streak_d:-1},
          {l:'Reprioritise the network team',desc:'Requires the network exec focus to work well.',attentionCost:1,budgetCost:3e6,fx:{cash_d:-3e6,qual_d:.5,capacity_d:120000},requiresExec:'network',followUp:'vendor_delay',intel_d:1},
        ]
      });
    }

    if((company.govRel||50)<48||fronts.some(f=>f.id==='regulator')||(hotRegion?.regulatoryPressure||0)>62){
      queue.push({
        id:`regulator-coverage-${nextYear}-${nextQuarter}`,
        category:'regulatory',
        frontType:'regulatory',
        urgency:2,
        decisionType:'regulator_call',
        regionId:hotRegion?.regulatoryPressure>(businessRegion?.regulatoryPressure||0)?hotRegion?.id:businessRegion?.id,
        urgent:false,
        canDefer:true,
        deferEffects:{fx:{gov_d:-2,rep_d:-1},crisis_d:1,followUp:'rural_audit'},
        head:'Ofcom wants a coverage answer',
        preview:'Officials are questioning rollout priorities.',
        telegraph:'Regulatory patience is thinning',
        rewardPreview:'A smart settlement lowers future fine risk.',
        body:`A regulator briefing is coming up next quarter. ${hotRegion?.label||'One region'} is now the symbol of your coverage trade-offs, and officials want either a real concession or a convincing explanation.`,
        opts:[
          {l:'Commit to visible rural milestones',desc:'Buys goodwill, but costs capital.',costTag:fC(8e6),attentionCost:1,budgetCost:8e6,fx:{cash_d:-8e6,cov_d:1.5,gov_d:2,rep_d:1},followUp:'rural_audit',confidence_d:3,windowReward:'regulator_goodwill'},
          {l:'Negotiate a temporary waiver',desc:'Best handled with regulatory leadership.',attentionCost:1,fx:{gov_d:1,rep_d:-1},requiresExec:'regulatory',intel_d:1},
          {l:'Fight it publicly',desc:'Cheap now, but reputationally risky.',fx:{cash_d:0,gov_d:-3,rep_d:-3},media_d:2,confidence_d:-3,windowPenalty:'scramble_drag'},
        ]
      });
    }

    if(marketStance==='business_defense'||selectedActions.has('enterprise')||quarterOffer?.servicePromise==='reliability'){
      queue.push({
        id:`commercial-anchor-${nextYear}-${nextQuarter}`,
        category:'commercial',
        frontType:'commercial',
        urgency:2,
        decisionType:'commercial_opportunity',
        regionId:businessRegion?.id,
        urgent:false,
        canDefer:true,
        deferEffects:{fx:{rep_d:-1},crisis_d:1,followUp:'service_guarantee'},
        head:`A ${businessRegion?.label||'national'} enterprise account is live`,
        preview:'A corporate deal could reshape the quarter.',
        telegraph:'High-value commercial opportunity',
        rewardPreview:'Win it and the quarter tilts toward business ARPU.',
        body:`A transport operator is rebidding its mobile fleet contract. Win it and business ARPU improves, but service guarantees will come back later.`,
        opts:[
          {l:'Bid aggressively for the contract',desc:'Strong upside, but creates future service obligations.',attentionCost:1,budgetCost:4e6,fx:{cash_d:-4e6,subs_d:14000,arpu_d:2},followUp:'service_guarantee',momentum_d:1,windowReward:'launch_window'},
          {l:'Bid selectively with premium SLAs',desc:'Smaller win, healthier economics.',attentionCost:1,budgetCost:2e6,fx:{cash_d:-2e6,subs_d:7000,arpu_d:3},requiresExec:'commercial',confidence_d:2},
          {l:'Walk away and protect margins',desc:'No upside, but keeps focus elsewhere.',fx:{rep_d:0,confidence_d:1}},
        ]
      });
    }

    (queuedDeferred||[]).slice(0,2).forEach((d,i)=>{
      const when=due => `${due.year} Q${due.quarter}`;
      queue.push({
        id:`deferred-${d.id||d.type}-${nextYear}-${nextQuarter}-${i}`,
        category:'follow_up',
        frontType:d.frontType||'follow_up',
        urgency:3,
        decisionType:'deferred_consequence',
        urgent:true,
        head:d.head||'Deferred issue returns',
        preview:d.preview||`You deferred this item and it came back in ${when(d.dueAt)}.`,
        telegraph:'Deferred consequence',
        rewardPreview:'Resolve now to stop escalation.',
        body:d.body||'A deferred decision has re-entered the quarter with higher stakes.',
        consequenceType:d.type||'deferred',
        opts:(d.opts||[{l:'Absorb the hit',fx:{rep_d:-1,cash_d:-1e6}}]).map(opt=>({...opt,costTag:opt.costTag||getDecisionCostLabel(opt)})),
      });
    });

    consequences.slice(0,2).forEach((c,i)=>{
      queue.push({
        id:`follow-${c.type}-${nextYear}-${nextQuarter}-${i}`,
        category:'follow_up',
        frontType:'follow_up',
        urgency:3,
        decisionType:'follow_up',
        urgent:true,
        head:c.head,
        preview:c.preview,
        telegraph:c.telegraph,
        rewardPreview:c.rewardPreview,
        body:c.body,
        consequenceType:c.type,
        opts:(c.opts||[]).map(opt=>({...opt,costTag:opt.costTag||getDecisionCostLabel(opt)})),
      });
    });

    const needsClimax=(crisisPressure>=7||fronts.length>=3||regionPool.filter(r=>r.level==='HOT').length>=2);
    if(needsClimax){
      queue.push({
        id:`quarter-climax-${nextYear}-${nextQuarter}`,
        category:'response',
        frontType:'climax',
        urgency:4,
        decisionType:'quarter_climax',
        urgent:true,
        canDefer:false,
        head:'Quarter Climax: too many fronts are active',
        preview:'Choose where to spend your final burst of control.',
        telegraph:'High-pressure quarter',
        rewardPreview:'Resolve one front hard and accept tradeoffs elsewhere.',
        body:'The quarter is peaking. Network, rivals, and narrative are all live. You can only dominate one lane before results print.',
        opts:[
          {l:'Hard commit to network resilience',attentionCost:1,budgetCost:5e6,fx:{cash_d:-5e6,qual_d:.8,churn_d:-.25,rep_d:1},windowReward:'retention_lock',streak_d:1},
          {l:'Hard commit to commercial offense',attentionCost:1,budgetCost:5e6,fx:{cash_d:-5e6,subs_d:12000,arpu_d:-.6,brand_d:1},windowReward:'launch_window',momentum_d:1},
          {l:'Hard commit to regulatory calm',attentionCost:1,budgetCost:3e6,fx:{cash_d:-3e6,gov_d:2,rep_d:2},windowReward:'regulator_goodwill',confidence_d:2},
        ],
      });
    }

    const deduped=[];
    const seenTypes=new Set();
    for(const card of queue){
      const key=`${card.frontType||card.category}:${card.decisionType}`;
      if(card.decisionType==='follow_up'||card.decisionType==='deferred_consequence'||!seenTypes.has(key)){
        deduped.push(card);
        seenTypes.add(key);
      }
    }
    return deduped.sort((a,b)=>(b.urgency||0)-(a.urgency||0)).slice(0,6);
  }

  function consumeFollowUps(sourceQueue){
    const usedIds=new Set(sourceQueue.filter(x=>x.category==='follow_up').map(x=>x.consequenceType));
    setPendingConsequences(prev=>prev.filter(x=>!usedIds.has(x.type)));
  }

  function scheduleFollowUp(type){
    const followUps={
      margin_pressure:{type:'margin_pressure',head:'Margin pressure hits next quarter',preview:'Investors are questioning the price war.',telegraph:'Volume is up, margin is wobbling',rewardPreview:'Choose cash stability or one more push.',body:'Your tariff defence worked, but analysts now expect further discounting and cleaner execution.',opts:[{l:'Support the market with more spend',desc:'Lean in and own the volume story.',attentionCost:1,budgetCost:5e6,fx:{cash_d:-5e6,subs_d:10000,arpu_d:-1},momentum_d:1},{l:'Pull back to stabilise margins',desc:'Protect cash and accept some churn.',fx:{rep_d:-1,churn_d:.2,arpu_d:1,confidence_d:2}}]},
      vendor_delay:{type:'vendor_delay',head:'A supplier slips delivery',preview:'Your fast network response created delivery risk.',telegraph:'Execution risk has arrived',rewardPreview:'Pay for speed or absorb a reputational hit.',body:'The vendor cannot meet the accelerated timetable without extra money or a public explanation.',opts:[{l:'Pay to expedite',desc:'Protects quality and timelines.',attentionCost:1,budgetCost:4e6,fx:{cash_d:-4e6,qual_d:.4,capacity_d:90000},streak_d:1},{l:'Take the delay',desc:'Saves cash but dents perception.',fx:{rep_d:-2,qual_d:-.2,media_d:1},streak_d:-1}]},
      rural_audit:{type:'rural_audit',head:'Rural audit lands on your desk',preview:'The regulator wants proof of rollout progress.',telegraph:'The state wants receipts',rewardPreview:'Cooperate for goodwill or push back for cost control.',body:'Inspectors are auditing your rural commitments sooner than expected.',opts:[{l:'Open the books and cooperate',desc:'Best for regulatory goodwill.',attentionCost:1,budgetCost:2e6,fx:{cash_d:-2e6,gov_d:2,rep_d:1},confidence_d:1},{l:'Challenge the scope',desc:'May limit cost, but risks goodwill.',fx:{gov_d:-2,rep_d:-1,confidence_d:-1}}]},
      service_guarantee:{type:'service_guarantee',head:'The new enterprise client wants guarantees',preview:'Your big win now needs delivery commitments.',telegraph:'Commercial success now requires delivery discipline',rewardPreview:'Protect ARPU or preserve network flexibility.',body:'The account team needs a choice on penalty clauses and rollout priority.',opts:[{l:'Accept the guarantees',desc:'Higher upside if delivery holds.',attentionCost:1,budgetCost:3e6,fx:{cash_d:-3e6,arpu_d:1,capacity_d:-50000},momentum_d:1},{l:'Renegotiate the terms',desc:'Safer, but less lucrative.',fx:{rep_d:-1,arpu_d:-1,confidence_d:1}}]},
      subsidy_bill:{type:'subsidy_bill',head:'The subsidy bill arrives',preview:'Aggressive handset support is hitting cash.',telegraph:'Gross adds were pulled forward',rewardPreview:'Retrench or keep feeding the machine.',body:'The finance team is warning that your handset stance is becoming a real quarterly burden.',opts:[{l:'Pull subsidy intensity back',desc:'Protect cash and board confidence.',fx:{cash_d:4e6,arpu_d:1,confidence_d:2}},{l:'Stay aggressive one more quarter',desc:'Keep growth high, stress the budget.',attentionCost:1,budgetCost:3e6,fx:{cash_d:-3e6,subs_d:8000,arpu_d:-1},momentum_d:1}]},
      media_backlash:{type:'media_backlash',head:'The media cycle turns on you',preview:'The big campaign has critics now.',telegraph:'Visibility cuts both ways',rewardPreview:'Reset the narrative or ride it out.',body:'Columnists and rivals are starting to frame your splashy push as vanity spending.',opts:[{l:'Put the CEO out front',desc:'Try to own the story directly.',attentionCost:1,fx:{rep_d:2,media_d:-1},confidence_d:1},{l:'Go quiet and let it pass',desc:'Cheaper, but momentum cools.',fx:{media_d:1,momentum_d:-1}}]},
      deal_rumour:{type:'deal_rumour',head:'Deal rumours hit the tape',preview:'Your positioning has triggered speculation.',telegraph:'The market is listening closely',rewardPreview:'Shape the speculation or suffer it.',body:'Reporters now believe there is more corporate drama around your company than you admitted.',opts:[{l:'Feed a disciplined line to the press',desc:'Protect credibility and board trust.',attentionCost:1,fx:{rep_d:1,confidence_d:2,media_d:-1}},{l:'Keep everyone guessing',desc:'Higher heat, higher optionality.',fx:{brand_d:1,media_d:2,momentum_d:1}}]},
    };
    return followUps[type]||null;
  }

  function applyWarRoomPulse(kind){
    if(!co) return;
    if(attentionPoints<1){toast_('No attention points left this quarter.',C.red);return;}
    let next=ensureCompanyState(co);
    let budgetSpend=0;
    if(kind==='network'){
      next.network.quality=cl(next.network.quality+.45,1,10);
      next.network.capacity+=90000;
      next.marketMomentum=cl((next.marketMomentum||marketMomentum)+1,0,12);
      next.responseStreak=(next.responseStreak||responseStreak)+1;
      budgetSpend=2e6;
      pushFeedback('War room reinforced the network','Quick intervention bought quality headroom and kept the quarter moving.',C.teal);
      setTacticalWindows(prev=>[...prev,createTacticalWindow('retention_lock',yr,q,1)].slice(-8));
    }else{
      next.metrics.reputation=cl(next.metrics.reputation+1.5,0,100);
      next.commercial.brand=cl(next.commercial.brand+2,0,100);
      next.mediaHeat=cl((next.mediaHeat||mediaHeat)-1,0,10);
      next.boardConfidence=cl((next.boardConfidence||boardConfidence)+2,0,100);
      budgetSpend=1e6;
      pushFeedback('Press office seized the narrative','Media heat cooled and board confidence ticked higher.',C.pink);
      setTacticalWindows(prev=>[...prev,createTacticalWindow('counter_edge',yr,q,1)].slice(-8));
    }
    if(emergencyBudget<budgetSpend){toast_('Emergency budget is tapped out.',C.red);return;}
    next.metrics.cash-=budgetSpend;
    const sim=calcSim(next,yr);
    setCo(sim);
    setReputation(sim.reputation);
    setAttentionPoints(ap=>Math.max(0,ap-1));
    setEmergencyBudget(b=>Math.max(0,b-budgetSpend));
    setMarketMomentum(sim.marketMomentum||marketMomentum);
    setBoardConfidence(sim.boardConfidence||boardConfidence);
    setMediaHeat(sim.mediaHeat||mediaHeat);
    setResponseStreak(sim.responseStreak||responseStreak);
    setTicker(prev=>[...prev,`${sim.name} war room activates ${kind==='network'?'network':'PR'} pulse`].slice(-20));
  }

  function triggerManualInterrupt(){
    if(attentionPoints<1){toast_('No attention points left this quarter.',C.red);return;}
    const hotRegion=regions.find(r=>r.id===selectedRegionId)||[...regions].sort((a,b)=>b.pressure-a.pressure)[0];
    const hotRival=rivals.find(r=>r.id===selectedRivalId)||[...rivals].sort((a,b)=>(rivalFeuds[b.id]||0)-(rivalFeuds[a.id]||0) || b.subs-a.subs)[0];
    const interrupt={
      id:`manual-interrupt-${yr}-${q}-${Date.now()}`,
      category:'rival',
      frontType:'rival',
      urgency:2,
      decisionType:'interrupt',
      urgent:true,
      canDefer:true,
      deferEffects:{fx:{subs_d:-2500,rep_d:-1},crisis_d:1},
      regionId:hotRegion?.id,
      rivalId:hotRival?.id,
      rivalName:hotRival?.name,
      head:`${hotRival?.name||'A rival'} blinks in ${hotRegion?.label||'a hot region'}`,
      preview:'A fast tactical opening just appeared.',
      telegraph:'Manual counterplay',
      rewardPreview:'Spend attention to turn heat into momentum.',
      body:`A channel contact says ${hotRival?.name||'a rival'} has overcommitted spend in ${hotRegion?.label||'a hot market'}. If you move now, you can steal the next headline.`,
      opts:[
        {l:'Hit them with a flash offer',desc:'Fast volume response.',attentionCost:1,budgetCost:3e6,fx:{cash_d:-3e6,subs_d:9000,brand_d:2},momentum_d:1,streak_d:1},
        {l:'Call key dealers personally',desc:'Best with commercial leadership.',attentionCost:1,budgetCost:1e6,fx:{cash_d:-1e6,subs_d:5000,arpu_d:1},requiresExec:'commercial',intel_d:1,momentum_d:1},
        {l:'Pass and stay focused',desc:'No effect, no distraction.',fx:{}},
      ]
    };
    setDecisionQueue(prev=>[interrupt,...prev].slice(0,4));
    setActiveDecision(interrupt);
    setAttentionPoints(ap=>Math.max(0,ap-1));
    pushFeedback('War room opened a rival counter-window',`You forced a fresh decision against ${hotRival?.name||'a rival'}.`,C.amber);
    if(quarterPhase==='planning') setQuarterPhase('live_scenario');
  }

  function spendGoodwillBoost(){
    if(boardGoodwill<1){toast_('No board goodwill left.',C.red);return;}
    setBoardGoodwill(g=>g-1);
    const next=applyFxToCompany(co,{cash_d:4e6,rep_d:1});
    setCo(next);
    setReputation(next.reputation);
    setBoardConfidence(v=>cl(v+4,0,100));
    pushFeedback('Board approved emergency cover','Cash and confidence both improved.',C.amber);
  }

  function actOnRegion(region,mode='surge'){
    if(!co) return;
    if(attentionPoints<1){toast_('No attention points left this quarter.',C.red);return;}
    setSelectedRegionId(region.id);
    const localCd=(region.localCooldowns||{})[mode]||0;
    if(localCd>0){toast_(`${region.label}: action cooling down (${localCd}Q).`,C.amber);return;}
    const actionMeta=mode==='surge'
      ?{label:'surge capacity',fx:{cash_d:-2.8e6,qual_d:.55,cov_d:.2,capacity_d:120000},col:C.teal,pressureDelta:-20,stateDelta:4,riskDelta:-8}
      :mode==='promo'
      ?{label:'flash promo',fx:{cash_d:-2.2e6,subs_d:8000,brand_d:1,arpu_d:-.35},col:C.green,pressureDelta:-10,stateDelta:2,riskDelta:2}
      :mode==='retention'
      ?{label:'retention sweep',fx:{cash_d:-1.8e6,churn_d:-.2,rep_d:1,subs_d:3500},col:C.violet,pressureDelta:-12,stateDelta:3,riskDelta:-5}
      :mode==='regulator'
      ?{label:'regulator outreach',fx:{cash_d:-1.6e6,gov_d:1,rep_d:1},col:C.amber,pressureDelta:-9,stateDelta:2,riskDelta:-6}
      :{label:'PR contain',fx:{cash_d:-1.5e6,rep_d:1,brand_d:1},col:C.pink,pressureDelta:-8,stateDelta:1,riskDelta:-4};
    if(emergencyBudget<Math.abs(actionMeta.fx.cash_d||0)){toast_('Emergency budget is tapped out.',C.red);return;}
    const next=applyFxToCompany(co,actionMeta.fx);
    setCo(next);
    setReputation(next.reputation);
    setGovRel(next.govRel);
    setAttentionPoints(ap=>Math.max(0,ap-1));
    setEmergencyBudget(b=>Math.max(0,b-Math.abs(actionMeta.fx.cash_d||0)));
    setMarketMomentum(next.marketMomentum||marketMomentum);
    setRegions(prev=>{
      const updated=prev.map(r=>r.id===region.id?{
        ...r,
        pressure:cl(r.pressure+actionMeta.pressureDelta,6,99),
        level:cl(r.pressure+actionMeta.pressureDelta,6,99)>76?'HOT':cl(r.pressure+actionMeta.pressureDelta,6,99)>48?'WATCH':'CALM',
        issue:`Stabilised after ${actionMeta.label}`,
        brandMood:cl(r.brandMood+(mode==='promo'?6:mode==='retention'?4:mode==='regulator'?2:3),0,100),
        share:cl(r.share+(mode==='promo'?.7:mode==='surge'?.35:mode==='retention'?.45:.2),0,55),
        capacity:cl(r.capacity+(mode==='surge'?10:0),0,150),
        controlScore:cl((r.controlScore||45)+actionMeta.stateDelta,5,95),
        controlState:getControlState(cl((r.controlScore||45)+actionMeta.stateDelta,5,95)),
        incidentRisk:cl((r.incidentRisk||25)+actionMeta.riskDelta,5,95),
        localCooldowns:{...(r.localCooldowns||{}),[mode]:2},
      }:r);
      setRegionalControl(getRegionalControlSummary(updated));
      return updated;
    });
    setCrisisPressure(v=>Math.max(0,v-1));
    pushFeedback(`${region.label} got a ${actionMeta.label}`,`Pressure fell and the region is back under closer control.`,actionMeta.col||region.col);
  }

  function scoutRival(rival){
    if(attentionPoints<1){toast_('No attention points left this quarter.',C.red);return;}
    setSelectedRivalId(rival.id);
    setAttentionPoints(ap=>Math.max(0,ap-1));
    setIntel(v=>cl(v+2,0,10));
    setRivalFeuds(prev=>({...prev,[rival.id]:cl((prev[rival.id]||0)+1,0,5)}));
    pushFeedback(`Scouted ${rival.name}`,`${rival.name} looks strongest in ${(rival.preferredRegions||[]).map(id=>REGIONS.find(x=>x.id===id)?.label||id).join(', ')||'national channels'}.`,rival.color);
    setCompFeed(prev=>[...prev,{id:rival.id,name:rival.name,text:`Intelligence says ${rival.name} is leaning into ${(rival.preferredRegions||[]).map(id=>REGIONS.find(x=>x.id===id)?.label||id).join(' and ')||'national channels'}.`,tone:'intel',col:rival.color,yr,q}].slice(-12));
  }

  function counterRival(rival,mode='undercut'){
    if(!co) return;
    if(attentionPoints<1){toast_('No attention points left this quarter.',C.red);return;}
    setSelectedRivalId(rival.id);
    const moves={
      undercut:{label:'undercut',cost:2e6,fx:{cash_d:-2e6,subs_d:5000,brand_d:1,rep_d:1},rivalDelta:{subs:-2500,brand:-2,qual:-1},feud:1},
      poach:{label:'poach accounts',cost:3e6,fx:{cash_d:-3e6,subs_d:7000,arpu_d:1,brand_d:1},rivalDelta:{subs:-4000,brand:-1,qual:-1},feud:2},
      pressure:{label:'press pressure',cost:1e6,fx:{cash_d:-1e6,rep_d:1,media_d:1},rivalDelta:{brand:-2},feud:1},
    };
    const move=moves[mode]||moves.undercut;
    if(emergencyBudget<move.cost){toast_('Emergency budget is tapped out.',C.red);return;}
    const nextRivals=rivals.map(r=>r.id===rival.id?{
      ...r,
      subs:Math.max(0,r.subs+(move.rivalDelta.subs||0)),
      brand:cl((r.brand||0)+(move.rivalDelta.brand||0),0,100),
      qual:cl((r.qual||0)+(move.rivalDelta.qual||0),1,10),
      lastMove:`Hit by ${move.label} from ${co.name}`,
    }:r);
    const nextFeuds={...rivalFeuds,[rival.id]:cl((rivalFeuds[rival.id]||0)+move.feud,0,5)};
    const next=applyFxToCompany(co,move.fx);
    setCo(next);
    setRivals(nextRivals);
    setRivalFeuds(nextFeuds);
    setAttentionPoints(ap=>Math.max(0,ap-1));
    setEmergencyBudget(b=>Math.max(0,b-move.cost));
    setReputation(next.reputation);
    setMarketMomentum(next.marketMomentum||marketMomentum);
    setRegions(prev=>{
      const updated=refreshRegions(prev,next,nextRivals,yr,marketStance,offerConfig,nextFeuds);
      setRegionalControl(getRegionalControlSummary(updated));
      return updated;
    });
    setQuarterFronts(getQuarterFronts(next,nextRivals));
    setTacticalWindows(prev=>[...prev,createTacticalWindow(mode==='poach'?'launch_window':'counter_edge',yr,q,2)].slice(-8));
    setCrisisPressure(v=>Math.max(0,v-1));
    pushFeedback(`${move.label} on ${rival.name}`,`You spent attention to force the fight onto your terms.`,rival.color);
  }

  function applyDecisionOption(opt){
    if(!turnDraft) return;
    const currentItem=decisionQueue[0];
    if(!currentItem) return;
    const activeStep=getDecisionStep(currentItem);
    const isDefer=!!opt.__defer;
    if(isDefer&&currentItem.canDefer){
      const deferFx=currentItem.deferEffects||{};
      let draftCompany=applyFxToCompany(turnDraft.postQuarter,deferFx.fx||{});
      const nextConsequences=[...turnDraft.newConsequences];
      if(deferFx.followUp){
        const follow=scheduleFollowUp(deferFx.followUp);
        if(follow) nextConsequences.push(follow);
      }
      const dueAt=buildQuarterExpiry(turnDraft.nextYear,turnDraft.nextQuarter,1);
      const deferredItem={
        id:currentItem.id,
        type:currentItem.decisionType||currentItem.category||'deferred',
        frontType:currentItem.frontType||currentItem.category||'follow_up',
        head:currentItem.head,
        preview:currentItem.preview,
        body:currentItem.body,
        opts:(activeStep?.opts||currentItem.opts||[]),
        dueAt,
      };
      setDeferredCards(prev=>[...prev,deferredItem].slice(-8));
      setCrisisPressure(v=>cl(v+(deferFx.crisis_d||1),0,12));
      setTacticalWindows(prev=>[...prev,createTacticalWindow('scramble_drag',turnDraft.nextYear,turnDraft.nextQuarter,1)].slice(-8));
      const remaining=decisionQueue.slice(1);
      setDecisionQueue(remaining);
      setActiveDecision(null);
      const updatedTracker={
        ...(frontTracker||{required:0,resolved:0,deferred:0,types:{}}),
        deferred:(frontTracker?.deferred||0)+1,
        types:{...(frontTracker?.types||{}),[currentItem.frontType||'general']:'deferred'},
      };
      setFrontTracker(updatedTracker);
      const updatedDraft={...turnDraft,postQuarter:draftCompany,newConsequences:nextConsequences};
      setTurnDraft(updatedDraft);
      pushFeedback('Decision deferred',`${currentItem.head||'Issue'} deferred to ${dueAt.year} Q${dueAt.quarter}.`,C.amber);
      if(remaining.length===0){
        if(quarterPhase==='live_scenario'){
          if((updatedTracker.resolved+updatedTracker.deferred)<updatedTracker.required){
            const forced={
              id:`forced-front-${updatedDraft.nextYear}-${updatedDraft.nextQuarter}-${Date.now()}`,
              category:'response',
              frontType:'forced',
              urgency:3,
              decisionType:'forced_front',
              urgent:true,
              head:'Unresolved fronts still active',
              preview:'You must close one more front before resolution.',
              body:'The board will not sign off quarter resolution while major fronts remain unaddressed.',
              opts:[
                {l:'Spend AP to close a front',attentionCost:1,budgetCost:2e6,fx:{cash_d:-2e6,rep_d:1},streak_d:1},
                {l:'Take the hit and force closure',fx:{rep_d:-2,confidence_d:-2},windowPenalty:'scramble_drag'},
              ],
            };
            setDecisionQueue([forced]);
            setActiveDecision(forced);
            return;
          }
          const responseItem={
            id:`response-${updatedDraft.nextYear}-${updatedDraft.nextQuarter}`,
            category:'response',
            frontType:'response',
            urgency:2,
            decisionType:'response_window',
            head:'Final response window',
            preview:'Spend board goodwill or conserve it before quarter resolution.',
            body:'You have one last chance to stabilise the quarter before results hit the market.',
            opts:[
              {l:'Spend 1 goodwill on network resilience',desc:'Small quality and reputation boost.',costTag:'1 GOODWILL',fx:{qual_d:.4,rep_d:1,streak_d:1},goodwillCost:1},
              {l:'Spend 1 goodwill on investor confidence',desc:'Protect cash narrative and board mood.',costTag:'1 GOODWILL',fx:{cash_d:3e6,rep_d:1,confidence_d:3},goodwillCost:1},
              {l:'Hold position',desc:'Keep goodwill for a future quarter.',fx:{}},
            ]
          };
          setQuarterPhase('response');
          setDecisionQueue([responseItem]);
          setActiveDecision(responseItem);
        }else{
          finalizeQuarterDraft(updatedDraft);
        }
      }
      return;
    }
    const goodwillCost=opt.goodwillCost||opt.requiresGoodwill||0;
    const attentionCost=opt.attentionCost||0;
    const budgetCost=opt.budgetCost||0;
    if(goodwillCost&&boardGoodwill<goodwillCost){
      toast_('Not enough board goodwill.',C.red);
      return;
    }
    if(attentionCost&&attentionPoints<attentionCost){
      toast_('Not enough attention points.',C.red);
      return;
    }
    if(budgetCost&&emergencyBudget<budgetCost){
      toast_('Emergency budget cannot cover that move.',C.red);
      return;
    }
    const req=opt.requiresExec;
    const execMatch=!req||executiveAssignments.primary===req;
    const mergedFx={
      ...(opt.fx||{}),
      momentum_d:opt.momentum_d||0,
      confidence_d:opt.confidence_d||0,
      media_d:opt.media_d||0,
      intel_d:opt.intel_d||0,
      streak_d:opt.streak_d||0,
    };
    const effectiveFx=execMatch?mergedFx:{...mergedFx,rep_d:(mergedFx.rep_d||0)-1,confidence_d:(mergedFx.confidence_d||0)-1};
    let draftCompany=applyFxToCompany(turnDraft.postQuarter,effectiveFx);
    const nextConsequences=[...turnDraft.newConsequences];
    let nextArc=turnDraft.activeArc?{...turnDraft.activeArc}:null;
    let nextArcMilestones=[...(turnDraft.arcMilestones||[])];
    let nextRegionsDraft=[...(turnDraft.regions||regions)];
    if(opt.windowReward){
      setTacticalWindows(prev=>[...prev,createTacticalWindow(opt.windowReward,turnDraft.nextYear,turnDraft.nextQuarter,2)].slice(-10));
    }
    if(opt.windowPenalty){
      setTacticalWindows(prev=>[...prev,createTacticalWindow(opt.windowPenalty,turnDraft.nextYear,turnDraft.nextQuarter,1)].slice(-10));
    }
    if(opt.followUp){
      const nextFollow=scheduleFollowUp(opt.followUp);
      if(nextFollow) nextConsequences.push(nextFollow);
    }
    if(currentItem.decisionType==='big_bet'&&activeStep?.stepIndex===1&&currentItem.selectedArcId){
      const arcDef=BIG_BET_LIBRARY[currentItem.selectedArcId];
      nextArc={
        id:currentItem.selectedArcId,
        progress:0,
        startedYear:turnDraft.nextYear,
        commitment:opt.arcCommitment||'steady',
        passive:arcDef?.passive||{},
        focus:arcDef?.id==='enterprise_platform'?'business':arcDef?.id==='sports_rights'?'consumer':arcDef?.id==='rural_subsidy'?'value':'business',
      };
      nextArcMilestones=[...nextArcMilestones,{arcId:nextArc.id,label:`Launch tempo set: ${opt.l}`}];
      pushFeedback('Annual big bet selected',`${arcDef?.label||currentItem.selectedArcId} begins with a ${opt.arcCommitment||'steady'} launch.`,arcDef?.color||C.violet);
    }else if(currentItem.decisionType==='arc_milestone'&&currentItem.arcId){
      const arcDef=BIG_BET_LIBRARY[currentItem.arcId];
      if(nextArc?.id===currentItem.arcId){
        nextArc.progress=(nextArc.progress||0)+Math.max(1,opt.arcDelta||0);
        nextArcMilestones=[...nextArcMilestones,{arcId:currentItem.arcId,label:opt.l}];
        if(opt.arcComplete||nextArc.progress>=arcDef.milestones.length){
          draftCompany=applyFxToCompany(draftCompany,arcDef.payoff||{});
          pushFeedback(`${arcDef.label} paid off`,`The annual bet landed and the market is reacting.`,arcDef.color||C.violet);
          nextArc=null;
        }else{
          pushFeedback(`${arcDef.label} advanced`,`${opt.l} keeps the programme moving.`,arcDef.color||C.violet);
        }
      }
    }else if(currentItem.category==='rival'&&currentItem.rivalId){
      setRivalFeuds(prev=>({...prev,[currentItem.rivalId]:cl((prev[currentItem.rivalId]||0)+(opt.l?.toLowerCase().includes('ignore')?-1:1),0,5)}));
    }
    if(currentItem.signatureMoveId&&currentItem.rivalId){
      setSignatureMoveCooldowns(prev=>({...prev,[`${currentItem.rivalId}:${currentItem.signatureMoveId}`]:2}));
    }
    if(currentItem.regionId&&!opt.nextStep){
      nextRegionsDraft=nextRegionsDraft.map(region=>region.id===currentItem.regionId?{
        ...region,
        pressure:cl(region.pressure+(opt.l?.toLowerCase().includes('ignore')?8:-10),6,99),
        level:region.pressure>72?'HOT':region.pressure>48?'WATCH':'CALM',
        issue:opt.l?.toLowerCase().includes('ignore')?'Pressure worsened after inaction':'Pressure eased after your response',
        brandMood:cl(region.brandMood+(opt.l?.toLowerCase().includes('ignore')?-4:5),0,100),
        controlScore:cl((region.controlScore||45)+(opt.l?.toLowerCase().includes('ignore')?-5:4),5,95),
        controlState:getControlState(cl((region.controlScore||45)+(opt.l?.toLowerCase().includes('ignore')?-5:4),5,95)),
        incidentRisk:cl((region.incidentRisk||20)+(opt.l?.toLowerCase().includes('ignore')?8:-7),5,95),
      }:region);
      setRegions(nextRegionsDraft);
      setRegionalControl(getRegionalControlSummary(nextRegionsDraft));
    }
    setCrisisPressure(v=>cl(v+(opt.l?.toLowerCase().includes('ignore')?1:-1),0,12));
    setAttentionPoints(ap=>Math.max(0,ap-attentionCost));
    setEmergencyBudget(b=>Math.max(0,b-budgetCost));
    if(goodwillCost) setBoardGoodwill(g=>Math.max(0,g-goodwillCost));
    setMarketMomentum(draftCompany.marketMomentum||marketMomentum);
    setBoardConfidence(draftCompany.boardConfidence||boardConfidence);
    setMediaHeat(draftCompany.mediaHeat||mediaHeat);
    setIntel(draftCompany.intel||intel);
    setResponseStreak(draftCompany.responseStreak||responseStreak);
    const updatedTracker={
      ...(frontTracker||{required:0,resolved:0,deferred:0,types:{}}),
      resolved:(frontTracker?.resolved||0)+(opt.nextStep!=null?0:1),
      types:{...(frontTracker?.types||{}),[currentItem.frontType||'general']:'resolved'},
    };
    setFrontTracker(updatedTracker);
    if(currentItem.decisionType==='quarter_climax') setQuarterClimaxPending(false);
    const updatedDraft={...turnDraft,postQuarter:draftCompany,newConsequences:nextConsequences,activeArc:nextArc,arcMilestones:nextArcMilestones,regions:nextRegionsDraft};
    setTurnDraft(updatedDraft);
    if(opt.nextStep!=null&&currentItem.steps?.length){
      const updatedItem={...currentItem,...(opt.statePatch||{}),stepIndex:opt.nextStep};
      const nextQueue=[updatedItem,...decisionQueue.slice(1)];
      setDecisionQueue(nextQueue);
      setActiveDecision(updatedItem);
      return;
    }
    const remaining=decisionQueue.slice(1);
    setDecisionQueue(remaining);
    setActiveDecision(null);
    consumeFollowUps([currentItem]);
    pushFeedback(opt.l,opt.desc||'A live decision changed the quarter.',currentItem.category==='rival'?C.pink:currentItem.category==='network'?C.teal:currentItem.category==='regulatory'?C.amber:C.green);
    if(remaining.length===0){
      if(quarterPhase==='live_scenario'){
        if((updatedTracker.resolved+updatedTracker.deferred)<updatedTracker.required){
          const forced={
            id:`forced-front-${updatedDraft.nextYear}-${updatedDraft.nextQuarter}-${Date.now()}`,
            category:'response',
            frontType:'forced',
            urgency:3,
            decisionType:'forced_front',
            urgent:true,
            head:'Unresolved fronts still active',
            preview:'You must close one more front before resolution.',
            body:'The board will not sign off quarter resolution while major fronts remain unaddressed.',
            opts:[
              {l:'Spend AP to close a front',attentionCost:1,budgetCost:2e6,fx:{cash_d:-2e6,rep_d:1},streak_d:1},
              {l:'Take the hit and force closure',fx:{rep_d:-2,confidence_d:-2},windowPenalty:'scramble_drag'},
            ],
          };
          setDecisionQueue([forced]);
          setActiveDecision(forced);
          return;
        }
        const responseItem={
          id:`response-${updatedDraft.nextYear}-${updatedDraft.nextQuarter}`,
          category:'response',
          decisionType:'response_window',
          head:'Final response window',
          preview:'Spend board goodwill or conserve it before quarter resolution.',
          body:'You have one last chance to stabilise the quarter before results hit the market.',
          opts:[
            {l:'Spend 1 goodwill on network resilience',desc:'Small quality and reputation boost.',costTag:'1 GOODWILL',fx:{qual_d:.4,rep_d:1,streak_d:1},goodwillCost:1},
            {l:'Spend 1 goodwill on investor confidence',desc:'Protect cash narrative and board mood.',costTag:'1 GOODWILL',fx:{cash_d:3e6,rep_d:1,confidence_d:3},goodwillCost:1},
            {l:'Hold position',desc:'Keep goodwill for a future quarter.',fx:{}},
          ]
        };
        setQuarterPhase('response');
        setDecisionQueue([responseItem]);
        setActiveDecision(responseItem);
      }else{
        finalizeQuarterDraft(updatedDraft);
      }
    }
  }

  async function finalizeQuarterDraft(draft){
    const devFxForCalc=deviceProgram?.active?calcDeviceEffects(deviceProgram):{};
    const postBase={...draft.postQuarter,activeArc:draft.activeArc||null,
      _deviceActive:!!deviceProgram?.active,
      _deviceGen:deviceProgram?.generation||0,
      _deviceDQ:deviceProgram?.dq||0,
      _deviceSegBoost:devFxForCalc.segBoost||{},
    };
    let postQuarter=calcSim(postBase,draft.nextYear);
    if(deviceProgram?.active){
      const devFx=devFxForCalc;
      const cur2=ensureCompanyState(postQuarter);
      cur2.commercial.arpu=Math.min(130,cur2.commercial.arpu+(devFx.arpu||0)*0.55);
      cur2.commercial.brand=Math.min(100,cur2.commercial.brand+(devFx.brand||0)*0.45);
      cur2.commercial.churn=Math.max(0.3,cur2.commercial.churn-(devFx.churnReduction||0)*0.38);
      if(deviceProgram.licensed) cur2.metrics.cash+=Math.round(postQuarter.subs*(devFx.arpu||0)*0.15);
      postQuarter=calcSim(cur2,draft.nextYear);
    }
    const newTargets=draft.nextYear!==yr?generateBoardTargets(postQuarter,draft.nextYear):draft.updatedTargets;
    if(draft.nextYear!==yr){setTargetYear(draft.nextYear);}
    setBoardTargets(newTargets);
    setLastQ(draft.qData);
    setHist(h=>[...h,{label:`Q${q}'${String(yr).slice(2)}`,subs:Math.round(postQuarter.subs/1000),rev:Math.round(postQuarter.revenue/1e6),cash:Math.round(postQuarter.cash/1e6),rival:Math.round((draft.resolvedRivals?.length?Math.max(...draft.resolvedRivals.map(r=>r.subs)):0)/1000),rep:Math.round(postQuarter.reputation)}]);
    setUsedActions(draft.newUsed);
    setCo(postQuarter);setRivals(draft.resolvedRivals);
    setYr(draft.nextYear);setQ(draft.nextQuarter);setTurn(draft.newTurn);
    setSel(new Set());setScore(draft.newScore);
    setPendingConsequences(prev=>[...prev,...draft.newConsequences].slice(-6));
    setActiveArc(draft.activeArc||null);
    setArcMilestones(draft.arcMilestones||[]);
    setMarketMomentum(postQuarter.marketMomentum||marketMomentum);
    setBoardConfidence(postQuarter.boardConfidence||boardConfidence);
    setMediaHeat(postQuarter.mediaHeat||mediaHeat);
    setIntel(postQuarter.intel||intel);
    setResponseStreak(postQuarter.responseStreak||responseStreak);
    setAttentionPoints(3);
    setEmergencyBudget(postQuarter.cash>60e6?8e6:6e6);
    const regionSnapshot=(draft.regions||refreshRegions(regions,postQuarter,draft.resolvedRivals,draft.nextYear,marketStance,offerConfig,rivalFeuds)).map(r=>({...r,localCooldowns:decayLocalCooldowns(r.localCooldowns)}));
    const controlSummary=getRegionalControlSummary(regionSnapshot);
    setRegions(regionSnapshot);
    setRegionalControl(controlSummary);
    setCrisisPressure(v=>cl(Math.round(v*0.55+Math.max(0,controlSummary.hotspots-1)),0,12));
    setTacticalWindows(prev=>getActiveWindows(prev,draft.nextYear,draft.nextQuarter));
    setSignatureMoveCooldowns(prev=>{
      const next={};
      Object.entries(prev||{}).forEach(([k,v])=>{ if((v||0)-1>0) next[k]=(v||0)-1; });
      return next;
    });
    setDeferredCards(prev=>prev.filter(item=>!(item.dueAt&&item.dueAt.year===draft.nextYear&&item.dueAt.quarter===draft.nextQuarter)));
    setFrontTracker({required:0,resolved:0,deferred:0,types:{}});
    setQuarterClimaxPending(false);
    setReelData({...draft.qData,rivalMoves:draft.rivalMoves,synergies:draft.curSyns});
    setShowReel(true);
    setQuarterPhase('resolution');
    setDecisionQueue([]);
    setActiveDecision(null);

    // ── Device program quarterly tick ────────────────────────────────────────
    if(deviceProgram?.active){
      const dp=deviceProgram;
      const gen=DEVICE_GENERATIONS[dp.generation];
      // DQ decays 3pts/qtr unless upkeep action was taken this quarter
      const upkeptThisQtr=draft.selNames?.some(n=>n.toLowerCase().includes('device'));
      const newDQ=Math.max(0,Math.min(100,(dp.dq||0)-(upkeptThisQtr?0:3)));
      // Apply device effects to postQuarter company
      const fx=calcDeviceEffects({...dp,dq:newDQ});
      // Royalty income if licensed
      const royaltyIncome=dp.licensed?Math.round(postQuarter.subs*(fx.arpu||0)*0.18):0;
      const nextDP={...dp,dq:newDQ,royaltyIncome};
      setDeviceProgram(nextDP);
      // Device-specific crisis chance
      if(Math.random()<0.07&&dp.active&&!crisis){
        const devCrisis=DEVICE_EVENTS[Math.floor(Math.random()*DEVICE_EVENTS.length)];
        if(devCrisis) setTimeout(()=>setCrisis({...devCrisis,isDeviceCrisis:true}),5200);
      }
      // Achievements
      if(dp.generation===5&&postQuarter.tech==='5G'&&draft.selNames?.some(n=>n.includes('IoT')))
        unlockAchievement('full_stack');
    }
    pushFeedback('Quarter locked',`${fN(draft.qData.newSubs)} joined, ${fN(draft.qData.lost)} churned, ${draft.activeArc?.id?`${BIG_BET_LIBRARY[draft.activeArc.id]?.label||draft.activeArc.id} remains live.`:'no active big bet right now.'}`,C.teal);
    setTimeout(()=>{checkAchievements(postQuarter,draft.resolvedRivals,draft.newTurn,draft.newSynTotal);},200);
    if(postQuarter.cash<-180e6||postQuarter.debt>1400e6){setTimeout(()=>{setEndReason('bankrupt');setScreen('end');},4500);return;}
    if(draft.nextYear>=2031){setTimeout(()=>{setEndReason('won');setScreen('end');},4500);return;}
    if(sel.size>0) fetchCompetitorReaction(postQuarter,draft.resolvedRivals,draft.nextYear,draft.nextQuarter,sel);
    fetchAdvisorComment(postQuarter,draft.nextYear,draft.qData);
    if(turn%4===0) fetchPressQuote(postQuarter,draft.nextYear,postQuarter.reputation);
    if(turn%2===0||draft.curSyns.length>0||draft.qData.newSubs>50000){
      fetchNewsHeadline(postQuarter,draft.nextYear,draft.nextQuarter,draft.selNames,draft.qData.netF).then(nd=>{if(nd?.headline){setNewsData(nd);}});
    }
    if(turn%2===0){
      fetchAIEvent(postQuarter,draft.nextYear,draft.nextQuarter).then(ev=>{ if(ev&&ev.head&&ev.opts) setEvent(ev); });
    }
    if((postQuarter.utilization>1||postQuarter.outages>0||Math.random()<.08)&&!crisis){
      const baseCrises=[
        {head:'Network Outage: London Down',body:`Your network is running at ${Math.round(postQuarter.utilization*100)}% utilization. ${fN(Math.floor(postQuarter.subs*.05))} subscribers cannot make calls reliably.`,
          opts:[{l:'Emergency response — fix now',fx:{cash_d:-8e6,qual_d:1,churn_d:-.3,rep_d:3}},{l:'Lease temporary capacity',fx:{cash_d:-4e6,qual_d:.5,churn_d:-.1,rep_d:0}},{l:'Issue statement and wait',fx:{cash_d:0,brand_d:-5,churn_d:1.2,rep_d:-5}}]},
        {head:'Data Breach Detected',body:`Security researchers have found a vulnerability in your billing systems. Customer data may be at risk. You have 24 hours before it goes public.`,
          opts:[{l:'Full disclosure and fix',fx:{cash_d:-12e6,rep_d:2,gov_d:2}},{l:'Quiet patch, no announcement',fx:{cash_d:-4e6,rep_d:-3,gov_d:-3}},{l:'Ignore — probably nothing',fx:{cash_d:0,rep_d:-8,brand_d:-6}}]},
        {head:'Regulator Questions Rural Coverage',body:`Officials are scrutinising your national footprint. Coverage is only ${postQuarter.cov.toFixed(1)}%, and the board is asking for a response.`,
          opts:[{l:'Accelerate rural build',fx:{cash_d:-10e6,cov_d:2,gov_d:3,rep_d:1}},{l:'Negotiate temporary waiver',fx:{cash_d:-2e6,gov_d:-1}},{l:'Fight it publicly',fx:{cash_d:0,rep_d:-4,gov_d:-4}}]},
      ];
      const fiveGCrises=draft.nextYear>=2019?[
        {head:'5G Mast Planning Blocked',body:`Local councils in three regions have refused planning permission for 5G equipment. Your rollout is stalled and press is running with it.`,
          opts:[{l:'Negotiate with councils',fx:{cash_d:-6e6,cov_d:1.5,gov_d:2,rep_d:1}},{l:'Appeal and delay',fx:{cash_d:-2e6,gov_d:-1,rep_d:-2}},{l:'Rebrand as 4G+ and move on',fx:{cash_d:0,rep_d:-3,brand_d:-2}}]},
        {head:'COVID-19: Demand Surge',body:`An unprecedented national lockdown has begun. Data usage is up 40%. Your network is under strain but also newly essential infrastructure.`,
          opts:[{l:'Emergency capacity investment',fx:{cash_d:-14e6,qual_d:2,rep_d:4,gov_d:3}},{l:'Throttle non-essential traffic',fx:{cash_d:0,qual_d:.5,rep_d:-2,gov_d:1}},{l:'Free data public pledge',fx:{cash_d:-5e6,brand_d:8,rep_d:5,gov_d:4}}]},
        {head:'Ofcom 5G Spectrum Audit',body:`Ofcom has launched a review of how operators are using newly auctioned 5G spectrum. Your utilisation figures are below commitment.`,
          opts:[{l:'Accelerate deployment',fx:{cash_d:-10e6,cov_d:2,gov_d:3,rep_d:1}},{l:'Submit technical justification',fx:{cash_d:-3e6,gov_d:1}},{l:'Challenge the audit publicly',fx:{cash_d:0,gov_d:-4,rep_d:-3}}]},
      ]:[];
      const crises=[...baseCrises,...fiveGCrises];
      setCrisis(crises[Math.floor(Math.random()*crises.length)]);
      unlockAchievement('crisis_hero');
    }
    const ti=TECH[postQuarter.tech];
    if(ti?.next&&draft.nextYear>=ti.yr) setTimeout(()=>setShowTech(true),4800);
  }

  function handleEventOverhaul(opt){
    if(!co)return;
    const next=applyFxToCompany(co,opt.fx||{});
    setCo(next);
    setReputation(next.reputation);
    setGovRel(next.govRel);
    setEvent(null);
    if(opt.bonus) toast_(`${opt.bonus} chosen`,C.teal);
  }

  function handleCrisisOverhaul(opt){
    handleEventOverhaul(opt);
    if(opt.fx?.dq_d&&deviceProgram?.active){
      setDeviceProgram(prev=>{
        if(!prev) return prev;
        const newDQ=Math.max(0,Math.min(100,(prev.dq||0)+(opt.fx.dq_d)));
        if(newDQ<30) setTimeout(()=>unlockAchievement('recall_survivor'),100);
        return {...prev,dq:newDQ};
      });
    }
    setCrisis(null);
  }

  function doUpgradeOverhaul(){
    if(!co)return;
    const cur=ensureCompanyState(co);
    const t=TECH[cur.tech];
    cur.metrics.cash-=t.cost;
    cur.commercial.arpu=Math.min(cur.commercial.arpu+t.arpu,130);
    cur.network.coverage=cl(cur.network.coverage+t.cov,1,99);
    cur.network.quality=cl(cur.network.quality+t.qual,1,10);
    cur.network.capacity+=Math.round((TECH_CAPACITY[t.next]-TECH_CAPACITY[cur.tech])*.45);
    cur.network.tech=t.next;
    const next=calcSim(cur,yr);
    setCo(next);setShowTech(false);
    toast_(`Upgraded to ${t.next}!`,TC[t.next]);
    setTicker(prev=>[...prev,`${co.name} completes ${t.name} rollout`].slice(-20));
  }

  function handleAuctionOverhaul(amountPaid){
    if(!co)return;
    const govBonus=Math.round((govRel-50)*1e6);
    const bestRival=Math.max(...auctionRivalBids.map(r=>r.bid));
    const effectiveBid=amountPaid+govBonus;
    setShowAuction(false);setShowTech(false);
    if(amountPaid>0&&effectiveBid>=bestRival){
      const cur=ensureCompanyState(co);
      const t=TECH[cur.tech];
      cur.metrics.cash-=amountPaid;
      cur.commercial.arpu=Math.min(cur.commercial.arpu+t.arpu,130);
      cur.network.coverage=cl(cur.network.coverage+t.cov,1,99);
      cur.network.quality=cl(cur.network.quality+t.qual,1,10);
      cur.network.capacity+=Math.round((TECH_CAPACITY[t.next]-TECH_CAPACITY[cur.tech])*.6);
      cur.network.tech=t.next;
      const next=calcSim(cur,yr);
      setCo(next);
      toast_(`Won auction! Upgraded to ${t.next}`,TC[t.next]);
      setTicker(prev=>[...prev,`${co.name} wins spectrum auction for ${fC(amountPaid)}`].slice(-20));
    }else{
      toast_(amountPaid>0?'Outbid after regulatory weighting.':'Lost the auction.',C.amber);
    }
  }

  function handleMAOverhaul(offerPrice,target){
    if(!co)return;
    const cur=ensureCompanyState(co);
    const approvalScore=govRel+(80-cur.mktShare*4)-(cur.debt/40e6);
    if(approvalScore<35){
      toast_('Regulators blocked the merger.',C.red);
      setShowMA(null);
      return;
    }
    cur.metrics.cash-=offerPrice;
    cur.segmentSubs.consumer+=Math.round(target.subs*.48);
    cur.segmentSubs.business+=Math.round(target.subs*.18);
    cur.segmentSubs.value+=Math.round(target.subs*.34);
    cur.network.coverage=cl(cur.network.coverage+target.cov*.35,1,99);
    cur.network.capacity+=Math.round((target.capacity||target.subs)*.45);
    cur.commercial.brand=cl(cur.commercial.brand+4,0,100);
    const next=calcSim(cur,yr);
    setRivals(prev=>prev.filter(r=>r.id!==target.id));
    setCo(next);setShowMA(null);
    toast_(`${target.name} acquired!`,C.green);
    unlockAchievement('acquisitor');
    setTicker(prev=>[...prev,`BREAKING: ${co.name} acquires ${target.name}`].slice(-20));
  }

  async function endQuarterOverhaul(){
    if(!co)return;
    let c=ensureCompanyState(co);
    const selArr=Array.from(sel);
    const selNames=selArr.map(id=>ACTIONS[id]?.name).filter(Boolean);
    const curSyns=getActiveSynergies(sel);
    const newSynTotal=synergyCount+curSyns.length;
    setSynergyCount(newSynTotal);

    if(pendingFine>0){
      c.metrics.cash-=pendingFine;
      setPendingFine(0);
      toast_(`Regulatory fine paid: ${fC(pendingFine)}`,C.red);
    }

    const newUsed=new Set(usedActions);
    selArr.forEach(id=>{if(!ACTIONS[id]?.rep)newUsed.add(id);});

    selArr.forEach(id=>{
      const meta=getActionMeta(id); if(!meta) return;
      c.metrics.cash-=Math.max(0,meta.cost||0);
      if(meta.type==='finance'){
        c.metrics.cash+=Math.max(0,meta.cashPulse||0);
        c.metrics.debt=Math.max(0,c.metrics.debt+(meta.debtAdd||0));
        if(meta.brandPulse) c.commercial.brand=cl(c.commercial.brand+meta.brandPulse,0,100);
      }else{
        c.initiatives=[...(c.initiatives||[]),createInitiative(id)];
      }
    });

    curSyns.forEach(syn=>{
      if(syn.arpuBonus) c.commercial.arpu=Math.min(c.commercial.arpu+syn.arpuBonus,130);
      if(syn.brandBonus) c.commercial.brand=cl(c.commercial.brand+syn.brandBonus,0,100);
      if(syn.covBonus) c.network.coverage=cl(c.network.coverage+syn.covBonus,1,99);
      if(syn.qualBonus) c.network.quality=cl(c.network.quality+syn.qualBonus,1,10);
      if(syn.churnBonus) c.commercial.churn=cl(c.commercial.churn+syn.churnBonus,.3,12);
      if(syn.govBonus) c.metrics.govRel=cl(c.metrics.govRel+syn.govBonus,0,100);
    });
    if(curSyns.length>0) setTicker(prev=>[...prev,...curSyns.map(s=>`⚡ ${co.name}: ${s.label} synergy — ${s.bonus}`)].slice(-20));

    c=applyInitiatives(c);
    c=applyStaffBonuses(c,yr);
    const staffCost=STAFF_POOL.filter(p=>staff.includes(p.id)).reduce((t,p)=>t+p.salary/4,0);

    const nq=q>=4?1:q+1,ny=q>=4?yr+1:yr;
    const newRivals=rivals.map(r=>growRival({...r},ny,c.tech,sel));
    const competition=resolveCompetition(c,newRivals,ny);
    const playerComp=competition.get(c.id||c.name);
    if(playerComp){
      c.segmentSubs=playerComp.segmentSubs;
      c.metrics.organic=playerComp.newSubs;
      c.metrics.churnN=playerComp.lost;
    }
    const resolvedRivals=newRivals.map(r=>{
      const comp=competition.get(r.id||r.name);
      return comp?calcSim({...r,segmentSubs:comp.segmentSubs},ny):calcSim(r,ny);
    });

    c=applyCapacityConstraints(c);
    const reg=resolveRegulatoryState(c,ny);
    c=reg.company;
    if(reg.pendingFine>0){
      setPendingFine(reg.pendingFine);
      setTicker(prev=>[...prev,`${c.name} faces regulatory scrutiny over coverage obligations`].slice(-20));
    }

    c.metrics.reputation=cl(c.metrics.reputation+(c.commercial.brand>70?1.5:0)-(c.commercial.churn>5?2:0),0,100);
    c.metrics.govRel=cl(c.metrics.govRel+(selArr.includes('lobby')||selArr.includes('compliance')?2:-.5),0,100);
    setReputation(c.metrics.reputation);
    setGovRel(c.metrics.govRel);

    c=resolveFinancials(c,ny,staffCost);
    let postQuarter=calcSim(c,ny);
    if(deviceProgram?.active){
      const devFx2=calcDeviceEffects(deviceProgram);
      const cur3=ensureCompanyState(postQuarter);
      cur3.commercial.arpu=Math.min(130,cur3.commercial.arpu+(devFx2.arpu||0)*0.6);
      cur3.commercial.brand=Math.min(100,cur3.commercial.brand+(devFx2.brand||0)*0.5);
      cur3.commercial.churn=Math.max(0.3,cur3.commercial.churn-(devFx2.churnReduction||0)*0.4);
      if(deviceProgram.licensed) cur3.metrics.cash+=Math.round(postQuarter.subs*(devFx2.arpu||0)*0.12);
      postQuarter=calcSim(cur3,ny);
    }
    setRegions(prev=>refreshRegions(prev,postQuarter,resolvedRivals,ny,marketStance,offerConfig,rivalFeuds));
    const netF=(postQuarter.ebitda||0)-(postQuarter.interest||0);
    const newSubs=playerComp?.newSubs||postQuarter.organic||0;
    const lost=playerComp?.lost||postQuarter.churnN||0;
    const newTurn=turn+1;
    const newScore=score+Math.max(0,Math.floor((postQuarter.subs||0)/1000+(postQuarter.cash||0)/1e6+(postQuarter.brand||0)*50+(postQuarter.reputation||0)+Math.max(0,100-(postQuarter.utilization||0)*100)));

    const {updated:updatedTargets,bonusEarned}=checkBoardTargets(postQuarter,nq,ny,boardTargets);
    if(bonusEarned>0){
      const bonus=bonusEarned*15e6;
      postQuarter.metrics.cash+=bonus;
      toast_(`Board target hit! £${bonus/1e6}M bonus earned`,C.green);
    }
    const newTargets=ny!==yr?generateBoardTargets(calcSim(postQuarter,ny),ny):updatedTargets;
    if(ny!==yr){setTargetYear(ny);}
    setBoardTargets(newTargets);

    const qData={newSubs,lost,netF,revenue:postQuarter.revenue,opex:postQuarter.opex,interest:postQuarter.interest,invSpend:totalCost,selCount:sel.size,utilization:postQuarter.utilization,capacity:postQuarter.capacity};
    setLastQ(qData);
    setHist(h=>[...h,{label:`Q${q}'${String(yr).slice(2)}`,subs:Math.round(postQuarter.subs/1000),rev:Math.round(postQuarter.revenue/1e6),cash:Math.round(postQuarter.cash/1e6),rival:Math.round((resolvedRivals.length?Math.max(...resolvedRivals.map(r=>r.subs)):0)/1000),rep:Math.round(postQuarter.reputation)}]);
    setUsedActions(newUsed);
    setCo(calcSim(postQuarter,ny));setRivals(resolvedRivals);
    setYr(ny);setQ(nq);setTurn(newTurn);
    setSel(new Set());setScore(newScore);

    const rivalMoves=resolvedRivals.filter(r=>r.lastMove).map(r=>({name:r.name,col:r.color,move:r.lastMove}));
    resolvedRivals.forEach(r=>{r.lastMove='';});
    setReelData({...qData,rivalMoves,synergies:curSyns});
    setShowReel(true);

    setTimeout(()=>{checkAchievements(postQuarter,resolvedRivals,newTurn,newSynTotal);},200);

    if(postQuarter.cash<-180e6||postQuarter.debt>1400e6){setTimeout(()=>{setEndReason('bankrupt');setScreen('end');},4500);return;}
    if(ny>=2031){setTimeout(()=>{setEndReason('won');setScreen('end');},4500);return;}


    // ── Device program quarterly tick ────────────────────────────────────────
    if(deviceProgram?.active){
      const dp=deviceProgram;
      const upkeptThisQtr=selArr.some(id=>id==='device_rd');
      const newDQ=Math.max(0,Math.min(100,(dp.dq||0)-(upkeptThisQtr?0:3)));
      const nextDPState={...dp,dq:newDQ};
      setDeviceProgram(nextDPState);
      const devFx2=calcDeviceEffects(nextDPState);
      const cur3=ensureCompanyState(calcSim(postQuarter,ny));
      cur3.commercial.arpu=Math.min(130,cur3.commercial.arpu+(devFx2.arpu||0)*0.55);
      cur3.commercial.brand=Math.min(100,cur3.commercial.brand+(devFx2.brand||0)*0.45);
      cur3.commercial.churn=Math.max(0.3,cur3.commercial.churn-(devFx2.churnReduction||0)*0.38);
      if(dp.licensed) cur3.metrics.cash+=Math.round(postQuarter.subs*(devFx2.arpu||0)*0.15);
      setCo(calcSim(cur3,ny));
      if(Math.random()<0.07&&!crisis){
        const devCrisis=DEVICE_EVENTS[Math.floor(Math.random()*DEVICE_EVENTS.length)];
        if(devCrisis) setTimeout(()=>setCrisis({...devCrisis,isDeviceCrisis:true}),5200);
      }
    }

    if(sel.size>0) fetchCompetitorReaction(postQuarter,resolvedRivals,ny,nq,sel);
    fetchAdvisorComment(postQuarter,ny,qData);
    if(turn%4===0) fetchPressQuote(postQuarter,ny,postQuarter.reputation);

    if(turn%2===0||curSyns.length>0||newSubs>50000){
      fetchNewsHeadline(postQuarter,ny,nq,selNames,netF).then(nd=>{if(nd?.headline){setNewsData(nd);}});
    }

    if(turn%2===0){
      fetchAIEvent(postQuarter,ny,nq).then(ev=>{ if(ev&&ev.head&&ev.opts) setEvent(ev); });
    }

    if((postQuarter.utilization>1||postQuarter.outages>0||Math.random()<.08)&&!crisis){
      const baseCrises=[
        {head:'Network Outage: London Down',body:`Your network is running at ${Math.round(postQuarter.utilization*100)}% utilization. ${fN(Math.floor(postQuarter.subs*.05))} subscribers cannot make calls reliably.`,
          opts:[{l:'Emergency response — fix now',fx:{cash_d:-8e6,qual_d:1,churn_d:-.3,rep_d:3}},{l:'Lease temporary capacity',fx:{cash_d:-4e6,qual_d:.5,churn_d:-.1,rep_d:0}},{l:'Issue statement and wait',fx:{cash_d:0,brand_d:-5,churn_d:1.2,rep_d:-5}}]},
        {head:'Data Breach Detected',body:`Security researchers have found a vulnerability in your billing systems. Customer data may be at risk. You have 24 hours before it goes public.`,
          opts:[{l:'Full disclosure and fix',fx:{cash_d:-12e6,rep_d:2,gov_d:2}},{l:'Quiet patch, no announcement',fx:{cash_d:-4e6,rep_d:-3,gov_d:-3}},{l:'Ignore — probably nothing',fx:{cash_d:0,rep_d:-8,brand_d:-6}}]},
        {head:'Regulator Questions Rural Coverage',body:`Officials are scrutinising your national footprint. Coverage is only ${postQuarter.cov.toFixed(1)}%, and the board is asking for a response.`,
          opts:[{l:'Accelerate rural build',fx:{cash_d:-10e6,cov_d:2,gov_d:3,rep_d:1}},{l:'Negotiate temporary waiver',fx:{cash_d:-2e6,gov_d:-1}},{l:'Fight it publicly',fx:{cash_d:0,rep_d:-4,gov_d:-4}}]},
      ];
      const fiveGCrises=draft.nextYear>=2019?[
        {head:'5G Mast Planning Blocked',body:`Local councils in three regions have refused planning permission for 5G equipment. Your rollout is stalled and press is running with it.`,
          opts:[{l:'Negotiate with councils',fx:{cash_d:-6e6,cov_d:1.5,gov_d:2,rep_d:1}},{l:'Appeal and delay',fx:{cash_d:-2e6,gov_d:-1,rep_d:-2}},{l:'Rebrand as 4G+ and move on',fx:{cash_d:0,rep_d:-3,brand_d:-2}}]},
        {head:'COVID-19: Demand Surge',body:`An unprecedented national lockdown has begun. Data usage is up 40%. Your network is under strain but also newly essential infrastructure.`,
          opts:[{l:'Emergency capacity investment',fx:{cash_d:-14e6,qual_d:2,rep_d:4,gov_d:3}},{l:'Throttle non-essential traffic',fx:{cash_d:0,qual_d:.5,rep_d:-2,gov_d:1}},{l:'Free data public pledge',fx:{cash_d:-5e6,brand_d:8,rep_d:5,gov_d:4}}]},
        {head:'Ofcom 5G Spectrum Audit',body:`Ofcom has launched a review of how operators are using newly auctioned 5G spectrum. Your utilisation figures are below commitment.`,
          opts:[{l:'Accelerate deployment',fx:{cash_d:-10e6,cov_d:2,gov_d:3,rep_d:1}},{l:'Submit technical justification',fx:{cash_d:-3e6,gov_d:1}},{l:'Challenge the audit publicly',fx:{cash_d:0,gov_d:-4,rep_d:-3}}]},
      ]:[];
      const crises=[...baseCrises,...fiveGCrises];
      setCrisis(crises[Math.floor(Math.random()*crises.length)]);
      unlockAchievement('crisis_hero');
    }

    const ti=TECH[postQuarter.tech];
    if(ti?.next&&ny>=ti.yr) setTimeout(()=>setShowTech(true),4800);
  }

  async function endQuarterInteractive(){
    if(!co||quarterPhase!=='planning') return;
    let c=ensureCompanyState(co);
    const selArr=Array.from(sel);
    const selNames=selArr.map(id=>ACTIONS[id]?.name).filter(Boolean);
    const curSyns=getActiveSynergies(sel);
    const newSynTotal=synergyCount+curSyns.length;
    setSynergyCount(newSynTotal);

    if(pendingFine>0){
      c.metrics.cash-=pendingFine;
      setPendingFine(0);
      toast_(`Regulatory fine paid: ${fC(pendingFine)}`,C.red);
    }

    c.marketMomentum=marketMomentum;
    c.boardConfidence=boardConfidence;
    c.mediaHeat=mediaHeat;
    c.intel=intel;
    c.responseStreak=responseStreak;
    c.activeArc=activeArc?{...activeArc,passive:BIG_BET_LIBRARY[activeArc.id]?.passive||{}}:null;
    const activeWindows=getActiveWindows(tacticalWindows,yr,q);
    const windowEffects=applyWindowEffects(c,activeWindows);
    c=windowEffects.company;
    const windowTotals=windowEffects.totals;

    const stance=MARKET_STANCES[marketStance];
    if(stance?.brand) c.commercial.brand=cl(c.commercial.brand+stance.brand,0,100);
    if(stance?.arpu) c.commercial.arpu=Math.max(8,c.commercial.arpu+stance.arpu);
    if(stance?.quality) c.network.quality=cl(c.network.quality+stance.quality,1,10);
    if(stance?.churn) c.commercial.churn=cl(c.commercial.churn+stance.churn,.3,12);
    c=applyOfferConfig(c,offerConfig);
    if(activeArc?.id){
      const arcDef=BIG_BET_LIBRARY[activeArc.id];
      if(arcDef?.passive?.brand) c.commercial.brand=cl(c.commercial.brand+arcDef.passive.brand,0,100);
      if(arcDef?.passive?.arpu) c.commercial.arpu=Math.max(8,c.commercial.arpu+arcDef.passive.arpu);
      if(arcDef?.passive?.cash) c.metrics.cash+=arcDef.passive.cash;
      if(arcDef?.passive?.gov) c.metrics.govRel=cl(c.metrics.govRel+arcDef.passive.gov*.15,0,100);
      if(arcDef?.passive?.rep) c.metrics.reputation=cl(c.metrics.reputation+arcDef.passive.rep,0,100);
      c._offerDemand=sumDemandProfiles(c._offerDemand,arcDef.passive);
    }

    const newUsed=new Set(usedActions);
    selArr.forEach(id=>{if(!ACTIONS[id]?.rep)newUsed.add(id);});
    selArr.forEach(id=>{
      const meta=getActionMeta(id); if(!meta) return;
      const effectiveCost=Math.max(0,meta.cost||0)*(1-Math.max(-.25,windowTotals.costDiscount||0));
      c.metrics.cash-=effectiveCost;
      if(meta.type==='finance'){
        c.metrics.cash+=Math.max(0,meta.cashPulse||0);
        c.metrics.debt=Math.max(0,c.metrics.debt+(meta.debtAdd||0));
      }else{
        c.initiatives=[...(c.initiatives||[]),createInitiative(id)];
      }
    });
    curSyns.forEach(syn=>{
      if(syn.arpuBonus) c.commercial.arpu=Math.min(c.commercial.arpu+syn.arpuBonus,130);
      if(syn.brandBonus) c.commercial.brand=cl(c.commercial.brand+syn.brandBonus,0,100);
      if(syn.covBonus) c.network.coverage=cl(c.network.coverage+syn.covBonus,1,99);
      if(syn.qualBonus) c.network.quality=cl(c.network.quality+syn.qualBonus,1,10);
      if(syn.churnBonus) c.commercial.churn=cl(c.commercial.churn+syn.churnBonus,.3,12);
      if(syn.govBonus) c.metrics.govRel=cl(c.metrics.govRel+syn.govBonus,0,100);
    });

    c=applyInitiatives(c);
    c=applyStaffBonuses(c,yr);
    const staffCost=STAFF_POOL.filter(p=>staff.includes(p.id)).reduce((t,p)=>t+p.salary/4,0);
    const nq=q>=4?1:q+1,ny=q>=4?yr+1:yr;
    const newRivals=rivals.map(r=>growRival({...r},ny,c.tech,sel));
    const competition=resolveCompetition(c,newRivals,ny);
    const playerComp=competition.get(c.id||c.name);
    if(playerComp){
      c.segmentSubs=playerComp.segmentSubs;
      c.metrics.organic=playerComp.newSubs;
      c.metrics.churnN=playerComp.lost;
    }
    const resolvedRivals=newRivals.map(r=>{
      const comp=competition.get(r.id||r.name);
      return comp?calcSim({...r,segmentSubs:comp.segmentSubs},ny):calcSim(r,ny);
    });
    c=applyCapacityConstraints(c);
    const reg=resolveRegulatoryState(c,ny);
    c=reg.company;
    if(reg.pendingFine>0) setPendingFine(reg.pendingFine);
    c.metrics.reputation=cl(c.metrics.reputation+(c.commercial.brand>70?1.5:0)-(c.commercial.churn>5?2:0),0,100);
    c.metrics.govRel=cl(c.metrics.govRel+(selArr.includes('lobby')||selArr.includes('compliance')?2:-.5),0,100);
    setReputation(c.metrics.reputation);
    setGovRel(c.metrics.govRel);
    c=resolveFinancials(c,ny,staffCost);
    let postQuarter=calcSim(c,ny);
    if(deviceProgram?.active){
      const devFxI=calcDeviceEffects(deviceProgram);
      const curI=ensureCompanyState(postQuarter);
      curI.commercial.arpu=Math.min(130,curI.commercial.arpu+(devFxI.arpu||0)*0.6);
      curI.commercial.brand=Math.min(100,curI.commercial.brand+(devFxI.brand||0)*0.5);
      curI.commercial.churn=Math.max(0.3,curI.commercial.churn-(devFxI.churnReduction||0)*0.4);
      postQuarter=calcSim(curI,ny);
    }
    const nextFeuds=Object.fromEntries(Object.entries(rivalFeuds).map(([id,val])=>[id,Math.max(0,val-1)]));
    const topRivalSubs=resolvedRivals.length?Math.max(...resolvedRivals.map(x=>x.subs)):0;
    const topRival=resolvedRivals.find(r=>r.subs===topRivalSubs);
    if(selArr.includes('price_cut')||offerConfig.pricePosture==='budget') nextFeuds[topRival?.id||'voda']=cl((nextFeuds[topRival?.id||'voda']||0)+2,0,5);
    if(selArr.includes('enterprise')||offerConfig.servicePromise!=='standard') nextFeuds.bt=cl((nextFeuds.bt||0)+1,0,5);
    setRivalFeuds(nextFeuds);
    const netF=(postQuarter.ebitda||0)-(postQuarter.interest||0);
    const newSubs=playerComp?.newSubs||postQuarter.organic||0;
    const lost=playerComp?.lost||postQuarter.churnN||0;
    const newTurn=turn+1;
    const newScore=score+Math.max(0,Math.floor((postQuarter.subs||0)/1000+(postQuarter.cash||0)/1e6+(postQuarter.brand||0)*50+(postQuarter.reputation||0)+Math.max(0,100-(postQuarter.utilization||0)*100)));
    const {updated:updatedTargets,bonusEarned}=checkBoardTargets(postQuarter,nq,ny,boardTargets);
    if(bonusEarned>0){
      const bonus=bonusEarned*15e6;
      postQuarter.metrics.cash+=bonus;
      toast_(`Board target hit! ${fC(bonus)} bonus earned`,C.green);
    }
    const qData={newSubs,lost,netF,revenue:postQuarter.revenue,opex:postQuarter.opex,interest:postQuarter.interest,invSpend:totalCost,selCount:sel.size,utilization:postQuarter.utilization,capacity:postQuarter.capacity};
    const rivalMoves=resolvedRivals.filter(r=>r.lastMove).map(r=>({name:r.name,col:r.color,move:r.lastMove}));
    resolvedRivals.forEach(r=>{r.lastMove='';});
    const fronts=getQuarterFronts(postQuarter,resolvedRivals);
    const generatedConsequences=[];
    if(offerConfig.deviceSubsidy==='aggressive'){
      const subsidyFollow=scheduleFollowUp('subsidy_bill');
      if(subsidyFollow) generatedConsequences.push(subsidyFollow);
    }
    const nextRegions=refreshRegions(regions,postQuarter,resolvedRivals,ny,marketStance,offerConfig,nextFeuds);
    const dueDeferred=(deferredCards||[]).filter(item=>item.dueAt&&item.dueAt.year===ny&&item.dueAt.quarter===nq);
    const draft={postQuarter,resolvedRivals,nextYear:ny,nextQuarter:nq,newTurn,newScore,newUsed,qData,rivalMoves,curSyns,newSynTotal,updatedTargets,selNames,newConsequences:generatedConsequences,activeArc:activeArc?{...activeArc,passive:BIG_BET_LIBRARY[activeArc.id]?.passive||{}}:null,arcMilestones:[...arcMilestones],regions:nextRegions};
    setTurnDraft(draft);
    setQuarterFronts(fronts);
    setRegions(nextRegions);
    setRegionalControl(getRegionalControlSummary(nextRegions));
    const scenarios=buildScenarioDeck({company:postQuarter,nextRivals:resolvedRivals,nextYear:ny,nextQuarter:nq,selectedActions:new Set(selArr),fronts,consequences:pendingConsequences,regions:nextRegions,activeArc:draft.activeArc,rivalFeuds:nextFeuds,offerConfig,deferredCards:dueDeferred});
    if(scenarios.length){
      const requiredFronts=Math.min(3,Math.max(2,new Set(scenarios.map(s=>s.frontType||s.category)).size));
      setFrontTracker({required:requiredFronts,resolved:0,deferred:0,types:{}});
      setQuarterClimaxPending(scenarios.some(s=>s.decisionType==='quarter_climax'));
      setQuarterPhase('live_scenario');
      setDecisionQueue(scenarios);
      setActiveDecision(scenarios[0]);
      setCrisisPressure(v=>cl(v+(fronts.length>=3?1:0),0,12));
      pushFeedback('Quarter moved into live play',`${scenarios.length} decision cards opened across regions, rivals, and the board.`,C.violet);
    }else{
      await finalizeQuarterDraft(draft);
    }
  }

  if(screen==='setup')return <Setup onStart={startGame}/>;
  if(screen==='end')return <EndScreen co={co} rivals={rivals} yr={yr} turn={turn} reason={endReason} score={score} achievements={achievements} hist={hist} onRestart={()=>{setScreen('setup');setCo(null);}}/>;
  if(!co||!s||!rivals)return null;

  const techCol=TC[co.tech]||C.teal;
  const mkt=MKT[yr]||84e6;
  const fiveGActionIds=new Set(['iot_platform','private_net','spectrum_refarming','esim_push','open_ran']);
  const deviceActionIds=new Set(['device_rd','device_scale','device_license']);
  const catActions=Object.entries(ACTIONS).filter(([id,a])=>{
    if(a.cat!==cat) return false;
    if(fiveGActionIds.has(id)&&yr<2017) return false;
    if(deviceActionIds.has(id)&&yr<1997) return false;
    return true;
  });
  const netChg=preview?preview.flow-totalCost:s.flow;
  const auctionRivalBids=rivals.map(r=>({...r,bid:Math.floor((TECH[co.tech]?.cost||100e6)*(1+r.agg*rnd(.3,.8))/1e6)*1e6,rumour:Math.floor((TECH[co.tech]?.cost||100e6)*(1+r.agg*rnd(.1,.5))/1e6)*1e6}));
  const selectedRegion=regions.find(r=>r.id===selectedRegionId)||regions[0];
  const selectedRival=rivals.find(r=>r.id===selectedRivalId)||rivals[0];


  return <div className="game-root" style={{background:C.bg,fontFamily:'DM Sans,sans-serif',color:C.t}}>
    <style>{CSS}</style>

    {crisis&&<CrisisModal crisis={crisis} onChoose={handleCrisisOverhaul}/>}
    {event&&<EventModal ev={event} yr={yr} q={q} onChoose={handleEventOverhaul}/>}
    {showTech&&!showAuction&&<TechModal tech={co.tech} cash={co.cash} onConfirm={doUpgradeOverhaul} onSkip={()=>setShowTech(false)} openAuction={()=>setShowAuction(true)}/>}
    {showAuction&&co.tech!=='4G'&&co.tech!=='5G'&&<AuctionModal tech={co.tech} yr={yr} rivalBids={auctionRivalBids} onBid={handleAuctionOverhaul} onSkip={()=>{setShowAuction(false);setShowTech(false);}}/>}
    {showMA&&<MAModal target={showMA} yr={yr} onDeal={handleMAOverhaul} onWalk={()=>setShowMA(null)}/>}
    {showDeviceRD&&<DeviceRDModal co={co} yr={yr} deviceProgram={deviceProgram} onCommit={handleDeviceRDCommit} onClose={()=>setShowDeviceRD(false)}/>}
    {activeDecision&&<InteractiveDecisionModal item={activeDecision} onChoose={applyDecisionOption} onClose={()=>setActiveDecision(null)}/>}
    {showReel&&reelData&&<QuarterReel data={reelData} yr={yr} q={q} rivalMoves={reelData.rivalMoves||[]} synergies={reelData.synergies||[]} onClose={()=>{setShowReel(false);setQuarterPhase('planning');if(newsData){setShowNews(true);}}}/>}
    {showNews&&newsData&&!showReel&&<NewsModal headline={newsData.headline} subhead={newsData.subhead} yr={yr} q={q} co={co} onClose={()=>{setShowNews(false);setNewsData(null);}}/>}
    {newAchievement&&<AchievementPopup ach={newAchievement} onClose={()=>setNewAchievement(null)}/>}
    {tutorialStep>0&&tutorialStep<=TUTORIAL_STEPS.length&&!showReel&&!showNews&&<TutorialOverlay step={tutorialStep} onNext={()=>setTutorialStep(s=>s+1)} onSkip={()=>setTutorialStep(0)}/>}
    {toast&&<div className="in" style={{position:'fixed',top:10,left:'50%',transform:'translateX(-50%)',background:C.s1,border:`1px solid ${toast.col}44`,borderRadius:8,padding:'9px 20px',fontFamily:'DM Mono',fontSize:11,color:toast.col,zIndex:500,boxShadow:`0 6px 32px rgba(0,0,0,.8),0 0 20px ${toast.col}20`}}>{toast.msg}</div>}

    {/* Header */}
    <div style={{background:C.s1,borderBottom:`1px solid ${C.b2}`,padding:'0 12px',display:'flex',alignItems:'stretch',justifyContent:'space-between',flexShrink:0,height:50}}>
      <div style={{display:'flex',alignItems:'center',gap:10}}>
        <div style={{fontFamily:'Syne',fontSize:14,fontWeight:800}}>{co.name}</div>
        <div style={{background:`${techCol}14`,border:`1px solid ${techCol}35`,borderRadius:5,padding:'2px 8px',display:'flex',alignItems:'center',gap:5}}>
          <div style={{width:5,height:5,borderRadius:'50%',background:techCol,boxShadow:`0 0 8px ${techCol}`}}/>
          <span style={{fontFamily:'DM Mono',fontSize:9,color:techCol,letterSpacing:1.5}}>{co.tech}</span>
        </div>
        {TECH[co.tech]?.next&&yr>=TECH[co.tech].yr&&<div onClick={()=>setShowTech(true)} className="pulse" style={{background:C.aA,border:`1px solid ${C.amber}44`,borderRadius:4,padding:'2px 8px',fontFamily:'DM Mono',fontSize:8,color:C.amber,letterSpacing:2,cursor:'pointer'}}>↑ UP</div>}
        {eventLoading&&<Spinner size={10}/>}
      </div>
      <div style={{display:'flex',alignItems:'center',overflowX:'auto'}}>
        {[[`${yr} Q${q}`,'PERIOD',C.t],[fC(co.cash),'CASH',co.cash<0?C.red:co.cash<20e6?C.amber:C.t],[fN(co.subs),'SUBS',C.teal],[`${co.mktShare.toFixed(1)}%`,'SHARE',C.teal],[fC(s.flow),'FLOW',s.flow>0?C.green:C.red]].map(([v,l,c],i)=>(
          <div key={i} style={{padding:'0 10px',borderLeft:`1px solid ${C.b1}`,height:'100%',display:'flex',flexDirection:'column',justifyContent:'center',textAlign:'right',flexShrink:0}}>
            <div style={{fontFamily:'DM Mono',fontSize:12,fontWeight:600,color:c,lineHeight:1}}>{v}</div>
            <div style={{fontSize:7,color:C.d2,letterSpacing:1,marginTop:3}}>{l}</div>
          </div>
        ))}
      </div>
    </div>

    {/* Alert bar */}
    {(co.cash<20e6||co.debt>600e6||co.churn>5)&&<div className="crisis-bg" style={{padding:'4px 12px',display:'flex',gap:12,alignItems:'center',borderBottom:`1px solid ${C.red}30`,flexShrink:0,flexWrap:'wrap'}}>
      <span style={{fontFamily:'DM Mono',fontSize:8,color:C.red,letterSpacing:2,flexShrink:0}}>⚠</span>
      {co.cash<20e6&&<span style={{fontFamily:'DM Mono',fontSize:9,color:C.red,fontWeight:600}}>Cash critical: {fC(co.cash)}</span>}
      {co.debt>600e6&&<span style={{fontFamily:'DM Mono',fontSize:9,color:C.amber,fontWeight:600}}>Debt: {fC(co.debt)}</span>}
      {co.churn>5&&<span style={{fontFamily:'DM Mono',fontSize:9,color:C.red,fontWeight:600}}>Churn: {co.churn.toFixed(1)}%</span>}
    </div>}

    <Ticker items={ticker}/>

    {/* Body — 3-col on desktop, tab-switched on tablet/mobile */}
    <div className="game-body">

      {/* LEFT — Company overview */}
      <div className={`panel-left${activeTab==='company'?' active':''}`}>
        <TechRing tech={co.tech} yr={yr}/>
        <MarketRace co={co} rivals={rivals} mkt={mkt}/>
        <div style={{background:C.s1,border:`1px solid ${C.b1}`,borderRadius:8,padding:'10px 12px'}}>
          <div style={{fontFamily:'DM Mono',fontSize:7.5,color:'#5a7a9a',letterSpacing:2,marginBottom:9}}>COMPANY STATS</div>
          <Stat label="Coverage" val={co.cov} col={C.sky} format='p' max={97}/>
          <Stat label="Quality" val={co.qual} col={C.violet} max={10}/>
          <Stat label="Brand" val={co.brand} col={C.teal} format='p' max={100}/>
          <Stat label="ARPU" val={co.arpu} col={C.green} max={120} format='n'/>
          <Stat label="Churn" val={co.churn} col={co.churn>4?C.red:co.churn<2?C.green:C.amber} format='p' max={12} inv={true}/>
        </div>
        <RepGauge rep={reputation} press={pressQuote}/>
        <GovPanel govRel={govRel} pendingFine={pendingFine}/>
        <div style={{background:C.s1,border:`1px solid ${C.b1}`,borderRadius:8,padding:'10px 12px'}}>
          <div style={{fontFamily:'DM Mono',fontSize:7.5,color:'#5a7a9a',letterSpacing:2,marginBottom:8}}>FINANCIALS</div>
          {[['Revenue /qtr',s.revenue,C.green,'c'],['EBITDA /qtr',s.ebitda,s.ebitda>0?C.green:C.red,'c'],['Debt',co.debt,co.debt>500e6?C.red:co.debt>200e6?C.amber:C.d,'c'],['Interest /qtr',s.interest,C.red,'c']].map(([l,v,c,f])=>(
            <div key={l} style={{display:'flex',justifyContent:'space-between',padding:'4.5px 0',borderBottom:`1px solid ${C.b1}`}}>
              <span style={{fontSize:9.5,color:C.d}}>{l}</span>
              <span style={{fontFamily:'DM Mono',fontSize:9.5,color:c,fontWeight:500}}>{fC(v)}</span>
            </div>
          ))}
        </div>
        {hist.length>2&&<div style={{background:C.s1,border:`1px solid ${C.b1}`,borderRadius:8,padding:'10px 12px'}}>
          <div style={{fontFamily:'DM Mono',fontSize:7.5,color:'#5a7a9a',letterSpacing:2,marginBottom:5}}>MARKET SHARE RACE</div>
          <div style={{display:'flex',gap:8,marginBottom:6,flexWrap:'wrap'}}>
            {[{name:co.name,col:C.teal},...rivals.map(r=>({name:r.name,col:r.color}))].map(p=>(
              <div key={p.name} style={{display:'flex',gap:4,alignItems:'center'}}>
                <div style={{width:8,height:8,borderRadius:'50%',background:p.col,flexShrink:0}}/>
                <span style={{fontFamily:'DM Mono',fontSize:7,color:C.d}}>{p.name}</span>
              </div>
            ))}
          </div>
          <ResponsiveContainer width="100%" height={70}>
            <LineChart data={hist} margin={{top:2,right:4,left:-32,bottom:0}}>
              <XAxis dataKey="label" tick={{fill:C.d2,fontSize:6}} tickLine={false} axisLine={false} interval="preserveStartEnd"/>
              <YAxis tick={{fill:C.d2,fontSize:6}} tickLine={false} axisLine={false} unit="K"/>
              <Tooltip contentStyle={{background:C.s2,border:`1px solid ${C.b2}`,color:C.t,fontSize:9,fontFamily:'DM Mono'}}/>
              <Line type="monotone" dataKey="subs" name={co.name} stroke={C.teal} strokeWidth={2} dot={false}/>
              <Line type="monotone" dataKey="rival" name="Top Rival" stroke={C.red} strokeWidth={1.5} dot={false} strokeDasharray="4 2"/>
            </LineChart>
          </ResponsiveContainer>
        </div>}
        <CompFeed items={compFeed}/>
      </div>

      {/* CENTRE — Actions */}
      <div className={`panel-centre${activeTab==='actions'?' active':''}`}>
        <div style={{display:'flex',alignItems:'center',gap:6,marginBottom:2}}>
          <div style={{display:'flex',gap:4,flex:1}}>
            {['actions','staff'].map(s=>(
              <button key={s} onClick={()=>setSubScreen(s)} style={{background:subScreen===s?C.teal:C.s2,color:subScreen===s?'#000':C.d,border:`1px solid ${subScreen===s?C.teal:C.b1}`,borderRadius:6,padding:'6px 14px',cursor:'pointer',fontFamily:'DM Mono',fontSize:9.5,fontWeight:subScreen===s?700:400,letterSpacing:.5,transition:'all .12s'}}>
                {s==='actions'?'ACTIONS':'STAFF'}
              </button>
            ))}
          </div>
          {subScreen==='actions'&&<div style={{fontFamily:'DM Mono',fontSize:9,color:sel.size>0?C.amber:'#4a6888',fontWeight:sel.size>0?600:400}}>{sel.size} selected · {fC(totalCost)}</div>}
        </div>

        {subScreen==='actions'&&<>
          {/* Selected summary always visible */}
          {sel.size>0&&<div style={{background:`${C.teal}10`,border:`1px solid ${C.teal}40`,borderRadius:8,padding:'8px 12px'}}>
            <div style={{fontFamily:'DM Mono',fontSize:7.5,color:C.teal,letterSpacing:2,marginBottom:6}}>SELECTED THIS QUARTER</div>
            {Array.from(sel).map(id=>{
              const a=ACTIONS[id];if(!a)return null;
              const earns=a.cost<0&&(a.dd||0)<=0;
              return <div key={id} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'3px 0',borderBottom:`1px solid ${C.b1}`}}>
                <span style={{fontSize:9.5,color:C.t}}>{a.icon} {a.name}</span>
                <div style={{display:'flex',gap:5,alignItems:'center'}}>
                  <span style={{fontFamily:'DM Mono',fontSize:9,color:earns?C.green:a.cost===0?C.d2:C.amber}}>{earns?'+':''}{a.cost===0?'free':fC(earns?-a.cost:a.cost)}</span>
                  <button onClick={()=>toggleSel(id)} style={{background:'transparent',border:`1px solid ${C.b1}`,borderRadius:3,color:C.d,cursor:'pointer',padding:'1px 5px',fontSize:8}}>✕</button>
                </div>
              </div>;
            })}
            {activeSynergies.length>0&&<div style={{marginTop:5,display:'flex',flexWrap:'wrap',gap:3}}>
              {activeSynergies.map((syn,i)=><div key={i} style={{background:`${C.amber}15`,border:`1px solid ${C.amber}40`,borderRadius:4,padding:'2px 7px',fontFamily:'DM Mono',fontSize:7.5,color:C.amber}}>⚡ {syn.label} — {syn.bonus}</div>)}
            </div>}
          </div>}

          {/* Category tabs */}
          <div style={{display:'flex',gap:4}}>
            {CATS.map(c=>{
              const selC=Array.from(sel).filter(id=>ACTIONS[id]?.cat===c).length;
              const icons={'Grow':'📡','Build':'🔧','Finance':'💰','Gov':'🏛'}[c];
              return <button key={c} onClick={()=>setCat(c)} style={{background:cat===c?C.teal:C.s2,color:cat===c?'#000':C.d,border:`1px solid ${cat===c?C.teal:C.b1}`,borderRadius:7,padding:'6px 14px',cursor:'pointer',fontFamily:'DM Mono',fontSize:9.5,fontWeight:cat===c?700:400,letterSpacing:.5,transition:'all .12s',position:'relative',display:'flex',alignItems:'center',gap:5,flex:1,justifyContent:'center'}}>
                <span>{icons}</span><span>{c}</span>
                {selC>0&&<span style={{position:'absolute',top:-4,right:-4,background:C.amber,color:'#000',borderRadius:'50%',width:14,height:14,display:'flex',alignItems:'center',justifyContent:'center',fontSize:7,fontWeight:700}}>{selC}</span>}
              </button>;
            })}
          </div>

          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:6}}>
            {catActions.map(([id,a])=>(
              <ActionCard key={id} id={id} a={a} sel={sel.has(id)} onToggle={toggleSel}
                canAfford={co.cash-totalCost>=(a.cost>0?a.cost:0)} used={!a.rep&&usedActions.has(id)} co={co} yr={yr}/>
            ))}
          </div>
        </>}

        {subScreen==='staff'&&<>
          <div style={{fontFamily:'DM Mono',fontSize:8,color:C.d,letterSpacing:2,marginBottom:2}}>HIRE EXECUTIVES — active every quarter</div>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:6}}>
            {STAFF_POOL.map(p=>(
              <StaffCard key={p.id} person={p} hired={staff.includes(p.id)}
                onHire={hireStaff} onFire={fireStaff}
                canAfford={co.cash>=p.salary*2}/>
            ))}
          </div>
          {staff.length>0&&<div style={{background:C.s1,border:`1px solid ${C.b1}`,borderRadius:7,padding:'9px 12px'}}>
            <div style={{fontFamily:'DM Mono',fontSize:7.5,color:'#5a7a9a',letterSpacing:2,marginBottom:6}}>ACTIVE TEAM</div>
            <div style={{fontFamily:'DM Mono',fontSize:9,color:C.d}}>Salary drain: {fC(STAFF_POOL.filter(p=>staff.includes(p.id)).reduce((t,p)=>t+p.salary/4,0))}/qtr</div>
          </div>}
        </>}
      </div>

      {/* RIGHT — Strategy & controls */}
      <div className={`panel-right${activeTab==='strategy'?' active':''}`}>

        {/* Always-visible: Advisor + Forecast */}
        <AdvisorPanel advice={advisor} loading={advisorLoading} advisorHistory={advisorHistory}/>

        <div style={{background:C.s1,border:`1px solid ${C.b2}`,borderRadius:9,padding:11}}>
          <div style={{fontFamily:'DM Mono',fontSize:7.5,color:'#5a7a9a',letterSpacing:2,marginBottom:9}}>FORECAST THIS QUARTER</div>
          {[['Revenue',fC(preview?.revenue||s.revenue),C.green],['Opex',`-${fC(preview?.opex_raw||s.opex_raw)}`,C.red],['Interest',`-${fC(preview?.interest_raw||s.interest_raw)}`,C.red],['Actions',totalCost>0?`-${fC(totalCost)}`:'£0',totalCost>0?C.amber:C.d2],['Net flow',`${netChg>=0?'+':''}${fC(netChg)}`,netChg>=0?C.green:C.red]].map(([l,v,c])=>(
            <div key={l} style={{display:'flex',justifyContent:'space-between',padding:'4px 0',borderBottom:`1px solid ${C.b1}`}}>
              <span style={{fontSize:10,color:l==='Net flow'?C.t:C.d,fontWeight:l==='Net flow'?600:400}}>{l}</span>
              <span style={{fontFamily:'DM Mono',fontSize:10,color:c,fontWeight:l==='Net flow'?700:400}}>{v}</span>
            </div>
          ))}
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:5,marginTop:8}}>
            <div style={{background:C.gA,borderRadius:6,padding:'6px 8px',textAlign:'center'}}>
              <div style={{fontFamily:'DM Mono',fontSize:7.5,color:'#5a7a9a',marginBottom:2}}>NEW SUBS</div>
              <div style={{fontFamily:'DM Mono',fontSize:12,color:C.green,fontWeight:700}}>+{fN(preview?.totalNew||s.organic)}</div>
            </div>
            <div style={{background:C.rA,borderRadius:6,padding:'6px 8px',textAlign:'center'}}>
              <div style={{fontFamily:'DM Mono',fontSize:7.5,color:'#5a7a9a',marginBottom:2}}>CHURN</div>
              <div style={{fontFamily:'DM Mono',fontSize:12,color:C.red,fontWeight:700}}>-{fN(s.churnN)}</div>
            </div>
          </div>
        </div>

        {/* LIVE PLAY — only show when active */}
        {(decisionQueue.length>0||quarterPhase!=='planning')&&
          <DecisionQueuePanel
            quarterPhase={quarterPhase}
            decisionQueue={decisionQueue}
            pendingConsequences={pendingConsequences}
            boardGoodwill={boardGoodwill}
            attentionPoints={attentionPoints}
            emergencyBudget={emergencyBudget}
            marketStance={marketStance}
            executiveAssignments={executiveAssignments}
            activeArc={activeArc}
            frontTracker={frontTracker}
            crisisPressure={crisisPressure}
            tacticalWindows={tacticalWindows}
            onOpenDecision={item=>setActiveDecision(item)}
          />
        }

        <CommandCenterPanel
          selectedRegion={selectedRegion}
          selectedRival={selectedRival}
          quarterFronts={quarterFronts}
          attentionPoints={attentionPoints}
          boardGoodwill={boardGoodwill}
          emergencyBudget={emergencyBudget}
          regionalControl={regionalControl}
          crisisPressure={crisisPressure}
          tacticalWindows={tacticalWindows}
          onRegionAction={actOnRegion}
          onRivalAction={counterRival}
          onFocusRegion={region=>setSelectedRegionId(region.id)}
          onFocusRival={rival=>setSelectedRivalId(rival.id)}
          onScoutRival={scoutRival}
        />

        {/* DEVICE DIVISION */}
        {yr>=1997&&<Accordion label="DEVICE DIVISION" color={C.violet} defaultOpen={deviceProgram?.active} badge={deviceProgram?.active?`Gen ${deviceProgram.generation} · DQ ${Math.round(deviceProgram?.dq||0)}`:null} urgent={deviceProgram?.active&&(deviceProgram?.dq||0)<40}>
          <DeviceDivisionPanel deviceProgram={deviceProgram} yr={yr} co={co} onOpenRD={()=>setShowDeviceRD(true)}/>
        </Accordion>}

        {/* STRATEGY GROUP */}
        <Accordion label="STRATEGY & POSTURE" color={C.violet} defaultOpen={true}>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:5,marginBottom:8}}>
            {Object.entries(STRATEGY_POSTURES).map(([id,meta])=>(
              <button key={id} onClick={()=>{const next=calcSim({...ensureCompanyState(co),strategy:id},yr);setCo(next);setBoardTargets(generateBoardTargets(next,yr));toast_(`Posture: ${meta.label}`,C.violet);}}
                style={{background:co.strategy===id?`${C.violet}18`:C.s2,color:co.strategy===id?C.violet:C.d,border:`1px solid ${co.strategy===id?C.violet+'55':C.b1}`,borderRadius:6,padding:'7px 8px',cursor:'pointer',fontFamily:'DM Mono',fontSize:8.5,textAlign:'left'}}>
                <div style={{fontWeight:700,marginBottom:2}}>{meta.label}</div>
                <div style={{fontSize:7.5,opacity:.85,lineHeight:1.4}}>{meta.desc}</div>
              </button>
            ))}
          </div>
          <div style={{fontFamily:'DM Mono',fontSize:7,color:C.d,letterSpacing:1.5,marginBottom:5,marginTop:4}}>MARKET STANCE</div>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:5,marginBottom:8}}>
            {Object.entries(MARKET_STANCES).map(([id,meta])=>(
              <button key={id} onClick={()=>setMarketStance(id)} style={{background:marketStance===id?`${C.teal}18`:C.s2,color:marketStance===id?C.teal:C.d,border:`1px solid ${marketStance===id?C.teal+'55':C.b1}`,borderRadius:6,padding:'7px 8px',cursor:'pointer',fontFamily:'DM Mono',fontSize:8.2,textAlign:'left'}}>
                <div style={{fontWeight:700,marginBottom:2}}>{meta.label}</div>
                <div style={{fontSize:7.2,opacity:.85,lineHeight:1.4}}>{meta.desc}</div>
              </button>
            ))}
          </div>
          <div style={{fontFamily:'DM Mono',fontSize:7,color:C.d,letterSpacing:1.5,marginBottom:5,marginTop:4}}>EXECUTIVE FOCUS</div>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:5}}>
            {Object.entries(EXEC_ASSIGNMENTS).map(([id,meta])=>(
              <button key={id} onClick={()=>setExecutiveAssignments({primary:id})} style={{background:executiveAssignments.primary===id?`${C.violet}18`:C.s2,color:executiveAssignments.primary===id?C.violet:C.d,border:`1px solid ${executiveAssignments.primary===id?C.violet+'55':C.b1}`,borderRadius:6,padding:'7px 8px',cursor:'pointer',fontFamily:'DM Mono',fontSize:8.2,textAlign:'left'}}>
                <div style={{fontWeight:700,marginBottom:2}}>{meta.label}</div>
                <div style={{fontSize:7.2,opacity:.85,lineHeight:1.4}}>{meta.desc}</div>
              </button>
            ))}
          </div>
        </Accordion>

        {/* OFFER BUILDER */}
        <Accordion label="OFFER BUILDER" color={C.green} defaultOpen={false}>
          <OfferBuilderPanel offerConfig={offerConfig} onSelect={updateOfferChoice}/>
        </Accordion>

        {/* BOARD & TARGETS */}
        <Accordion label="BOARD TARGETS" color={C.amber} defaultOpen={true} badge={boardTargets.filter(t=>!t.achieved&&!t.failed).length>0?`${boardTargets.filter(t=>!t.achieved&&!t.failed).length} active`:null}>
          <BoardTargetsPanel targets={boardTargets} co={co} yr={yr}/>
          {lastQ&&<>
            <div style={{fontFamily:'DM Mono',fontSize:7,color:C.d,letterSpacing:1.5,marginTop:10,marginBottom:6}}>LAST QUARTER</div>
            {[['Revenue',fC(lastQ.revenue),C.green],['Opex',`-${fC(lastQ.opex)}`,C.red],['Actions',lastQ.invSpend>0?`-${fC(lastQ.invSpend)}`:'—',lastQ.invSpend>0?C.amber:C.d2],['Interest',`-${fC(lastQ.interest)}`,C.red],['Net',`${lastQ.netF>=0?'+':''}${fC(lastQ.netF)}`,lastQ.netF>=0?C.green:C.red]].map(([l,v,c])=>(
              <div key={l} style={{display:'flex',justifyContent:'space-between',padding:'3.5px 0',borderBottom:`1px solid ${C.b1}`}}>
                <span style={{fontSize:9.5,color:l==='Net'?C.t:C.d,fontWeight:l==='Net'?600:400}}>{l}</span>
                <span style={{fontFamily:'DM Mono',fontSize:9.5,color:c,fontWeight:l==='Net'?700:400}}>{v}</span>
              </div>
            ))}
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:5,marginTop:7}}>
              <div style={{background:C.gA,borderRadius:5,padding:'5px 6px',textAlign:'center'}}>
                <div style={{fontFamily:'DM Mono',fontSize:7.5,color:'#5a7a9a',marginBottom:2}}>JOINED</div>
                <div style={{fontFamily:'DM Mono',fontSize:11,color:C.green,fontWeight:700}}>+{fN(lastQ.newSubs)}</div>
              </div>
              <div style={{background:C.rA,borderRadius:5,padding:'5px 6px',textAlign:'center'}}>
                <div style={{fontFamily:'DM Mono',fontSize:7.5,color:'#5a7a9a',marginBottom:2}}>CHURNED</div>
                <div style={{fontFamily:'DM Mono',fontSize:11,color:C.red,fontWeight:700}}>-{fN(lastQ.lost)}</div>
              </div>
            </div>
          </>}
        </Accordion>

        {/* BIG BETS & MOMENTUM */}
        <Accordion label="BIG BETS & MOMENTUM" color={C.violet} defaultOpen={false} badge={activeArc?.id?BIG_BET_LIBRARY[activeArc.id]?.label:null}>
          <BigBetPanel activeArc={activeArc} arcMilestones={arcMilestones} yr={yr} marketMomentum={marketMomentum} boardConfidence={boardConfidence} mediaHeat={mediaHeat} responseStreak={responseStreak}/>
        </Accordion>

        {/* WAR ROOM */}
        <Accordion label="WAR ROOM" color={C.red} defaultOpen={false} badge={`AP ${attentionPoints}`} urgent={attentionPoints>0&&(quarterPhase==='live_scenario'||quarterFronts.length>0)}>
          <WarRoomPanel
            boardGoodwill={boardGoodwill}
            attentionPoints={attentionPoints}
            emergencyBudget={emergencyBudget}
            onPulse={applyWarRoomPulse}
            onInterrupt={triggerManualInterrupt}
            onBoost={spendGoodwillBoost}
          />
          {quarterFronts.length>0&&<>
            <div style={{fontFamily:'DM Mono',fontSize:7,color:C.d,letterSpacing:1.5,marginTop:10,marginBottom:5}}>ACTIVE FRONTS</div>
            {quarterFronts.map((front,i)=><div key={front.id} style={{padding:'5px 0',borderBottom:i<quarterFronts.length-1?`1px solid ${C.b1}`:'none'}}>
              <div style={{display:'flex',justifyContent:'space-between',marginBottom:2}}>
                <span style={{fontSize:10,color:front.col,fontWeight:700}}>{front.label}</span>
                <span style={{fontFamily:'DM Mono',fontSize:7.5,color:C.d}}>LIVE</span>
              </div>
              <div style={{fontSize:8.5,color:C.d}}>{front.detail}</div>
            </div>)}
          </>}
        </Accordion>

        {/* REGIONS */}
        <Accordion label="REGION BATTLE BOARD" color={C.sky} defaultOpen={false} badge={regions.filter(r=>r.level==='HOT').length>0?`${regions.filter(r=>r.level==='HOT').length} HOT`:null} urgent={regions.some(r=>r.level==='HOT')}>
          <RegionPressurePanel regions={regions} selectedRegionId={selectedRegionId} attentionPoints={attentionPoints} onAct={actOnRegion} onSelectRegion={region=>setSelectedRegionId(region.id)}/>
        </Accordion>

        {/* RIVALS */}
        <Accordion label="RIVAL INTELLIGENCE" color={C.pink} defaultOpen={false} badge={rivals.length}>
          <RivalHeatPanel rivals={rivals} rivalFeuds={rivalFeuds} intel={intel} selectedRivalId={selectedRivalId} onScout={scoutRival} onSelectRival={rival=>setSelectedRivalId(rival.id)} onRivalAction={counterRival}/>
          {compFeed.length>0&&<>
            <div style={{fontFamily:'DM Mono',fontSize:7,color:C.d,letterSpacing:1.5,marginTop:10,marginBottom:5}}>COMPETITOR FEED</div>
            <CompFeed items={compFeed}/>
          </>}
        </Accordion>

        {/* FEEDBACK */}
        {instantFeedbackQueue.length>0&&
          <Accordion label="LIVE FEEDBACK" color={C.teal} defaultOpen={false} badge={instantFeedbackQueue.length}>
            <FeedbackQueuePanel items={instantFeedbackQueue}/>
          </Accordion>
        }

        <div style={{flex:1}}/>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',fontFamily:'DM Mono',fontSize:9,color:C.d,letterSpacing:1,marginBottom:2}}>
          <span>SCORE <span style={{color:C.amber,fontWeight:700}}>{score.toLocaleString()}</span></span>
          <span style={{color:C.d2}}>£{stockPrice.toFixed(2)} <span style={{fontSize:7,color:C.d2}}>SHARE</span></span>
        </div>
        <button onClick={quarterPhase==='planning'?endQuarterInteractive:quarterPhase==='response'&&turnDraft?()=>finalizeQuarterDraft(turnDraft):()=>setActiveDecision(activeDecision||decisionQueue[0]||null)} style={{width:'100%',background:`linear-gradient(135deg,${C.teal},${C.sky})`,color:'#000',border:'none',borderRadius:9,padding:'15px 0',fontSize:13,fontWeight:700,cursor:'pointer',fontFamily:'DM Mono',letterSpacing:2.5,boxShadow:`0 0 28px ${C.teal}45`,transition:'transform .12s,box-shadow .12s'}}
          onMouseEnter={e=>{e.currentTarget.style.transform='translateY(-2px)';e.currentTarget.style.boxShadow=`0 6px 44px ${C.teal}70`;}}
          onMouseLeave={e=>{e.currentTarget.style.transform='none';e.currentTarget.style.boxShadow=`0 0 28px ${C.teal}45`;}}>
          {quarterPhase==='planning'?'END QUARTER →':quarterPhase==='response'?'LOCK RESULTS →':'OPEN LIVE DECISION →'}
        </button>
        <div style={{fontFamily:'DM Mono',fontSize:8,color:'#4a6888',textAlign:'center',letterSpacing:1}}>{yr} Q{q} | {fC(co.cash)} cash | AP {attentionPoints} | {fC(emergencyBudget)} emergency</div>
      </div>
    </div>{/* end game-body */}

    {/* Tab bar — visible on tablet/mobile only via CSS */}
    <div className="tab-bar">
      {[
        {id:'company', icon:'📊', label:'COMPANY'},
        {id:'actions', icon:'⚡', label:'ACTIONS'},
        {id:'strategy',icon:'🎯', label:'STRATEGY'},
      ].map(tab=>(
        <button key={tab.id} className={`tab-btn${activeTab===tab.id?' active':''}`} onClick={()=>setActiveTab(tab.id)}>
          <span className="tab-icon">{tab.icon}</span>
          <span>{tab.label}</span>
          <span className="tab-dot"/>
        </button>
      ))}
    </div>
  </div>;
}
