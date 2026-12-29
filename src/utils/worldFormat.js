// HOW THE WORLD IS SAVED.
//
// Plain numbers, one column per fact, so opening it is reading memory rather
// than text. A name is its place in the name lists (data/names), and clubs,
// leagues and countries are places in a word list saved alongside, so a club
// added to the game later can't shift anyone.
import { NAMES, surnameOf } from '../data/names.js';

// 1, until 3.9, had no next club, father or NHL seasons on a man.
// 2, until 4.6.1, had no letter on him.
export const FORMAT = 3;
const POS = ['C', 'LW', 'RW', 'LD', 'RD', 'G'];
// Season numbers kept, all of them small. Ice time is kept in eighths of a minute.
const SEASON = ['gp', 'g', 'a', 'sho', 'wins', 'losses', 'otl'];

// [column, type, value from a man]. Widest first, so every column starts on
// an address its type can be read from.
const columns = (word, place) => [
  ['id', Uint32Array, m => m.id],
  ['bro', Uint32Array, m => m.bro || 0],
  ['first', Uint16Array, m => place(m).first],
  ['last', Uint16Array, m => place(m).last],
  ['pool', Uint16Array, m => word(place(m).pool)],
  ['nat', Uint16Array, m => word(m.nat)],
  ['from', Uint16Array, m => word(`${m.juniorLeague}:${m.juniorTeam}`)],
  ['at', Uint16Array, m => word(m.season ? `${m.season.league}:${m.season.team}` : '')],
  ['draftedBy', Uint16Array, m => word(m.draftedBy || '')],
  ['draftYear', Uint16Array, m => m.draftYear || 0],
  ['saves', Uint16Array, m => m.season?.saves || 0],
  ['shots', Uint16Array, m => m.season?.shots || 0],
  ['bias', Int8Array, m => m.scoutBias * 8],
  ['pm', Int8Array, m => m.season?.pm || 0],
  ['pos', Uint8Array, m => POS.indexOf(m.pos)],
  ['age', Uint8Array, m => m.age],
  ['ovr', Uint8Array, m => m.ovr],
  ['peak', Uint8Array, m => m.peak],
  ['peakAge', Uint8Array, m => m.peakAge],
  ['pick', Uint8Array, m => m.pick || 0],
  ['toi', Uint8Array, m => (m.pos === 'G' ? 0 : (m.season?.avgToi || 0) * 8)],
  ...SEASON.map(k => [k, Uint8Array, m => m.season?.[k] || 0]),
  // Added in format 2. Last, so format 1 reads the same up to here.
  ['nhl', Uint8Array, m => m.nhl || 0],
  ['now', Uint16Array, m => word(m.now?.team ? `${m.now.league}:${m.now.team}` : '')],
  ['dad', Uint16Array, m => m.dad || 0],
  // Added in format 3.
  ['letter', Uint8Array, m => LETTERS.indexOf(m.letter || null)]
];
const LETTERS = [null, 'C', 'A'];
const SINCE = { nhl: 2, now: 2, dad: 2, letter: 3 };

// Where a name sits in the lists. French Canada has its own.
const maps = {};
const mapOf = (pool, part) => (maps[pool + part] ||= new Map(NAMES[pool][part].map((n, i) => [n, i])));
const placeOf = (m) => {
  const last = surnameOf(m.name);
  const first = m.name.slice(0, m.name.length - last.length - 1);
  for (const pool of m.nat === 'CAN' ? ['QUE', 'CAN'] : [m.nat]) {
    const f = mapOf(pool, 'first').get(first);
    const l = mapOf(pool, 'last').get(last);
    if (f != null && l != null) return { pool, first: f, last: l };
  }
  // His own brother has whatever surname he typed. Written out in the header.
  return { pool: 'CAN', first: 0, last: 0, odd: true };
};

// The men who've retired, a row each instead of a name for every fact.
const RETIRED = ['season', 'id', 'name', 'nat', 'pos', 'age', 'nhl', 'league', 'team', 'letter'];

