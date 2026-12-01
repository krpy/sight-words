const { test, expect } = require('@playwright/test');

// Každý test začíná s čistým prohlížečem. Chyby JavaScriptu na stránce test shodí.
test.beforeEach(async ({ page }) => {
  page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message));
  // testy nesmí započítávat návštěvy do Cloudflare Web Analytics
  await page.route('**/*cloudflareinsights.com/**', route => route.abort());
});
test.afterEach(async ({ page }) => {
  expect(page.errors, 'chyby JavaScriptu na stránce').toEqual([]);
});

const open = page => page.goto('/index.html?test');
const state = page => page.evaluate(() => { const t = window.swTest(); return { session: t.session, i: t.i, memo: t.memo }; });
const stars = async page => Number(await page.textContent('#starNum'));

async function start(page, mode) {
  await page.click(`.mode[data-m=${mode}]`);
  await page.click('#start');
}

test('data: sady, slova a texty do sebe sedí', async ({ page }) => {
  await open(page);
  const problems = await page.evaluate(() => {
    const { GROUPS, words, I18N } = window.swTest();
    const out = [];
    const names = words.map(x => x.w);
    names.forEach((w, k) => { if (names.indexOf(w) !== k) out.push(`slovo "${w}" je ve words dvakrát`); });
    words.forEach(x => {
      ['w', 's', 't', 'te'].forEach(f => { if (typeof x[f] !== 'string' || !x[f].trim()) out.push(`slovo "${x.w}": chybí pole ${f}`); });
      if (!/^<svg[\s\S]*<\/svg>$/.test(x.svg || '')) out.push(`slovo "${x.w}": obrázek není celé SVG`);
      else if (new DOMParser().parseFromString(x.svg, 'image/svg+xml').querySelector('parsererror')) out.push(`slovo "${x.w}": SVG obsahuje chybu`);
      if (!GROUPS.some(g => g.words.includes(x.w))) out.push(`slovo "${x.w}" není v žádné sadě`);
    });
    const ids = GROUPS.map(g => g.id);
    ids.forEach((id, k) => { if (ids.indexOf(id) !== k) out.push(`sada ${id} je v GROUPS dvakrát`); });
    GROUPS.forEach(g => g.words.forEach(w => { if (!names.includes(w)) out.push(`sada ${g.id}: slovo "${w}" chybí ve words`); }));
    const en = Object.keys(I18N.en), cs = Object.keys(I18N.cs);
    en.filter(k => !cs.includes(k)).forEach(k => out.push(`text "${k}" chybí v češtině`));
    cs.filter(k => !en.includes(k)).forEach(k => out.push(`text "${k}" chybí v angličtině`));
    return out;
  });
  expect(problems).toEqual([]);
});

test('všechny texty rozhraní jsou vyplněné v obou jazycích', async ({ page }) => {
  await open(page);
  for (const l of ['en', 'cs']) {
    await page.click(`#langSw [data-l=${l}]`);
    const empty = await page.evaluate(() => [...document.querySelectorAll('[data-i]')].filter(el => !el.textContent.trim()).map(el => el.dataset.i));
    expect(empty, `prázdné texty (${l})`).toEqual([]);
  }
});

