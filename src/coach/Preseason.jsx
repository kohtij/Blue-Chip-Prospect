// THE PRESEASON, ONE CALL AT A TIME.
//
// Five calls: the owner's target, a perk, a summer camp, a system and the
// special teams. The steps across the top show all five and what each pick
// gives, and the screen shows one call's cards at a time, with Back and Next
// under them. A pick is saved with the season as it's made (season.picks), so a
// reload keeps it and the call he was on, and nothing is
// applied until he starts the season. The cards are what the checkers click
// (data-play) until the call has its pick; after that, Next or Start is.
import { getFullTeamName } from '../utils/appHelpers';
import { formatMoney, ordinal, withTeamArticle } from '../utils/format';
import { LEAGUE_CONFIG, getOpponentPool } from '../data/teams';
import { clubRecord } from '../utils/leagueState';
import { ATTRS, CAMP_CARDS, PERKS, SYSTEMS, boss } from './data';
import { applyEffects, attrsOf, newSeason, raiseAttrs, targetFor } from './engine';
import { PK_SETUPS, PP_SETUPS, specialTeams } from './extras';
import { boxes } from './boxes';
import { perkChips, systemChips, targetChips } from './labels';
import { PickCard, PickCards, PickPage } from './Cards';
import SpecialTeams from './SpecialTeams';
import trap from '../art/systems/trap.svg?raw';
import forecheck from '../art/systems/forecheck.svg?raw';
import rungun from '../art/systems/rungun.svg?raw';
import possession from '../art/systems/possession.svg?raw';
import counter from '../art/systems/counter.svg?raw';
import heavy from '../art/systems/heavy.svg?raw';
import activate from '../art/systems/activate.svg?raw';
import collapse from '../art/systems/collapse.svg?raw';
import fourlines from '../art/systems/fourlines.svg?raw';
import stars from '../art/systems/stars.svg?raw';
import { ground } from '../home/look';
import { say, titled } from '../home/words';
import { useSlide } from '../home/turn';
import { clubLook } from '../utils/clubLook';

// Each system on the ice, his club going left to right.
const DRAWN = { trap, forecheck, rungun, possession, counter, heavy, activate, collapse, fourlines, stars };

const byId = (list, id) => list.find(x => x.id === id);
// What each answer to the owner does: the bar, and the GM's help.
const TARGET = { accept: { owner: 0, help: 0 }, promise: { owner: 8, help: 0.015 }, patience: { owner: -8, help: 0 } };

/** Every pick applied in order, and the season under way. */
function startWith(coach, picks, state) {
  const s = coach.season;
  const t = TARGET[picks.target];
  let c = { ...coach, season: { ...s, expectation: picks.target, target: targetFor(s.projected, picks.target, s.goal?.size ?? s.size), help: (s.help || 0) + t.help } };
  c = applyEffects(c, { owner: t.owner });
  const perk = byId(PERKS, picks.perk);
  c = applyEffects({ ...c, season: { ...c.season, perk: perk.id } }, { room: perk.room, owner: perk.owner, press: perk.press });
  const camp = byId(CAMP_CARDS, picks.camp);
  c = { ...c, ...raiseAttrs(c, camp.boost), season: { ...c.season, camp: camp.id } };
  const sys = byId(SYSTEMS, picks.system);
  c = applyEffects(c, { room: sys.room });
  const clubs = getOpponentPool(s.league).map(x => ({ id: x.id, ...clubRecord(state, x.id, s.league) }));
  const special = { ...specialTeams({ pp: picks.pp, pk: picks.pk, ratings: s.ratings, staff: coach.staff, tac: attrsOf(c).tac }), ppId: picks.pp, pkId: picks.pk };
  return { ...c, phase: 'season', season: { ...c.season, system: sys.id, special, sim: newSeason({ clubs, team: s.team, league: s.league, games: LEAGUE_CONFIG[s.league]?.games || 60 }) } };
}

const STEPS = [
  ['target', "The Owner's Target", 'Target'],
  ['perk', 'Your Perk', 'Perk'],
  ['camp', 'Summer Camp', 'Camp'],
  ['system', 'Your System', 'System'],
  ['special', 'Special Teams', 'Special Teams']
];
// A call is made once it has its pick; special teams needs both of its two.
const made = (picks, k) => (k === 'special' ? !!(picks.pp && picks.pk) : !!picks[k]);

