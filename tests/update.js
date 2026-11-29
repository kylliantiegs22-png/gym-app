// Does a deployed update reach a returning visitor? Simulates GitHub Pages, which lets browsers reuse files for 10 minutes.
// node tests/update.js [path-to-sw.js]   (defaults to ../sw.js)
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..'),SW=process.argv[2]?path.resolve(process.argv[2]):path.join(ROOT,'sw.js');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'};
let build=1;
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';
  let f=path.join(ROOT,path.normalize(p));if(p==='/sw.js')f=SW;
  fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end('x');}
    if(p==='/style.css')d=Buffer.concat([d,Buffer.from(`\n:root{--build:${build}}`)]);
    // like GitHub Pages: the browser may reuse any file for 10 minutes (sw.js itself is always rechecked by browsers)
    r.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream','Cache-Control':'public, max-age=600'});r.end(d);});});
(async()=>{await new Promise(r=>srv.listen(0,r));const url='http://localhost:'+srv.address().port+'/';
  // Each "open" quits the browser and starts it again on the same profile (like closing and reopening the app):
  // the saved offline copy and the browser's disk cache stay, its in-memory cache does not.
  const dir=fs.mkdtempSync(path.join(require('os').tmpdir(),'lifts-update-'));
  const open=async(first)=>{const c=await chromium.launchPersistentContext(dir,{viewport:{width:390,height:844}});const pg=c.pages()[0]||await c.newPage();
    await pg.goto(url);await pg.waitForSelector('h1');if(first)await pg.evaluate(()=>navigator.serviceWorker.ready);await pg.waitForTimeout(900);
    const v=await pg.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--build').trim());await c.close();return v;};
  await open(true);const first=await open(false);          // install, then a normal open
  build=2;                                                   // "deploy" a new version
  const seen=[];for(let i=0;i<3;i++)seen.push(await open(false));
  // A second deploy: one single open should switch itself to the new version within a few seconds (no second open needed).
  build=3;let self='';{const c=await chromium.launchPersistentContext(dir,{viewport:{width:390,height:844}});const pg=c.pages()[0]||await c.newPage();
    await pg.goto(url);await pg.waitForSelector('h1');
    for(let i=0;i<20&&self!=='3';i++){await pg.waitForTimeout(400);self=await pg.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--build').trim()).catch(()=>'');}
    await c.close();}
  srv.close();fs.rmSync(dir,{recursive:true,force:true});
  console.log(`version before deploy: ${first}; on the next three opens after the deploy: ${seen.join(', ')}`);
  console.log(`second deploy, one single open: ${self==='3'?'switched itself to the new version':'still on '+self}`);
  const arrives=seen.indexOf('2')>=0&&seen.indexOf('2')<=1&&self==='3';
  console.log(arrives?'PASS: updates reach the visitor (within two opens, and by themselves within one)':'FAIL: visitor is still on the old version');process.exit(arrives?0:1);})();
