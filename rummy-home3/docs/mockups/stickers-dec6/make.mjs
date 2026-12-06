#!/usr/bin/env node
/**
 * Stickers v2 — four frames per screen (A-light, A-dark, B-light, B-dark) obeying the confirmed design rules
 * (D65 colour contract, B01 one primary pill, B07 totals matter, quiet non-tappable facts, single border level in B).
 * Pictures only: nothing here is app code. The page that explains them is docs/sticker-design-v2.md.
 *
 *   cd rummy-home3 && npm ci
 *   node docs/mockups/stickers-dec6/make.mjs
 *
 * Headless Chrome on the agent VMs writes the screenshot but does not always exit: wait for the file to stop growing,
 * then SIGKILL Chrome.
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
const dec5Roboto = path.resolve(HERE, '..', 'stickers-dec5', '.cache', 'Roboto.ttf');
if (!existsSync(roboto)) {
  if (existsSync(dec5Roboto)) {
    copyFileSync(dec5Roboto, roboto);
  } else {
    const res = await fetch('https://raw.githubusercontent.com/google/fonts/main/ofl/roboto/Roboto%5Bwdth,wght%5D.ttf');
    if (!res.ok) throw new Error(`Roboto: HTTP ${res.status}`);
    writeFileSync(roboto, Buffer.from(await res.arrayBuffer()));
  }
}

const VECTOR = path.join(APP, 'node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons');
if (!existsSync(VECTOR)) throw new Error('run `npm ci` in rummy-home3 first (the icon font lives in node_modules)');
copyFileSync(path.join(VECTOR, 'Fonts/MaterialCommunityIcons.ttf'), path.join(CACHE, 'MaterialCommunityIcons.ttf'));
const glyphs = JSON.parse(readFileSync(path.join(VECTOR, 'glyphmaps/MaterialCommunityIcons.json'), 'utf8'));
const icon = (name, extra = '') => {
  if (!glyphs[name]) throw new Error(`no such icon: ${name}`);
  return `<i class="mdi ${extra}">&#${glyphs[name]};</i>`;
};

const sticker = (name) => path.join(HERE, 'stickers', `${name}.png`);

// ---------- the four looks ----------
// A-light / A-dark: exact tokens from constants/theme.ts + stickers + pure demotion of non-tappable status chips.
// B-light / B-dark: brave sticker-native look (warm studio paper / matte dark graphite), single border level,
//                   strict D65 colour contract (green/mint primary, marigold game identity only, quiet grey facts).
const LOOKS = {
  'A-light': {
    id: 'A-light', mode: 'light', family: 'A',
    page: '#F5F2E8', card: '#FFFFFF', line: '#E6E1D3', outline: '#8E928A',
    ink: '#1A1F1B', grey: '#5A615B', sunken: '#ECE7DA', recentBox: '#ECE7DA',
    btn: '#0E4D2A', btnInk: '#FFFFFF', btnEdge: '#083820',
    tileBg: '#F0DFAE', tileInk: '#3E2E07', tileBorder: 'transparent', tileShadow: 'none',
    countBg: '#ECE7DA', countInk: '#4A514B', countBorder: '#F5F2E8',
    tagBg: '#F0DFAE', tagInk: '#3E2E07', tagBorder: '#D8C284',
    factBg: '#ECE7DA', factInk: '#4F5650', factBorder: 'transparent',
    liveDot: '#0E4D2A', headChipBg: '#ECE7DA', headChipInk: '#5A615B',
    nav: '#FFFFFF', navInk: '#5A615B',
    seats: ['#0F766E', '#C2410C', '#1D4ED8', '#A21CAF'],
    pos: '#0C6331', neg: '#A8201A',
    winBg: '#D6F5DF', winInk: '#0B3B1F',
    tableHead: '#F1F1EA', lastRow: '#EAF7EE', dealCol: '#E3F2E8', winnerCol: '#FBF5E2',
    rule: '#0E4D2A', winnerRule: '#C7A243',
    snackBg: '#2C332F', snackInk: '#F1F2EE', snackBorder: 'transparent', undo: '#7FD39F',
    meBg: '#ECE7DA', meBorder: '#E6E1D3',
    texture: 'none', tilt: false, flat: false, showRounds: false,
  },
  'A-dark': {
    id: 'A-dark', mode: 'dark', family: 'A',
    page: '#0C120E', card: '#141B16', line: '#2A322C', outline: '#848C84',
    ink: '#ECEBE4', grey: '#B6BDB4', sunken: '#1B231D', recentBox: '#101712',
    btn: '#7FD39F', btnInk: '#063019', btnEdge: '#3FAF6E',
    tileBg: '#4A3A10', tileInk: '#F5E3B0', tileBorder: 'transparent', tileShadow: 'none',
    countBg: '#1B231D', countInk: '#C8CFC6', countBorder: '#0C120E',
    tagBg: '#4A3A10', tagInk: '#F5E3B0', tagBorder: '#7D6320',
    factBg: '#1B231D', factInk: '#B6BDB4', factBorder: 'transparent',
    liveDot: '#7FD39F', headChipBg: '#1B231D', headChipInk: '#B6BDB4',
    nav: '#080C09', navInk: '#9AA399',
    seats: ['#2DD4BF', '#FB923C', '#7DB4FF', '#F0ABFC'],
    pos: '#73DF9D', neg: '#FFA19A',
    winBg: '#1A4A2E', winInk: '#E3F8EA',
    tableHead: '#1F2622', lastRow: '#182D21', dealCol: '#173223', winnerCol: '#2B2514',
    rule: '#7FD39F', winnerRule: '#E3BE63',
    snackBg: '#252E28', snackInk: '#ECEBE4', snackBorder: '#354039', undo: '#7FD39F',
    meBg: '#141B16', meBorder: '#2A322C',
    texture: 'none', tilt: false, flat: false, showRounds: false,
  },
  'B-light': {
    id: 'B-light', mode: 'light', family: 'B',
    page: '#F7F4EC', card: '#FFFFFF', line: '#DED8C8', outline: '#7A817B',
    ink: '#161A17', grey: '#555C56', sunken: '#EFECE2', recentBox: '#F2EFE6',
    btn: '#0B522D', btnInk: '#FFFFFF', btnEdge: '#06361D',
    tileBg: '#FFFFFF', tileInk: '#161A17', tileBorder: '#D5CFC0', tileShadow: '0 2px 6px rgba(22,26,23,.06)',
    countBg: '#ECE8DD', countInk: '#4B524C', countBorder: '#D5CFC0',
    tagBg: '#F4C95D', tagInk: '#1D1504', tagBorder: '#D4A536',
    factBg: 'transparent', factInk: '#555C56', factBorder: 'transparent',
    liveDot: '#0E6B3A', headChipBg: 'transparent', headChipInk: '#555C56',
    nav: '#FFFFFF', navInk: '#555C56',
    seats: ['#0F766E', '#C2410C', '#1D4ED8', '#A21CAF'],
    pos: '#0B6633', neg: '#B4231B',
    winBg: '#D7F2E0', winInk: '#0A3D1F',
    tableHead: '#F3F0E7', lastRow: '#EBF7EF', dealCol: '#E3F4EA', winnerCol: '#FCF5DF',
    rule: '#0B522D', winnerRule: '#D4A536',
    snackBg: '#222724', snackInk: '#F5F3EE', snackBorder: 'transparent', undo: '#7FD39F',
    meBg: '#FFFFFF', meBorder: '#D5CFC0',
    texture: 'radial-gradient(120% 60% at 50% 0%, #FCFBF7 0%, #F7F4EC 65%)',
    tilt: true, flat: true, showRounds: true,
  },
  'B-dark': {
    id: 'B-dark', mode: 'dark', family: 'B',
    page: '#131518', card: '#1D2026', line: '#2E333D', outline: '#7B828E',
    ink: '#F2EFE7', grey: '#A4ABB5', sunken: '#252931', recentBox: '#181A1F',
    btn: '#6CE09C', btnInk: '#052915', btnEdge: '#38A565',
    tileBg: '#1D2026', tileInk: '#F2EFE7', tileBorder: '#343A46', tileShadow: '0 2px 8px rgba(0,0,0,.35)',
    countBg: '#2A2F38', countInk: '#CBD1DA', countBorder: '#3C4250',
    tagBg: '#F2C14E', tagInk: '#191304', tagBorder: '#C99829',
    factBg: 'transparent', factInk: '#A4ABB5', factBorder: 'transparent',
    liveDot: '#6CE09C', headChipBg: 'transparent', headChipInk: '#A4ABB5',
    nav: '#0D0E10', navInk: '#8C939E',
    seats: ['#2DD4BF', '#FB923C', '#7DB4FF', '#F0ABFC'],
    pos: '#6FE39E', neg: '#FF8F86',
    winBg: '#193D2B', winInk: '#9DF2BE',
    tableHead: '#23272F', lastRow: '#182B22', dealCol: '#173325', winnerCol: '#2D2616',
    rule: '#6CE09C', winnerRule: '#E5B84B',
    snackBg: '#2B303A', snackInk: '#F2EFE7', snackBorder: '#3E4553', undo: '#6CE09C',
    meBg: '#1D2026', meBorder: '#343A46',
    texture: 'repeating-linear-gradient(90deg, rgba(255,255,255,.014) 0 1px, transparent 1px 3px), radial-gradient(120% 70% at 50% 0%, #1C1F24 0%, #131518 60%)',
    tilt: true, flat: true, showRounds: true,
  },
};

const css = (L) => `
@font-face { font-family: Roboto; src: url('file://${roboto}'); }
@font-face { font-family: MDI; src: url('file://${path.join(CACHE, 'MaterialCommunityIcons.ttf')}'); }
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 412px; height: 915px; overflow: hidden; }
body { font-family: Roboto; color: ${L.ink}; background: ${L.page}; background-image: ${L.texture}; position: relative; }
.mdi { font-family: MDI; font-style: normal; line-height: 1; display: inline-block; }

/* system bars */
.status { height: 40px; padding: 14px 18px 0; display: flex; justify-content: space-between; font-size: 14px; font-weight: 500; color: ${L.ink}; }
.status .mdi { font-size: 15px; margin-left: 4px; }
.nav { position: absolute; left: 0; right: 0; bottom: 0; height: 52px; background: ${L.nav}; display: flex; justify-content: space-around; align-items: center; color: ${L.navInk}; font-size: 20px; border-top: 1px solid ${L.line}; }