test('přehled: hlavní obrazovka i karty se zobrazí a stránka nepřetéká do strany', async ({ page }) => {
  await open(page);
  await expect(page.locator('.mode')).toHaveCount(4);
  await expect(page.locator('#start')).toBeEnabled();
  let overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  await page.click('#tabCards');
  await expect(page.locator('#grid .card').first()).toBeVisible();
  await expect(page.locator('#modes')).toBeHidden();
  await page.click('#tabPlay');
  await expect(page.locator('#modes')).toBeVisible();
  await expect(page.locator('#grid')).toBeHidden();
  await page.click('#tabCards');
  overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test('hlavní obrazovka: výběr hry, sady a text tlačítka Začít', async ({ page }) => {
  await open(page);
  await page.click('.mode[data-m=memo]');
  await expect(page.locator('.mode[data-m=memo]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#startLbl')).toHaveText(/pairs/);
  await page.click('.mode[data-m=read]');
  await expect(page.locator('#startLbl')).toHaveText('Start · 8 words');
  // vypnout všechny sady → Začít nejde
  const on = page.locator('.chip[aria-pressed=true]');
  while (await on.count()) await on.first().click();
  await expect(page.locator('#start')).toBeDisabled();
  await expect(page.locator('#poolWords')).toHaveText('—');
  await page.click('.chip[data-id=s1]');
  await expect(page.locator('#poolWords')).toContainText('see');
  await expect(page.locator('#start')).toBeEnabled();
});

test('čtení s rodičem: kolo, hvězdičky a slova k opakování', async ({ page }) => {
  await open(page);
  await start(page, 'read');
  const { session } = await state(page);
  expect(session.length).toBeGreaterThan(1);
  const wrong = session[0].w;
  for (let k = 0; k < session.length; k++) {
    await expect(page.locator('#bigWord')).toHaveText(session[k].w);
    await page.click(k === 0 ? '#no' : '#yes');
  }
  await expect(page.locator('#stDone')).toBeVisible();
  await expect(page.locator('#doneList')).toContainText(wrong);
  expect(await stars(page)).toBeGreaterThan(0);

  // chybné slovo jde zopakovat; po správné odpovědi zmizí ze sady „K opakování“
  await page.click('#again');
  await expect(page.locator('#bigWord')).toHaveText(wrong);
  await page.click('#yes');
  await expect(page.locator('#stDone')).toBeVisible();
  await page.click('#change');
  await expect(page.locator('.chip[data-id=miss]')).toHaveCount(0);
});

test('chybné slovo se uloží do sady „K opakování“ i po načtení stránky', async ({ page }) => {
  await open(page);
  await start(page, 'read');
  const { session } = await state(page);
  for (let k = 0; k < session.length; k++) {
    await expect(page.locator('#bigWord')).toHaveText(session[k].w); // rychlé dvojí klepnutí aplikace schválně ignoruje
    await page.click('#no');
  }
  await expect(page.locator('#stDone')).toBeVisible();
  await page.reload();
  await expect(page.locator('.chip[data-id=miss]')).toHaveAttribute('title', new RegExp(`\\b${session[0].w}\\b`));
  await expect(page.locator('#poolWords')).toContainText(session[0].w);
});

test('najdi slovo: kolo dojde do konce, špatná volba se zablokuje', async ({ page }) => {
  await open(page);
  await start(page, 'find');
  const { session } = await state(page);
  for (let k = 0; k < session.length; k++) {
    await expect(page.locator('#fChoices .choice')).toHaveCount(3);
    if (k === 0) {
      const bad = page.locator(`#fChoices .choice:not([data-w="${session[k].w}"])`).first();
      await bad.click();
      await expect(bad).toBeDisabled();
    }
    await page.click(`#fChoices .choice[data-w="${session[k].w}"]`);
    if (k < session.length - 1) await expect.poll(async () => (await state(page)).i).toBe(k + 1);
  }
  await expect(page.locator('#stDone')).toBeVisible();
  await expect(page.locator('#doneList')).toContainText(session[0].w);
});

test('pexeso: všechny dvojice jdou najít', async ({ page }) => {
  await open(page);
  await start(page, 'memo');
  const { memo } = await state(page);
  expect(memo.pairs).toBeGreaterThanOrEqual(2);
  const pairs = {};
  memo.cards.forEach((c, k) => (pairs[c.w] = pairs[c.w] || []).push(k));
  for (const [a, b] of Object.values(pairs)) {
    await page.click(`.mc[data-k="${a}"]`);
    await page.click(`.mc[data-k="${b}"]`);
    await expect(page.locator(`.mc[data-k="${a}"]`)).toHaveClass(/done/);
  }
  await expect(page.locator('#stDone')).toBeVisible();
  expect(await stars(page)).toBeGreaterThan(0);
});

test('jazyk: přepnutí na češtinu zůstane i po načtení stránky', async ({ page }) => {
  await open(page);
  await page.click('#langSw [data-l=cs]');
  await expect(page.locator('#startLbl')).toHaveText('Začít · 8 slov');
  await expect(page.locator('h1 .h-play')).toHaveText('Co si dnes zahrajeme?');
  await page.reload();
  await expect(page.locator('#startLbl')).toHaveText('Začít · 8 slov');
  await page.click('#langSw [data-l=en]');
  await expect(page.locator('#startLbl')).toHaveText('Start · 8 words');
});

test('poškozená nebo stará uložená data aplikaci neshodí', async ({ page }) => {
  await open(page);
  const bad = [
    { sw_sel: '{nejde', sw_n: '"abc"', sw_opt: 'null', sw_miss: '5', sw_stars: '"x"' },
    { sw_sel: '"s1"', sw_n: '-3', sw_opt: '[1,2]', sw_miss: '{"a":1}', sw_stars: '-7' },
    { sw_sel: '["neexistuje", 7]', sw_n: '0', sw_opt: '{"mode":"nic"}', sw_miss: '["neexistuje"]' },
  ];
  for (const data of bad) {
    await page.evaluate(d => { localStorage.clear(); Object.entries(d).forEach(([k, v]) => localStorage.setItem(k, v)); }, data);
    await page.reload();
    await expect(page.locator('#crash')).toHaveCount(0);
    await expect(page.locator('#starNum')).toHaveText(/^\d+$/);
    expect(await stars(page)).toBeGreaterThanOrEqual(0);
  }
});

test('když aplikace přesto spadne, ukáže se tlačítko „Začít znovu“', async ({ page }) => {
  // simulace pádu: do stránky se vloží chyba, která nastane při spuštění
  await page.route('**/index.html*', async route => {
    const res = await route.fetch();
    const body = (await res.text()).replace('window.swReady = true;', "throw new Error('simulovaný pád');");
    await route.fulfill({ response: res, body });
  });
  await open(page);
  await expect(page.locator('#crash button')).toBeVisible();
  page.errors = page.errors.filter(e => !e.includes('simulovaný pád'));
  await page.unroute('**/index.html*');
  await page.locator('#crash button').click();
  await expect(page.locator('.mode').first()).toBeVisible();
  await expect(page.locator('#crash')).toHaveCount(0);
});

test('pexeso pro více hráčů: dvojice = hraje znovu, netrefa = další hráč, na konci vítěz', async ({ page }) => {
  await open(page);
  await page.click('.mode[data-m=memo]');
  await expect(page.locator('#playersRow')).toBeVisible();
  await page.click('#players [data-p="3"]');
  await expect(page.locator('#startLbl')).toContainText('3 players');
  await page.click('#start');
  await expect(page.locator('#memoPlayers .pl')).toHaveCount(3);
  await expect(page.locator('#memoPlayers .pl.cur')).toContainText('Player 1');
  const { memo } = await state(page);
  const pairs = {};
  memo.cards.forEach((c, k) => (pairs[c.w] = pairs[c.w] || []).push(k));
  const list = Object.values(pairs);
  // hráč 1 najde dvojici → hraje dál
  await page.click(`.mc[data-k="${list[0][0]}"]`);
  await page.click(`.mc[data-k="${list[0][1]}"]`);
  await expect(page.locator(`.mc[data-k="${list[0][0]}"]`)).toHaveClass(/done/);
  await expect(page.locator('#memoPlayers .pl.cur')).toContainText('Player 1');
  await expect(page.locator('#memoPlayers .pl.p1 b')).toHaveText('1');
  // hráč 1 netrefí → na tahu hráč 2
  await page.click(`.mc[data-k="${list[1][0]}"]`);
  await page.click(`.mc[data-k="${list[2][0]}"]`);
  await expect(page.locator('#memoPlayers .pl.cur')).toContainText('Player 2');
  await expect(page.locator('#memoPlayers .pl.cur')).toContainText('Turn');
  await expect(page.locator('#turnToast')).toHaveText('Player 2’s turn');
  await expect(page.locator('#turnToast')).toHaveClass(/show/);
  await expect(page.locator('#memo')).not.toHaveClass(/p2/);   // karty nemění barvu
  // hráč 2 najde všechny zbývající dvojice → vyhraje
  for (const [a, b] of list.slice(1)) {
    await page.click(`.mc[data-k="${a}"]`);
    await page.click(`.mc[data-k="${b}"]`);
    await expect(page.locator(`.mc[data-k="${a}"]`)).toHaveClass(/done/);
  }
  await expect(page.locator('#stDone')).toBeVisible();
  await expect(page.locator('#doneTitle')).toHaveText('Player 2 wins!');
  await expect(page.locator('#doneList')).toContainText(`Player 1: 1 · Player 2: ${list.length - 1} · Player 3: 0`);
});

test('pexeso: počet hráčů se ukazuje jen u pexesa a zůstane uložený', async ({ page }) => {
  await open(page);
  await expect(page.locator('#playersRow')).toBeHidden();
  await page.click('.mode[data-m=memo]');
  await page.click('#players [data-p="2"]');
  await page.reload();
  await expect(page.locator('#players [data-p="2"]')).toHaveAttribute('aria-pressed', 'true');
  await page.click('.mode[data-m=read]');
  await expect(page.locator('#playersRow')).toBeHidden();
});

test('vyslovování slov jde vypnout: nic se nečte a Najdi slovo ukáže obrázek', async ({ page }) => {
  await page.addInitScript(() => {
    window.__said = [];
    const orig = window.speechSynthesis && speechSynthesis.speak.bind(speechSynthesis);
    if (window.speechSynthesis) speechSynthesis.speak = u => { window.__said.push(u.text); };
  });
  await open(page);
  const voice = page.locator('#optVoice');
  await expect(voice).toBeChecked();
  await page.locator('#voiceRow').click();
  await expect(voice).not.toBeChecked();
  await page.evaluate(() => { window.__said = []; });
  // karty: klepnutí nic neřekne, tip se schová
  await page.click('#tabCards');
  await expect(page.locator('#sayTip')).toBeHidden();
  await page.locator('#grid .card').first().click();
  // najdi slovo: obrázek místo reproduktoru
  await page.click('#tabPlay');
  await page.click('.mode[data-m=find]');
  await expect(page.locator('#modeDesc')).toContainText('picture');
  await page.click('#start');
  await expect(page.locator('#fPic')).toBeVisible();
  await expect(page.locator('#fPlay')).toBeHidden();
  await page.waitForTimeout(600);
  expect(await page.evaluate(() => window.__said)).toEqual([]);
  // nastavení zůstane i po načtení
  await page.reload();
  await expect(page.locator('#optVoice')).not.toBeChecked();
});

test('pexeso: slovo se přečte u první i druhé karty a karty zůstanou otočené podle nastavení', async ({ page }) => {
  await page.addInitScript(() => {
    window.__said = [];
    if (window.speechSynthesis) speechSynthesis.speak = u => { window.__said.push(u.text); };
  });
  await open(page);
  await page.click('.mode[data-m=memo]');
  await expect(page.locator('#flipRow')).toBeVisible();
  await page.click('#flipSeg [data-s="3"]');
  await page.click('#start');
  const { memo } = await state(page);
  const words = memo.cards.map((c, k) => ({ ...c, k })).filter(c => c.t === 'w');
  // dvě různá slova (dvě karty se slovem) → obě se přečtou
  await page.evaluate(() => { window.__said = []; });
  await page.click(`.mc[data-k="${words[0].k}"]`);
  await page.click(`.mc[data-k="${words[1].k}"]`);
  await expect.poll(() => page.evaluate(() => window.__said)).toEqual([words[0].w, words[1].w]);
  // nastaveno 3 s: po 2 s jsou karty pořád otočené, po 3,5 s už ne
  await page.waitForTimeout(2000);
  await expect(page.locator(`.mc[data-k="${words[0].k}"]`)).toHaveClass(/open/);
  await page.waitForTimeout(1500);
  await expect(page.locator(`.mc[data-k="${words[0].k}"]`)).not.toHaveClass(/open/);
  // nastavení zůstane uložené
  await page.click('#closeBtn');
  await page.reload();
  await expect(page.locator('#flipSeg [data-s="3"]')).toHaveAttribute('aria-pressed', 'true');
});

test('pexeso: jména hráčů jdou změnit a ukážou se ve hře i na konci', async ({ page }) => {
  await open(page);
  await page.click('.mode[data-m=memo]');
  await expect(page.locator('#nameRows')).toBeHidden();          // jeden hráč → bez jmen
  await page.click('#players [data-p="2"]');
  await expect(page.locator('#nameRows input')).toHaveCount(2);
  await page.fill('#pname0', 'Anna');
  await page.fill('#pname1', '<b>Tom</b>');                     // nesmí se vložit jako HTML
  await page.reload();
  await expect(page.locator('#pname0')).toHaveValue('Anna');
  await page.click('#start');
  await expect(page.locator('#memoPlayers .pl.p1')).toContainText('Anna');
  await expect(page.locator('#memoPlayers .pl.p2')).toContainText('<b>Tom</b>');
  await expect(page.locator('#turnToast')).toHaveText('Anna’s turn');
  const { memo } = await state(page);
  const pairs = {};
  memo.cards.forEach((c, k) => (pairs[c.w] = pairs[c.w] || []).push(k));
  for (const [a, b] of Object.values(pairs)) {
    await page.click(`.mc[data-k="${a}"]`);
    await page.click(`.mc[data-k="${b}"]`);
    await expect(page.locator(`.mc[data-k="${a}"]`)).toHaveClass(/done/);
  }
  await expect(page.locator('#doneTitle')).toHaveText('Anna wins!');
  await expect(page.locator('#doneList')).toContainText('Anna: ');
  // prázdné jméno → zase „Player 2“
  await page.click('#change');
  await page.fill('#pname1', '');
  await page.click('#start');
  await expect(page.locator('#memoPlayers .pl.p2')).toContainText('Player 2');
});

// ---------- slovní sudoku ----------
const sudState = page => page.evaluate(() => { const t = window.swTest(); return { sud: t.sud, SP: t.SP }; });
async function solveSudoku(page) {
  const { SP } = await sudState(page);
  for (let a = 0; a < SP.cells.length; a++) {
    const c = SP.cells[a];
    if (c.given || c.placed) continue;
    const tile = page.locator(`#sBank .stile[data-v="${c.v}"]`);
    if ((await tile.getAttribute('aria-pressed')) !== 'true') await tile.click();   // znovu klepnout = zrušit výběr
    await page.click(`#sBoard .scell[data-a="${a}"]`);
    await expect(page.locator(`#sBoard .scell[data-a="${a}"]`)).toHaveClass(/placed/);
  }
}

test('sudoku: generátor dá vždy právě jedno řešení', async ({ page }) => {
  await open(page);
  const bad = await page.evaluate(() => {
    const { sudMake, sudCount } = window.swTest(); const out = [];
    for (const n of [4, 6]) for (const blanks of (n === 4 ? [4, 8] : [10, 18])) for (let k = 0; k < 15; k++) {
      const p = sudMake(n, blanks);
      const g = p.sol.map((v, a) => p.given[a] ? v : -1);
      if (sudCount([...g], n) !== 1) out.push(`${n}x${n}: víc řešení`);
      if (g.filter(v => v < 0).length !== blanks) out.push(`${n}x${n}: ${g.filter(v => v < 0).length} prázdných místo ${blanks}`);
      // řešení je platné: každý řádek a sloupec obsahuje každé slovo jednou
      for (let r = 0; r < n; r++) {
        if (new Set(p.sol.slice(r * n, r * n + n)).size !== n) out.push('špatný řádek');
        if (new Set(p.sol.filter((_, a) => a % n === r)).size !== n) out.push('špatný sloupec');
      }
    }
    return out;
  });
  expect(bad).toEqual([]);
});

test('sudoku: celé kolo 4×4 jde dohrát a připíšou se hvězdičky', async ({ page }) => {
  await open(page);
  await page.click('.mode[data-m=sudoku]');
  await expect(page.locator('#sizeRow')).toBeVisible();
  await expect(page.locator('#playersRow')).toBeHidden();
  await expect(page.locator('#startLbl')).toHaveText('Start · 4 × 4');
  await page.click('#start');
  await expect(page.locator('#sBoard .scell')).toHaveCount(16);
  await expect(page.locator('#sBank .stile')).toHaveCount(4);
  for (let k = 0; k < 5; k++) {
    await solveSudoku(page);
    if (k < 4) {
      await expect(page.locator('#sOver')).toBeVisible();
      await expect(page.locator('#sWords button')).toHaveCount(4);
      await page.click('#sNext');
      await expect(page.locator('#sOver')).toBeHidden();
    }
  }
  await expect(page.locator('#stDone')).toBeVisible();
  await expect(page.locator('#doneMsg')).toContainText('Mistakes: 0');
  expect(await stars(page)).toBe(3);
});

test('sudoku: špatné slovo se nepoloží, ukáže proč; nápověda ukáže políčko', async ({ page }) => {
  await open(page);
  await page.click('.mode[data-m=sudoku]');
  await page.click('#start');
  const { SP } = await sudState(page);
  const a = SP.cells.findIndex(c => !c.given);
  const wrong = (SP.cells[a].v + 1) % 4;
  await page.click(`#sBank .stile[data-v="${wrong}"]`);
  await page.click(`#sBoard .scell[data-a="${a}"]`);
  await expect(page.locator(`#sBoard .scell[data-a="${a}"]`)).toHaveClass(/empty/);
  await expect(page.locator('#sMsg')).toContainText(SP.words[wrong]);
  expect((await sudState(page)).sud.misses).toBe(1);
  // bez vybraného slova: klepnutí jen připomene výběr
  await page.click(`#sBank .stile[data-v="${wrong}"]`);   // zrušit výběr
  await page.click(`#sBoard .scell[data-a="${a}"]`);
  await expect(page.locator('#sMsg')).toHaveText('Pick a word first.');
  // nápověda
  await page.click('#sHint');
  await expect(page.locator('#sBoard .scell.hintc')).toHaveCount(1);
  await expect(page.locator('#sBank .stile.sel')).toHaveCount(1);
  // barvy a tvary jdou vypnout
  await expect(page.locator('#sBank .stile .shape').first()).toBeVisible();
  await page.click('#sShapes');
  await expect(page.locator('#sBank .stile .shape')).toHaveCount(0);
});

test('sudoku: přetažením slova na políčko se slovo položí', async ({ page }) => {
  await open(page);
  await page.click('.mode[data-m=sudoku]');
  await page.click('#start');
  const { SP } = await sudState(page);
  const a = SP.cells.findIndex(c => !c.given);
  const from = await page.locator(`#sBank .stile[data-v="${SP.cells[a].v}"]`).boundingBox();
  const to = await page.locator(`#sBoard .scell[data-a="${a}"]`).boundingBox();
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(from.x + from.width / 2 + 20, from.y, { steps: 3 });
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect(page.locator(`#sBoard .scell[data-a="${a}"]`)).toHaveClass(/placed/);
});

test('sudoku 6×6 potřebuje aspoň 6 různých slov', async ({ page }) => {
  await open(page);
  await page.click('.mode[data-m=sudoku]');
  await page.click('#sizeSeg [data-z="6"]');
  await expect(page.locator('#startLbl')).toHaveText('Start · 6 × 6');
  // jen sada 6 (big, little, it) → málo slov
  const on = page.locator('.chip[aria-pressed=true]');
  while (await on.count()) await on.first().click();
  await page.click('.chip[data-id=s6]');
  await expect(page.locator('#start')).toBeDisabled();
  await expect(page.locator('#summary')).toContainText('at least 6');
  await page.click('.chip[data-id=s1]');
  await expect(page.locator('#start')).toBeEnabled();
  await page.click('#start');
  await expect(page.locator('#sBoard .scell')).toHaveCount(36);
  await expect(page.locator('#sBank .stile')).toHaveCount(6);
  await page.reload();
  await expect(page.locator('#sizeSeg [data-z="6"]')).toHaveAttribute('aria-pressed', 'true');
});

test('pexeso proti robotovi: robot hraje sám, úroveň se uloží, hra dojde do konce', async ({ page }) => {
  const evs = await catchEvents(page);
  await page.goto('/index.html?test&track');
  await page.click('.mode[data-m=memo]');
  await expect(page.locator('#botRow')).toBeHidden();
  await page.click('#players [data-p="r"]');
  await expect(page.locator('#botRow')).toBeVisible();
  await expect(page.locator('#nameRows input')).toHaveCount(1);
  await page.locator('#botRange').fill('4');
  await expect(page.locator('#botName')).toHaveText('Best');
  await expect(page.locator('#botCards i.on')).toHaveCount(2);
  await expect(page.locator('#botDesc')).toHaveText('Remembers 2 of every 3 cards it sees.');
  await page.reload();
  await expect(page.locator('#botRange')).toHaveValue('4');
  await page.click('#botScale [data-r="1"]');
  await expect(page.locator('#botCards i')).toHaveCount(5);
  await page.locator('#botRange').fill('4');
  await expect(page.locator('#startLbl')).toContainText('vs robot');
  await page.click('#start');
  await expect(page.locator('#memoPlayers .pl')).toHaveCount(2);
  await expect(page.locator('#memoPlayers .pl.p2')).toContainText('Robot');
  const { memo } = await state(page);
  const pairs = {};
  memo.cards.forEach((c, k) => (pairs[c.w] = pairs[c.w] || []).push(k));
  const list = Object.values(pairs);
  // dítě netrefí → hraje robot
  await page.click(`.mc[data-k="${list[0][0]}"]`);
  await page.click(`.mc[data-k="${list[1][0]}"]`);
  await expect(page.locator('#turnToast')).toHaveText('Robot’s turn');
  // dokud hra neskončí: když je na tahu dítě, najde další dvojici; robot hraje sám
  const gone = () => page.evaluate(() => [...document.querySelectorAll('.mc')].map(e => e.classList.contains('done') || e.classList.contains('gone')));
  for (let guard = 0; guard < 200 && !(await page.locator('#stDone').isVisible()); guard++) {
    const s = await page.evaluate(() => { const m = window.swTest().memo; return { cur: m.cur, lock: m.lock, open: m.open.length, found: m.found, pairs: m.pairs }; });
    if (s.cur !== 0 || s.lock || s.open || s.found === s.pairs) { await page.waitForTimeout(250); continue; }
    const g = await gone();
    const pair = list.find(([a]) => !g[a]);
    if (!pair) { await page.waitForTimeout(250); continue; }
    await page.click(`.mc[data-k="${pair[0]}"]`);
    await page.click(`.mc[data-k="${pair[1]}"]`);
    await page.waitForTimeout(500);
  }
  await expect(page.locator('#stDone')).toBeVisible({ timeout: 30000 });
  await expect(page.locator('#doneList')).toContainText('Robot: ');
  const end = await state(page);
  expect(end.memo.score[0] + end.memo.score[1]).toBe(end.memo.pairs);
  // do počitadla jde úroveň robota a výsledek z pohledu dítěte
  await expect.poll(() => evs.filter(e => e.t === 'end').length).toBe(1);
  const last = evs.find(e => e.t === 'end');
  const [me, it] = end.memo.score;
  expect(last).toMatchObject({ game: 'memo', players: 2, robot: 4, result: me > it ? 'win' : me === it ? 'tie' : 'lose' });
  expect(JSON.stringify(evs)).not.toContain('Player');             // žádná jména
});

// zachytí události, které aplikace posílá do anonymního počítadla
async function catchEvents(page) {
  const evs = [];
  await page.route('**/api/e', async route => { evs.push(JSON.parse(route.request().postData())); await route.fulfill({ status: 204 }); });
  return evs;
}

test('počitadlo: aplikace posílá jen anonymní údaje o hrách a žádné skóre neukazuje', async ({ page }) => {
  const evs = await catchEvents(page);
  await page.goto('/index.html?test&track');
  await expect(page.locator('#winRow')).toBeHidden();               // bez výhry nad robotem žádný kód
  const pid = await page.evaluate(() => JSON.parse(localStorage.getItem('sw_pid')));
  expect(pid).toMatch(/^[0-9a-f]{32}$/);
  await page.reload();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('sw_pid')))).toBe(pid);   // id zůstává stejné
  await start(page, 'read');
  const { session } = await state(page);
  for (let k = 0; k < session.length; k++) {
    await expect(page.locator('#bigWord')).toHaveText(session[k].w);
    await page.click('#yes');
  }
  await expect(page.locator('#stDone')).toBeVisible();
  await expect(page.locator('#treasure')).toBeHidden();
  await expect.poll(() => evs.filter(e => e.t === 'end').length).toBe(1);
  expect(evs.map(e => e.t)).toEqual(['open', 'open', 'start', 'end']);
  expect(evs[2]).toEqual({ pid, sid: evs[2].sid, t: 'start', game: 'read' });
  expect(evs[3]).toEqual({ pid, sid: evs[2].sid, t: 'end', game: 'read', stars: 3 });
  expect(evs[1].sid).not.toBe(evs[0].sid);                          // nové otevření = nová session
});

