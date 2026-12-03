// Pure logic, shared by app and tests.
function stepFor(ex){ return (typeof EQUIP_STEP!=='undefined'?EQUIP_STEP:require('./data.js').EQUIP_STEP)[ex.equip] || 2.5; }
function lastSession(logs, exId){
  for (let i=logs.length-1;i>=0;i--){
    const e = logs[i].entries.find(x=>x.exId===exId);
    if (e){ const sets=e.sets.filter(s=>s.done && s.w!=='' && s.r!==''); if(sets.length) return {date:logs[i].date,sets}; }
  }
  return null;
}
function daysBetween(a,b){ return Math.round((Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/864e5); }
// All logged sessions of one exercise, oldest first (only sets that were completed with numbers).
function sessionsOf(logs, exId){
  const out=[];
  for(const l of logs){ const e=l.entries.find(x=>x.exId===exId); if(!e) continue;
    const sets=e.sets.filter(s=>s.done && s.w!=='' && s.r!==''); if(sets.length) out.push({date:l.date,sets}); }
  return out;
}
const fmtKg=w=>(+w===Math.round(+w)?String(Math.round(+w)):String(+w))+' kg';
// Suggest starting sets for an exercise, with a plain-language reason.
//  - every set reached the top of the rep range -> go up one step and restart at the bottom of the range
//  - otherwise keep the weight until the reps come back
//  - three sessions at the same weight with no more reps -> deload about 10% and build back up
//  - after a long break, or for timed holds: never push the weight up
function suggest(logs, ex, repMin, repMax, nSets, todayISO){
  const sess = sessionsOf(logs, ex.id), last = sess[sess.length-1];
  if(!last) return {nudge:false, deload:false, why: ex.timed?'First time: hold as long as you can keep good form.':'First time: pick a weight you could lift about '+repMax+' times.', sets:Array.from({length:nSets},()=>({w:'',r:'',done:false}))};
  const gapDays = todayISO ? daysBetween(last.date, todayISO) : 0;
  const step = stepFor(ex), top = Math.max(...last.sets.map(s=>+s.w));
  const carry = (w,r)=>Array.from({length:nSets},(_,i)=>{const p=last.sets[Math.min(i,last.sets.length-1)];return {w:w(+p.w),r:r(+p.r),done:false};});
  const repsText = last.sets.map(s=>s.r).join(', ');
  const load = (+top>0)?fmtKg(top):'bodyweight';
  const same = x=>x;
  if(ex.timed) return {nudge:false,deload:false,step,last,gapDays,sets:carry(same,same),why:'Last time '+repsText+' seconds. Try to hold a little longer.'};
  if(gapDays>28) return {nudge:false,deload:false,step,last,gapDays,sets:carry(same,same),why:Math.round(gapDays/7)+' weeks since last time: same weights, no jump. Ease back in.'};
  // stalled: the last three sessions share the same top weight and the latest has no more total reps than the first of them
  if(sess.length>=3 && +top>0){
    const t=sess.slice(-3), tops=t.map(s=>Math.max(...s.sets.map(x=>+x.w))), reps=t.map(s=>s.sets.reduce((a,x)=>a+(+x.r),0));
    if(tops.every(w=>w===top) && reps[2]<=reps[0]){
      const dl=Math.max(step,round(Math.round(top*0.9/step)*step));
      return {nudge:false,deload:true,step,last,gapDays,sets:carry(()=>dl,()=>repMax),why:'Stalled for 3 sessions at '+fmtKg(top)+' without more reps. Drop to '+fmtKg(dl)+' and build back up.'};
    }
  }
  const allTop = last.sets.length>=nSets && last.sets.every(s=>+s.r>=repMax);
  if(allTop) return {nudge:true,deload:false,step,last,gapDays,sets:carry(w=>round(w+step),()=>repMin),why:'Every set reached '+repMax+' reps at '+load+', so go up '+fmtKg(step)+' and start from '+repMin+' reps.'};
  const under = last.sets.some(s=>+s.r<repMin);
  const why = under ? 'Last time you were under '+repMin+' reps ('+repsText+'). Keep '+load+' until the reps come back.'
    : last.sets.length<nSets ? 'Do '+nSets+' sets of '+repMax+' reps at '+load+' before going up.'
    : 'Last time '+repsText+' reps at '+load+'. Keep '+load+' until every set reaches '+repMax+'.';
  return {nudge:false,deload:false,step,last,gapDays,sets:carry(same,same),why};
}
function round(n){ return Math.round(n*100)/100; }
function e1rm(w,r){ return r<=0?0:round(w*(1+r/30)); }
function volume(entry){ return entry.sets.filter(s=>s.done).reduce((a,s)=>a+(+s.w||0)*(+s.r||0),0); }
function bestByDate(logs, exId){
  const out=[];
  for(const l of logs){
    const e=l.entries.find(x=>x.exId===exId); if(!e) continue;
    const sets=e.sets.filter(s=>s.done&&+s.w>0&&+s.r>0); if(!sets.length) continue;
    out.push({date:l.date, top:Math.max(...sets.map(s=>+s.w)), e1:Math.max(...sets.map(s=>e1rm(+s.w,+s.r)))});
  }
  return out;
}

// ---- week strip and "next up" ----
function weekStrip(logs, todayISO){
  const t=new Date(todayISO+'T00:00:00Z'), dow=(t.getUTCDay()+6)%7; // Monday = 0
  const start=new Date(t.getTime()-dow*864e5), names=['Mo','Tu','We','Th','Fr','Sa','Su'];
  return names.map((n,i)=>{const d=new Date(start.getTime()+i*864e5), iso=d.toISOString().slice(0,10);
    return {iso,label:n,day:d.getUTCDate(),done:logs.filter(l=>l.date===iso).length,isToday:iso===todayISO,future:iso>todayISO};});
}
// The routine after the one you did most recently, in routine order (rotation). First routine when nothing is logged yet.
function nextUp(logs, routines){
  const ids=Object.keys(routines); if(!ids.length) return null;
  let idx=0, lastDate=null;
  for(let i=logs.length-1;i>=0;i--){ const k=ids.indexOf(logs[i].routineId); if(k>=0){ idx=(k+1)%ids.length; break; } }
  const target=ids[idx];
  for(let i=logs.length-1;i>=0;i--){ if(logs[i].routineId===target){ lastDate=logs[i].date; break; } }
  return {id:target,lastDate};
}
// ---- muscle insights ----
const MUSCLE_GROUP={chest:'Chest',lats:'Back',traps:'Back',lowerback:'Back',shoulders:'Shoulders',biceps:'Arms',triceps:'Arms',forearms:'Arms',core:'Core',quads:'Legs',hamstrings:'Legs',glutes:'Legs',adductors:'Legs',calves:'Legs'};
const MUSCLE_GROUPS=['Chest','Back','Shoulders','Arms','Legs','Core'];
function _primary(getEx, exId){ const m=(typeof musclesOf!=='undefined'?musclesOf:require('./figure.js').musclesOf)(getEx(exId)); return m.primary; }
// sets of each muscle (primary muscles only) in the last `days` days
function muscleSets(logs, getEx, todayISO, days){
  const out={};
  for(const l of logs){ const d=daysBetween(l.date,todayISO); if(d<0||d>=days) continue;
    for(const e of l.entries){ const n=e.sets.filter(s=>s.done).length; if(!n) continue; for(const m of _primary(getEx,e.exId)) out[m]=(out[m]||0)+n; } }
  return out;
}
// The muscle group that has gone longest without work (7+ days), and a routine that trains it.
function untrainedNudge(logs, routines, getEx, todayISO){
  if(logs.length<2) return null;
  const last={};
  for(const l of logs) for(const e of l.entries){ if(!e.sets.some(s=>s.done)) continue; for(const m of _primary(getEx,e.exId)){ const g=MUSCLE_GROUP[m]; if(g&&(!last[g]||l.date>last[g])) last[g]=l.date; } }
  let best=null;
  for(const g of MUSCLE_GROUPS){ const days=last[g]?daysBetween(last[g],todayISO):Infinity; if(days>=7&&(!best||days>best.days)) best={group:g,days}; }
  if(!best) return null;
  let bestR=null,bestN=0;
  for(const [id,r] of Object.entries(routines)){ const n=r.ex.filter(x=>_primary(getEx,x).some(m=>MUSCLE_GROUP[m]===best.group)).length; if(n>bestN){bestN=n;bestR={id,name:r.name};} }
  return {group:best.group,days:best.days,routine:bestR};
}
// primary and secondary muscles that a set of exercises trains (for a routine's body map)
function routineMuscles(getEx, exIds){
  const p=new Set(),s=new Set();
  for(const id of exIds){ const m=(typeof musclesOf!=='undefined'?musclesOf:require('./figure.js').musclesOf)(getEx(id)); m.primary.forEach(x=>p.add(x)); m.secondary.forEach(x=>s.add(x)); }
  return {primary:[...p],secondary:[...s].filter(x=>!p.has(x))};
}

// ---- ideas noted in the app, and how they travel to Claude (a pre-filled GitHub issue) ----
function sanitizeIdeas(list){
  return (Array.isArray(list)?list:[]).filter(i=>_isObj(i)&&typeof i.text==='string'&&i.text.trim()).slice(0,500).map((i,n)=>({
    id:typeof i.id==='string'&&i.id?i.id.slice(0,40):'i'+n, text:i.text.slice(0,1000),
    date:/^\d{4}-\d{2}-\d{2}$/.test(i.date)?i.date:'1970-01-01', ctx:typeof i.ctx==='string'?i.ctx.slice(0,80):'',
    by:typeof i.by==='string'?i.by.slice(0,20):'', sent:!!i.sent}));
}
const _MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function dayText(iso){ const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(iso||''); return m?(+m[3])+' '+_MONTHS[+m[2]-1]:String(iso||''); }
function noteLine(i){
  const text=i.text.trim().replace(/@(?=\w)/g,'@\u200b').replace(/\r?\n/g,'\n  ');   // no accidental @mentions
  const meta=[i.ctx,dayText(i.date),i.by].filter(Boolean).join(', ');
  return '- [ ] '+(meta?'('+meta+') ':'')+text;
}
function feedbackBody(ideas, meta){ return 'Feedback from the Lifts app. <!-- lifts-feedback:v1 -->\n\n'+ideas.map(noteLine).join('\n')+(meta?'\n\n'+meta:''); }
function feedbackTitle(ideas){ const t=ideas[0].text.trim().replace(/\s+/g,' ').slice(0,60); return 'Feedback: '+t+(ideas.length>1?' (+'+(ideas.length-1)+' more)':''); }
function feedbackUrl(repo,title,body){ return 'https://github.com/'+repo+'/issues/new?labels=feedback&title='+encodeURIComponent(title)+'&body='+encodeURIComponent(body); }
// As many notes as fit in one link (browsers limit how long a link can be). A single very long note is shortened.
function fitFeedback(ideas, repo, meta, maxLen){
  for(let n=ideas.length;n>0;n--){ const part=ideas.slice(0,n), url=feedbackUrl(repo,feedbackTitle(part),feedbackBody(part,meta)); if(url.length<=maxLen) return {used:part,url,cut:false}; }
  if(!ideas.length) return null;
  let t=ideas[0].text; while(t.length>20){ t=t.slice(0,Math.floor(t.length*0.8)); const one=[{...ideas[0],text:t+'…'}], url=feedbackUrl(repo,feedbackTitle(one),feedbackBody(one,meta)); if(url.length<=maxLen) return {used:[ideas[0]],url,cut:true}; }
  return null;
}

// ---- "beat last time": how a set compares with the same set last session ----
// lastSets: the completed sets of the last session of this exercise. Comparable by estimated 1RM, so a heavier
// weight with fewer reps (or the other way round) is judged fairly; same weight is judged by reps.
function beatInfo(lastSets, j, w, r, ex){
  if(!lastSets||!lastSets.length) return null;
  const prev=lastSets[Math.min(j,lastSets.length-1)], pw=+prev.w, pr=+prev.r, ghost={w:pw,r:pr};
  if(w===''||r===''||!(+r>0)||w===null||r===null) return {ghost,status:null,delta:''};
  const nw=+w, nr=+r, out=(status,delta)=>({ghost,status,delta:delta||''});
  const unit=n=>n===1?' rep':' reps';
  if(ex&&ex.timed) return nr>pr?out('beat','+'+(nr-pr)+' s'):nr===pr?out('match'):out('below');
  if(nw===pw) return nr>pr?out('beat','+'+(nr-pr)+unit(nr-pr)):nr===pr?out('match'):out('below');
  const a=e1rm(nw,nr), b=e1rm(pw,pr);
  if(a>b) return out('beat',nw>pw?'+'+round(nw-pw)+' kg':'');
  return a===b?out('match'):out('below');
}
// Across a whole workout: how many completed sets beat their counterpart last time (only sets that have one to compare with).
function beatCount(logs, entries, getEx){
  let beat=0,total=0;
  for(const e of entries){ const last=lastSession(logs,e.exId); if(!last) continue; const ex=getEx?getEx(e.exId):null;
    e.sets.forEach((s,j)=>{ if(!s.done) return; const b=beatInfo(last.sets,j,s.w,s.r,ex); if(b&&b.status){ total++; if(b.status==='beat') beat++; } }); }
  return {beat,total};
}

// ---- the week's muscle map (Monday to Sunday) ----
function weekStart(todayISO){ const t=new Date(todayISO+'T00:00:00Z'), dow=(t.getUTCDay()+6)%7; return new Date(t.getTime()-dow*864e5).toISOString().slice(0,10); }
// sets of each muscle (primary muscles only) since Monday, how bright each should glow (1 to 3), and which groups are trained / still to hit
function weekMuscles(logs, getEx, todayISO){
  const start=weekStart(todayISO), sets={};
  for(const l of logs){ if(l.date<start||l.date>todayISO) continue;
    for(const e of l.entries){ const n=e.sets.filter(s=>s.done).length; if(!n) continue; for(const m of _primary(getEx,e.exId)) sets[m]=(sets[m]||0)+n; } }
  const levels={}, groups=new Set();
  for(const [m,n] of Object.entries(sets)){ levels[m]=n>=7?3:n>=4?2:1; if(MUSCLE_GROUP[m]) groups.add(MUSCLE_GROUP[m]); }
  return {start,sets,levels,trained:MUSCLE_GROUPS.filter(g=>groups.has(g)),missing:MUSCLE_GROUPS.filter(g=>!groups.has(g))};
}
function validateImport(obj){
  if(!obj||typeof obj!=='object') return 'Not a Lifts backup file.';
  if(obj.app!=='lifts') return 'Not a Lifts backup file.';
  if(!obj.profiles||typeof obj.profiles!=='object'||!Object.keys(obj.profiles).length) return 'Backup has no profiles.';
  for(const p of Object.values(obj.profiles)){
    if(!p||!Array.isArray(p.logs)||!p.routines) return 'Backup is damaged.';
  }
  return null;
}
// ---- defensive loading: keep whatever is valid, drop the rest ----
const _isObj=o=>o&&typeof o==='object'&&!Array.isArray(o);
const _str=(s,d,n)=>typeof s==='string'&&s.trim()?s.slice(0,n||40):d;
const _num=v=>typeof v==='number'&&isFinite(v)&&v>=0&&v<100000;
const _EQ=['barbell','dumbbell','machine','cable','bodyweight'];
function sanitizeProfile(p,fallbackName,defaults){
  p=_isObj(p)?p:{};
  const routines={};
  if(_isObj(p.routines)) for(const [id,r] of Object.entries(p.routines)){ if(!_isObj(r)||!Array.isArray(r.ex)) continue; routines[id]={name:_str(r.name,'Routine',24),ex:r.ex.filter(x=>typeof x==='string')}; }
  if(!Object.keys(routines).length) Object.assign(routines,JSON.parse(JSON.stringify(defaults)));
  const customEx=(Array.isArray(p.customEx)?p.customEx:[]).filter(e=>_isObj(e)&&typeof e.id==='string'&&typeof e.name==='string'&&e.name).map(e=>({id:e.id,name:e.name.slice(0,40),equip:_EQ.includes(e.equip)?e.equip:'barbell',muscle:_str(e.muscle,'Custom',20)}));
  const logs=[];
  (Array.isArray(p.logs)?p.logs:[]).forEach((l,i)=>{
    if(!_isObj(l)||!Array.isArray(l.entries)) return;
    const entries=l.entries.filter(e=>_isObj(e)&&typeof e.exId==='string'&&Array.isArray(e.sets)).map(e=>({exId:e.exId,sets:e.sets.filter(s=>_isObj(s)&&_num(+s.w)&&_num(+s.r)&&s.w!==''&&s.r!==''&&s.w!==null&&s.r!==null).map(s=>({w:+s.w,r:+s.r,done:true}))})).filter(e=>e.sets.length);
    if(!entries.length) return;
    logs.push({id:typeof l.id==='string'?l.id:'x'+i,date:/^\d{4}-\d{2}-\d{2}$/.test(l.date)?l.date:'1970-01-01',routineId:typeof l.routineId==='string'?l.routineId:'',name:typeof l.name==='string'?l.name.slice(0,24):undefined,entries});
  });
  let draft=null;
  if(_isObj(p.draft)&&typeof p.draft.routineId==='string'&&Array.isArray(p.draft.entries)){
    const entries=p.draft.entries.filter(e=>_isObj(e)&&typeof e.exId==='string'&&Array.isArray(e.sets)&&e.sets.length).map(e=>({exId:e.exId,nudge:!!e.nudge,deload:!!e.deload,why:typeof e.why==='string'?e.why.slice(0,200):'',sets:e.sets.filter(_isObj).map(s=>({w:_num(s.w)?s.w:'',r:_num(s.r)?s.r:'',done:!!s.done,t:!!s.t}))})).filter(e=>e.sets.length);
    if(entries.length) draft={editId:typeof p.draft.editId==='string'?p.draft.editId:undefined,routineId:p.draft.routineId,date:/^\d{4}-\d{2}-\d{2}$/.test(p.draft.date)?p.draft.date:'1970-01-01',entries};
  }
  return {name:_str(p.name,fallbackName,20),routines,customEx,logs,draft};
}
// returns a clean state, or null when nothing usable is in o
function sanitizeState(o,defaults){
  if(!_isObj(o)||!_isObj(o.profiles)) return null;
  const profiles={};let n=0;
  for(const [id,p] of Object.entries(o.profiles)){ if(!_isObj(p)) continue; profiles[id]=sanitizeProfile(p,'Person '+(++n),defaults); }
  const ids=Object.keys(profiles); if(!ids.length) return null;
  return {app:'lifts',v:typeof o.v==='number'?o.v:1,active:ids.includes(o.active)?o.active:ids[0],profiles,ideas:sanitizeIdeas(o.ideas)};
}
if (typeof module!=='undefined') module.exports={weekStart,weekMuscles,beatInfo,beatCount,sanitizeIdeas,noteLine,feedbackBody,feedbackTitle,feedbackUrl,fitFeedback,dayText,weekStrip,nextUp,muscleSets,untrainedNudge,routineMuscles,sessionsOf,MUSCLE_GROUP,MUSCLE_GROUPS,daysBetween,sanitizeState,suggest,lastSession,e1rm,volume,bestByDate,validateImport,stepFor,round};