/* home header */
.hdr { height: 60px; padding: 0 16px; display: flex; align-items: center; gap: 11px; }
.hdr img.logo { width: 42px; height: 42px; border-radius: 21px; filter: drop-shadow(0 2px 3px rgba(0,0,0,.22)); }
.hdr .t { font-size: 22px; font-weight: 700; flex: 1; letter-spacing: -0.2px; }
.hdr .mdi { font-size: 24px; color: ${L.ink}; }

/* home scroll area */
.scroll { position: absolute; top: 100px; left: 0; right: 0; bottom: 116px; overflow: hidden; padding: 0 16px; }
.hi { font-size: 26px; font-weight: 700; margin: 4px 0 18px; letter-spacing: -0.3px; }

/* primary CTA */
.newgame { height: 54px; border-radius: 27px; background: ${L.btn}; color: ${L.btnInk}; box-shadow: 0 4px 0 ${L.btnEdge}; display: flex; align-items: center; justify-content: center; gap: 9px; font-size: 17px; font-weight: 700; }
.newgame .mdi { font-size: 20px; }

/* secondary nav: Results + My players (equal halves) */
.tiles { display: flex; gap: 10px; margin: 22px 0 18px; }
.tile {
  flex: 1; height: 56px; border-radius: ${L.flat ? '18px' : '28px'};
  background: ${L.tileBg}; color: ${L.tileInk};
  border: 1.5px solid ${L.tileBorder}; box-shadow: ${L.tileShadow};
  display: flex; align-items: center; justify-content: center; gap: 8px;
  font-size: 16.5px; font-weight: 700; position: relative; padding: 0 10px;
  white-space: nowrap;
}
.tile img {
  height: 38px; width: auto; flex: none;
  margin: -4px 0 -4px -2px;
  filter: drop-shadow(0 2px 3px rgba(0,0,0,.26));
  ${L.tilt ? 'transform: rotate(-4deg);' : ''}
}
.count {
  position: absolute; top: -9px; right: 10px;
  min-width: 28px; height: 22px; padding: 0 7px; border-radius: 11px;
  background: ${L.countBg}; color: ${L.countInk};
  border: ${L.flat ? `1.5px solid ${L.page}` : `2px solid ${L.countBorder}`};
  font-size: 12.5px; font-weight: 700;
  display: flex; align-items: center; justify-content: center;
}

