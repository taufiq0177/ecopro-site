/* Tests the activities renderer that actually ships.
   The script is extracted out of index.html rather than copied, so this cannot drift from the
   page. The sheet is stubbed at the fetch boundary, so the CSV reader, the header check, the
   status reading, the expiry rule and the language swap are all exercised for real.
   Run: node tools/acts-test.js */
const fs = require('fs');
const path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const m = html.match(/<script>\n\/\* Activities\.[\s\S]*?<\/script>/);
if (!m) { console.log('FAIL: could not find the activities script'); process.exit(1); }
const src = m[0].replace(/^<script>/, '').replace(/<\/script>$/, '');

const HEAD = ['Papar','Tajuk (BM)','Tarikh mula','Tarikh tamat','Status','Lokasi','Nota (BM)',
              'Link (WhatsApp or web address)','Tajuk (EN)','Nota (EN)',
              'Poster (Google Drive share link)'];
const FIELD = ['papar','tajukBm','mula','tamat','status','lokasi','notaBm','pautan','tajukEn','notaEn','poster'];
const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
const toCsv = rows => [HEAD.map(q).join(',')]
  .concat(rows.map(r => FIELD.map(f => q(r[f])).join(',')))
  .join('\r\n') + '\r\n';

// tiny DOM, enough to record what the real code builds
function mkEl(tag){
  let text = '';
  const attr = n => ({ set(v){ this.attrs[n] = v; }, get(){ return this.attrs[n]; } });
  const el = { tag, className:'', children:[], attrs:{}, parentNode:null, listeners:{},
    // a real DOM drops every child when textContent is assigned, and render() relies on that
    get textContent(){ return text; },
    set textContent(v){ text = String(v); this.children.length = 0; },
    appendChild(c){ c.parentNode = this; this.children.push(c); return c; },
    // the renderer pulls a failed poster back out again, so removal has to be real here
    removeChild(c){ const i = this.children.indexOf(c);
                    if (i >= 0) this.children.splice(i, 1); c.parentNode = null; return c; },
    addEventListener(n, fn){ (this.listeners[n] = this.listeners[n] || []).push(fn); },
    fire(n){ (this.listeners[n] || []).forEach(fn => fn()); },
    querySelector(){ return null; },
    classList:{ add(){} } };
  ['href','target','rel','src','alt','loading','decoding'].forEach(n => {
    Object.defineProperty(el, n, {
      set(v){ this.attrs[n] = v; }, get(){ return this.attrs[n]; }, configurable: true });
  });
  return el;
}

// the poster, if the renderer decided to build one
const figOf = card => card.children.find(c => c.tag === 'figure');
const imgOf = card => { const f = figOf(card); return f && f.children[0]; };
const posterSrc = card => { const i = imgOf(card); return i && i.attrs.src; };

