// Cloudflare Worker: anonymní počítadlo a přehled pro správce.
// Statické soubory (aplikace) obsluhuje Cloudflare přímo, sem chodí jen adresy /api/* (viz wrangler.jsonc).
//
//   POST /api/e      událost z aplikace (otevření, začátek a konec hry), ukládá se do databáze D1
//   GET  /api/stats  souhrn za týden pro stránku stats.html; jen s heslem STATS_KEY (tajná proměnná v Cloudflare)
//
// Ukládá se jen: anonymní id zařízení, id spuštění aplikace, druh události, hra, hvězdičky, počet hráčů,
// úroveň robota a výsledek proti robotovi. Žádná jména, slova ani IP adresy.
// Výjimka pro vítěze nad robotem Nejlepší nebo Šílený: kód pokladu (dítě ho vidí v aplikaci) a hrubý typ zařízení
// (iPhone / iPad / Android / počítač), aby šlo vítěze ověřit, když se rodič ozve.

const GAMES = ['read', 'find', 'memo', 'sudoku'];
// označení zařízení v přehledu = zvíře + číslo z anonymního id (v aplikaci se neukazuje)
export const CODE_WORDS = ['LIŠKA', 'SOVA', 'ŽABKA', 'KOČKA', 'PEJSEK', 'JEŽEK', 'VEVERKA', 'ZAJÍC', 'MEDVĚD', 'RYBKA',
  'VČELKA', 'KACHNA', 'OVEČKA', 'KOZA', 'MYŠKA', 'SRNKA', 'DELFÍN', 'TYGR', 'LEV', 'ŽIRAFA'];
export function playerCode(pid) {
  return CODE_WORDS[parseInt(pid.slice(0, 8), 16) % CODE_WORDS.length] + '-' + (100 + parseInt(pid.slice(8, 16), 16) % 900);
}

