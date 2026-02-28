import { useState, useEffect, useRef } from "react";

// ─── CONSTANTS ────────────────────────────────────────────────────────────────
const DEFAULT_PUPILS = [
  "Radin","Marley","Rocco","Liana","Leah","Joey","Michael","Mehmet","Libby",
  "Mark","Jessica","Leo","Emeli","Muhannad","Jay","Olivia","Abbie","Erin",
  "Jayden","Harper","Ryan","Zayan","Mia","Cila","Minneigh","Aurora","Aizah","Brielle"
];

const DEFAULT_JOBS = [
  { id:"ipad",        label:"iPad Collection",    slots:4, icon:"📱", color:"yellow", locks:[] },
  { id:"door",        label:"Door Holder",         slots:2, icon:"🚪", color:"green",  locks:[] },
  { id:"tidy",        label:"Tidy Up Team",        slots:2, icon:"🧹", color:"red",    locks:[] },
  { id:"lunchbox",    label:"Lunchbox Monitor",    slots:3, icon:"🍱", color:"blue",   locks:[] },
  { id:"resource",    label:"Resource Monitor",    slots:2, icon:"📦", color:"purple", locks:[] },
  { id:"line",        label:"Line Leader",         slots:1, icon:"🚶", color:"orange", locks:[] },
  { id:"whiteboard",  label:"Whiteboard Monitor",  slots:2, icon:"✏️", color:"teal",  locks:[] },
  { id:"lunch_order", label:"Lunch Order Monitor", slots:1, icon:"📋", color:"lime",   locks:[] },
];

const SEED_HISTORY = [
  {pupil:"Radin",job:"ipad",date:"19/01"},{pupil:"Rocco",job:"ipad",date:"19/01"},{pupil:"Liana",job:"ipad",date:"19/01"},
  {pupil:"Leo",job:"ipad",date:"19/01"},{pupil:"Michael",job:"ipad",date:"12/01"},{pupil:"Jessica",job:"ipad",date:"12/01"},
  {pupil:"Jayden",job:"ipad",date:"12/01"},{pupil:"Aurora",job:"ipad",date:"12/01"},{pupil:"Emeli",job:"ipad",date:"28/01"},
  {pupil:"Marley",job:"ipad",date:"28/01"},{pupil:"Olivia",job:"ipad",date:"28/01"},{pupil:"Ryan",job:"ipad",date:"28/01"},
  {pupil:"Joey",job:"ipad",date:"02/02"},{pupil:"Libby",job:"ipad",date:"02/02"},{pupil:"Mia",job:"ipad",date:"02/02"},
  {pupil:"Minneigh",job:"ipad",date:"02/02"},{pupil:"Harper",job:"ipad",date:"09/02"},
  {pupil:"Radin",job:"door",date:"02/02"},{pupil:"Liana",job:"door",date:"28/01"},{pupil:"Michael",job:"door",date:"19/01"},
  {pupil:"Jessica",job:"door",date:"02/02"},{pupil:"Harper",job:"door",date:"12/01"},{pupil:"Aurora",job:"door",date:"28/01"},
  {pupil:"Aizah",job:"door",date:"19/01"},{pupil:"Cila",job:"door",date:"12/01"},
  {pupil:"Emeli",job:"tidy",date:"12/01"},{pupil:"Abbie",job:"tidy",date:"19/01"},{pupil:"Mia",job:"tidy",date:"19/01"},
  {pupil:"Minneigh",job:"tidy",date:"12/01"},
  {pupil:"Rocco",job:"lunchbox",date:"02/02"},{pupil:"Michael",job:"lunchbox",date:"28/01"},{pupil:"Jessica",job:"lunchbox",date:"19/01"},
  {pupil:"Leo",job:"lunchbox",date:"12/01"},{pupil:"Jayden",job:"lunchbox",date:"28/01"},{pupil:"Mark",job:"lunchbox",date:"02/02"},
  {pupil:"Muhannad",job:"lunchbox",date:"19/01"},{pupil:"Jay",job:"lunchbox",date:"19/01"},{pupil:"Abbie",job:"lunchbox",date:"02/02"},
  {pupil:"Ryan",job:"lunchbox",date:"12/01"},{pupil:"Zayan",job:"lunchbox",date:"12/01"},{pupil:"Mia",job:"lunchbox",date:"28/01"},
  {pupil:"Radin",job:"resource",date:"12/01"},{pupil:"Libby",job:"resource",date:"28/01"},{pupil:"Leo",job:"resource",date:"02/02"},
  {pupil:"Emeli",job:"resource",date:"19/01"},{pupil:"Olivia",job:"resource",date:"19/01"},{pupil:"Harper",job:"resource",date:"02/02"},
  {pupil:"Minneigh",job:"resource",date:"28/01"},{pupil:"Erin",job:"resource",date:"12/01"},
  {pupil:"Joey",job:"line",date:"28/01"},{pupil:"Mark",job:"line",date:"19/01"},{pupil:"Jay",job:"line",date:"12/01"},
  {pupil:"Zayan",job:"line",date:"02/02"},
  {pupil:"Marley",job:"whiteboard",date:"02/02"},{pupil:"Liana",job:"whiteboard",date:"02/02"},{pupil:"Mehmet",job:"whiteboard",date:"12/01"},
  {pupil:"Libby",job:"whiteboard",date:"12/01"},{pupil:"Leo",job:"whiteboard",date:"28/01"},{pupil:"Abbie",job:"whiteboard",date:"28/01"},
  {pupil:"Erin",job:"whiteboard",date:"19/01"},{pupil:"Zayan",job:"whiteboard",date:"19/01"},
  {pupil:"Joey",job:"lunch_order",date:"12/01"},{pupil:"Mark",job:"lunch_order",date:"28/01"},{pupil:"Erin",job:"lunch_order",date:"02/02"},
  {pupil:"Harper",job:"lunch_order",date:"19/01"},
];

const JOB_PALETTE = {
  yellow:{ bg:"#fff8ec", border:"#f5c842", pill:"#d4a800", text:"#7a5c00" },
  green: { bg:"#f0fdf4", border:"#86efac", pill:"#16a34a", text:"#14532d" },
  red:   { bg:"#fef2f2", border:"#fca5a5", pill:"#dc2626", text:"#7f1d1d" },
  blue:  { bg:"#f0f9ff", border:"#7dd3fc", pill:"#0284c7", text:"#0c4a6e" },
  purple:{ bg:"#fdf4ff", border:"#d8b4fe", pill:"#9333ea", text:"#4a044e" },
  orange:{ bg:"#fff7ed", border:"#fdba74", pill:"#ea580c", text:"#7c2d12" },
  teal:  { bg:"#f0fdfa", border:"#5eead4", pill:"#0d9488", text:"#134e4a" },
  lime:  { bg:"#f7fee7", border:"#bef264", pill:"#65a30d", text:"#365314" },
  pink:  { bg:"#fdf2f8", border:"#f0abfc", pill:"#c026d3", text:"#4a044e" },
  slate: { bg:"#f8fafc", border:"#94a3b8", pill:"#475569", text:"#0f172a" },
};
const COLOR_OPTIONS = Object.keys(JOB_PALETTE);