// feed the script a body of CSV over a stubbed fetch and report what it rendered
async function runCsv(body, lang, todayISO, opts){
  opts = opts || {};
  const list = mkEl('div'); const wrap = mkEl('div');
  const sec = { hidden:true, querySelector(s){ return s === '.acts' ? list : wrap; } };
  const RealDate = Date;
  global.Date = class extends RealDate {
    constructor(...a){ if (!a.length) super(todayISO + 'T08:00:00'); else super(...a); }
    static now(){ return new RealDate(todayISO + 'T08:00:00').getTime(); }
  };
  let asked = null;
  global.fetch = (url) => {
    asked = url;
    if (opts.reject) return Promise.reject(new Error('network'));
    return Promise.resolve({ ok: opts.status ? opts.status < 400 : true, status: opts.status || 200,
      text: () => Promise.resolve(body) });
  };
  const handlers = [];
  // the menu link for the activities section, which the renderer shows and hides along with it
  const navLi = mkEl('li'), navA = mkEl('a');
  navLi.appendChild(navA); navLi.hidden = true;
  global.document = { getElementById:()=>sec, createElement:mkEl,
    querySelector: (sel) => sel === '.mainnav a[href="#aktiviti"]' ? navA : null,
    addEventListener(n, fn){ handlers.push(fn); } };
  global.localStorage = { getItem:()=> lang === 'en' ? 'en' : 'bm' };
  let code = src;
  if (opts.noForm){
    code = code.replace(/var FORM = '[^']*';/, "var FORM = '';")
               .replace(/var FORM_ACT = '[^']*';/, "var FORM_ACT = '';");
  }
  if (opts.form){
    code = code.replace(/var FORM = '[^']*';/, "var FORM = " + JSON.stringify(opts.form) + ";")
               .replace(/var FORM_ACT = '[^']*';/, "var FORM_ACT = " + JSON.stringify(opts.act) + ";");
    // a silent no-op here would test nothing at all, so refuse rather than pass
    if (!code.includes(JSON.stringify(opts.form))) {
      throw new Error('the FORM constants are no longer where the test expects');
    }
  }
  new Function(code)();
  for (let i = 0; i < 6; i++) await new Promise(r => setTimeout(r, 0));
  global.Date = RealDate;
  return { hidden: sec.hidden, cards: list.children, url: asked, navLi: navLi,
    toggle: async (to) => { handlers.forEach(fn => fn({ detail: to })); await new Promise(r=>setTimeout(r,0)); return list.children; } };
}
const run = (rows, lang, todayISO) => runCsv(toCsv(rows), lang, todayISO);

function dump(c){
  const txt = n => n.children.length ? n.children.map(x=>x.textContent).join(' | ') : n.textContent;
  return c.children.map(n => `${n.tag}.${n.className}="${txt(n)}"${n.attrs.href?' href='+n.attrs.href.slice(0,72):''}`);
}
let pass = 0, fail = 0;
function check(label, cond, extra){ if (cond){ pass++; console.log('  PASS  ' + label); } else { fail++; console.log('  FAIL  ' + label + (extra?'\n        '+extra:'')); } }

const tour = [{papar:'Ya',tajukBm:'Petani Ladies Tour',tajukEn:'Petani Ladies Tour',mula:'2026-09-04',tamat:'2026-09-06',status:'Buka',lokasi:'Kampung Ewa, Langkawi',notaBm:'Nota BM',notaEn:'Note EN',pautan:''}];

