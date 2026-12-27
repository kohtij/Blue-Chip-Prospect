// The four pages behind the first screen: Challenges, Achievements, the Hall
// of Records and How to Play.
import { useEffect, useState } from 'react';
import { useAppContext } from '../AppContext';
import { ChallengeIcon } from '../home/Bits';
import { Arrow, Band, Crest, Go, Page, Press, Tick, Title } from '../home/kit';
import { BLUE, RATINGS } from '../home/look';
import { MASTER_ACHIEVEMENTS, getFullTeamName } from '../utils/appHelpers';
import { CHALLENGES, doneChallenges } from '../utils/challenges';
import { clubLook } from '../utils/clubLook';
import { formatMoney } from '../utils/format';
import { personalBests } from '../utils/personalBests';
import { keys as storeKeys, openWhole } from '../utils/store';

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const Back = ({ onClick, className = '', children = 'Back to Your Career' }) => <Press onClick={onClick} className={`!min-h-[60px] web:!min-h-[76px] !px-7 ${className}`}>{children}</Press>;

// The coach's five, as ATTRS in coach/data.js has them, which isn't loaded this early.
const COACH_RATINGS = ['Tactics', 'Motivation', 'Development', 'Game Mgmt', 'Scouting'];

/** THE TEN CHALLENGES. Pick one and the rest of the page is that one: who you'd be and what he has to do. */
export function Challenges({ saved, onBack }) {
  const { startChallenge } = useAppContext();
  const [done] = useState(doneChallenges);
  const [id, setId] = useState(() => (CHALLENGES.find(c => !done[c.id]) || CHALLENGES[0]).id);
  const c = CHALLENGES.find(x => x.id === id);
  const look = clubLook(c.team, c.league);
  return (
    <Page alone data-nosnippet>
      <div className="web:flex web:max-w-[1280px] web:mx-auto web:w-full web:flex-1">
        <section className="bleed-left web:w-[520px] web:shrink-0 px-4 py-5 web:px-10 web:py-11 text-white" style={{ '--ground': BLUE.bg, background: BLUE.bg }}>
          <Title size={62}>Challenges</Title>
          <p className="mt-2 web:mt-3 text-[16px] web:text-[20px] font-medium">A fixed start and one goal. {Object.keys(done).length} of {CHALLENGES.length} done.</p>
          <div role="group" aria-label="Challenges" className="mt-4 web:mt-7 grid grid-cols-2 gap-1.5">
            {CHALLENGES.map(x => (
              <button key={x.id} type="button" onClick={() => setId(x.id)} aria-pressed={x.id === id}
                      className="press min-h-[52px] web:min-h-16 px-3 web:px-3.5 flex items-center gap-2.5 web:gap-[13px] text-[15px] web:text-[17px] leading-[1.1] font-bold">
                <ChallengeIcon d={x.icon} className="w-[22px] h-[22px] web:w-[30px] web:h-[30px]" /><span className="flex-1 text-balance">{x.name.replace("'", '’')}</span>
                {done[x.id] && <span className="bg-good text-white p-1"><Tick className="w-4 h-4" /><span className="sr-only">Done</span></span>}
              </button>
            ))}
          </div>
        </section>
        <section className="flex-1 min-w-0 flex flex-col">
          <div className="bleed-right px-4 py-4 web:px-10 web:py-7 flex items-center gap-4 web:gap-7" style={{ '--ground': look.bg, background: look.bg, color: look.fg }}>
            <Crest key={c.team} team={c.team} league={c.league} on={look} className="w-[72px] h-[72px] web:w-[150px] web:h-[134px]" />
            <div className="min-w-0">
              <Title as="h2" size={52} className="!text-[28px] web:!text-[52px]">{c.name.replace("'", '’')}</Title>
              <p className="mt-1.5 web:mt-3 text-[15px] web:text-[20px] leading-[1.3] font-bold">{getFullTeamName(c.team, c.league)}{['NHL', 'DENU18'].includes(c.league) ? '' : `, ${c.league}`}<br />{c.who}</p>
            </div>
          </div>
          <div className="px-4 py-4 web:px-10 web:pt-[26px] web:pb-11 flex-1 flex flex-col">
            <div className="flex justify-between">
              <div className="text-center"><b className="wide block text-[28px] web:text-[42px] leading-none py-[3px]">{c.ovr}</b><span className="label block mt-[3px] text-[13px] web:text-[16px]">Overall</span></div>
              {RATINGS.map((r, i) => (
                <div key={r.key} className="text-center min-w-[48px] web:min-w-[74px]">
                  <b className="wide block text-white text-[24px] web:text-[36px] leading-none py-[5px] web:py-1.5" style={{ background: r.hue }}>{c.ratings[i]}</b>
                  <span className="label block mt-[3px] text-[13px] web:text-[16px]">{c.coach ? <><span className="web:hidden">{['TAC', 'MOT', 'DEV', 'GAME', 'SCO'][i]}</span><span className="max-web:hidden">{COACH_RATINGS[i]}</span></> : r.key === 'hockeyIQ' ? 'IQ' : r.name(c.pos === 'G')}</span>
                </div>
              ))}
            </div>
            <p className="mt-4 web:mt-6 min-h-[70px] web:min-h-[58px] text-[16px] web:text-[20px] leading-[1.42] font-medium">{c.story}</p>
            <div className="mt-3 web:mt-5 bg-white px-4 py-3 web:px-6 web:pt-5 web:pb-[22px]">
              <p className="flex justify-between gap-3 text-[15px] web:text-[18px] font-bold">Your Goal{done[c.id] && <span className="text-good text-right break-words min-w-0">Done by {done[c.id]}</span>}</p>
              <p className="head mt-1 min-h-[46px] web:min-h-[62px] text-[20px] web:text-[28px] leading-[1.12]">{c.goal}</p>
            </div>
            <div className="mt-auto pt-4 web:pt-8">
              {saved && <p className="mb-3 text-[15px] web:text-[16px] font-medium">This replaces your saved career, {saved.name || 'Unnamed'}.</p>}
              <div className="flex gap-2">
                <Press onClick={onBack} className="!px-5 web:!px-8 shrink-0">Back</Press>
                <Go onClick={() => startChallenge(id)}>Take It On</Go>
              </div>
            </div>
          </div>
        </section>
      </div>
    </Page>
  );
}

