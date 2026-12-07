#!/usr/bin/env node
/**
 * Stickers on the real screens (Sree, Dec 5 2026: "show it on a real screen where I'm not losing information but
 * still making use of these stickers, and maybe a different design that matches these stickers").
 * Pictures only: nothing here is app code. The page that explains them is docs/sticker-design.md.
 *
 *   cd rummy-home3 && npm ci                         # the icon font comes from @expo/vector-icons
 *   node docs/mockups/stickers-dec5/make.mjs         # every picture
 *
 * Each screen is drawn twice at the Pixel 6's size (412 x 915 dp, 2.625x): look A is today's colours with the
 * stickers, look B is a dark look made for the stickers. Every word, number, pill and button of today's screen is
 * on both; the script stops if a word from today's screen is missing from a drawing. Then each screen is laid out
 * beside today's real screenshot.
 *
 * today/*.png are real screenshots of `main` from CI run 46955427794 (Dec 2 2026). stickers/*.png were drawn by an
 * image model on Dec 5 and cut out; they are not made here.
 */
import { spawn } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const APP = path.resolve(HERE, '..', '..', '..');
const CACHE = path.join(HERE, '.cache');
const BUILD = path.join(HERE, 'build');
const CHROME = process.env.CHROME || '/usr/local/bin/google-chrome';
mkdirSync(CACHE, { recursive: true });
mkdirSync(BUILD, { recursive: true });

const roboto = path.join(CACHE, 'Roboto.ttf');
if (!existsSync(roboto)) {
  const res = await fetch('https://raw.githubusercontent.com/google/fonts/main/ofl/roboto/Roboto%5Bwdth,wght%5D.ttf');
  if (!res.ok) throw new Error(`Roboto: HTTP ${res.status}`);
  writeFileSync(roboto, Buffer.from(await res.arrayBuffer()));
}
const VECTOR = path.join(APP, 'node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons');
if (!existsSync(VECTOR)) throw new Error('run `npm ci` in rummy-home3 first (the icon font lives in node_modules)');
copyFileSync(path.join(VECTOR, 'Fonts/MaterialCommunityIcons.ttf'), path.join(CACHE, 'MaterialCommunityIcons.ttf'));
const glyphs = JSON.parse(readFileSync(path.join(VECTOR, 'glyphmaps/MaterialCommunityIcons.json'), 'utf8'));
const icon = (name, extra = '') => {
  if (!glyphs[name]) throw new Error(`no such icon: ${name}`);
  return `<i class="mdi ${extra}">&#${glyphs[name]};</i>`;
};
const logo = path.join(APP, 'assets/icon-small.png');
const sticker = (name) => path.join(HERE, 'stickers', `${name}.png`);

// ---------- the two looks ----------
// A: today's colours (constants/theme.ts, light). B: a dark look made for the stickers.
const LOOKS = {
  A: {
    page: '#F5F2E8', card: '#FFFFFF', line: '#E6E1D3', ink: '#1A1F1B', grey: '#5A615B', sunken: '#ECE7DA',
    btn: '#0E4D2A', btnInk: '#FFFFFF', btnEdge: '#083820', pill: '#F0DFAE', pillInk: '#3E2E07',
    active: '#D8ECDD', activeInk: '#0B3B1F', creator: '#FBEBB5', creatorInk: '#4A3A0B', done: '#DCE8FF', doneInk: '#0F2B63',
    tag: '#F0DFAE', tagInk: '#3E2E07', badge: '#F6E7B5', recent: '#ECE7DA', nav: '#FFFFFF', navInk: '#1A1F1B',
    seats: ['#0F766E', '#C2410C', '#1D4ED8', '#A21CAF'], neg: '#B4231B', win: '#D8ECDD', winInk: '#0B3B1F',
    lastRow: '#E9F4EC', dealCol: '#E9F4EC', rule: '#0E4D2A', snack: '#2C332F', snackInk: '#F1F2EE', undo: '#7FD39F',
    texture: 'none', tilt: 0,
  },
  B: {
    page: '#141619', card: '#1F2226', line: '#2E3238', ink: '#F3EFE6', grey: '#A9ADB3', sunken: '#26292E',
    btn: '#F2B035', btnInk: '#1A1A1A', btnEdge: '#B57F17', pill: '#26292E', pillInk: '#F3EFE6',
    active: '#173A36', activeInk: '#7FE3D3', creator: '#F3E9D2', creatorInk: '#1D1B16', done: '#F3E9D2', doneInk: '#1D1B16',
    tag: '#F3E9D2', tagInk: '#1D1B16', badge: '#F3E9D2', recent: '#1A1C20', nav: '#0E0F11', navInk: '#F3EFE6',
    seats: ['#2DD4BF', '#FB923C', '#7DB4FF', '#F0ABFC'], neg: '#FF8A7A', win: '#1E3B33', winInk: '#9BE8C9',
    lastRow: '#1B2A27', dealCol: '#1B2A27', rule: '#F2B035', snack: '#F3E9D2', snackInk: '#1D1B16', undo: '#0F766E',
    texture: 'repeating-linear-gradient(90deg, rgba(255,255,255,.018) 0 1px, transparent 1px 3px), radial-gradient(120% 80% at 50% 0%, #1D2024 0%, #141619 60%)',
    tilt: 1,
  },
};