(async () => {

console.log('\n1. the real event, Malay, today 2026-09-01');
let r = await run(tour, 'bm', '2026-09-01');
check('section shown', r.hidden === false);
check('one card', r.cards.length === 1);
console.log('       ' + dump(r.cards[0]).join('\n       '));
check('fetches the published sheet over https', /^https:\/\/docs\.google\.com\/spreadsheets\/.*output=csv/.test(r.url), r.url);
check('the URL is bucketed by the minute so a stale browser cache cannot hide an edit', /[?&]t=\d+/.test(r.url), r.url);
check('two loads in the same minute share one cache key', (await run(tour,'bm','2026-09-01')).url === r.url);
check('date range collapses the month', dump(r.cards[0]).some(x=>x.includes('4 - 6 September 2026')));
check('badge is Malay Buka', r.cards[0].children[0].textContent === 'Buka');
check('location chip shown', dump(r.cards[0]).some(x=>x.includes('Kampung Ewa, Langkawi')));

console.log('\n2. same event in English');
r = await run(tour, 'en', '2026-09-01');
check('badge is Open', r.cards[0].children[0].textContent === 'Open');
check('note is English', dump(r.cards[0]).some(x=>x.includes('Note EN')));

console.log('\n3. language toggled AFTER the sheet resolves');
r = await run(tour, 'bm', '2026-09-01');
let after = await r.toggle('en');
check('re-renders into English', after[0].children[0].textContent === 'Open', after[0].children[0].textContent);
after = await r.toggle('bm');
check('and back into Malay', after[0].children[0].textContent === 'Buka');

console.log('\n4. expiry');
check('still shown on its LAST day (6 Sep)', (await run(tour,'bm','2026-09-06')).cards.length === 1);
check('gone the day after (7 Sep)', (await run(tour,'bm','2026-09-07')).hidden === true);
check('shown on opening morning (4 Sep)', (await run(tour,'bm','2026-09-04')).cards.length === 1);

console.log('\n5. postponed ignores the date, cancelled has no button');
const past = (st) => [{papar:'Ya',tajukBm:'X',mula:'2026-01-01',tamat:'2026-01-02',status:st,notaBm:'n'}];
check('Ditangguh survives a past date', (await run(past('Ditangguh'),'bm','2026-09-07')).cards.length === 1);
check('Batal survives a past date',     (await run(past('Batal'),'bm','2026-09-07')).cards.length === 1);
check('Buka does not',                  (await run(past('Buka'),'bm','2026-09-07')).hidden === true);
check('Batal renders no button', !(await run(past('Batal'),'bm','2026-09-07')).cards[0].children.some(c=>c.tag==='a'));
check('Ditangguh button says Tanya kami', (await run(past('Ditangguh'),'bm','2026-09-07')).cards[0].children.some(c=>c.tag==='a'&&c.textContent==='Tanya kami'));

console.log('\n6. status read the way a human types it');
check('"Ditangguh 2 minggu" is still postponed', (await run([{papar:'Ya',tajukBm:'X',mula:'2026-01-01',status:'Ditangguh 2 minggu'}],'bm','2026-09-07')).cards.length === 1);
check('"tangguh" lower case works', (await run([{papar:'Ya',tajukBm:'X',mula:'2026-01-01',status:'tangguh'}],'bm','2026-09-07')).cards.length === 1);
check('"CANCELLED" is Batal', (await run([{papar:'Ya',tajukBm:'X',status:'CANCELLED'}],'bm','2026-09-01')).cards[0].children[0].textContent === 'Batal');
r = await run([{papar:'Ya',tajukBm:'X',status:''}],'bm','2026-09-01');
check('blank status defaults to Buka', r.cards[0].children[0].textContent === 'Buka');
r = await run([{papar:'Ya',tajukBm:'X',status:'Nonsense'}],'bm','2026-09-01');
check('unrecognised status still SHOWS the activity', r.cards.length === 1);

console.log('\n7. hide, blanks and fallbacks');
check('Papar=Tidak hides it', (await run([{papar:'Tidak',tajukBm:'X',status:'Buka'}],'bm','2026-09-01')).hidden === true);
check('blank Papar still shows', (await run([{papar:'',tajukBm:'X',status:'Buka'}],'bm','2026-09-01')).cards.length === 1);
check('blank title skipped',  (await run([{papar:'Ya',tajukBm:'',status:'Buka'}],'bm','2026-09-01')).hidden === true);
check('empty sheet hides section', (await run([],'bm','2026-09-01')).hidden === true);
r = await run([{papar:'Ya',tajukBm:'Judul BM',status:'Buka'}],'en','2026-09-01');
check('English falls back to Malay title', r.cards[0].children[1].textContent === 'Judul BM');
check('undated activity still shows', r.cards.length === 1);

console.log('\n8. hostile input and locale');
r = await run([{papar:'Ya',tajukBm:'<img src=x onerror=alert(1)>',status:'Buka',notaBm:'a "quoted", comma'}],'bm','2026-09-01');
check('markup stays literal text', r.cards[0].children[1].textContent === '<img src=x onerror=alert(1)>');
check('quotes and commas survive the CSV round trip', dump(r.cards[0]).some(x=>x.includes('a "quoted", comma')), dump(r.cards[0]).join(' '));
r = await run([{papar:'Ya',tajukBm:'X',status:'Buka',notaBm:'line one\nline two'}],'bm','2026-09-01');
check('a note with a line break does not split the row', r.cards.length === 1 && dump(r.cards[0]).some(x=>x.includes('line two')));
r = await run([{papar:'Ya',tajukBm:'X',mula:'04/09/2026',tamat:'06/09/2026',status:'Buka'}],'bm','2026-09-01');
check('DD/MM/YYYY parses as 4-6 Sept', dump(r.cards[0]).some(x=>x.includes('4 - 6 September 2026')));
r = await run([{papar:'Ya',tajukBm:'X',status:'Buka',pautan:'javascript:alert(1)'}],'bm','2026-09-01');
check('javascript: link refused, falls back to the registration form',
  r.cards[0].children.find(c=>c.tag==='a').attrs.href.startsWith('https://docs.google.com/forms/'),
  r.cards[0].children.find(c=>c.tag==='a').attrs.href);
r = await run([{papar:'Ya',tajukBm:'X',status:'Buka',pautan:'https://instagram.com/p/abc'}],'bm','2026-09-01');
check('an https link is used as the button', r.cards[0].children.find(c=>c.tag==='a').attrs.href === 'https://instagram.com/p/abc');

console.log('\n9. the sheet itself going wrong');
check('a Google sign-in page is not parsed as data',
  (await runCsv('<!DOCTYPE html><html><head><title>Sign in</title></head><body>Sign in</body></html>','bm','2026-09-01')).hidden === true);
check('a renamed heading bails rather than rendering blanks',
  (await runCsv('Show,Title,Start\r\nYes,X,2026-09-04\r\n','bm','2026-09-01')).hidden === true);
check('a header-only sheet hides the section', (await runCsv(HEAD.join(',') + '\r\n','bm','2026-09-01')).hidden === true);
check('an empty body hides the section', (await runCsv('','bm','2026-09-01')).hidden === true);
check('a network failure hides the section', (await runCsv(toCsv(tour),'bm','2026-09-01',{reject:true})).hidden === true);
check('a 404 hides the section', (await runCsv(toCsv(tour),'bm','2026-09-01',{status:404})).hidden === true);
check('columns reordered by hand still work',
  (await runCsv('Tajuk (BM),Status,Papar,Tarikh mula\r\nX,Buka,Ya,2026-12-01\r\n','bm','2026-09-01')).cards.length === 1);
check('an extra column ETC adds is ignored, not fatal',
  (await runCsv('Papar,Tajuk (BM),Status,Catatan peribadi\r\nYa,X,Buka,rahsia\r\n','bm','2026-09-01')).cards.length === 1);

console.log('\n10. sorting and cap');
r = await run([{papar:'Ya',tajukBm:'B',mula:'2026-12-01',status:'Buka'},{papar:'Ya',tajukBm:'A',mula:'2026-10-01',status:'Buka'},{papar:'Ya',tajukBm:'C',status:'Buka'}],'bm','2026-09-01');
check('sorted by date, undated last', r.cards.map(c=>c.children[1].textContent).join('') === 'ABC', r.cards.map(c=>c.children[1].textContent).join(''));
const many = Array.from({length:20}, (_,i)=>({papar:'Ya',tajukBm:'E'+i,mula:'2026-1'+(i%2)+'-01',status:'Buka'}));
check('capped at 12 cards', (await run(many,'bm','2026-09-01')).cards.length === 12);

console.log('\n11. posters');
const POSTER = id => [{papar:'Ya',tajukBm:'Kursus BSF',tajukEn:'BSF Course',status:'Buka',mula:'2026-12-01',poster:id}];
const DRIVE = 'https://drive.google.com/thumbnail?id=1761AYleYlDJJx5ZrWSakpXB5w8J6FohT&sz=w1200';

r = await run(POSTER('https://drive.google.com/file/d/1761AYleYlDJJx5ZrWSakpXB5w8J6FohT/view?usp=drive_link'),'bm','2026-09-01');
check('a Drive share link becomes a direct image URL', posterSrc(r.cards[0]) === DRIVE, posterSrc(r.cards[0]));
check('the poster is the first thing in the card', r.cards[0].children[0].tag === 'figure');
check('the status badge still follows it', r.cards[0].children[1].textContent === 'Buka');
check('lazy loaded so it never blocks the page', imgOf(r.cards[0]).attrs.loading === 'lazy');
check('decoded off the main thread', imgOf(r.cards[0]).attrs.decoding === 'async');
check('alt text names the activity', imgOf(r.cards[0]).attrs.alt === 'Poster: Kursus BSF', imgOf(r.cards[0]).attrs.alt);

r = await run(POSTER('https://drive.google.com/file/d/1761AYleYlDJJx5ZrWSakpXB5w8J6FohT/view'),'en','2026-09-01');
check('alt text follows the language toggle', imgOf(r.cards[0]).attrs.alt === 'Poster: BSF Course', imgOf(r.cards[0]).attrs.alt);

check('the open?id= form of a Drive link also works',
  posterSrc((await run(POSTER('https://drive.google.com/open?id=1761AYleYlDJJx5ZrWSakpXB5w8J6FohT'),'bm','2026-09-01')).cards[0]) === DRIVE);
check('the uc?export=view form also works',
  posterSrc((await run(POSTER('https://drive.google.com/uc?export=view&id=1761AYleYlDJJx5ZrWSakpXB5w8J6FohT'),'bm','2026-09-01')).cards[0]) === DRIVE);
check('a link with stray spaces around it still works',
  posterSrc((await run(POSTER('  https://drive.google.com/file/d/1761AYleYlDJJx5ZrWSakpXB5w8J6FohT/view  '),'bm','2026-09-01')).cards[0]) === DRIVE);

r = await run(POSTER('https://kebunabi.com/assets/poster.jpg'),'bm','2026-09-01');
check('a poster hosted anywhere else is used as given', posterSrc(r.cards[0]) === 'https://kebunabi.com/assets/poster.jpg');

const noPoster = async v => { const c = (await run(POSTER(v),'bm','2026-09-01')).cards[0]; return !figOf(c); };
check('javascript: is refused', await noPoster('javascript:alert(1)'));
check('data: is refused', await noPoster('data:image/svg+xml,<svg onload=alert(1)>'));
check('plain http is refused', await noPoster('http://example.com/p.jpg'));
check('a pasted sentence is refused', await noPoster('poster ada dalam Google Drive'));
check('a Drive link with no file id in it is refused', await noPoster('https://drive.google.com/drive/my-drive'));
check('a pasted SHEET link is refused rather than shown as an image', await noPoster('https://docs.google.com/spreadsheets/d/e/2PACX-1vRkh6/pub?output=csv'));
check('a blank Poster cell leaves the card alone', await noPoster(''));

r = await run(POSTER('https://drive.google.com/file/d/1761AYleYlDJJx5ZrWSakpXB5w8J6FohT/view'),'bm','2026-09-01');
const card = r.cards[0];
imgOf(card).fire('error');
check('a poster that fails to load is removed entirely', !figOf(card));
check('and the rest of the card survives it', card.children[0].textContent === 'Buka' && card.children[1].textContent === 'Kursus BSF');

check('a sheet with no Poster column at all still renders',
  (await runCsv('Papar,Tajuk (BM),Status\r\nYa,X,Buka\r\n','bm','2026-09-01')).cards.length === 1);
check('and builds no poster for it',
  !figOf((await runCsv('Papar,Tajuk (BM),Status\r\nYa,X,Buka\r\n','bm','2026-09-01')).cards[0]));

console.log('\n12. headings are matched loosely enough for ETC to label their own columns');
const headed = (heads, cells) =>
  heads.map(q).join(',') + '\r\n' + cells.map(q).join(',') + '\r\n';

// the live sheet shape, already covered by every test above, plus the bare originals
check('the original bare "Pautan" heading still works',
  (await runCsv(headed(['Papar','Tajuk (BM)','Status','Pautan'],
                       ['Ya','X','Buka','https://instagram.com/p/abc']),'bm','2026-09-01'))
    .cards[0].children.find(c=>c.tag==='a').attrs.href === 'https://instagram.com/p/abc');

check('the new bare "Link" heading works',
  (await runCsv(headed(['Papar','Tajuk (BM)','Status','Link'],
                       ['Ya','X','Buka','https://instagram.com/p/abc']),'bm','2026-09-01'))
    .cards[0].children.find(c=>c.tag==='a').attrs.href === 'https://instagram.com/p/abc');

check('"Link (WhatsApp or web address)" works',
  (await runCsv(headed(['Papar','Tajuk (BM)','Status','Link (WhatsApp or web address)'],
                       ['Ya','X','Buka','https://instagram.com/p/abc']),'bm','2026-09-01'))
    .cards[0].children.find(c=>c.tag==='a').attrs.href === 'https://instagram.com/p/abc');

check('the bare "Poster" heading still works',
  posterSrc((await runCsv(headed(['Papar','Tajuk (BM)','Status','Poster'],
    ['Ya','X','Buka','https://drive.google.com/file/d/1761AYleYlDJJx5ZrWSakpXB5w8J6FohT/view']),
    'bm','2026-09-01')).cards[0]) === DRIVE);

check('"Poster (Google Drive share link)" works, the heading that was silently dropped before',
  posterSrc((await runCsv(headed(['Papar','Tajuk (BM)','Status','Poster (Google Drive share link)'],
    ['Ya','X','Buka','https://drive.google.com/file/d/1761AYleYlDJJx5ZrWSakpXB5w8J6FohT/view']),
    'bm','2026-09-01')).cards[0]) === DRIVE);

/* A trailing description without brackets IS now accepted, which is a deliberate change from the
   bracket-only rule. ETC writes headings for a person: "Display on site?" and "Location (If not
   at Kebun Abi)" are both real. Insisting on a bracket took the whole section down on 2026-09-02.
   The protection that actually matters is the next check: an exact heading always wins, and a
   column can only be claimed once. */
check('a trailing description with no brackets is accepted',
  posterSrc((await runCsv(headed(['Papar','Tajuk (BM)','Status','Poster gambar aktiviti'],
    ['Ya','X','Buka','https://drive.google.com/file/d/1761AYleYlDJJx5ZrWSakpXB5w8J6FohT/view']),
    'bm','2026-09-01')).cards[0]) === DRIVE);

check('but a plain heading beats a described one, so the described column is left alone',
  posterSrc((await runCsv(headed(['Papar','Tajuk (BM)','Status','Poster notes','Poster'],
    ['Ya','X','Buka','not a link','https://drive.google.com/file/d/1761AYleYlDJJx5ZrWSakpXB5w8J6FohT/view']),
    'bm','2026-09-01')).cards[0]) === DRIVE);

check('an exact name beats a described one when the sheet somehow has both',
  (await runCsv(headed(['Papar','Tajuk (BM)','Status','Link (old)','Link'],
                       ['Ya','X','Buka','https://example.com/wrong','https://example.com/right']),
    'bm','2026-09-01')).cards[0].children.find(c=>c.tag==='a').attrs.href === 'https://example.com/right');

check('"Nota (EN)" is never accepted as "Nota (BM)"',
  !dump((await runCsv(headed(['Papar','Tajuk (BM)','Status','Nota (EN)'],
    ['Ya','X','Buka','EN only']),'bm','2026-09-01')).cards[0]).some(x=>x.includes('EN only')));

check('a sheet whose title column is renamed beyond recognition is refused outright',
  (await runCsv(headed(['Papar','Judul','Status'],['Ya','X','Buka']),'bm','2026-09-01')).hidden === true);

console.log('\n13. the menu link follows the section');
check('menu link is shown once a row renders',
  (await run(tour,'bm','2026-09-01')).navLi.hidden === false);
check('menu link is hidden when every row has expired',
  (await run(tour,'bm','2026-09-07')).navLi.hidden === true);
check('menu link is hidden when the sheet cannot be read',
  (await runCsv('','bm','2026-09-01')).navLi.hidden === true);

console.log('\n14. where the Book button goes');
const FORMURL = 'https://docs.google.com/forms/d/e/1FAKE/viewform';
const ACT = 'entry.123456';
const withForm = (rows, lang, today) => runCsv(toCsv(rows), lang, today, { form: FORMURL, act: ACT });
const hrefOf = c => { const a = c.children.find(x => x.tag === 'a'); return a && a.attrs.href; };

// unconfigured: exactly the behaviour that shipped before, which is what makes it safe to
// upload the page before the form is built
r = await runCsv(toCsv(tour), 'bm', '2026-09-01', { noForm: true });
check('blank out the two constants and the button falls back to WhatsApp, as it shipped',
  hrefOf(r.cards[0]).startsWith('https://wa.me/60124455915?text='), hrefOf(r.cards[0]));

// and the constants that actually ship are the real ones
r = await run(tour, 'bm', '2026-09-01');
check('the shipped page points at the real registration form',
  hrefOf(r.cards[0]).startsWith('https://docs.google.com/forms/d/e/'), hrefOf(r.cards[0]));
check('and names the event in it',
  decodeURIComponent(hrefOf(r.cards[0])).includes('Petani Ladies Tour (4 - 6 September 2026)'),
  hrefOf(r.cards[0]));

r = await withForm(tour, 'bm', '2026-09-01');
let href = hrefOf(r.cards[0]);
check('an open activity goes to the registration form', href.startsWith(FORMURL + '?usp=pp_url&'), href);
check('the form is told which event it is for',
  decodeURIComponent(href.split(ACT + '=')[1]) === 'Petani Ladies Tour (4 - 6 September 2026)',
  href);
check('the dates travel with it, so two runs of one event are told apart',
  href.includes(encodeURIComponent('4 - 6 September 2026')));

r = await withForm(tour, 'en', '2026-09-01');
check('the English card prefills the English date wording',
  decodeURIComponent(hrefOf(r.cards[0]).split(ACT + '=')[1]).includes('September 2026'));

// postponed and full are questions, not registrations
const st = (s2) => [{papar:'Ya',tajukBm:'X',mula:'2026-09-04',status:s2,notaBm:'n'}];
check('a postponed activity still goes to WhatsApp, not the form',
  hrefOf((await withForm(st('Ditangguh'),'bm','2026-09-01')).cards[0]).startsWith('https://wa.me/'));
check('a full activity still goes to WhatsApp, not the form',
  hrefOf((await withForm(st('Penuh'),'bm','2026-09-01')).cards[0]).startsWith('https://wa.me/'));
check('a cancelled activity still has no button at all',
  !(await withForm(st('Batal'),'bm','2026-09-01')).cards[0].children.find(x => x.tag === 'a'));

// the sheet keeps the last word
check('a Link in the sheet overrides the form',
  hrefOf((await runCsv(toCsv([{papar:'Ya',tajukBm:'X',mula:'2026-09-04',status:'Buka',
    pautan:'https://instagram.com/p/abc'}]),'bm','2026-09-01',{form:FORMURL,act:ACT})).cards[0])
    === 'https://instagram.com/p/abc');
check('a junk Link does not override, it falls back to the form',
  hrefOf((await runCsv(toCsv([{papar:'Ya',tajukBm:'X',mula:'2026-09-04',status:'Buka',
    pautan:'javascript:alert(1)'}]),'bm','2026-09-01',{form:FORMURL,act:ACT})).cards[0])
    .startsWith(FORMURL));
check('an activity with no dates still names itself to the form',
  decodeURIComponent(hrefOf((await withForm([{papar:'Ya',tajukBm:'Kelas BSF',status:'Buka'}],
    'bm','2026-09-01')).cards[0]).split(ACT + '=')[1]) === 'Kelas BSF');
check('a title with an ampersand survives the prefill',
  hrefOf((await withForm([{papar:'Ya',tajukBm:'Padi & Ternak',status:'Buka'}],'bm','2026-09-01'))
    .cards[0]).includes(encodeURIComponent('Padi & Ternak')));

console.log('\n15. the headings ETC renamed to on 2026-09-02, read straight off the live sheet');

/* Five headings were renamed at once and the section went silent, because Papar is one of the
   three columns the sheet is refused without. These are the exact strings, quotes and question
   mark included, so this file fails the day the site stops accepting the sheet as it really is. */
const LIVE_HEAD = ['Display on site?','Tajuk (BM)','Tarikh mula','Tarikh tamat','Status',
  'Location (If not at Kebun Abi)','Nota (BM)',
  'Button Link (If not going to route to registration form. start with "https://")',
  'Title (EN)','Note (EN)',
  'Poster (Google Drive share link from folder https://drive.google.com/drive/folders/1-ZIHKE2nq10RHIsp-p_lx6aHth-BN5tX?usp=drive_link)'];
const liveRow = (over) => LIVE_HEAD.map(q).join(',') + '\r\n' +
  ['Ya','Tajuk Melayu','2026-09-04','2026-09-06','Buka','Kampung Ewa, Langkawi','Nota Melayu','',
   'English Title','English Note',
   'https://drive.google.com/file/d/1761AYleYlDJJx5ZrWSakpXB5w8J6FohT/view']
  .map((v,i) => q(over && i in over ? over[i] : v)).join(',') + '\r\n';

let L = await runCsv(liveRow(), 'bm', '2026-09-01');
check('the live sheet renders at all', L.hidden === false && L.cards.length === 1,
  'hidden=' + L.hidden + ' cards=' + L.cards.length);
check('"Location (If not at Kebun Abi)" reaches the card',
  dump(L.cards[0]).some(x => x.includes('Kampung Ewa, Langkawi')), dump(L.cards[0]).join(' '));
check('"Nota (BM)" is used in Malay, not "Note (EN)"',
  dump(L.cards[0]).some(x => x.includes('Nota Melayu')) &&
  !dump(L.cards[0]).some(x => x.includes('English Note')));
check('"Tajuk (BM)" is used in Malay, not "Title (EN)"',
  dump(L.cards[0]).some(x => x.includes('Tajuk Melayu')) &&
  !dump(L.cards[0]).some(x => x.includes('English Title')));
check('"Poster (Google Drive share link from folder ...)" still gives the image',
  posterSrc(L.cards[0]) === DRIVE, String(posterSrc(L.cards[0])));

L = await runCsv(liveRow(), 'en', '2026-09-01');
check('"Title (EN)" and "Note (EN)" are used in English',
  dump(L.cards[0]).some(x => x.includes('English Title')) &&
  dump(L.cards[0]).some(x => x.includes('English Note')));

/* Papar is required, so a rename that is not recognised hides the section rather than showing
   rows ETC meant to hide. This proves the column is wired up, not merely found. */
check('"Display on site?" set to Tidak really does hide the row',
  (await runCsv(liveRow({0:'Tidak'}), 'bm', '2026-09-01')).cards.length === 0);
check('"Display on site?" left blank still shows the row',
  (await runCsv(liveRow({0:''}), 'bm', '2026-09-01')).cards.length === 1);

check('"Button Link (...)" overrides the button when it holds a real address',
  (await runCsv(liveRow({7:'https://instagram.com/p/abc'}), 'bm', '2026-09-01', {form:FORMURL,act:ACT}))
    .cards[0].children.find(c=>c.tag==='a').attrs.href === 'https://instagram.com/p/abc');
check('an empty "Button Link (...)" leaves the button on the registration form',
  (await runCsv(liveRow(), 'bm', '2026-09-01', {form:FORMURL,act:ACT}))
    .cards[0].children.find(c=>c.tag==='a').attrs.href.startsWith(FORMURL));

/* The poster heading contains the word "link". Poster is resolved before Link and a column can
   only be claimed once, so the two can never swap. Without that the button would point at a
   Drive viewer page and the poster would vanish, both at once. */
check('the word "link" inside the Poster heading does not steal the Link column',
  (await runCsv(liveRow({7:'https://instagram.com/p/abc'}), 'bm', '2026-09-01'))
    .cards[0].children.find(c=>c.tag==='a').attrs.href === 'https://instagram.com/p/abc' &&
  posterSrc((await runCsv(liveRow({7:'https://instagram.com/p/abc'}), 'bm', '2026-09-01')).cards[0]) === DRIVE);

/* Negative control. If this ever passes, the matcher has become loose enough to accept anything
   and the tests above stop meaning what they say. */
check('a sheet with no recognisable heading at all is still refused',
  (await runCsv(headed(['Kolum A','Kolum B','Kolum C'],['1','2','3']),'bm','2026-09-01')).hidden === true);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

})();