test('počitadlo: bez ostré adresy (zkušební verze, testy) se nic neposílá', async ({ page }) => {
  const evs = await catchEvents(page);
  await open(page);
  await start(page, 'find');
  await page.waitForTimeout(300);
  expect(evs).toEqual([]);
});

test('poklad: kdo porazí robota na úrovni Nejlepší, dostane tajný kód (a jen ten)', async ({ page }) => {
  const evs = await catchEvents(page);
  await page.goto('/index.html?test&track');
  await page.click('.mode[data-m=memo]');
  await page.click('#players [data-p="r"]');
  await page.locator('#botRange').fill('4');
  await page.click('#start');
  const { memo } = await state(page);
  const pairs = {};
  memo.cards.forEach((c, k) => (pairs[c.w] = pairs[c.w] || []).push(k));
  // dítě najde každou dvojici napoprvé → robot se nedostane na tah a prohraje 0 : všechny
  for (const [a, b] of Object.values(pairs)) {
    await page.click(`.mc[data-k="${a}"]`);
    await page.click(`.mc[data-k="${b}"]`);
    await expect(page.locator(`.mc[data-k="${a}"]`)).toHaveClass(/done/);
  }
  await expect(page.locator('#treasure')).toBeVisible();
  const code = await page.textContent('#trCode');
  expect(code).toMatch(/^ROBOT-[A-HJ-NP-Z2-9]{5}$/);
  await expect.poll(() => evs.filter(e => e.t === 'end').length).toBe(1);
  expect(evs.find(e => e.t === 'end')).toMatchObject({ game: 'memo', robot: 4, result: 'win', code });
  // kód zůstane v Nastavení i po zavření a novém načtení
  await page.click('#change');
  await page.reload();
  await expect(page.locator('#winRow')).toBeVisible();
  await expect(page.locator('#winCodeSet')).toHaveText(code);
  // další kolo bez výhry kód na konci neukáže
  await page.click('.mode[data-m=read]');
  await page.click('#start');
  const { session } = await state(page);
  for (let k = 0; k < session.length; k++) {
    await expect(page.locator('#bigWord')).toHaveText(session[k].w);
    await page.click('#yes');
  }
  await expect(page.locator('#treasure')).toBeHidden();
});

