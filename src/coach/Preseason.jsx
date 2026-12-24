// THE PRESEASON, ONE CALL AT A TIME.
//
// Five calls: the owner's target, a perk, a summer camp, a system and the
// special teams. A tracker across the top shows all five and what each pick gives, and the
// screen shows one call's three cards at a time, with Back and Next under
// them. A pick is saved with the season as it's made (season.picks), so a
// reload keeps it and the call he was on, and nothing is
// applied until he starts the season. The cards are what the checkers click
// (data-play) until the call has its pick; after that, Next or Start is.
import { getFullTeamName } from '../utils/appHelpers';
import { formatMoney, ordinal, withTeamArticle } from '../utils/format';
import { TITLE_MD, kickerClass, pillInk } from '../utils/ui';
import { LEAGUE_CONFIG, getOpponentPool } from '../data/teams';
import { clubRecord } from '../utils/leagueState';
import { ARCHETYPES, ATTRS, CAMP_CARDS, PERKS, SYSTEMS, boss } from './data';
import { applyEffects, attrsOf, newSeason, raiseAttrs, targetFor } from './engine';
import { PK_SETUPS, PP_SETUPS, specialTeams } from './extras';
import { perkChips, systemChips, targetChips, tileEffects } from './labels';
import { PickCard, PickGrid } from './Cards';

const byId = (list, id) => list.find(x => x.id === id);
const RARITY_TONE = { Common: 'green', Rare: 'blue', Epic: 'amber', Paid: 'paid' };
// What each answer to the owner does: the bar, and the GM's help.
const TARGET = { accept: { owner: 0, help: 0 }, promise: { owner: 8, help: 0.015 }, patience: { owner: -8, help: 0 } };

/** Every pick applied in order, and the season under way. */
function startWith(coach, picks, state) {
  const s = coach.season;
  const t = TARGET[picks.target];
  let c = { ...coach, season: { ...s, expectation: picks.target, target: targetFor(s.projected, picks.target, s.size), help: (s.help || 0) + t.help } };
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
  ['perk', 'A Perk', 'Perk'],
  ['camp', 'Summer Camp', 'Camp'],
  ['system', 'Your System', 'System'],
  ['special', 'Special Teams', 'Special teams']
];
const GOOD = '#22E748';
const BAD = '#f87171';
// A call is made once it has its pick; special teams needs both of its two.
const made = (picks, k) => (k === 'special' ? !!(picks.pp && picks.pk) : !!picks[k]);

// A line on a tile. In rem, because index.css lifts every 10px class to 11.
const EFFECT = 'text-[0.625rem] leading-[15px] tracking-[-0.02em] @[440px]:text-xs @[580px]:text-[15px] @[580px]:leading-5 @[580px]:tracking-normal font-extrabold whitespace-nowrap';
/** A word with a short form for narrow tiles. */
const Fit = ({ narrow, wide }) => <><span className="@[580px]:hidden">{narrow}</span><span className="hidden @[580px]:inline">{wide}</span></>;

