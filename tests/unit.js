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
{// --- ideas noted in the app
 const I=L.sanitizeIdeas([null,5,{text:{}},{text:'  '},{text:'ok',date:'2026-11-29',ctx:'Workout · Push',by:'Me',sent:1,id:'a'},{text:'x'.repeat(2000)}]);
 assert.equal(I.length,2);assert.equal(I[0].sent,true);assert.equal(I[1].text.length,1000);assert.equal(I[1].date,'1970-01-01');assert.deepEqual(L.sanitizeIdeas('nope'),[]);
 assert.deepEqual(L.sanitizeState({profiles:{a:{}}},require('../data.js').DEFAULT_ROUTINES).ideas,[]);
 assert.equal(L.sanitizeState({profiles:{a:{}},ideas:[{text:'keep me'}]},require('../data.js').DEFAULT_ROUTINES).ideas[0].text,'keep me');
 const notes=[{text:'The + Set button is too close to the count',date:'2026-11-29',ctx:'Workout · Push',by:'Me'},{text:'Add a plate calculator.\nAsk @someone about it',date:'2026-11-30',ctx:'Home',by:'Partner'}];
 assert.equal(L.dayText('2026-11-29'),'29 Nov');
 const body=L.feedbackBody(notes,'App: Lifts 1.2');
 assert(/lifts-feedback:v1/.test(body)&&/- \[ \] \(Workout · Push, 29 Nov, Me\) The \+ Set button/.test(body),body);
 assert(!/@someone/.test(body),'mentions are defused');assert(/\n  Ask @\u200bsomeone/.test(body),'continuation lines are indented under the note');assert(/App: Lifts 1.2$/.test(body));
 assert.equal(L.feedbackTitle(notes),'Feedback: The + Set button is too close to the count (+1 more)');assert.equal(L.feedbackTitle([notes[0]]).includes('more'),false);
 const u=L.feedbackUrl('o/r','T t','a&b #1');assert.equal(u,'https://github.com/o/r/issues/new?labels=feedback&title=T%20t&body=a%26b%20%231');
 let f=L.fitFeedback(notes,'o/r','App: Lifts',7000);assert.equal(f.used.length,2);assert(!f.cut&&f.url.length<=7000);
 const many=Array.from({length:60},(_,i)=>({text:'Idea number '+i+' '+'word '.repeat(20),date:'2026-11-29',ctx:'Home',by:'Me'}));
 f=L.fitFeedback(many,'o/r','App',3000);assert(f.used.length>0&&f.used.length<60&&f.url.length<=3000,'only as many as fit: '+f.used.length);assert.equal(f.used[0].text,many[0].text,'oldest first');
 f=L.fitFeedback([{text:'é'.repeat(1000),date:'2026-11-29'}],'o/r','App',4000);assert(f&&f.cut&&f.url.length<=4000&&/…/.test(decodeURIComponent(f.url)),'a huge note is shortened');
 assert.equal(L.fitFeedback([],'o/r','',7000),null);
 console.log('ideas ok');}
{// --- beat last time
 const D=require('../data.js'),ex=id=>D.BUILTIN.find(e=>e.id===id);
 const last=[{w:100,r:12},{w:100,r:11},{w:100,r:10}];
 assert.equal(L.beatInfo([],0,100,12,ex('bench')),null,'nothing to compare with the first time');
 let b=L.beatInfo(last,0,'','',ex('bench'));assert.equal(b.status,null);assert.deepEqual(b.ghost,{w:100,r:12});
 b=L.beatInfo(last,0,100,13,ex('bench'));assert.equal(b.status,'beat');assert.equal(b.delta,'+1 rep');
 b=L.beatInfo(last,1,100,14,ex('bench'));assert.equal(b.delta,'+3 reps','set 2 is compared with set 2 (11 reps)');
 b=L.beatInfo(last,0,100,12,ex('bench'));assert.equal(b.status,'match');
 b=L.beatInfo(last,0,100,11,ex('bench'));assert.equal(b.status,'below');
 b=L.beatInfo(last,0,102.5,12,ex('bench'));assert.equal(b.status,'beat');assert.equal(b.delta,'+2.5 kg');
 b=L.beatInfo(last,0,102.5,8,ex('bench'));assert.equal(b.status,'below','heavier but far fewer reps is not a beat');
 b=L.beatInfo(last,0,95,15,ex('bench'));assert.equal(b.status,'beat','lighter but many more reps beats it by estimated 1RM');assert.equal(b.delta,'');
 b=L.beatInfo(last,5,100,11,ex('bench'));assert.equal(b.status,'beat','a 6th set is compared with the last set done (10 reps)');
 b=L.beatInfo([{w:0,r:45}],0,0,50,ex('plank'));assert.equal(b.status,'beat');assert.equal(b.delta,'+5 s');
 b=L.beatInfo([{w:0,r:8}],0,0,9,ex('pullup'));assert.equal(b.delta,'+1 rep','bodyweight compares reps');
 b=L.beatInfo(last,0,100,0,ex('bench'));assert.equal(b.status,null,'zero reps is not a set');
 const logs=[{id:'x',date:'2026-12-01',entries:[{exId:'bench',sets:last.map(s=>({...s,done:true}))}]}];
 const entries=[{exId:'bench',sets:[{w:100,r:13,done:true},{w:100,r:11,done:true},{w:100,r:9,done:true},{w:100,r:12,done:false}]},{exId:'squat',sets:[{w:60,r:10,done:true}]}];
 const bc=L.beatCount(logs,entries,ex);assert.deepEqual(bc,{beat:1,total:3},'only done sets with something to compare count: '+JSON.stringify(bc));
 console.log('beat ok');}
{// --- the week's muscle map
 const D=require('../data.js'),get=id=>D.BUILTIN.find(e=>e.id===id)||{muscle:'Custom'};
 const lg=(date,exId,n)=>({id:date+exId,date,routineId:'x',entries:[{exId,sets:Array.from({length:n},()=>({w:50,r:10,done:true}))}]});
 assert.equal(L.weekStart('2026-12-03'),'2026-11-30','Thursday: week began Monday');assert.equal(L.weekStart('2026-11-30'),'2026-11-30','Monday is its own week start');assert.equal(L.weekStart('2026-12-06'),'2026-11-30','Sunday still belongs to that week');assert.equal(L.weekStart('2026-12-07'),'2026-12-07','next Monday starts a new week');
 let w=L.weekMuscles([],get,'2026-12-03');assert.deepEqual(w.trained,[]);assert.equal(w.missing.length,6);assert.deepEqual(w.levels,{});
 w=L.weekMuscles([lg('2026-11-29','bench',9),lg('2026-12-01','bench',3),lg('2026-12-02','squat',4)],get,'2026-12-03');
 assert.equal(w.sets.chest,3,'last Sunday (before Monday) is not counted');assert.equal(w.levels.chest,1);assert.equal(w.levels.quads,2);
 assert.deepEqual(w.trained,['Chest','Legs']);assert.deepEqual(w.missing,['Back','Shoulders','Arms','Core']);
 w=L.weekMuscles([lg('2026-12-01','bench',7)],get,'2026-12-03');assert.equal(w.levels.chest,3,'7+ sets is full brightness');
 assert.equal(L.weekMuscles([lg('2026-12-05','bench',3)],get,'2026-12-03').trained.length,0,'future-dated logs are ignored');
 const all=[lg('2026-12-01','bench',3),lg('2026-12-01','row',3),lg('2026-12-01','ohp',3),lg('2026-12-02','curl',3),lg('2026-12-02','squat',3),lg('2026-12-02','plank',3)];
 w=L.weekMuscles(all,get,'2026-12-03');assert.deepEqual(w.missing,[],'all six groups trained: a full week');assert.equal(w.trained.length,6);
 console.log('week map ok');}
