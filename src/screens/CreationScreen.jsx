import { useEffect, useRef, useState } from 'react';
import { useAppContext } from '../AppContext';
import logo from '../art/logo.svg';
import playerArt from '../art/player.svg';
import coachArt from '../art/coach.svg';
import rink from '../art/rink.svg';
import whiteboard from '../art/whiteboard.svg';
import gloveLeft from '../art/glove-left.svg';
import gloveRight from '../art/glove-right.svg';
import { COACH_TYPES } from '../coach/record';
import { Arrow, Band, Crest, Go, Page, Press } from '../home/kit';
import { BLUE } from '../home/look';
import { MASTER_ACHIEVEMENTS, getFullTeamName } from '../utils/appHelpers';
import { CHALLENGES, doneChallenges } from '../utils/challenges';
import { clubLook } from '../utils/clubLook';
import { leagueNation, usualHand } from '../utils/peers';
import { Achievements, Challenges, HallOfRecords, HowToPlay } from './FirstPages';

const LONGEST_NAME = 30;

// Every part of the name starts with a capital, whatever was typed: "connor
// mcdavid" is saved as "Connor Mcdavid", "jean-luc" as "Jean-Luc". A part
// typed all in capitals is lowered first, so "SMITH" comes out "Smith"; any
// other capitals inside a part (McDavid) are left as typed.
function capitalizeName(raw) {
  return String(raw || '').slice(0, LONGEST_NAME).replace(/[^\s-]+/g, (w) => {
    const word = w.length > 2 && w === w.toUpperCase() ? w.toLowerCase() : w;
    return word.charAt(0).toUpperCase() + word.slice(1);
  });
}

const SPLASH = [
  'Bar Down', 'Top Cheese', 'Wheel, Snipe, Celly',
  'Generational', 'Franchise Saviour', 'Dirty Dangles', 'Pucks in Deep',
  'Light the Lamp', 'Tape to Tape', 'Future HOF’er', 'Clutch', 'Ping!', 'Real Gud Pro',
  'Game 7 Hero', 'Draft Steal', 'Forecheck, Backcheck, Paycheque', 'Toe Drag Release'
];

// Where each position stands on the ice, in the drawing's own units (340 by
// 232), the number he starts with, and five that are common there.
const SPOTS = [
  { id: 'LW', name: 'Left Wing', num: 13, x: 76, y: 58, worn: [8, 9, 13, 63, 71] },
  { id: 'C', name: 'Centre', num: 97, x: 170, y: 68, worn: [13, 19, 29, 87, 97] },
  { id: 'RW', name: 'Right Wing', num: 88, x: 264, y: 58, worn: [9, 11, 24, 86, 88] },
  { id: 'LD', name: 'Left Defence', num: 77, x: 98, y: 134, worn: [2, 4, 6, 43, 77] },
  { id: 'RD', name: 'Right Defence', num: 8, x: 242, y: 134, worn: [4, 8, 44, 55, 58] },
  { id: 'G', name: 'Goaltender', num: 31, x: 170, y: 189, worn: [1, 30, 31, 35, 39] }
];
const HANDS = [['L', 'Left'], ['R', 'Right']];

// Quick Start draws nationality roughly in line with where hockey players
// actually come from, and the league from where a player of that nationality
// would be playing at sixteen. Picking by hand takes any combination you like,
// since imports are a real thing.
const NATION_WEIGHTS = [
  ['CAN', 42], ['USA', 28], ['SWE', 10], ['RUS', 6], ['FIN', 5],
  ['CZE', 4], ['SVK', 2], ['SUI', 2], ['GER', 2], ['DEN', 1], ['LAT', 1]
];