export default function Preseason({ coach, state, save, yearLabel, bank = 0, onPay = () => ({}) }) {
  const s = coach.season;
  const picks = s.picks || {};
  const club = getFullTeamName(s.team, s.league);
  // The call on screen, saved with the season so a reload keeps it: the
  // first without a pick, or the last, until he moves.
  const open = STEPS.findIndex(([k]) => !made(picks, k));
  const step = s.call ?? (open === -1 ? STEPS.length - 1 : open);
  const setStep = (i) => save({ ...coach, season: { ...s, call: i } });
  const setPick = (key, id) => save({ ...coach, season: { ...s, picks: { ...picks, [key]: id } } });
  // A card: lit when picked, stepped back when another one is.
  // A paid option comes out of his own bank, a share of his salary, so it
  // costs about the same to him at every level. Too dear and it can't be picked.
  const costOf = (x) => (x?.paid ? Math.max(25000, Math.round((coach.job?.salary || 150000) * x.paid / 5000) * 5000) : 0);
  const spent = (except) => STEPS.reduce((t, [k]) => t + (k === except ? 0 : costOf(byId(k === 'perk' ? PERKS : CAMP_CARDS, picks[k]))), 0);
  const card = (key, id, cost = 0) => {
    const short = cost > 0 && bank - spent(key) < cost;
    return {
      selected: picks[key] === id,
      dim: (!!picks[key] && picks[key] !== id) || short,
      play: !picks[key] && !short,
      onPick: short ? () => {} : () => setPick(key, id)
    };
  };
  const paidLabel = (cost) => `Paid · ${formatMoney(cost)}`;
  const bankLine = (cost, key) => (cost && bank - spent(key) < cost ? ` You have ${formatMoney(bank - spent(key))} to spend.` : '');
  const promise = targetFor(s.projected, 'promise', s.size);
  const patience = targetFor(s.projected, 'patience', s.size);
  // A season saved before the camp existed gets the first three.
  const camps = (s.campChoices || CAMP_CARDS.slice(0, 3).map(c => c.id)).map(id => byId(CAMP_CARDS, id)).filter(Boolean);
  const count = STEPS.filter(([k]) => made(picks, k)).length;
  const ready = count === STEPS.length;
  // What each setup should give this roster, for its card.
  const stFor = (pp, pk) => specialTeams({ pp, pk, ratings: s.ratings, staff: coach.staff, tac: attrsOf(coach).tac });
  // What each pick gives, as [number, unit, colour], two at most and never its
  // name, so every tile keeps one size and the titles line up.
  const effects = (chips) => tileEffects(chips).map(([n, unit, flaw]) => [n, boss(unit, s.league), flaw ? BAD : GOOD]);
  const special = made(picks, 'special') && stFor(picks.pp, picks.pk);
  const camp = byId(CAMP_CARDS, picks.camp);
  const trust = TARGET[picks.target]?.owner;
  const gives = {
    target: () => [[ordinal({ promise, patience }[picks.target] ?? s.projected), ''], trust ? [trust > 0 ? `+${trust}` : `${trust}`, boss('OWNER', s.league), trust > 0 ? GOOD : BAD] : ['', `of ${s.size}`]],
    perk: () => effects(perkChips(byId(PERKS, picks.perk))),
    camp: () => ATTRS.filter(a => camp.boost[a.id]).sort((a, b) => camp.boost[b.id] - camp.boost[a.id]).slice(0, 2).map(a => [`+${camp.boost[a.id]}`, a.code, pillInk(a.color)]),
    system: () => {
      const e = effects(systemChips(byId(SYSTEMS, picks.system), s.ratings, coach.archetype));
      return e.length ? e : [['0', 'TEAM']]; // a system that does nothing for this roster either way
    },
    special: () => [[`${special.pp}%`, 'PP', special.pp >= 20 ? GOOD : BAD], [`${special.pk}%`, 'PK', special.pk >= 80 ? GOOD : BAD]]
  };
  // Which of the free ones follows from who he is, said on its card.
  const kind = byId(ARCHETYPES, coach.archetype)?.name;
  const suits = (c) => (c.boost[s.campSuits?.coach] ? ` · Suits a ${kind}` : c.boost[s.campSuits?.player] ? ' · Suits the player you were' : '');
  const [key, stepTitle] = STEPS[step];
  const title = boss(stepTitle, s.league);
  const last = step === STEPS.length - 1;
  const lines = {
    target: `${s.league === 'NCAA' ? 'The athletic director at' : 'The owner of'} ${withTeamArticle(club, s.league)} expects a ${ordinal(s.projected)}-place finish out of ${s.size}.`,
    perk: 'Help for this season only.',
    camp: 'Where you spend the summer, and what it teaches you.',
    system: 'How the team plays, set to this roster.',
    special: 'One power play and one penalty kill. Each leans on a part of your roster.'
  };
  const missing = STEPS.find(([k]) => !made(picks, k));

  return (
    <section className="game-panel px-3 py-5 sm:p-8 flex flex-col gap-6 sm:gap-8">
      <div>
        <span className={kickerClass('neutral')}>{yearLabel(s.year)} · {club}</span>
        <h2 className={`${TITLE_MD} mt-1`}>Preseason</h2>
        {!!s.left?.length && <p className="text-sm text-[#8c96a8] mt-2">Gone since last season: {s.left.join(', ')}.</p>}
      </div>

      {/* The five calls, and what each pick gives. Any of them opens with a tap.
          Where the tiles are narrow, a phone, the longest words are shortened
          and the text is small, so a number and its unit share one line. */}
      <div className="@container">
        <ol className="grid grid-cols-5 gap-1 @[440px]:gap-1.5 @[580px]:gap-2">
          {STEPS.map(([k, , short], i) => {
            const now = i === step;
            const done = made(picks, k);
            return (
              <li key={k} className="flex">
                <button type="button" onClick={() => setStep(i)} aria-current={now ? 'step' : undefined}
                        className={`flex-1 min-w-0 min-h-[70px] @[580px]:min-h-[92px] rounded-xl pt-2.5 @[580px]:pt-3.5 pb-2 flex flex-col items-center text-center cursor-pointer transition-colors ${now ? 'bg-[#3F6CF5]/[0.28]' : 'bg-[#0a0d12]'}`}>
                  <span className={`mb-1 @[580px]:mb-1.5 text-[11px] @max-[280px]:tracking-tighter @[580px]:text-xs leading-4 font-extrabold uppercase whitespace-nowrap ${now ? 'text-white' : done ? 'text-[#c3cbdb]' : 'text-[#8c96a8]'}`}>
                    {k === 'special' ? <Fit narrow="PP & PK" wide={short} /> : short}
                  </span>
                  {done
                    ? gives[k]().map(([n, unit, color], j) => (
                      <span key={j} className={`${EFFECT} ${color ? '' : n ? 'text-white' : 'text-[#c3cbdb]'}`} style={color && { color }}>
                        {n} {unit === 'OWNER' ? <Fit narrow="OWN" wide={unit} /> : unit}
                      </span>
                    ))
                    : <span className={`${EFFECT} ${now ? 'text-white' : 'text-[#8c96a8]'}`}>{now ? 'Pick one' : 'To come'}</span>}
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="flex flex-col gap-1 sm:items-center sm:text-center">
        <h3 className="text-xl sm:text-2xl font-black text-white sports-font uppercase tracking-tight leading-tight">{title}</h3>
        <p className="text-sm sm:text-base text-slate-400">{lines[key]}</p>
      </div>

      {/* One option per row, a wide card on the web. */}
      <PickGrid cols="" gap="gap-3">
        {key === 'target' && <>
          <PickCard wide label="Fair" tone="green" title={`Accept ${ordinal(s.projected)}`} flavor="A fair target. You'll be judged on what the roster should do." {...card('target', 'accept')} />
          {promise < s.projected && (
            <PickCard wide label="Risky" tone="amber" title={`Promise ${ordinal(promise)}`} flavor={s.league === 'NCAA' ? 'You tell him this team is better than he thinks, and he helps you land a transfer.' : 'You tell him this team is better than he thinks, and the GM finds you a veteran.'}
                      {...targetChips('promise', s.projected - promise, s.league)} {...card('target', 'promise')} />
          )}
          {patience > s.projected && (
            <PickCard wide label="Safe" tone="blue" title="Ask for Patience" flavor="You tell him it's a longer job than he thinks."
                      {...targetChips('patience', patience - s.projected)} {...card('target', 'patience')} />
          )}
        </>}
        {key === 'perk' && [...s.perkChoices, ...PERKS.filter(p => p.paid).map(p => p.id)].map(id => byId(PERKS, id)).map(p => {
          const { label, tone, perks } = perkChips(p);
          const cost = costOf(p);
          return <PickCard wide key={p.id} label={cost ? paidLabel(cost) : label} tone={cost ? 'paid' : tone} title={p.name} flavor={`${p.line}${bankLine(cost, 'perk')}`} perks={perks} {...card('perk', p.id, cost)} />;
        })}
        {key === 'camp' && [...camps, ...(s.paidCamp ? [byId(CAMP_CARDS, s.paidCamp)] : [])].filter(Boolean).map(c => (
          <PickCard wide key={c.id} label={c.paid ? paidLabel(costOf(c)) : `${c.rarity}${suits(c)}`} tone={RARITY_TONE[c.rarity]} title={c.name} flavor={`${c.line}${bankLine(costOf(c), 'camp')}`}
                    pills={ATTRS.filter(a => c.boost[a.id]).map(a => ({ text: `+${c.boost[a.id]} ${a.code}`, color: a.color }))}
                    {...card('camp', c.id, costOf(c))} />
        ))}
        {key === 'system' && s.systemChoices.map(id => byId(SYSTEMS, id)).map(sys => {
          const { label, tone, perks, flaws, note } = systemChips(sys, s.ratings, coach.archetype);
          return <PickCard wide key={sys.id} label={label} tone={tone} title={sys.name} flavor={note ? `${sys.line} ${note}` : sys.line} perks={perks} flaws={flaws} {...card('system', sys.id)} />;
        })}
      </PickGrid>

      {/* Special teams: two short rows of cards, the power play and the kill. */}
      {key === 'special' && [['pp', 'Power Play', PP_SETUPS], ['pk', 'Penalty Kill', PK_SETUPS]].map(([k, name, list]) => {
        const pcts = list.map(x => (k === 'pp' ? stFor(x.id, null).pp : stFor(null, x.id).pk));
        const best = Math.max(...pcts);
        return (
          <div key={k} className="flex flex-col gap-3">
            <h4 className="text-sm font-black uppercase tracking-[0.14em] text-slate-300">{name}</h4>
            <PickGrid cols="" gap="gap-3">
              {list.map((x, i) => (
                <PickCard wide key={x.id} label={pcts[i] === best ? 'Best for this roster' : 'Weaker fit'} tone={pcts[i] === best ? 'green' : 'blue'}
                          title={x.name} flavor={x.line}
                          {...{ [pcts[i] >= (k === 'pp' ? 20 : 80) ? 'perks' : 'flaws']: [{ name: k === 'pp' ? 'Expected power play' : 'Expected penalty kill', effect: `${pcts[i]}%` }] }} {...card(k, x.id)} />
              ))}
            </PickGrid>
          </div>
        );
      })}

      <div className="flex items-center gap-3">
        {step > 0 && (
          <button type="button" onClick={() => setStep(step - 1)}
                  className="btn-secondary shrink-0 px-4 sm:px-5 py-3 sm:py-4 rounded-xl text-xs sm:text-sm cursor-pointer sports-font tracking-widest uppercase">
            Back
          </button>
        )}
        {last
          ? (
            <button type="button" data-play={ready ? '' : undefined} disabled={!ready}
                    onClick={() => save(startWith(coach, picks, state), spent() ? onPay(spent()) : {})}
                    className={`btn-primary flex-1 sm:flex-none sm:ml-auto px-8 py-3 sm:py-4 rounded-xl text-base sm:text-lg sports-font tracking-widest ${!ready ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}>
              START THE SEASON
            </button>
          )
          : (
            <button type="button" data-play={made(picks, key) ? '' : undefined} disabled={!made(picks, key)} onClick={() => setStep(step + 1)}
                    className={`btn-primary flex-1 sm:flex-none sm:ml-auto px-8 py-3 sm:py-4 rounded-xl text-base sm:text-lg sports-font tracking-widest uppercase ${made(picks, key) ? 'cursor-pointer' : 'opacity-40 cursor-not-allowed'}`}>
              Next: {STEPS[step + 1][2]}
            </button>
          )}
      </div>
      {last && !ready && missing[0] !== key && <p className="-mt-3 text-sm text-slate-400 sm:text-right">{missing[2]} still needs a pick.</p>}
    </section>
  );
}