/* section containers: A keeps today's rounded box, B uses flat section headings (single border level) */
.box {
  ${L.flat
    ? 'background: transparent; border: 0; padding: 2px 0 14px; margin-bottom: 6px;'
    : `background: ${L.card}; border: 1px solid ${L.line}; border-radius: 16px; padding: 12px 14px 14px; margin-bottom: 14px;`
  }
}
.box.recent {
  ${L.flat
    ? 'background: transparent; border: 0; padding: 6px 0 14px;'
    : `background: ${L.recentBox};`
  }
}
.boxhead {
  display: flex; align-items: center; gap: 9px; height: ${L.flat ? '34px' : '38px'}; margin-bottom: ${L.flat ? '8px' : '8px'};
  ${L.flat ? 'padding: 0 2px;' : ''}
}
.head-chip {
  width: 32px; height: 32px; border-radius: 9px;
  background: ${L.headChipBg}; color: ${L.headChipInk};
  display: flex; align-items: center; justify-content: center; font-size: 18px; flex: none;
}
.live-dot { width: 9px; height: 9px; border-radius: 5px; background: ${L.liveDot}; flex: none; }
.head-ic { font-size: 18px; color: ${L.grey}; flex: none; }
.boxhead .t { font-size: ${L.flat ? '17px' : '18px'}; font-weight: 700; flex: 1; letter-spacing: ${L.flat ? '0.1px' : '0'}; }
.boxhead .info { font-size: 19px; color: ${L.grey}; }

/* game cards */
.game {
  background: ${L.card};
  border: 1px solid ${L.line};
  border-radius: ${L.flat ? '16px' : '14px'};
  min-height: ${L.flat ? '94px' : '102px'};
  margin-top: ${L.flat ? '10px' : '12px'};
  display: flex; align-items: center;
  padding: ${L.flat ? '11px 12px 11px 10px' : '10px 10px 10px 8px'};
  gap: 11px; position: relative;
  ${L.flat && L.mode === 'light' ? 'box-shadow: 0 2px 8px rgba(22,26,23,.05);' : ''}
  ${L.flat && L.mode === 'dark' ? 'box-shadow: 0 3px 10px rgba(0,0,0,.28);' : ''}
}
.box.recent .game {
  background: ${L.flat ? L.recentBox : L.card};
  ${L.flat ? 'box-shadow: none;' : ''}
}
.game:first-of-type { margin-top: 2px; }

/* sticker + game number badge */
.stk {
  width: 66px; height: 70px; position: relative; flex: none;
  display: flex; align-items: center; justify-content: center;
}
.stk img {
  max-width: 60px; max-height: 54px; margin-top: -8px;
  filter: drop-shadow(0 2px 3px rgba(0,0,0,.28));
  ${L.tilt ? 'transform: rotate(-4deg);' : ''}
}
.box.recent .stk img { opacity: ${L.flat ? '0.88' : '0.95'}; }
.num {
  position: absolute; bottom: 0; left: 50%;
  transform: translateX(-50%) ${L.tilt ? 'rotate(2deg)' : ''};
  background: ${L.tagBg}; color: ${L.tagInk};
  border: 1px solid ${L.tagBorder};
  font-size: 13px; font-weight: 800; line-height: 1;
  padding: 3px 8px; border-radius: 6px;
  box-shadow: 0 1px 3px rgba(0,0,0,.22);
  letter-spacing: 0.2px;
}

.gbody { flex: 1; min-width: 0; }
.gdate { font-size: ${L.flat ? '17.5px' : '17px'}; font-weight: 700; margin-bottom: ${L.flat ? '5px' : '6px'}; color: ${L.ink}; }
.box.recent .gdate { font-weight: 600; }

