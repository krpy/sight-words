// Testy serverové části (worker.js) bez Cloudflare: databáze D1 je nahrazená SQLite v paměti.
const { test, expect } = require('@playwright/test');
const { DatabaseSync } = require('node:sqlite');

let W, H;   // H = výchozí export Workeru (podle způsobu načtení může být zabalený v default.default)
test.beforeAll(async () => { W = await import('../worker.js'); H = W.default && W.default.fetch ? W.default : W.default.default; });

function fakeD1() {
  const db = new DatabaseSync(':memory:');
  const prepare = sql => {
    let args = [];
    const st = () => db.prepare(sql);
    const o = {
      bind(...a) { args = a; return o; },
      async run() { st().run(...args); return {}; },
      async first() { return st().get(...args); },
      async all() { return { results: st().all(...args) }; },
    };
    return o;
  };
  return { prepare, async batch(list) { for (const s of list) await s.run(); } };
}
const env = () => ({ DB: fakeD1(), STATS_KEY: 'tajne-heslo', ASSETS: { fetch: () => new Response('asset') } });
const A = 'a'.repeat(32), B = 'b'.repeat(32), S1 = '1'.repeat(16), S2 = '2'.repeat(16), S3 = '3'.repeat(16);
const send = (e, ev) => H.fetch(new Request('https://x/api/e', { method: 'POST', body: JSON.stringify(ev) }), e);
const stats = (e, key, q = '') => H.fetch(new Request('https://x/api/stats' + q, { headers: key ? { authorization: 'Bearer ' + key } : {} }), e);

test('počitadlo: kontrola událostí propustí jen povolená pole', async () => {
  expect(W.clean({ pid: A, sid: S1, t: 'open' })).toEqual({ pid: A, sid: S1, t: 'open', game: null, stars: null, players: null, robot: null, result: null, code: null });
  // jméno ani jiná pole se neuloží
  expect(W.clean({ pid: A, sid: S1, t: 'end', game: 'read', stars: 3, name: 'Anna' })).not.toHaveProperty('name');
  expect(W.clean({ pid: 'xyz', sid: S1, t: 'open' })).toBeNull();
  expect(W.clean({ pid: A, sid: S1, t: 'end', game: 'read' })).toBeNull();          // konec bez hvězdiček
  expect(W.clean({ pid: A, sid: S1, t: 'start', game: 'poker' })).toBeNull();
  expect(W.clean({ pid: A, sid: S1, t: 'end', game: 'memo', stars: 3, robot: 4, result: 'win', players: 2 }).result).toBe('win');
  expect(W.clean({ pid: A, sid: S1, t: 'end', game: 'read', stars: 3, robot: 4, result: 'win' }).robot).toBeNull();
  // kód pokladu jen u výhry nad robotem Nejlepší a jen ve správném tvaru
  const win = { pid: A, sid: S1, t: 'end', game: 'memo', stars: 3, robot: 4, result: 'win', players: 2 };
  expect(W.clean({ ...win, code: 'ROBOT-7K3QX' }).code).toBe('ROBOT-7K3QX');
  expect(W.clean({ ...win, code: 'ROBOT-0O1I0' }).code).toBeNull();
  expect(W.clean({ ...win, robot: 3, code: 'ROBOT-7K3QX' }).code).toBeNull();
  expect(W.clean({ ...win, robot: 5, code: 'ROBOT-7K3QX' })).toMatchObject({ robot: 5, code: 'ROBOT-7K3QX' });   // šílený robot
  expect(W.clean({ ...win, robot: 6 }).robot).toBeNull();
  expect(W.clean({ ...win, result: 'lose', code: 'ROBOT-7K3QX' }).code).toBeNull();
  expect(W.deviceType('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148')).toBe('iPhone');
  expect(W.deviceType('Mozilla/5.0 (Linux; Android 14; Pixel 7) Chrome/130 Mobile Safari/537.36')).toBe('Android telefon');
  expect(W.deviceType('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')).toBe('počítač');
});

