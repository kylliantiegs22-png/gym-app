// Feature checks: week strip, next up, explained progression, deload, muscle insights, library by muscle.
const {chromium,webkit}=require('playwright');const D=require('../data.js');
const URL='http://localhost:8080/';let pass=0,fail=0;
const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL:',m);}};
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const ago=n=>{const d=new Date();d.setDate(d.getDate()-n);return iso(d);};
const R={push:{name:'Push',ex:['bench','dbinc','ohp','latraise','pushdown','ohext']},pull:{name:'Pull',ex:['deadlift','latpull','cablerow','facepull','curl','hammer']},legs:{name:'Legs',ex:['squat','rdl','legpress','legcurl','legext','calf']},full:{name:'Full Body',ex:['squat','bench','row','ohp','dbcurl','pushdown']}};
const L=(n,rid,exId,sets)=>({id:'l'+n+exId,date:ago(n),routineId:rid,name:R[rid].name,entries:[{exId,sets:sets.map(([w,r])=>({w,r,done:true}))}]});
const seed=logs=>JSON.stringify({app:'lifts',v:1,active:'p1',profiles:{p1:{name:'Me',routines:R,customEx:[],logs,draft:null},p2:{name:'Partner',routines:R,customEx:[],logs:[],draft:null}}});
async function page(b,logs){const c=await b.newContext({viewport:{width:390,height:844}});const pg=await c.newPage();pg.on('dialog',d=>d.accept());const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.addInitScript(({s})=>{if(!sessionStorage.getItem('__s')){sessionStorage.setItem('__s','1');localStorage.setItem('lifts.v1',s);}},{s:seed(logs)});
  await pg.goto(URL);await pg.waitForSelector('.band');return {pg,c,errs};}