// Where a sixteen-year-old of each nationality is actually playing. The CHL
// entries for Europeans are the import route, hence the small shares.
// A sixteen-year-old is in junior hockey, wherever he is from, so a Swede
// starts in J20 and a Finn in U20, and the senior league is something they
// earn their way into.
const START_LEAGUES = {
  CAN: [['OHL', 34], ['WHL', 30], ['QMJHL', 26], ['USHL', 10]],
  USA: [['USHL', 62], ['OHL', 16], ['WHL', 14], ['QMJHL', 8]],
  // A sixteen-year-old Swede or Finn is usually in his club's under-18 team,
  // and the best of them are already a level up.
  SWE: [['J18', 55], ['J20', 25], ['OHL', 8], ['WHL', 7], ['QMJHL', 5]],
  FIN: [['U18', 55], ['U20', 25], ['OHL', 8], ['WHL', 7], ['QMJHL', 5]],
  RUS: [['MHL', 76], ['OHL', 10], ['WHL', 8], ['QMJHL', 6]],
  DEN: [['DENU18', 30], ['DENU20', 15], ['J20', 25], ['OHL', 12], ['WHL', 10], ['QMJHL', 8]],
  NOR: [['NORU18', 30], ['NORU20', 15], ['J20', 25], ['OHL', 12], ['WHL', 10], ['QMJHL', 8]],
  DEFAULT: [['J20', 34], ['U20', 30], ['OHL', 14], ['WHL', 12], ['QMJHL', 10]]
};
const startsFor = (nat) => START_LEAGUES[nat] || START_LEAGUES.DEFAULT;
const homeOf = (nat) => startsFor(nat)[0][0];

// The leagues a sixteen-year-old can start in.
const LEAGUES = [
  { id: 'OHL', label: 'OHL' }, { id: 'WHL', label: 'WHL' }, { id: 'QMJHL', label: 'QMJHL' }, { id: 'USHL', label: 'USHL' },
  { id: 'J20', label: 'J20' }, { id: 'U20', label: 'U20' }, { id: 'J18', label: 'J18' }, { id: 'U18', label: 'U18' }, { id: 'MHL', label: 'MHL' },
  // Only shown to a Dane or a Norwegian, where they're home.
  { id: 'DENU18', label: 'DEN U18', nat: 'DEN' }, { id: 'DENU20', label: 'DEN U20', nat: 'DEN' },
  { id: 'NORU18', label: 'NOR U18', nat: 'NOR' }, { id: 'NORU20', label: 'NOR U20', nat: 'NOR' }
];

const weightedPick = (pairs) => {
  const total = pairs.reduce((n, [, w]) => n + w, 0);
  let roll = Math.random() * total;
  for (const [value, w] of pairs) { roll -= w; if (roll <= 0) return value; }
  return pairs[pairs.length - 1][0];
};
const oneOf = (list) => list[Math.floor(Math.random() * list.length)];

const ROLES = [
  { id: 'player', name: 'Player', line: 'Start at 16 in junior and play until your body says stop.', art: playerArt },
  { id: 'coach', name: 'Coach', line: 'Skip the playing career. Start at 30 with your first job offers.', art: coachArt }
];