const THEMES = {
  warm:  { name:"Warm",    bg:"#faf8f5", header:"#1c1917", accent:"#f5c842", accentText:"#1c1917", navText:"#57534e", pattern:"radial-gradient(circle,#e7e5e4 1px,transparent 1px)", patternSize:"28px 28px", card:"#fff", border:"#e7e5e4", mutedText:"#a8a29e" },
  ocean: { name:"Ocean",   bg:"#f0f7ff", header:"#0c2340", accent:"#0ea5e9", accentText:"#fff",    navText:"#7ab3d4", pattern:"radial-gradient(circle,#bfdbfe 1px,transparent 1px)", patternSize:"28px 28px", card:"#fff", border:"#bfdbfe", mutedText:"#64a0c8" },
  purple:{ name:"Purple",  bg:"#faf5ff", header:"#2e1065", accent:"#a855f7", accentText:"#fff",    navText:"#9f7aba", pattern:"radial-gradient(circle,#e9d5ff 1px,transparent 1px)", patternSize:"28px 28px", card:"#fff", border:"#e9d5ff", mutedText:"#a78bca" },
  hc:    { name:"Hi-Con",  bg:"#000",    header:"#111",    accent:"#facc15", accentText:"#000",    navText:"#ccc",    pattern:"none", patternSize:"", card:"#1a1a1a", border:"#444", mutedText:"#aaa" },
};

const DAYS = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];

const LS = { history:"p4a_history_v4", rota:"p4a_rota_v4", jobs:"p4a_jobs_v4", theme:"p4a_theme_v4", absent:"p4a_absent_v4", rotaDay:"p4a_rotaday_v4" };

// ─── STORAGE ──────────────────────────────────────────────────────────────────
function lsGet(key, fb) { try { const v=localStorage.getItem(key); return v!==null?JSON.parse(v):fb; } catch { return fb; } }
function lsSet(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch {} }

// ─── HELPERS ──────────────────────────────────────────────────────────────────
function todayStr() { const d=new Date(); return String(d.getDate()).padStart(2,"0")+"/"+String(d.getMonth()+1).padStart(2,"0"); }
function getWeekLabel() {
  const d=new Date(), mon=new Date(d); mon.setDate(d.getDate()-((d.getDay()+6)%7));
  const fri=new Date(mon); fri.setDate(mon.getDate()+4);
  const fmt=x=>x.getDate()+" "+x.toLocaleString("en-GB",{month:"short"});
  return "w/c "+fmt(mon)+" – "+fri.getDate()+" "+fri.toLocaleString("en-GB",{month:"short"});
}
function dateToNum(s) { if(!s)return 0; const [d,m]=s.split("/").map(Number); return m*100+d; }
function getCounts(hist,jobs,pupils) {
  const c={}; pupils.forEach(p=>{c[p]={};jobs.forEach(j=>{c[p][j.id]=0;});});
  hist.forEach(({pupil,job})=>{if(c[pupil]&&c[pupil][job]!==undefined)c[pupil][job]++;});
  return c;
}
function getLastDone(hist,jobs,pupils) {
  const l={}; pupils.forEach(p=>{l[p]={};jobs.forEach(j=>{l[p][j.id]=0;});});
  hist.forEach(({pupil,job,date})=>{if(l[pupil]&&l[pupil][job]!==undefined){const n=dateToNum(date);if(n>l[pupil][job])l[pupil][job]=n;}});
  return l;
}
function isOverdue(rotaDay, rota) {
  if(rotaDay===-1) return false;
  const today=new Date(), todayDay=today.getDay();
  const mon=new Date(today); mon.setDate(today.getDate()-((today.getDay()+6)%7));
  const targetDate=new Date(mon); targetDate.setDate(mon.getDate()+((rotaDay+6)%7));
  if(today<targetDate) return false;
  if(!rota) return true;
  const [rd,rm]=rota.date.split("/").map(Number);
  const rotaDate=new Date(today.getFullYear(),rm-1,rd);
  return rotaDate<targetDate;
}

// ─── MODAL ────────────────────────────────────────────────────────────────────
function Modal({onClose,children,t,wide}) {
  return (
    <div onClick={onClose} style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.55)",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center",padding:"20px"}}>
      <div onClick={e=>e.stopPropagation()} style={{background:t.card,borderRadius:"20px",padding:"32px",maxWidth:wide?"720px":"540px",width:"100%",maxHeight:"85vh",overflowY:"auto",boxShadow:"0 24px 60px rgba(0,0,0,0.3)"}}>
        {children}
      </div>
    </div>
  );
}

