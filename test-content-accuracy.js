// test-content-accuracy.js — content and copy checks for Preludio Strings.
const fs = require('fs');
const path = require('path');
const assert = require('node:assert/strict');

const root = __dirname;
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const app = read('js/app.js');
const i18n = read('js/i18n.js');
const sw = read('sw.js');
const { CURRICULUM } = new Function(read('js/curriculum.js') + '\nreturn { CURRICULUM };')();

const i18nApi = new Function(read('js/i18n.js') + '\nreturn { t, setLang };')();

let pass = 0, fail = 0;
function check(cond, msg) {
  if (cond) pass++;
  else { fail++; console.log('  FAIL: ' + msg); }
}

// 1. The ladder uses true first-position semitone spacing (sharps on upper strings).
{
  const v = CURRICULUM.violin.lessons.filter(l => !l.type);
  const byDeg = d => v.find(l => l.degree === d);
  check(byDeg(7).noteName === 'F#4' && byDeg(7).accidental === '#', 'violin degree 7 should be F#4');
  check(byDeg(11).noteName === 'C#5' && byDeg(11).accidental === '#', 'violin degree 11 should be C#5');
  check(byDeg(14).noteName === 'F#5' && byDeg(14).accidental === '#', 'violin degree 14 should be F#5');
  check(byDeg(15).noteName === 'G#5' && byDeg(15).accidental === '#', 'violin degree 15 should be G#5');
  const c = CURRICULUM.cello.lessons.filter(l => !l.type);
  check(c.find(l => l.degree === 11).noteName === 'F#3', 'cello degree 11 should be F#3');
  check(c.find(l => l.degree === 15).noteName === 'C#4', 'cello degree 15 should be C#4');
}

// 2. No developer placeholder or unrelated instruments in the ready guide.
check(!app.includes('No external links for now'), 'no dev placeholder shown to students');
for (const other of ['ukulele', 'soprano-recorder', 'trumpet', 'tuba', 'snare-drum']) {
  check(!app.includes('"' + other + '":'), `ready guide should not carry ${other}`);
}
check(!app.includes('rosiness lightly'), 'bow set-up should say "rosin it lightly"');

// 3. Name prompt can be skipped.
check(app.includes('class="name-skip"'), 'welcome modal has a skip button');
check(app.includes('NAME_SKIP_KEY'), 'skipping the name prompt is remembered');
check(i18n.includes('"Skip for now": "Pular por enquanto"'), 'skip option is translated to PT');
check(i18n.includes('"Skip for now": "Passer pour l’instant"'), 'skip option is translated to FR');

// 4. Note-name translations.
check(i18n.includes("'Cb': 'Si'"), 'PT C-flat is Si, not Sib');
i18nApi.setLang('fr');
check(i18nApi.t('F#') === 'Fa#', 'French sharp note names are translated');
check(i18nApi.t('C#') === 'Do#', 'French C-sharp is translated');
i18nApi.setLang('pt');
check(i18nApi.t('F#') === 'Fá#', 'Portuguese sharp note names are translated');

// 5. Teacher docs and cache version.
check(!read('docs/FIRST-10-MINUTES-LESSON-PLAN.md').includes('found their instrument, string instrument'),
  'lesson plan has no multi-instrument leftover');
check(!i18n.includes('Leopold Mozart') && !read('js/curriculum.js').includes('Leopold Mozart'),
  'Minuet in G is not misattributed to Leopold Mozart');
check(read('js/curriculum.js').includes('Anna Magdalena Bach') && read('js/curriculum.js').includes('Christian Petzold'),
  'Minuet in G credits Anna Magdalena Bach notebook and Christian Petzold');
check(!i18n.includes('only note in this range you cannot play on an open string'),
  'degree 17 guide is accurately worded');
check(sw.includes('preludio-strings-v48'), 'service worker cache version is current');

console.log(`\ncontent-accuracy: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