/** One end of a rink, with the six positions standing on it. */
function Ice({ pos, hand, number, onPick }) {
  return (
    <div role="group" aria-label="Position" className="relative shrink-0 w-full web:w-[340px] aspect-[340/232] overflow-hidden bg-[#F8FBFD]">
      <img src={rink} alt="" className="absolute inset-0 w-full h-full" />
      {SPOTS.map(s => {
        const on = s.id === pos;
        return (
          <button key={s.id} type="button" onClick={() => onPick(s)} aria-pressed={on} aria-label={s.name} title={s.name}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center rounded-full leading-none ${on ? 'z-10 w-[58px] h-[58px] cursor-pointer' : 'press head w-[46px] h-[46px] text-[16px]'}`}
                  style={{ left: `${s.x / 3.4}%`, top: `${s.y / 2.32}%` }}>
            {on ? (
              <>
                {/* His stick, or his catching glove, on the side he uses. */}
                {s.id === 'G' ? <img src={hand === 'L' ? gloveLeft : gloveRight} alt="" className="absolute -left-1/2 -top-1/2 w-[200%] h-[200%] max-w-none pointer-events-none" /> : (
                  <svg viewBox="0 0 120 120" aria-hidden="true" className="absolute -left-1/2 -top-1/2 w-[200%] h-[200%] max-w-none pointer-events-none">
                    <path d="M82 40L36 15L24 18" transform={hand === 'R' ? 'translate(120 0) scale(-1 1)' : undefined} fill="none" stroke="#14120E" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
                <span className="wide absolute inset-0 rounded-full border-[3px] border-ink bg-picked flex items-center justify-center text-[23px]">{number}</span>
              </>
            ) : s.id}
          </button>
        );
      })}
    </div>
  );
}

const Field = ({ name, side, children, className = '' }) => (
  <div className={`min-w-0 ${className}`}>
    <div className="flex justify-between gap-2.5 mb-2"><h2 className="head text-[17px] web:text-[18px] leading-[1.1]">{name}</h2>{side && <b className="text-[16px] web:text-[17px] leading-[1.1] !font-bold">{side}</b>}</div>
    {children}
  </div>
);

/** A row of small answers, one of them picked: [{ id, label }]. */
const Pick = ({ name, options, now, onPick, children, small }) => (
  <div role="group" aria-label={name} className="flex flex-wrap gap-1.5">
    {options.map(o => <Press key={o.id} on={now === o.id} onClick={() => onPick(o.id)} className={`!min-h-[44px] web:!min-h-12 !text-[16px] web:!text-[17px] ${small ? '!px-1 min-w-12 web:min-w-11' : '!px-3.5 web:!px-4'}`}>{o.label}</Press>)}
    {children}
  </div>
);

const Die = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="w-[22px] h-[22px] shrink-0">
    <rect x="2" y="2" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.6" />
    {[[7.5, 7.5], [16.5, 7.5], [12, 12], [7.5, 16.5], [16.5, 16.5]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="2.1" fill="currentColor" />)}
  </svg>
);

export default function CreationScreen() {
  const { continueCareer, handleStart, player, safeNationalities, savedCareer, setPlayer, startCoaching, unlockedAchievements } = useAppContext();
  // A career saved in this browser, if there is one to pick back up.
  const saved = savedCareer?.state?.player;

  const [splash] = useState(() => oneOf(SPLASH));
  const [page, setPage] = useState('new');
  const [role, setRole] = useState('player');
  const [coachType, setCoachType] = useState(COACH_TYPES[0].id);
  const [allNations, setAllNations] = useState(false);
  const [allLeagues, setAllLeagues] = useState(false);
  const [quick, setQuick] = useState(false);
  // Quick Start pressed: the six positions and a die.
  const [quickPos, setQuickPos] = useState(false);
  const [nameless, setNameless] = useState(false);
  const nameBox = useRef(null);
  const [challengesDone] = useState(() => Object.keys(doneChallenges()).length);

  const coaching = role === 'coach';
  const nations = safeNationalities || [];
  const spot = SPOTS.find(s => s.id === player.pos) || SPOTS[1];
  const goalie = spot.id === 'G';
  // The hand he picked, or the usual one for the position until he does.
  const hand = player.shoots || usualHand(spot.id);
  const home = homeOf(player.nat);
  const number = player.number === undefined ? spot.num : player.number;

  // The first four are the biggest hockey countries. One picked from the rest
  // takes the last of the four places, so it stays in sight.
  const firstFew = (all, on) => {
    const first = all.slice(0, 4);
    return first.some(x => x.id === on) ? first : [...first.slice(0, 3), all.find(x => x.id === on)].filter(Boolean);
  };
  const order = ['CAN', 'USA', 'SWE', 'FIN'];
  const byRank = [...nations].sort((a, b) => (order.indexOf(a.id) + 1 || 9) - (order.indexOf(b.id) + 1 || 9) || a.tier - b.tier)
    .map(n => ({ id: n.id, label: n.id === 'USA' ? 'USA' : n.name }));
  // Home first, then the rest of his own country's leagues, then the others.
  const rank = (id) => (id === home ? 0 : leagueNation(id) === player.nat ? 1 : 2);
  const leagues = LEAGUES.filter(l => !l.nat || l.nat === player.nat).sort((a, b) => rank(a.id) - rank(b.id));

  // Choosing where he is from moves him to that country's league, unless he has
  // already said he wants to go elsewhere.
  const pickNation = (nat) => {
    // A Danish or Norwegian junior league isn't on offer to anyone else.
    const lockedElsewhere = /^(DEN|NOR)U/.test(player.startLeague || '') && !player.startLeague.startsWith(nat);
    const stillHome = !player.startLeague || player.startLeague === home || lockedElsewhere;
    setPlayer(p => ({ ...p, nat, startLeague: stillHome ? homeOf(nat) : p.startLeague }));
  };
  const setNumber = (n) => setPlayer(p => ({ ...p, number: n }));
  const step = (d) => setNumber((((number || 1) - 1 + d + 98) % 98) + 1);

  // Nothing starts without a name.
  const named = (go) => () => {
    if (player.name.trim()) { go(); return; }
    setNameless(true);
    nameBox.current?.focus();
  };
  const start = named(() => {
    if (coaching) { startCoaching(coachType); return; }
    setPlayer(p => ({ ...p, name: p.name.trim(), number: p.number || spot.num, shoots: hand }));
    setQuick(true);
  });
  // Everything picked at random but the position, if he picked one, and
  // straight into the career. handleStart reads the player it was drawn with,
  // so it waits for the picks to land.
  const quickStart = (picked) => {
    const nat = weightedPick(NATION_WEIGHTS);
    const { id: pos, num } = picked || oneOf(SPOTS);
    setPlayer(p => ({ ...p, name: p.name.trim(), nat, pos, number: num, shoots: undefined, startLeague: weightedPick(startsFor(nat)) }));
    if (coaching) startCoaching(oneOf(COACH_TYPES).id);
    else setQuick(true);
  };
  useEffect(() => { if (quick) handleStart(); }, [quick, handleStart]);

  const back = () => { setPage('new'); window.scrollTo(0, 0); };
  if (page === 'challenges') return <Challenges saved={saved} onBack={back} />;
  if (page === 'achievements') return <Achievements unlocked={unlockedAchievements} onBack={back} />;
  if (page === 'records') return <HallOfRecords onBack={back} />;
  if (page === 'how') return <HowToPlay onBack={back} />;

  const openQuick = named(() => (coaching ? quickStart() : setQuickPos(q => !q)));
  const quickButton = (className) => (
    <button type="button" onClick={openQuick} aria-expanded={coaching ? undefined : quickPos} aria-pressed={!coaching && quickPos}
            className={`press flex items-center justify-center gap-2.5 text-[17px] web:text-[18px] font-extrabold whitespace-nowrap ${className}`}><Die />Quick Start</button>
  );
  const quickSpots = (
    <div role="group" aria-label="Quick Start, pick a position" className="flex-1 grid grid-cols-7 gap-1 web:gap-1.5">
      {SPOTS.map(s => <button key={s.id} type="button" onClick={() => quickStart(s)} aria-label={s.name} title={s.name} className="press head h-[54px] web:h-[76px] flex items-center justify-center text-[17px] web:text-[18px] min-w-0">{s.id}</button>)}
      <button type="button" onClick={() => quickStart()} aria-label="Any position" title="Any position" className="press h-[54px] web:h-[76px] flex items-center justify-center min-w-0"><Die /></button>
    </div>
  );
  const pages = [
    ['challenges', 'Challenges', `${challengesDone} of ${CHALLENGES.length}`],
    ['achievements', 'Achievements', `${unlockedAchievements.length} of ${MASTER_ACHIEVEMENTS.length}`],
    ['records', 'Hall of Records'], ['how', 'How to Play']
  ];
  const links = (
    <nav aria-label="More to see" className="grid grid-cols-2 gap-2">
      {pages.map(([id, name, count]) => (
        <button key={id} type="button" onClick={() => { setPage(id); window.scrollTo(0, 0); }}
                className="press min-h-[56px] web:min-h-[60px] px-3 web:px-[18px] flex max-web:flex-col web:items-center max-web:justify-center web:justify-between web:gap-2 text-[15px] web:text-[17px] leading-[1.3] font-bold">
          <span>{name}</span>{count && <b className="!font-black">{count}</b>}
        </button>
      ))}
    </nav>
  );
  const club = saved && (saved.coach?.team ? { team: saved.coach.team, league: saved.coach.league } : { team: saved.team, league: saved.league });
  const replaces = saved && 'A new career replaces the one you saved.';

  return (
    <Page alone>
      {saved && (
        <Band look={clubLook(club.team, club.league)} as="div" inner="py-4 web:py-5 web:min-h-[128px] web:flex web:items-center web:justify-between web:gap-10" data-nosnippet>
          <div className="flex items-center gap-4 web:gap-7 min-w-0">
            {club.team && <Crest {...club} on={clubLook(club.team, club.league)} className="w-[72px] h-[52px] web:w-32 web:h-[86px]" />}
            <div className="min-w-0 flex flex-col">
              <span className="text-[14px] web:text-[18px] font-medium max-web:order-2">Your saved career</span>
              <b className="head text-[20px] web:text-[32px] leading-[1.15] break-words">{saved.name || 'Unnamed'}</b>
              <span className="text-[14px] web:text-[18px] font-medium max-web:order-3">{[saved.coach ? `Coach, ${saved.coach.ovr} overall` : `${saved.pos}, age ${saved.age}`, club.team && getFullTeamName(club.team, club.league)].filter(Boolean).join(', ')}</span>
            </div>
          </div>
          <Go onClick={continueCareer} className="max-web:mt-4 web:!w-[340px] web:!min-h-[76px] shrink-0">Continue</Go>
        </Band>
      )}
      <div className="web:flex web:max-w-[1280px] web:mx-auto">
        <section className="bleed-left relative web:w-[590px] web:shrink-0 px-4 pt-5 pb-5 web:px-10 web:pt-9 web:pb-7 text-white" style={{ '--ground': BLUE.bg, background: BLUE.bg }}>
          <h1><img src={logo} alt="Blue Chip Prospect" className="block w-[232px] web:w-[412px]" /></h1>
          <p className="head w-fit mt-[3px] web:mt-[5px] flex items-center h-[30px] web:h-[42px] pl-[11px] pr-[18px] web:pl-5 web:pr-[25px] bg-navy text-[14px] web:text-[18px] leading-none whitespace-nowrap">{splash}</p>
          <div role="group" aria-label="Player or coach" className="mt-3.5 web:mt-5 grid grid-cols-2 gap-2" data-nosnippet>
            {ROLES.map(r => (
              <button key={r.id} type="button" data-role={r.id} onClick={() => { setRole(r.id); setQuickPos(false); }} aria-pressed={role === r.id} className="press p-1.5 pb-4 web:p-2 web:pb-5 flex flex-col">
                <img src={r.art} alt="" className="w-full" />
                <span className="head mt-3 web:mt-[18px] px-2 web:px-2.5 text-[24px] web:text-[30px] leading-none">{r.name}</span>
                <span className="mt-1.5 px-2 web:px-2.5 text-[15px] web:text-[16px] leading-[1.38] font-medium">{r.line}</span>
              </button>
            ))}
          </div>
          <div className="max-web:hidden mt-2">{links}</div>
        </section>

        <section className="flex-1 min-w-0 px-4 py-5 web:px-10 web:py-7 flex flex-col gap-[18px]">
          <label className="head block text-[17px] web:text-[18px] leading-[1.1]">Name
            <input ref={nameBox} type="text" placeholder="Enter your name" autoComplete="off" data-own-focus maxLength={LONGEST_NAME}
                   value={player.name} onChange={(e) => { setNameless(false); setPlayer(p => ({ ...p, name: capitalizeName(e.target.value) })); }}
                   className="block mt-2 w-full h-[54px] web:h-14 px-4 bg-white text-[20px] web:text-[24px] font-extrabold placeholder:text-[#5A6673] placeholder:font-medium outline-none focus:shadow-[inset_0_0_0_3px_#14120E]" />
            {nameless && <span role="alert" className="block mt-2 text-[16px] font-bold text-bad">Type a name first.</span>}
          </label>
          <div className="web:hidden" data-nosnippet>
            {quickButton('w-full min-h-[54px]')}
            {quickPos && !coaching ? <div className="mt-1.5">{quickSpots}</div>
              : <p className="mt-2.5 text-[15px] leading-[1.35] font-medium">{coaching ? 'Your name, and the rest is random.' : 'Your name and a position. The rest is random.'}{saved ? ' It replaces the career you saved.' : ''}</p>}
          </div>

          {coaching ? (
            <div className="web:flex web:gap-6">
              <img src={whiteboard} alt="" className="max-web:hidden w-[340px] shrink-0 self-start" />
              <Field name="What Kind of Coach" className="flex-1">
                <Pick name="What kind of coach" options={COACH_TYPES.map(t => ({ id: t.id, label: t.name.replace("'", '’') }))} now={coachType} onPick={setCoachType} />
                <p className="mt-3 text-[16px] web:text-[17px] leading-[1.4] font-medium min-h-[46px]">{COACH_TYPES.find(t => t.id === coachType).line}</p>
              </Field>
            </div>
          ) : (
            <div className="web:flex web:gap-6">
              <Field name="Position" side={spot.name} className="web:shrink-0">
                <Ice pos={spot.id} hand={hand} number={number || spot.num} onPick={s => setPlayer(p => ({ ...p, pos: s.id, number: s.num }))} />
              </Field>
              <div className="max-web:mt-[18px] web:flex-1 min-w-0 flex web:flex-col gap-2.5 web:gap-[13px] max-web:flex-wrap">
                <Field name={goalie ? 'Catches' : 'Shoots'} className="max-web:w-[104px]">
                  <div role="group" aria-label={goalie ? 'Catches' : 'Shoots'} className="flex max-web:flex-col gap-1.5">
                    {HANDS.map(([id, label]) => <Press key={id} on={hand === id} onClick={() => setPlayer(p => ({ ...p, shoots: id }))} className="!min-h-[51px] web:!min-h-12">{label}</Press>)}
                  </div>
                </Field>
                <Field name="Number, Type It or Step" className="max-web:flex-1">
                  <div className="flex gap-1.5">
                    <button type="button" aria-label="One lower" onClick={() => step(-1)} className="press wide w-14 h-[108px] web:h-[82px] !text-center text-[30px] leading-none">−</button>
                    <input type="text" inputMode="numeric" autoComplete="off" aria-label="Your number, 1 to 98" value={number || ''}
                           onChange={e => { const v = parseInt(e.target.value.replace(/\D/g, '').slice(-2), 10); setNumber(v > 0 ? Math.min(98, v) : null); }}
                           onBlur={() => !number && setNumber(spot.num)}
                           className="worn flex-1 min-w-0 web:w-[122px] web:flex-none h-[108px] web:h-[82px] !text-center text-[56px] leading-none outline-none focus:shadow-[inset_0_0_0_3px_#FFC61A]" style={{ background: BLUE.bg, '--worn': '8px', '--edge': '#0B2670' }} />
                    <button type="button" aria-label="One higher" onClick={() => step(1)} className="press wide w-14 h-[108px] web:h-[82px] !text-center text-[30px] leading-none">+</button>
                  </div>
                </Field>
                <div className="max-web:w-full max-web:mt-2">
                  <h2 className="head web:sr-only text-[17px] leading-[1.1] mb-2">Common at Your Position</h2>
                  <Pick small name="Common numbers" options={spot.worn.map(n => ({ id: n, label: n }))} now={number} onPick={setNumber} />
                </div>
              </div>
            </div>
          )}

          <Field name="Country">
            <Pick name="Country" options={allNations ? byRank : firstFew(byRank, player.nat)} now={player.nat} onPick={pickNation}>
              <Press onClick={() => setAllNations(v => !v)} aria-expanded={allNations} className="!min-h-[44px] web:!min-h-12 !px-3.5 web:!px-4">{allNations ? 'Fewer' : `${nations.length - 4} More`}</Press>
            </Pick>
          </Field>
          {!coaching && (
            <Field name="Junior League">
              <Pick name="Junior League" options={allLeagues ? leagues : firstFew(leagues, player.startLeague)} now={player.startLeague} onPick={(id) => setPlayer(p => ({ ...p, startLeague: id }))}>
                <Press onClick={() => setAllLeagues(v => !v)} aria-expanded={allLeagues} className="!min-h-[44px] web:!min-h-12 !px-3.5 web:!px-4">{allLeagues ? 'Fewer' : `${leagues.length - 4} More`}</Press>
              </Pick>
            </Field>
          )}
          <div data-nosnippet>
            {replaces && <p className="mb-3 text-[15px] web:text-[16px] font-medium">{replaces}</p>}
            <div className="flex gap-2">
              {quickButton('max-web:hidden h-[76px] px-5 shrink-0')}
              {quickPos && !coaching ? <div className="max-web:hidden flex-1">{quickSpots}</div> : null}
              <button type="button" data-play onClick={start} className={`press wide flex-1 min-w-0 min-h-[70px] web:h-[76px] pl-[22px] pr-6 rounded-r-full flex items-center justify-between gap-2.5 text-[22px] web:text-[27px] leading-[1.05] ${quickPos && !coaching ? 'web:hidden' : ''}`}>
                {coaching ? 'See the Offers' : 'Lace Up the Skates'}<Arrow className="web:w-8 web:h-8" />
              </button>
            </div>
          </div>
          <div className="web:hidden mt-1">{links}</div>
        </section>
      </div>
    </Page>
  );
}