test('šílený robot: odemkne ho jen dospělý (násobilka), pamatuje si všechno a výhra dá poklad', async ({ page }) => {
  const evs = await catchEvents(page);
  await page.goto('/index.html?test&track');
  await page.click('.mode[data-m=memo]');
  await page.click('#players [data-p="r"]');
  await expect(page.locator('#botRange')).toHaveAttribute('max', '4');
  await expect(page.locator('#botScale [data-r="5"]')).toBeHidden();
  // špatná odpověď nic neodemkne
  await page.click('#insLink');
  await expect(page.locator('#gate')).toBeVisible();
  await page.fill('#gateIn', '1');
  await page.click('#gate button');
  await expect(page.locator('#gate')).toHaveClass(/wrong/);
  await expect(page.locator('#botRange')).toHaveAttribute('max', '4');
  // správná odpověď odemkne šíleného robota
  const [a, b] = (await page.textContent('#gateQ')).match(/\d+/g).map(Number);
  await page.fill('#gateIn', String(a * b));
  await page.click('#gate button');
  await expect(page.locator('#gate')).toBeHidden();
  await expect(page.locator('#botRange')).toHaveAttribute('max', '5');
  await expect(page.locator('#botRange')).toHaveValue('5');
  await expect(page.locator('#botName')).toHaveText('Insane');
  await expect(page.locator('#botDesc')).toContainText('every card');
  await page.reload();                                              // zůstane odemčený
  await expect(page.locator('#botRange')).toHaveValue('5');
  // robot si zapamatuje každou otočenou kartu
  await page.click('#start');
  const { memo } = await state(page);
  const pairs = {};
  memo.cards.forEach((c, k) => (pairs[c.w] = pairs[c.w] || []).push(k));
  const list = Object.values(pairs);
  for (const [x, y] of list) {
    await page.click(`.mc[data-k="${x}"]`);
    await page.click(`.mc[data-k="${y}"]`);
    await expect(page.locator(`.mc[data-k="${x}"]`)).toHaveClass(/done/);
  }
  await expect(page.locator('#treasure')).toBeVisible();
  await expect(page.locator('#trTitle')).toHaveText('You beat the INSANE robot!');
  const code = await page.textContent('#trCode');
  await expect.poll(() => evs.filter(e => e.t === 'end').length).toBe(1);
  expect(evs.find(e => e.t === 'end')).toMatchObject({ robot: 5, result: 'win', code });
  // rodič ho může zase schovat
  await page.click('#change');
  await page.click('#insLink');
  await expect(page.locator('#botRange')).toHaveAttribute('max', '4');
  await expect(page.locator('#botRange')).toHaveValue('4');
});