test('počitadlo: události se uloží a přehled spočítá hráče týdne, průměry a robota', async () => {
  const e = env();
  const evs = [
    { pid: A, sid: S1, t: 'open' },
    { pid: A, sid: S1, t: 'start', game: 'read' }, { pid: A, sid: S1, t: 'end', game: 'read', stars: 3 },
    { pid: A, sid: S1, t: 'start', game: 'memo', players: 2, robot: 4 }, { pid: A, sid: S1, t: 'end', game: 'memo', stars: 3, players: 2, robot: 4, result: 'win', code: 'ROBOT-7K3QX' },
    { pid: A, sid: S2, t: 'start', game: 'sudoku' }, { pid: A, sid: S2, t: 'end', game: 'sudoku', stars: 2 },
    { pid: B, sid: S3, t: 'open' },
    { pid: B, sid: S3, t: 'start', game: 'find' }, { pid: B, sid: S3, t: 'end', game: 'find', stars: 1 },
    { pid: B, sid: S3, t: 'start', game: 'read' },   // nedohrané kolo
  ];
  for (const ev of evs) expect((await send(e, ev)).status).toBe(204);
  expect((await send(e, { pid: A, t: 'open' })).status).toBe(400);

  expect((await stats(e)).status).toBe(401);
  expect((await stats(e, 'spatne')).status).toBe(401);
  expect((await stats({ ...e, STATS_KEY: '' }, 'x')).status).toBe(503);
  const res = await stats(e, 'tajne-heslo');
  expect(res.status).toBe(200);
  const d = await res.json();
  expect(d.devices).toBe(2);
  expect(d.opens).toBe(2);
  expect(d.rounds).toBe(4);
  expect(d.starts).toBe(5);
  expect(d.stars).toBe(9);
  expect(d.avgStarsPerRound).toBe(2.25);
  expect(d.sessionsWithRound).toBe(3);          // S1: 6 hvězdiček, S2: 2, S3: 1
  expect(d.avgStarsPerSession).toBe(3);
  expect(d.top[0]).toMatchObject({ code: W.playerCode(A), rounds: 3, stars: 8, sessions: 2, bestWins: 1 });
  expect(d.top[1]).toMatchObject({ code: W.playerCode(B), rounds: 1 });
  expect(d.games.find(g => g.game === 'read')).toMatchObject({ starts: 2, rounds: 1, avgStars: 3 });
  expect(d.robot.find(r => r.level === 4)).toMatchObject({ games: 1, wins: 1 });
  expect(d.bestBeaters).toEqual([{ device: W.playerCode(A), day: d.today, level: 4 }]);
  expect(d.winners).toHaveLength(1);
  expect(d.winners[0]).toMatchObject({ code: 'ROBOT-7K3QX', day: d.today, device: W.playerCode(A), level: 4 });
  expect(d.winners[0].time).toMatch(/^\d{1,2}:\d{2}$/);
  expect(d.weeks).toEqual([W.weekStart(d.today)]);
  // starší týden je prázdný
  const old = await (await stats(e, 'tajne-heslo', '?week=2020-01-08')).json();
  expect(old.week).toBe('2020-01-06');
  expect(old.rounds).toBe(0);
});

test('počitadlo: týden začíná v pondělí, ostatní adresy jdou na statické soubory', async () => {
  expect(W.weekStart('2026-12-06')).toBe('2026-11-30');   // neděle
  expect(W.weekStart('2026-11-30')).toBe('2026-11-30');   // pondělí
  expect(await (await H.fetch(new Request('https://x/index.html'), env())).text()).toBe('asset');
  expect((await H.fetch(new Request('https://x/api/nic'), env())).status).toBe(404);
  expect((await H.fetch(new Request('https://x/api/e'), env())).status).toBe(405);
});