const MAX_PER_DAY = 500;   // víc událostí za den z jednoho zařízení se ignoruje (ochrana proti zahlcení)
const TZ = 'Europe/Prague';
export const dayOf = ts => new Intl.DateTimeFormat('sv-SE', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ts));
export const addDays = (day, n) => { const d = new Date(day + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const weekStart = day => addDays(day, -((new Date(day + 'T12:00:00Z').getUTCDay() + 6) % 7));   // pondělí

// kontrola události z aplikace; vrací vyčištěný záznam, nebo null
export function clean(o) {
  if (!o || typeof o !== 'object') return null;
  if (typeof o.pid !== 'string' || !/^[0-9a-f]{32}$/.test(o.pid)) return null;
  if (typeof o.sid !== 'string' || !/^[0-9a-f]{16}$/.test(o.sid)) return null;
  if (!['open', 'start', 'end'].includes(o.t)) return null;
  const game = o.t === 'open' ? null : GAMES.includes(o.game) ? o.game : undefined;
  if (game === undefined) return null;
  const stars = o.t === 'end' ? ([1, 2, 3].includes(o.stars) ? o.stars : undefined) : null;
  if (stars === undefined) return null;
  const players = game === 'memo' && [1, 2, 3, 4].includes(o.players) ? o.players : null;
  const robot = game === 'memo' && [1, 2, 3, 4, 5].includes(o.robot) ? o.robot : null;   // 5 = šílený robot (odemyká rodič)
  const result = robot && o.t === 'end' && ['win', 'tie', 'lose'].includes(o.result) ? o.result : null;
  const code = robot >= 4 && result === 'win' && typeof o.code === 'string' && /^ROBOT-[A-HJ-NP-Z2-9]{5}$/.test(o.code) ? o.code : null;
  return { pid: o.pid, sid: o.sid, t: o.t, game, stars, players, robot, result, code };
}

// souhrn událostí jednoho týdne (rows = záznamy z tabulky ev)
// hrubý typ zařízení podle prohlížeče (ukládá se jen u vítězů nad robotem Nejlepší)
export function deviceType(ua) {
  ua = ua || '';
  if (/iPad/.test(ua) || (/Macintosh/.test(ua) && /Mobile/.test(ua))) return 'iPad';
  if (/iPhone|iPod/.test(ua)) return 'iPhone';
  if (/Android/.test(ua)) return /Mobile/.test(ua) ? 'Android telefon' : 'Android tablet';
  if (/Windows|Macintosh|Linux|CrOS/.test(ua)) return 'počítač';
  return 'jiné';
}
const TIME = new Intl.DateTimeFormat('cs-CZ', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });

export function summarize(rows, from) {
  const days = Array.from({ length: 7 }, (_, k) => addDays(from, k));
  const ends = rows.filter(r => r.t === 'end'), starts = rows.filter(r => r.t === 'start');
  const sum = a => a.reduce((s, r) => s + (r.stars || 0), 0);
  const avg = (s, n) => n ? Math.round(s / n * 100) / 100 : null;
  const sessions = new Map();
  for (const r of ends) sessions.set(r.sid, (sessions.get(r.sid) || 0) + r.stars);
  const games = GAMES.map(g => {
    const e = ends.filter(r => r.game === g);
    return { game: g, starts: starts.filter(r => r.game === g).length, rounds: e.length, avgStars: avg(sum(e), e.length) };
  });
  const robot = [1, 2, 3, 4, 5].map(level => {
    const e = ends.filter(r => r.robot === level);
    return { level, games: e.length, wins: e.filter(r => r.result === 'win').length, ties: e.filter(r => r.result === 'tie').length };
  });
  const byPid = new Map();
  for (const r of rows) {
    const p = byPid.get(r.pid) || { pid: r.pid, rounds: 0, stars: 0, days: new Set(), sessions: new Set(), bestWins: 0 };
    p.days.add(r.day); p.sessions.add(r.sid);
    if (r.t === 'end') { p.rounds++; p.stars += r.stars; if (r.robot >= 4 && r.result === 'win') p.bestWins++; }
    byPid.set(r.pid, p);
  }
  const players = [...byPid.values()]
    .map(p => ({ code: playerCode(p.pid), rounds: p.rounds, stars: p.stars, days: p.days.size, sessions: p.sessions.size, bestWins: p.bestWins }))
    .sort((a, b) => b.rounds - a.rounds || b.stars - a.stars || a.code.localeCompare(b.code));
  return {
    week: from, to: days[6],
    devices: byPid.size,
    opens: rows.filter(r => r.t === 'open').length,
    starts: starts.length,
    rounds: ends.length,
    stars: sum(ends),
    avgStarsPerRound: avg(sum(ends), ends.length),
    sessionsWithRound: sessions.size,
    avgStarsPerSession: avg([...sessions.values()].reduce((a, b) => a + b, 0), sessions.size),
    games, robot,
    perDay: days.map(d => ({ day: d, rounds: ends.filter(r => r.day === d).length, devices: new Set(rows.filter(r => r.day === d).map(r => r.pid)).size })),
    top: players.slice(0, 10),
    bestBeaters: ends.filter(r => r.robot >= 4 && r.result === 'win').map(r => ({ device: playerCode(r.pid), day: r.day, level: r.robot })),
  };
}

let ready = false;
async function db(env) {
  if (!ready) {
    await env.DB.batch([
      env.DB.prepare('CREATE TABLE IF NOT EXISTS ev (id INTEGER PRIMARY KEY, ts INTEGER NOT NULL, day TEXT NOT NULL, pid TEXT NOT NULL, sid TEXT NOT NULL, t TEXT NOT NULL, game TEXT, stars INTEGER, players INTEGER, robot INTEGER, result TEXT, code TEXT, dev TEXT)'),
      env.DB.prepare('CREATE INDEX IF NOT EXISTS ev_day_pid ON ev (day, pid)'),
    ]);
    ready = true;
  }
  return env.DB;
}
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

async function handleEvent(req, env) {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  if (!env.DB) return new Response(null, { status: 204 });
  const text = await req.text();
  if (text.length > 1000) return json({ error: 'size' }, 413);
  let e; try { e = clean(JSON.parse(text)); } catch (_) { e = null; }
  if (!e) return json({ error: 'invalid' }, 400);
  const now = Date.now(), day = dayOf(now), d = await db(env);
  const { n } = await d.prepare('SELECT COUNT(*) AS n FROM ev WHERE day = ? AND pid = ?').bind(day, e.pid).first();
  if (n >= MAX_PER_DAY) return new Response(null, { status: 204 });
  const dev = e.code ? deviceType(req.headers.get('user-agent')) : null;
  await d.prepare('INSERT INTO ev (ts, day, pid, sid, t, game, stars, players, robot, result, code, dev) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(now, day, e.pid, e.sid, e.t, e.game, e.stars, e.players, e.robot, e.result, e.code, dev).run();
  return new Response(null, { status: 204 });
}

function sameText(a, b) {   // porovnání hesla bez prozrazení délky shody
  const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b);
  let diff = x.length ^ y.length;
  for (let k = 0; k < Math.max(x.length, y.length); k++) diff |= (x[k] || 0) ^ (y[k] || 0);
  return diff === 0;
}

async function handleStats(req, env) {
  if (!env.STATS_KEY) return json({ error: 'nokey' }, 503);
  const auth = req.headers.get('authorization') || '';
  if (!sameText(auth, 'Bearer ' + env.STATS_KEY)) return json({ error: 'auth' }, 401);
  if (!env.DB) return json({ error: 'nodb' }, 503);
  const url = new URL(req.url);
  const asked = url.searchParams.get('week') || '';
  const from = /^\d{4}-\d{2}-\d{2}$/.test(asked) ? weekStart(asked) : weekStart(dayOf(Date.now()));
  const d = await db(env);
  const { results } = await d.prepare('SELECT day, pid, sid, t, game, stars, players, robot, result FROM ev WHERE day >= ? AND day <= ?').bind(from, addDays(from, 6)).all();
  const { results: dayRows } = await d.prepare('SELECT DISTINCT day FROM ev ORDER BY day').all();
  const weeks = [...new Set(dayRows.map(r => weekStart(r.day)))];
  // vítězové nad robotem Nejlepší za celou dobu (rodič se může ozvat i později)
  const { results: wins } = await d.prepare('SELECT ts, day, pid, code, dev, robot FROM ev WHERE code IS NOT NULL ORDER BY ts DESC LIMIT 500').all();
  const winners = wins.map(w => ({ code: w.code, day: w.day, time: TIME.format(new Date(w.ts)), dev: w.dev, device: playerCode(w.pid), level: w.robot }));
  return json({ ...summarize(results, from), weeks, winners, today: dayOf(Date.now()) });
}

export default {
  async fetch(req, env) {
    const { pathname } = new URL(req.url);
    if (pathname === '/api/e') return handleEvent(req, env);
    if (pathname === '/api/stats') return handleStats(req, env);
    if (pathname.startsWith('/api/')) return json({ error: 'not found' }, 404);
    return env.ASSETS.fetch(req);
  },
};