test('šílený robot: každou kartu, kterou uvidí, si zapamatuje', async ({ page }) => {
  await page.goto('/index.html?test');
  await page.evaluate(() => { const o = JSON.parse(localStorage.getItem('sw_opt') || '{}'); Object.assign(o, { mode: 'memo', bot: true, insane: true, robot: 5 }); localStorage.setItem('sw_opt', JSON.stringify(o)); });
  await page.reload();
  await page.click('#start');
  const { memo } = await state(page);
  const pairs = {};
  memo.cards.forEach((c, k) => (pairs[c.w] = pairs[c.w] || []).push(k));
  const list = Object.values(pairs);
  // dítě otočí dvě karty, které k sobě nepatří → robot je obě zná a na tahu je robot
  await page.click(`.mc[data-k="${list[0][0]}"]`);
  await page.click(`.mc[data-k="${list[1][0]}"]`);
  const known = await page.evaluate(() => [...window.swTest().memo.mem]);
  expect(known).toEqual(expect.arrayContaining([list[0][0], list[1][0]]));
});

// ---------- překvapení ----------
async function solveMemo(page) {
  const { memo } = await state(page);
  const pairs = {};
  memo.cards.forEach((c, k) => (pairs[c.w] = pairs[c.w] || []).push(k));
  for (const [a, b] of Object.values(pairs)) {
    await page.click(`.mc[data-k="${a}"]`);
    await page.click(`.mc[data-k="${b}"]`);
    await expect(page.locator(`.mc[data-k="${a}"]`)).toHaveClass(/done/);
  }
  return memo;
}