export function Achievements({ unlocked, onBack }) {
  const all = [...MASTER_ACHIEVEMENTS].sort((a, b) => unlocked.includes(b.id) - unlocked.includes(a.id));
  const got = all.filter(a => unlocked.includes(a.id)).length;
  return (
    <Page alone data-nosnippet>
      <Band look={BLUE} inner="py-5 web:py-10 web:flex web:items-end web:justify-between web:gap-16">
        <div className="flex-1 min-w-0">
          <Title size={66}>Achievements</Title>
          <p className="mt-2 web:mt-3 text-[16px] web:text-[20px] font-medium">{got} of {all.length}, across every career you play.</p>
          <div aria-hidden="true" className="mt-4 h-3.5 web:h-[22px]" style={{ background: `linear-gradient(90deg, #FFC61A ${(got / all.length) * 100}%, #0E318F 0)` }} />
        </div>
        <Back onClick={onBack} className="max-web:hidden" />
      </Band>
      <Band inner="py-4 web:py-7">
        <Back onClick={onBack} className="web:hidden w-full mb-4" />
        <ul className="grid web:grid-cols-4 gap-1 web:gap-2 list-none p-0">
          {all.map(a => {
            const on = unlocked.includes(a.id);
            return (
              <li key={a.id} className={`flex gap-3 px-3.5 py-3 web:p-[18px] web:min-h-[98px] ${on ? 'bg-white' : 'bg-[#D3DDE7]'}`}>
                <span aria-hidden="true" className={`w-6 h-6 shrink-0 flex items-center justify-center ${on ? 'bg-good text-white' : 'bg-[#AFBFCD]'}`}>{on && <Tick className="w-4 h-4" />}</span>
                <span className="min-w-0">
                  <b className={`head block text-[17px] web:text-[19px] leading-[1.15] ${on ? '' : 'text-[#46505C]'}`}>{a.name}{on && <span className="sr-only">, unlocked</span>}</b>
                  <span className={`block mt-1 text-[15px] leading-[1.35] font-medium ${on ? '' : 'text-[#46505C]'}`}>{a.desc}</span>
                </span>
              </li>
            );
          })}
        </ul>
        <Back onClick={onBack} className="web:hidden w-full mt-4" />
      </Band>
    </Page>
  );
}

// PERSONAL BESTS, in the order utils/personalBests gives them.
const BESTS = {
  seasonPoints: 'Most Points in a Season', seasonGoals: 'Most Goals in a Season',
  cups: 'Most Stanley Cups', oneClub: 'Most Seasons at One Club',
  points: 'Most Career Points', games: 'Most Career Games',
  savePct: 'Best Save Percentage', coachWins: 'Most Wins in a Season as a Coach'
};
const seasonOf = (y) => `${y}-${String((Number(y) + 1) % 100).padStart(2, '0')}`;
const TILES = ['bg-white', 'bg-navy text-white', 'bg-pale', 'bg-white', 'bg-navy text-white', 'bg-white', 'bg-white', 'bg-navy text-white'];

