// The classy look, drawn: Home, its two cards, and the Scorecard's top bar. Mockup only, no app code.
// Open mock.html?screen=home&mode=light&device=pixel6&live=5 (see make.mjs for every picture).
(() => {
  const q = new URLSearchParams(location.search);
  const SCREEN = q.get('screen') || 'home';
  const MODE = q.get('mode') === 'dark' ? 'dark' : 'light';
  const DEVICE = q.get('device') === 'small' ? 'small' : 'pixel6';
  const LIVE_N = Number(q.get('live') ?? 5);
  const PLAYERS = q.get('players') === 'initials' ? 'initials' : 'count';
  const TALL = q.get('tall') === '1';

  // The two phones the CI photographs: the Pixel 6 (1080 x 2400, 2.625 px per dp) and the small phone
  // (1080 x 2340, 3 px per dp = 360 dp wide, with the phone's text size at 1.3).
  const PHONE = {
    pixel6: { px: [1080, 2400], density: 2.625, status: 49, fs: 1, time: '7:57' },
    small: { px: [1080, 2340], density: 3, status: 24, fs: 1.3, time: '7:57' },
  }[DEVICE];
  const W = PHONE.px[0] / PHONE.density;
  const H = PHONE.px[1] / PHONE.density;
  // Android 14 does not multiply every size by 1.3: big text grows less (24 sp becomes 26.4, not 31.2). This is
  // its table for 1.3, and it is what today's small-phone screenshots measure ("Hi Sree" is 1.1 times the Pixel 6's).
  const AT_1_3 = [[8, 10.4], [10, 13], [12, 15.6], [14, 18.8], [18, 21.6], [20, 23.6], [24, 26.4], [30, 30], [100, 100]];
  const sp = (n) => {
    if (PHONE.fs === 1) return n;
    const i = Math.max(1, AT_1_3.findIndex(([from]) => from >= n));
    const [[a, x], [b, y]] = [AT_1_3[i - 1], AT_1_3[i]];
    return Math.round((x + ((n - a) / (b - a)) * (y - x)) * 10) / 10;
  };

  const dark = MODE === 'dark';
  const vars = Object.entries(window.TOKENS).map(([k, [, light, dk]]) => `--${k}:${dark ? dk : light}`);
  vars.push(`--seat:${window.SEAT_ONE[dark ? 1 : 0]}`, `--seatInk:${dark ? '#06231F' : '#FFFFFF'}`);
  for (const n of [14, 16, 18, 20, 22, 24, 28, 32]) vars.push(`--s${n}:${sp(n)}px`);

  const ic = (name, size) => `<i class="mi" aria-hidden="true" style="font-size:${size}px">${String.fromCodePoint(window.ICONS[name])}</i>`;

  // ---------- the games: the same ones the CI phone shows today ----------
  const LIVE = [
    { name: 'Pool · P1', round: 4, players: 13, who: ['HT', 'PT', 'RK', 'ZZ'], when: 'Dec 2 · 6:25 PM' },
    { name: 'Points · S3', round: 12, players: 3, who: ['ST', 'HT', 'PT'], when: 'Dec 2 · 5:55 PM' },
    { name: 'Points · S2', round: 2, players: 4, who: ['ST', 'HT', 'PT', 'ZZ'], when: 'Dec 2 · 4:55 PM' },
    { name: 'Points · S4', round: 7, players: 20, who: ['ST', 'HT', 'PT', 'RK'], when: 'Dec 2 · 2:55 PM' },
    { name: 'Points · S1', round: 4, players: 4, who: ['HT', 'PT', 'RK', 'ZZ'], when: 'Nov 30 · 7:55 PM' },
    { name: 'Pool · P2', round: 1, players: 12, who: ['ST', 'RK', 'CC', 'ZZ'], when: 'Nov 29 · 7:55 PM' },
  ];
  const RECENT = [
    { name: 'Pool · P3', line: 'Priya won', when: 'Dec 2 · 4:55 PM' },
    { name: 'Points · S7', line: 'Harish won', when: 'Dec 1 · 7:55 PM' },
    { name: 'Points · S6', line: 'Zed won', when: 'Nov 28 · 8:15 PM' },
    { name: 'Pool · P4', line: 'Ravi won', when: 'Nov 27 · 9:40 PM' },
    { name: 'Points · S5', line: 'Sree and Cora tied', when: 'Nov 21 · 7:30 PM' },
  ];

  const people = (g) => {
    if (PLAYERS === 'count') return `${g.players} ${g.players === 1 ? 'player' : 'players'}`;
    const shown = g.who.slice(0, 4).join(' · ');
    return g.players > 4 ? `${shown} +${g.players - 4}` : shown;
  };
  const liveCard = (g, extra = '') => `
    <div class="card">
      <div class="row1"><span class="name">${g.name}</span><span class="when">${g.when}</span></div>
      <div class="row2"><b>Round ${g.round}</b> · ${people(g)}${extra}</div>
    </div>`;
  const doneRow = (g) => `
    <div class="row1"><span class="name">${g.name}</span><span class="when">${g.when}</span></div>
    <div class="row2">${g.line}</div>`;

  const sechead = (title, count) => `
    <div class="sechead"><h2>${title}${count ? `<span> · ${count}</span>` : ''}</h2><span class="info">${ic('information-outline', 20)}</span></div>`;

  const status = () => `
    <div class="status" style="height:${PHONE.status}px"><span>${PHONE.time}</span><span class="right">${ic('wifi-strength-4', 16)}${ic('signal-cellular-3', 16)}${ic('battery-80', 16)}</span></div>`;
  const nav = () => '<div class="nav"><i class="back"></i><i class="dot"></i><i class="sq"></i></div>';

  // ---------- Home ----------
  const home = () => {
    const live = LIVE.slice(0, LIVE_N);
    return `
      ${status()}
      <div class="appbar"><img class="logo" src="../../../../assets/icon-small.png" alt=""><span class="brand">EZ Score: Rummy</span><span class="tool">${ic('help-circle-outline', 24)}</span></div>
      <div class="scroll">
        <div class="hi">Hi Sree</div>
        <div class="newgame">${ic('plus', 20)}<span>New game</span></div>
        <div class="tiles"><div class="tile">Results</div><div class="tile">My players <span class="n">43</span></div></div>
        ${sechead('Live', live.length)}
        ${live.length ? `<div class="cards">${live.map((g) => liveCard(g)).join('')}</div>` : '<div class="quiet">No live game.</div>'}
        ${sechead('Recent')}
        <div class="list">${RECENT.map((g) => `<div class="item">${doneRow(g)}</div>`).join('')}</div>
        ${TALL ? '<div style="height:24px"></div>' : ''}
      </div>
      <div class="tabbar"><div class="tab on">${ic('home-variant', 26)}</div><div class="tab"><span class="avatar">ST</span></div></div>
      ${nav()}`;
  };

  // ---------- Scorecard: the top bar, then (when given) today's real table under it ----------
  const scLine = (state) => ({
    live: `<b>Round ${q.get('round') || 4}</b> · ${q.get('type') || 'Points'} · ${q.get('n') || 4} players`,
    completed: '<b class="done">Completed</b> · Points · 4 players',
    awarded: '<b class="done">Completed and awarded</b> · Pool · 6 players',
    viewonly: '<b>Round 4</b> · Points · 4 players · View only',
    x10: `<b>Round 4</b> · Points · 4 players · <span class="mult">×10 ${ic('information-outline', 14)}</span>`,
    deleted: '<b class="danger">Deleted</b> · Points · 4 players',
  }[state]);
  const scorecardTop = () => {
    const under = q.get('under');
    const table = Number(q.get('crop') || 0) / PHONE.density;
    // Today's screenshot goes under the new bar in two pieces: the table (from its top edge) and the bottom of the
    // screen (the buttons, kept at the bottom). The paper between them is where the table moved up.
    const [topH, botH] = [Number(q.get('top') || 400), Number(q.get('bot') || 260)];
    const img = (style) => `<img src="${under}" style="width:${W}px;${style}" alt="">`;
    // The header title shrinks to fit beside its three buttons, as it does today on the small phone.
    const title = DEVICE === 'small' ? ' style="font-size:19px"' : '';
    return `
      ${status()}
      <div class="appbar"><span class="tool">${ic('arrow-left', 24)}</span><span class="title"${title}>Scorecard · ${q.get('label') || 'S1'}</span><span class="tool">${ic('share-variant', 24)}</span><span class="tool">${ic('help-circle-outline', 24)}</span><span class="tool">${ic('dots-vertical', 24)}</span></div>
      <div class="sc-line">${scLine(q.get('state') || 'live')}</div>
      ${under ? `<div class="under" style="height:${topH}px">${img(`top:${-table}px`)}</div><div style="flex:1"></div><div class="under" style="height:${botH}px">${img('bottom:0')}</div>` : ''}`;
  };

  // ---------- one card alone, for the close-ups ----------
  const piece = () => ({
    live: () => liveCard(LIVE[0]),
    'live-x2': () => liveCard({ ...LIVE[3] }, ' · ×2'),
    'live-wrap': () => liveCard({ name: 'Points · S12', round: 104, players: 20, who: LIVE[3].who, when: 'Nov 30, 2025 · 10:25 PM' }),
    // The finished game in today's screenshot is P1 (Dec 2 · 4:55 PM), so the close-up shows that one.
    done: () => `<div class="list"><div class="item">${doneRow({ ...RECENT[0], name: 'Pool · P1' })}</div></div>`,
    'done-tie': () => `<div class="list"><div class="item">${doneRow(RECENT[4])}</div></div>`,
  }[q.get('piece') || 'live'])();

  const root = document.getElementById('root');
  const cls = SCREEN === 'piece' ? 'piece' : 'phone';
  const height = SCREEN === 'piece' || TALL || (SCREEN === 'sc' && !q.get('under')) ? 'auto' : `${H}px`;
  root.innerHTML = `<div class="${cls} ${MODE}" style="${vars.join(';')};width:${W}px;height:${height};zoom:${PHONE.density}">${
    SCREEN === 'home' ? home() : SCREEN === 'sc' ? scorecardTop() : piece()}</div>`;
  if (TALL) root.querySelector('.scroll').style.cssText = 'flex:none;overflow:visible';

  // ---------- checks make.mjs reads: contrast of every text against what is behind it, and cut text ----------
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const rgb = (s) => (s.match(/[\d.]+/g) || []).map(Number);
  const bgOf = (el) => { for (let e = el; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c.length && (c[3] ?? 1) > 0.99) return c; } return [255, 255, 255]; };
  window.audit = () => {
    const out = { contrast: [], cut: [], lowest: null };
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const text = n.textContent.trim();
      const el = n.parentElement;
      if (!text || el.closest('.status, .nav, .under') || el.classList.contains('mi')) continue;
      const fg = rgb(getComputedStyle(el).color);
      const bg = bgOf(el);
      const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x);
      const ratio = Math.round(((a + 0.05) / (b + 0.05)) * 100) / 100;
      if (!out.lowest || ratio < out.lowest.ratio) out.lowest = { ratio, text };
      if (ratio < 4.5) out.contrast.push({ ratio, text });
      if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflow !== 'visible') out.cut.push(text);
    }
    const phone = root.firstElementChild.getBoundingClientRect();
    root.querySelectorAll('.tile, .brand, .title, .name, .when').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.right > phone.right + 0.5 || el.scrollWidth > el.clientWidth + 1) out.cut.push(el.textContent.trim());
    });
    return out;
  };
})();