// ─── PUPIL STATS MODAL ────────────────────────────────────────────────────────
function PupilStatsModal({pupil,history,jobs,onClose,t}) {
  const myHistory=[...history].filter(e=>e.pupil===pupil).reverse();
  const counts={}; jobs.forEach(j=>counts[j.id]=0);
  myHistory.forEach(e=>{if(counts[e.job]!==undefined)counts[e.job]++;});
  const maxCount=Math.max(1,...Object.values(counts));
  const lastDone={}; jobs.forEach(j=>lastDone[j.id]=null);
  myHistory.forEach(e=>{if(lastDone[e.job]===null)lastDone[e.job]=e.date;});
  return (
    <Modal onClose={onClose} t={t} wide>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"24px"}}>
        <div>
          <h2 style={{fontSize:"26px",fontWeight:"900",color:t.header,marginBottom:"2px"}}>{pupil}</h2>
          <p style={{fontSize:"14px",color:t.mutedText}}>{myHistory.length} total assignments</p>
        </div>
        <button onClick={onClose} style={{background:"transparent",border:"none",fontSize:"24px",cursor:"pointer",color:t.mutedText}}>✕</button>
      </div>
      <div style={{display:"flex",flexDirection:"column",gap:"10px",marginBottom:"24px"}}>
        {jobs.map(j=>{
          const c=JOB_PALETTE[j.color]||JOB_PALETTE.blue;
          const n=counts[j.id]; const pct=Math.round((n/maxCount)*100);
          return (
            <div key={j.id}>
              <div style={{display:"flex",alignItems:"center",gap:"10px",marginBottom:"4px"}}>
                <span style={{fontSize:"18px",width:"28px"}}>{j.icon}</span>
                <span style={{flex:1,fontSize:"14px",fontWeight:"600",color:t.header}}>{j.label}</span>
                <span style={{fontSize:"13px",fontWeight:"700",color:c.text}}>{n}x</span>
                <span style={{fontSize:"12px",color:t.mutedText,minWidth:"60px",textAlign:"right"}}>{lastDone[j.id]?"Last: "+lastDone[j.id]:"Never"}</span>
              </div>
              <div style={{height:"8px",background:t.border,borderRadius:"4px",overflow:"hidden"}}>
                <div style={{height:"100%",width:pct+"%",background:c.pill,borderRadius:"4px",transition:"width 0.5s ease"}} />
              </div>
            </div>
          );
        })}
      </div>
      {myHistory.length>0&&(
        <div>
          <h3 style={{fontSize:"14px",fontWeight:"700",color:t.mutedText,textTransform:"uppercase",letterSpacing:"0.08em",marginBottom:"10px"}}>Recent history</h3>
          <div style={{display:"flex",flexDirection:"column",gap:"6px",maxHeight:"200px",overflowY:"auto"}}>
            {myHistory.map((e,i)=>{
              const job=jobs.find(j=>j.id===e.job);
              const c=JOB_PALETTE[job?.color]||JOB_PALETTE.blue;
              return (
                <div key={i} style={{display:"flex",alignItems:"center",gap:"10px",padding:"8px 12px",background:c.bg,border:"1px solid "+c.border,borderRadius:"10px"}}>
                  <span style={{fontSize:"16px"}}>{job?.icon}</span>
                  <span style={{flex:1,fontSize:"14px",fontWeight:"600",color:c.text}}>{job?.label}</span>
                  <span style={{fontSize:"12px",color:t.mutedText}}>{e.date}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </Modal>
  );
}

// ─── ATTENDANCE MODAL ─────────────────────────────────────────────────────────
function AttendanceModal({pupils,absent,setAbsent,onClose,t}) {
  return (
    <Modal onClose={onClose} t={t}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"16px"}}>
        <h2 style={{fontSize:"22px",fontWeight:"800",color:t.header}}>✅ Attendance</h2>
        <button onClick={onClose} style={{background:"transparent",border:"none",fontSize:"22px",cursor:"pointer",color:t.mutedText}}>✕</button>
      </div>
      <p style={{fontSize:"14px",color:t.mutedText,marginBottom:"16px"}}>Tap a pupil to mark them <b>absent</b> — they won't be assigned a job.</p>
      <div style={{display:"flex",flexWrap:"wrap",gap:"8px"}}>
        {pupils.map(p=>{
          const isAbsent=absent.includes(p);
          return <button key={p} onClick={()=>setAbsent(prev=>isAbsent?prev.filter(x=>x!==p):[...prev,p])} style={{padding:"10px 18px",borderRadius:"30px",border:"2px solid "+(isAbsent?"#ef4444":t.border),background:isAbsent?"#fef2f2":t.bg,color:isAbsent?"#dc2626":t.header,fontWeight:"700",fontSize:"15px",cursor:"pointer",textDecoration:isAbsent?"line-through":"none",transition:"all 0.15s"}}>{p}</button>;
        })}
      </div>
      <div style={{marginTop:"16px",fontSize:"13px",color:t.mutedText}}>{absent.length===0?"All pupils present.":(<><b style={{color:"#dc2626"}}>{absent.length} absent:</b> {absent.join(", ")}</>)}</div>
      <button onClick={onClose} style={{marginTop:"20px",width:"100%",padding:"12px",background:t.accent,color:t.accentText,border:"none",borderRadius:"10px",fontWeight:"700",fontSize:"15px",cursor:"pointer"}}>Done</button>
    </Modal>
  );
}

// ─── MANAGE JOBS MODAL ────────────────────────────────────────────────────────
function ManageJobsModal({jobs,setJobs,pupils,onClose,t}) {
  const [newJob,setNewJob]=useState({label:"",slots:1,icon:"⭐",color:"blue"});
  const [err,setErr]=useState("");
  const [lockModal,setLockModal]=useState(null);

  function addJob() {
    if(!newJob.label.trim()){setErr("Please enter a job name.");return;}
    const j={...newJob,id:"job_"+Date.now(),label:newJob.label.trim(),locks:[]};
    const u=[...jobs,j]; setJobs(u); lsSet(LS.jobs,u);
    setNewJob({label:"",slots:1,icon:"⭐",color:"blue"}); setErr("");
  }
  function removeJob(id){const u=jobs.filter(j=>j.id!==id);setJobs(u);lsSet(LS.jobs,u);}
  function toggleLock(jobId,pupil){
    const u=jobs.map(j=>j.id===jobId?{...j,locks:j.locks.includes(pupil)?j.locks.filter(p=>p!==pupil):[...j.locks,pupil]}:j);
    setJobs(u);lsSet(LS.jobs,u);
  }

  return (
    <Modal onClose={onClose} t={t} wide>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"20px"}}>
        <h2 style={{fontSize:"22px",fontWeight:"800",color:t.header}}>⚙️ Manage Jobs</h2>
        <button onClick={onClose} style={{background:"transparent",border:"none",fontSize:"22px",cursor:"pointer",color:t.mutedText}}>✕</button>
      </div>
      {lockModal&&(
        <div style={{marginBottom:"20px",padding:"16px",background:t.bg,border:"2px solid "+t.border,borderRadius:"12px"}}>
          <div style={{display:"flex",justifyContent:"space-between",marginBottom:"10px"}}>
            <span style={{fontWeight:"700",color:t.header}}>🔒 Lock pupils to: {jobs.find(j=>j.id===lockModal)?.label}</span>
            <button onClick={()=>setLockModal(null)} style={{background:"transparent",border:"none",cursor:"pointer",color:t.mutedText,fontSize:"18px"}}>✕</button>
          </div>
          <div style={{display:"flex",flexWrap:"wrap",gap:"6px"}}>
            {pupils.map(p=>{
              const job=jobs.find(j=>j.id===lockModal);
              const locked=job?.locks.includes(p);
              return <button key={p} onClick={()=>toggleLock(lockModal,p)} style={{padding:"7px 14px",borderRadius:"20px",border:"2px solid "+(locked?"#f5c842":t.border),background:locked?"#fff8ec":t.card,color:locked?"#7a5c00":t.header,fontWeight:"700",fontSize:"13px",cursor:"pointer"}}>{locked?"🔒 ":""}{p}</button>;
            })}
          </div>
        </div>
      )}
      <div style={{display:"flex",flexDirection:"column",gap:"8px",marginBottom:"24px"}}>
        {jobs.map(j=>{
          const c=JOB_PALETTE[j.color]||JOB_PALETTE.blue;
          return (
            <div key={j.id} style={{display:"flex",alignItems:"center",gap:"10px",padding:"12px 14px",background:c.bg,border:"1.5px solid "+c.border,borderRadius:"12px"}}>
              <span style={{fontSize:"20px"}}>{j.icon}</span>
              <span style={{flex:1,fontWeight:"700",fontSize:"15px",color:c.text}}>{j.label}</span>
              {j.locks.length>0&&<span style={{fontSize:"11px",color:"#7a5c00",background:"#fff8ec",border:"1px solid #f5c842",borderRadius:"8px",padding:"2px 8px"}}>🔒 {j.locks.length} locked</span>}
              <span style={{fontSize:"13px",color:t.mutedText}}>{j.slots} slot{j.slots!==1?"s":""}</span>
              <button onClick={()=>setLockModal(lockModal===j.id?null:j.id)} style={{background:"#fff8ec",border:"1px solid #f5c842",color:"#7a5c00",borderRadius:"8px",padding:"5px 10px",fontSize:"12px",fontWeight:"700",cursor:"pointer"}}>🔒 Locks</button>
              <button onClick={()=>removeJob(j.id)} style={{background:"#fef2f2",border:"1px solid #fca5a5",color:"#dc2626",borderRadius:"8px",padding:"5px 10px",fontSize:"12px",fontWeight:"700",cursor:"pointer"}}>Remove</button>
            </div>
          );
        })}
      </div>
      <div style={{borderTop:"2px solid "+t.border,paddingTop:"20px"}}>
        <h3 style={{fontSize:"16px",fontWeight:"700",color:t.header,marginBottom:"14px"}}>Add a new job</h3>
        <div style={{display:"flex",flexDirection:"column",gap:"10px"}}>
          <input style={{padding:"10px 14px",borderRadius:"8px",border:"1.5px solid "+t.border,background:t.bg,color:t.header,fontSize:"15px"}} placeholder="Job name" value={newJob.label} onChange={e=>setNewJob(p=>({...p,label:e.target.value}))} />
          <div style={{display:"flex",gap:"10px"}}>
            <input style={{padding:"10px 14px",borderRadius:"8px",border:"1.5px solid "+t.border,background:t.bg,color:t.header,fontSize:"15px",width:"80px"}} type="number" min="1" max="10" value={newJob.slots} onChange={e=>setNewJob(p=>({...p,slots:Math.max(1,parseInt(e.target.value)||1)}))} />
            <input style={{padding:"10px 14px",borderRadius:"8px",border:"1.5px solid "+t.border,background:t.bg,color:t.header,fontSize:"15px",width:"90px"}} placeholder="Icon" value={newJob.icon} onChange={e=>setNewJob(p=>({...p,icon:e.target.value}))} />
            <select style={{flex:1,padding:"10px 14px",borderRadius:"8px",border:"1.5px solid "+t.border,background:t.bg,color:t.header,fontSize:"15px"}} value={newJob.color} onChange={e=>setNewJob(p=>({...p,color:e.target.value}))}>
              {COLOR_OPTIONS.map(c=><option key={c} value={c}>{c.charAt(0).toUpperCase()+c.slice(1)}</option>)}
            </select>
          </div>
          {err&&<p style={{color:"#dc2626",fontSize:"13px"}}>{err}</p>}
          <button onClick={addJob} style={{padding:"12px",background:t.accent,color:t.accentText,border:"none",borderRadius:"10px",fontWeight:"700",fontSize:"15px",cursor:"pointer"}}>+ Add Job</button>
        </div>
      </div>
    </Modal>
  );
}

