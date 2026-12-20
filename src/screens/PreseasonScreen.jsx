import { useState, useRef } from 'react';
import { useAppContext } from '../AppContext';
import { getFullTeamName, getTrainingQuality, getTrainingTierLabel } from '../utils/appHelpers';
import { cap, recomputeOvr, withTeamArticle } from '../utils/gameHelpers';
import { statPillClass } from '../utils/statColors';
import { CHOICE_ROW, kickerClass, TITLE_MD, TITLE_SM } from '../utils/ui';
import { shuffleArray } from '../utils/luck';
import { archetypeCards } from '../data/archetypes';
import { withClub } from '../utils/clubs';

// WHAT KIND OF PLAYER HE IS, PICKED BEFORE HIS FIRST GAME.
//
// Three cards for his position (data/archetypes.js), applied the moment he
// picks one: two specialists drawn from the seven, and the all-rounder, always
// on the right.

export default function PreseasonScreen() {
  const { activeTrainings, advanceToOffseason, currentYear, handleTrain, player, setPlayer, setStatChanges, checkEarlyDemotion } = useAppContext();
  
  const [rosterMoveNotice, setRosterMoveNotice] = useState(null);
  const hasChecked = useRef(false);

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
        return { title: '⏳ CLAIMED OFF WAIVERS', type: 'DEMOTION', label: 'Fresh start', sub: 'A club that wanted you badly enough to claim you.',
          desc: `At 2:04 your agent called. ${withTeamArticle(getFullTeamName(move.team, 'NHL'), 'NHL', true)} put in a claim before the deadline, and you play for them now. You're on a flight tonight.` };
      case 'WAIVERS':
        return { title: '📉 CLEARED WAIVERS', type: 'DEMOTION', label: 'Head down, work', sub: 'Play your way back up.',
          desc: `2:00 came and went and the phone never rang. Nobody claimed you, so you report to the ${ahl()} to start the year.` };
      case 'DEVELOPMENT':
        return { title: '📉 SENT DOWN TO THE AHL', type: 'DEMOTION', label: 'Head down, work', sub: 'Play your way back up.',
          desc: `The club would rather you played big minutes than sat in the press box. You start the year with the ${ahl()}. You're still waiver-exempt, so no other club got the chance to claim you.` };
      case '9_GAME_RULE':
        return { title: '📉 RETURNED TO JUNIOR', type: 'DEMOTION', label: 'Head down, work', sub: 'Go back and make it impossible to send you down again.',
          desc: `After training camp, the front office decided you need one more year of seasoning. You have been returned to ${withTeamArticle(getFullTeamName(move.team, move.lg), move.lg)}.` };
      case 'JUNIOR_ASSIGNMENT':
        // Not a demotion. He signed, he came to camp, and the club decided he
        // plays another year where he already is.
        return { title: '🏒 BACK TO JUNIOR FOR A YEAR', type: 'ASSIGNMENT', label: 'Go and dominate it', sub: 'One more year as the best player in the league.',
          desc: `You signed, you came to camp, and the staff told you what they tell most of their first-rounders: go and be the best player in your league for one more year. You're back with ${withTeamArticle(getFullTeamName(move.team, move.lg), move.lg)}, and they expect you to be the best man on the ice every night.` };
      case 'CAMP_ASSIGNMENT':
        return { title: '📉 ASSIGNED TO THE AHL', type: 'DEMOTION', label: 'Head down, work', sub: 'Play your way back up.',
          desc: `The list of cuts went up at camp and your name was on it. You have been assigned to the ${ahl()} to start the year. The team sees your potential. If they didn't, you would have been shipped off somewhere else by now.` };
      case 'ECHL_REASSIGNMENT':
        return { title: '📉 SENT DOWN TO THE ECHL', type: 'DEMOTION', label: 'Head down, work', sub: 'Grind your way back up the depth chart.',
          desc: `You have been reassigned from the AHL to the ${getFullTeamName(move.team, 'ECHL')} (ECHL). It's time to put your head down and grind your way back up the depth chart.` };
      case 'PROMOTION':
        return { title: '📈 MADE THE ROSTER', type: 'PROMOTION', label: 'Hit the ice', sub: 'Now keep the spot.',
          desc: `You had a great camp and forced the coach's hand. You start the season on the ${getFullTeamName(move.team, move.lg)} roster.` };
      default:
        return { title: '📉 SENT DOWN TO THE AHL', type: 'DEMOTION', label: 'Head down, work', sub: 'Play your way back up.',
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
    // On waivers, the answer waits for the 2:00 PM deadline. The first screen
    // is the wait, and the result comes when he's done waiting.
    if (move.reason === 'CLAIMED' || move.reason === 'WAIVERS') {
      setRosterMoveNotice({
        title: '⏳ THE WAIVER WIRE', label: 'Wait for 2:00 PM', sub: 'Every other club gets one day to claim you.',
        desc: `Training camp came to an end and your name wasn't on the opening-night roster. You aren't waiver-exempt any more, so you went on the waiver wire at noon yesterday. Every other club in the league has until 2:00 PM today to put in a claim. If nobody does, you start the year in the AHL. If somebody does, you're on the first flight there.`,
        then: { ...move, ...noticeFor(move) }, next: moved
      });
      return;
    }
    setRosterMoveNotice({ ...move, ...noticeFor(move), next: moved });
  };

  const handleAcknowledgeMove = () => {
    const next = rosterMoveNotice?.next;
    if (rosterMoveNotice?.then) { setRosterMoveNotice({ ...rosterMoveNotice.then, next }); return; }
    setRosterMoveNotice(null);
    if (next) carryOn(next);
  };

  const isArchetypeChoice = currentYear === 2026;
  const trainingOptions = isArchetypeChoice ? randomizedArchetypes : activeTrainings;
  // What the club can actually offer this year, so the quality of the cards on
  // the table is legible instead of looking like a silent dice roll.
  const trainingTier = getTrainingTierLabel(getTrainingQuality(player));

  return (
          <div className="game-panel mt-2 relative z-20">
            {rosterMoveNotice ? (
              /* THE SAME SCREEN AS EVERY OTHER ROSTER MOVE.
                 Being sent down at the end of camp had a screen of its own, a
                 big centred title and one large green button, while being sent
                 down in December came through the event screen with the GM's
                 message and a choice row. Same news, two looks. This draws the
                 camp notice the way the event screen draws a move: the title
                 with its icon, the message, and a row to answer it with. */
              <div className="p-4 sm:p-10 relative overflow-hidden bg-gradient-to-br from-[#0f1115] to-[#050608]">
                 <div className="bluechip-foil-overlay opacity-30 mix-blend-overlay grayscale absolute inset-0 pointer-events-none"></div>
                 <div className="relative z-10">
                   <h2 className={`${TITLE_SM} mb-3 sm:mb-4 text-left`}>
                      {rosterMoveNotice.title}
                   </h2>
                   <p className="text-sm sm:text-lg text-slate-300 mb-6 sm:mb-8 text-left leading-relaxed pr-2 sm:pr-4">
                      {rosterMoveNotice.desc}
                   </p>
                   <button type="button" onClick={handleAcknowledgeMove} className={`${CHOICE_ROW} w-full`}>
                      <span className="font-bold leading-tight text-sm sm:text-base text-white">{rosterMoveNotice.label}</span>
                      {rosterMoveNotice.sub && (
                        <span className="text-[10px] sm:text-xs text-slate-400 font-medium mt-0.5">{rosterMoveNotice.sub}</span>
                      )}
                   </button>
                 </div>
              </div>
            ) : (
              <div className="p-6 sm:p-10">
                 <div className="flex flex-col items-start pb-4 mb-6">
                    {!isArchetypeChoice && (
                      <span className={`${kickerClass('neutral')} mb-2`}>{trainingTier.tier}</span>
                    )}
                    <h2 className={TITLE_MD}>
                      {isArchetypeChoice ? "WHAT KIND OF PLAYER ARE YOU?" : `PRE-SEASON ${currentYear}`}
                    </h2>
                    <p className="text-slate-400 text-sm sm:text-base font-sans mt-2">
                      {isArchetypeChoice ? "Your choice shapes how your career develops from here." : trainingTier.note}
                    </p>
                  </div>

                 {/* Side by side, the cards share their rows (a subgrid), so the
                     flavour text and the boosts start at the same height on
                     every card however many lines its title takes. */}
                 <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 w-full pb-6 pt-2">
                    {trainingOptions.map(t => (
                      <button
                        type="button"
                        key={t.id}
                        // Picking a card is work the coach sees, so it buys a little trust.
                        onClick={() => {
                            const bumped = (p) => ({
                                ...p,
                                relationships: { ...p.relationships, coach: Math.min(100, (p.relationships?.coach ?? 50) + 5) }
                            });

                            // Camp pays out now, not next spring.
                            //
                            // The card is applied the moment you choose it and
                            // shows the same green highlight as any other stat
                            // change, so every camp visibly does something.
                            //
                            // Nothing is double counted: the season then runs
                            // with no training modifier, and the simulation
                            // reads the boosted stat straight off the player.
                            const eff = t.effect || {};
                            const trained = bumped({
                                ...player,
                                // The first camp of a career also sets who you are.
                                archetype: isArchetypeChoice ? (t.archetype || player.archetype) : player.archetype,
                                // The dashboard shows the archetype from here on.
                                // Creation fills one in from the starting stats,
                                // and showing that one read as a choice already
                                // made for you.
                                archetypeChosen: player.archetypeChosen || isArchetypeChoice,
                                shooting: cap((player.shooting ?? 50) + (eff.shooting || 0)),
                                skating: cap((player.skating ?? 50) + (eff.skating || 0)),
                                physicality: cap((player.physicality ?? 50) + (eff.physicality || 0)),
                                hockeyIQ: cap((player.hockeyIQ ?? 50) + (eff.hockeyIQ || 0)),
                                stamina: cap((player.stamina ?? 50) + (eff.stamina || 0))
                            });
                            const applied = { ...trained, ovr: recomputeOvr(trained) };
                            setPlayer(applied);

                            if (setStatChanges) {
                                setStatChanges({ ...eff });
                                setTimeout(() => setStatChanges(null), 3000);
                            }

                            // Mid-offseason, camp has not happened yet: hand back so
                            // the camp battle fires now that the training is banked.
                            // The very first pre-season of a career has no offseason
                            // behind it, so that one starts the season directly.
                            // Either way the cuts are made first. See leaveCamp.
                            leaveCamp(applied);
                        }}
                        className={`bg-[#101319] border border-[rgba(255,255,255,0.065)] rounded-xl cursor-pointer transition-all hover:-translate-y-1 flex flex-col sm:grid sm:grid-rows-subgrid sm:row-span-3 sm:gap-y-0 p-5 sm:p-6 min-h-[12rem] text-left relative z-30 ${isArchetypeChoice ? 'hover:border-[#c084fc]' : t.rarity === 'Epic' ? 'hover:border-[#F59E0B]' : t.rarity === 'Rare' ? 'hover:border-[#3b82f6]' : 'hover:border-[#22E748]'}`}
                      >
                        <div className="contents pointer-events-none">
                          <div className="contents">
                            <div className="mb-3 flex flex-col items-start gap-1">
                              {t.rarity && (
                                <div className={`flex items-center gap-2 w-full ${
                                  t.rarity === 'Epic' ? 'text-[#F59E0B]' :
                                  t.rarity === 'Rare' ? 'text-[#3b82f6]' :
                                  'text-[#22E748] opacity-80'
                                }`}>
                                  <span className="text-[8px] sm:text-[9px] font-black uppercase tracking-[0.2em] leading-none">
                                    {t.rarity}
                                  </span>
                                  <div className="flex-1 h-px bg-current opacity-30"></div>
                                </div>
                              )}
                              <h3 className="text-lg xl:text-xl tracking-tight font-black text-white uppercase leading-tight text-left sports-font mt-1">
                                {t.name}
                              </h3>
                            </div>
                            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed italic text-left font-sans mb-4">{t.flavor}</p>
                          </div>

                          <div className="mt-auto text-left pt-4 w-full flex flex-wrap items-center gap-1.5">
                            {(t.desc || '').split(',').map((boost, idx) => {
                              const trimmed = boost.trim();
                              const parts = trimmed.split(/\s+/);
                              const val = parts[0] || '';
                              const stat = (parts[1] || '').toUpperCase();
                              
                              let displayStat = stat;
                              if (player.pos === 'G') {
                                 if (stat === 'PHY') displayStat = 'AGI';
                                 if (stat === 'SHT') displayStat = 'REF';
                                 if (stat === 'SKT') displayStat = 'POS';
                              } else {
                                 if (stat === 'PHY') displayStat = 'POW';
                              }

                              // The colour table is shared, so an attribute
                              // comes out the same colour here and in the
                              // store.
                              const colorCls = statPillClass(stat);

                              return (
                                <span
                                  key={idx}
                                  className={`text-xs sm:text-sm font-black px-3 py-1 rounded-md uppercase tracking-wider whitespace-nowrap border sports-font ${colorCls}`}
                                >
                                  {val} {displayStat}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
              </div>
            )}
          </div>
  );
}