test('zlatá karta: jedna dvojice je zlatá (pozná se až po otočení) a po nalezení se ukáže oslava', async ({ page }) => {
  await page.goto('/index.html?test&gold');
  await start(page, 'memo');
  const { memo } = await state(page);
  expect(memo.gold).toBeTruthy();
  await expect(page.locator('.mc .f.gold')).toHaveCount(2);
  await expect(page.locator('.mc .b.gold')).toHaveCount(0);          // rub je obyčejný, aby se nedala poznat předem
  const ks = memo.cards.map((c, k) => c.w === memo.gold ? k : -1).filter(k => k >= 0);
  await page.click(`.mc[data-k="${ks[0]}"]`);
  await page.click(`.mc[data-k="${ks[1]}"]`);
  await expect(page.locator('#goldToast')).toBeVisible();
  await expect(page.locator('#goldToast')).toContainText('Golden card!');
});

test('zlatá karta: v běžné hře (bez ?gold) v testech není', async ({ page }) => {
  await open(page);
  await start(page, 'memo');
  await expect(page.locator('.mc .f.gold')).toHaveCount(0);
});

test('včelka: po klepnutí na konci kola něco udělá nebo řekne', async ({ page }) => {
  await open(page);
  await start(page, 'memo');
  const memo = await solveMemo(page);
  await expect(page.locator('#stDone')).toBeVisible();
  await expect(page.locator('#beeSay')).toBeHidden();
  const words = memo.cards.map(c => c.w);
  for (let k = 0; k < 4; k++) {
    await page.click('#mascot');
    await expect(page.locator('#beeSay')).toBeVisible();
    const t = await page.textContent('#beeSay');
    expect(['Bzzz!', 'Wheee!', '★', 'Hop!', ...words]).toContain(t);
  }
});