const css = (L) => `
@font-face { font-family: Roboto; src: url('file://${roboto}'); }
@font-face { font-family: MDI; src: url('file://${path.join(CACHE, 'MaterialCommunityIcons.ttf')}'); }
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 412px; height: 915px; overflow: hidden; }
body { font-family: Roboto; color: ${L.ink}; background: ${L.page}; background-image: ${L.texture}; position: relative; }
.mdi { font-family: MDI; font-style: normal; line-height: 1; display: inline-block; }
.status { height: 40px; padding: 14px 18px 0; display: flex; justify-content: space-between; font-size: 14px; font-weight: 500; color: ${L.ink}; }
.status .mdi { font-size: 15px; margin-left: 4px; }
.nav { position: absolute; left: 0; right: 0; bottom: 0; height: 52px; background: ${L.nav}; display: flex; justify-content: space-around; align-items: center; color: ${L.grey}; font-size: 20px; }
.hdr { height: 60px; padding: 0 16px; display: flex; align-items: center; gap: 12px; }
.hdr img.logo { width: 40px; height: 40px; border-radius: 20px; }
.hdr .t { font-size: 22px; font-weight: 700; flex: 1; letter-spacing: -0.2px; }
.hdr .mdi { font-size: 24px; color: ${L.ink}; }
.scroll { position: absolute; top: 100px; left: 0; right: 0; bottom: 116px; overflow: hidden; padding: 0 16px; }
.hi { font-size: 26px; font-weight: 700; margin: 4px 0 22px; }
.newgame { height: 54px; border-radius: 27px; background: ${L.btn}; color: ${L.btnInk}; box-shadow: 0 4px 0 ${L.btnEdge}; display: flex; align-items: center; justify-content: center; gap: 10px; font-size: 17px; font-weight: 700; }
.newgame .mdi { font-size: 20px; }
.tiles { display: flex; gap: 8px; margin: 30px 0 16px; }
.tile { flex: 1; height: 56px; border-radius: 28px; background: ${L.pill}; color: ${L.pillInk}; display: flex; align-items: center; justify-content: center; gap: 8px; font-size: 17px; font-weight: 700; position: relative; ${L.tilt ? `border: 1px solid ${L.line};` : ''} }
.tile img { height: 40px; margin: -10px 0 -6px -6px; filter: drop-shadow(0 2px 2px rgba(0,0,0,.28)); }
.count { position: absolute; top: -10px; right: 6px; min-width: 32px; height: 26px; padding: 0 7px; border-radius: 13px; background: ${L.badge}; color: ${L.tagInk}; font-size: 14px; font-weight: 700; display: flex; align-items: center; justify-content: center; ${L.tilt ? 'border-radius: 5px; transform: rotate(4deg); box-shadow: 0 2px 4px rgba(0,0,0,.4);' : 'border: 2px solid ' + L.page + ';'} }
.box { background: ${L.card}; border: 1px solid ${L.line}; border-radius: 16px; padding: 12px 16px 16px; margin-bottom: 14px; }
.box.recent { background: ${L.recent}; }
.boxhead { display: flex; align-items: center; gap: 10px; height: 44px; margin-bottom: 6px; }
.boxhead img { height: 36px; filter: drop-shadow(0 2px 2px rgba(0,0,0,.25)); ${L.tilt ? 'transform: rotate(-6deg);' : ''} }
.boxhead .t { font-size: 19px; font-weight: 700; flex: 1; }
.boxhead .mdi { font-size: 20px; color: ${L.grey}; }
.game { background: ${L.tilt ? L.sunken : L.card}; border: 1px solid ${L.line}; border-radius: 14px; height: 112px; margin-top: 18px; display: flex; align-items: center; padding: 0 10px 0 8px; gap: 10px; position: relative; }
.box.recent .game { background: ${L.tilt ? L.sunken : L.card}; }
.game:first-of-type { margin-top: 6px; }
.stk { width: 66px; height: 74px; position: relative; flex: none; display: flex; align-items: center; justify-content: center; }
.stk img { max-width: 62px; max-height: 58px; filter: drop-shadow(0 2px 3px rgba(0,0,0,.3)); ${L.tilt ? 'transform: rotate(-5deg);' : ''} }
.num { position: absolute; bottom: -2px; left: 50%; transform: translateX(-50%) ${L.tilt ? 'rotate(3deg)' : ''}; background: ${L.tag}; color: ${L.tagInk}; font-size: 14px; font-weight: 800; padding: 3px 8px; border-radius: 5px; box-shadow: 0 1px 3px rgba(0,0,0,.35); }
.gbody { flex: 1; min-width: 0; }
.gdate { font-size: 18px; font-weight: 700; margin-bottom: 8px; }
.pills { display: flex; align-items: center; gap: 6px; white-space: nowrap; }
.p { height: 30px; border-radius: 15px; padding: 0 11px; display: inline-flex; align-items: center; gap: 5px; font-size: 14px; font-weight: 700; }
.p .mdi { font-size: 15px; }
.p.active { background: ${L.active}; color: ${L.activeInk}; }
.p.creator { background: ${L.creator}; color: ${L.creatorInk}; ${L.tilt ? 'border-radius: 5px;' : ''} }
.p.done { background: ${L.done}; color: ${L.doneInk}; ${L.tilt ? 'border-radius: 5px;' : ''} }
.type { font-size: 14px; color: ${L.grey}; margin-left: 2px; }
.ppl { font-size: 14px; color: ${L.grey}; margin-top: 7px; display: flex; align-items: center; gap: 4px; }
.ppl .mdi { font-size: 14px; }
.chev { font-size: 22px; color: ${L.grey}; }
.bottombar { position: absolute; left: 0; right: 0; bottom: 52px; height: 64px; background: ${L.page}; border-top: 1px solid ${L.line}; display: flex; gap: 10px; padding: 8px 12px; }
.bb { flex: 1; border-radius: 26px; display: flex; align-items: center; justify-content: center; }
.bb.home { background: ${L.btn}; color: ${L.btnInk}; box-shadow: 0 3px 0 ${L.btnEdge}; font-size: 24px; }
.bb.me { background: ${L.sunken}; border: 1px solid ${L.line}; }
.av { width: 36px; height: 36px; border-radius: 18px; background: #0F766E; color: #fff; font-size: 14px; font-weight: 700; display: flex; align-items: center; justify-content: center; }
/* scorecard */
.schdr { height: 60px; padding: 0 12px 0 16px; display: flex; align-items: center; gap: 20px; }
.schdr .t { font-size: 21px; font-weight: 700; flex: 1; }
.schdr .mdi { font-size: 24px; }
.scpills { display: flex; align-items: center; gap: 8px; padding: 0 12px 0 10px; height: 54px; }
.scstk { width: 52px; height: 52px; position: relative; flex: none; display: flex; align-items: center; justify-content: center; }
.scstk img { max-width: 46px; max-height: 44px; filter: drop-shadow(0 2px 3px rgba(0,0,0,.3)); ${L.tilt ? 'transform: rotate(-5deg);' : ''} }
.scstk .num { font-size: 12px; padding: 2px 6px; bottom: -3px; }
.sp { height: 32px; border-radius: 16px; padding: 0 11px; display: inline-flex; align-items: center; gap: 5px; font-size: 14.5px; font-weight: 700; background: ${L.sunken}; color: ${L.grey}; white-space: nowrap; }
.sp.k { background: ${L.pill}; color: ${L.pillInk}; ${L.tilt ? `background: ${L.tag}; color: ${L.tagInk}; border-radius: 5px;` : ''} }
.sp.r { background: ${L.active}; color: ${L.activeInk}; }
.sp.c { background: ${L.done}; color: ${L.doneInk}; ${L.tilt ? 'border-radius: 5px;' : ''} }
.sp .mdi { font-size: 16px; }
.completed { font-size: 15px; color: ${L.grey}; padding: 12px 18px 4px; }
.table { margin: 4px 10px 0; background: ${L.card}; border: 1px solid ${L.line}; border-radius: 12px; overflow: hidden; }
.row { display: grid; grid-template-columns: 48px repeat(4, 1fr); }
.row > div { border-right: 1px solid ${L.line}; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.row > div:last-child { border-right: 0; }
.hrow { height: 72px; background: ${L.tilt ? '#24272C' : '#F3F0E7'}; border-bottom: 1px solid ${L.line}; }
.hrow .rnd { font-size: 11px; font-weight: 700; color: ${L.grey}; }
.ini { font-size: 18px; font-weight: 700; }
.tot { font-size: 21px; font-weight: 800; }
.under { width: 18px; height: 3px; border-radius: 2px; margin-top: 5px; }
.small { font-size: 9.5px; font-weight: 800; letter-spacing: .3px; margin-top: 3px; display: flex; align-items: center; gap: 2px; color: ${L.ink}; }
.small img { height: 16px; margin-top: -2px; }
.deal { background: ${L.dealCol}; box-shadow: inset 0 -2px 0 ${L.rule}; }
.drow { height: 48px; border-bottom: 1px solid ${L.line}; }
.drow .rn { font-size: 19px; font-weight: 700; line-height: 1; }
.drow .rd { font-size: 11px; color: ${L.grey}; margin-top: 2px; }
.drow .v { font-size: 19px; }
.cell-win { background: ${L.win}; color: ${L.winInk}; font-weight: 700; border-radius: 6px; width: 82%; height: 32px; display: flex; align-items: center; justify-content: center; }
.drow.last { background: ${L.lastRow}; border-top: 2px solid ${L.rule}; }
.why { font-size: 15.5px; padding: 12px 10px 10px; color: ${L.ink}; }
.foot { font-size: 10.5px; font-style: italic; color: ${L.grey}; padding: 4px 13px 10px; line-height: 1.6; }
.snack { position: absolute; left: 10px; right: 10px; bottom: 140px; height: 56px; border-radius: 8px; background: ${L.snack}; color: ${L.snackInk}; display: flex; align-items: center; padding: 0 18px 0 14px; font-size: 16px; gap: 10px; box-shadow: 0 3px 8px rgba(0,0,0,.3); }
.snack img { height: 46px; margin: -18px 0 -6px -4px; filter: drop-shadow(0 2px 3px rgba(0,0,0,.35)); ${L.tilt ? 'transform: rotate(-6deg);' : ''} }
.snack .u { margin-left: auto; color: ${L.undo}; font-weight: 700; }
.scbtns { position: absolute; left: 0; right: 0; bottom: 52px; height: 80px; display: flex; gap: 10px; padding: 14px 10px; }
.scbtns .add { flex: 1; border-radius: 28px; background: ${L.btn}; color: ${L.btnInk}; box-shadow: 0 4px 0 ${L.btnEdge}; display: flex; align-items: center; justify-content: center; gap: 8px; font-size: 17px; font-weight: 700; }
.scbtns .cmp { flex: 1; border-radius: 28px; border: 2px solid ${L.tilt ? L.grey : '#5A615B'}; display: flex; align-items: center; justify-content: center; gap: 8px; font-size: 16px; font-weight: 700; color: ${L.ink}; }
.winner img { height: 22px; margin-top: 3px; filter: drop-shadow(0 2px 2px rgba(0,0,0,.3)); }
`;