/* quiet facts on A (low-contrast subtle tags) vs B (pure typographic text, no pill chrome) */
.facts-a { display: flex; align-items: center; gap: 6px; flex-wrap: nowrap; white-space: nowrap; }
.chip-q {
  height: 24px; border-radius: 12px; padding: 0 9px;
  background: ${L.factBg}; color: ${L.factInk};
  display: inline-flex; align-items: center; gap: 4px;
  font-size: 12.5px; font-weight: 600;
}
.chip-q .mdi { font-size: 13px; }
.chip-q .dot-s { width: 6px; height: 6px; border-radius: 3px; background: ${L.liveDot}; }
.type { font-size: 13px; color: ${L.grey}; font-weight: 500; }
.ppl { font-size: 13px; color: ${L.grey}; margin-top: 5px; display: flex; align-items: center; gap: 5px; }
.ppl .mdi { font-size: 14px; }

.facts-b { display: flex; align-items: center; gap: 6px; font-size: 13.5px; color: ${L.grey}; font-weight: 500; white-space: nowrap; }
.facts-b .dot-s { width: 7px; height: 7px; border-radius: 4px; background: ${L.liveDot}; flex: none; }
.facts-b .sep { opacity: 0.75; }
.facts-b .mdi { font-size: 14px; }
.facts-b2 { display: flex; align-items: center; gap: 6px; font-size: 13px; color: ${L.grey}; margin-top: 4px; }
.facts-b2 .mdi { font-size: 13.5px; }
.facts-b2 .sep { opacity: 0.75; }

.chev { font-size: 22px; color: ${L.grey}; opacity: 0.85; flex: none; }

