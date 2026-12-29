import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useAppContext } from '../AppContext';
import { getFullTeamName, getTrainingQuality, getTrainingTierLabel } from '../utils/appHelpers';
import { cap, recomputeOvr, withTeamArticle } from '../utils/gameHelpers';
import { shuffleArray } from '../utils/luck';
import { archetypeCards, suitsPlayer } from '../data/archetypes';
import { withClub } from '../utils/clubs';
import { clubLook } from '../utils/clubLook';
import { Art, BigCrest, Choice, Choices, FromTo, Go, Moment, Page, Split, Story, Tag } from '../home/kit';
import { RATINGS } from '../home/look';
import { titled } from '../home/words';
import { useSlide } from '../home/turn';
import bag from '../art/bag.svg?raw';

// WHAT KIND OF PLAYER HE IS, PICKED BEFORE HIS FIRST GAME.
//
// Three cards for his position (data/archetypes.js): two specialists drawn from the seven, and the all-rounder, always
// on the right.

export default function PreseasonScreen() {
  const { activeTrainings, advanceToOffseason, currentYear, handleTrain, player, setPlayer, setStatChanges, checkEarlyDemotion } = useAppContext();
  
  const [rosterMoveNotice, setRosterMoveNotice] = useState(null);
  useSlide(rosterMoveNotice?.title);
  const hasChecked = useRef(false);

  // A challenge can start with a man who has known for years (utils/challenges).
  const [asked] = useState(!player.archetypeChosen);
  // Drawn once, so the cards don't change if the screen draws again.
  const [randomizedArchetypes] = useState(() => {
    const cards = archetypeCards(player.pos);
    return [...shuffleArray(cards.filter(c => !c.allRound)).slice(0, 2), ...cards.filter(c => c.allRound)];
  });

  // THE CUTS COME AFTER CAMP.
  //
  // The cut is made when he leaves camp, on the player camp has just made, and
  // the rest of the year waits behind it until he has read it.
  const noticeFor = (move) => {
    const ahl = () => getFullTeamName(move.team, 'AHL');
    switch (move.reason) {
      case 'CLAIMED':
        return { title: 'Claimed off Waivers', type: 'DEMOTION', label: 'Fresh start', sub: 'A club that wanted you badly enough to claim you.',
          desc: `At 2:04 your agent called. ${withTeamArticle(getFullTeamName(move.team, 'NHL'), 'NHL', true)} put in a claim before the deadline, and you play for them now. You're on a flight tonight.` };
      case 'WAIVERS':
        return { title: 'Cleared Waivers', type: 'DEMOTION', label: 'Head down, work', sub: 'Play your way back up.',
          desc: `2:00 came and went and the phone never rang. Nobody claimed you, so you report to the ${ahl()} to start the year.` };
      case 'DEVELOPMENT':
        return { title: 'Sent Down to the AHL', type: 'DEMOTION', label: 'Head down, work', sub: 'Play your way back up.',
          desc: `The club would rather you played big minutes than sat in the press box. You start the year with the ${ahl()}. You're still waiver-exempt, so no other club got the chance to claim you.` };
      case '9_GAME_RULE':
        return { title: 'Returned to Junior', type: 'DEMOTION', label: 'Head down, work', sub: 'Go back and make it impossible to send you down again.',
          desc: `After training camp, the front office decided you need one more year of seasoning. You have been returned to ${withTeamArticle(getFullTeamName(move.team, move.lg), move.lg)}.` };
      case 'JUNIOR_ASSIGNMENT':
        // Not a demotion. He signed, he came to camp, and the club decided he
        // plays another year where he already is.
        return { title: 'Back to Junior for a Year', type: 'ASSIGNMENT', label: 'Go and dominate it', sub: 'One more year as the best player in the league.',
          desc: `You signed and you came to camp. The staff told you what they tell most of their top prospects: go and be the best player in your league for one more year.\nYou're back with ${withTeamArticle(getFullTeamName(move.team, move.lg), move.lg)}, and they expect you to be the best man on the ice every night.` };
      case 'CAMP_ASSIGNMENT':
        return { title: 'Assigned to the AHL', type: 'DEMOTION', label: 'Head down, work', sub: 'Play your way back up.',
          desc: `The list of cuts went up at camp and your name was on it. You have been assigned to the ${ahl()} to start the year.\nThe team sees your potential. If they didn't, you would have been shipped off somewhere else by now.` };
      case 'ECHL_REASSIGNMENT':
        return { title: 'Sent Down to the ECHL', type: 'DEMOTION', label: 'Head down, work', sub: 'Grind your way back up the depth chart.',
          desc: `You have been reassigned from the AHL to the ${getFullTeamName(move.team, 'ECHL')} (ECHL). It's time to put your head down and grind your way back up the depth chart.` };
      case 'PROMOTION':
        return { title: 'Made the Roster', type: 'PROMOTION', label: 'Hit the ice', sub: 'Now keep the spot.',
          desc: `You had a great camp and forced the coach's hand. You start the season on the ${getFullTeamName(move.team, move.lg)} roster.` };
      default:
        return { title: 'Sent Down to the AHL', type: 'DEMOTION', label: 'Head down, work', sub: 'Play your way back up.',
          desc: `The front office has assigned you to the ${ahl()} (AHL) to start the season.` };
    }
  };

  // What happens once camp is over: the offseason picks up where it left off,
  // or the very first season of a career starts.
  const carryOn = (who) => {
    if (who.offseason) advanceToOffseason(who);
    else handleTrain({ effect: {} }, who);
  };

  const leaveCamp = (who) => {
    const move = (checkEarlyDemotion && !hasChecked.current) ? checkEarlyDemotion(who) : null;
    hasChecked.current = true;
    if (!move) { carryOn(who); return; }
    const moved = {
      ...who, team: move.team, league: move.lg,
      teamsPlayedFor: withClub(who.teamsPlayedFor, move.team, move.lg),
      // A letter belongs to the room that gave it, and he isn't in that room.
      isCaptain: false, isAlternate: false,
      // Camp has already decided where he starts, so the camp events that ask
      // how he'll handle the week ("decides where you start the season") are
      // skipped this summer. See advanceToOffseason.
      ...(who.offseason ? { offseason: { ...who.offseason, campMoved: true } } : {})
    };
    setPlayer(moved);
    const from = { team: who.team, league: who.league };
    // On waivers, the answer waits for the 2:00 PM deadline. The first screen
    // is the wait, and the result comes when he's done waiting.
    if (move.reason === 'CLAIMED' || move.reason === 'WAIVERS') {
      setRosterMoveNotice({
        title: 'The Waiver Wire', label: 'Wait for 2:00 PM', sub: 'Every other club gets one day to claim you.',
        wait: true, desc: `Training camp came to an end and your name wasn't on the opening-night roster.\nYou aren't waiver-exempt any more, so you went on the waiver wire at noon yesterday. Every other club in the league has until 2:00 PM today to put in a claim.\nIf nobody does, you start the year in the AHL. If somebody does, you're on the first flight there.`,
        from, then: { ...move, ...noticeFor(move), from }, next: moved
      });
      return;
    }
    setRosterMoveNotice({ ...move, ...noticeFor(move), from, next: moved });
  };

  const handleAcknowledgeMove = () => {
    const next = rosterMoveNotice?.next;
    if (rosterMoveNotice?.then) { setRosterMoveNotice({ ...rosterMoveNotice.then, next }); return; }
    setRosterMoveNotice(null);
    if (next) carryOn(next);
  };

  const isArchetypeChoice = currentYear === 2026 && asked;
  const trainingOptions = isArchetypeChoice ? randomizedArchetypes : activeTrainings;
  // What the club can actually offer this year, so the quality of the cards on
  // the table is legible instead of looking like a silent dice roll.
  const note = getTrainingTierLabel(getTrainingQuality(player)).note;

  // Camp pays out now, not next spring: the season reads the raised rating
  // straight off the player. A pick only shows what it would do, on the strip,
  // and he can change his mind until he goes on. That's when it's worked out for
  // good, on whoever he is by then: the shop is a tap away in the meantime.
  const [picked, setPicked] = useState(null);
  const onward = useRef(null);
  const afterCamp = (who, t) => {
    const eff = t.effect || {};
    const trained = {
      ...who,
      // Picking a card is work the coach sees, so it buys a little trust.
      relationships: { ...who.relationships, coach: Math.min(100, (who.relationships?.coach ?? 50) + 5) },
      // The first camp of a career also sets who you are, and the strip shows
      // it from here on. Creation fills one in from the starting ratings, and
      // showing that one read as a choice already made for you.
      archetype: isArchetypeChoice ? (t.archetype || who.archetype) : who.archetype,
      archetypeChosen: who.archetypeChosen || isArchetypeChoice,
      ...Object.fromEntries(RATINGS.map(({ key }) => [key, cap((who[key] ?? 50) + (eff[key] || 0))]))
    };
    return { ...trained, ovr: recomputeOvr(trained) };
  };
  const card = picked && trainingOptions.find(t => t.id === picked);
  // What the strip shows follows the pick, and the shop.
  const show = useEffectEvent(() => {
    if (!card || rosterMoveNotice) { setStatChanges(null); return; }
    const next = afterCamp(player, card);
    setStatChanges({ ...card.effect, ovr: next.ovr - player.ovr, coach: next.relationships.coach - (player.relationships?.coach ?? 50), next });
  });
  useEffect(() => { show(); }, [picked, player, rosterMoveNotice]);
  useEffect(() => () => setStatChanges(null), [setStatChanges]);
  const pick = (t) => {
    setPicked(t.id);
    // On a phone the way on can be under the cards, off the screen.
    onward.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };
  // Mid-offseason the camp battle follows, now that the training is banked. The
  // very first pre-season of a career has no offseason behind it, so that one
  // starts the season. Either way the cuts are made first.
  const go = () => {
    const applied = afterCamp(player, card);
    setPicked(null);
    setStatChanges(null);
    setPlayer(applied);
    leaveCamp(applied);
    window.scrollTo(0, 0);
  };

  if (rosterMoveNotice) {
    const n = rosterMoveNotice;
    const go = <Go onClick={handleAcknowledgeMove}>{titled(n.label)}</Go>;
    const from = { team: n.from.team, league: n.from.league };
    if (n.wait) {
      const look = clubLook(from.team, from.league);
      return <Moment look={look} title={n.title} size={64} note={n.sub} go={go} art={<Art svg={bag} className="w-[250px] web:w-[460px]" style={{ '--bag': look.deep.bg }} />}>{n.desc}</Moment>;
    }
    const to = { team: n.team, league: n.lg || 'NHL' };
    const look = clubLook(to.team, to.league);
    return (
      <Moment look={look} title={n.title} note={n.sub} go={go} art={<BigCrest {...to} look={look} off={to.league === 'NHL'} />}
              before={from.team !== to.team && <FromTo from={from} to={to} look={look} />}>{n.desc}</Moment>
    );
  }

  const look = clubLook(player.team, player.league);
  return (
    <Page>
      <Split look={look} story={(
        <Story look={look} team={player.team} league={player.league} size={isArchetypeChoice ? 64 : 58} title={isArchetypeChoice ? 'What Kind of Player Are You?' : 'Pre-Season'}>
          {isArchetypeChoice ? 'Your choice shapes how your career develops from here.' : `${note}${/Pick/.test(note) ? '' : ' Pick one.'}`}
        </Story>
      )}>
        <Choices>
          {trainingOptions.map(t => {
            const outs = RATINGS.filter(r => t.effect?.[r.key]).map(r => ({ first: r.name(player.pos === 'G'), v: `+${t.effect[r.key]}`, bg: r.hue }));
            return (
              <Choice key={t.id} title={t.name} line={t.flavor} outs={outs} picked={picked === t.id} onClick={() => pick(t)}
                      tag={t.rarity && !isArchetypeChoice && (
                        <span className="flex gap-1.5 mb-[9px]"><Tag bg={{ Epic: '#6D3BD1', Rare: '#1F5FD0' }[t.rarity] || '#46505C'}>{t.rarity}</Tag>{suitsPlayer(t, player) && <Tag bg="#fff" fg="#14120E">Suits You</Tag>}</span>
                      )} />
            );
          })}
        </Choices>
        <div ref={onward} className="mt-3 web:mt-5"><Go disabled={!card} onClick={go}>{player.offseason ? 'Go to Camp' : 'Start the Season'}</Go></div>
      </Split>
    </Page>
  );
}