const status = (time) => `<div class="status"><span>${time}</span><span>${icon('wifi')}${icon('signal-cellular-3')}${icon('battery-high')}</span></div>`;
const nav = () => `<div class="nav"><span>◀</span><span>●</span><span>■</span></div>`;
const homeHeader = () => `<div class="hdr"><img class="logo" src="file://${logo}"><span class="t">EZ Score: Rummy</span>${icon('help-circle-outline')}</div>`;
const bottomBar = () => `<div class="bottombar"><div class="bb home">${icon('home')}</div><div class="bb me"><div class="av">ST</div></div></div>`;

const gameCard = (g, L) => `
<div class="game" ${g.id ? `id="${g.id}"` : ''}>
  <div class="stk"><img src="file://${sticker(g.type === 'Pool' ? 'cards' : 'scorepad')}"><span class="num">${g.n}</span></div>
  <div class="gbody">
    <div class="gdate">${g.date}</div>
    <div class="pills">${g.done
      ? `<span class="p done">${icon('flag-checkered')} Completed</span><span class="p creator">${icon('crown-outline')} Creator</span>`
      : `<span class="p active">${icon('circle-medium')}Active</span><span class="p creator">${icon('crown-outline')} Creator</span><span class="type">${g.type}</span>`}</div>
    <div class="ppl">${g.done ? `<span class="type" style="margin:0 6px 0 0">${g.type}</span>` : ''}${icon('account-multiple-outline')} ${g.players}</div>
  </div>
  <span class="chev">${icon('chevron-right')}</span>
</div>`;

