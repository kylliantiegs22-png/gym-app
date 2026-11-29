const assert=require('assert');const L=require('../logic.js');const {BUILTIN}=require('../data.js');
const ex=id=>BUILTIN.find(e=>e.id===id);
const mk=(id,sets)=>[{date:'2026-01-01',entries:[{exId:id,sets:sets.map(([w,r])=>({w,r,done:true}))}]}];
let s=L.suggest([],ex('bench'),8,12,3); assert.equal(s.sets.length,3); assert(!s.nudge);
s=L.suggest(mk('bench',[[60,12],[60,12],[60,12]]),ex('bench'),8,12,3); assert(s.nudge); assert.equal(s.sets[0].w,62.5); assert.equal(s.sets[0].r,8);
s=L.suggest(mk('dbcurl',[[14,12],[14,12],[14,12]]),ex('dbcurl'),8,12,3); assert.equal(s.sets[0].w,16);
s=L.suggest(mk('legpress',[[100,12],[100,12],[100,12]]),ex('legpress'),8,12,3); assert.equal(s.sets[0].w,105);
s=L.suggest(mk('bench',[[60,12],[60,10],[60,9]]),ex('bench'),8,12,3); assert(!s.nudge); assert.equal(s.sets[1].w,60); assert.equal(s.sets[1].r,10);
s=L.suggest(mk('bench',[[60,12],[60,12]]),ex('bench'),8,12,3); assert(!s.nudge,'fewer sets than target: no nudge');
assert.equal(L.e1rm(100,5),116.67);
assert(L.validateImport({}) && L.validateImport(null) && !L.validateImport({app:'lifts',profiles:{a:{logs:[],routines:{}}}}));
console.log('unit ok');
{const D=require('../data.js').DEFAULT_ROUTINES;
 assert.equal(L.sanitizeState(null,D),null);assert.equal(L.sanitizeState({profiles:5},D),null);assert.equal(L.sanitizeState([],D),null);
 const s=L.sanitizeState({active:'zzz',profiles:{a:{name:5,routines:null,logs:[null,{entries:[{exId:'bench',sets:[{w:'x',r:1},{w:50,r:8}]}],date:'2026-02-01'}],draft:12}}},D);
 assert.equal(s.active,'a');assert.equal(s.profiles.a.logs.length,1);assert.equal(s.profiles.a.logs[0].entries[0].sets.length,1);
 assert(Object.keys(s.profiles.a.routines).length===4);assert.equal(s.profiles.a.draft,null);assert.equal(s.profiles.a.name,'Person 1');
 console.log('sanitize ok');}
{const ex=id=>BUILTIN.find(e=>e.id===id);
 const mk2=(id,date,sets)=>[{date,entries:[{exId:id,sets:sets.map(([w,r])=>({w,r,done:true}))}]}];
 let s=L.suggest(mk2('bench','2026-10-01',[[100,12],[100,12],[100,12]]),ex('bench'),8,12,3,'2026-11-25');assert(!s.nudge,'no nudge after 8 weeks');assert.equal(s.sets[0].w,100);
 s=L.suggest(mk2('bench','2026-11-18',[[100,12],[100,12],[100,12]]),ex('bench'),8,12,3,'2026-11-25');assert(s.nudge,'nudge within a week');
 s=L.suggest(mk2('plank','2026-11-18',[[0,45],[0,45],[0,45]]),ex('plank'),8,12,3,'2026-11-25');assert(!s.nudge,'never nudge a plank');assert.equal(s.sets[0].r,45);
 assert.equal(L.daysBetween('2026-11-18','2026-11-25'),7);console.log('gap/timed ok');}
{const D=require('../data.js'),F=require('../figure.js');
 assert(D.BUILTIN.length>=100,'library size');assert.equal(new Set(D.BUILTIN.map(e=>e.id)).size,D.BUILTIN.length,'unique ids');
 const drawn=new Set(Object.values(F.ART_KEY));const ART=require('../body-art.js').BODY_ART;for(const k of Object.keys(F.ART_KEY))assert(ART.front.concat(ART.back).some(a=>a[0]===k),'artwork piece '+k+' exists');
 for(const e of D.BUILTIN){assert(e.primary.length,e.id+' has no primary muscle');assert(e.cue,e.id+' has no cue');
  for(const k of [...e.primary,...e.secondary]){assert(F.MUSCLE_NAME[k],e.id+' unknown muscle '+k);assert(drawn.has(k),e.id+' muscle '+k+' has no drawing');}
  assert(['barbell','dumbbell','machine','cable','bodyweight'].includes(e.equip),e.id+' equipment');}
 for(const r of Object.values(D.DEFAULT_ROUTINES))for(const id of r.ex)assert(D.BUILTIN.find(e=>e.id===id),'routine exercise '+id);
 const svg=F.figure(D.BUILTIN.find(e=>e.id==='bench'),{labels:true});
 assert(/class="m p"/.test(svg)&&/class="m s"/.test(svg),'primary and secondary drawn');assert(/Primary: Chest\. Secondary: Triceps, Shoulders\./.test(svg));
 assert.deepEqual(F.musclesOf({muscle:'Legs'}).primary,['quads','glutes','hamstrings']);assert.deepEqual(F.musclesOf({muscle:'Custom'}).primary,[]);
 console.log('library ok ('+D.BUILTIN.length+' exercises)');}
{const D=require('../data.js');const ex=id=>D.BUILTIN.find(e=>e.id===id);
 const get=id=>ex(id)||{muscle:'Custom'};
 const log=(date,routineId,exId,sets)=>({id:date+exId,date,routineId,entries:[{exId,sets:sets.map(([w,r])=>({w,r,done:true}))}]});
 // --- explained progression
 let s=L.suggest([],ex('bench'),8,12,3,'2026-11-25');assert(/First time/.test(s.why));
 s=L.suggest([log('2026-11-20','push','bench',[[100,12],[100,12],[100,12]])],ex('bench'),8,12,3,'2026-11-25');assert(s.nudge&&/Every set reached 12 reps at 100 kg, so go up 2.5 kg/.test(s.why),s.why);
 s=L.suggest([log('2026-11-20','push','bench',[[100,12],[100,10],[100,9]])],ex('bench'),8,12,3,'2026-11-25');assert(!s.nudge&&/Keep 100 kg until every set reaches 12/.test(s.why),s.why);
 s=L.suggest([log('2026-11-20','push','bench',[[100,7],[100,6],[100,6]])],ex('bench'),8,12,3,'2026-11-25');assert(/under 8 reps/.test(s.why)&&s.sets[0].w===100,s.why);
 s=L.suggest([log('2026-10-01','push','bench',[[100,12],[100,12],[100,12]])],ex('bench'),8,12,3,'2026-11-25');assert(!s.nudge&&/8 weeks since last time/.test(s.why),s.why);
 s=L.suggest([log('2026-11-20','core','plank',[[0,45],[0,45],[0,45]])],ex('plank'),8,12,3,'2026-11-25');assert(!s.nudge&&/hold a little longer/.test(s.why),s.why);
 // --- stall -> deload
 const stall=[log('2026-11-04','push','bench',[[100,10],[100,9],[100,8]]),log('2026-11-11','push','bench',[[100,10],[100,9],[100,8]]),log('2026-11-18','push','bench',[[100,9],[100,9],[100,8]])];
 s=L.suggest(stall,ex('bench'),8,12,3,'2026-11-25');assert(s.deload&&s.sets[0].w===90&&s.sets[0].r===12&&/Stalled for 3 sessions at 100 kg/.test(s.why),JSON.stringify(s.sets)+s.why);
 const better=[stall[0],stall[1],log('2026-11-18','push','bench',[[100,11],[100,10],[100,9]])];
 s=L.suggest(better,ex('bench'),8,12,3,'2026-11-25');assert(!s.deload,'progress is not a stall');
 const moved=[stall[0],stall[1],log('2026-11-18','push','bench',[[102.5,9],[102.5,9],[102.5,8]])];
 s=L.suggest(moved,ex('bench'),8,12,3,'2026-11-25');assert(!s.deload,'different weight is not a stall');
 const dbstall=stall.map(x=>({...x,entries:[{exId:'dbcurl',sets:x.entries[0].sets.map(t=>({...t,w:14}))}]}));
 s=L.suggest(dbstall,ex('dbcurl'),8,12,3,'2026-11-25');assert(s.deload&&s.sets[0].w===12,'dumbbell deload rounds to its 2 kg step: '+s.sets[0].w);
 // --- week strip + next up
 const w=L.weekStrip([log('2026-11-23','push','bench',[[1,1]]),log('2026-11-25','pull','row',[[1,1]])],'2026-11-26');
 assert.equal(w.length,7);assert.equal(w[0].iso,'2026-11-23');assert.equal(w[0].label,'Mo');assert.equal(w[3].isToday,true);assert.equal(w[0].done,1);assert.equal(w[2].done,1);assert.equal(w[4].future,true);
 assert.equal(L.weekStrip([],'2026-11-29')[6].isToday,true,'Sunday is the last day of the week');assert.equal(L.weekStrip([],'2026-11-29')[0].iso,'2026-11-23');
 const R={push:{name:'Push',ex:['bench']},pull:{name:'Pull',ex:['row']},legs:{name:'Legs',ex:['squat']}};
 assert.equal(L.nextUp([],R).id,'push');
 assert.equal(L.nextUp([log('2026-11-20','push','bench',[[1,1]])],R).id,'pull');
 assert.equal(L.nextUp([log('2026-11-20','legs','squat',[[1,1]])],R).id,'push','wraps around');
 assert.equal(L.nextUp([log('2026-11-20','pull','row',[[1,1]]),log('2026-11-22','gone','row',[[1,1]])],R).id,'legs','unknown routine is skipped');
 assert.equal(L.nextUp([log('2026-11-10','pull','row',[[1,1]]),log('2026-11-20','push','bench',[[1,1]])],R).lastDate,'2026-11-10');
 // --- muscle insights
 const week=[log('2026-11-24','push','bench',[[60,10],[60,10],[60,10]]),log('2026-11-25','pull','row',[[50,10],[50,10]])];
 const ms=L.muscleSets(week,get,'2026-11-26',7);assert.equal(ms.chest,3);assert.equal(ms.lats,2);assert(!ms.quads);
 assert.equal(L.muscleSets(week,get,'2026-12-10',7).chest,undefined,'older than 7 days is not counted');
 let n=L.untrainedNudge([log('2026-11-10','push','bench',[[60,10]]),log('2026-11-12','push','bench',[[60,10]])],R,get,'2026-11-26');
 assert(n&&n.days>=7,'something is untrained');assert(['Back','Shoulders','Arms','Legs','Core'].includes(n.group)||n.group==='Chest');
 const allLegs=[log('2026-11-24','legs','squat',[[60,10]]),log('2026-11-12','push','bench',[[60,10]]),log('2026-11-13','pull','row',[[60,10]])];
 n=L.untrainedNudge(allLegs,{legs:{name:'Legs',ex:['squat']},pull:{name:'Pull',ex:['row']},push:{name:'Push',ex:['bench']}},get,'2026-11-26');
 assert(n&&n.group!=='Legs','recently trained group is not flagged');
 assert.equal(L.untrainedNudge([log('2026-11-25','push','bench',[[60,10]])],R,get,'2026-11-26'),null,'one workout is too little to judge');
 n=L.untrainedNudge([log('2026-11-01','push','bench',[[60,10]]),log('2026-11-02','pull','row',[[60,10]])],{push:{name:'Push',ex:['bench','ohp']},legs:{name:'Legs',ex:['squat','legpress']}},get,'2026-11-26');
 assert(n&&n.days>=7&&n.routine,'a routine that trains it is suggested');
 const rm=L.routineMuscles(get,['bench','ohp']);assert(rm.primary.includes('chest')&&rm.primary.includes('shoulders')&&!rm.secondary.includes('shoulders'),'a muscle is never both');
 console.log('insights ok');}
