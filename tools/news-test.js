/* Tests the news renderer that ships, pulled out of index.html rather than copied.
   Covers the sheet rules ETC are told about in their how-to: only ticked rows show, an empty
   row or a row with no words is skipped, a row with no photo still shows, newest first, the
   photo cell takes one or many links, and a renamed heading still matches.
   Run: node tools/news-test.js   (exit 1 on any failure) */
const fs = require('fs');
const path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const m = html.match(/<script>\n\/\* News\.[\s\S]*?<\/script>/);
if (!m) { console.log('FAIL: could not find the news script'); process.exit(1); }
const src = m[0].replace(/^<script>/, '').replace(/<\/script>$/, '');
const hook = src.replace(/\}\)\(\);\s*$/, '  globalThis.__news = { toRows, posts, photos, photoUrl, parseDate, ticked };\n})();\n');
if (hook === src) { console.log('FAIL: could not hook the news script'); process.exit(1); }

global.document = { getElementById: () => ({ querySelector: () => null, hidden: true }),
                    querySelector: () => null, addEventListener(){} };
global.window = {};
global.localStorage = { getItem: () => null };
global.fetch = () => new Promise(() => {});      // never resolves: render is not under test here
global.AbortController = class { abort(){} };
eval(hook);
const N = globalThis.__news;

let fails = 0;
const check = (name, ok, got) => { console.log((ok ? '  PASS  ' : '  FAIL  ') + name + (ok ? '' : '  got: ' + JSON.stringify(got))); if (!ok) fails++; };
const q = v => '"' + String(v).replace(/"/g, '""') + '"';
const csv = (head, rows) => [head.map(q).join(',')].concat(rows.map(r => r.map(q).join(','))).join('\r\n');

const HEAD = ['Display on site?', 'Date', 'Title (BM)', 'Title (EN)', 'Text (BM)', 'Text (EN)',
              'Photos (Google Drive links, one per line)', 'Facebook link'];
const D1 = 'https://drive.google.com/file/d/1Jt9qemYZSFJ99ih5BBfaIVLKQVUV1xj6/view';
const D2 = 'https://drive.google.com/open?id=1yExB2a2LQtcTXAuIlU1Ita4AtIihQXnK';

console.log('1. the live heading row');
const rows = N.toRows(csv(HEAD, [
  ['TRUE', '2026-11-07', 'Older', 'Older EN', 'teks lama', 'old text', D1, 'https://www.facebook.com/x'],
  ['', '', '', '', '', '', '', ''],                                   // empty row
  ['FALSE', '2026-12-01', 'Unticked', '', 'should not show', '', D1, ''],   // unticked
  ['TRUE', '2026-11-28', '', '', 'tiada tajuk, tiada gambar', '', '', ''],  // no title, no photo
  ['TRUE', '2026-12-05', 'Kosong', '', '', '', D1, ''],                // title only: still shows
  ['TRUE', '2026-12-06', '', '', '', '', D1, ''],                      // photo only: skipped
]));
check('sheet recognised', !!rows, rows);
const p = N.posts(rows);
check('only ticked rows with words show (3)', p.length === 3, p.map(r => r.tajukBm || r.teksBm));
check('newest first', p[0].tajukBm === 'Kosong' && p[1].teksBm.indexOf('tiada') === 0 && p[2].tajukBm === 'Older', p.map(r => r.tarikh));
check('unticked row hidden', !p.some(r => r.tajukBm === 'Unticked'), null);
check('row with no photo kept', N.photos(p[1].gambar).length === 0, p[1].gambar);

console.log('2. photo cell');
check('two links on two lines', N.photos(D1 + '\n' + D2).length === 2, N.photos(D1 + '\n' + D2));
check('two links with a comma', N.photos(D1 + ', ' + D2).length === 2, null);
check('junk dropped', N.photos('gambar.jpg\njavascript:alert(1)\n' + D1).length === 1, null);
check('drive link to image address', N.photoUrl(D2, 600) === 'https://drive.google.com/thumbnail?id=1yExB2a2LQtcTXAuIlU1Ita4AtIihQXnK&sz=w600', N.photoUrl(D2, 600));

console.log('3. dates and ticks');
const d = s => { const x = N.parseDate(s); return x && [x.getFullYear(), x.getMonth() + 1, x.getDate()].join('-'); };
check('2026-11-28', d('2026-11-28') === '2026-11-28', d('2026-11-28'));
check('28/11/2026', d('28/11/2026') === '2026-11-28', d('28/11/2026'));
check('28 November 2026', d('28 November 2026') === '2026-11-28', d('28 November 2026'));
check('7th November 2026', d('7th November 2026') === '2026-11-7', d('7th November 2026'));
check('28 Disember 2026', d('28 Disember 2026') === '2026-12-28', d('28 Disember 2026'));
check('rubbish is no date', N.parseDate('next week') === null, null);
check('ticks: TRUE ya yes x', ['TRUE', 'ya', 'Yes', 'x'].every(N.ticked), null);
check('not ticks: FALSE blank no', !['FALSE', '', 'no', 'tidak'].some(N.ticked), null);

console.log('4. renamed headings');
const r2 = N.toRows(csv(['Papar', 'Tarikh', 'Tajuk', 'Tajuk (EN)', 'Teks', 'Teks (EN)', 'Gambar', 'Facebook'],
  [['TRUE', '1/12/2026', 'Satu', 'One', 'BM', 'EN', D1, 'https://facebook.com/y']]));
check('Malay headings still read', r2 && r2[0].tajukEn === 'One' && r2[0].teksBm === 'BM' && r2[0].pautan.indexOf('facebook') > 0, r2 && r2[0]);
check('not the news tab -> null', N.toRows('<!DOCTYPE html><html>sign in</html>') === null, null);

console.log(fails ? '\n' + fails + ' FAILED' : '\nALL PASS');
process.exit(fails ? 1 : 0);