const LIVE = [
  { n: 'P1', date: 'Dec 2 · 6:25 PM', type: 'Pool', players: 13 },
  { n: 'S3', date: 'Dec 2 · 5:55 PM', type: 'Points', players: 3 },
  { n: 'S2', date: 'Dec 2 · 4:55 PM', type: 'Points', players: 4 },
  { n: 'S4', date: 'Dec 2 · 2:55 PM', type: 'Points', players: 20, id: 'anchor' },
  { n: 'S1', date: 'Nov 30 · 7:55 PM', type: 'Points', players: 4 },
  { n: 'P2', date: 'Nov 29 · 7:55 PM', type: 'Pool', players: 12 },
];
const RECENT = [
  { n: 'P1', date: 'Dec 2 · 4:55 PM', type: 'Pool', players: 20, done: true },
  { n: 'S5', date: 'Dec 1 · 7:55 PM', type: 'Points', players: 6, done: true },
];

const home = (L, { scrolled }) => `
${status('7:57')}${homeHeader()}
<div class="scroll" id="scroll"><div id="inner">
  <div class="hi">Hi Sree</div>
  <div class="newgame">${icon('plus')} New game</div>
  <div class="tiles">
    <div class="tile"><img src="file://${sticker('trophy')}">Results</div>
    <div class="tile"><img src="file://${sticker('chai')}">My players<span class="count">43</span></div>
  </div>
  <div class="box">
    <div class="boxhead"><img src="file://${sticker('cards')}"><span class="t">Live · 6</span>${icon('information-outline')}</div>
    ${LIVE.map((g) => gameCard(g, L)).join('')}
  </div>
  <div class="box recent">
    <div class="boxhead"><img src="file://${sticker('crown')}"><span class="t">Recent</span>${icon('information-outline')}</div>
    ${RECENT.map((g) => gameCard(g, L)).join('')}
  </div>
</div></div>
${bottomBar()}${nav()}
${scrolled ? `<script>const a=document.getElementById('anchor');document.getElementById('inner').style.transform='translateY(-'+(a.offsetTop-56)+'px)';</script>` : ''}`;