const nav=async(pg,t)=>{await pg.click('#menu');await pg.click('#tabs a[data-tab='+t+']');};
async function run(type,name){
  let b;try{b=await type.launch();}catch(e){console.log('skip',name);return;}
  // 1. week strip + rotation
  {const {pg,c,errs}=await page(b,[L(2,'legs','squat',[[80,10]]),L(0,'push','bench',[[60,10]])]);
   ok(await pg.locator('.week .wd').count()===7,name+' week strip has 7 days');
   ok(await pg.locator('.week .wd.today').count()===1,name+' today is marked');
   ok(await pg.locator('.week .wdot.on').count()>=1,name+' a workout dot is shown');
   ok(/workout/.test(await pg.locator('.weeksum').innerText()),name+' weekly summary');
   const nx=await pg.locator('.nextup .nx-name').innerText();ok(/pull/i.test(nx),name+' next up is Pull after Push ('+nx+')');
   ok(await pg.locator('.nextup svg.figure .m.p').count()>=2,name+' next-up body map is lit');
   await pg.click('[data-act=startnext]');await pg.waitForSelector('.set');ok(/pull/i.test(await pg.locator('h1').innerText()),name+' Start next opens that routine');
   ok(errs.length===0,name+' no JS errors (week) '+errs.join('|'));await c.close();}
  // 2. no history: first routine, no nudge
  {const {pg,c}=await page(b,[]);ok(/push/i.test(await pg.locator('.nextup .nx-name').innerText()),name+' empty history starts at the first routine');
   ok(await pg.locator('.note').count()===0,name+' no muscle nudge with no history');
   await pg.click('[data-act=startnext]');await pg.waitForSelector('.set');ok(/First time/.test(await pg.locator('.why').first().innerText()),name+' first-time reason');await c.close();}
  // 3. explained progression
  {const {pg,c}=await page(b,[L(1,'push','bench',[[100,12],[100,12],[100,12]]),L(1,'push','dbinc',[[30,10],[30,9],[30,9]])]);
   await pg.click('[data-act=start][data-id=push]');await pg.waitForSelector('.set');
   ok(/go up 2.5 kg/i.test(await pg.locator('[data-e="0"] .why').innerText()),name+' bench reason says go up 2.5 kg');
   ok(await pg.inputValue('[data-e="0"] [data-f=w][data-j="0"]')==='102.5',name+' bench opens at 102.5');
   ok(/keep 30 kg until every set reaches 12/i.test(await pg.locator('[data-e="1"] .why').innerText()),name+' dumbbell reason says keep 30 kg');
   await pg.reload();await pg.waitForSelector('.set');ok((await pg.locator('.why').count())>=2,name+' reasons survive a reload (draft)');await c.close();}
  // 4. stall -> deload
  {const {pg,c}=await page(b,[L(21,'push','bench',[[100,10],[100,9],[100,8]]),L(14,'push','bench',[[100,10],[100,9],[100,8]]),L(7,'push','bench',[[100,9],[100,9],[100,8]])]);
   await pg.click('[data-act=start][data-id=push]');await pg.waitForSelector('.set');
   ok(await pg.locator('[data-e="0"] .nudge.deload').count()===1,name+' Deload tag shown');
   ok(await pg.inputValue('[data-e="0"] [data-f=w][data-j="0"]')==='90',name+' deload weight is 90 kg');
   ok(/stalled for 3 sessions/i.test(await pg.locator('[data-e="0"] .why').innerText()),name+' stall reason');await c.close();}
  // 5. untrained muscle nudge
  {const {pg,c}=await page(b,[L(10,'push','bench',[[60,10]]),L(9,'push','bench',[[60,10]])]);
   const t=await pg.locator('.note').innerText();ok(/ha(s|ve)n.t had any work/.test(t),name+' nudge shown ('+t.replace(/\n/g,' ')+')');
   ok(/Pull|Legs|Full Body|Push/.test(t),name+' nudge names a routine that trains it');await c.close();}
  // 6. progress: last 7 days
  {const {pg,c}=await page(b,[L(0,'push','bench',[[60,10],[60,10],[60,10]])]);await nav(pg,'progress');await pg.waitForSelector('.gsets');
   ok(await pg.locator('.gsets .gset').count()===6,name+' six muscle groups listed');
   const chest=await pg.locator('.gset',{hasText:'Chest'}).innerText();ok(/3/.test(chest),name+' chest shows 3 sets ('+chest.replace(/\n/g,' ')+')');
   ok(await pg.locator('.fig svg.figure .m.p').count()>=2,name+' trained muscles are lit on the body map');await c.close();}
  // 7. library: tap a muscle
  {const {pg,c}=await page(b,[]);await nav(pg,'exercises');await pg.waitForSelector('.exrow');const total=await pg.locator('.exrow').count();
   await pg.click('details.bymuscle summary');await pg.waitForSelector('svg.figure [data-m=chest]');
   await pg.locator('svg.figure [data-m=chest]').first().click();await pg.waitForSelector('[data-act=exmclear]');
   const want=D.BUILTIN.filter(e=>e.primary.includes('chest')).length,got=await pg.locator('.exrow').count();
   ok(got===want&&got<total,name+' tapping chest lists '+want+' chest exercises (got '+got+')');
   await pg.selectOption('#exmuscle','quads');const q=D.BUILTIN.filter(e=>e.primary.includes('quads')).length;ok((await pg.locator('.exrow').count())===q,name+' choosing quads via the list');
   await pg.click('[data-act=exmclear]');ok((await pg.locator('.exrow').count())===total,name+' clearing the muscle filter restores the list');await c.close();}
  // 8. routines page body maps
  {const {pg,c}=await page(b,[]);await nav(pg,'routines');await pg.waitForSelector('.card');ok(await pg.locator('.card .nx-fig svg.figure').count()===4,name+' each routine has a body map');await c.close();}
  // 9. ideas for Claude
  {const {pg,c,errs}=await page(b,[]);
   await pg.evaluate(()=>{window.__opened=[];window.open=u=>{window.__opened.push(u);return null;};});
   await pg.click('[data-act=startnext]');await pg.waitForSelector('.set');
   await pg.fill('[data-e="0"] [data-f=w][data-j="0"]','61');                       // something half-typed on the workout screen
   await pg.click('#idea-btn');await pg.waitForSelector('#idea-dialog[open]');
   ok(/Workout/.test(await pg.locator('#idea-ctx').innerText()),name+' idea box says which screen it is from');
   await pg.click('[data-act=ideasave]');ok(await pg.locator('#idea-dialog[open]').count()===1,name+' empty idea is not saved');
   await pg.fill('#idea-text','The + Set button is too close to the count\nand more room please @someone');await pg.click('[data-act=ideasave]');
   ok(await pg.locator('#idea-dialog[open]').count()===0,name+' idea box closes after saving');
   ok(/push/i.test(await pg.locator('h1').innerText())&&await pg.inputValue('[data-e="0"] [data-f=w][data-j="0"]')==='61',name+' workout screen untouched by noting an idea');
   await pg.click('#idea-btn');await pg.waitForSelector('#idea-dialog[open]');await pg.fill('#idea-text','discard me');await pg.keyboard.press('Escape');
   ok(await pg.locator('#idea-dialog[open]').count()===0,name+' Escape closes the box');
   await nav(pg,'ideas');await pg.waitForSelector('.idea');
   ok(await pg.locator('.idea').count()===1,name+' only the saved idea is listed (Escape did not save)');
   ok(/Workout · Push/.test(await pg.locator('.idea .mute').innerText()),name+' idea remembers the screen ('+(await pg.locator('.idea .mute').innerText())+')');
   await pg.click('#menu');await pg.click('#tabs .side-idea');await pg.waitForSelector('#idea-dialog[open]');await pg.fill('#idea-text','Add a plate calculator');await pg.click('[data-act=ideasave]');
   await pg.waitForFunction(()=>document.querySelectorAll('.idea').length===2);ok(true,name+' second idea from the side panel');
   await pg.click('[data-act=sendclaude]');
   const url=await pg.evaluate(()=>window.__opened[0]);ok(!!url&&url.startsWith('https://github.com/kylliantiegs22-png/gym-app/issues/new?labels=feedback&title='),name+' send opens a GitHub new-issue link');
   const dec=decodeURIComponent(url||'');ok(/The \+ Set button is too close/.test(dec)&&/Add a plate calculator/.test(dec)&&/lifts-feedback:v1/.test(dec),name+' link carries both ideas');
   ok(/Workout · Push/.test(dec)&&!/@someone/.test(dec),name+' link has the screen and defuses @mentions');
   ok(!/62\.5|"profiles"|logs/.test(dec),name+' no workout data in the link');
   ok(await pg.locator('.note:has-text("Did you press Submit")').count()===1,name+' asks whether it was submitted');
   await pg.click('[data-act=sentyes]');await pg.waitForSelector('h2:has-text("Sent (2)")');ok(await pg.locator('h2:has-text("To send (0)")').count()===1,name+' both ideas marked as sent');
   await pg.reload();await pg.waitForSelector('.idea');ok(await pg.locator('.idea').count()===2,name+' ideas survive a reload');
   const st=await pg.evaluate(()=>JSON.parse(localStorage.getItem('lifts.v1')));ok(Array.isArray(st.ideas)&&st.ideas.length===2,name+' ideas are part of the saved data (and so of the backup)');
   await pg.locator('.idea').first().locator('[data-act=ideaedit]').click();await pg.waitForSelector('#idea-dialog[open]');await pg.fill('#idea-text','Edited idea');await pg.click('[data-act=ideasave]');
   await pg.waitForSelector('h2:has-text("To send (1)")');ok(true,name+' editing a sent idea makes it ready to send again');
   await pg.locator('.idea').first().locator('[data-act=ideadel]').click();await pg.waitForSelector('h2:has-text("To send (0)")');ok(true,name+' delete');
   ok(errs.length===0,name+' no JS errors (ideas) '+errs.join('|'));await c.close();}
  // 10. many ideas: only as many as fit one link are sent
  {const {pg,c}=await page(b,[]);await pg.evaluate(()=>{
     const s=JSON.parse(localStorage.getItem('lifts.v1'));s.ideas=Array.from({length:40},(_,i)=>({id:'n'+i,text:'Idea '+i+' '+'long words '.repeat(30),date:'2026-11-29',ctx:'Home',by:'Me',sent:false}));localStorage.setItem('lifts.v1',JSON.stringify(s));});
   await pg.reload();await nav(pg,'ideas');await pg.waitForSelector('.idea');await pg.evaluate(()=>{window.__opened=[];window.open=u=>{window.__opened.push(u);return null;};});await pg.click('[data-act=sendclaude]');
   const u=await pg.evaluate(()=>window.__opened[0]);ok(u&&u.length<=7000,name+' link stays under the length limit ('+(u||'').length+')');
   await pg.click('[data-act=sentyes]');const left=await pg.locator('h2:has-text("To send")').innerText();ok(!/\(0\)/.test(left),name+' ideas that did not fit stay to send ('+left+')');await c.close();}
  // 11. beat last time
  {const {pg,c,errs}=await page(b,[L(1,'push','bench',[[100,12],[100,12],[100,12]])]);
   await pg.evaluate(()=>{});await pg.click('[data-act=start][data-id=push]');await pg.waitForSelector('.set');
   const g0=pg.locator('[data-e="0"] .ghost[data-j="0"]');
   ok(/Last time 100 × 12/.test(await g0.innerText()),name+' each set shows what you did last time ('+await g0.innerText()+')');
   ok(await pg.locator('[data-e="1"] .ghost').count()===0,name+' an exercise with no history shows no target');
   await pg.fill('[data-e="0"] [data-f=w][data-j="0"]','100');await pg.fill('[data-e="0"] [data-f=r][data-j="0"]','13');
   ok(/^Beating last time · \+1 rep/.test(await g0.innerText())&&(await g0.getAttribute('class')).includes('beat'),name+' lights up while you are beating it ('+await g0.innerText()+')');
   await pg.fill('[data-e="0"] [data-f=r][data-j="0"]','11');ok(!(await g0.getAttribute('class')).includes('beat'),name+' and goes quiet again if you are not');
   await pg.fill('[data-e="0"] [data-f=r][data-j="0"]','13');await pg.click('[data-e="0"] [data-act=chk][data-j="0"]');
   ok(/^Beat last time · \+1 rep/.test(await pg.locator('[data-e="0"] .ghost[data-j="0"]').innerText()),name+' ticked set says it beat last time');
   await pg.fill('[data-e="0"] [data-f=w][data-j="1"]','100');await pg.fill('[data-e="0"] [data-f=r][data-j="1"]','12');await pg.click('[data-e="0"] [data-act=chk][data-j="1"]');
   ok(/^Matches last time/.test(await pg.locator('[data-e="0"] .ghost[data-j="1"]').innerText()),name+' equal sets say matched');
   await pg.fill('[data-e="0"] [data-f=w][data-j="2"]','100');await pg.fill('[data-e="0"] [data-f=r][data-j="2"]','11');await pg.click('[data-e="0"] [data-act=chk][data-j="2"]');
   await pg.click('[data-act=finish]');await pg.waitForSelector('#toast.show');
   ok(/1 of 3 sets beat last time/.test(await pg.locator('#toast').innerText()),name+' finish says how many sets beat last time ('+await pg.locator('#toast').innerText()+')');
   ok(errs.length===0,name+' no JS errors (beat) '+errs.join('|'));await c.close();}
  // 12. appearance: dark by default, switchable, remembered, not part of the backup
  {const {pg,c}=await page(b,[]);const th=()=>pg.evaluate(()=>({t:document.documentElement.dataset.theme,bg:getComputedStyle(document.body).backgroundColor}));
   let t=await th();ok(t.t==='dark'&&t.bg==='rgb(14, 16, 19)',name+' dark graphite is the default ('+JSON.stringify(t)+')');
   await nav(pg,'data');await pg.waitForSelector('[data-act=theme]');ok(/^dark$/i.test(await pg.locator('[data-act=theme][aria-pressed=true]').innerText()),name+' Appearance shows Dark selected');
   await pg.click('[data-act=theme][data-v=light]');t=await th();ok(t.t==='light'&&t.bg==='rgb(244, 245, 247)',name+' Light switches at once ('+JSON.stringify(t)+')');
   await pg.reload();await pg.waitForSelector('.band');t=await th();ok(t.t==='light',name+' the choice is remembered after a reload');
   const st=await pg.evaluate(()=>localStorage.getItem('lifts.v1')||'');ok(!/theme/.test(st),name+' appearance is not part of the backup data');
   await nav(pg,'data');await pg.click('[data-act=theme][data-v=auto]');ok((await th()).t==='auto',name+' Match phone');await c.close();}
  // 13. the week's muscle map on Home
  {const many=(n,exId,k)=>L(n,'push',exId,Array.from({length:k},()=>[50,10]));
   {const {pg,c}=await page(b,[]);
    ok(await pg.locator('.weekmap').count()===1,name+' Home has a "This week" muscle map');
    ok(/Nothing yet this week/.test(await pg.locator('.weekmap').innerText())&&await pg.locator('.weekmap .m.l1, .weekmap .m.l2, .weekmap .m.l3').count()===0,name+' an empty week is a blank map');await c.close();}
   {const {pg,c}=await page(b,[many(0,'bench',3),many(0,'row',8)]);
    ok((await pg.locator('.wm-count b').innerText())==='2',name+' two groups trained (chest, back)');
    const t=await pg.locator('.weekmap').innerText();ok(/Still to hit: .*Legs/i.test(t)&&!/Still to hit: .*Chest/i.test(t),name+' lists the groups still to hit ('+t.replace(/\n/g,' ')+')');
    ok(await pg.locator('.weekmap .m.l1').count()>0&&await pg.locator('.weekmap .m.l3').count()>0,name+' muscles glow at different strengths (3 sets dim, 8 sets bright)');
    ok(/Chest/.test(await pg.locator('.weekmap svg.figure').getAttribute('aria-label')),name+' the map has a text description');
    ok(await pg.locator('.weekmap.full').count()===0,name+' not a full week yet');await c.close();}
   {const {pg,c}=await page(b,[many(0,'bench',3),many(0,'row',3),many(0,'ohp',3),many(0,'curl',3),many(0,'squat',3),L(0,'full','plank',[[0,40],[0,40],[0,40]])]);
    ok(await pg.locator('.weekmap.full').count()===1&&/Full week/i.test(await pg.locator('.weekmap').innerText()),name+' all six groups trained is a full week');
    ok(await pg.locator('.weekmap.celebrate').count()===1,name+' the full-week glow plays the first time');
    await pg.reload();await pg.waitForSelector('.weekmap');ok(await pg.locator('.weekmap.celebrate').count()===0&&await pg.locator('.weekmap.full').count()===1,name+' but only once that week');await c.close();}}
  // 14. glow-up after a workout
  {const {pg,c}=await page(b,[]);await pg.click('[data-act=startnext]');await pg.waitForSelector('.set');
   await pg.fill('[data-e="0"] [data-f=w][data-j="0"]','60');await pg.fill('[data-e="0"] [data-f=r][data-j="0"]','10');await pg.click('[data-e="0"] [data-act=chk][data-j="0"]');
   await pg.click('[data-act=finish]');await pg.waitForSelector('.weekmap .wm-fresh');
   ok(/Just lit up: Chest/i.test(await pg.locator('.wm-fresh').innerText()),name+' after finishing, Home says which groups just lit up ('+await pg.locator('.wm-fresh').innerText()+')');
   const f=await pg.locator('.weekmap .m.fresh').count();ok(f>=2,name+' the muscles worked are marked to glow up ('+f+' shapes)');
   ok(await pg.evaluate(()=>getComputedStyle(document.querySelector('.weekmap .m.fresh')).animationName)==='glowUp',name+' with the glow-up animation');
   ok(await pg.locator('.weekmap .m.l1').count()>0,name+' and they stay lit afterwards');
   await nav(pg,'progress');await nav(pg,'home');await pg.waitForSelector('.weekmap');ok(await pg.locator('.wm-fresh').count()===0&&await pg.locator('.weekmap .m.fresh').count()===0,name+' the glow-up plays once, not every visit');await c.close();}
  await b.close();}
(async()=>{const list=(process.env.BROWSERS||'chromium,webkit').split(',');if(list.includes('chromium'))await run(chromium,'chromium');if(list.includes('webkit'))await run(webkit,'webkit');console.log(`features: pass ${pass} fail ${fail}`);process.exit(fail?1:0);})();
