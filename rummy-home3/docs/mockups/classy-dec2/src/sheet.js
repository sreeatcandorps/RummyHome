// The comparison sheets. Every picture is either a real screenshot of today's app (today/*.png, CI run
// 46955427794) or a frame drawn by make.mjs. `crop: [from, to]` shows only those rows of the picture (in its own px).
(() => {
  const TODAY = 'Today<span>The real app, Dec 2 (a CI screenshot)</span>';
  const NEW = 'The classy look<span>A drawing. Nothing is built.</span>';
  const today = (file, cap = TODAY, crop) => ({ src: `../today/${file}.png`, cap, crop });
  const drawn = (file, cap = NEW, crop) => ({ src: `../${file}.png`, cap, crop });

  // Rows of today's screenshots, in px: the first live card, the first finished card, the top of the scorecard.
  const LIVE_CARD = [1038, 1372];
  const DONE_CARD = [1648, 1978];
  const SC_TOP = [0, 700];

  const SHEETS = {
    'home-light': {
      title: 'Home: today, and the classy look',
      note: 'The same six live games. Today three fit on the screen; in the classy look five do. Each card says one thing: which game, which round, how many players, when it started.',
      rows: [{ cols: [today('home-light'), drawn('home-light-6-live')] }],
    },
    'home-dark': {
      title: 'Home in the dark: today, and the classy look',
      note: 'The same dark colours the app has today, with the yellow taken out. One accent: green.',
      rows: [{ cols: [today('home-dark'), drawn('home-dark-5-live')] }],
    },
    cards: {
      title: 'The two cards, up close',
      note: 'Today a live game carries a yellow square, two pills, a type, a people icon and an arrow. The classy card is two lines of text. No scores on either.',
      rows: [
        { label: 'A live game', cols: [today('home-light', TODAY, LIVE_CARD), drawn('card-live-light')] },
        { label: 'A finished game', cols: [today('home-recent-light', TODAY, DONE_CARD), drawn('card-done-light')] },
        { label: 'Where the scores were: the theme pictures of Nov 27, never the app', cols: [
          { src: '../../../home-premium-v2/gemini/royal-darbar-light.png', cap: 'A live game in a Nov 27 theme picture<span>A drawing (Royal Darbar, #186). It added a line of scores.</span>', crop: [1132, 1436] },
          { src: '../../../home-premium-v2/gemini/royal-darbar-light.png', cap: 'A finished game in the same picture<span>A drawing. Three pills and a line of results.</span>', crop: [1852, 2228] },
        ] },
        { label: 'The same two, dark', cols: [drawn('card-live-dark', 'A live game<span>A drawing</span>'), drawn('card-done-dark', 'A finished game<span>A drawing</span>')] },
        { label: 'Question 1: a count, or initials?', cols: [drawn('card-live-light', 'A · A count (what I would build)<span>The same length for every game</span>'), drawn('card-live-initials-light', 'B · Initials<span>The first four, then how many more</span>')] },
        { label: 'The awkward cases', cols: [drawn('card-live-x2-light', 'A ×2 game says so, in grey<span>Only when the game is not ×1</span>'), drawn('card-done-tie-light', 'A tie<span>Both names, then "tied"</span>')] },
        { cols: [drawn('card-live-wrap-small-light', 'The small phone, large text, a date from last year<span>The date drops under the name. Nothing is cut.</span>'), { src: '', cap: '' }] },
      ],
    },
    'home-states-light': {
      title: 'Home with no live game, one, and five',
      note: 'The classy look, light. Live games are white cards; finished games are a plain list under them.',
      rows: [{ cols: [drawn('home-light-0-live', 'No live game'), drawn('home-light-1-live', 'One live game'), drawn('home-light-5-live', 'Five live games')] }],
    },
    'home-states-dark': {
      title: 'Home with no live game, one, and five: dark',
      note: 'The classy look, dark.',
      rows: [{ cols: [drawn('home-dark-0-live', 'No live game'), drawn('home-dark-1-live', 'One live game'), drawn('home-dark-5-live', 'Five live games')] }],
    },
    'scorecard-top': {
      title: 'The top of the Scorecard',
      note: 'Four pills become one line of text. The table under it is today\'s table, untouched; it only moves up a little.',
      rows: [
        { label: 'A game being played', cols: [today('scorecard-light', TODAY, SC_TOP), drawn('scorecard-top-light', NEW, SC_TOP)] },
        { label: 'Dark', cols: [today('scorecard-dark', TODAY, SC_TOP), drawn('scorecard-top-dark', NEW, SC_TOP)] },
        { label: 'A finished game', cols: [today('scorecard-completed-light', TODAY, SC_TOP), drawn('scorecard-top-completed-light', NEW, SC_TOP)] },
        { label: 'The other things the bar can say (the bar alone)', cols: [drawn('scorecard-bar-viewonly-light', 'Someone who can only look'), drawn('scorecard-bar-x10-light', 'A ×10 game<span>The one pill left: it opens the exact points, as today</span>')] },
        { cols: [drawn('scorecard-bar-awarded-light', 'A finished pool with awards'), drawn('scorecard-bar-deleted-light', 'A deleted game')] },
      ],
    },
    small: {
      title: 'The small phone, with large text',
      note: '360 dp wide, the phone\'s text size at 1.3. Today the first live card fills a third of the screen and the scorecard\'s pills take two rows.',
      rows: [
        { label: 'Home', cols: [today('home-small'), drawn('home-small-light-5-live'), drawn('home-small-dark-5-live', 'The classy look, dark<span>A drawing</span>')] },
        { label: 'The top of the Scorecard', cols: [today('scorecard-small', TODAY, [0, 1000]), drawn('scorecard-top-small-light', NEW, [0, 1000]), drawn('scorecard-bar-small-dark', 'The classy look, dark<span>The bar alone (CI has no dark picture of this phone)</span>')] },
      ],
    },
  };

  const name = new URLSearchParams(location.search).get('sheet') || 'home-light';
  const sheet = SHEETS[name];
  window.SHEET_NAMES = Object.keys(SHEETS);
  const col = (c) => (!c.src ? '<div class="col"></div>' : `
    <div class="col">
      <div class="cap">${c.cap}</div>
      <div class="shot${c.crop ? ' band' : ''}" ${c.crop ? `data-crop="${c.crop.join(',')}"` : ''}><img src="${c.src}" alt=""></div>
    </div>`);
  document.getElementById('root').innerHTML = `
    <div class="sheet">
      <h1>${sheet.title}</h1>
      <div class="note">${sheet.note}</div>
      ${sheet.rows.map((r) => `${r.label ? `<div class="rowlabel">${r.label}</div>` : ''}<div class="row">${r.cols.map(col).join('')}</div>`).join('')}
    </div>`;
  // Crops: once the picture has loaded, show only the rows asked for.
  window.applyCrops = () => document.querySelectorAll('.shot[data-crop]').forEach((shot) => {
    const img = shot.querySelector('img');
    const [from, to] = shot.dataset.crop.split(',').map(Number);
    const scale = shot.clientWidth / img.naturalWidth;
    shot.style.height = `${(Math.min(to, img.naturalHeight) - from) * scale}px`;
    img.style.marginTop = `${-from * scale}px`;
  });
})();
