const fs = require('fs');
const path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const m = html.match(/<script>\n\/\* Activities\.[\s\S]*?<\/script>/);
if (!m) { console.log('FAIL: could not find the activities script'); process.exit(1); }
let src = m[0].replace(/^<script>/, '').replace(/<\/script>$/, '');

// tiny DOM, enough to record what the real code builds
function mkEl(tag){
  return { tag, className:'', textContent:'', children:[], attrs:{},
    appendChild(c){ this.children.push(c); },
    querySelector(){ return null; },
    set href(v){ this.attrs.href = v; }, get href(){ return this.attrs.href; },
    set target(v){ this.attrs.target = v; }, set rel(v){ this.attrs.rel = v; },
    classList:{ add(){} } };
}
function run(dataLiteral, lang, todayISO){
  const list = mkEl('div'); const wrap = mkEl('div');
  const sec = { hidden:true, querySelector(s){ return s === '.acts' ? list : wrap; } };
  const patched = src.replace(/var DATA = \[[\s\S]*?\n  \];/, 'var DATA = ' + dataLiteral + ';');
  if (patched === src) throw new Error('DATA not substituted');
  const RealDate = Date;
  global.Date = class extends RealDate {
    constructor(...a){ if (!a.length) super(todayISO + 'T08:00:00'); else super(...a); }
    static now(){ return new RealDate(todayISO + 'T08:00:00').getTime(); }
  };
  global.document = { getElementById:()=>sec, createElement:mkEl, addEventListener(){} };
  global.localStorage = { getItem:()=> lang === 'en' ? 'en' : 'bm' };
  new Function(patched)();
  global.Date = RealDate;
  return { hidden: sec.hidden, cards: list.children };
}
function dump(c){
  const txt = n => n.children.length ? n.children.map(x=>x.textContent).join(' | ') : n.textContent;
  return c.children.map(n => `${n.tag}.${n.className}="${txt(n)}"${n.attrs.href?' href='+n.attrs.href.slice(0,72):''}`);
}
let pass = 0, fail = 0;
function check(label, cond, extra){ if (cond){ pass++; console.log('  PASS  ' + label); } else { fail++; console.log('  FAIL  ' + label + (extra?'\n        '+extra:'')); } }

const tour = `[{papar:'Ya',tajukBm:'Petani Ladies Tour',tajukEn:'Petani Ladies Tour',mula:'2026-09-04',tamat:'2026-09-06',status:'Buka',lokasi:'Kampung Ewa, Langkawi',notaBm:'Nota BM',notaEn:'Note EN',pautan:''}]`;

console.log('\n1. the real event, Malay, today 2026-09-01');
let r = run(tour, 'bm', '2026-09-01');
check('section shown', r.hidden === false);
check('one card', r.cards.length === 1);
console.log('       ' + dump(r.cards[0]).join('\n       '));
check('date range collapses the month', dump(r.cards[0]).some(x=>x.includes('4 - 6 September 2026')));
check('badge is Malay Buka', r.cards[0].children[0].textContent === 'Buka');

console.log('\n2. same event in English');
r = run(tour, 'en', '2026-09-01');
check('badge is Open', r.cards[0].children[0].textContent === 'Open');
check('note is English', dump(r.cards[0]).some(x=>x.includes('Note EN')));

console.log('\n3. expiry');
check('still shown on its LAST day (6 Sep)', run(tour,'bm','2026-09-06').cards.length === 1);
check('gone the day after (7 Sep)', run(tour,'bm','2026-09-07').hidden === true);
check('shown on opening morning (4 Sep)', run(tour,'bm','2026-09-04').cards.length === 1);

console.log('\n4. postponed ignores the date, cancelled has no button');
const past = (st) => `[{papar:'Ya',tajukBm:'X',mula:'2026-01-01',tamat:'2026-01-02',status:'${st}',notaBm:'n'}]`;
check('Ditangguh survives a past date', run(past('Ditangguh'),'bm','2026-09-07').cards.length === 1);
check('Batal survives a past date',     run(past('Batal'),'bm','2026-09-07').cards.length === 1);
check('Buka does not',                  run(past('Buka'),'bm','2026-09-07').hidden === true);
check('Batal renders no button', !run(past('Batal'),'bm','2026-09-07').cards[0].children.some(c=>c.tag==='a'));
check('Ditangguh button says Tanya kami', run(past('Ditangguh'),'bm','2026-09-07').cards[0].children.some(c=>c.tag==='a'&&c.textContent==='Tanya kami'));

console.log('\n5. hide, blanks and fallbacks');
check('Papar=Tidak hides it', run(`[{papar:'Tidak',tajukBm:'X',status:'Buka'}]`,'bm','2026-09-01').hidden === true);
check('blank title skipped',  run(`[{papar:'Ya',tajukBm:'',status:'Buka'}]`,'bm','2026-09-01').hidden === true);
check('unknown status skipped', run(`[{papar:'Ya',tajukBm:'X',status:'Nonsense'}]`,'bm','2026-09-01').hidden === true);
check('empty list hides section', run(`[]`,'bm','2026-09-01').hidden === true);
r = run(`[{papar:'Ya',tajukBm:'Judul BM',status:'Buka'}]`,'en','2026-09-01');
check('English falls back to Malay title', r.cards[0].children[1].textContent === 'Judul BM');
check('undated activity still shows', r.cards.length === 1);

console.log('\n6. hostile input and locale');
r = run(`[{papar:'Ya',tajukBm:'<img src=x onerror=alert(1)>',status:'Buka',notaBm:'a "quoted", comma'}]`,'bm','2026-09-01');
check('markup stays literal text', r.cards[0].children[1].textContent === '<img src=x onerror=alert(1)>');
r = run(`[{papar:'Ya',tajukBm:'X',mula:'04/09/2026',tamat:'06/09/2026',status:'Buka'}]`,'bm','2026-09-01');
check('DD/MM/YYYY parses as 4-6 Sept', dump(r.cards[0]).some(x=>x.includes('4 - 6 September 2026')));
r = run(`[{papar:'Ya',tajukBm:'X',status:'Buka',pautan:'javascript:alert(1)'}]`,'bm','2026-09-01');
check('javascript: link refused, falls back to WhatsApp', r.cards[0].children.find(c=>c.tag==='a').attrs.href.startsWith('https://wa.me/'));

console.log('\n7. sorting and cap');
r = run(`[{papar:'Ya',tajukBm:'B',mula:'2026-12-01',status:'Buka'},{papar:'Ya',tajukBm:'A',mula:'2026-10-01',status:'Buka'},{papar:'Ya',tajukBm:'C',status:'Buka'}]`,'bm','2026-09-01');
check('sorted by date, undated last', r.cards.map(c=>c.children[1].textContent).join('') === 'ABC', r.cards.map(c=>c.children[1].textContent).join(''));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
