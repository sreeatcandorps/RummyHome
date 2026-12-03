#!/usr/bin/env node
/**
 * The classy look (Sree, Dec 2 2026: "overly Indian … too busy … how do we make it more classy").
 * Pictures only: nothing here is app code. The page that explains them is docs/classy-design.md.
 *
 *   cd rummy-home3 && npm ci                      # the icon font and its glyph map come from @expo/vector-icons
 *   node docs/mockups/classy-dec2/make.mjs        # every picture
 *   node docs/mockups/classy-dec2/make.mjs dark   # only pictures whose name contains "dark"
 *
 * What it does: downloads Roboto and playwright-core into .cache/ (not committed), copies the app's icon font
 * there, writes src/icons.js, and photographs src/mock.html in headless Chrome at each phone's own size: the
 * Pixel 6 (1080 x 2400) and the small phone (1080 x 2340, 360 dp wide, text size 1.3). Then it lays the frames
 * out beside today's screens with src/sheet.html. It stops if a colour is not one constants/theme.ts already
 * has, if any text is under 4.5 : 1 against its background, or if any text is cut.
 *
 * today/*.png are real screenshots of `main` from CI run 46955427794 (Dec 2 2026); they are not made here.
 */
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const APP = path.resolve(HERE, '..', '..', '..');
const CACHE = path.join(HERE, '.cache');
const FONTS = path.join(CACHE, 'fonts');
const CHROME = process.env.CHROME || '/usr/local/bin/google-chrome';
const only = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const wanted = (name) => only.length === 0 || only.some((o) => name.includes(o));
mkdirSync(FONTS, { recursive: true });

// ---------- every colour in the pictures is one the app already has ----------
await import(pathToFileURL(path.join(HERE, 'src/tokens.js')).href);
const themeSource = readFileSync(path.join(APP, 'constants/theme.ts'), 'utf8');
const block = (name) => themeSource.slice(themeSource.indexOf(`const ${name}`), themeSource.indexOf('\n};', themeSource.indexOf(`const ${name}`)));
const [lightBlock, darkBlock] = [block('lightColors'), block('darkColors')];
for (const [, [token, light, dark]] of Object.entries(globalThis.TOKENS)) {
  for (const [source, value, mode] of [[lightBlock, light, 'light'], [darkBlock, dark, 'dark']]) {
    if (!new RegExp(`\\b${token}: '${value}'`).test(source)) throw new Error(`${token} is not ${value} in constants/theme.ts (${mode})`);
  }
}

// ---------- the font (Android's own, Open Font License) and the app's icons ----------
const roboto = path.join(FONTS, 'Roboto.ttf');
if (!existsSync(roboto)) {
  const res = await fetch('https://raw.githubusercontent.com/google/fonts/main/ofl/roboto/Roboto%5Bwdth,wght%5D.ttf');
  if (!res.ok) throw new Error(`Roboto: HTTP ${res.status}`);
  writeFileSync(roboto, Buffer.from(await res.arrayBuffer()));
}
const VECTOR = path.join(APP, 'node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons');
if (!existsSync(VECTOR)) throw new Error('run `npm ci` in rummy-home3 first (the icon font lives in node_modules)');
copyFileSync(path.join(VECTOR, 'Fonts/MaterialCommunityIcons.ttf'), path.join(FONTS, 'MaterialCommunityIcons.ttf'));
const glyphs = JSON.parse(readFileSync(path.join(VECTOR, 'glyphmaps/MaterialCommunityIcons.json'), 'utf8'));
const ICON_NAMES = ['plus', 'help-circle-outline', 'information-outline', 'home-variant', 'arrow-left', 'share-variant', 'dots-vertical', 'wifi-strength-4', 'signal-cellular-3', 'battery-80'];
const icons = Object.fromEntries(ICON_NAMES.map((n) => {
  if (!glyphs[n]) throw new Error(`no such icon: ${n}`);
  return [n, glyphs[n]];
}));
writeFileSync(path.join(HERE, 'src/icons.js'), `// Written by make.mjs from @expo/vector-icons' MaterialCommunityIcons glyph map.\nwindow.ICONS = ${JSON.stringify(icons, null, 1)};\n`);

// ---------- headless Chrome through playwright-core (kept in .cache, never in package.json) ----------
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require(path.join(CACHE, 'node_modules/playwright-core')));
} catch {
  console.log('installing playwright-core into .cache …');
  execFileSync('npm', ['i', '--prefix', CACHE, '--no-audit', '--no-fund', '--no-save', 'playwright-core@1.49.1'], { stdio: 'inherit' });
  ({ chromium } = require(path.join(CACHE, 'node_modules/playwright-core')));
}

