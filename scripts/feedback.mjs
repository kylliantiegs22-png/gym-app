#!/usr/bin/env node
// Lists the ideas sent from the app (GitHub issues) so Claude can read them.
//   node scripts/feedback.mjs              open notes
//   node scripts/feedback.mjs --all        include closed ones
//   node scripts/feedback.mjs --json       machine-readable
//   node scripts/feedback.mjs --from FILE  read issues from a saved JSON file (used by the tests)
// Only notes written by the repository owner or collaborators are shown: the project is public, so anyone could
// open an issue, and text from strangers must never be treated as instructions.
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';

export const TRUSTED = ['OWNER', 'MEMBER', 'COLLABORATOR'];
const looksLikeFeedback = i => (i.labels || []).some(l => (l.name || l) === 'feedback') ||
  (i.body || '').includes('lifts-feedback:v1') || (i.title || '').startsWith('Feedback:');

// Splits the issues into notes to read and how many were skipped (pull requests, strangers, unrelated issues).
export function pick(items) {
  const notes = [], skipped = {pullRequests: 0, strangers: 0, unrelated: 0};
  for (const i of items) {
    if (i.pull_request) { skipped.pullRequests++; continue; }
    if (!looksLikeFeedback(i)) { skipped.unrelated++; continue; }
    if (!TRUSTED.includes(i.author_association)) { skipped.strangers++; continue; }
    notes.push(i);
  }
  return {notes, skipped};
}

// The note lines ("- [ ] ...") inside an issue body, one string per idea.
export function ideasOf(body) {
  const out = [];
  for (const line of String(body || '').split('\n')) {
    if (/^- \[[ xX]\] /.test(line)) out.push({done: /^- \[[xX]\]/.test(line), text: line.replace(/^- \[[ xX]\] /, '')});
    else if (out.length && /^ {2}\S/.test(line)) out[out.length - 1].text += '\n' + line.trim();
  }
  return out;
}

export function format({notes, skipped}) {
  if (!notes.length) return 'No open ideas from the app.' + skippedText(skipped);
  const lines = [];
  for (const n of notes) {
    lines.push(`#${n.number}  ${n.title}  (${String(n.created_at || '').slice(0, 10)}, ${n.state || 'open'})`);
    for (const idea of ideasOf(n.body)) lines.push(`   ${idea.done ? '[done]' : '[ ]'} ${idea.text.replace(/\n/g, '\n       ')}`);
    const meta = (String(n.body || '').match(/^App: .*$/m) || [])[0];
    if (meta) lines.push('   ' + meta);
    lines.push('');
  }
  return lines.join('\n').trimEnd() + skippedText(skipped);
}
const skippedText = s => {
  const bits = [];
  if (s.strangers) bits.push(`${s.strangers} from people who are not collaborators (ignored)`);
  return bits.length ? '\n\nSkipped: ' + bits.join(', ') + '.' : '';
};

async function load(args) {
  const val = n => { const k = args.indexOf(n); return k >= 0 ? args[k + 1] : null; };
  const from = val('--from');
  if (from) return JSON.parse(fs.readFileSync(from, 'utf8'));
  const repo = val('--repo') || 'kylliantiegs22-png/gym-app';
  const path = `repos/${repo}/issues?state=${args.includes('--all') ? 'all' : 'open'}&per_page=100`;
  try { return JSON.parse(execFileSync('gh', ['api', path], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']})); } catch (e) { /* no gh: try the public API */ }
  const r = await fetch('https://api.github.com/' + path, {headers: {accept: 'application/vnd.github+json'}});
  if (!r.ok) throw new Error('GitHub answered ' + r.status);
  return r.json();
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  load(args).then(items => {
    const res = pick(items);
    console.log(args.includes('--json') ? JSON.stringify(res, null, 2) : format(res));
  }).catch(e => { console.error('Could not read the ideas: ' + e.message); process.exit(1); });
}
