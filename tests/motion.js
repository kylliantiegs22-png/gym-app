// Motion and frosted glass: animations run, switch off under "reduce motion", and never move the layout.
const {chromium}=require('playwright');
const URL='http://localhost:8080/';let pass=0,fail=0;const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL:',m);}};
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const ago=n=>{const d=new Date();d.setDate(d.getDate()-n);return iso(d);};
const R={push:{name:'Push',ex:['bench','dbinc','ohp','latraise','pushdown','ohext']},pull:{name:'Pull',ex:['deadlift','latpull']}};
const logs=[{id:'a',date:ago(2),routineId:'push',name:'Push',entries:[{exId:'bench',sets:[[60,10],[60,10],[60,10]].map(([w,r])=>({w,r,done:true}))}]},{id:'b',date:ago(0),routineId:'pull',name:'Pull',entries:[{exId:'latpull',sets:[[40,10],[40,10]].map(([w,r])=>({w,r,done:true}))}]}];
const seed=JSON.stringify({app:'lifts',v:1,active:'p1',profiles:{p1:{name:'Me',routines:R,customEx:[],logs,draft:null},p2:{name:'Partner',routines:R,customEx:[],logs:[],draft:null}},ideas:[]});
async function open(b,reduced){const c=await b.newContext({viewport:{width:390,height:844},reducedMotion:reduced?'reduce':'no-preference'});const pg=await c.newPage();pg.on('dialog',d=>d.accept());
  await pg.addInitScript(({s})=>{if(!sessionStorage.getItem('__s')){sessionStorage.setItem('__s','1');localStorage.setItem('lifts.v1',s);}},{s:seed});await pg.goto(URL);await pg.waitForSelector('.band');return {pg,c};}
const anims=pg=>pg.evaluate(()=>document.getAnimations().filter(a=>a.playState==='running').map(a=>a.animationName||a.constructor.name));
(async()=>{const b=await chromium.launch();
  let heights={};
  for(const reduced of [false,true]){
    const {pg,c}=await open(b,reduced);const tag=reduced?'reduced motion':'normal motion';
    // page enter: the content slides in, then settles
    const running=await anims(pg);
    ok(reduced?running.length===0:running.some(n=>/enter|slideIn|rowIn|dotIn/.test(n)),tag+': page-enter animation '+(reduced?'is off':'runs')+' ('+running.slice(0,4).join(',')+')');
    await pg.waitForTimeout(1300);ok((await anims(pg)).length===0,tag+': everything settles');
    heights[tag]=await pg.evaluate(()=>({main:document.querySelector('main').scrollHeight,rows:[...document.querySelectorAll('.rrow')].map(r=>Math.round(r.getBoundingClientRect().height)),band:Math.round(document.querySelector('.band').getBoundingClientRect().height)}));
    // tick a set: it stamps
    await pg.click('[data-act=startnext]');await pg.waitForSelector('.set');await pg.waitForTimeout(500);
    await pg.fill('[data-e="0"] [data-f=w][data-j="0"]','60');await pg.fill('[data-e="0"] [data-f=r][data-j="0"]','8');await pg.click('[data-e="0"] [data-act=chk][data-j="0"]');
    await pg.waitForSelector('[data-e="0"] .chk.on');const popped=await pg.locator('[data-e="0"] .chk.pop').count(),name=await pg.evaluate(()=>getComputedStyle(document.querySelector('.chk.pop')||document.body).animationName);
    ok(popped===1,tag+': the ticked set gets the stamp class');ok(reduced?name==='none':name==='stamp',tag+': stamp animation '+(reduced?'is off':'runs')+' ('+name+')');
    // only the newly ticked set stamps, not every tick on screen
    await pg.fill('[data-e="0"] [data-f=w][data-j="1"]','60');await pg.fill('[data-e="0"] [data-f=r][data-j="1"]','8');await pg.click('[data-e="0"] [data-act=chk][data-j="1"]');await pg.waitForSelector('[data-e="0"] [data-j="1"].chk.on');
    ok(await pg.locator('.chk.pop').count()===1,tag+': only the set just ticked stamps');
    // rest bar slides in and pulses
    await pg.waitForSelector('#rest:not([hidden])');const rest=await pg.evaluate(()=>({a:getComputedStyle(document.querySelector('#rest')).animationName,p:getComputedStyle(document.querySelector('#rest span'),'::before').animationName}));
    ok(reduced?(rest.a==='none'&&rest.p==='none'):(rest.a==='restIn'&&rest.p==='pulse'),tag+': rest bar motion '+(reduced?'is off':'runs')+' ('+rest.a+', '+rest.p+')');
    await c.close();}
  ok(JSON.stringify(heights['normal motion'])===JSON.stringify(heights['reduced motion']),'animations never change the layout (same heights with and without motion): '+JSON.stringify(heights['normal motion']));
  // frosted glass
  {const {pg,c}=await open(b,true);const g=await pg.evaluate(()=>({bar:getComputedStyle(document.querySelector('#bar')).backdropFilter,scrim:getComputedStyle(document.querySelector('#scrim')).backdropFilter,toast:getComputedStyle(document.querySelector('#toast')).backdropFilter}));
   ok(/blur/.test(g.scrim)&&/blur/.test(g.toast),'menu backdrop and toast are frosted ('+JSON.stringify(g)+')');
   const top=await pg.evaluate(()=>getComputedStyle(document.querySelector('#bar')).backgroundColor);ok(/^rgb\(\d+, \d+, \d+\)$/.test(top),'top bar is solid at the top of the page, so it joins the header band ('+top+')');
   await pg.evaluate(()=>window.scrollTo(0,300));await pg.waitForTimeout(400);const sc=await pg.evaluate(()=>({bg:getComputedStyle(document.querySelector('#bar')).backgroundColor,bf:getComputedStyle(document.querySelector('#bar')).backdropFilter}));
   ok(/rgba/.test(sc.bg)&&/blur/.test(sc.bf),'top bar turns frosted once content scrolls under it ('+sc.bg+', '+sc.bf+')');
   await pg.evaluate(()=>window.scrollTo(0,0));await pg.waitForTimeout(400);ok(/^rgb\(\d+, \d+, \d+\)$/.test(await pg.evaluate(()=>getComputedStyle(document.querySelector('#bar')).backgroundColor)),'and solid again at the top');
   await pg.click('#idea-btn');await pg.waitForSelector('#idea-dialog[open]');const bd=await pg.evaluate(()=>getComputedStyle(document.querySelector('#idea-dialog'),'::backdrop').backdropFilter);ok(/blur/.test(bd),'the note box blurs the screen behind it ('+bd+')');await c.close();}
  await b.close();console.log(`motion: pass ${pass} fail ${fail}`);process.exit(fail?1:0);})();