// ─── HISTORY TAB ──────────────────────────────────────────────────────────────
function HistoryTab({history,jobs,pupils,onResetSeed,onResetBlank,t,onPupilClick}) {
  const [mode,setMode]=useState("week");
  const [confirm,setConfirm]=useState(null);
  const byDate={}; [...history].reverse().forEach(e=>{if(!byDate[e.date])byDate[e.date]=[];byDate[e.date].push(e);});
  const byPupil={}; pupils.forEach(p=>byPupil[p]=[]); [...history].reverse().forEach(e=>{if(byPupil[e.pupil])byPupil[e.pupil].push(e);});
  const btnBase={border:"none",borderRadius:"10px",fontWeight:"700",fontSize:"14px",cursor:"pointer",padding:"10px 20px"};
  function doConfirm(){if(confirm==="seed")onResetSeed();if(confirm==="blank")onResetBlank();setConfirm(null);}
  return (
    <div>
      {confirm&&(
        <div style={{marginBottom:"20px",padding:"16px 20px",borderRadius:"12px",background:confirm==="blank"?"#fef2f2":"#fff7ed",border:"2px solid "+(confirm==="blank"?"#fca5a5":"#fdba74"),display:"flex",alignItems:"center",gap:"14px",flexWrap:"wrap"}}>
          <span style={{flex:1,fontSize:"15px",fontWeight:"600",color:confirm==="blank"?"#7f1d1d":"#9a3412"}}>{confirm==="blank"?"⚠️ Wipe ALL history and rota? Cannot be undone.":"⚠️ Reset to original spreadsheet data? Cannot be undone."}</span>
          <button onClick={doConfirm} style={{...btnBase,background:confirm==="blank"?"#dc2626":"#f97316",color:"#fff"}}>{confirm==="blank"?"Yes, wipe":"Yes, reset"}</button>
          <button onClick={()=>setConfirm(null)} style={{...btnBase,background:"transparent",color:t.mutedText,border:"1.5px solid "+t.border}}>Cancel</button>
        </div>
      )}
      <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",marginBottom:"24px",flexWrap:"wrap",gap:"12px"}}>
        <div>
          <h1 style={{fontSize:"38px",fontWeight:"900",color:t.header,marginBottom:"6px"}}>History</h1>
          <p style={{fontSize:"15px",color:t.mutedText}}>{history.length} assignments logged</p>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:"10px",flexWrap:"wrap"}}>
          <div style={{display:"flex",background:t.bg,borderRadius:"10px",padding:"3px",gap:"2px",border:"1px solid "+t.border}}>
            {[{id:"week",label:"By Week"},{id:"pupil",label:"By Pupil"}].map(({id,label})=>(
              <button key={id} onClick={()=>setMode(id)} style={{padding:"8px 18px",borderRadius:"8px",border:"none",cursor:"pointer",fontSize:"14px",fontWeight:"700",background:mode===id?t.accent:"transparent",color:mode===id?t.accentText:t.mutedText,transition:"all 0.15s"}}>{label}</button>
            ))}
          </div>
          <button onClick={()=>setConfirm("seed")} style={{...btnBase,background:"transparent",color:"#dc2626",border:"1.5px solid #fecaca"}}>Reset to original</button>
          <button onClick={()=>setConfirm("blank")} style={{...btnBase,background:"#dc2626",color:"#fff"}}>🗑 Full reset</button>
        </div>
      </div>
      {mode==="week"&&(
        <div>
          {Object.keys(byDate).length===0&&<div style={{textAlign:"center",padding:"60px",color:t.mutedText,fontSize:"16px"}}>No history yet.</div>}
          {Object.keys(byDate).map(date=>(
            <div key={date} style={{marginBottom:"28px"}}>
              <div style={{display:"flex",alignItems:"center",gap:"12px",marginBottom:"14px"}}>
                <span style={{fontSize:"13px",fontWeight:"700",letterSpacing:"0.08em",textTransform:"uppercase",color:t.mutedText,background:t.bg,padding:"6px 14px",borderRadius:"8px",border:"1px solid "+t.border,whiteSpace:"nowrap"}}>{date}</span>
                <span style={{flex:1,height:"1px",background:t.border}} />
              </div>
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(210px,1fr))",gap:"10px"}}>
                {byDate[date].map((e,i)=>{
                  const job=jobs.find(j=>j.id===e.job); const c=JOB_PALETTE[job?.color]||JOB_PALETTE.blue;
                  return (
                    <div key={i} style={{background:c.bg,border:"1.5px solid "+c.border,borderRadius:"14px",padding:"14px 16px",display:"flex",alignItems:"center",gap:"12px"}}>
                      <span style={{fontSize:"26px",lineHeight:1,background:"#fff",borderRadius:"10px",padding:"8px",flexShrink:0}}>{job?.icon||"?"}</span>
                      <div>
                        <div onClick={()=>onPupilClick(e.pupil)} style={{fontSize:"16px",fontWeight:"800",color:"#1c1917",marginBottom:"2px",cursor:"pointer",textDecoration:"underline dotted"}}>{e.pupil}</div>
                        <div style={{fontSize:"12px",color:c.text,fontWeight:"600"}}>{job?.label||e.job}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
      {mode==="pupil"&&(
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(270px,1fr))",gap:"14px"}}>
          {pupils.map(p=>{
            const entries=byPupil[p];
            return (
              <div key={p} style={{background:t.card,border:"1.5px solid "+t.border,borderRadius:"16px",overflow:"hidden"}}>
                <div style={{padding:"14px 18px",borderBottom:"1.5px solid "+t.border,display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                  <span onClick={()=>onPupilClick(p)} style={{fontSize:"18px",fontWeight:"800",color:t.header,cursor:"pointer",textDecoration:"underline dotted"}}>{p}</span>
                  <span style={{fontSize:"12px",fontWeight:"700",background:t.bg,color:t.mutedText,padding:"3px 10px",borderRadius:"20px"}}>{entries.length} jobs</span>
                </div>
                {entries.length===0?<div style={{padding:"16px 18px",fontSize:"13px",color:t.mutedText,fontStyle:"italic"}}>No assignments yet</div>
                :<div style={{padding:"10px 12px",display:"flex",flexDirection:"column",gap:"6px"}}>
                  {entries.slice(0,5).map((e,i)=>{
                    const job=jobs.find(j=>j.id===e.job); const c=JOB_PALETTE[job?.color]||JOB_PALETTE.blue;
                    return <div key={i} style={{display:"flex",alignItems:"center",gap:"10px",padding:"9px 12px",background:c.bg,border:"1px solid "+c.border,borderRadius:"10px"}}><span style={{fontSize:"18px"}}>{job?.icon||"?"}</span><div style={{flex:1,fontSize:"14px",fontWeight:"600",color:c.text}}>{job?.label||e.job}</div><span style={{fontSize:"12px",color:t.mutedText}}>{e.date}</span></div>;
                  })}
                  {entries.length>5&&<button onClick={()=>onPupilClick(p)} style={{padding:"6px",background:"transparent",border:"none",color:t.mutedText,fontSize:"13px",cursor:"pointer",textAlign:"left"}}>+{entries.length-5} more — view full stats</button>}
                </div>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [history,  setHistory]  = useState(()=>lsGet(LS.history,  SEED_HISTORY));
  const [rota,     setRota]     = useState(()=>lsGet(LS.rota,     null));
  const [jobs,     setJobs]     = useState(()=>lsGet(LS.jobs,     DEFAULT_JOBS));
  const [themeName,setThemeName]= useState(()=>lsGet(LS.theme,    "warm"));
  const [absent,   setAbsent]   = useState(()=>lsGet(LS.absent,   []));
  const [rotaDay,  setRotaDay]  = useState(()=>lsGet(LS.rotaDay,  1));
  const [view,     setView]     = useState("week");
  const [flash,    setFlash]    = useState(null);
  const [animKey,  setAnimKey]  = useState(0);
  const [modal,    setModal]    = useState(null);
  const [statsPupil,setStatsPupil]=useState(null);
  const [isFS,     setIsFS]     = useState(false);
  const [dragging, setDragging] = useState(null); // {pupil, fromJob}
  const [dragOver, setDragOver] = useState(null);
  const mainRef=useRef(null);
  const t=THEMES[themeName]||THEMES.warm;
  const pupils=DEFAULT_PUPILS;
  const overdue=isOverdue(rotaDay,rota);

  useEffect(()=>{lsSet(LS.absent,absent);},[absent]);
  useEffect(()=>{lsSet(LS.theme,themeName);},[themeName]);
  useEffect(()=>{lsSet(LS.rotaDay,rotaDay);},[rotaDay]);
  useEffect(()=>{
    const h=()=>setIsFS(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange",h);
    return ()=>document.removeEventListener("fullscreenchange",h);
  },[]);

  function toggleFS(){if(!document.fullscreenElement)mainRef.current?.requestFullscreen?.();else document.exitFullscreen?.();}
  function showFlash(msg,type="info"){setFlash({msg,type});setTimeout(()=>setFlash(null),3000);}

  // ── GENERATOR ──────────────────────────────────────────────────────────────
  function assignJobs() {
    const present=pupils.filter(p=>!absent.includes(p));
    const counts=getCounts(history,jobs,present);
    const lastDone=getLastDone(history,jobs,present);
    const totals={}; present.forEach(p=>totals[p]=0);
    history.forEach(({pupil})=>{if(totals[pupil]!==undefined)totals[pupil]++;});
    const assignment={}; const assigned=new Set();
    // First assign locked pupils
    jobs.forEach(job=>{
      const locks=(job.locks||[]).filter(p=>present.includes(p)&&!assigned.has(p));
      assignment[job.id]=[...locks]; locks.forEach(p=>assigned.add(p));
    });
    // Then fill remaining slots
    jobs.forEach(job=>{
      const needed=job.slots-assignment[job.id].length;
      if(needed<=0) return;
      const eligible=present.filter(p=>!assigned.has(p));
      const sorted=[...eligible].sort((a,b)=>{
        const d=counts[a][job.id]-counts[b][job.id]; if(d!==0)return d;
        const lr=lastDone[a][job.id]-lastDone[b][job.id]; if(lr!==0)return lr;
        const td=totals[a]-totals[b]; if(td!==0)return td;
        return Math.random()-0.5;
      });
      const picks=sorted.slice(0,needed);
      assignment[job.id]=[...assignment[job.id],...picks];
      picks.forEach(p=>assigned.add(p));
    });
    const newRota={date:todayStr(),assignment,confirmed:false};
    setRota(newRota); lsSet(LS.rota,newRota);
    setAnimKey(k=>k+1); setView("week");
  }

  function confirmRota() {
    if(!rota)return;
    const entries=[]; jobs.forEach(job=>{(rota.assignment[job.id]||[]).forEach(pupil=>{entries.push({pupil,job:job.id,date:rota.date});});});
    const newH=[...history,...entries]; setHistory(newH); lsSet(LS.history,newH);
    const confirmed={...rota,confirmed:true}; setRota(confirmed); lsSet(LS.rota,confirmed);
    showFlash("Rota confirmed and saved!","success");
  }
  function discardRota(){setRota(null);lsSet(LS.rota,null);}

  // ── DRAG & DROP ────────────────────────────────────────────────────────────
  function onDragStart(pupil,fromJob){setDragging({pupil,fromJob});}
  function onDragOver(e,jobId){e.preventDefault();setDragOver(jobId);}
  function onDrop(e,toJob){
    e.preventDefault();
    if(!dragging||!rota||rota.confirmed)return;
    const {pupil,fromJob}=dragging;
    if(fromJob===toJob){setDragging(null);setDragOver(null);return;}
    const newAssignment={...rota.assignment};
    newAssignment[fromJob]=(newAssignment[fromJob]||[]).filter(p=>p!==pupil);
    newAssignment[toJob]=[...(newAssignment[toJob]||[]),pupil];
    const newRota={...rota,assignment:newAssignment};
    setRota(newRota); lsSet(LS.rota,newRota);
    setDragging(null); setDragOver(null);
  }

  function handleResetSeed(){setHistory(SEED_HISTORY);lsSet(LS.history,SEED_HISTORY);setRota(null);lsSet(LS.rota,null);showFlash("Reset to original data.");}
  function handleResetBlank(){setHistory([]);lsSet(LS.history,[]);setRota(null);lsSet(LS.rota,null);showFlash("Full reset complete.");}

  // ── PRINT ──────────────────────────────────────────────────────────────────
  function handlePrint() {
    if(!rota)return;
    const weekLabel=getWeekLabel();
    const absentHtml=absent.length?'<p style="color:#dc2626;font-size:13px;margin:4px 0 0"><b>Absent:</b> '+absent.join(", ")+"</p>":"";
    const cards=jobs.map(function(job){
      const c=JOB_PALETTE[job.color]||JOB_PALETTE.blue;
      const ps=(rota.assignment[job.id]||[]);
      const pills=ps.map(function(p){return '<span style="display:inline-block;padding:7px 18px;background:'+c.pill+';color:#fff;border-radius:30px;font-size:15px;font-weight:700;margin:3px;">'+p+"</span>";}).join("");
      return '<div style="background:'+c.bg+';border:2px solid '+c.border+';border-radius:14px;padding:18px;break-inside:avoid;"><div style="display:flex;align-items:center;gap:10px;margin-bottom:12px;padding-bottom:10px;border-bottom:1.5px solid '+c.border+';"><span style="font-size:28px;background:#fff;padding:8px;border-radius:10px;">'+job.icon+'</span><div><div style="font-size:16px;font-weight:800;color:'+c.text+'">'+job.label+'</div><div style="font-size:11px;color:'+c.text+';opacity:0.65">'+job.slots+" "+(job.slots===1?"person":"people")+" needed</div></div></div><div>"+pills+"</div></div>";
    }).join("");
    const assigned=new Set(Object.values(rota.assignment).flat());
    const free=pupils.filter(function(p){return !assigned.has(p)&&!absent.includes(p);});
    const freeLine=free.length?'<p style="font-size:13px;color:#78716c;margin-top:10px"><b>Free this week:</b> '+free.join(", ")+"</p>":"";
    const html="<!DOCTYPE html><html><head><meta charset='utf-8'/><title>P4a Jobs</title>"
      +"<style>*{box-sizing:border-box;margin:0;padding:0}body{font-family:system-ui,sans-serif;background:#faf8f5;padding:32px;}"
      +".header{display:flex;align-items:flex-end;justify-content:space-between;margin-bottom:24px;padding-bottom:16px;border-bottom:3px solid #1c1917;}"
      +".school{font-size:13px;text-transform:uppercase;letter-spacing:0.1em;color:#78716c;margin-bottom:4px;}"
      +".title{font-size:32px;font-weight:900;color:#1c1917;line-height:1;}"
      +".week{font-size:16px;color:#78716c;font-weight:500;}"
      +".grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:14px;}"
      +"@media print{body{padding:16px;background:white;}@page{margin:1.5cm;}}</style>"
      +"</head><body>"
      +'<div class="header"><div><div class="school">Ashpark Primary School</div><div class="title">P4a Class Jobs</div>'+absentHtml+"</div>"
      +'<div class="week">'+weekLabel+"</div></div>"
      +'<div class="grid">'+cards+"</div>"+freeLine
      +"<script>window.onload=function(){window.print();}<\/script>"
      +"</body></html>";
    const win=window.open("","_blank");
    if(win){win.document.write(html);win.document.close();}
  }

  const counts=getCounts(history,jobs,pupils);
  const btnBase={border:"none",borderRadius:"10px",fontWeight:"700",cursor:"pointer"};

  return (
    <div ref={mainRef} style={{minHeight:"100vh",background:t.bg,fontFamily:"system-ui,sans-serif",position:"relative"}}>
      <style>{`
        *{box-sizing:border-box;margin:0;padding:0;}
        .jcard{transition:transform 0.18s,box-shadow 0.18s;}
        .jcard:hover{transform:translateY(-3px);box-shadow:0 12px 30px rgba(0,0,0,0.12)!important;}
        .jcard.dragover{outline:3px dashed #f5c842;outline-offset:2px;}
        @keyframes popIn{0%{opacity:0;transform:scale(0.7) translateY(20px);}70%{transform:scale(1.05) translateY(-4px);}100%{opacity:1;transform:scale(1) translateY(0);}}
        .pop{animation:popIn 0.5s cubic-bezier(0.34,1.56,0.64,1) both;}
        .s1{animation-delay:.05s}.s2{animation-delay:.10s}.s3{animation-delay:.15s}.s4{animation-delay:.20s}
        .s5{animation-delay:.25s}.s6{animation-delay:.30s}.s7{animation-delay:.35s}.s8{animation-delay:.40s}
        .s9{animation-delay:.45s}.s10{animation-delay:.50s}
        @keyframes pulse{0%,100%{opacity:1}50%{opacity:0.5}}
        .pulse{animation:pulse 1.5s ease-in-out infinite;}
        input,select{outline:none;}
        input:focus,select:focus{border-color:#a855f7!important;}
        tr:hover td{background:rgba(0,0,0,0.02)!important;}
      `}</style>

      {t.pattern!=="none"&&<div style={{position:"fixed",inset:0,backgroundImage:t.pattern,backgroundSize:t.patternSize,opacity:0.4,pointerEvents:"none",zIndex:0}}/>}

      {/* HEADER */}
      <header style={{position:"relative",zIndex:10,background:t.header,padding:"0 28px",display:"flex",alignItems:"center",justifyContent:"space-between",height:"66px",boxShadow:"0 2px 20px rgba(0,0,0,0.25)"}}>
        <div style={{display:"flex",alignItems:"baseline",gap:"12px"}}>
          <span style={{fontSize:"26px",fontWeight:"900",color:t.accent}}>P4a</span>
          <span style={{fontSize:"11px",color:t.navText,letterSpacing:"0.12em",textTransform:"uppercase",fontWeight:"600"}}>Class Jobs</span>
        </div>
        <nav style={{display:"flex",gap:"3px"}}>
          {[{id:"week",label:"This Week"},{id:"matrix",label:"Overview"},{id:"log",label:"History"}].map(({id,label})=>(
            <button key={id} onClick={()=>setView(id)} style={{...btnBase,padding:"8px 16px",borderRadius:"22px",fontSize:"12px",letterSpacing:"0.06em",textTransform:"uppercase",background:view===id?t.accent:"transparent",color:view===id?t.accentText:t.navText}}>{label}</button>
          ))}
        </nav>
        <div style={{display:"flex",alignItems:"center",gap:"8px"}}>
          {/* Rota day picker */}
          <select value={rotaDay} onChange={e=>setRotaDay(Number(e.target.value))} style={{padding:"5px 8px",borderRadius:"8px",border:"1px solid "+t.navText,background:"transparent",color:t.navText,fontSize:"11px",cursor:"pointer"}}>
            <option value={-1}>No schedule</option>
            {DAYS.map((d,i)=><option key={i} value={i}>{d}</option>)}
          </select>
          {Object.entries(THEMES).map(([key,th])=>(
            <button key={key} onClick={()=>setThemeName(key)} title={th.name} style={{...btnBase,width:"22px",height:"22px",borderRadius:"50%",padding:0,background:th.accent,border:themeName===key?"3px solid #fff":"3px solid transparent",transition:"all 0.15s"}}/>
          ))}
        </div>
      </header>

      {flash&&<div style={{position:"relative",zIndex:9,background:flash.type==="success"?"#dcfce7":"#dbeafe",borderBottom:"3px solid "+(flash.type==="success"?"#16a34a":"#2563eb"),padding:"11px 32px",fontSize:"14px",fontWeight:"600",color:flash.type==="success"?"#166534":"#1e40af",display:"flex",gap:"8px"}}>{flash.type==="success"?"✓":"ℹ"} {flash.msg}</div>}

      {/* MODALS */}
      {modal==="attendance"&&<AttendanceModal pupils={pupils} absent={absent} setAbsent={setAbsent} onClose={()=>setModal(null)} t={t}/>}
      {modal==="jobs"&&<ManageJobsModal jobs={jobs} setJobs={setJobs} pupils={pupils} onClose={()=>setModal(null)} t={t}/>}
      {statsPupil&&<PupilStatsModal pupil={statsPupil} history={history} jobs={jobs} onClose={()=>setStatsPupil(null)} t={t}/>}

      <main style={{position:"relative",zIndex:1,maxWidth:"1100px",margin:"0 auto",padding:"36px 24px"}}>

        {/* ── THIS WEEK ── */}
        {view==="week"&&(
          <div>
            <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",marginBottom:"28px",flexWrap:"wrap",gap:"16px"}}>
              <div>
                <h1 style={{fontSize:"38px",fontWeight:"900",color:t.header,lineHeight:1.1,marginBottom:"6px"}}>This Week's Rota</h1>
                <p style={{fontSize:"15px",color:t.mutedText}}>
                  {getWeekLabel()}
                  {rota&&!rota.confirmed&&<span style={{color:"#d97706",fontWeight:"700",marginLeft:"10px"}}>● Draft</span>}
                  {rota?.confirmed&&<span style={{color:"#16a34a",fontWeight:"700",marginLeft:"10px"}}>● Active</span>}
                  {absent.length>0&&<span style={{color:"#dc2626",fontWeight:"700",marginLeft:"10px"}}>● {absent.length} absent</span>}
                </p>
              </div>
              <div style={{display:"flex",flexWrap:"wrap",gap:"8px",alignItems:"center"}}>
                <button onClick={()=>setModal("attendance")} style={{...btnBase,padding:"10px 18px",fontSize:"14px",background:t.card,color:t.header,border:"1.5px solid "+t.border}}>✅ Attendance</button>
                <button onClick={()=>setModal("jobs")}       style={{...btnBase,padding:"10px 18px",fontSize:"14px",background:t.card,color:t.header,border:"1.5px solid "+t.border}}>⚙️ Manage Jobs</button>
                <button onClick={toggleFS}                   style={{...btnBase,padding:"10px 18px",fontSize:"14px",background:t.card,color:t.header,border:"1.5px solid "+t.border}}>{isFS?"⊠ Exit":"⛶ Fullscreen"}</button>
                <button onClick={handlePrint}                style={{...btnBase,padding:"10px 18px",fontSize:"14px",background:t.card,color:t.header,border:"1.5px solid "+t.border}}>🖨 Print</button>
                <div style={{position:"relative"}}>
                  <button onClick={assignJobs} style={{...btnBase,padding:"12px 26px",fontSize:"15px",background:t.accent,color:t.accentText,boxShadow:"0 4px 16px "+t.accent+"66"}}>⟳ Generate Rota</button>
                  {overdue&&<span className="pulse" style={{position:"absolute",top:"-6px",right:"-6px",background:"#dc2626",color:"#fff",fontSize:"10px",fontWeight:"800",padding:"2px 6px",borderRadius:"10px",letterSpacing:"0.04em"}}>OVERDUE</span>}
                </div>
                {rota&&!rota.confirmed&&(
                  <>
                    <button onClick={confirmRota} style={{...btnBase,padding:"10px 20px",fontSize:"14px",background:"#16a34a",color:"#fff"}}>✓ Confirm & Save</button>
                    <button onClick={discardRota} style={{...btnBase,padding:"10px 16px",fontSize:"14px",background:"transparent",color:t.mutedText,border:"1.5px solid "+t.border}}>Discard</button>
                  </>
                )}
              </div>
            </div>

            {!rota?(
              <div style={{textAlign:"center",padding:"80px 20px",background:t.card,borderRadius:"20px",border:"2px dashed "+t.border}}>
                <div style={{fontSize:"52px",marginBottom:"16px"}}>📋</div>
                <p style={{fontSize:"24px",fontWeight:"800",color:t.mutedText,marginBottom:"8px"}}>No rota generated yet</p>
                <p style={{fontSize:"15px",color:t.mutedText}}>Click "Generate Rota" to auto-assign jobs fairly</p>
              </div>
            ):(
              <div key={animKey}>
                {!rota.confirmed&&<p style={{fontSize:"13px",color:t.mutedText,marginBottom:"12px"}}>💡 Drag a pupil pill onto a different job card to override their assignment.</p>}
                <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(240px,1fr))",gap:"16px",marginBottom:"16px"}}>
                  {jobs.map((job,idx)=>{
                    const c=JOB_PALETTE[job.color]||JOB_PALETTE.blue;
                    const assignedPupils=rota.assignment[job.id]||[];
                    const isDragTarget=dragOver===job.id&&dragging?.fromJob!==job.id;
                    return (
                      <div key={job.id} className={"jcard pop s"+(Math.min(idx+1,10))+(isDragTarget?" dragover":"")}
                        onDragOver={e=>onDragOver(e,job.id)} onDrop={e=>onDrop(e,job.id)} onDragLeave={()=>setDragOver(null)}
                        style={{background:c.bg,border:"2px solid "+(isDragTarget?"#f5c842":c.border),borderRadius:"18px",padding:"22px",boxShadow:"0 3px 12px rgba(0,0,0,0.06)",transition:"all 0.18s"}}>
                        <div style={{display:"flex",alignItems:"center",gap:"10px",marginBottom:"16px",paddingBottom:"14px",borderBottom:"1.5px solid "+c.border+"99"}}>
                          <span style={{fontSize:"28px",lineHeight:1}}>{job.icon}</span>
                          <div style={{flex:1}}>
                            <div style={{fontSize:"16px",fontWeight:"800",color:c.text,lineHeight:1.2}}>{job.label}</div>
                            <div style={{fontSize:"12px",color:c.text,opacity:0.6,marginTop:"3px"}}>{job.slots} {job.slots===1?"person":"people"} needed</div>
                          </div>
                        </div>
                        <div style={{display:"flex",flexWrap:"wrap",gap:"8px"}}>
                          {assignedPupils.map(p=>{
                            const isLocked=(job.locks||[]).includes(p);
                            return (
                              <span key={p} draggable={!rota.confirmed} onDragStart={()=>onDragStart(p,job.id)}
                                onClick={()=>setStatsPupil(p)}
                                style={{padding:"8px 16px",background:c.pill,color:"#fff",borderRadius:"30px",fontSize:"15px",fontWeight:"700",boxShadow:"0 2px 8px "+c.pill+"66",cursor:rota.confirmed?"pointer":"grab",display:"flex",alignItems:"center",gap:"5px",userSelect:"none"}}>
                                {isLocked&&<span style={{fontSize:"11px"}}>🔒</span>}{p}
                              </span>
                            );
                          })}
                          {assignedPupils.length===0&&<span style={{fontSize:"13px",color:c.text,opacity:0.5,fontStyle:"italic"}}>Drop a pupil here</span>}
                        </div>
                      </div>
                    );
                  })}
                </div>
                {(()=>{
                  const assigned=new Set(Object.values(rota.assignment).flat());
                  const free=pupils.filter(p=>!assigned.has(p)&&!absent.includes(p));
                  const absentShown=pupils.filter(p=>absent.includes(p));
                  if(!free.length&&!absentShown.length)return null;
                  return (
                    <div style={{padding:"18px 22px",background:t.card,border:"1.5px solid "+t.border,borderRadius:"14px",display:"flex",flexWrap:"wrap",gap:"16px"}}>
                      {free.length>0&&<div>
                        <div style={{fontSize:"12px",fontWeight:"700",letterSpacing:"0.09em",textTransform:"uppercase",color:t.mutedText,marginBottom:"10px"}}>Free this week</div>
                        <div style={{display:"flex",flexWrap:"wrap",gap:"6px"}}>{free.map(p=><span key={p} onClick={()=>setStatsPupil(p)} style={{padding:"6px 14px",background:t.bg,border:"1.5px solid "+t.border,borderRadius:"20px",fontSize:"14px",color:t.mutedText,cursor:"pointer"}}>{p}</span>)}</div>
                      </div>}
                      {absentShown.length>0&&<div>
                        <div style={{fontSize:"12px",fontWeight:"700",letterSpacing:"0.09em",textTransform:"uppercase",color:"#dc2626",marginBottom:"10px"}}>Absent</div>
                        <div style={{display:"flex",flexWrap:"wrap",gap:"6px"}}>{absentShown.map(p=><span key={p} style={{padding:"6px 14px",background:"#fef2f2",border:"1.5px solid #fca5a5",borderRadius:"20px",fontSize:"14px",color:"#dc2626",textDecoration:"line-through"}}>{p}</span>)}</div>
                      </div>}
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        )}

        {/* ── OVERVIEW ── */}
        {view==="matrix"&&(
          <div>
            <h1 style={{fontSize:"38px",fontWeight:"900",color:t.header,marginBottom:"6px"}}>Overview</h1>
            <p style={{fontSize:"15px",color:t.mutedText,marginBottom:"24px"}}>Times each pupil has done each job. <span style={{color:"#b45309",fontWeight:"700",background:"#fef9c3",padding:"2px 8px",borderRadius:"6px",border:"1px solid #f5c842"}}>Gold = never done.</span> Click a pupil name to see their stats.</p>
            <div style={{background:t.card,borderRadius:"16px",border:"1.5px solid "+t.border,overflow:"auto",boxShadow:"0 2px 16px rgba(0,0,0,0.06)"}}>
              <table style={{borderCollapse:"collapse",width:"100%",minWidth:"600px"}}>
                <thead>
                  <tr style={{background:t.bg,borderBottom:"2px solid "+t.border}}>
                    <th style={{padding:"14px 20px",textAlign:"left",fontSize:"12px",fontWeight:"700",letterSpacing:"0.09em",textTransform:"uppercase",color:t.mutedText}}>Pupil</th>
                    {jobs.map(j=>(
                      <th key={j.id} style={{padding:"10px 8px",textAlign:"center",fontSize:"10px",fontWeight:"700",color:t.mutedText,whiteSpace:"nowrap",minWidth:"70px"}}>
                        <div style={{fontSize:"18px",marginBottom:"3px"}}>{j.icon}</div><div>{j.label}</div>
                      </th>
                    ))}
                    <th style={{padding:"10px 16px",textAlign:"center",fontSize:"11px",fontWeight:"700",color:t.mutedText,textTransform:"uppercase",letterSpacing:"0.06em"}}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {pupils.map((p,i)=>{
                    const total=jobs.reduce((s,j)=>s+(counts[p]?.[j.id]||0),0);
                    const zeroAll=total===0;
                    return (
                      <tr key={p} style={{background:zeroAll?"#fef9c3":i%2===0?t.card:t.bg}}>
                        <td style={{padding:"10px 20px",borderBottom:"1px solid "+t.border,whiteSpace:"nowrap"}}>
                          <span onClick={()=>setStatsPupil(p)} style={{fontSize:"15px",fontWeight:"700",color:t.header,cursor:"pointer",textDecoration:"underline dotted"}}>{p}</span>
                          {zeroAll&&<span style={{marginLeft:"8px",fontSize:"11px",color:"#854d0e",fontWeight:"700"}}>⚠ no jobs yet</span>}
                        </td>
                        {jobs.map(j=>{
                          const n=counts[p]?.[j.id]||0; const c=JOB_PALETTE[j.color]||JOB_PALETTE.blue;
                          return (
                            <td key={j.id} style={{padding:"10px 8px",textAlign:"center",borderBottom:"1px solid "+t.border}}>
                              {n===0?<span style={{display:"inline-block",padding:"3px 10px",background:"#fef9c3",border:"1px solid #f5c842",borderRadius:"12px",color:"#854d0e",fontSize:"12px",fontWeight:"700"}}>—</span>
                              :<span style={{display:"inline-block",padding:"3px 10px",background:c.bg,border:"1px solid "+c.border,borderRadius:"12px",color:c.text,fontSize:"13px",fontWeight:"700"}}>{n}</span>}
                            </td>
                          );
                        })}
                        <td style={{padding:"10px 16px",textAlign:"center",borderBottom:"1px solid "+t.border,fontSize:"16px",fontWeight:"800",color:total===0?"#dc2626":total<3?"#d97706":"#16a34a"}}>{total}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── HISTORY ── */}
        {view==="log"&&<HistoryTab history={history} jobs={jobs} pupils={pupils} onResetSeed={handleResetSeed} onResetBlank={handleResetBlank} t={t} onPupilClick={setStatsPupil}/>}
      </main>

      <footer style={{position:"relative",zIndex:1,textAlign:"center",padding:"28px",fontSize:"12px",color:t.mutedText,letterSpacing:"0.08em",textTransform:"uppercase"}}>
        Ashpark Primary · P4a · {new Date().getFullYear()}
      </footer>
    </div>
  );
}
