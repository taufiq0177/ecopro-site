/* Reads the LIVE published sheet and reports which column each field landed on.

   This exists because of 2026-09-02. ETC renamed five headings at once, "Papar" became
   "Display on site?", and because Papar is one of the three columns the sheet is refused
   without, the whole activities section vanished from kebunabi.com. Nothing errored. There was
   no way to tell that from the outside except by noticing the section had gone.

   Run this and it says, in one screen, whether the live sheet is still readable and which
   heading answered for each field:

     node tools/check-sheet-headings.js

   Pass a local CSV file to check a heading row before pasting it into the sheet, or to prove
   this script really does report a missing column rather than always saying everything is fine:

     node tools/check-sheet-headings.js some-headings.csv

   Exit code 1 means the site is currently showing no activities at all. Use it after any
   heading change in the sheet, before wondering what happened.

   It drives the SHIPPING matcher, pulled out of index.html rather than reimplemented, so it
   cannot drift into disagreeing with the page it is meant to describe. */
const fs = require('fs');
const path = require('path');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const m = html.match(/<script>\n\/\* Activities\.[\s\S]*?<\/script>/);
if (!m) { console.error('could not find the activities script in index.html'); process.exit(2); }
const src = m[0].replace(/^<script>/, '').replace(/<\/script>$/, '');

const sheet = (src.match(/var SHEET = '([^']+)'/) || [])[1];
if (!sheet) { console.error('could not find the sheet URL in index.html'); process.exit(2); }

/* The renderer keeps everything inside one IIFE, which is right for the page and unhelpful here,
   so the three pieces this needs are handed out through a global. Nothing else is touched. */
const hook = src.replace(/\}\)\(\);\s*$/, '  globalThis.__acts = { COL: COL, norm: norm, colAt: colAt };\n})();\n');
if (hook === src) { console.error('could not hook into the activities script'); process.exit(2); }

// enough of a DOM that the script loads and then does nothing
const noop = () => ({ hidden: true, querySelector: () => ({ appendChild(){}, children: [],
  set textContent(v){}, get textContent(){ return ''; }, classList: { add(){} } }) });
global.document = { getElementById: noop, createElement: () => ({ appendChild(){}, children: [],
  attrs: {}, classList: { add(){} }, addEventListener(){}, set textContent(v){}, get textContent(){ return ''; } }),
  querySelector: () => null, addEventListener(){} };
global.localStorage = { getItem: () => 'bm' };
const realFetch = globalThis.fetch;           // keep the real one before the stub goes in
global.fetch = () => new Promise(() => {});   // never resolves, so the script cannot render

new Function(hook)();
const { COL, norm, colAt } = globalThis.__acts;

function parseHeaderRow(text){
  var row = [], field = '', quoted = false, i = 0;
  text = String(text).replace(/^﻿/, '');
  while (i < text.length){
    var c = text.charAt(i);
    if (quoted){
      if (c === '"'){ if (text.charAt(i+1) === '"'){ field += '"'; i += 2; continue; } quoted = false; i++; continue; }
      field += c; i++; continue;
    }
    if (c === '"'){ quoted = true; i++; continue; }
    if (c === ','){ row.push(field); field = ''; i++; continue; }
    if (c === '\n' || c === '\r') break;
    field += c; i++;
  }
  row.push(field);
  return row;
}

(async () => {
  const local = process.argv[2];
  const res = local ? fs.readFileSync(local, 'utf8') : await fetch2(sheet + '&t=' + Date.now());
  const heads = parseHeaderRow(res);
  const normed = heads.map(norm);
  const taken = [], at = {};
  Object.keys(COL).forEach(k => { at[k] = colAt(normed, COL[k], taken); });

  const REQUIRED = ['tajukBm', 'papar', 'status'];
  const width = Math.max(...Object.keys(COL).map(k => k.length));
  console.log('\nsheet: ' + (local ? local : sheet.slice(0, 78) + '...') + '\n');
  console.log('field'.padEnd(width) + '  col  heading in the sheet');
  console.log('-'.repeat(width) + '  ---  ' + '-'.repeat(50));
  let missingRequired = [];
  Object.keys(COL).forEach(k => {
    const j = at[k];
    const req = REQUIRED.indexOf(k) >= 0;
    if (j < 0 && req) missingRequired.push(k);
    const mark = j < 0 ? (req ? 'MISSING, REQUIRED' : 'missing, optional') : heads[j].slice(0, 60);
    console.log(k.padEnd(width) + '  ' + String(j < 0 ? '-' : j).padStart(3) + '  ' + mark);
  });

  const unused = heads.map((h, i) => taken[i] ? null : h).filter(Boolean);
  if (unused.length) console.log('\ncolumns the site ignores: ' + unused.map(h => '"' + h.slice(0,40) + '"').join(', '));

  if (missingRequired.length){
    console.log('\nTHE ACTIVITIES SECTION IS HIDDEN RIGHT NOW.');
    console.log('Required column(s) not recognised: ' + missingRequired.join(', '));
    console.log('Fix by renaming the heading in the sheet, or by adding the new name to COL in index.html.');
    process.exit(1);
  }
  console.log('\nAll required columns found. The section will render.');
})();

/* The renderer's own fetch is stubbed out above so it cannot render, so this uses the real one
   that was put aside first. A dead sheet is reported as itself rather than as a missing column. */
async function fetch2(url){
  let res;
  try { res = await realFetch(url); }
  catch (e) { console.error('could not reach the sheet: ' + e.message); process.exit(2); }
  if (!res.ok) { console.error('the sheet returned HTTP ' + res.status); process.exit(2); }
  return res.text();
}
