import  { useEffect } from 'react';
import { useAppContext } from '../AppContext';
import { getFullTeamName, getGamesPerMatchup, getPlayoffTitles, getWinsNeeded } from '../utils/appHelpers';
import { getPlayoffRounds, getPrimaryRival } from '../data/teams';
import PlayoffBracket from '../components/PlayoffBracket';
import TrophyImage from '../components/TrophyImage';
import { applyOvrDelta, grudgeAgainst, recomputeOvr, withTeamArticle } from '../utils/gameHelpers';
import { Band, Choice, Choices, Crest, Go, Page, Title, Verdict } from '../home/kit';
import { ground } from '../home/look';
import Scoreboard from '../home/Scoreboard';
import { calm, say, titled } from '../home/words';
import { clubLook } from '../utils/clubLook';
import { seedMark } from '../utils/bracketTree';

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
  const roundName = activeMatch?.regional && !isLastRound ? `${activeMatch.regional} ${baseRoundName.replace(/^Regional /, '')}` : baseRoundName;
  const nextRoundName = getPlayoffRounds(playoffs.currentLg)[playoffs.activeRoundIndex + 1]?.name || `Round ${playoffs.activeRoundIndex + 2}`;
  const roundWinsNeeded = getWinsNeeded(playoffs.currentLg, playoffs.activeRoundIndex);
  const myTeamId = idOf(activeMatch?.team1) || player.team;
  const myWins = activeMatch?.wins1 || 0;
  const oppWins = activeMatch?.wins2 || 0;
  const matchStatus = activeMatch?.status;
  // The final is played on the cards too. Level going into its last game,
  // every card still face down is the final shift.
  const isSeriesFinal = isLastRound && !isSingleGame && !board;
  const isLastGameOfFinal = isSeriesFinal && matchStatus === 'playing'
    && myWins === roundWinsNeeded - 1 && oppWins === roundWinsNeeded - 1;
  const boardFinal = !!board && isLastRound && matchStatus === 'playing' && !isSidelined;
  const numberWord = (n) => ['zero', 'one', 'two', 'three', 'four', 'five'][n] || String(n);
  const pickLine = board
    ? (() => {
        // The same board all tournament, so the line says where he is on it
        // rather than what a series is.
        const left = deck.length - revealedIdx.length;
        return `Each square is a game, one wrong choice and you're out. Choose carefully. ${left} square${left === 1 ? '' : 's'} left, ${pressesLeft} win${pressesLeft === 1 ? '' : 's'} from the title.`;
      })()
    : isSingleGame
      ? 'One game, winner advances. Pick a card.'
      : isLastGameOfFinal
        ? `Game ${myWins + oppWins + 1}. Every card is the final shift.`
        : isLastRound && myWins === roundWinsNeeded - 1
          ? `Pick a card to play Game ${myWins + oppWins + 1}. Turn over a win and the final shift decides it.`
          : `Pick a card to play Game ${myWins + oppWins + 1}.${myWins + oppWins ? '' : ' Each card hides a win or a loss, so it comes down to luck.'} First to ${numberWord(roundWinsNeeded)} wins.`;

  const lg = playoffs.currentLg;
  const mine = clubLook(myTeamId, lg);
  const theirs = clubLook(activeOpponentId, lg);

  // The way out once it's all over, and on to the next round before that.
  const cupName = titles.cupName?.replace(/^the /i, '') || 'Trophy';
  const wayOut = playoffs.overallStatus === 'playing'
    ? <Go onClick={advancePlayoffRound} className="web:!text-[23px]">On to the {titled(nextRoundName)}</Go>
    : <Go onClick={proceedFromPlayoffs} className="web:!text-[23px]">{playoffs.overallStatus === 'won_cup' && !isSidelined ? `Lift the ${cupName}` : 'Season Review'}</Go>;

  // What happened, once it has. What the bad blood came to wins over the
  // general line: it's the result of a call he made.
  const result = activeMatch?.badBloodFeedback || (finalResult ? [finalResult.line, finalResult.trophyLine].filter(Boolean).join(' ') : seriesFlavor);
  const over = !!matchStatus && matchStatus !== 'playing';

  // THE CAPTAIN'S SPEECH: one card he hasn't turned becomes a sure win, for a
  // little of the coach's trust.
  const speak = () => {
    setPlayer(p => ({ ...p, relationships: { ...p.relationships, coach: Math.max(0, p.relationships.coach - 10) } }));
    const rig = (cards, seen) => {
      const at = cards.findIndex((c, i) => !seen.includes(i) && !c.isWin && !c.win);
      const target = at !== -1 ? at : cards.findIndex((c, i) => !seen.includes(i));
      return cards.map((c, i) => (i === target ? { ...c, isWin: true, win: true, rigged: true } : c));
    };
    // On a tournament board the speech is spent once for the whole run, and
    // the card waits until he decides to cash it.
    if (board) { setPlayoffs({ ...playoffs, board: { ...board, deck: rig(board.deck, revealedIdx), speechUsed: true } }); return; }
    setPlayoffs({
      ...playoffs,
      bracket: playoffs.bracket.map((round, ri) => (ri !== playoffs.activeRoundIndex ? round
        : round.map((m, mi) => (mi !== playerMatchIndex ? m : { ...m, deck: rig(m.deck, m.revealed || []), speechUsed: true }))))
    });
  };

  // THE CARDS. A series deals nine squares holding exactly the wins the format
  // needs, and single elimination deals sixteen once for the whole tournament.
  // Pick a square, and whichever one comes back decides the game.
  const small = isSingleGame;
  const card = (item, i) => {
    const seen = revealedIdx.indexOf(i);
    const turned = seen !== -1;
    const isWin = item && (item.isWin || item.win);
    const box = `flex items-center justify-center ${small ? 'h-[74px] web:h-[clamp(56px,8.5svh,92px)]' : 'h-[118px] web:h-[clamp(74px,10.5svh,120px)]'}`;
    if (turned) {
      const look = isWin ? null : theirs;
      const score = small && item?.score1 != null ? `${item.score1}-${item.score2}${item.ot ? ' OT' : ''}` : isWin ? 'Win' : 'Loss';
      return (
        <div key={i} role="img" aria-label={`${isWin ? 'Win' : 'Loss'}, game ${seen + 1}`} className={`turn ${box} flex-col web:flex-row gap-1 web:gap-4 ${isWin ? 'bg-white' : ''}`} style={look ? ground(look) : undefined}>
          <Crest team={isWin ? myTeamId : activeOpponentId} league={lg} on={look || 'light'} className={small ? 'w-7 h-6 web:w-12 web:h-10' : 'w-14 h-11 web:w-[74px] web:h-[61px]'} />
          <span className="max-web:text-center"><b className={`wide block leading-none ${small ? 'text-[15px] web:text-[22px]' : 'text-[19px] web:text-[30px]'}`}>{score}</b>
            {!small && <span className="block mt-0.5 web:mt-1 text-[14px] web:text-[17px] leading-[1.15] font-semibold">{item?.shift ? 'Final Shift' : `Game ${seen + 1}`}</span>}</span>
        </div>
      );
    }
    // The rest turn over when it's done, except on a title won off the board:
    // he never finds out what he walked past.
    if (over && !(board && !revealAll)) return (
      <div key={i} className={`${box} bg-[#D3DFEA]`}><Crest team={isWin ? myTeamId : activeOpponentId} league={lg} className={`opacity-30 ${small ? 'w-8 h-7 web:w-12 web:h-10' : 'w-12 h-10 web:w-[74px] web:h-[61px]'}`} alt="" /></div>
    );
    const pick = () => handleGridClick(playoffs.activeRoundIndex, playerMatchIndex, i);
    // Level going into the last game of the final, every card left is the final shift. So is every square left on a tournament board once it's down to the final.
    if (boardFinal) return <button key={`${i}-shift`} type="button" data-card onClick={() => triggerMinigame('finals')} className={`press wide w-full ${box} !text-center text-[17px] web:text-[24px] leading-[1.02]`}>Final<br />Shift</button>;
    if (isLastGameOfFinal) return <button key={`${i}-shift`} type="button" data-card onClick={pick} className={`press wide w-full ${box} !text-center text-[19px] web:text-[30px] leading-[1.02]`}>Final<br />Shift</button>;
    if (item?.rigged) return <button key={i} type="button" data-card onClick={pick} disabled={over} aria-label={`Card ${i + 1}, a sure win`} className={`head w-full ${box} !text-center bg-picked cursor-pointer hover:brightness-95 text-[17px] web:text-[25px] leading-[1.1]`}>Sure<br />Win</button>;
    return (
      <button key={i} type="button" data-card onClick={pick} disabled={over} aria-label={`Card ${i + 1}`} className={`press relative overflow-hidden w-full ${box}`}>
        <span className={`head absolute inset-x-0 text-center leading-none ${small ? 'top-3 web:top-4 text-[16px] web:text-[20px]' : 'top-5 web:top-[14%] text-[20px] web:text-[25px]'}`}>Pick</span>
        <span aria-hidden="true" className={`absolute inset-x-0 bg-white ${small ? 'bottom-3 h-[18px] border-y-[6px]' : 'bottom-[18px] web:bottom-[14%] h-[29px] web:h-[30%] border-y-[9px] web:border-y-[10px]'}`} style={{ borderColor: mine.bg }} />
      </button>
    );
  };

  // The seed as the scoreboard has it: A1 or WC2 in the NHL, #3 anywhere else.
  const seedOf = (teamId) => {
    const t = [activeMatch?.team1, activeMatch?.team2].find(x => x && idOf(x) === teamId);
    const mark = seedMark(t?.seedLabel, t?.seed);
    return /^\d/.test(mark) ? `#${mark}` : mark;
  };
  // One game has a score once it's played, and nothing to count before that.
  const [scoreA, scoreB] = isSingleGame ? (over && activeMatch.score1 != null ? [activeMatch.score1, activeMatch.score2] : [null, null]) : [myWins, oppWins];

  // A captain's one speech. It keeps its place once it's given, and when the way on takes over from it, so nothing under it moves.
  const canSpeak = !over && !isLastGameOfFinal && !badBloodPending;
  const asCaptain = player.isCaptain && !isSidelined && !(isLastRound && !isSeriesFinal);
  const speechButton = (
    <button type="button" onClick={speak} className={`press w-full flex items-stretch ${canSpeak && !speechUsed ? '' : 'invisible'}`}>
      <span className="flex-1 px-4 py-3 web:px-5 web:py-4"><b className="head block text-[18px] web:text-[21px] leading-[1.15]">Captain’s Speech</b><span className="block mt-1 text-[16px] leading-[1.35] font-medium">Turns one card into a sure win.</span></span>
      <span className="bg-bad text-white w-[92px] web:w-[110px] flex flex-col justify-center px-3.5"><b className="wide text-[22px] web:text-[26px] leading-none">-10</b><span className="mt-1 text-[14px] web:text-[15px] font-medium leading-none">Coach</span></span>
    </button>
  );
  const under = (action) => (asCaptain ? (
    <div className="mt-4 web:mt-6 grid items-center [&>*]:[grid-area:1/1]">
      {speechButton}
      {action || (canSpeak && speechUsed && <p className="text-[16px] web:text-[18px] leading-[1.4] font-bold">You’ve given your speech. The yellow card is a win.</p>)}
    </div>
  ) : action && <div className="mt-4 web:mt-6">{action}</div>);

  // What's on the left of the ice, and what's said about it on the right.
  let main, heading = titled(calm(roundName)), line = over ? result : pickLine, action = over && wayOut;
  if (!activeMatch) main = null;
  else if (isSidelined) {
    heading = 'From the Press Box';
    line = seriesFlavor;
    action = wayOut;
    main = <div className="flex flex-col gap-2 web:gap-3">{sidelinedRuns.map(run => <Verdict key={run.key} good={run.won} title={titled(calm(run.roundName))} line={`Against ${getFullTeamName(run.opponentId, lg)}`} word={run.score} />)}</div>;
  } else if (badBloodPending) {
    heading = 'Bad Blood';
    line = `You’re facing ${badBloodWho.text} in the playoffs. Reporters are crowded round your stall, looking for a headline. What do you give them?`;
    // As tall as the cards that follow it, so the bracket below doesn't move.
    main = (
      <Choices className="h-[370px] web:h-[calc(3*clamp(74px,10.5svh,120px)+24px)] [&>*]:flex-1">
        <Choice title="Guarantee a series win" line="Win it and the city loves you. Lose it and they never let you forget." risk="" outs={[{ v: '+50', l: 'Fans if you win' }, { v: '-50', l: 'Fans if you lose', bad: true }]} onClick={() => handleBadBloodAnswer('guarantee')} />
        <Choice title="Play it safe" line="The usual answers. Talk about hockey." onClick={() => handleBadBloodAnswer('safe')} />
      </Choices>
    );
  } else if (boardFinal) {
    // The square that got him here stays turned over, and every one left is the shift.
    heading = 'You’re in the Final';
    line = `That was the right square. You play ${withTeamArticle(getFullTeamName(activeOpponentId, lg), lg)} for the title: third period, tie game, and one shift to settle it. Every square left is that shift.`;
    main = <div className="grid grid-cols-4 gap-1.5 web:gap-2.5">{deck.map(card)}</div>;
  } else if (isLastRound && !isSeriesFinal) {
    // A final that's one game is one shift.
    if (!over) {
      heading = 'The Final Shift';
      line = 'Third period, tie game, and the winner takes the title. You have one shift to settle it.';
      action = <Go onClick={() => triggerMinigame('finals')}>Take the Ice</Go>;
    }
    main = <TrophyImage league={lg} className={`mx-auto h-[190px] web:h-[340px] ${matchStatus === 'lost' ? 'grayscale opacity-30' : ''}`} />;
  } else main = <div className={small ? 'grid grid-cols-4 gap-1.5 web:gap-2.5' : 'grid grid-cols-3 gap-2 web:gap-3'}>{deck.map(card)}</div>;

  return (
    <Page>
      {activeMatch && (
        <>
          <div data-still><Scoreboard mine={{ team: myTeamId, league: lg, seed: seedOf(myTeamId) }} theirs={{ team: activeOpponentId, league: lg, seed: seedOf(activeOpponentId) }} score={[scoreA, scoreB]} /></div>
          <Band inner="py-4 web:py-3.5 flex flex-col-reverse web:flex-row web:items-center gap-4 web:gap-12">
            <div className="web:w-[700px] shrink-0">{main}
              <div data-still className="web:hidden">{under(action)}</div>
            </div>
            <div data-still className="flex-1 min-w-0" aria-live="polite">
              <Title size={54} phone={27}>{heading}</Title>
              {/* On a phone it's over the cards, so it always has room for three lines and they stay where they are. */}
              <p className="mt-1.5 web:mt-2.5 max-web:min-h-[3lh] text-[16px] web:text-[20px] leading-[1.42] font-semibold">{say(line)}</p>
              <div className="max-web:hidden">{under(action)}</div>
            </div>
          </Band>
        </>
      )}
      <div data-still><PlayoffBracket playoffs={playoffs} player={player} /></div>
    </Page>
  );
}
