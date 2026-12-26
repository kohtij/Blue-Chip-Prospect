import { keys as storeKeys, openWhole } from '../utils/store';
import { useEffect, useRef, useState } from 'react';
import { useAppContext } from '../AppContext';
import { MASTER_ACHIEVEMENTS, getFullTeamName } from '../utils/appHelpers';
import TeamLogo from '../components/TeamLogo';
import CardPack, { TwoSided } from '../components/CardPack';
import { ChallengeIcon } from '../components/ChallengeStrip';
import { CHALLENGES, doneChallenges } from '../utils/challenges';
import { leagueNation, usualHand } from '../utils/peers';
import { formatMoney, leagueWithArticle } from '../utils/format';
import { personalBests } from '../utils/personalBests';
import { COACH_TYPES } from '../coach/record';
import { STAT_PILL } from '../utils/statColors';
import { TAG, TAG_AMBER } from '../utils/ui';

// Every part of the name starts with a capital, whatever was typed: "connor
// mcdavid" is saved as "Connor Mcdavid", "jean-luc" as "Jean-Luc". A part
// typed all in capitals is lowered first, so "SMITH" comes out "Smith"; any
// other capitals inside a part (McDavid) are left as typed.
function capitalizeName(raw) {
  return String(raw || '').replace(/[^\s-]+/g, (w) => {
    const word = w.length > 2 && w === w.toUpperCase() ? w.toLowerCase() : w;
    return word.charAt(0).toUpperCase() + word.slice(1);
  });
}

const SPLASH = [
  'Bar Down', 'Top Cheese', 'Wheel, Snipe, Celly',
  'Generational', 'Franchise Saviour', 'Dirty Dangles', 'Pucks in Deep',
  'Light the Lamp', 'Tape to Tape', "Future HOF'er", 'Clutch', 'Ping!', 'Real Gud Pro',
  'Game 7 Hero', 'Draft Steal', 'Forecheck, Backcheck, Paycheque', 'Toe Drag Release'
];