const SEATS = ['HT', 'PT', 'RK', 'ZZ'];
const scorecard = (L, { completed }) => {
  const head = (i, tot, extra) => `<div class="${!completed && i === 3 ? 'deal' : ''}"><span class="ini" style="color:${L.seats[i]}">${SEATS[i]}</span><span class="tot" ${tot.startsWith('-') ? `style="color:${L.neg}"` : ''}>${tot}</span>${extra}</div>`;
  const cell = (v, win, neg) => `<div>${win ? `<span class="cell-win v">${v}</span>` : `<span class="v" ${neg ? `style="color:${L.neg}"` : ''}>${v}</span>`}</div>`;
  const row = (n, d, cells, last) => `<div class="row drow ${last ? 'last' : ''}"><div><span class="rn">${n}</span><span class="rd">${d}</span></div>${cells.join('')}</div>`;
  const bar = (i) => `<span class="under" style="background:${L.seats[i]}"></span>`;
  return `
${status(completed ? '8:01' : '8:00')}
<div class="schdr">${icon('arrow-left')}<span class="t">Scorecard · S1</span>${icon('share-variant')}${icon('help-circle-outline')}${icon('dots-vertical')}</div>
<div class="scpills">
  <div class="scstk"><img src="file://${sticker('scorepad')}"><span class="num">S1</span></div>
  <span class="sp k">${icon('numeric')} Points</span>
  <span class="sp">${icon('account-multiple-outline')} 4 players</span>
  ${completed ? `<span class="sp c">${icon('flag-checkered')} Completed</span>` : `<span class="sp r">${icon('cards-playing-outline')} Round 4</span>`}
</div>
${completed ? '<div class="completed">Completed.</div>' : ''}
<div class="table">
  <div class="row hrow"><div><span class="rnd">RND</span></div>
    ${head(0, '+20', bar(0))}${head(1, '-90', bar(1))}
    ${head(2, '-50', completed ? bar(2) : '<span class="small">OPENS</span>')}
    ${head(3, '+120', completed ? `<span class="winner"><img src="file://${sticker('crown')}"></span>` : `<span class="small"><img src="file://${sticker('auto')}">DEALS</span>`)}
  </div>
  ${row(1, 'HT', [cell('-10'), cell('-20'), cell('+30', true), cell('0')])}
  ${row(2, 'PT', [cell('+40', true), cell('-40'), cell('0'), cell('0')])}
  ${row(3, 'HT', [cell('-10'), cell('-30'), cell('-80', false, true), cell('+120', true)], true)}
  ${completed ? '' : '<div class="why">Zed deals round 4 because R gets the open card.</div>'}
  <div class="foot">Creator: Sree Test<br>Admin: Cora Coadmin<br>Unique game ID: GAMEA1</div>
</div>
${completed ? '' : `<div class="snack"><img src="file://${sticker('auto')}"><span>Round 3 saved · Zed deals, R opens</span><span class="u">Undo</span></div>
<div class="scbtns"><div class="add">${icon('plus')} Add round</div><div class="cmp">${icon('flag-checkered')} Complete</div></div>`}
${nav()}`;
};