/* bottom bar */
.bottombar { position: absolute; left: 0; right: 0; bottom: 52px; height: 64px; background: ${L.page}; border-top: 1px solid ${L.line}; display: flex; gap: 10px; padding: 8px 12px; }
.bb { flex: 1; border-radius: 26px; display: flex; align-items: center; justify-content: center; }
.bb.home { background: ${L.btn}; color: ${L.btnInk}; box-shadow: 0 3px 0 ${L.btnEdge}; font-size: 24px; }
.bb.me { background: ${L.meBg}; border: 1.5px solid ${L.meBorder}; }
.av { width: 36px; height: 36px; border-radius: 18px; background: #0F766E; color: #FFFFFF; font-size: 14px; font-weight: 700; display: flex; align-items: center; justify-content: center; }

/* ---------- scorecard ---------- */
.schdr { height: 58px; padding: 0 12px 0 16px; display: flex; align-items: center; gap: 18px; }
.schdr .t { font-size: 21px; font-weight: 700; flex: 1; letter-spacing: -0.2px; }
.schdr .mdi { font-size: 24px; color: ${L.ink}; }

.scmeta { display: flex; align-items: center; gap: 10px; padding: 2px 14px 10px; }
.scstk { width: 54px; height: 54px; position: relative; flex: none; display: flex; align-items: center; justify-content: center; }
.scstk img { max-width: 48px; max-height: 44px; margin-top: -6px; filter: drop-shadow(0 2px 3px rgba(0,0,0,.28)); ${L.tilt ? 'transform: rotate(-5deg);' : ''} }
.scstk .num { font-size: 12px; padding: 2px 7px; bottom: -1px; }

/* A scorecard quiet subtle grey pills; B scorecard pure text facts */
.sc-facts-a { display: flex; align-items: center; gap: 6px; flex-wrap: nowrap; }
.sp-q {
  height: 28px; border-radius: 14px; padding: 0 10px;
  background: ${L.factBg}; color: ${L.factInk};
  display: inline-flex; align-items: center; gap: 4px;
  font-size: 13px; font-weight: 600; white-space: nowrap;
}
.sp-q .mdi { font-size: 14px; }

.sc-facts-b { display: flex; align-items: center; gap: 7px; font-size: 14px; color: ${L.grey}; font-weight: 500; flex-wrap: nowrap; white-space: nowrap; }
.sc-facts-b .mdi { font-size: 15px; margin-right: 2px; vertical-align: -1px; }
.sc-facts-b .sep { opacity: 0.5; }
.sc-facts-b .rd-em { color: ${L.ink}; font-weight: 600; }

.completed-note { font-size: 14.5px; color: ${L.grey}; padding: 0 16px 8px; font-weight: 500; }

/* scorecard table */
.table {
  margin: 2px 12px 0; background: ${L.card};
  border: 1px solid ${L.line}; border-radius: ${L.flat ? '16px' : '12px'};
  overflow: hidden;
  ${L.flat && L.mode === 'light' ? 'box-shadow: 0 3px 12px rgba(22,26,23,.06);' : ''}
  ${L.flat && L.mode === 'dark' ? 'box-shadow: 0 4px 14px rgba(0,0,0,.32);' : ''}
}
.row { display: grid; grid-template-columns: 48px repeat(4, 1fr); }
.row > div { border-right: 1px solid ${L.line}; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.row > div:last-child { border-right: 0; }

.hrow { height: ${L.flat ? '82px' : '76px'}; background: ${L.tableHead}; border-bottom: 1.5px solid ${L.line}; }
.hrow .rnd { font-size: 11px; font-weight: 700; color: ${L.grey}; letter-spacing: 0.4px; }
.ini { font-size: 17px; font-weight: 800; letter-spacing: 0.2px; }
.tot { font-size: ${L.flat ? '23px' : '21px'}; font-weight: 800; font-variant-numeric: tabular-nums; margin-top: 1px; }
.under { width: 18px; height: 3px; border-radius: 2px; margin-top: 5px; }
.small { font-size: 9.5px; font-weight: 800; letter-spacing: 0.35px; margin-top: 3px; display: flex; align-items: center; gap: 3px; color: ${L.ink}; }
.small.opens { color: ${L.grey}; font-weight: 700; }
.small img { height: 17px; margin-top: -1px; filter: drop-shadow(0 1px 2px rgba(0,0,0,.25)); }
.deal { background: ${L.dealCol}; box-shadow: inset 0 -2.5px 0 ${L.rule}; }
.winhead { background: ${L.winnerCol}; box-shadow: inset 0 -2.5px 0 ${L.winnerRule}; }
.winner img { height: 23px; margin-top: 2px; filter: drop-shadow(0 2px 2px rgba(0,0,0,.28)); }

.drow { height: ${L.flat ? '50px' : '48px'}; border-bottom: 1px solid ${L.line}; font-variant-numeric: tabular-nums; }
.drow .rn { font-size: 18px; font-weight: 700; line-height: 1; }
.drow .rd { font-size: 11px; color: ${L.grey}; margin-top: 2px; font-weight: 500; }
.drow .v { font-size: 18.5px; font-weight: 500; }
.cell-win { background: ${L.winBg}; color: ${L.winInk}; font-weight: 700; border-radius: 7px; width: 82%; height: 32px; display: flex; align-items: center; justify-content: center; }
.drow.last { background: ${L.lastRow}; border-top: 2px solid ${L.rule}; }

.why { font-size: 14.5px; padding: 12px 14px 8px; color: ${L.ink}; line-height: 1.4; }
.foot { font-size: 11px; font-style: italic; color: ${L.grey}; padding: 6px 14px 12px; line-height: 1.55; }

/* toast */
.snack {
  position: absolute; left: 12px; right: 12px; bottom: 138px; height: 56px;
  border-radius: 12px; background: ${L.snackBg}; color: ${L.snackInk};
  border: 1px solid ${L.snackBorder};
  display: flex; align-items: center; padding: 0 16px 0 12px; font-size: 15px; gap: 10px;
  box-shadow: 0 6px 16px rgba(0,0,0,.32);
}
.snack img { height: 44px; margin: -16px 0 -4px -2px; filter: drop-shadow(0 2px 3px rgba(0,0,0,.35)); ${L.tilt ? 'transform: rotate(-5deg);' : ''} }
.snack .u { margin-left: auto; color: ${L.undo}; font-weight: 700; font-size: 15.5px; }

/* scorecard action bar: Add round (filled primary) + Complete (outlined secondary) */
.scbtns { position: absolute; left: 0; right: 0; bottom: 52px; height: 80px; display: flex; gap: 10px; padding: 14px 12px; }
.scbtns .add { flex: 1; border-radius: 28px; background: ${L.btn}; color: ${L.btnInk}; box-shadow: 0 4px 0 ${L.btnEdge}; display: flex; align-items: center; justify-content: center; gap: 8px; font-size: 17px; font-weight: 700; }
.scbtns .cmp { flex: 1; border-radius: 28px; background: transparent; border: 2px solid ${L.outline}; display: flex; align-items: center; justify-content: center; gap: 8px; font-size: 16px; font-weight: 700; color: ${L.ink}; }
`;

const status = (time) => `<div class="status"><span>${time}</span><span>${icon('wifi')}${icon('signal-cellular-3')}${icon('battery-high')}</span></div>`;
const nav = () => `<div class="nav"><span>◀</span><span>●</span><span>■</span></div>`;
const homeHeader = () => `<div class="hdr"><img class="logo" src="file://${sticker('logo')}"><span class="t">EZ Score: Rummy</span>${icon('help-circle-outline')}</div>`;
const bottomBar = () => `<div class="bottombar"><div class="bb home">${icon('home')}</div><div class="bb me"><div class="av">ST</div></div></div>`;

const gameCard = (g, L) => {
  const stkName = g.type === 'Pool' ? 'podium' : 'scorecard';
  if (L.family === 'A') {
    return `
<div class="game" ${g.id ? `id="${g.id}"` : ''}>
  <div class="stk"><img src="file://${sticker(stkName)}"><span class="num">${g.n}</span></div>
  <div class="gbody">
    <div class="gdate">${g.date}</div>
    <div class="facts-a">${g.done
      ? `<span class="chip-q">${icon('flag-checkered')} Completed</span><span class="chip-q">${icon('crown-outline')} Creator</span>`
      : `<span class="chip-q"><span class="dot-s"></span>Active</span><span class="chip-q">${icon('crown-outline')} Creator</span><span class="type">${g.type}</span>`}</div>
    <div class="ppl">${g.done ? `<span class="type">${g.type}</span><span>·</span>` : ''}${icon('account-multiple-outline')} ${g.players}</div>
  </div>
  <span class="chev">${icon('chevron-right')}</span>
</div>`;
  }
  // Look B: clean typographic facts (no fake-button pills), optional Round N on live cards
  const roundPart = (!g.done && L.showRounds && g.round) ? `<span class="sep">·</span><span>Round ${g.round}</span>` : '';
  return `
<div class="game" ${g.id ? `id="${g.id}"` : ''}>
  <div class="stk"><img src="file://${sticker(stkName)}"><span class="num">${g.n}</span></div>
  <div class="gbody">
    <div class="gdate">${g.date}</div>
    <div class="facts-b">${g.done
      ? `${icon('flag-checkered')}<span>Completed</span><span class="sep">·</span><span>${g.type}</span>`
      : `<span class="dot-s"></span><span>Active</span><span class="sep">·</span><span>${g.type}</span>${roundPart}`}</div>
    <div class="facts-b2">${icon('crown-outline')}<span>Creator</span><span class="sep">·</span>${icon('account-multiple-outline')}<span>${g.players}</span></div>
  </div>
  <span class="chev">${icon('chevron-right')}</span>
</div>`;
};

const LIVE = [
  { n: 'P1', date: 'Dec 2 · 6:25 PM', type: 'Pool', players: 13, round: 4 },
  { n: 'S3', date: 'Dec 2 · 5:55 PM', type: 'Points', players: 3, round: 2 },
  { n: 'S2', date: 'Dec 2 · 4:55 PM', type: 'Points', players: 4, round: 3 },
  { n: 'S4', date: 'Dec 2 · 2:55 PM', type: 'Points', players: 20, round: 1, id: 'anchor' },
  { n: 'S1', date: 'Nov 30 · 7:55 PM', type: 'Points', players: 4, round: 4 },
  { n: 'P2', date: 'Nov 29 · 7:55 PM', type: 'Pool', players: 12, round: 5 },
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
    <div class="tile"><img src="file://${sticker('trophy')}"><span>Results</span></div>
    <div class="tile"><img src="file://${sticker('friends')}"><span>My players</span><span class="count">43</span></div>
  </div>
  <div class="box">
    <div class="boxhead">
      ${L.flat ? '<span class="live-dot"></span>' : `<span class="head-chip">${icon('cards-playing-outline')}</span>`}
      <span class="t">Live · 6</span>
      <span class="info">${icon('information-outline')}</span>
    </div>
    ${LIVE.map((g) => gameCard(g, L)).join('')}
  </div>
  <div class="box recent">
    <div class="boxhead">
      ${L.flat ? `<span class="head-ic">${icon('history')}</span>` : `<span class="head-chip">${icon('history')}</span>`}
      <span class="t">Recent</span>
      <span class="info">${icon('information-outline')}</span>
    </div>
    ${RECENT.map((g) => gameCard(g, L)).join('')}
  </div>
</div></div>
${bottomBar()}${nav()}
${scrolled ? `<script>const a=document.getElementById('anchor');document.getElementById('inner').style.transform='translateY(-'+(a.offsetTop-${L.flat ? 28 : 42})+'px)';</script>` : ''}`;

const SEATS = ['HT', 'PT', 'RK', 'ZZ'];
const scorecard = (L, { completed }) => {
  const head = (i, tot, extra) => {
    const isNeg = tot.startsWith('-');
    const isPos = tot.startsWith('+');
    const totColor = isNeg ? L.neg : (isPos ? L.pos : L.ink);
    const colClass = !completed && i === 3 ? 'deal' : (completed && i === 3 ? 'winhead' : '');
    return `<div class="${colClass}"><span class="ini" style="color:${L.seats[i]}">${SEATS[i]}</span><span class="tot" style="color:${totColor}">${tot}</span>${extra}</div>`;
  };
  const cell = (v, win, neg) => `<div>${win ? `<span class="cell-win v">${v}</span>` : `<span class="v" ${neg ? `style="color:${L.neg}"` : ''}>${v}</span>`}</div>`;
  const row = (n, d, cells, last) => `<div class="row drow ${last ? 'last' : ''}"><div><span class="rn">${n}</span><span class="rd">${d}</span></div>${cells.join('')}</div>`;
  const bar = (i) => `<span class="under" style="background:${L.seats[i]}"></span>`;

  const metaFacts = L.family === 'A'
    ? `<div class="sc-facts-a">
        <span class="sp-q">${icon('numeric')} Points</span>
        <span class="sp-q">${icon('account-multiple-outline')} 4 players</span>
        ${completed
          ? `<span class="sp-q">${icon('flag-checkered')} Completed</span>`
          : `<span class="sp-q">${icon('cards-playing-outline')} Round 4</span>`}
      </div>`
    : `<div class="sc-facts-b">
        <span>${icon('numeric')}Points</span>
        <span class="sep">·</span>
        <span>${icon('account-multiple-outline')}4 players</span>
        <span class="sep">·</span>
        ${completed
          ? `<span>${icon('flag-checkered')}Completed</span>`
          : `<span class="rd-em">${icon('cards-playing-outline')}Round 4</span>`}
      </div>`;

  return `
${status(completed ? '8:01' : '8:00')}
<div class="schdr">${icon('arrow-left')}<span class="t">Scorecard · S1</span>${icon('share-variant')}${icon('help-circle-outline')}${icon('dots-vertical')}</div>
<div class="scmeta">
  <div class="scstk"><img src="file://${sticker('scorecard')}"><span class="num">S1</span></div>
  ${metaFacts}
</div>
${completed ? '<div class="completed-note">Completed.</div>' : ''}
<div class="table">
  <div class="row hrow"><div><span class="rnd">RND</span></div>
    ${head(0, '+20', bar(0))}
    ${head(1, '-90', bar(1))}
    ${head(2, '-50', completed ? bar(2) : '<span class="small opens">OPENS</span>')}
    ${head(3, '+120', completed
      ? `<span class="winner"><img src="file://${sticker('crown')}"></span>`
      : `<span class="small"><img src="file://${sticker('auto')}">DEALS</span>`)}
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
  home: { today: 'home-light.png', todayDark: 'home-dark.png', draw: (L) => home(L, { scrolled: false }), title: 'Home', note: 'Top of Home · Primary green/mint CTA, stickers on game identity + nav, quiet status facts' },
  'home-recent': { today: 'home-recent-light.png', draw: (L) => home(L, { scrolled: true }), title: 'Home, scrolled to Recent', note: 'Live games + Recent completed games · A keeps grouped boxes, B uses flat single-border cards' },
  scorecard: { today: 'scorecard-light.png', draw: (L) => scorecard(L, { completed: false }), title: 'Scorecard, a live game', note: 'Totals stand out (green positive, red negative) · auto-rickshaw marks the dealer · facts stay quiet' },
  'scorecard-completed': { today: 'scorecard-completed-light.png', draw: (L) => scorecard(L, { completed: true }), title: 'Scorecard, a finished game', note: 'Crown marks the winner · no loud pills on non-tappable status facts' },
};

// Headless Chrome on the agent VMs writes the picture but does not always exit: wait for the file, then stop it.
const shoot = async (html, out, w, h, scale = 2.625) => {
  const file = path.join(BUILD, path.basename(out).replace(/\.png$/, '.html'));
  writeFileSync(file, html);
  rmSync(out, { force: true });
  const chrome = spawn(CHROME, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--no-first-run', '--hide-scrollbars',
    '--allow-file-access-from-files', `--user-data-dir=${path.join(CACHE, 'profile')}`,
    `--window-size=${w},${h}`, `--force-device-scale-factor=${scale}`,
    '--virtual-time-budget=3000', `--screenshot=${out}`, `file://${file}`,
  ], { stdio: 'ignore' });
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

const text = (html) => html
  .replace(/<script[\s\S]*?<\/script>/g, '')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&#\d+;/g, ' ')
  .replace(/\s+/g, ' ');

const LOOK_ORDER = ['A-light', 'A-dark', 'B-light', 'B-dark'];

// 1. Render all 16 phone frames and verify every word of today's screen is present.
for (const [name, s] of Object.entries(SCREENS)) {
  for (const lookKey of LOOK_ORDER) {
    const L = LOOKS[lookKey];
    const body = s.draw(L);
    const missing = TODAY_WORDS[name].filter((w) => !text(body).includes(w));
    if (missing.length) throw new Error(`${name} ${lookKey} drops: ${missing.join(', ')}`);
    await shoot(
      `<!doctype html><meta charset="utf-8"><style>${css(L)}</style><body>${body}</body>`,
      path.join(HERE, `${name}-${lookKey}.png`),
      412,
      915,
      2.625,
    );
  }
  console.log('frames ok:', name);
}

// 2. Render the four 2x2 comparison sheets (with Today thumbnail in the top-right corner).
for (const [name, s] of Object.entries(SCREENS)) {
  const cell = (lookKey, label, sub) => `
    <figure>
      <img src="file://${path.join(HERE, `${name}-${lookKey}.png`)}">
      <figcaption><b>${label}</b><span>${sub}</span></figcaption>
    </figure>`;

  const refBlock = s.todayDark
    ? `<div class="refbox">
        <div class="reftitle">Today (Dec 2)</div>
        <div class="refsub">Real app reference</div>
        <img class="refimg" src="file://${path.join(HERE, 'today', s.today)}">
        <div class="refcap">Light</div>
        <img class="refimg" src="file://${path.join(HERE, 'today', s.todayDark)}">
        <div class="refcap">Dark (note icon corners)</div>
      </div>`
    : `<div class="refbox">
        <div class="reftitle">Today (Dec 2)</div>
        <div class="refsub">Real app reference</div>
        <img class="refimg" src="file://${path.join(HERE, 'today', s.today)}">
        <div class="refcap">Nothing on it is lost</div>
      </div>`;

  const sheetHtml = `<!doctype html><meta charset="utf-8"><style>
    @font-face { font-family: Roboto; src: url('file://${roboto}'); }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { width: 1080px; height: 1840px; background: #EAE6DC; font-family: Roboto; color: #181C19; padding: 24px 28px 28px; }
    .top { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 18px; }
    h1 { font-size: 28px; font-weight: 800; letter-spacing: -0.3px; }
    .sub { font-size: 14.5px; color: #545B55; margin-top: 4px; }
    .layout { display: flex; gap: 24px; align-items: flex-start; }
    .grid { display: grid; grid-template-columns: 360px 360px; gap: 24px 26px; }
    figure { width: 360px; }
    figure img { width: 360px; height: 800px; border-radius: 22px; box-shadow: 0 8px 22px rgba(0,0,0,.22); display: block; }
    figcaption { margin-top: 9px; display: flex; justify-content: space-between; align-items: baseline; gap: 8px; padding: 0 4px; }
    figcaption b { font-size: 16px; font-weight: 800; }
    figcaption span { font-size: 13px; color: #545B55; }
    .rail { width: 254px; display: flex; flex-direction: column; gap: 16px; }
    .refbox { background: #F6F3EB; border: 1px solid #D6D0C2; border-radius: 16px; padding: 14px; text-align: center; }
    .reftitle { font-size: 15px; font-weight: 800; color: #181C19; }
    .refsub { font-size: 12.5px; color: #545B55; margin: 2px 0 10px; }
    .refimg { width: 184px; height: 409px; border-radius: 14px; box-shadow: 0 4px 12px rgba(0,0,0,.18); display: block; margin: 0 auto; }
    .refcap { font-size: 12px; color: #545B55; margin: 6px 0 12px; font-weight: 600; }
    .refcap:last-child { margin-bottom: 0; }
    .legend { background: #F6F3EB; border: 1px solid #D6D0C2; border-radius: 16px; padding: 14px 15px; font-size: 13px; line-height: 1.5; color: #363C37; }
    .legend b { color: #181C19; }
    .legend div + div { margin-top: 8px; }
  </style><body>
    <div class="top">
      <div>
        <h1>${s.title}</h1>
        <div class="sub">${s.note}</div>
      </div>
    </div>
    <div class="layout">
      <div class="grid">
        ${cell('A-light', 'A · Light', "Today's palette + stickers")}
        ${cell('A-dark', 'A · Dark', "Today's dark + stickers")}
        ${cell('B-light', 'B · Light', 'New look · warm paper')}
        ${cell('B-dark', 'B · Dark', 'New look · studio graphite')}
      </div>
      <div class="rail">
        ${refBlock}
        <div class="legend">
          <div><b>Top row (A):</b> today's Felt &amp; Brass light and green-black dark, with stickers and quiet status facts.</div>
          <div><b>Bottom row (B):</b> sticker-native look, single border level, green/mint primary CTA, marigold strictly for game tags.</div>
        </div>
      </div>
    </div>
  </body>`;

  await shoot(sheetHtml, path.join(HERE, `sheet-${name}.png`), 1080, 1840, 1.5);
  console.log('sheet ok:', name);
}

// 3. Render the sticker sheet (all 7 stickers on light and dark strips, with name, meaning, where).
const STICKER_LIST = [
  { file: 'logo', name: 'App logo', meaning: 'EZ Score badge', where: 'Home header (fills circle)' },
  { file: 'podium', name: 'Winners podium', meaning: 'Pool game', where: 'Pool cards & Pool scorecard' },
  { file: 'scorecard', name: 'Scorecard', meaning: 'Points game', where: 'Points cards & Points scorecard' },
  { file: 'trophy', name: 'Trophy', meaning: 'Results', where: 'Results button on Home' },
  { file: 'friends', name: 'Friends hugging (three men)', meaning: 'My players', where: 'My players button on Home' },
  { file: 'auto', name: 'Auto-rickshaw', meaning: 'Who deals', where: 'DEALS header & saved bar' },
  { file: 'crown', name: 'Crown', meaning: 'Game winner', where: 'Winner column (finished)' },
];

const stickerSheetHtml = `<!doctype html><meta charset="utf-8"><style>
  @font-face { font-family: Roboto; src: url('file://${roboto}'); }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { width: 1260px; height: 670px; background: #EAE6DC; font-family: Roboto; color: #181C19; padding: 26px 30px; }
  h1 { font-size: 26px; font-weight: 800; letter-spacing: -0.3px; }
  .sub { font-size: 14.5px; color: #545B55; margin: 4px 0 18px; }
  .strip { border-radius: 18px; padding: 18px 18px 16px; margin-bottom: 14px; }
  .strip.light { background: #F7F4EC; border: 1px solid #D6D0C2; }
  .strip.dark { background: #131518; border: 1px solid #2A2E37; color: #F2EFE7; }
  .slabel { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 12px; opacity: 0.72; }
  .cols { display: grid; grid-template-columns: repeat(7, 1fr); gap: 12px; }
  .well {
    height: 122px; border-radius: 14px; display: flex; align-items: center; justify-content: center; padding: 10px;
  }
  .strip.light .well { background: #FFFFFF; border: 1px solid #E2DDD0; }
  .strip.dark .well { background: #1D2026; border: 1px solid #2F343E; }
  .well img { max-width: 100px; max-height: 100px; filter: drop-shadow(0 3px 5px rgba(0,0,0,.25)); }
  .caps { display: grid; grid-template-columns: repeat(7, 1fr); gap: 12px; margin-top: 14px; padding: 0 4px; }
  .cap { text-align: center; }
  .cap .n { font-size: 14.5px; font-weight: 800; color: #181C19; }
  .cap .m { font-size: 13px; font-weight: 700; color: #0B522D; margin-top: 2px; }
  .cap .w { font-size: 11.5px; color: #545B55; margin-top: 3px; line-height: 1.35; }
  .foot { margin-top: 16px; font-size: 13px; color: #4C534D; background: #F6F3EB; border: 1px solid #D6D0C2; border-radius: 10px; padding: 9px 14px; }
</style><body>
  <h1>EZ Score — Sticker Set (v2)</h1>
  <div class="sub">7 glossy die-cut vinyl stickers · one sticker = one meaning · checked on light and dark surfaces</div>

  <div class="strip light">
    <div class="slabel">On light surface</div>
    <div class="cols">${STICKER_LIST.map((st) => `<div class="well"><img src="file://${sticker(st.file)}"></div>`).join('')}</div>
  </div>

  <div class="strip dark">
    <div class="slabel">On dark surface</div>
    <div class="cols">${STICKER_LIST.map((st) => `<div class="well"><img src="file://${sticker(st.file)}"></div>`).join('')}</div>
  </div>

  <div class="caps">
    ${STICKER_LIST.map((st) => `<div class="cap"><div class="n">${st.name}</div><div class="m">${st.meaning}</div><div class="w">${st.where}</div></div>`).join('')}
  </div>

  <div class="foot"><b>No stickers on section headings (Live · 6, Recent) or status facts (Active, Creator, Completed):</b> keeps one meaning per sticker and lets game cards stand out.</div>
</body>`;

await shoot(stickerSheetHtml, path.join(HERE, 'sticker-sheet.png'), 1260, 670, 1.5);
console.log('sticker-sheet ok');