test('schovaný robot: vykoukne, ukáže slovo dne s obrázkem a vtipem, ve hře není', async ({ page }) => {
  await open(page);
  await expect(page.locator('#peekBot')).toHaveCount(0);             // v testech bez ?robot nikdy
  await page.goto('/index.html?test&robot');
  await expect(page.locator('#peekBot')).toBeVisible();
  await page.click('#peekBot');
  await expect(page.locator('#wotd')).toBeVisible();
  const w = await page.textContent('#wotdWord');
  const all = await page.evaluate(() => window.swTest().words.map(x => x.w));
  expect(all).toContain(w);
  await expect(page.locator('#wotdPic svg')).toHaveCount(1);
  await expect(page.locator('#wotdJoke')).not.toBeEmpty();
  await page.click('#wotdClose');
  await expect(page.locator('#wotd')).toBeHidden();
  await expect(page.locator('#peekBot')).toHaveCount(0);             // po klepnutí zmizí
  // slovo dne je celý den stejné
  await page.reload();
  await page.click('#peekBot');
  await expect(page.locator('#wotdWord')).toHaveText(w);
});

test('sezónní překvapení: v zimě padá sníh místo konfet a včelka má čepici', async ({ page }) => {
  await page.goto('/index.html?test&season=xmas');
  await start(page, 'memo');
  await solveMemo(page);
  await expect(page.locator('#stDone')).toBeVisible();
  await expect(page.locator('#fx .c.e').first()).toBeAttached();
  expect(await page.locator('#fx .c.e').first().textContent()).toMatch(/[❄❅❆✦]/);
  expect(await page.locator('#mascot svg').innerHTML()).toContain('#E03131');      // červená čepice
  // mimo sezónu obyčejné konfety
  await page.goto('/index.html?test&season=none');
  await start(page, 'memo');
  await solveMemo(page);
  await expect(page.locator('#fx .c').first()).toBeAttached();
  await expect(page.locator('#fx .c.e')).toHaveCount(0);
});