// Every word on today's screen, read off the screenshots in today/. A drawing that drops one stops the script.
const TODAY_WORDS = {
  home: ['EZ Score: Rummy', 'Hi Sree', 'New game', 'Results', 'My players', '43', 'Live · 6', 'P1', 'S3', 'S2', 'Dec 2 · 6:25 PM', 'Dec 2 · 5:55 PM', 'Dec 2 · 4:55 PM', 'Active', 'Creator', 'Pool', 'Points', '13', 'ST'],
  'home-recent': ['EZ Score: Rummy', 'S4', 'S1', 'P2', 'Dec 2 · 2:55 PM', 'Nov 30 · 7:55 PM', 'Nov 29 · 7:55 PM', 'Recent', 'Completed', 'Creator', 'Pool', '20', '12'],
  scorecard: ['Scorecard · S1', 'S1', 'Points', '4 players', 'Round 4', 'RND', 'HT', 'PT', 'RK', 'ZZ', '+20', '-90', '-50', '+120', 'OPENS', 'DEALS', '-10', '-20', '+30', '+40', '-40', '-30', '-80', 'Zed deals round 4 because R gets the open card.', 'Creator: Sree Test', 'Admin: Cora Coadmin', 'Unique game ID: GAMEA1', 'Round 3 saved · Zed deals, R opens', 'Undo', 'Add round', 'Complete'],
  'scorecard-completed': ['Scorecard · S1', 'S1', 'Points', '4 players', 'Completed', 'Completed.', 'RND', 'HT', 'PT', 'RK', 'ZZ', '+20', '-90', '-50', '+120', '-10', '-20', '+30', '+40', '-40', '-30', '-80', 'Creator: Sree Test', 'Admin: Cora Coadmin', 'Unique game ID: GAMEA1'],
};