// ---------- the pictures ----------
// Where today's table starts in each CI screenshot (px from the top): the new bar is drawn above that line.
const TODAY = {
  'scorecard-light': { file: 'today/scorecard-light.png', table: 391, label: 'S1', round: 4 },
  'scorecard-dark': { file: 'today/scorecard-dark.png', table: 391, label: 'S2', round: 2 },
  'scorecard-completed-light': { file: 'today/scorecard-completed-light.png', table: 465, label: 'S1', state: 'completed' },
  'scorecard-small': { file: 'today/scorecard-small.png', table: 492, label: 'S1', round: 4, top: 360, bot: 220 },
};
const frames = [];
for (const device of ['pixel6', 'small']) {
  const tag = device === 'small' ? 'small-' : '';
  for (const mode of ['light', 'dark']) {
    for (const live of [0, 1, 5]) frames.push({ name: `home-${tag}${mode}-${live}-live`, screen: 'home', device, mode, live });
  }
}
// The before / after pair shows the same six live games as today's light screenshot.
frames.push({ name: 'home-light-6-live', screen: 'home', device: 'pixel6', mode: 'light', live: 6 });
frames.push({ name: 'home-light-5-live-whole-page', screen: 'home', device: 'pixel6', mode: 'light', live: 5, tall: 1 });
frames.push({ name: 'home-light-5-live-initials', screen: 'home', device: 'pixel6', mode: 'light', live: 5, players: 'initials' });
// Scorecard: the new top bar above today's real table.
const sc = (name, key, device, mode) => {
  const { file, table, ...rest } = TODAY[key];
  frames.push({ name, screen: 'sc', device, mode, under: `../${file}`, crop: table, ...rest });
};
sc('scorecard-top-light', 'scorecard-light', 'pixel6', 'light');
sc('scorecard-top-dark', 'scorecard-dark', 'pixel6', 'dark');
sc('scorecard-top-completed-light', 'scorecard-completed-light', 'pixel6', 'light');
sc('scorecard-top-small-light', 'scorecard-small', 'small', 'light');
// The bar alone, for the states CI has no screenshot of.
for (const state of ['viewonly', 'x10', 'awarded', 'deleted']) {
  frames.push({ name: `scorecard-bar-${state}-light`, screen: 'sc', device: 'pixel6', mode: 'light', state, label: state === 'awarded' ? 'P3' : 'S1' });
}
frames.push({ name: 'scorecard-bar-small-dark', screen: 'sc', device: 'small', mode: 'dark', state: 'live' });

// One card alone, at the Pixel 6's size, for the close-ups.
const pieces = [];
for (const mode of ['light', 'dark']) {
  pieces.push({ name: `card-live-${mode}`, screen: 'piece', piece: 'live', mode });
  pieces.push({ name: `card-done-${mode}`, screen: 'piece', piece: 'done', mode });
}
pieces.push({ name: 'card-live-initials-light', screen: 'piece', piece: 'live', mode: 'light', players: 'initials' });
pieces.push({ name: 'card-live-x2-light', screen: 'piece', piece: 'live-x2', mode: 'light' });
pieces.push({ name: 'card-done-tie-light', screen: 'piece', piece: 'done-tie', mode: 'light' });
pieces.push({ name: 'card-live-wrap-small-light', screen: 'piece', piece: 'live-wrap', mode: 'light', device: 'small' });

const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--font-render-hinting=none', '--allow-file-access-from-files'] });
const fileUrl = (file, params) => `${pathToFileURL(path.join(HERE, file)).href}?${new URLSearchParams(params)}`;
let failed = false;

async function shoot(f, selector) {
  const { name, ...params } = f;
  const page = await browser.newPage({ viewport: { width: 1080, height: 2400 }, deviceScaleFactor: 1 });
  const problems = [];
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
  page.on('pageerror', (e) => problems.push(String(e)));
  await page.goto(fileUrl('src/mock.html', params));
  await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode().catch(() => {}))]));
  await page.waitForTimeout(100);
  const report = await page.evaluate(() => window.audit());
  for (const line of report.cut) problems.push(`cut text: ${line}`);
  for (const c of report.contrast) problems.push(`contrast ${c.ratio} : 1: "${c.text}"`);
  await page.locator(selector).screenshot({ path: path.join(HERE, `${name}.png`) });
  await page.close();
  const low = report.lowest ? ` · lowest text contrast ${report.lowest.ratio} : 1 ("${report.lowest.text}")` : '';
  console.log(`${problems.length ? 'FAIL' : 'ok  '} ${name}.png${low}`);
  for (const p of problems) console.log('     ', p);
  if (problems.length) failed = true;
}

for (const f of frames) if (wanted(f.name)) await shoot(f, '.phone');
for (const f of pieces) if (wanted(f.name)) await shoot(f, '.piece');

// ---------- the sheets: the frames beside today's screens ----------
const first = await browser.newPage();
await first.goto(fileUrl('src/sheet.html', {}));
const sheetNames = await first.evaluate(() => window.SHEET_NAMES);
await first.close();
for (const sheet of sheetNames) {
  const name = `sheet-${sheet}`;
  if (!wanted(name)) continue;
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: 2 });
  await page.goto(fileUrl('src/sheet.html', { sheet }));
  await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode().catch(() => {}))]));
  const missing = await page.evaluate(() => [...document.images].filter((i) => !i.naturalWidth).map((i) => i.getAttribute('src')));
  if (missing.length) { console.log('FAIL', name, 'missing', missing.join(', ')); failed = true; }
  await page.evaluate(() => window.applyCrops());
  await page.locator('.sheet').screenshot({ path: path.join(HERE, `${name}.png`) });
  await page.close();
  console.log('ok  ', `${name}.png`);
}

await browser.close();
if (failed) process.exit(1);