/** The world as one ArrayBuffer: a header in text, then the columns. */
export function pack({ men, ...head }) {
  const words = [];
  const seen = new Map();
  const word = (w) => { if (!seen.has(w)) { seen.set(w, words.length); words.push(w); } return seen.get(w); };
  const places = new Map(men.map(m => [m, placeOf(m)]));
  const cols = columns(word, m => places.get(m)).map(([, Type, read]) => {
    const c = new Type(men.length);
    for (let i = 0; i < men.length; i++) c[i] = read(men[i]);
    return c;
  });
  const odd = Object.fromEntries(men.filter(m => places.get(m).odd).map(m => [m.id, m.name]));
  if (head.retired) head.retired = head.retired.map(r => RETIRED.map(k => r[k]));
  const text = new TextEncoder().encode(JSON.stringify({ ...head, format: FORMAT, n: men.length, words, odd }));
  // The columns start on a multiple of four after the header.
  let at = Math.ceil((4 + text.length) / 4) * 4;
  const buf = new ArrayBuffer(at + cols.reduce((a, c) => a + c.byteLength, 0));
  new Uint32Array(buf, 0, 1)[0] = text.length;
  new Uint8Array(buf, 4, text.length).set(text);
  for (const c of cols) {
    new Uint8Array(buf, at, c.byteLength).set(new Uint8Array(c.buffer));
    at += c.byteLength;
  }
  return buf;
}

/** The world back out of its ArrayBuffer, or null if this version can't read it. */
export function unpack(buf) {
  const len = new Uint32Array(buf, 0, 1)[0];
  const { format, n, words, odd = {}, ...head } = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, len)));
  if (format > FORMAT) return null;
  // Copied out from the first column on, since a header of odd length can
  // leave the wider columns on an address they can't be read from.
  let at = Math.ceil((4 + len) / 4) * 4;
  const c = {};
  for (const [key, Type] of columns()) {
    if (format < (SINCE[key] || 1)) continue;
    const size = Type.BYTES_PER_ELEMENT * n;
    c[key] = new Type(buf.slice(at, at + size));
    at += size;
  }
  const split = (i) => { const [league, team] = words[i].split(':'); return { league, team: team === 'null' ? null : team }; };
  const men = Array.from({ length: n }, (_, i) => {
    const pool = NAMES[words[c.pool[i]]];
    const from = split(c.from[i]);
    const pos = POS[c.pos[i]];
    const at = words[c.at[i]] ? split(c.at[i]) : null;
    return {
      id: c.id[i], bro: c.bro[i] || null, name: odd[c.id[i]] || `${pool.first[c.first[i]]} ${pool.last[c.last[i]]}`, nat: words[c.nat[i]],
      pos, age: c.age[i], ovr: c.ovr[i], peak: c.peak[i], peakAge: c.peakAge[i], scoutBias: c.bias[i] / 8,
      juniorLeague: from.league, juniorTeam: from.team,
      pick: c.pick[i] || null, draftedBy: words[c.draftedBy[i]] || null, draftYear: c.draftYear[i] || null,
      nhl: c.nhl?.[i] || 0, dad: c.dad?.[i] || null, ...(c.letter?.[i] ? { letter: LETTERS[c.letter[i]] } : {}),
      // Before that, where he'd just played is where he was.
      now: c.now ? (words[c.now[i]] ? split(c.now[i]) : null) : at,
      season: at && {
        ...at, ...Object.fromEntries(SEASON.map(k => [k, c[k][i]])), pts: c.g[i] + c.a[i],
        saves: c.saves[i], shots: c.shots[i], pm: c.pm[i], avgToi: pos === 'G' ? 60 : c.toi[i] / 8
      }
    };
  });
  if (head.retired) head.retired = head.retired.map(row => Object.fromEntries(RETIRED.map((k, i) => [k, row[i]])));
  return { ...head, men };
}
