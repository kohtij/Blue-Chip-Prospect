import PerkChip from '../components/PerkChip';
import  { useEffect } from 'react';
import { useAppContext } from '../AppContext';
import { championsOf, getFullTeamName, getGamesPerMatchup, getPlayoffTitles, getWinsNeeded } from '../utils/appHelpers';
import { getPlayoffRounds, getTeamData, getPrimaryRival } from '../data/teams';
import TeamLogo from '../components/TeamLogo';
import LeagueLogo from '../components/LeagueLogo';
import TrophyImage from '../components/TrophyImage';
import { applyOvrDelta, grudgeAgainst, recomputeOvr } from '../utils/gameHelpers';
import { CHOICE_ROW, kickerClass, TAG_RED, TITLE_MD, TITLE_SM } from '../utils/ui';

// The heading over each half of a conference bracket.
const confHeading = (c) => ({ West: 'WESTERN', East: 'EASTERN' }[c] || String(c).toUpperCase());

export default function PlayoffsScreen() {
  const { advancePlayoffRound, handleGridClick, player, playoffs, proceedFromPlayoffs, setPlayer, setPlayoffs, triggerMinigame } = useAppContext();
  
  const activeRound = playoffs.bracket[playoffs.activeRoundIndex];
  const playerMatchIndex = activeRound?.findIndex(m => m.isPlayerSeries);
  const activeMatch = playerMatchIndex >= 0 ? activeRound[playerMatchIndex] : null;

  // The NCAA tournament is single elimination from the regional semifinal to
  // the national championship, so every round is one game rather than a
  // series. It still deals a 4x4 grid of cards like any other round, just one
  // where the first card turned over ends it, so the flavor text and card
  // labels need to read "one game" instead of "SERIES VICTORY".
  const isSingleGame = getGamesPerMatchup(playoffs.currentLg, playoffs.activeRoundIndex) === 1;
  const titles = getPlayoffTitles(playoffs.currentLg || player.league);

  // THE TOURNAMENT BOARD.
  //
  // In a single-elimination league the sixteen squares are dealt once and every
  // round is one press on the same board, so the deck and the reveals come off
  // the tournament rather than off the round. See the note in checkPlayoffs.
  const board = playoffs.board || null;
  const deck = (board ? board.deck : activeMatch?.deck) || [];
  const revealedIdx = (board ? board.revealed : activeMatch?.revealed) || [];
  const speechUsed = board ? board.speechUsed : activeMatch?.speechUsed;
  // The rest of the board turns over on an exit and on nothing else. Winning
  // the championship leaves the twelve he never pressed face down, which is
  // the point: he gets to the end without ever finding out what he walked past.
  const revealAll = board
    ? playoffs.overallStatus === 'eliminated'
    : ['won', 'lost'].includes(activeMatch?.status);
  const pressesLeft = board ? playoffs.bracket.length - playoffs.activeRoundIndex : null;


  const isTbdTeam = (team) => {
    if (!team) return true;
    const id = team.id || team;
    return id === 'TBD' || (typeof id === 'string' && id.startsWith('TBD')) || team.name === 'TBD';
  };

  const getTeamLabel = (team) => {
    if (isTbdTeam(team)) return 'TBD';
    const id = team.id || team;
    let label = team.abbr || id;
    return typeof label === 'string' && label.length > 3 ? label.substring(0, 3).toUpperCase() : String(label).toUpperCase(); 
  };

  const renderTeamRow = (team, wins, winsNeeded, hideScore = false) => {
    const tbd = isTbdTeam(team);
    const teamId = team?.id || team;
    const label = getTeamLabel(team);
    const isWinner = wins >= winsNeeded;
    const teamData = !tbd ? getTeamData(teamId, playoffs.currentLg) : null;
    const isRival = getPrimaryRival(player.team, player.league)?.id === teamId;

    return (
      <div className={`flex items-center text-[9px] sm:text-[10px] ${isWinner ? 'text-[#22E748]' : 'text-slate-300'}`}>
        {/* The rival's flame sits on the corner of the logo rather than in
            the row, where the seed and the score leave it no room. */}
        <div className="relative w-3.5 h-3.5 mr-1.5 shrink-0">
          <div className="w-3.5 h-3.5 flex items-center justify-center overflow-hidden">
            {!tbd && teamData?.logo ? (
              <img 
                src={teamData.logo} 
                alt="" 
                style={{ width: '14px', height: '14px', objectFit: 'contain' }} 
                className="shrink-0 block" 
              />
            ) : !tbd ? (
              <span className="text-[7px] font-black text-[#8c96a8]">{label.substring(0, 2)}</span>
            ) : null}
          </div>
          {isRival && <span className="absolute -top-1.5 -right-1.5 text-[8px] leading-none" title="Arch-Rival">🔥</span>}
        </div>
        {/* Every bracket is seeded, and the seed is how a bracket is read. */}
        {/* Seeds take the width of two digits, so 1 and 16 line their
            abbreviations up. The bracket's columns were widened to make room,
            or the score was pushed out of the card. */}
        {!tbd && team?.seed && <span className="inline-block w-[2ch] text-right text-[#8c96a8] font-bold tabular-nums mr-1 shrink-0">{team.seed}</span>}
        <span className={`font-bold whitespace-nowrap text-left ${tbd ? 'text-[#8c96a8] italic' : ''}`}>
          {label}
        </span>
        {!hideScore && (
          <span className="font-black sports-font ml-auto pl-1 shrink-0">{wins ?? 0}</span>
        )}
      </div>
    );
  };

  // A team's id, even when a bracket slot holds a whole team record where its
  // id should be: one career check crashed here rendering that record.
  const idOf = (t) => (t && typeof t === 'object' ? idOf(t.id) : t);
  const activeOpponentId = idOf(activeMatch?.team2) || 'UNK';
  const isRivalMatchup = getPrimaryRival(player.team, player.league)?.id === activeOpponentId;
  const seasonsWithOpponent = (player.seasonHistory || []).filter(s => s.team === activeOpponentId).length;
  // A club he played three seasons for, or one that made it personal: the
  // club that traded him away, or the one that drafted him and let him go.
  const grudge = grudgeAgainst(player, activeOpponentId, playoffs.currentLg || player.league);
  const isFormerTeam = seasonsWithOpponent >= 3 || !!grudge;
  const badBloodWho = isRivalMatchup ? { kicker: 'Arch-rivals', text: 'your arch-rivals' }
    : grudge === 'traded' ? { kicker: 'The club that traded you', text: 'the club that traded you away' }
      : grudge === 'drafted' ? { kicker: 'The club that drafted you', text: 'the club that drafted you' }
        : { kicker: 'Your old club', text: 'your former team' };
  const isSidelined = !!playoffs.playerSidelined;
  // Injured players watch from the press box, so there is no Bad Blood moment.
  const isBadBlood = !isSidelined && (isRivalMatchup || isFormerTeam);
  // The question is still waiting for an answer.
  const badBloodPending = isBadBlood && !!activeMatch && !activeMatch.badBloodAnswered && activeMatch.status === 'playing';

  // Round-by-round results of the team's run, for the press box summary.
  const sidelinedRuns = isSidelined
    ? playoffs.bracket
        .map((round, rIdx) => {
          const m = round.find(x => x.isPlayerSeries && ['won', 'lost'].includes(x.status));
          if (!m) return null;
          const roundName = rIdx === playoffs.bracket.length - 1
            ? titles.final
            : (getPlayoffRounds(playoffs.currentLg)[rIdx]?.name || `Round ${rIdx + 1}`);
          return {
            key: `run-${rIdx}`,
            roundName,
            won: m.status === 'won',
            score: `${m.wins1}-${m.wins2}`,
            opponentId: m.team2?.id || m.team2
          };
        })
        .filter(Boolean)
    : [];

// Dynamic Series Flavor Text
  let seriesFlavor = "";
  // The final, once it's decided, gets a panel of its own (see below).
  let finalResult = null;
  if (isSidelined) {
      seriesFlavor = playoffs.overallStatus === 'won_cup'
        ? "Your team won it all without you. You were still part of the parade."
        : "Your team fell short. You watched the whole thing from the press box.";
  } else if (activeMatch && ['won', 'lost'].includes(activeMatch.status)) {
      const mIsT1 = activeMatch.team1 === player.team || activeMatch.team1?.id === player.team;
      const playerWins = mIsT1 ? activeMatch.wins1 : activeMatch.wins2;
      const oppWins = mIsT1 ? activeMatch.wins2 : activeMatch.wins1;
      
      const totalGames = playerWins + oppWins;
      const wN = getWinsNeeded(playoffs.currentLg, playoffs.activeRoundIndex);
      const isSweep = oppWins === 0 && activeMatch.status === 'won';
      const isSwept = playerWins === 0 && activeMatch.status === 'lost';
      const isMaxGames = totalGames === (wN * 2) - 1; 

      const isFinalRound = playoffs.activeRoundIndex === playoffs.bracket.length - 1;

      // One game cannot be a sweep, and it cannot go the distance either. Every
      // line below is written for a series, so winning a regional semifinal was
      // reported as "a flawless sweep" of a series that lasted sixty minutes.
      if (isSingleGame) {
          if (isFinalRound) {
              seriesFlavor = activeMatch.status === 'won'
                ? "One game to win it all, and you took it. National champions."
                : "Sixty minutes from a national title, and it got away. There's no rematch.";
          } else {
              seriesFlavor = activeMatch.status === 'won'
                ? "It was win or go home, and you came out on top. On to the next one."
                : "One game, one loss, and the season is over.";
          }
      }
      if (isFinalRound) {
          const cup = getPlayoffTitles(playoffs.currentLg)?.cupName || 'championship';
          const theCup = /^the /i.test(cup) ? cup : `the ${cup}`;
          const won = activeMatch.status === 'won';
          const games = isSingleGame ? null : totalGames;
          finalResult = {
            won,
            cup,
            score: isSingleGame ? null : `${won ? 'Won' : 'Lost'} the final ${playerWins}-${oppWins}`,
            // The trophy gets a line of its own under the story of the final.
            trophyLine: won ? `${theCup.charAt(0).toUpperCase() + theCup.slice(1)} is yours.` : null,
            line: won
              ? (isSingleGame ? 'One game to win it all, and you took it.'
                : isSweep ? `${['', 'One', 'Two', 'Three', 'Four'][wN] || wN} straight, and nobody laid a glove on you.`
                : isMaxGames ? 'It went to a deciding game, and you won it.'
                : `You won the final in ${games}.`)
              : (isSingleGame ? `Sixty minutes from ${theCup}, and it got away.`
                : isSwept ? `Swept in the final. You watched them lift ${theCup}.`
                : isMaxGames ? `One game from ${theCup}, and it didn't go your way. You watched them lift it with tears in your eyes.`
                : `You lost the final in ${games}, and watched them lift ${theCup}.`)
          };
      }
      // The one-game rounds were written above; this is every series.
      if (isSingleGame) {
          // nothing more to say
      } else if (isFinalRound) {
          if (activeMatch.status === 'won') seriesFlavor = isSweep ? "A sweep in the final. You're champions!" : isMaxGames ? "You won it in the deciding game of the final!" : "You won the final, and the championship with it!";
          else seriesFlavor = isSwept ? "Swept in the final. It will be a long summer." : isMaxGames ? "You lost the final in the deciding game." : "You lost in the final.";
      } else {
          if (activeMatch.status === 'won') seriesFlavor = isSweep ? "A sweep! On to the next round." : isMaxGames ? "You went the distance, and won the deciding game!" : "A hard series, and you're through to the next round.";
          else seriesFlavor = isSwept ? "Swept out of the playoffs." : isMaxGames ? "You lost the deciding game. The season is over." : "You lost the series. Time to clean out your stall.";
      }
  }

  const handleBadBloodAnswer = (choice) => {
      setPlayoffs(prev => {
          const newBracket = [...prev.bracket];
          const roundMatches = [...newBracket[prev.activeRoundIndex]];
          roundMatches[playerMatchIndex] = { ...activeMatch, badBloodAnswered: true, badBloodChoice: choice };
          newBracket[prev.activeRoundIndex] = roundMatches;
          return { ...prev, bracket: newBracket };
      });
  };

  useEffect(() => {
    if (activeMatch && isBadBlood && ['won', 'lost'].includes(activeMatch.status) && !activeMatch.badBloodResolved) {
       const choice = activeMatch.badBloodChoice || 'safe';
       let fanStatusDelta = 0;
       let ovrDelta = 0;
       let relDelta = { media: 0, coach: 0 };
       let feedbackMsg = "";

       if (activeMatch.status === 'won') {
           ovrDelta = 1; 
           fanStatusDelta = choice === 'guarantee' ? 50 : 15;
           // Putting out the club that traded him is worth a little more to
           // the people who wanted him kept.
           if (grudge && !isRivalMatchup) fanStatusDelta += 10;
           feedbackMsg = choice === 'guarantee'
              ? (grudge === 'traded' ? "You promised a win and delivered, and against the club that traded you! The fans are going wild!"
                : grudge === 'drafted' ? "You promised a win and delivered, and against the club that drafted you! The fans are going wild!"
                  : "You put your money where your mouth is and won! The fans are going wild!")
              : (grudge === 'traded' ? "You put out the club that traded you, and you never said a word about it. You didn't have to."
                : grudge === 'drafted' ? "You put out the club that drafted you. Somebody in their front office is in for a long summer."
                  : isRivalMatchup ? "You put your rivals out and kept your mouth shut doing it."
                    : "You put your old club out and kept your mouth shut doing it.");
       } else {
           relDelta = { media: -15, coach: -15 };
           fanStatusDelta = choice === 'guarantee' ? -50 : -10;
           feedbackMsg = choice === 'guarantee'
              ? "You guaranteed a win and choked. The media is roasting you."
              : grudge === 'traded' ? "Knocked out by the club that traded you. They'll enjoy that one."
                : grudge === 'drafted' ? "Knocked out by the club that drafted you, of all people."
                  : "Knocked out by the team you least wanted to lose to.";
       }

       setPlayer(p => {
          const withOvr = applyOvrDelta(p, ovrDelta);
          return {
              ...withOvr,
              fanStatus: Math.min(1000, Math.max(0, (withOvr.fanStatus || 0) + fanStatusDelta)),
              ovr: recomputeOvr(withOvr),
              relationships: {
                  ...withOvr.relationships,
                  media: Math.max(0, (withOvr.relationships?.media ?? 50) + relDelta.media),
                  coach: Math.max(0, (withOvr.relationships?.coach ?? 50) + relDelta.coach)
              }
          };
       });

       setPlayoffs(prev => {
          const newBracket = [...prev.bracket];
          const roundMatches = [...newBracket[prev.activeRoundIndex]];
          roundMatches[playerMatchIndex] = { ...activeMatch, badBloodResolved: true, badBloodFeedback: feedbackMsg };
          newBracket[prev.activeRoundIndex] = roundMatches;
          return { ...prev, bracket: newBracket };
       });
    }
  }, [activeMatch, grudge, isBadBlood, isRivalMatchup, playerMatchIndex, playoffs.activeRoundIndex, setPlayer, setPlayoffs]);

  // THE SCOREBOARD over the cards. His club sits on the left and the opponent
  // on the right, each with a pip per win the round needs, and the series sits
  // between them, so the screen shows where the series stands while the cards
  // are being turned over.
  const isLastRound = playoffs.activeRoundIndex === playoffs.bracket.length - 1;
  const baseRoundName = getPlayoffRounds(playoffs.currentLg)[playoffs.activeRoundIndex]?.name || `Round ${playoffs.activeRoundIndex + 1}`;
  // An NCAA regional names itself: "East Regional Final".
  const roundName = isLastRound
    ? titles.final
    : activeMatch?.regional ? `${activeMatch.regional} ${baseRoundName.replace(/^Regional /, '')}` : baseRoundName;
  const roundWinsNeeded = getWinsNeeded(playoffs.currentLg, playoffs.activeRoundIndex);
  const myTeamId = idOf(activeMatch?.team1) || player.team;
  const myWins = activeMatch?.wins1 || 0;
  const oppWins = activeMatch?.wins2 || 0;
  const matchStatus = activeMatch?.status;
  const statusLabel = matchStatus === 'won'
    ? (isSingleGame ? 'Won' : 'Series won')
    : matchStatus === 'lost'
      ? 'Eliminated'
      : (isSingleGame ? 'One game' : 'Series');
  const statusTone = matchStatus === 'won' ? 'text-[#22E748]' : matchStatus === 'lost' ? 'text-[#ef4444]' : 'text-slate-400';
  const scoreTone = matchStatus === 'won' ? 'text-[#22E748]' : matchStatus === 'lost' ? 'text-[#ef4444]' : (isSingleGame ? 'text-slate-400' : 'text-white');
  // The final is played on the cards too. Level going into its last game,
  // every card still face down is the final shift.
  const isSeriesFinal = isLastRound && !isSingleGame && !board;
  const isLastGameOfFinal = isSeriesFinal && matchStatus === 'playing'
    && myWins === roundWinsNeeded - 1 && oppWins === roundWinsNeeded - 1;
  const finalDone = isSeriesFinal && !!matchStatus && matchStatus !== 'playing';
  const numberWord = (n) => ['zero', 'one', 'two', 'three', 'four', 'five'][n] || String(n);
  const pickLine = board
    ? (() => {
        // The same board all tournament, so the line says where he is on it
        // rather than what a series is.
        const left = deck.length - revealedIdx.length;
        return `One press, one game. ${left} square${left === 1 ? '' : 's'} left, ${pressesLeft} win${pressesLeft === 1 ? '' : 's'} from the title.`;
      })()
    : isSingleGame
      ? 'One game, winner advances. Pick a card.'
      : isLastGameOfFinal
        ? `Game ${myWins + oppWins + 1}. Every card is the final shift.`
        : isLastRound && myWins === roundWinsNeeded - 1
          ? `Pick a card to play Game ${myWins + oppWins + 1}. Turn over a win and the final shift decides it.`
          : `Pick a card to play Game ${myWins + oppWins + 1}. First to ${numberWord(roundWinsNeeded)} wins.`;

  // Each name gets two lines of room whether it needs them or not, so one
  // that wraps (Blainville-Boisbriand Armada) sits beside a short one
  // without pushing the cards down.
  const renderSide = (teamId, wins, pipClass) => (
    <div className="flex flex-col items-center gap-2 min-w-0 h-full">
      <TeamLogo teamId={teamId} league={playoffs.currentLg} isAHL={playoffs.currentLg === 'AHL'} size="medium" />
      <p className="min-h-[2.5em] flex items-center justify-center text-[12px] sm:text-sm font-black text-white uppercase sports-font leading-tight text-center break-words">
        {getFullTeamName(teamId, playoffs.currentLg)}
      </p>
      {!isSingleGame && (
        <div className="flex gap-1 mt-auto" aria-label={`${wins} of ${roundWinsNeeded} wins`}>
          {Array.from({ length: roundWinsNeeded }, (_, k) => (
            <span key={k} className={`w-2 h-2 rounded-full ${k < wins ? pipClass : 'bg-white/10'}`} />
          ))}
        </div>
      )}
    </div>
  );

  // What happened, once it has. Bad Blood feedback wins over the generic line:
  // it is the result of a call the player actually made, and it carries the
  // fan and trust swing.
  const resultLine = !activeMatch ? null : activeMatch.badBloodFeedback ? (
    <p className={`font-sans font-bold text-xs sm:text-sm text-center max-w-md mx-auto leading-relaxed animate-fade-in ${activeMatch.status === 'won' ? 'text-[#22E748]' : 'text-[#ef4444]'}`}>
      {activeMatch.badBloodFeedback}
    </p>
  ) : seriesFlavor && !finalResult ? (
    <p className="text-slate-300 font-sans text-xs sm:text-sm text-center max-w-md mx-auto leading-relaxed animate-fade-in">
      {seriesFlavor}
    </p>
  ) : null;

  // THE FINAL, DECIDED: the trophy panel and the way out. A one-game final
  // shows it where the shift was, and a series final where the cards were.
  const finalDecided = (
                   <div className="w-full animate-fade-in">
              {/* THE FINAL, DECIDED. Winning it gets the trophy, rising into a
                  gold panel, and losing it gets a panel too, in red. */}
              {finalResult && !activeMatch.badBloodFeedback && (
                <div className={`relative w-full overflow-hidden rounded-2xl border ${finalResult.won ? 'border-[#F59E0B]/50' : 'border-[#ef4444]/35'}`}
                     style={{ background: finalResult.won
                       ? 'radial-gradient(120% 110% at 50% 0%, rgba(245,158,11,0.34), rgba(245,158,11,0.07) 55%, transparent 85%), linear-gradient(180deg, #1c1405, #0b0906)'
                       : 'radial-gradient(120% 110% at 50% 0%, rgba(239,68,68,0.18), transparent 70%), linear-gradient(180deg, #140909, #0a0707)' }}>
                  {finalResult.won && (
                    <span aria-hidden="true" className="champ-sheen absolute inset-y-0 left-0 w-1/3 pointer-events-none"
                          style={{ background: 'linear-gradient(90deg, transparent, rgba(255,236,179,0.22), transparent)' }} />
                  )}
                  <div className="relative flex flex-col items-center text-center px-4 sm:px-8 py-5 sm:py-7">
                    {/* Lost, it's the trophy he didn't get, in grey, and the
                        panel is the same height either way. */}
                    <div className={`${finalResult.won ? 'trophy-rise' : ''} w-16 h-20 sm:w-24 sm:h-28 flex items-end justify-center mb-3`}>
                      <TrophyImage league={playoffs.currentLg} className={`max-w-full max-h-full object-contain ${finalResult.won ? 'drop-shadow-[0_0_26px_rgba(245,158,11,0.6)]' : 'grayscale opacity-30'}`} />
                    </div>
                    <h3 className={`text-[1.7rem] sm:text-4xl font-black sports-font uppercase leading-[0.95] tracking-tight ${finalResult.won ? 'text-[#F59E0B]' : 'text-slate-200'}`}
                        style={finalResult.won ? { textShadow: '0 0 30px rgba(245,158,11,0.35)' } : undefined}>
                      {finalResult.won ? championsOf(finalResult.cup) : `${finalResult.cup} Final`}
                    </h3>
                    {finalResult.score && (
                      <p className={`mt-2 text-[12px] sm:text-sm font-black ${finalResult.won ? 'text-[#fcd34d]' : 'text-[#f87171]'}`}>{finalResult.score}</p>
                    )}
                    <p className={`mt-2 text-sm sm:text-base font-bold leading-snug max-w-md ${finalResult.won ? 'text-[#fef3c7]' : 'text-slate-300'}`}>
                      {finalResult.line}
                      {finalResult.trophyLine && <span className="block mt-1">{finalResult.trophyLine}</span>}
                    </p>
                  </div>
                </div>
              )}
                   <div className={`w-full max-w-xs mx-auto ${finalResult && !activeMatch.badBloodFeedback ? 'mt-5 sm:mt-6' : 'mt-4'}`}>
                     {resultLine && <div className="mb-4">{resultLine}</div>}
                     <button 
                        onClick={proceedFromPlayoffs} 
                        className={`py-3 px-6 rounded-xl cursor-pointer sports-font tracking-widest w-full font-black text-sm uppercase transition-transform hover:scale-105 ${
                          playoffs.overallStatus === 'eliminated'
                            ? 'btn-secondary'
                            : 'btn-primary'
                        }`}
                      >
                        {playoffs.overallStatus === 'won_cup' ? 'LIFT THE TROPHY' : 'PROCEED TO RECAP'}
                      </button>
                   </div>
                   </div>
  );

  return (
    <div className="game-panel p-3 sm:p-6 mt-2 flex flex-col items-center relative">
      
      {/* CARD MINIGAME GRID & NEXT ROUND PROCEED BUTTON. It sits straight on
          the panel, the same as the bracket below it. */}
      {activeMatch && (
          <div className="max-w-md sm:max-w-lg md:max-w-xl w-full text-center mx-auto mb-6 sm:mb-8 shrink-0">

            {/* MATCHUP HEADER */}
            <div className="flex flex-col items-center w-full mb-5">
              {/* The league's logo and what's being played for. The final's
                  name already says the trophy, so it isn't said twice. */}
              <LeagueLogo league={playoffs.currentLg || player.league} className="w-11 h-11 mb-2" fallback={false} />
              {/* In the final the line is kept but hidden, so the header is
                  the same height in every round. */}
              {titles.cupName && (
                <span className={`text-[10px] sm:text-[11px] font-black uppercase tracking-[0.16em] text-amber-400 mb-1 text-center ${isLastRound ? 'invisible' : ''}`} aria-hidden={isLastRound}>{titles.cupName}</span>
              )}
              <span className={`${kickerClass('neutral')} mb-4`}>{roundName}</span>
              {/* The middle column has a fixed width, wide enough for its longest
                  label ("Series won"), so the label and score changing never
                  pushes the team names around. */}
              <div className="grid grid-cols-[minmax(0,1fr)_5.5rem_minmax(0,1fr)] sm:grid-cols-[minmax(0,1fr)_6rem_minmax(0,1fr)] items-stretch gap-2 sm:gap-4 w-full">
                {renderSide(myTeamId, myWins, 'bg-[#22E748]')}
                <div className="flex flex-col items-center self-start pt-3 sm:pt-4">
                  <span className={`text-[10px] font-black uppercase tracking-widest whitespace-nowrap ${statusTone}`}>{statusLabel}</span>
                  <span className={`sports-font font-black text-3xl sm:text-4xl leading-none mt-1.5 whitespace-nowrap tabular-nums ${scoreTone}`}>
                    {isSingleGame ? 'VS' : `${myWins}-${oppWins}`}
                  </span>
                </div>
                {renderSide(activeOpponentId, oppWins, 'bg-[#ef4444]')}
              </div>

              {/* In the press box there is no button row below to carry the
                  result line, so it goes here. The slot is held open the
                  whole round so the bracket below doesn't move when the line
                  appears. The final carries it in its own block below. */}
              {isSidelined && (
                <div className="w-full min-h-[40px] sm:min-h-[48px] flex items-center justify-center mt-3 px-2">{resultLine}</div>
              )}

            </div>

           {isSidelined ? (
               <div className="w-full flex flex-col items-center pb-3 animate-fade-in">
                  <h3 className={`${TITLE_SM} mb-3`}>From the press box</h3>
                  <div className="w-full flex flex-col gap-2 mb-5">
                    {sidelinedRuns.map(run => (
                      <div key={run.key} className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg border border-[rgba(255,255,255,0.08)] bg-[#0d1016] text-left">
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold text-[#8c96a8] uppercase tracking-wider">{run.roundName}</p>
                          <p className="text-xs sm:text-sm text-slate-300 font-sans break-words">vs. {getFullTeamName(run.opponentId, playoffs.currentLg)}</p>
                        </div>
                        <span className={`shrink-0 font-black sports-font text-sm ${run.won ? 'text-[#22E748]' : 'text-[#ef4444]'}`}>
                          {run.won ? 'W' : 'L'} {run.score}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="w-full max-w-xs mx-auto">
                    <button
                      onClick={proceedFromPlayoffs}
                      className={`py-3 px-6 rounded-xl cursor-pointer sports-font tracking-widest w-full font-black text-sm uppercase transition-transform hover:scale-105 ${
                        playoffs.overallStatus === 'eliminated'
                          ? 'btn-secondary'
                          : 'btn-primary'
                      }`}
                    >
                      {playoffs.overallStatus === 'won_cup' ? 'LIFT THE TROPHY' : 'PROCEED TO RECAP'}
                    </button>
                  </div>
               </div>
            ) : isLastRound && !isSeriesFinal ? (
              <div className="grid w-full">
                {/* The Bad Blood question shares this space with what comes
                    after it, stacked in one grid cell. The cards are taller
                    than the question, so the cell is as tall as the taller of
                    the two for the whole round and answering it doesn't push
                    the bracket down. */}
                {isBadBlood && (
               <div className={`[grid-area:1/1] w-full flex flex-col items-center pb-2 ${badBloodPending ? 'animate-fade-in' : 'invisible pointer-events-none'}`} aria-hidden={!badBloodPending}>
                  <span className={`${kickerClass('red')} mb-2`}>{badBloodWho.kicker}</span>
                  <h2 className={`${TITLE_SM} mb-3`}>Bad blood</h2>
                  <p className="text-slate-300 font-sans text-sm sm:text-base mb-6 text-center">
                     You are facing {badBloodWho.text} in the playoffs. Reporters are crowded round your stall, looking for a headline. What do you give them?
                  </p>
                  <div className="flex flex-col gap-3 w-full">
                     {/* The same choice rows as every event in the game. */}
                     <button onClick={() => handleBadBloodAnswer('guarantee')} className={CHOICE_ROW}>
                       <span className="flex justify-between items-start gap-4 w-full">
                         <span className="flex flex-col min-w-0">
                           <span className="font-bold leading-tight text-sm sm:text-base text-white">Guarantee a series win</span>
                           <span className="text-[10px] sm:text-xs text-slate-400 font-medium mt-0.5">Win it and the city loves you. Lose it and they never let you forget.</span>
                         </span>
                         <span className={TAG_RED}>Risky</span>
                       </span>
                     </button>
                     <button onClick={() => handleBadBloodAnswer('safe')} className={CHOICE_ROW}>
                       <span className="flex flex-col min-w-0">
                         <span className="font-bold leading-tight text-sm sm:text-base text-white">Play it safe</span>
                         <span className="text-[10px] sm:text-xs text-slate-400 font-medium mt-0.5">The usual answers. Talk about hockey.</span>
                       </span>
                     </button>
                  </div>
               </div>
                )}
              {/* The final holds no empty space for cards it doesn't have: the
                  bracket moves up once, into its place for the last shift, and
                  the minigame screen sits between the shift and the result. */}
              <div className={`[grid-area:1/1] w-full ${badBloodPending ? 'invisible pointer-events-none' : ''}`} aria-hidden={badBloodPending}>
              <div className="w-full flex flex-col items-center pb-3 animate-fade-in">
                 {activeMatch.status === 'playing' ? (
                   <>
                     <h2 className={`${TITLE_MD} mb-3`}>The final shift</h2>
                     <p className="text-slate-300 font-sans text-sm sm:text-base mb-6 max-w-md mx-auto">
                        Third period, tie game, winner takes the title. One shift between you and eternal glory.
                     </p>
                     <button 
                       onClick={() => triggerMinigame('finals')} 
                       className="btn-primary py-4 px-10 rounded-xl text-lg sm:text-xl cursor-pointer sports-font tracking-[0.18em]"
                     >
                       TAKE THE ICE
                     </button>
                   </>
                 ) : (
                   finalDecided
                 )}
              </div>
              </div>
              </div>
            ) : (
              <div className="grid w-full">
                {/* The Bad Blood question shares this space with what comes
                    after it, stacked in one grid cell. The cards are taller
                    than the question, so the cell is as tall as the taller of
                    the two for the whole round and answering it doesn't push
                    the bracket down. */}
                {isBadBlood && (
               <div className={`[grid-area:1/1] w-full flex flex-col items-center pb-2 ${badBloodPending ? 'animate-fade-in' : 'invisible pointer-events-none'}`} aria-hidden={!badBloodPending}>
                  <span className={`${kickerClass('red')} mb-2`}>{badBloodWho.kicker}</span>
                  <h2 className={`${TITLE_SM} mb-3`}>Bad blood</h2>
                  <p className="text-slate-300 font-sans text-sm sm:text-base mb-6 text-center">
                     You are facing {badBloodWho.text} in the playoffs. Reporters are crowded round your stall, looking for a headline. What do you give them?
                  </p>
                  <div className="flex flex-col gap-3 w-full">
                     {/* The same choice rows as every event in the game. */}
                     <button onClick={() => handleBadBloodAnswer('guarantee')} className={CHOICE_ROW}>
                       <span className="flex justify-between items-start gap-4 w-full">
                         <span className="flex flex-col min-w-0">
                           <span className="font-bold leading-tight text-sm sm:text-base text-white">Guarantee a series win</span>
                           <span className="text-[10px] sm:text-xs text-slate-400 font-medium mt-0.5">Win it and the city loves you. Lose it and they never let you forget.</span>
                         </span>
                         <span className={TAG_RED}>Risky</span>
                       </span>
                     </button>
                     <button onClick={() => handleBadBloodAnswer('safe')} className={CHOICE_ROW}>
                       <span className="flex flex-col min-w-0">
                         <span className="font-bold leading-tight text-sm sm:text-base text-white">Play it safe</span>
                         <span className="text-[10px] sm:text-xs text-slate-400 font-medium mt-0.5">The usual answers. Talk about hockey.</span>
                       </span>
                     </button>
                  </div>
               </div>
                )}
              {/* A series final, once it's decided, puts the trophy panel where
                  the cards were. The cards keep holding the space, so nothing
                  below moves. */}
              {finalDone && (
                <div className="[grid-area:1/1] w-full flex flex-col items-center pb-3">{finalDecided}</div>
              )}
              <div className={`[grid-area:1/1] w-full ${badBloodPending || finalDone ? 'invisible pointer-events-none' : ''}`} aria-hidden={badBloodPending || finalDone}>
                {/* CARD GRID. A series deals nine squares holding exactly the
                    wins the format needs: four in a best-of-seven, three in a
                    best-of-five, two in a best-of-three. Single elimination
                    deals sixteen (a 4x4 grid) instead of nine, since there is
                    no series to grind out, but the mechanic is the same: pick
                    a square, and whichever one comes back decides the game.
                    Each square shows the actual score once turned over,
                    rather than a plain win/loss letter, since one game is
                    worth seeing the final score of. */}
                <div className={isSingleGame ? 'grid grid-cols-4 gap-1.5 sm:gap-2' : 'grid grid-cols-3 gap-2 sm:gap-3'}>
                  {deck.map((item, cIndex) => {
                    const isRevealed = revealedIdx.includes(cIndex);
                    const isOver = ['won', 'lost'].includes(activeMatch.status);
                    const showForcefully = revealAll && !isRevealed;
                    const isWinCard = item && (item.isWin || item.win);
                    const isRigged = item && item.rigged && !isRevealed;
                    // Level going into the last game of the final, every
                    // card still face down turns into the final shift.
                    const isShiftCard = isLastGameOfFinal && !isRevealed;
                    const cardLabel = isSingleGame && item && item.score1 != null
                      ? `${item.score1}-${item.score2}${item.ot ? ' OT' : ''}`
                      : (isWinCard ? 'W' : 'L');

                    let btnClass = (isSingleGame
                      ? 'h-14 sm:h-16 text-[11px] sm:text-sm '
                      : 'h-16 sm:h-20 text-2xl sm:text-3xl ')
                      + 'font-black rounded-xl border transition-all duration-200 flex items-center justify-center sports-font ';

                    if (isShiftCard) {
                      btnClass = 'h-16 sm:h-20 rounded-xl border flex items-center justify-center text-center font-black uppercase sports-font text-[11px] sm:text-sm tracking-[0.12em] leading-tight transition-all duration-200 animate-fade-in bg-[#F59E0B]/10 border-[#F59E0B]/60 text-[#F59E0B] hover:bg-[#F59E0B]/20 hover:scale-105 active:scale-95 cursor-pointer';
                    } else if (isRevealed || showForcefully) {
                      btnClass += isWinCard
                        ? 'bg-[#22E748]/20 border-[#22E748] text-[#22E748]'
                        : 'bg-[#ef4444]/20 border-[#ef4444] text-[#ef4444]';
                    } else if (isRigged) {
                      btnClass += 'bg-[#F59E0B]/20 border-[#F59E0B] text-[#F59E0B] animate-pulse cursor-pointer hover:scale-105 active:scale-95';
                    } else {
                      btnClass += 'bg-[#151a22] border-[rgba(255,255,255,0.12)] text-slate-400 hover:border-[#3F6CF5]/60 hover:text-white hover:scale-105 active:scale-95 cursor-pointer';
                    }

                    return (
                      <button
                        key={`card-${cIndex}${isShiftCard ? '-shift' : ''}`}
                        onClick={() => handleGridClick(playoffs.activeRoundIndex, playerMatchIndex, cIndex)}
                        className={btnClass}
                        disabled={isOver || isRevealed}
                      >
                        {isShiftCard ? 'Final Shift'
                          : (isRevealed || showForcefully) ? (item?.shift
                            // A card the final shift decided says so.
                            ? <span className="flex flex-col items-center leading-none">{cardLabel}<span className="mt-1 text-[9px] sm:text-[10px] tracking-[0.12em] uppercase">Final Shift</span></span>
                            : cardLabel)
                          : (isRigged ? '⭐' : '?')}
                      </button>
                    );
                  })}
                </div>

                {/* BOTTOM ACTION AREA. All the text about the series lives
                    here, under the cards: what to do while it's on, and the
                    result once it's over. Its height is reserved for the
                    tallest thing it ever holds, so the bracket below stays put
                    when a series ends. */}
                <div className="mt-4 flex flex-col justify-start items-center w-full min-h-[132px] sm:min-h-[124px]">
                  {activeMatch.status === 'playing' ? (
                    <div className="w-full flex flex-col items-center">
                      <p className="text-xs sm:text-sm text-slate-400 font-sans text-center w-full px-2 mb-3">{pickLine}</p>
                      {/* CAPTAINCY ACTION */}
                      {/* Only the captain of the club he's at gives it. */}
                      {player.isCaptain && !speechUsed && !isLastGameOfFinal && (
                        <div className="w-full mt-1">
                            <button 
                              onClick={() => {
                                setPlayer(p => ({
                                  ...p, relationships: { ...p.relationships, coach: Math.max(0, p.relationships.coach - 10) }
                                }));
                                
                                // On a tournament board the rig is spent once
                                // for the whole run and the starred square sits
                                // there until he decides to cash it, which is a
                                // better perk than one guaranteed win per round
                                // would be on a four-press tournament.
                                if (board) {
                                  const newDeck = [...board.deck];
                                  let targetIdx = newDeck.findIndex((c, i) => !revealedIdx.includes(i) && !c.isWin && !c.win);
                                  if (targetIdx === -1) targetIdx = newDeck.findIndex((c, i) => !revealedIdx.includes(i));
                                  if (targetIdx !== -1) {
                                    newDeck[targetIdx] = { ...newDeck[targetIdx], isWin: true, win: true, rigged: true };
                                  }
                                  setPlayoffs({ ...playoffs, board: { ...board, deck: newDeck, speechUsed: true } });
                                  return;
                                }

                                const updatedBracket = playoffs.bracket.map((r, ri) => {
                                    if (ri === playoffs.activeRoundIndex) {
                                        return r.map((m, mi) => {
                                            if (mi === playerMatchIndex) {
                                                const newDeck = [...m.deck];
                                                let targetIdx = newDeck.findIndex((c, i) => !(m.revealed || []).includes(i) && !c.isWin && !c.win);
                                                
                                                if (targetIdx === -1) {
                                                    targetIdx = newDeck.findIndex((c, i) => !(m.revealed || []).includes(i));
                                                }
                                                
                                                if (targetIdx !== -1) {
                                                    newDeck[targetIdx] = { ...newDeck[targetIdx], isWin: true, win: true, rigged: true };
                                                }
                                                return { ...m, deck: newDeck, speechUsed: true };
                                            }
                                            return m;
                                        });
                                    }
                                    return r;
                                });
                                
                                setPlayoffs({ ...playoffs, bracket: updatedBracket });
                              }}
                              className="w-full py-2 bg-[#F59E0B]/10 hover:bg-[#F59E0B]/20 text-[#F59E0B] border border-[#F59E0B]/40 rounded-xl font-black sports-font tracking-widest uppercase transition-all cursor-pointer text-sm"
                            >
                              <span className="block">📢 Captain's Speech</span>
                              <span className="block text-[10px] tracking-wider opacity-80">Wins a game this round</span>
                            </button>
                            {/* What it costs, as a flaw chip like every other choice. */}
                            <div className="flex justify-center mt-1.5">
                              <PerkChip perk={{ name: 'Coach', effect: '-10 TRUST' }} isFlaw cell />
                            </div>
                        </div>
                      )}
                      
                      {speechUsed && (
                          <div className="w-full mt-1 border border-[#F59E0B]/30 bg-[#F59E0B]/10 py-2 rounded-xl">
                            <p className="text-[#F59E0B] font-black uppercase tracking-widest text-[10px] sm:text-xs">
                                📢 Speech given. The glowing card is a win.
                            </p>
                          </div>
                      )}
                    </div>
                  ) : (
                    <div className="w-full flex flex-col items-center animate-fade-in">
                      {resultLine && <div className="w-full mb-4 px-2">{resultLine}</div>}
                      <div className="w-full max-w-xs">
                      {activeMatch.status === 'won' && playoffs.overallStatus !== 'won_cup' && (
                        <button onClick={advancePlayoffRound} className="btn-primary w-full py-3 px-6 rounded-xl font-black sports-font text-sm sm:text-base uppercase tracking-widest transition-transform hover:scale-105 cursor-pointer">
                          ADVANCE TO ROUND {playoffs.activeRoundIndex + 2}
                        </button>
                      )}
                      
                      {activeMatch.status === 'lost' && (
                        <button onClick={proceedFromPlayoffs} className="btn-secondary w-full py-3 px-6 rounded-xl font-black sports-font text-sm sm:text-base uppercase tracking-widest cursor-pointer">
                          PROCEED TO RECAP
                        </button>
                      )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
              </div>
            )}
          </div>
      )}

      {/* CONFERENCE HEADERS */}
      {playoffs.hasConfs && (
        <div className="flex justify-between w-full max-w-5xl px-2 mb-3 text-[10px] sm:text-xs md:text-sm font-black sports-font uppercase tracking-wider">
          <span className="text-[#ef4444]">{confHeading(playoffs.confs?.[0] || 'West')}</span>
          <span className="text-[#3b82f6]">{confHeading(playoffs.confs?.[1] || 'East')}</span>
        </div>
      )}

      {/* BRACKET VIEW */}
      {/* Wider than a phone, so it scrolls sideways; focusable so the arrow
          keys can scroll it too. */}
      <div tabIndex={0} role="region" aria-label="Playoff bracket" className="w-full overflow-x-auto pb-2 scrollbar-hide">
        <div className="flex items-stretch gap-1.5 sm:gap-2 w-max mx-auto px-2 min-h-[250px]">
          {playoffs.hasConfs ? (
            <>
              {/* WESTERN CONFERENCE */}
              <div className="flex gap-1.5 sm:gap-2">
                {playoffs.bracket.slice(0, playoffs.bracket.length - 1).map((round, rIdx) => (
                  <div key={`left-${rIdx}`} className="flex flex-col gap-1 w-[90px] sm:w-[104px] shrink-0">
                    <div className="min-h-[32px] flex items-center justify-center text-center leading-tight mb-1 px-0.5">
                      <p className="text-[8px] sm:text-[9px] font-bold text-[#8c96a8] uppercase tracking-wider">
                        {(getPlayoffRounds(playoffs.currentLg)[rIdx]?.name || `ROUND ${rIdx + 1}`).toUpperCase()}
                      </p>
                    </div>
                    <div className="flex-1 flex flex-col justify-around gap-1">
                      {round.map((match, mIdx) => {
                        if (match.conf !== (playoffs.confs?.[0] || 'West')) return null;
                        const isLocked = match.status === 'locked';
                        const rWN = getWinsNeeded(playoffs.currentLg, rIdx);
                        return (
                          <div key={mIdx} className={`rounded p-1 border flex flex-col gap-0.5 transition-all duration-300 ${isLocked ? 'opacity-30 grayscale' : 'opacity-100'} ${match.isPlayerSeries ? 'border-[#3b82f6] bg-[#3b82f6]/10 ring-1 ring-[#3b82f6]' : 'border-[rgba(255,255,255,0.065)] bg-[#101319]'}`}>
                            {renderTeamRow(match.team1, match.wins1, rWN)}
                            {renderTeamRow(match.team2, match.wins2, rWN)}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {/* CHAMPIONSHIP FINAL */}
              <div className="flex flex-col justify-center gap-2 w-[104px] sm:w-[130px] shrink-0 relative px-0.5">
                {/* The trophy sits above the round's name, not behind it,
                    where the title was printed over it. */}
                <div className="flex justify-center opacity-40 pointer-events-none" aria-hidden="true">
                  <TrophyImage league={playoffs.currentLg} className="w-7 h-9 sm:w-9 sm:h-11 object-contain" />
                </div>
                <div className="min-h-[32px] flex items-center justify-center text-center leading-tight mb-1 px-0.5 relative z-10">
                  <p className="text-[8px] sm:text-[9px] font-black text-[#F59E0B] uppercase tracking-wider">
                    {titles.final.toUpperCase()}
                  </p>
                </div>
                {playoffs.bracket[playoffs.bracket.length - 1].map((match, mIdx) => {
                  const isLocked = match.status === 'locked';
                  const finalRoundIdx = playoffs.bracket.length - 1;
                  const rWN = getWinsNeeded(playoffs.currentLg, finalRoundIdx);
                  const isVsMode = match.isPlayerSeries && playoffs.overallStatus !== 'eliminated' && playoffs.overallStatus !== 'won_cup';

                  return (
                    <div 
                      key={mIdx} 
                      className={`relative z-10 rounded-lg p-1.5 border flex items-center justify-between transition-all duration-300 ${
                        isLocked 
                          ? 'opacity-30 grayscale border-[#F59E0B]/20 bg-[#101319]' 
                          : match.isPlayerSeries 
                          ? 'border-[#3b82f6] bg-[#3b82f6]/10' 
                          : 'border-[#F59E0B]/50 bg-[#101319]'
                      }`}
                    >
                      <div className="flex-1 flex flex-col gap-0.5 min-w-0">
                        {renderTeamRow(match.team1, match.wins1, rWN, isVsMode)}
                        {renderTeamRow(match.team2, match.wins2, rWN, isVsMode)}
                      </div>
                      {isVsMode && (
                        <span className="font-black sports-font text-[#F59E0B] text-[10px] ml-1.5 shrink-0 tracking-wider">
                          VS
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* EASTERN CONFERENCE */}
              <div className="flex flex-row-reverse gap-1.5 sm:gap-2">
                {playoffs.bracket.slice(0, playoffs.bracket.length - 1).map((round, rIdx) => (
                  <div key={`right-${rIdx}`} className="flex flex-col gap-1 w-[90px] sm:w-[104px] shrink-0">
                    <div className="min-h-[32px] flex items-center justify-center text-center leading-tight mb-1 px-0.5">
                      <p className="text-[8px] sm:text-[9px] font-bold text-[#8c96a8] uppercase tracking-wider">
                        {(getPlayoffRounds(playoffs.currentLg)[rIdx]?.name || `ROUND ${rIdx + 1}`).toUpperCase()}
                      </p>
                    </div>
                    <div className="flex-1 flex flex-col justify-around gap-1">
                      {round.map((match, mIdx) => {
                        if (match.conf !== (playoffs.confs?.[1] || 'East')) return null;
                        const isLocked = match.status === 'locked';
                        const rWN = getWinsNeeded(playoffs.currentLg, rIdx);
                        return (
                          <div key={mIdx} className={`rounded p-1 border flex flex-col gap-0.5 transition-all duration-300 ${isLocked ? 'opacity-30 grayscale' : 'opacity-100'} ${match.isPlayerSeries ? 'border-[#3b82f6] bg-[#3b82f6]/10 ring-1 ring-[#3b82f6]' : 'border-[rgba(255,255,255,0.065)] bg-[#101319]'}`}>
                            {renderTeamRow(match.team1, match.wins1, rWN)}
                            {renderTeamRow(match.team2, match.wins2, rWN)}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            /* SINGLE-BRACKET LAYOUT */
            <div className="flex gap-1.5 sm:gap-2">
              {playoffs.bracket.map((round, rIdx) => (
                <div key={`single-${rIdx}`} className="flex flex-col gap-1 w-[95px] sm:w-[110px] shrink-0">
                  <div className="min-h-[32px] flex items-center justify-center text-center leading-tight mb-1 px-0.5">
                    <p className={`text-[8px] sm:text-[9px] font-bold uppercase tracking-wider ${rIdx === playoffs.bracket.length - 1 ? 'text-[#F59E0B]' : 'text-[#8c96a8]'}`}>
                      {rIdx === playoffs.bracket.length - 1 ? titles.final.toUpperCase() : (getPlayoffRounds(playoffs.currentLg)[rIdx]?.name || `ROUND ${rIdx + 1}`).toUpperCase()}
                    </p>
                  </div>
                  <div className="flex-1 flex flex-col justify-around gap-1">
                    {round.map((match, mIdx) => {
                      const isLocked = match.status === 'locked';
                      const rWN = getWinsNeeded(playoffs.currentLg, rIdx);
                      const isFinal = rIdx === playoffs.bracket.length - 1;
                      const isVsMode = isFinal && match.isPlayerSeries && playoffs.overallStatus !== 'eliminated' && playoffs.overallStatus !== 'won_cup';

                      return (
                        <div 
                          key={mIdx} 
                          className={`rounded p-1 border flex items-center justify-between transition-all duration-300 ${
                            isLocked 
                              ? 'opacity-30 grayscale' 
                              : 'opacity-100'
                          } ${
                            match.isPlayerSeries 
                              ? 'border-[#3b82f6] bg-[#3b82f6]/10 ring-1 ring-[#3b82f6]' 
                              : isFinal 
                              ? 'border-[#F59E0B]/50 bg-[#101319]' 
                              : 'border-[rgba(255,255,255,0.065)] bg-[#101319]'
                          }`}
                        >
                          <div className="flex-1 flex flex-col gap-0.5 min-w-0">
                            {renderTeamRow(match.team1, match.wins1, rWN, isVsMode)}
                            {renderTeamRow(match.team2, match.wins2, rWN, isVsMode)}
                          </div>
                          {isVsMode && (
                            <span className="font-black sports-font text-[#F59E0B] text-[10px] ml-1.5 shrink-0 tracking-wider">
                              VS
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}