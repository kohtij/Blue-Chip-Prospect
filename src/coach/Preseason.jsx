// THE PRESEASON, ON ONE SCREEN.
//
// Four rows of three cards: the owner's target, a perk, a summer camp and a
// system. A pick is saved with the season as it's made (season.picks), so a
// reload keeps it and a pick can still be changed, and nothing is applied
// until he starts the season. Until a row has its pick, its cards are the
// ones the checkers click (data-play); after that, the start button is.
import { useState } from 'react';
import { getFullTeamName } from '../utils/appHelpers';
import { ordinal, withTeamArticle } from '../utils/format';
import { TITLE_MD, kickerClass } from '../utils/ui';
import { LEAGUE_CONFIG, getOpponentPool } from '../data/teams';
import { clubRecord } from '../utils/leagueState';
import { ATTRS, CAMP_CARDS, PERKS, SYSTEMS } from './data';
import { applyEffects, newSeason, raiseAttrs, targetFor } from './engine';
import { perkChips, systemChips, targetChips } from './labels';
import { PickCard, PickGrid } from './Cards';

const byId = (list, id) => list.find(x => x.id === id);
const RARITY_TONE = { Common: 'green', Rare: 'blue', Epic: 'amber' };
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
  return { ...c, phase: 'season', season: { ...c.season, system: sys.id, sim: newSeason({ clubs, team: s.team, games: LEAGUE_CONFIG[s.league]?.games || 60 }) } };
}

// A row folds to one line once it has its pick, with the pick on it and a
// button to open it again, so the screen gets shorter as he goes.
function Row({ n, title, line, done, chosen, open, onOpen, children }) {
  const folded = done && !open;
  return (
    <section aria-label={title} className="flex flex-col gap-3">
      <div className="flex items-baseline gap-3">
        <span className={`number-font text-sm font-black ${done ? 'text-[#22E748]' : 'text-slate-500'}`}>{done ? '✓' : n}</span>
        <div className="min-w-0 flex-1">
          <h3 className="text-base sm:text-lg font-black text-white sports-font uppercase tracking-wide leading-tight">{title}</h3>
          {folded
            ? <p className="text-sm text-[#22E748] font-bold mt-0.5 break-words">{chosen}</p>
            : line && <p className="text-sm text-slate-400 mt-0.5">{line}</p>}
        </div>
        {done && (
          <button type="button" onClick={onOpen} aria-expanded={!folded}
                  className="btn-secondary shrink-0 self-center px-3 py-1.5 rounded-lg text-[11px] cursor-pointer">
            {folded ? 'Change' : 'Done'}
          </button>
        )}
      </div>
      {!folded && children}
    </section>
  );
}