const SCREENS = {
  home: { today: 'home-light.png', draw: (L) => home(L, { scrolled: false }), title: 'Home' },
  'home-recent': { today: 'home-recent-light.png', draw: (L) => home(L, { scrolled: true }), title: 'Home, scrolled to Recent' },
  scorecard: { today: 'scorecard-light.png', draw: (L) => scorecard(L, { completed: false }), title: 'Scorecard, a live game' },
  'scorecard-completed': { today: 'scorecard-completed-light.png', draw: (L) => scorecard(L, { completed: true }), title: 'Scorecard, a finished game' },
};

// Headless Chrome on the agent VMs writes the picture but does not always exit: wait for the file, then stop it.
const shoot = async (html, out, w, h, scale = 2.625) => {
  const file = path.join(BUILD, path.basename(out).replace(/\.png$/, '.html'));
  writeFileSync(file, html);
  rmSync(out, { force: true });
  const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-sandbox', '--no-first-run', '--hide-scrollbars',
    '--allow-file-access-from-files', `--user-data-dir=${path.join(CACHE, 'profile')}`, `--window-size=${w},${h}`,
    `--force-device-scale-factor=${scale}`, '--virtual-time-budget=3000', `--screenshot=${out}`, `file://${file}`], { stdio: 'ignore' });
  const exited = new Promise((resolve) => chrome.on('exit', resolve));
  let last = -1;
  for (let i = 0; i < 120; i++) {
    const done = await Promise.race([exited.then(() => true), new Promise((r) => setTimeout(() => r(false), 500))]);
    const size = existsSync(out) ? statSync(out).size : -1;
    if (done || (size > 0 && size === last)) break;
    last = size;
  }
  chrome.kill('SIGKILL');
  if (!existsSync(out)) throw new Error(`no picture: ${out}`);
};

const text = (html) => html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ').replace(/&#\d+;/g, ' ').replace(/\s+/g, ' ');
for (const [name, s] of Object.entries(SCREENS)) {
  for (const look of ['A', 'B']) {
    const body = s.draw(LOOKS[look]);
    const missing = TODAY_WORDS[name].filter((w) => !text(body).includes(w));
    if (missing.length) throw new Error(`${name} ${look} drops: ${missing.join(', ')}`);
    await shoot(`<!doctype html><meta charset="utf-8"><style>${css(LOOKS[look])}</style><body>${body}</body>`, path.join(HERE, `${name}-${look}.png`), 412, 915);
  }
  const col = (src, label, sub) => `<figure><img src="file://${src}"><figcaption><b>${label}</b><span>${sub}</span></figcaption></figure>`;
  const sheet = `<!doctype html><meta charset="utf-8"><style>
    @font-face { font-family: Roboto; src: url('file://${roboto}'); }
    body { margin: 0; width: 1310px; height: 1060px; background: #E9E6DD; font-family: Roboto; color: #1A1F1B; }
    h1 { font-size: 26px; margin: 22px 30px 0; } .row { display: flex; gap: 26px; padding: 18px 30px; }
    figure { margin: 0; width: 400px; } img { width: 400px; height: 889px; border-radius: 22px; box-shadow: 0 6px 18px rgba(0,0,0,.25); display: block; }
    figcaption { margin-top: 12px; font-size: 18px; } figcaption span { display: block; color: #5A615B; font-size: 15px; margin-top: 3px; }
  </style><body><h1>${s.title}</h1><div class="row">
    ${col(path.join(HERE, 'today', s.today), 'Today (the real app, Dec 2)', 'Nothing on it is lost in A or B')}
    ${col(path.join(HERE, `${name}-A.png`), 'A · today\'s colours + stickers', 'Stickers replace the yellow squares and icon chips')}
    ${col(path.join(HERE, `${name}-B.png`), 'B · a look made for the stickers', 'Dark graphite, cream tags, marigold buttons')}
  </div></body>`;
  await shoot(sheet, path.join(HERE, `sheet-${name}.png`), 1310, 1060, 1.5);
  console.log('made', name);
}