/** Who left over the summer. left is men ({ name, pos, age, ovr }), or their names in a season saved before 4.2. */
const Gone = ({ men, look }) => (
  <section className="mt-5 web:mt-7">
    <h2 className="head text-[19px] web:text-[24px] leading-[1.1]">Gone Since Last Season</h2>
    <ul className="list-none mt-2.5 web:mt-3 grid grid-cols-2 web:grid-cols-4 gap-1.5 web:gap-2">
      {[...men].sort((a, b) => (b.ovr || 0) - (a.ovr || 0)).map(m => (
        <li key={m.name || m} className="min-w-0 bg-white flex items-stretch">
          {m.ovr && <b className="wide w-[46px] web:w-[58px] shrink-0 flex items-center justify-center text-[19px] web:text-[24px]" style={ground(look)}>{m.ovr}</b>}
          <span className="min-w-0 px-2.5 py-2 web:px-3.5 web:py-2.5"><b className="block text-[15px] web:text-[17px] leading-[1.15] font-extrabold">{m.name || m}</b>{m.pos && <span className="block mt-0.5 text-[14px] web:text-[15px] leading-[1.2] font-medium">{m.pos}, {m.age}</span>}</span>
        </li>
      ))}
    </ul>
  </section>
);

export default function Preseason({ coach, state, save, bank = 0, onPay = () => ({}) }) {
  const s = coach.season;
  const picks = s.picks || {};
  const club = getFullTeamName(s.team, s.league);
  const look = clubLook(s.team, s.league);
  // The call on screen, saved with the season so a reload keeps it: the
  // first without a pick, or the last, until he moves.
  const open = STEPS.findIndex(([k]) => !made(picks, k));
  const step = s.call ?? (open === -1 ? STEPS.length - 1 : open);
  useSlide(step);
  const setStep = (i) => { save({ ...coach, season: { ...s, call: i } }); window.scrollTo(0, 0); };
  const setPick = (key, id) => save({ ...coach, season: { ...s, call: step, picks: { ...picks, [key]: id } } });
  // A paid option comes out of his own bank, a share of his salary, so it
  // costs about the same to him at every level. Too dear and it can't be picked.
  const costOf = (x) => (x?.paid ? Math.max(25000, Math.round((coach.job?.salary || 150000) * x.paid / 5000) * 5000) : 0);
  const spent = (except) => STEPS.reduce((t, [k]) => t + (k === except ? 0 : costOf(byId(k === 'perk' ? PERKS : CAMP_CARDS, picks[k]))), 0);
  const card = (key, id, cost = 0) => {
    const short = cost > 0 && bank - spent(key) < cost;
    return { picked: picks[key] === id, play: !picks[key] && !short, short, onPick: () => setPick(key, id) };
  };
  const paidTag = (cost) => ({ text: `You Pay ${formatMoney(cost)}`, kind: 'paid' });
  const bankLine = (cost, key) => (cost && bank - spent(key) < cost ? ` You have ${formatMoney(bank - spent(key))} to spend.` : '');
  const size = s.goal?.size ?? s.size;
  const promise = targetFor(s.projected, 'promise', size);
  const patience = targetFor(s.projected, 'patience', size);
  // A season saved before the camp existed gets the first three.
  const camps = [...(s.campChoices || CAMP_CARDS.slice(0, 3).map(c => c.id)), s.paidCamp].map(id => byId(CAMP_CARDS, id)).filter(Boolean);
  const ready = STEPS.every(([k]) => made(picks, k));
  // What each setup should give this roster, for its card.
  const stFor = (pp, pk) => specialTeams({ pp, pk, ratings: s.ratings, staff: coach.staff, tac: attrsOf(coach).tac });
  // What each pick came to, for its step.
  const camp = byId(CAMP_CARDS, picks.camp);
  const first = (chips) => { const b = boxes(chips)[0]; return b ? `${b.v} ${b.l.toLowerCase()}` : 'Picked'; };
  const gives = {
    target: () => ordinal({ promise, patience }[picks.target] ?? s.projected),
    perk: () => first(perkChips(byId(PERKS, picks.perk))),
    camp: () => { const a = ATTRS.filter(x => camp.boost[x.id]).sort((x, y) => camp.boost[y.id] - camp.boost[x.id])[0]; return `+${camp.boost[a.id]} ${a.short.toLowerCase()}`; },
    system: () => titled(byId(SYSTEMS, picks.system).name),
    special: () => 'Both picked'
  };
  const next = STEPS.findIndex(([k], i) => i > step && !made(picks, k));
  const [key, stepTitle] = STEPS[step];
  const last = step === STEPS.length - 1;
  const lines = {
    target: `${s.league === 'NCAA' ? 'The athletic director at' : 'The owner of'} ${withTeamArticle(club, s.league)} expects ${[8, 11, 18].includes(s.projected) ? 'an' : 'a'} ${ordinal(s.projected)}-place finish ${s.goal ? `in the ${s.goal.name}` : `out of ${s.size}`}.`,
    perk: 'Help for this season only.',
    camp: 'Where you spend the summer, and what it teaches you.',
    system: 'How the team plays, set to this roster.',
    special: 'One power play and one penalty kill. Each leans on a part of your roster.'
  };
  const missing = STEPS.find(([k]) => !made(picks, k));
  const systems = s.systemChoices.map(id => byId(SYSTEMS, id)).map(sys => ({ sys, ...systemChips(sys, s.ratings, coach.archetype) }));
  const best = Math.max(...systems.map(x => x.fit));
  const fitTag = (fit) => (fit === best && fit >= 0.005 ? { text: 'Best Fit', kind: 'good' } : fit >= 0.015 ? { text: 'Suits Your Roster', kind: 'good' } : fit < 0.005 ? { text: 'Poor Fit', kind: 'bad' } : { text: 'Workable', kind: 'quiet' });

  return (
    <PickPage look={look} team={s.team} league={s.league} title={titled(boss(stepTitle, s.league))} line={boss(lines[key], s.league)} after={step === 0 && s.left?.length > 0 && <Gone men={s.left} look={look} />}
              at={step} onStep={setStep} steps={STEPS.map(([k, , name], i) => ({ name, short: k === 'special' ? 'Units' : null, shortSub: k === 'system' && made(picks, k) ? 'Picked' : null, done: made(picks, k), sub: made(picks, k) ? say(gives[k]()) : i === step ? (k === 'special' ? 'Pick two' : 'Pick one') : i === (made(picks, key) ? next : step + 1) ? 'Next' : 'Later' }))}
              back={step > 0 ? () => setStep(step - 1) : null}
              next={last ? { ready, label: 'Start the Season', wait: missing && missing[0] !== key ? `${missing[2]} Still Needs a Pick` : null, onClick: () => save(startWith(coach, picks, state), spent() ? onPay(spent()) : {}) }
                : { ready: made(picks, key), label: `Next, ${{ perk: 'Your Perk', camp: 'the Camp', system: 'System', special: 'Special Teams' }[STEPS[step + 1][0]]}`, onClick: () => setStep(step + 1) }}>
      {key === 'special' ? <SpecialTeams us={look.bg} pp={PP_SETUPS.map(x => ({ ...x, pct: stFor(x.id, null).pp }))} pk={PK_SETUPS.map(x => ({ ...x, pct: stFor(null, x.id).pk }))} card={card} /> : (
        <PickCards>
          {key === 'target' && <>
            <PickCard tags={[{ text: 'Fair', kind: 'quiet' }]} title={`Accept ${ordinal(s.projected)}`} line="You'll be judged on what the roster should do." {...card('target', 'accept')} />
            {promise < s.projected && (
              <PickCard tags={[{ text: 'Risky', kind: 'bad' }]} title={`Promise ${ordinal(promise)}`} line={s.league === 'NCAA' ? 'You tell him this team is better than he thinks, and he helps you land a transfer.' : 'You tell him this team is better than he thinks, and the GM finds you a veteran.'}
                        outs={boxes(targetChips('promise', s.league))} {...card('target', 'promise')} />
            )}
            {patience > s.projected && (
              <PickCard tags={[{ text: 'Safe', kind: 'good' }]} title="Ask for Patience" line={`You tell him it's a longer job than he thinks. The target drops to ${ordinal(patience)}.`}
                        outs={boxes(targetChips('patience'))} {...card('target', 'patience')} />
            )}
          </>}
          {key === 'perk' && [...s.perkChoices, ...PERKS.filter(p => p.paid).map(p => p.id)].map(id => byId(PERKS, id)).map(p => {
            const cost = costOf(p), { label, perks } = perkChips(p);
            return <PickCard key={p.id} tags={[cost ? paidTag(cost) : { text: titled(boss(label)), kind: 'quiet' }]} title={p.name} line={`${p.line}${bankLine(cost, 'perk')}`} outs={boxes({ perks })} {...card('perk', p.id, cost)} />;
          })}
          {key === 'camp' && camps.map(c => {
            const cost = costOf(c), suits = c.boost[s.campSuits?.coach] || c.boost[s.campSuits?.player];
            return <PickCard key={c.id} tags={[cost ? paidTag(cost) : { text: c.rarity, kind: 'quiet' }, ...(suits && !cost ? [{ text: 'Suits You', kind: 'good' }] : [])]} title={c.name} line={`${c.line}${bankLine(cost, 'camp')}`}
                             outs={ATTRS.filter(a => c.boost[a.id]).map(a => ({ first: a.short, v: `+${c.boost[a.id]}`, bg: a.color }))} {...card('camp', c.id, cost)} />;
          })}
          {key === 'system' && systems.map(({ sys, fit, note, ...chips }) => <PickCard key={sys.id} art={DRAWN[sys.id]} us={look.bg} tags={[fitTag(fit)]} title={sys.name} line={note ? `${sys.line} ${note}` : sys.line} outs={boxes(chips)} {...card('system', sys.id)} />)}
        </PickCards>
      )}
    </PickPage>
  );
}