export default function Preseason({ coach, state, save, yearLabel }) {
  const s = coach.season;
  const picks = s.picks || {};
  const club = getFullTeamName(s.team, s.league);
  // The row he has opened again to change his pick. Every row without a pick is open.
  const [reopened, setReopened] = useState(null);
  const setPick = (key, id) => { setReopened(null); save({ ...coach, season: { ...s, picks: { ...picks, [key]: id } } }); };
  const rowProps = (key, chosen) => ({
    done: !!picks[key], chosen, open: reopened === key,
    onOpen: () => setReopened(reopened === key ? null : key)
  });
  // A card in a row: lit when picked, stepped back when another one is.
  const card = (key, id) => ({
    selected: picks[key] === id,
    dim: !!picks[key] && picks[key] !== id,
    play: !picks[key],
    onPick: () => setPick(key, id)
  });
  const promise = targetFor(s.projected, 'promise', s.size);
  const patience = targetFor(s.projected, 'patience', s.size);
  // A season saved before the camp existed gets the first three.
  const camps = (s.campChoices || CAMP_CARDS.slice(0, 3).map(c => c.id)).map(id => byId(CAMP_CARDS, id)).filter(Boolean);
  const count = ['target', 'perk', 'camp', 'system'].filter(k => picks[k]).length;

  return (
    <section className="game-panel p-5 sm:p-8 flex flex-col gap-8">
      <div>
        <span className={kickerClass('neutral')}>{yearLabel(s.year)} · {club}</span>
        <h2 className={`${TITLE_MD} mt-1`}>Preseason</h2>
        <p className="text-slate-400 mt-2">Four calls before the puck drops. Take one card in each row, then start the season.</p>
        {!!s.left?.length && <p className="text-sm text-slate-500 mt-2">Gone since last season: {s.left.join(', ')}.</p>}
      </div>

      <Row n="1" title="The Owner's Target" {...rowProps('target', { accept: `Accept ${ordinal(s.projected)}`, promise: `Promise ${ordinal(promise)}`, patience: `Ask for patience, ${ordinal(patience)}` }[picks.target])}
           line={`The owner of ${withTeamArticle(club, s.league)} expects a ${ordinal(s.projected)}-place finish out of ${s.size}.`}>
        <PickGrid>
          <PickCard label="Fair" tone="green" title={`Accept ${ordinal(s.projected)}`} flavor="A fair target. You'll be judged on what the roster should do." {...card('target', 'accept')} />
          {promise < s.projected && (
            <PickCard label="Risky" tone="amber" title={`Promise ${ordinal(promise)}`} flavor="You tell him this team is better than he thinks, and the GM finds you a veteran."
                      {...targetChips('promise', s.projected - promise, s.league === 'NHL')} {...card('target', 'promise')} />
          )}
          {patience > s.projected && (
            <PickCard label="Safe" tone="blue" title="Ask for Patience" flavor="You tell him it's a longer job than he thinks."
                      {...targetChips('patience', patience - s.projected)} {...card('target', 'patience')} />
          )}
        </PickGrid>
      </Row>

      <Row n="2" title="A Perk" line="Help for this season only." {...rowProps('perk', byId(PERKS, picks.perk)?.name)}>
        <PickGrid>
          {s.perkChoices.map(id => byId(PERKS, id)).map(p => {
            const { label, tone, perks } = perkChips(p);
            return <PickCard key={p.id} label={label} tone={tone} title={p.name} flavor={p.line} perks={perks} {...card('perk', p.id)} />;
          })}
        </PickGrid>
      </Row>

      <Row n="3" title="Summer Camp" line="Where you spend the summer, and what it teaches you." {...rowProps('camp', picks.camp && `${byId(CAMP_CARDS, picks.camp).name}, ${ATTRS.filter(a => byId(CAMP_CARDS, picks.camp).boost[a.id]).map(a => `+${byId(CAMP_CARDS, picks.camp).boost[a.id]} ${a.code}`).join(' ')}`)}>
        <PickGrid>
          {camps.map(c => (
            <PickCard key={c.id} label={c.rarity} tone={RARITY_TONE[c.rarity]} title={c.name} flavor={c.line}
                      pills={ATTRS.filter(a => c.boost[a.id]).map(a => ({ text: `+${c.boost[a.id]} ${a.code}`, color: a.color }))}
                      {...card('camp', c.id)} />
          ))}
        </PickGrid>
      </Row>

      <Row n="4" title="Your System" line="How the team plays, set to this roster." {...rowProps('system', byId(SYSTEMS, picks.system)?.name)}>
        <PickGrid>
          {s.systemChoices.map(id => byId(SYSTEMS, id)).map(sys => {
            const { label, tone, perks, flaws, note } = systemChips(sys, s.ratings, coach.archetype);
            return <PickCard key={sys.id} label={label} tone={tone} title={sys.name} flavor={note ? `${sys.line} ${note}` : sys.line} perks={perks} flaws={flaws} {...card('system', sys.id)} />;
          })}
        </PickGrid>
      </Row>

      <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5">
        <button type="button" data-play={count === 4 ? '' : undefined} disabled={count < 4}
                onClick={() => save(startWith(coach, picks, state))}
                className={`btn-primary sm:w-auto px-8 py-4 rounded-xl text-base sm:text-lg sports-font tracking-widest ${count < 4 ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}>
          START THE SEASON
        </button>
        <p className="text-sm text-slate-400">{count < 4 ? `${count} of 4 picked.` : 'All four picked. You can still change any of them.'}</p>
      </div>
    </section>
  );
}