// Where each position stands on the ice, in the drawing's own units (130 by
// 100), and the number he wears.
const SPOTS = [
  { id: 'LW', name: 'Left Wing', men: 'left wings', num: 13, x: 38, y: 19 },
  { id: 'C', name: 'Centre', men: 'centres', num: 97, x: 65, y: 25 },
  { id: 'RW', name: 'Right Wing', men: 'right wings', num: 88, x: 92, y: 19 },
  { id: 'LD', name: 'Left Defence', men: 'left defencemen', num: 77, x: 50, y: 52 },
  { id: 'RD', name: 'Right Defence', men: 'right defencemen', num: 8, x: 80, y: 52 },
  { id: 'G', name: 'Goaltender', men: 'goaltenders', num: 31, x: 65, y: 81 }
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

// A choice is a soft shape, and the picked one is blue.
const tile = (on) => `cursor-pointer rounded-xl transition-colors ${on ? 'bg-[#3F6CF5]/[0.34] text-white' : 'bg-white/[0.045] text-[#c3cbdb] hover:bg-white/[0.09]'}`;
const SOFT = 'text-[#aab4c8]';
const BUTTON = 'min-w-0 h-[58px] px-2 rounded-xl uppercase font-extrabold tracking-[0.04em] leading-tight cursor-pointer text-sm sm:text-base';
const FACE = 'rookie-card relative isolate overflow-hidden h-full min-h-[730px] sm:min-h-[760px] rounded-2xl flex flex-col justify-between gap-3.5 sm:gap-5 px-4 py-[22px] sm:px-9 sm:py-8';

const FLIP = { L: undefined, R: { transform: 'scaleX(-1)' } };
const GLOVE = (
  <>
    <path d="M8 34 C3 27 3 15 9 8.5 C14 3 23 2 28.5 5.5 L30 12 L36.5 10.5 C42 11 45 16 43.5 22 C42 28.5 38 32.5 33 34.5 L31 44 H12 Z" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
    <path d="M30 12 C33 19 31 26 25 29.5 M28.5 5.5 L22 24 M36.5 10.5 L24 27 M23.5 12 L33 16.5 M21.5 18 L30.5 22.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    <path d="M9.5 37.5 H32.5" stroke="currentColor" strokeWidth="2.4" />
  </>
);

function PlayerArt() {
  return (
    <svg viewBox="0 0 260 110" aria-hidden="true" className="w-full h-auto">
      <g fill="none"><path d="M0 34 H260" stroke="#E0484F" strokeWidth="3" strokeDasharray="9 5" /><circle cx="130" cy="34" r="46" stroke="#3D6FE0" strokeWidth="2" /></g>
      <g fill="#131B2D" stroke="#5B6B8F" strokeWidth="2"><circle cx="38" cy="56" r="17" /><circle cx="222" cy="56" r="17" /></g>
      <path d="M144 54 L112 36 L103 39" fill="none" stroke="#E7ECF7" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="132" cy="70" r="20" fill="#3F6CF5" stroke="#DCE5FF" strokeWidth="2.5" />
    </svg>
  );
}

function CoachArt() {
  return (
    <svg viewBox="0 0 260 110" aria-hidden="true" className="w-full h-auto">
      <g stroke="#F0656C" strokeWidth="4" strokeLinecap="round"><path d="M88 22 L102 36 M102 22 L88 36 M170 58 L184 72 M184 58 L170 72" /></g>
      <g fill="none" stroke="#7FA0FF" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="36" cy="30" r="10" /><circle cx="222" cy="34" r="10" />
        <path d="M44 42 Q84 88 148 88 M138 79 L149 88 L138 97" /><path d="M208 32 Q160 16 118 34" strokeDasharray="8 8" />
      </g>
    </svg>
  );
}

const ROLES = [
  { id: 'player', name: 'Player', line: 'Start at 16 in junior and play until your body says stop.', Art: PlayerArt },
  { id: 'coach', name: 'Coach', line: 'Skip the playing career. Start at 30 with your first job offers.', Art: CoachArt }
];

/** One end of a rink, soft at the edges, with the six positions standing on it. */
function Ice({ pos, hand, onPick }) {
  return (
    <div role="group" aria-label="Position" className="relative shrink-0 w-[240px] sm:w-[288px]">
      <svg viewBox="0 0 130 100" aria-hidden="true" className="block w-full h-auto">
        <defs>
          <radialGradient id="ice" cx="0.5" cy="0.48" r="0.52"><stop offset="0" stopColor="#1B2D5E" /><stop offset="0.6" stopColor="#111C3A" stopOpacity="0.8" /><stop offset="1" stopColor="#0A1020" stopOpacity="0" /></radialGradient>
          <radialGradient id="ice-fade" cx="0.5" cy="0.48" r="0.52"><stop offset="0.45" stopColor="#fff" /><stop offset="1" stopColor="#000" /></radialGradient>
          <mask id="ice-lines"><rect width="130" height="100" fill="url(#ice-fade)" /></mask>
        </defs>
        <rect width="130" height="100" fill="url(#ice)" />
        <g fill="none" mask="url(#ice-lines)">
          <path d="M0 12 H130" stroke="#E0484F" strokeWidth="1.4" strokeDasharray="3 1.6" />
          <circle cx="65" cy="12" r="16" stroke="#3D6FE0" strokeWidth="0.8" />
          <path d="M0 37 H130" stroke="#3D6FE0" strokeWidth="1.7" />
          <path d="M0 90 H130" stroke="#B93A42" strokeWidth="1" />
          <path d="M53 90 A12 12 0 0 1 77 90 Z" fill="rgba(61,111,224,0.35)" stroke="#3D6FE0" strokeWidth="0.8" />
        </g>
      </svg>
      {SPOTS.map(s => {
        const on = s.id === pos;
        return (
          <button key={s.id} type="button" onClick={() => onPick(s)} aria-pressed={on} aria-label={s.name}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 w-11 h-11 sm:w-[46px] sm:h-[46px] flex items-center justify-center rounded-full border-2 cursor-pointer tracking-[-0.02em] ${on ? 'z-10 bg-[#3F6CF5] border-[#DCE5FF] text-white text-[19px] font-black' : 'bg-[#131B2D] border-[#5B6B8F] text-[#D5DCEA] text-[15px] font-extrabold hover:border-[#DCE5FF]'}`}
                  style={{ left: `${s.x / 1.3}%`, top: `${s.y}%` }}>
            {/* His stick, or his catching glove, on the side he uses. */}
            {on && (
              <svg viewBox="0 0 120 120" aria-hidden="true" className="absolute -left-1/2 -top-1/2 w-[200%] h-[200%] max-w-none pointer-events-none text-[#E7ECF7]">
                <g transform={hand === 'R' ? 'translate(120 0) scale(-1 1)' : undefined}>
                  {s.id === 'G'
                    ? <g transform="translate(2 12) scale(0.8)"><path d="M8 34 C3 27 3 15 9 8.5 C14 3 23 2 28.5 5.5 L30 12 L36.5 10.5 C42 11 45 16 43.5 22 C42 28.5 38 32.5 33 34.5 L31 44 H12 Z" fill="#24407F" />{GLOVE}</g>
                    : <path d="M82 40 L36 15 L24 18" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />}
                </g>
              </svg>
            )}
            <span className="relative">{on ? s.num : s.id}</span>
          </button>
        );
      })}
    </div>
  );
}

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** The title at the top of a card, and a line under it. */
function CardHead({ title, line }) {
  return (
    <div>
      <h2 tabIndex={-1} className="text-[21px] sm:text-[28px] font-black italic uppercase leading-none tracking-[-0.04em]">{title}</h2>
      <p className={`mt-2 text-sm font-semibold ${SOFT}`}>{line}</p>
    </div>
  );
}

const QUICK = 'border border-[#F59E0B]/40 bg-[#F59E0B]/10 hover:bg-[#F59E0B]/20 transition-colors text-[#F5A524]';

const Home = ({ onClick, className = '' }) => (
  <button type="button" onClick={onClick} className={`${BUTTON} shrink-0 bg-[#3F6CF5]/[0.22] text-[#C4D1FF] hover:bg-[#3F6CF5]/[0.34] transition-colors ${className}`}>Back to Your Career</button>
);

/** A list card: a list that scrolls inside the card, over whatever buttons it's given. */
function ListCard({ title, line, buttons, children }) {
  return (
    <section className={FACE} data-nosnippet>
      <CardHead title={title} line={line} />
      {/* Out of the flow, so a long list doesn't make the whole pack longer. */}
      <div className="relative flex-1 min-h-0">
        <div tabIndex={0} role="region" aria-label={title} className="absolute inset-0 overflow-y-auto overscroll-contain pr-2">{children}</div>
      </div>
      {buttons}
    </section>
  );
}

// PERSONAL BESTS, in the order utils/personalBests gives them.
const BESTS = {
  seasonPoints: 'Most Points in a Season', seasonGoals: 'Most Goals in a Season',
  cups: 'Most Stanley Cups', oneClub: 'Most Seasons at One Club',
  points: 'Most Career Points', games: 'Most Career Games',
  savePct: 'Best Save Percentage', coachWins: 'Most Wins in a Season as a Coach'
};
const seasonOf = (y) => `${y}/${String((Number(y) + 1) % 100).padStart(2, '0')}`;

function Bests({ bests }) {
  return (
    <ul className="flex-1 grid grid-cols-2 content-evenly gap-x-3 gap-y-3.5 sm:gap-x-6 sm:gap-y-4">
      {bests.map(b => (
        <li key={b.id} className="min-w-0 flex flex-col">
          <span className={`text-[38px] sm:text-[50px] font-black italic leading-[0.95] tracking-[-0.03em] ${b.value ? 'text-[#9FB4FF]' : 'text-[#7f899b]'}`}>
            {!b.value ? '--' : b.id === 'savePct' ? b.value.toFixed(3).replace(/^0/, '') : b.value.toLocaleString('en-US')}
          </span>
          <span className="mt-1.5 text-sm font-extrabold leading-tight">{BESTS[b.id]}</span>
          <span className={`mt-0.5 text-xs font-semibold leading-snug break-words ${SOFT}`}>
            {b.value ? [b.name, b.year && seasonOf(b.year), b.team && getFullTeamName(b.team, 'NHL')].filter(Boolean).join(', ') : 'Nobody yet'}
          </span>
        </li>
      ))}
    </ul>
  );
}

// HOW TO PLAY, in five steps.
// fine is the quieter part of a drawing: the choice you didn't take, the mesh of a net.
const STEPS = [
  { name: 'Make Your Player', line: 'Pick a position, a hand, a country and a league. You start at 16, in junior.', icon: 'M11 9A5 5 0 1 0 21 9A5 5 0 1 0 11 9 M6 28C6 21 10 18 16 18C22 18 26 21 26 28' },
  { name: 'Train', line: 'Before every season you pick one of three training cards. Over the years they decide what kind of player you are.', icon: 'M4 16H28 M8 10V22 M12 7V25 M20 7V25 M24 10V22' },
  { name: 'Make the Calls', line: 'Each choice shows what you can gain and lose. The ones marked RISKY can go either way.', icon: 'M5 5H27A2 2 0 0 1 29 7V12A2 2 0 0 1 27 14H5A2 2 0 0 1 3 12V7A2 2 0 0 1 5 5Z M8 9.5L10.2 11.7L14 7.6 M18.5 9.5H24.5', fine: 'M5 18H27A2 2 0 0 1 29 20V25A2 2 0 0 1 27 27H5A2 2 0 0 1 3 25V20A2 2 0 0 1 5 18Z M8 22.5H24.5' },
  { name: 'Win the Big Moments', line: 'Some games come down to one play, and you play it yourself. Every one starts by telling you how.', icon: 'M3 28V9A4 4 0 0 1 7 5H25A4 4 0 0 1 29 9V28 M10.5 21V24.5A5.5 2.3 0 0 0 21.5 24.5V21 M10.5 21A5.5 2.3 0 1 0 21.5 21A5.5 2.3 0 1 0 10.5 21', fine: 'M9.5 5V16 M16 5V15 M22.5 5V16 M3 11.5H29 M3 18H8 M24 18H29' },
  { name: 'Choose Your Ending', line: "Chase the Cup, change clubs or stay put. Retire when you've had enough, then coach if you like.", icon: 'M9 5H23V13C23 18 20 21 16 21C12 21 9 18 9 13Z M9 8H4C4 13 6 15 9 15 M23 8H28C28 13 26 15 23 15 M16 21V26 M10 28H22' }
];

function HowToPlay({ onBack }) {
  return (
    <section className={FACE} data-nosnippet>
      <CardHead title="How to Play" line="One career, from junior to retirement" />
      <ol className="flex-1 flex flex-col justify-evenly gap-2.5">
        {STEPS.map(s => (
          <li key={s.name} className="flex items-center gap-3.5 sm:gap-5">
            <span aria-hidden="true" className="shrink-0 w-[52px] h-[52px] sm:w-[68px] sm:h-[68px] flex items-center justify-center rounded-[14px] bg-[#3F6CF5]/20 text-[#C4D1FF]">
              <svg viewBox="0 0 32 32" className="w-[56%] h-[56%]"><g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">{s.fine && <path d={s.fine} strokeWidth="1.4" opacity="0.55" />}<path d={s.icon} strokeWidth="2" /></g></svg>
            </span>
            <span className="min-w-0">
              <span className="block text-[17px] font-black tracking-[-0.02em]">{s.name}</span>
              <span className={`block mt-0.5 text-[13px] sm:text-[15px] font-medium leading-[1.45] ${SOFT}`}>{s.line}</span>
            </span>
          </li>
        ))}
      </ol>
      <Home onClick={onBack} />
    </section>
  );
}

// THE TEN CHALLENGES. Pick a symbol and the rest of the card is that one: who
// you'd be, where he stands and what he has to do.
const RATED = {
  skater: [['Shooting', 'SHT'], ['Skating', 'SKT'], ['Power', 'POW'], ['Hockey IQ', 'IQ'], ['Stamina', 'STM']],
  goalie: [['Reflexes', 'REF'], ['Position', 'POS'], ['Agility', 'AGI'], ['Hockey IQ', 'IQ'], ['Stamina', 'STM']],
  // The coach's five, as ATTRS in coach/data.js has them, which isn't loaded this early.
  coach: [['Tactics', 'TAC', 'text-[#60a5fa]'], ['Motivation', 'MOT', 'text-[#22E748]'], ['Development', 'DEV', 'text-[#F59E0B]'], ['Game Mgmt', 'GAME', 'text-[#c084fc]'], ['Scouting', 'SCO', 'text-[#38bdf8]']]
};

function Challenges({ saved, onBack, onStart }) {
  const [done] = useState(doneChallenges);
  const [id, setId] = useState(() => (CHALLENGES.find(c => !done[c.id]) || CHALLENGES[0]).id);
  const c = CHALLENGES.find(x => x.id === id);
  const rated = c.coach ? 'coach' : c.pos === 'G' ? 'goalie' : 'skater';
  const big = 'font-black leading-none tracking-[-0.04em]';
  return (
    <section className={FACE} data-nosnippet>
      <CardHead title="Challenges" line={`${Object.keys(done).length} of ${CHALLENGES.length} done`} />
      <div role="group" aria-label="Challenges" className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 sm:gap-2">
        {CHALLENGES.map(x => {
          const on = x.id === id;
          const got = !!done[x.id];
          return (
            <button key={x.id} type="button" onClick={() => setId(x.id)} aria-pressed={on} aria-label={got ? `${x.name}, done` : x.name}
                    className={`min-w-0 h-11 sm:h-[88px] rounded-xl cursor-pointer transition-colors flex sm:flex-col items-center sm:justify-center gap-2.5 sm:gap-2 px-3 sm:px-1.5 text-left sm:text-center ${on ? `text-white ${got ? 'bg-[#3F6CF5]/20' : 'bg-[#3F6CF5]/[0.34]'}` : got ? 'bg-black/40 text-[#8c96a8] hover:bg-black/25' : 'bg-white/[0.055] text-[#c3cbdb] hover:bg-white/[0.09]'}`}>
              <span className="relative flex shrink-0">
                <ChallengeIcon d={x.icon} className={`w-6 h-6 sm:w-8 sm:h-8 ${got ? 'opacity-30' : ''}`} />
                {got && <svg viewBox="0 0 20 20" aria-hidden="true" className="absolute -inset-1 sm:-inset-1.5"><path d="M3.5 10.5L8.3 15.4L16.8 5.2" fill="none" stroke="#22E748" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" /></svg>}
              </span>
              <span className="text-xs font-extrabold leading-tight">{x.name}</span>
            </button>
          );
        })}
      </div>

      <div className="flex-1 flex flex-col justify-between sm:justify-evenly gap-2.5 sm:gap-4">
        <div className="flex items-center gap-3.5 min-h-[52px] sm:min-h-[76px]">
          <span className="shrink-0 w-[52px] h-[52px] sm:w-[76px] sm:h-[76px] flex items-center justify-center"><TeamLogo key={c.team} teamId={c.team} league={c.league} isAHL={c.league === 'AHL'} className="!w-full !h-full" /></span>
          <div className="min-w-0 flex-1">
            <h3 className="text-[21px] sm:text-[30px] font-black leading-[1.05] tracking-[-0.03em]">{c.name}</h3>
            <p className="mt-1 text-sm font-bold leading-snug">{getFullTeamName(c.team, c.league)}{['NHL', 'DENU18'].includes(c.league) ? '' : `, ${c.league}`}</p>
            <p className={`text-[13px] font-medium leading-snug ${SOFT}`}>{c.who}</p>
          </div>
        </div>

        <div className="grid grid-cols-[1.15fr_repeat(5,minmax(0,1fr))] sm:grid-cols-[1.3fr_repeat(5,minmax(0,1fr))] items-end rounded-xl bg-white/[0.045] px-1 py-2 sm:px-2.5 sm:py-3.5 text-center">
          <div>
            <p className={`text-[30px] sm:text-[40px] ${big}`}>{c.ovr}</p>
            <p className={`mt-1 text-[11px] font-bold leading-tight ${SOFT}`}>{c.coach ? <><span className="hidden sm:inline">Coach </span>OVR</> : 'OVR'}</p>
          </div>
          {RATED[rated].map(([label, code, hue = STAT_PILL[code]], i) => (
            <div key={label} className="min-w-0">
              <p className={`text-[19px] sm:text-2xl ${big}`}>{c.ratings[i]}</p>
              <p className={`mt-1 text-[11px] font-bold leading-tight ${hue}`}><span className="sm:hidden">{code}</span><span className="hidden sm:inline">{label}</span></p>
            </div>
          ))}
        </div>

        <p className="text-sm sm:text-base font-medium leading-[1.45] text-[#D5DCEA] min-h-[61px] sm:min-h-[46px]">{c.story}</p>
        <div>
          <p className="flex items-baseline justify-between gap-3 text-[13px] font-bold text-[#9FB4FF]">Your goal{done[c.id] && <span className="min-w-0 text-right text-xs text-[#22E748] break-words">Done by {done[c.id]}</span>}</p>
          <p className="mt-1 text-lg sm:text-[22px] font-black leading-[1.15] tracking-[-0.03em] min-h-[42px] sm:min-h-[51px]">{c.goal}</p>
        </div>
      </div>

      <div>
        {saved && <p className={`mb-2 text-center text-xs font-medium leading-snug ${SOFT}`}>This replaces your saved career, {saved.name || 'Unnamed'}.</p>}
        <div className="flex gap-2.5">
          <button type="button" onClick={onBack} className={`${BUTTON} btn-secondary flex-1`}>Back</button>
          <button type="button" onClick={() => onStart(id)} className={`${BUTTON} btn-primary flex-[2]`}>Take It On</button>
        </div>
      </div>
    </section>
  );
}

function Achievements({ unlocked }) {
  return (
    <ul className="grid sm:grid-cols-2 gap-x-5 gap-y-4">
      {MASTER_ACHIEVEMENTS.map(a => {
        const got = unlocked.includes(a.id);
        return (
          <li key={a.id} className="flex items-start gap-3">
            <span aria-hidden="true" className="text-xl leading-tight">{got ? a.icon : '🔒'}</span>
            <span className="min-w-0">
              <span className={`block text-[13px] leading-tight font-black uppercase break-words ${got ? 'text-[#F5A524]' : SOFT}`}>{a.name}{got && <span className="sr-only">, unlocked</span>}</span>
              <span className={`block mt-1 text-xs leading-snug font-medium ${SOFT}`}>{a.desc}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function Records({ careers, whole, onOpen }) {
  if (!careers.length) return <p className={`text-sm font-medium ${SOFT}`}>No past careers yet. Finish one and it shows up here.</p>;
  return (
    <ul className="flex flex-col gap-1">
      {careers.map(c => {
        const opens = whole.has(`career:${c.id}`) || whole.has(`coach:${c.id}`);
        const Row = opens ? 'button' : 'div';
        const b = c.coaching;
        return (
          <li key={c.id}>
            <Row {...(opens ? { type: 'button', onClick: () => onOpen(c.id) } : {})}
                 className={`w-full text-left flex items-start gap-4 rounded-xl p-3 ${opens ? 'cursor-pointer hover:bg-white/[0.045] transition-colors' : ''}`}>
              <span className="w-12 h-12 shrink-0 flex items-center justify-center">
                {c.logo ? <TeamLogo teamId={c.logo} league={c.league || 'NHL'} isAHL={c.league === 'AHL'} size="small" /> : <span aria-hidden="true" className="text-2xl">🏒</span>}
              </span>
              <span className="min-w-0 flex-1 flex flex-col gap-1">
                <span className="flex flex-wrap sm:flex-nowrap items-start gap-x-2 gap-y-1.5">
                  <span className="text-base font-black uppercase leading-none break-words min-w-0 sm:pt-0.5">{c.name}</span>
                  {/* Together, so the score is the last one on the right even under a long name. */}
                  <span className="ml-auto shrink-0 flex items-center gap-2">
                    {c.isLegend && <span className={TAG_AMBER}>Legend</span>}
                    {c.careerScore !== undefined && <span className={`${TAG} text-white`}>Score {c.careerScore.toLocaleString()}</span>}
                  </span>
                </span>
                <span className={`text-xs font-semibold break-words ${SOFT}`}>{[c.pos, c.team].filter(Boolean).join(', ')}</span>
                {!c.coachOnly && (
                  <span className="text-xs font-extrabold text-[#9FB4FF]">
                    {[`${c.games} GP`, `${c.points} ${c.pos === 'G' ? 'SV%' : 'PTS'}`, plural(c.cups, 'Cup'), c.awards !== undefined && plural(c.awards, 'award'), formatMoney(c.earnings)].filter(Boolean).join(', ')}
                  </span>
                )}
                {b && (
                  <span className="text-xs font-extrabold text-[#9FB4FF] break-words">
                    {[`${c.coachOnly ? '' : 'Coach, '}${plural(b.seasons, 'season')}`, `${b.w}-${b.l}-${b.otl}`, b.titles && plural(b.titles, 'title'), b.awards && plural(b.awards, 'award'), b.tier].filter(Boolean).join(', ')}
                  </span>
                )}
                {c.built && <span className={`text-xs font-semibold break-words ${SOFT}`}>{c.built}</span>}
                {opens && <span className="text-xs font-extrabold text-white">See the career</span>}
              </span>
            </Row>
          </li>
        );
      })}
    </ul>
  );
}

export default function CreationScreen() {
  const { continueCareer, openPastCareer, handleStart, player, safeNationalities, savedCareer, setPlayer, startChallenge, startCoaching, unlockedAchievements } = useAppContext();
  // A career saved in this browser, if there is one to pick back up.
  const saved = savedCareer?.state?.player;

  const [splash] = useState(() => oneOf(SPLASH));
  const [role, setRole] = useState('player');
  const [coachType, setCoachType] = useState(COACH_TYPES[0].id);
  const [turned, setTurned] = useState(false);
  const [allNations, setAllNations] = useState(false);
  const [quick, setQuick] = useState(false);
  // Quick Start pressed: the two buttons give way to the six positions.
  const [quickPos, setQuickPos] = useState(false);
  const front = useRef(null);
  const back = useRef(null);
  // The Hall of Records turned over, and the bests on its back. They're read
  // when it's first turned, since that opens every career there is.
  const [showBests, setShowBests] = useState(false);
  const [bests, setBests] = useState(null);
  const hall = useRef(null);

  const [savedCareers] = useState(() => {
    try { return JSON.parse(localStorage.getItem('hockey_career_history') || '[]'); }
    catch { return []; }
  });
  const [challengesDone] = useState(() => Object.keys(doneChallenges()).length);
  // The careers kept whole, which can be opened. Ones from before 3.7 only
  // left their line in the list.
  const [whole, setWhole] = useState(() => new Set());
  useEffect(() => { storeKeys().then(k => setWhole(new Set(k))); }, []);

  const coaching = role === 'coach';
  const nations = safeNationalities || [];
  const spot = SPOTS.find(s => s.id === player.pos) || SPOTS[1];
  const goalie = spot.id === 'G';
  // The hand he picked, or the usual one for the position until he does.
  const hand = player.shoots || usualHand(spot.id);
  const nation = nations.find(n => n.id === player.nat);
  const home = homeOf(player.nat);
  const named = !!player.name.trim();

  // Seven nations cover most of hockey. The rest are a press away, and one
  // picked from them takes the last of the seven places, so it stays in sight.
  const main = nations.filter(n => n.tier === 1);
  const shown = allNations ? [...main, ...nations.filter(n => n.tier !== 1)]
    : nation && nation.tier !== 1 ? [...main.slice(0, -1), nation] : main;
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

  const turn = (over) => {
    setTurned(over);
    requestAnimationFrame(() => (over ? back : front).current?.focus({ preventScroll: true }));
  };

  const turnHall = async (over) => {
    setShowBests(over);
    requestAnimationFrame(() => hall.current?.querySelector('h2:not([inert] *)')?.focus({ preventScroll: true }));
    if (over && !bests) {
      const kept = savedCareers.filter(c => whole.has(`career:${c.id}`) || whole.has(`coach:${c.id}`));
      const opened = await Promise.all(kept.map(async c => ({ name: c.name, ...await openWhole(c.id) })));
      setBests(personalBests(opened));
    }
  };

  const start = () => {
    if (coaching) { startCoaching(coachType); return; }
    setPlayer(p => ({ ...p, shoots: hand }));
    handleStart();
  };

  // Everything picked at random but the position, if he picked one, and
  // straight into the career. handleStart
  // reads the player it was drawn with, so it waits for the picks to land.
  const quickStart = (picked) => {
    const nat = weightedPick(NATION_WEIGHTS);
    const { id: pos, num: number } = picked || oneOf(SPOTS);
    setPlayer(p => ({ ...p, nat, pos, number, shoots: undefined, startLeague: weightedPick(startsFor(nat)) }));
    if (coaching) startCoaching(oneOf(COACH_TYPES).id);
    else setQuick(true);
  };
  useEffect(() => { if (quick) handleStart(); }, [quick, handleStart]);

  const cards = [
    {
      id: 'new', name: 'New Career', said: coaching ? 'Coach' : 'Player',
      face: () => (
        <TwoSided turned={turned}
          front={(
            <section className={FACE}>
              <div className="text-center">
                <p className="text-[13px] sm:text-[15px] font-extrabold uppercase tracking-[0.1em] text-[#9FB4FF]">{splash}</p>
                <h1 ref={front} tabIndex={-1} className="creation-title mt-2 text-[44px] sm:text-[60px] font-black italic uppercase leading-[0.95] tracking-[-0.05em]">Blue Chip Prospect</h1>
              </div>

              {saved && (
                <div className="flex items-center gap-3.5" data-nosnippet>
                  <div className="flex-1 min-w-0">
                    <p className="text-[15px] font-black uppercase break-words">{saved.name || 'Unnamed'}</p>
                    <p className={`mt-0.5 text-[13px] font-medium leading-snug ${SOFT}`}>
                      Your saved career, {saved.coach ? `coach, OVR ${saved.coach.ovr}` : `${saved.pos}, age ${saved.age}`}. A new one replaces it.
                    </p>
                  </div>
                  <button type="button" onClick={continueCareer} className="h-11 px-[18px] rounded-[10px] bg-[#3F6CF5]/[0.22] hover:bg-[#3F6CF5]/[0.34] transition-colors text-[#C4D1FF] text-[13px] font-extrabold uppercase tracking-[0.04em] cursor-pointer">Continue</button>
                </div>
              )}

              <div role="group" aria-label="Player or coach" className="grid grid-cols-2 gap-2" data-nosnippet>
                {ROLES.map(({ id, name, line, Art }) => (
                  <button key={id} type="button" data-role={id} onClick={() => setRole(id)} aria-pressed={role === id} className={`${tile(role === id)} min-w-0 p-3 sm:p-3.5 text-left flex flex-col gap-1.5`}>
                    <Art />
                    <span className="text-xl font-black tracking-[-0.02em]">{name}</span>
                    <span className={`text-[13px] font-medium leading-[1.4] ${role === id ? 'text-[#D5DCEA]' : SOFT}`}>{line}</span>
                  </button>
                ))}
              </div>

              <input type="text" placeholder="Enter your name" aria-label="Your name" autoComplete="off" data-own-focus
                     value={player.name} onChange={(e) => setPlayer(p => ({ ...p, name: capitalizeName(e.target.value) }))}
                     className="block w-full max-w-[400px] mx-auto bg-transparent border-b-2 border-[#46536e] focus:border-white outline-none transition-colors pt-1 pb-2.5 text-center text-white placeholder:text-[#8c96a8] text-[23px] sm:text-[28px] font-black uppercase tracking-[-0.02em]" />

              <div className="flex items-center gap-2.5 min-h-[58px]" data-nosnippet>
                {named && quickPos && !coaching ? (
                  <div role="group" aria-label="Quick Start, pick a position" className="fade-up flex-1 min-w-0 flex gap-1 sm:gap-1.5">
                    <button type="button" autoFocus onClick={() => setQuickPos(false)} aria-label="Back" className={`h-11 w-8 sm:w-11 shrink-0 rounded-[10px] text-lg font-black cursor-pointer hover:text-white transition-colors ${SOFT}`}>←</button>
                    {[...SPOTS.map(s => ({ s, label: s.id, name: s.name })), { s: undefined, label: '🎲', name: 'Any position' }].map(({ s, label, name }) => (
                      <button key={label} type="button" onClick={() => quickStart(s)} aria-label={name} title={name} className={`${QUICK} h-11 flex-1 min-w-0 rounded-[10px] text-sm font-extrabold cursor-pointer`}>{label}</button>
                    ))}
                  </div>
                ) : named ? (
                  <>
                    <button type="button" onClick={() => (coaching ? quickStart() : setQuickPos(true))}
                            className={`${BUTTON} ${QUICK} flex-1 !text-xs sm:!text-sm`}><span aria-hidden="true">🎲 </span>Quick Start</button>
                    <button type="button" onClick={() => turn(true)} className={`${BUTTON} btn-primary flex-[2]`}>Turn It Over</button>
                  </>
                ) : <p className={`flex-1 text-center text-[15px] font-semibold ${SOFT}`}>Type a name to go on.</p>}
              </div>
            </section>
          )}
          back={(
            <section className={FACE} data-nosnippet>
              <div className="flex items-center gap-3 min-h-12">
                {!coaching && <span className="text-[40px] sm:text-[58px] font-black italic leading-[0.9] tracking-[-0.05em] pr-1.5 text-[#9FB4FF]">{spot.num}</span>}
                <div className="flex-1 min-w-0">
                  <h2 ref={back} tabIndex={-1} className="text-[21px] sm:text-[28px] font-black uppercase leading-[1.05] tracking-[-0.03em] [overflow-wrap:anywhere]">{player.name}</h2>
                  <p className={`mt-1 text-sm font-semibold ${SOFT}`}>
                    {coaching ? `${COACH_TYPES.find(t => t.id === coachType).name}, age 30` : `${spot.name}, ${goalie ? 'catches' : 'shoots'} ${hand === 'L' ? 'left' : 'right'}`}
                  </p>
                </div>
                {nation && <img src={nation.img} alt={nation.name} className="shrink-0 w-[42px] h-7 object-cover rounded" />}
              </div>

              {coaching ? (
                <div role="group" aria-label="What kind of coach" className="flex flex-col gap-1.5">
                  {COACH_TYPES.map(t => (
                    <button key={t.id} type="button" onClick={() => setCoachType(t.id)} aria-pressed={coachType === t.id} className={`${tile(coachType === t.id)} px-3.5 sm:px-4 py-2 sm:py-2.5 text-left`}>
                      <span className="block text-base font-extrabold">{t.name}</span>
                      <span className={`block mt-0.5 text-[13px] font-medium leading-snug ${coachType === t.id ? 'text-[#D5DCEA]' : SOFT}`}>{t.line}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="flex items-center justify-center gap-2 sm:gap-6">
                  <Ice pos={spot.id} hand={hand} onPick={s => setPlayer(p => ({ ...p, pos: s.id, number: s.num }))} />
                  <div className="flex-1 min-w-0 flex flex-col gap-2.5">
                    <p className={`hidden sm:block text-[13px] font-medium ${SOFT}`}>Most {spot.men} {goalie ? 'catch' : 'shoot'} {usualHand(spot.id) === 'L' ? 'left' : 'right'}.</p>
                    <div role="group" aria-label={goalie ? 'Catches' : 'Shoots'} className="grid gap-2">
                      {HANDS.map(([id, label]) => (
                        <button key={id} type="button" onClick={() => setPlayer(p => ({ ...p, shoots: id }))} aria-pressed={hand === id}
                                className={`${tile(hand === id)} h-[82px] sm:h-[54px] flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-3 text-base font-extrabold`}>
                          {/* Both drawings take the same room, so nothing moves between a skater and a goaltender. */}
                          <svg viewBox={goalie ? '0 0 48 47' : '0 0 48 32'} className="w-[42px] h-9" aria-hidden="true" style={FLIP[id]}>
                            {goalie ? GLOVE : <path d="M42 4 L16 26 L5 26" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />}
                          </svg>
                          <span>{label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <div role="group" aria-label="Country" className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                {shown.map(n => (
                  <button key={n.id} type="button" onClick={() => pickNation(n.id)} aria-pressed={player.nat === n.id} aria-label={n.name} title={n.name}
                          className={`${tile(player.nat === n.id)} h-[54px] sm:h-16 flex flex-col items-center justify-center gap-1.5 text-xs font-bold`}>
                    <img src={n.img} alt="" className="w-[30px] h-5 object-cover rounded-[3px]" />
                    <span>{n.id}</span>
                  </button>
                ))}
                <button type="button" onClick={() => setAllNations(v => !v)} aria-expanded={allNations} className="h-[54px] sm:h-16 rounded-xl text-xs font-bold text-[#9FB4FF] hover:text-white cursor-pointer">
                  {allNations ? 'Fewer' : `${nations.length - main.length} more`}
                </button>
              </div>

              {!coaching && (
                <div className="flex flex-col gap-2.5">
                  <h3 className="text-base font-extrabold text-center">Where You Play at 16</h3>
                  <div role="group" aria-label="League" className="grid grid-cols-5 gap-2">
                    {leagues.map(l => (
                      <button key={l.id} type="button" onClick={() => setPlayer(p => ({ ...p, startLeague: l.id }))} aria-pressed={player.startLeague === l.id}
                              className={`${tile(player.startLeague === l.id)} h-11 text-[13px] sm:text-sm leading-tight font-extrabold`}>{l.label}</button>
                    ))}
                  </div>
                  <p className={`text-[13px] font-medium text-center ${SOFT}`}>Most 16-year-olds from {nation?.sentenceName || 'here'} play in {leagueWithArticle(home)}.</p>
                </div>
              )}

              <div className="flex items-center gap-2.5 min-h-[58px]">
                <button type="button" onClick={() => turn(false)} className={`${BUTTON} btn-secondary flex-1`}>Back</button>
                <button type="button" onClick={start} className={`${BUTTON} btn-primary flex-[2]`}>{coaching ? 'See the Offers' : 'Lace Up the Skates'}</button>
              </div>
            </section>
          )} />
      )
    },
    {
      id: 'challenges', name: 'Challenges', said: `${challengesDone} of ${CHALLENGES.length}`,
      face: (bring) => <Challenges saved={saved} onBack={(e) => bring(0, e)} onStart={startChallenge} />
    },
    {
      id: 'achievements', name: 'Career Achievements', said: `${unlockedAchievements.length} of ${MASTER_ACHIEVEMENTS.length}`,
      face: (bring) => <ListCard title="Career Achievements" line={`${unlockedAchievements.length} of ${MASTER_ACHIEVEMENTS.length} unlocked`} buttons={<Home onClick={(e) => bring(0, e)} />}><Achievements unlocked={unlockedAchievements} /></ListCard>
    },
    {
      id: 'records', name: 'Hall of Records', said: plural(savedCareers.length, 'career'),
      face: (bring) => (
        <div ref={hall} className="h-full">
          <TwoSided turned={showBests}
            front={(
              <ListCard title="Hall of Records" line={`${plural(savedCareers.length, 'past career')} logged`}
                        buttons={!savedCareers.length ? <Home onClick={(e) => bring(0, e)} /> : (
                          <div className="flex gap-2.5">
                            <button type="button" onClick={(e) => bring(0, e)} className={`${BUTTON} btn-secondary flex-1`}>Back</button>
                            <button type="button" onClick={() => turnHall(true)} className={`${BUTTON} btn-primary flex-[2]`}>Personal Bests</button>
                          </div>
                        )}>
                <Records careers={savedCareers} whole={whole} onOpen={openPastCareer} />
              </ListCard>
            )}
            back={(
              <section className={FACE} data-nosnippet>
                <CardHead title="Personal Bests" line="Your best in the NHL, across every career" />
                {bests && <Bests bests={bests} />}
                <div className="flex gap-2.5">
                  <button type="button" onClick={() => turnHall(false)} className={`${BUTTON} btn-secondary flex-1`}>Back</button>
                  <Home onClick={(e) => bring(0, e)} className="flex-[2]" />
                </div>
              </section>
            )} />
        </div>
      )
    },
    { id: 'how', name: 'How to Play', said: '', face: (bring) => <HowToPlay onBack={(e) => bring(0, e)} /> }
  ];

  // `isolate` makes this screen its own layer, so the background layers below
  // (z -1) sit behind the cards but in front of the page's own black. They're
  // fixed, and as tall as the screen with Safari's address bar hidden (lvh), so
  // they cover the window and don't resize while the bar slides.
  return (
    <div className="min-h-svh flex items-center justify-center py-2 sm:py-6 text-white relative isolate">
      <div className="fixed inset-x-0 top-0 h-lvh pointer-events-none z-[-1] overflow-hidden"
           style={{
             background: `radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,0.4) 100%),
                          radial-gradient(ellipse 50% 90% at center top, rgba(63,108,245,0.10) 0%, transparent 60%),
                          radial-gradient(ellipse 80% 60% at center, rgb(14,22,44) 0%, rgb(7,10,20) 40%, #030303 100%)`
           }}>
        {/* Drifting ice: twelve specks, slow, each on its own time. */}
        {[...Array(12)].map((_, i) => (
          <span key={i} className="absolute rounded-full bg-white opacity-0"
                style={{
                  width: 1 + (i % 3), height: 1 + (i % 3), left: `${(i * 8.3) % 100}%`, bottom: -10,
                  boxShadow: '0 0 4px rgba(63,108,245,0.6)', animation: `creationDrift ${18 + (i % 6) * 3}s linear ${i * -2.5}s infinite`
                }} />
        ))}
      </div>

      <style>{`
        @keyframes creationTitleGlow {
          0%, 100% { text-shadow: 0 0 20px rgba(63,108,245,0.15), 0 0 40px rgba(63,108,245,0.08); }
          50%      { text-shadow: 0 0 25px rgba(63,108,245,0.35), 0 0 60px rgba(63,108,245,0.18); }
        }
        @keyframes creationDrift {
          0%   { transform: translateY(0) translateX(0); opacity: 0; }
          10%  { opacity: 0.6; }
          50%  { transform: translateY(-50vh) translateX(20px); opacity: 0.8; }
          90%  { opacity: 0.4; }
          100% { transform: translateY(-105vh) translateX(-15px); opacity: 0; }
        }
        @keyframes foilShimmer { from { background-position: 200% center; } to { background-position: -200% center; } }
        .creation-title { animation: creationTitleGlow 5s ease-in-out infinite; }
        .rookie-card { background: linear-gradient(135deg, #111722 0%, #080b11 100%); box-shadow: 0 20px 50px rgba(0,0,0,0.5), inset 0 0 0 2px rgba(63,108,245,0.22); }
        .rookie-card::before {
          content: ''; position: absolute; inset: 0; z-index: -1; pointer-events: none;
          /* Clear of the tile's corners, or a tall card shows a seam where it repeats. */
          background: linear-gradient(115deg, transparent 36%, rgba(63,108,245,0.05) 41%, rgba(255,255,255,0.12) 50%, rgba(63,108,245,0.05) 59%, transparent 64%);
          background-size: 200% auto; mix-blend-mode: color-dodge; animation: foilShimmer 8s linear infinite;
        }
        @media (prefers-reduced-motion: reduce) { .creation-title, .rookie-card::before { animation: none; } }
      `}</style>

      <div className="w-full max-w-xl"><CardPack cards={cards} /></div>
    </div>
  );
}