export function HallOfRecords({ onBack }) {
  const { openPastCareer } = useAppContext();
  const [bests, setBests] = useState(null);
  const [showBests, setShowBests] = useState(false);
  const [careers] = useState(() => {
    try { return JSON.parse(localStorage.getItem('hockey_career_history') || '[]'); }
    catch { return []; }
  });
  // The careers kept whole, which can be opened. Ones from before 3.7 only
  // left their line in the list.
  const [whole, setWhole] = useState(() => new Set());
  useEffect(() => { storeKeys().then(k => setWhole(new Set(k))); }, []);
  const opens = (c) => whole.has(`career:${c.id}`) || whole.has(`coach:${c.id}`);

  // Read when the tab is first opened, since that opens every career there is.
  const turn = async (over) => {
    setShowBests(over);
    if (!over || bests) return;
    setBests(personalBests(await Promise.all(careers.filter(opens).map(async c => ({ name: c.name, ...await openWhole(c.id) })))));
  };
  const line = (c) => {
    const b = c.coaching;
    return [
      !c.coachOnly && [`${(c.games || 0).toLocaleString('en-US')} games`, `${c.points}${c.pos === 'G' ? '' : ' points'}`, c.cups ? plural(c.cups, 'Cup') : 'no Cups', !!c.awards && plural(c.awards, 'trophy', 'trophies'), formatMoney(c.earnings)].filter(Boolean).join(', '),
      b && [`${c.coachOnly ? '' : 'Coach, '}${plural(b.seasons, 'season')}`, `${b.w}-${b.l}-${b.otl}`, b.titles && plural(b.titles, 'title'), b.awards && plural(b.awards, 'award'), b.tier].filter(Boolean).join(', ')
    ].filter(Boolean);
  };
  return (
    <Page alone data-nosnippet>
      <Band look={BLUE} inner="py-5 web:py-10 web:flex web:items-end web:justify-between web:gap-10">
        <div><Title size={66}>Hall of Records</Title><p className="mt-2 web:mt-3 text-[16px] web:text-[20px] font-medium">Every career you finish is kept here.</p></div>
        <div role="group" aria-label="What to see" className="max-web:mt-4 flex gap-1.5 web:w-[560px] shrink-0">
          {[[false, 'Past Careers'], [true, 'Personal Bests']].map(([v, name]) => (
            <button key={name} type="button" aria-pressed={showBests === v} onClick={() => turn(v)} className="press head flex-1 min-h-14 web:min-h-[72px] px-2 !text-center text-[16px] web:text-[22px] whitespace-nowrap">{name}</button>
          ))}
        </div>
      </Band>
      <Band inner="py-4 web:pt-7 web:pb-8">
        <div className="web:min-h-[440px]">
          {showBests ? (
            <ul className="grid grid-cols-2 web:grid-cols-4 gap-1.5 web:gap-2 list-none p-0">
              {(bests || []).map((b, i) => (
                <li key={b.id} className={`p-4 web:px-6 web:pt-6 web:pb-[26px] web:min-h-[200px] ${TILES[i]}`}>
                  <b className="wide block text-[40px] web:text-[72px] leading-[.9]">{!b.value ? '0' : b.id === 'savePct' ? b.value.toFixed(3).replace(/^0/, '') : b.value.toLocaleString('en-US')}</b>
                  <span className="head block mt-3 web:mt-[18px] text-[16px] web:text-[19px] leading-[1.12]">{BESTS[b.id]}</span>
                  <span className="block mt-[5px] text-[14px] web:text-[16px] leading-[1.3] font-medium break-words">{b.value ? [b.name, b.year && seasonOf(b.year), b.team && getFullTeamName(b.team, 'NHL')].filter(Boolean).join(', ') : 'Nobody yet'}</span>
                </li>
              ))}
            </ul>
          ) : !careers.length ? <p className="text-[17px] web:text-[20px] font-medium">No past careers yet. Finish one and it shows up here.</p> : (
            <ul className="flex flex-col gap-1.5 list-none p-0">
              {careers.map(c => {
                const open = opens(c);
                const Row = open ? 'button' : 'div';
                return (
                  <li key={c.id}>
                    <Row {...(open ? { type: 'button', onClick: () => openPastCareer(c.id) } : {})}
                         className={`w-full text-left flex items-center gap-3 web:gap-6 px-3.5 py-3 web:px-6 web:py-4 web:min-h-[104px] ${open ? 'press' : 'bg-white'}`}>
                      <span className="w-12 h-12 web:w-[84px] web:h-[72px] shrink-0 flex items-center justify-center">{c.logo && <Crest team={c.logo} league={c.league || 'NHL'} on={open ? 'dark' : 'light'} className="w-full h-full" />}</span>
                      <span className="flex-1 min-w-0">
                        <b className="head block text-[18px] web:text-[24px] leading-[1.1] break-words">{c.name}</b>
                        <span className="block mt-1 text-[14px] web:text-[17px] leading-[1.3] font-bold">{[c.pos, c.team].filter(Boolean).join(', ')}{c.isLegend ? ', Legend' : ''}</span>
                        {[...line(c), c.built].filter(Boolean).map(l => <span key={l} className="block mt-0.5 text-[14px] web:text-[17px] leading-[1.35] font-medium">{l}</span>)}
                      </span>
                      {c.careerScore !== undefined && <span className="text-right shrink-0"><b className="wide block text-[24px] web:text-[40px] leading-[.9]">{c.careerScore.toLocaleString('en-US')}</b><span className="label text-[13px] web:text-[15px]">Score</span></span>}
                      {open && <Arrow className="max-web:w-5 max-web:h-5" />}
                    </Row>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <Back onClick={onBack} className="w-full mt-4" />
      </Band>
    </Page>
  );
}

// HOW TO PLAY, in five steps.
const STEPS = [
  { name: 'Make Your Player', line: 'Pick a position, a hand, a country and a league. You start at 16, in junior.', icon: 'M11 9A5 5 0 1 0 21 9A5 5 0 1 0 11 9 M6 28C6 21 10 18 16 18C22 18 26 21 26 28' },
  { name: 'Train', line: 'Before every season you pick one of three training cards. Over the years they decide what kind of player you are.', icon: 'M4 16H28 M8 10V22 M12 7V25 M20 7V25 M24 10V22' },
  { name: 'Make the Calls', line: 'Each choice shows what you can gain and lose. The ones marked Risky can go either way.', icon: 'M3 5H29V14H3Z M8 9.5L10.2 11.7L14 7.6 M18.5 9.5H24.5 M3 18H29V27H3Z M8 22.5H24' },
  { name: 'Win the Big Moments', line: 'Some games come down to one play, and you play it yourself. Every one starts by telling you how.', icon: 'M3 28V5H29V28 M10.5 21V24.5A5.5 2.3 0 0 0 21.5 24.5V21 M10.5 21A5.5 2.3 0 1 0 21.5 21A5.5 2.3 0 1 0 10.5 21' },
  { name: 'Choose Your Ending', line: 'Chase the Cup, change clubs or stay put. Retire when you’ve had enough, then coach if you like.', icon: 'M9 5H23V13C23 18 20 21 16 21C12 21 9 18 9 13Z M9 8H4C4 13 6 15 9 15 M23 8H28C28 13 26 15 23 15 M16 21V26 M10 28H22' }
];
const COLUMNS = ['bg-white', 'bg-navy text-white', 'bg-pale', 'bg-white', 'bg-navy text-white'];

export function HowToPlay({ onBack }) {
  return (
    <Page alone data-nosnippet>
      <Band look={BLUE} inner="py-5 web:pt-10 web:pb-9 web:flex web:items-end web:justify-between web:gap-8">
        <div><Title size={76}>How to Play</Title><p className="mt-2 web:mt-3 text-[16px] web:text-[22px] font-medium">One career, from junior to retirement.</p></div>
        <Go onClick={onBack} className="max-web:hidden web:!w-[540px]">Lace Up the Skates</Go>
      </Band>
      <ol className="web:flex web:max-w-[1280px] web:mx-auto web:w-full web:flex-1 list-none p-0">
        {STEPS.map((s, i) => (
          <li key={s.name} className={`flex-1 max-web:flex max-web:gap-4 px-4 py-4 web:px-6 web:py-8 ${COLUMNS[i]} ${i === 0 ? 'web:bleed-left web:!pl-10' : i === STEPS.length - 1 ? 'web:bleed-right web:!pr-10' : ''}`} style={{ '--ground': i ? '#0E318F' : '#fff' }}>
            <svg viewBox="0 0 32 32" aria-hidden="true" className="w-12 h-12 web:w-[92px] web:h-[92px] shrink-0"><path d={s.icon} fill="none" stroke="currentColor" strokeWidth="2.6" /></svg>
            <div>
              <h2 className="wide text-[19px] web:text-[27px] leading-[1.05] web:mt-9">{i + 1}. {s.name}</h2>
              <p className="mt-1 web:mt-3 text-[16px] web:text-[18px] leading-[1.45] font-medium">{s.line}</p>
            </div>
          </li>
        ))}
      </ol>
      <Band inner="py-4 web:hidden"><Go onClick={onBack}>Lace Up the Skates</Go></Band>
    </Page>
  );
}
