// The script Claude uses to read ideas: it must show the owner's notes and ignore strangers, pull requests and unrelated issues.
const assert=require('assert');
(async()=>{
  const {pick,ideasOf,format,TRUSTED}=await import('../scripts/feedback.mjs');
  const items=require('./fixtures/issues.json');
  const {notes,skipped}=pick(items);
  assert.deepEqual(notes.map(n=>n.number),[7,11],'owner and collaborator notes only');
  assert.equal(skipped.strangers,1);assert.equal(skipped.pullRequests,1);assert.equal(skipped.unrelated,1);
  assert(!TRUSTED.includes('NONE')&&!TRUSTED.includes('CONTRIBUTOR')&&!TRUSTED.includes('FIRST_TIME_CONTRIBUTOR'),'strangers are never trusted');
  const ideas=ideasOf(notes[0].body);assert.equal(ideas.length,2);assert.equal(ideas[1].done,true);assert(/Add a plate calculator\.\nAsk about it/.test(ideas[1].text),'continuation lines are joined');
  const text=format({notes,skipped});
  assert(/#7 +Feedback: The \+ Set button/.test(text)&&/\[ \] \(Workout · Push, 29 Nov, Me\)/.test(text)&&/\[done\] \(Home/.test(text)&&/App: Lifts 1\.2/.test(text),text);
  assert(!/rm -rf/.test(text),'stranger text never reaches Claude');assert(/Skipped: 1 from people who are not collaborators/.test(text));
  assert.equal(format({notes:[],skipped:{strangers:0}}),'No open ideas from the app.');
  // the notes the app writes are the notes the script reads
  const L=require('../logic.js');
  const body=L.feedbackBody([{text:'Line one\nline two',date:'2026-11-29',ctx:'Workout · Push',by:'Me'},{text:'Second idea',date:'2026-11-30',ctx:'Home',by:'Partner'}],'App: Lifts 1.2');
  const back=ideasOf(body);assert.equal(back.length,2);assert.equal(back[0].text,'(Workout · Push, 29 Nov, Me) Line one\nline two');assert.equal(back[1].text,'(Home, 30 Nov, Partner) Second idea');
  console.log('feedback script ok');
})().catch(e=>{console.error(e);process.exit(1);});
