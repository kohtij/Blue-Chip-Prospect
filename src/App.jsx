import  { useState, useEffect, useCallback, useRef } from 'react';

import { nhlTeams, ohlTeams, whlTeams, qmjhlTeams, ushlTeams, shlTeams, liigaTeams, j20Teams, u20Teams, ncaaTeams, nationalities, juniorLeagues, euroLeagues, getTeamData, teamAccent, getOpponentPool, setClubMoves } from './data/teams';
import { skaterTrainingPool, goalieTrainingPool } from './data/economy';
import { suitsPlayer } from './data/archetypes';
import { isDefence } from './utils/production';
import {
  elcYears, getFanTier, recomputeOvr, statBucketOf
} from './utils/gameHelpers';
import { createDraftClass } from './utils/peers';
import { newWorld, openWorld, seasonsOf, worldTimes } from './utils/world';
import { drawRelative } from './handlers/summer/relatives';
import { warmImages } from './utils/images';
import { elcBonuses } from './utils/bonuses';
import { careerAwardList } from './utils/awardList';
import { withOfferPerks } from './data/offerPerks';
import {
  makeInitialPlayer, getRole,
  MASTER_ACHIEVEMENTS, getJournalistsForLeague, getTrainingQuality
} from './utils/appHelpers';

import TeamLogo from './components/TeamLogo';
import CareerPanel from './components/CareerPanel';
import Dashboard from './components/Dashboard';
import { juniorDraftHistory } from './utils/juniorDrafts';
import { AppContext } from './AppContext';
import CreationScreen from './screens/CreationScreen';
import ErrorBoundary from './components/ErrorBoundary';

import { advanceToOffseason as _advanceToOffseason } from './handlers/advanceToOffseason';
import { handleTrain as _handleTrain } from './handlers/handleTrain';
import { runPostSeasonFlow as _runPostSeasonFlow } from './handlers/runPostSeasonFlow';
import { handleGridClick as _handleGridClick } from './handlers/handleGridClick';
import { generateOffers as _generateOffers } from './handlers/generateOffers';
import { handleEventChoice as _handleEventChoice } from './handlers/handleEventChoice';
import { checkPlayoffs as _checkPlayoffs } from './handlers/checkPlayoffs';
import { handleDraftDay as _handleDraftDay } from './handlers/draftDay';
import {
  handlePressAnswer as _handlePressAnswer,
  handleEndPress as _handleEndPress
} from './handlers/pressConference';
import {
  triggerMinigame as _triggerMinigame,
  handleMinigameChoice as _handleMinigameChoice,
  handleInteractiveResult as _handleInteractiveResult
} from './handlers/minigameFlow';
import { checkEarlyDemotion as _checkEarlyDemotion } from './handlers/earlyDemotion';
import { proceedFromPlayoffs as _proceedFromPlayoffs } from './handlers/proceedFromPlayoffs';
import {
  signContract as _signContract,
  handleArbitration as _handleArbitration,
  startNegotiation as _startNegotiation,
  finishNegotiation as _finishNegotiation,
  startHoldout as _startHoldout
} from './handlers/contractSigning';
import { proceedToNextScreen as _proceedToNextScreen } from './handlers/proceedToNextScreen';
import { elcSalaryFor, seasonYear } from './utils/season';
import { clearSave, readSave, writeSave } from './utils/save';
import { challengeProgress, challengeStart, fileChallenge } from './utils/challenges';
import { openWhole } from './utils/store';
import { withClub } from './utils/clubs';
import { VERSION } from './version';
import { makeCoachRecord } from './coach/record';
import { hire as hireStaff, itemOf, letGo as letGoStaff, summerGroupTier } from './utils/staff';
import { buyClub, sellClub } from './utils/juniorClub';
import { buildOn } from './utils/legacyBuys';
import { fanGain } from './utils/fame';
import { lazyScreen, preloadScreens } from './utils/lazyScreen';

// Loaded when first needed, and in the background before that. See
// utils/lazyScreen.js.
const PressScreen = lazyScreen(() => import('./screens/PressScreen'));
const CombineScreen = lazyScreen(() => import('./screens/CombineScreen'));
const DraftScreen = lazyScreen(() => import('./screens/DraftScreen'));
const PreseasonScreen = lazyScreen(() => import('./screens/PreseasonScreen'));
const EventScreen = lazyScreen(() => import('./screens/EventScreen'));
const MinigameScreen = lazyScreen(() => import('./screens/MinigameScreen'));
const MemorialCupScreen = lazyScreen(() => import('./screens/MemorialCupScreen'));
const NegotiationScreen = lazyScreen(() => import('./screens/NegotiationScreen'));
const AllStarScreen = lazyScreen(() => import('./screens/AllStarScreen'));
const Store = lazyScreen(() => import('./components/Store'));
const ShootoutGame = lazyScreen(() => import('./components/ShootoutGame'));
const FaceoffGame = lazyScreen(() => import('./components/FaceoffGame'));
const CreaseGame = lazyScreen(() => import('./components/CreaseGame'));
const FilmRoomGame = lazyScreen(() => import('./components/FilmRoomGame'));
const DeflectionGame = lazyScreen(() => import('./components/DeflectionGame'));
const ShotBlockGame = lazyScreen(() => import('./components/ShotBlockGame'));
const BreakawayGame = lazyScreen(() => import('./components/BreakawayGame'));
const OneTimerGame = lazyScreen(() => import('./components/OneTimerGame'));
const ZoneBattleGame = lazyScreen(() => import('./components/ZoneBattleGame'));
const OpenIceHitGame = lazyScreen(() => import('./components/OpenIceHitGame'));
const DekeGame = lazyScreen(() => import('./components/DekeGame'));
const ReboundGame = lazyScreen(() => import('./components/ReboundGame'));
const BreakoutGame = lazyScreen(() => import('./components/BreakoutGame'));
const ScreenedShotGame = lazyScreen(() => import('./components/ScreenedShotGame'));
const RetirementScreen = lazyScreen(() => import('./screens/RetirementScreen'));
const ArbitrationScreen = lazyScreen(() => import('./screens/ArbitrationScreen'));
const TradeDeadlineScreen = lazyScreen(() => import('./screens/TradeDeadlineScreen'));
const IntlTournamentScreen = lazyScreen(() => import('./screens/IntlTournamentScreen'));
const RecapScreen = lazyScreen(() => import('./screens/RecapScreen'));
const PlayoffsScreen = lazyScreen(() => import('./screens/PlayoffsScreen'));
const PastCareer = lazyScreen(() => import('./screens/PastCareer'));
const TransferScreen = lazyScreen(() => import('./screens/TransferScreen'));
const CoachApp = lazyScreen(() => import('./coach/CoachApp'));
const CoachDashboard = lazyScreen(() => import('./coach/CoachDashboard'));
const CoachCareerCard = lazyScreen(() => import('./coach/CoachDashboard').then(m => ({ default: m.CoachCareerCard })));
// For testing: ?coach in the address skips straight to coaching, only under
// npm run dev:coach:quick. The built game drops it.
const SKIP_TO_COACH = import.meta.env.MODE === 'coach' && new URLSearchParams(window.location.search).has('coach');

function App() {
  const [screen, setScreen] = useState('creation');

  const [unlockedAchievements, setUnlockedAchievements] = useState(() => {
    try { return JSON.parse(localStorage.getItem('hockey_career_achievements')) || []; } 
    catch { return []; }
  });

  const [achievementToast, setAchievementToast] = useState(null);

  const unlockAchievement = useCallback((id) => {
    setTimeout(() => {
      setUnlockedAchievements(prev => {
        if (prev.includes(id)) return prev;
        const updated = [...prev, id];
        try { 
          localStorage.setItem('hockey_career_achievements', JSON.stringify(updated)); 
        } catch (error) {
          console.error("Failed to save achievements", error);
        }
        const masterObj = MASTER_ACHIEVEMENTS.find(a => a.id === id);
        if (masterObj) {
          setAchievementToast(masterObj);
          setTimeout(() => setAchievementToast(null), 4000);
        }
        return updated;
      });
    }, 0);
  }, []);

  useEffect(() => {
    if (unlockedAchievements.length >= 40) setTimeout(() => unlockAchievement('the_idol'), 0);
  }, [unlockedAchievements, unlockAchievement]);


  const [isShopOpen, setIsShopOpen] = useState(false);
  // On a phone the player card sits collapsed above the game: who you are and
  // your attributes, with the rest a tap away. Desktop always shows it all.
  const [sheetOpen, setSheetOpen] = useState(false);
  const [negotiation, setNegotiation] = useState(null);
  const [activeTrainings, setActiveTrainings] = useState([]);
  const [activeEvent, setActiveEvent] = useState(null);
  const [activeMinigame, setActiveMinigame] = useState(null);
  const [minigameStarted, setMinigameStarted] = useState(false);
  const [activePress, setActivePress] = useState({ journalists: [], questions: [], currentQ: 0, answers: [] });
  const [minigameContext, setMinigameContext] = useState('season');
  const [seasonEvents, setSeasonEvents] = useState([]);
  const [eventFeedback, setEventFeedback] = useState('');
  const [statChanges, setStatChanges] = useState(null);
  const [seasonRecap, setSeasonRecap] = useState(null);
  const [freeAgencyOffers, setFreeAgencyOffers] = useState([]);
  const [hasDemandedTrade, setHasDemandedTrade] = useState(false);
  const [playoffs, setPlayoffs] = useState({ bracket: [], activeRoundIndex: 0, overallStatus: 'playing' });
  const [memCup, setMemCup] = useState({ round: 0, status: 'playing' });
  const [pendingPlayoffs, setPendingPlayoffs] = useState(null);
  const [pendingSeasonResult, setPendingSeasonResult] = useState(null);
  const [arbState, setArbState] = useState(null);

  const [combinePhase, setCombinePhase] = useState(1);
  // Where a screen that plays out in steps has got to: the World Juniors and
  // the other tournaments, the All-Star weekend and the combine. Saved with
  // the career, so Continue puts him back at the same step with the same
  // results, rather than starting the tournament again. { kind, key, data },
  // where key ties it to one tournament or one weekend.
  const [screenProgress, setScreenProgress] = useState(null);
  const [combineScore, setCombineScore] = useState(0);
  const minigameLockedRef = useRef(false);

  const [player, setPlayerState] = useState(() => (SKIP_TO_COACH
    ? { ...makeInitialPlayer(), name: 'Test Coach', nat: 'CAN', pos: 'C', startLeague: 'OHL' }
    : makeInitialPlayer()));

  // ONE LIVE COPY OF THE PLAYER.
  //
  // React applies a setPlayer on the next render, so a handler that changes
  // the player and then hands on to another (the summer to the season, a
  // result to the next screen) would otherwise give the next one the player
  // from before the change, and anything that next one writes back would wipe
  // it. Every change goes through here instead: it's worked out at once
  // against the latest player, kept in playerRef, and then given to React to
  // draw. Every handler reads the player from playerRef (ctx.player below),
  // so each step sees what the last step did, however quickly they follow.
  const playerRef = useRef(player);
  const setPlayer = useCallback((update) => {
    const next = typeof update === 'function' ? update(playerRef.current) : update;
    playerRef.current = next;
    setPlayerState(next);
  }, []);

  // The crests he's about to see, fetched while nothing else is happening:
  // every club in his league, and the NHL's. A standings line, a bracket or a
  // draft board then draws its logos straight away instead of one by one.
  useEffect(() => {
    if (!player?.league) return;
    const clubs = (getOpponentPool(player.league) || []).map(t => t.logo);
    const nhl = (nhlTeams || []).map(t => `/img/nhl/logos/nhl/svg/${t.id}_dark.svg`);
    warmImages([...clubs, ...nhl]);
  }, [player?.league]);
  // The rest of the game's screens, fetched once the first one is up.
  useEffect(() => { preloadScreens(); }, []);
  // Which clubs promotion and relegation have moved, for every pool the game
  // reads. Set during render rather than in an effect, so a loaded save never
  // draws a frame with last year's leagues. Cheap, and a no-op when unchanged.
  setClubMoves(player.clubMoves);

  useEffect(() => {
    if (screen !== 'recap' || !seasonRecap) return;
    const awardsList = seasonRecap.awards || [];
    if (awardsList.includes('Hart Trophy')) unlockAchievement('hart');
    if (awardsList.includes('Vezina Trophy')) unlockAchievement('vezina');
    if (awardsList.includes('Norris Trophy')) unlockAchievement('norris');
    if (awardsList.includes('Calder Trophy')) unlockAchievement('calder');
    if (awardsList.includes('Art Ross Trophy')) unlockAchievement('art_ross');
    if (awardsList.includes('Maurice Richard Trophy')) unlockAchievement('richard');
    if (awardsList.includes('Conn Smythe Trophy')) unlockAchievement('conn_smythe');
    if (awardsList.includes('Ted Lindsay Award')) unlockAchievement('ted_lindsay');
    if (awardsList.some(x => String(x).includes('Selke'))) unlockAchievement('selke');
    if (awardsList.includes('Lady Byng Memorial Trophy')) unlockAchievement('lady_byng');
    if (awardsList.includes('William M. Jennings Trophy')) unlockAchievement('jennings');
    if (awardsList.includes('Bill Masterton Memorial Trophy')) unlockAchievement('masterton');
    if (awardsList.includes('King Clancy Memorial Trophy')) unlockAchievement('clancy');
    if (awardsList.includes('Mark Messier Leadership Award')) unlockAchievement('messier');
    if (seasonRecap.g >= 50) unlockAchievement('fifty_goal_season');
    if ((seasonRecap.g || 0) + (seasonRecap.a || 0) >= 100) unlockAchievement('hundred_pt_season');
    if (seasonRecap.sho >= 8) unlockAchievement('shutout_king');
  }, [screen, seasonRecap, unlockAchievement]);

  // EVERY NEW SCREEN OPENS AT THE TOP.
  //
  // The button that moves the game on sits at the bottom of a long page, so a
  // change of screen, or a new event on the event screen (which is reused from
  // one event to the next), puts the view back at the top before anything else
  // is read.
  //
  // Desktop only. On a phone the jump reads as the page being dragged up under
  // your thumb, and a phone screen is short enough not to need it. A mouse and
  // a hover state is the test, rather than a width, so a narrow desktop window
  // still gets it and a large tablet does not.
  useEffect(() => {
    const isDesktop = () => {
      try { return window.matchMedia('(hover: hover) and (pointer: fine)').matches; }
      catch { return false; }
    };
    if (!isDesktop()) return;
    try { window.scrollTo({ top: 0, left: 0, behavior: 'instant' }); }
    catch { window.scrollTo(0, 0); }
  }, [screen, activeEvent]);

  // WHERE FOCUS GOES WHEN THE SCREEN CHANGES.
  //
  // Almost every button in the game replaces the screen it is on, so the
  // button that had focus disappears and the browser drops focus back to the
  // top of the page. A keyboard user would have to tab through the whole
  // player card again to reach the new choices, and a screen reader would say
  // nothing about the new screen. So focus moves to the new screen's heading,
  // without scrolling, and only when it was actually lost: a press inside the
  // player card that leaves the screen alone keeps its place.
  const mainRef = useRef(null);
  useEffect(() => {
    const el = document.activeElement;
    if (el && el !== document.body && document.contains(el)) return;
    const main = mainRef.current;
    if (!main) return;
    // The screen's own title, not the hidden page title above it.
    const target = main.querySelector('h1:not(.sr-only), h2, h3') || main;
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    try { target.focus({ preventScroll: true }); } catch { /* nothing to focus */ }
  }, [screen, activeEvent]);

  useEffect(() => {
    if (player.fanStatus >= 1000) unlockAchievement('franchise_legend');
    if (player.fanStatus >= 400)  unlockAchievement('local_hero');
  }, [player.fanStatus, unlockAchievement]);

  useEffect(() => {
    const e = player.stats?.earnings || 0;
    if (e >= 100000000) unlockAchievement('hundred_mil');
    if (e >= 50000000)  unlockAchievement('fifty_mil');
  }, [player.stats?.earnings, unlockAchievement]);

  useEffect(() => {
    const hist = player.seasonHistory || [];
    const seasonsPlayed = player.stats?.seasonsPlayed || 0;
    // Underdog Story is for a man nobody wanted. A generational talent who
    // slipped through the draft is a lot of things, and an underdog is not one
    // of them.
    if (player.ovr >= 75 && !player.draftTeam && !player.rights && !player.isGenerational
        && seasonsPlayed >= 1) unlockAchievement('undrafted_star');
    if (seasonsPlayed >= 15) unlockAchievement('iron_man');

    const teamCounts = {};
    hist.forEach(s => { if (s.team) teamCounts[s.team] = (teamCounts[s.team] || 0) + 1; });
    if (Object.values(teamCounts).some(c => c >= 10)) unlockAchievement('one_club_man');

    let currentStreak = 0, streakTeam = null;
    for (let i = 0; i < hist.length; i++) {
      if (hist[i]?.titleWon && (hist[i]?.titleLeague || hist[i]?.league) === 'NHL') {
        if (streakTeam === hist[i].team) {
           currentStreak++;
           if (currentStreak >= 3) { unlockAchievement('back_to_back'); break; } 
        } else { currentStreak = 1; streakTeam = hist[i].team; }
      } else { currentStreak = 0; streakTeam = null; }
    }
  }, [player.draftTeam, player.isGenerational, player.ovr, player.rights, player.seasonHistory, player.stats?.seasonsPlayed, unlockAchievement]);

  useEffect(() => {
    if (screen !== 'retirement') return;
    const titles = player.stats?.titles || 0;
    // Every honour, once each, season trophies included.
    const trophyCount = careerAwardList({ stats: player.stats, seasonHistory: player.seasonHistory }).length;
    if (titles >= 3 && trophyCount >= 5) unlockAchievement('hall_of_fame');
    if (player.age > 38 && player.league === 'NHL') unlockAchievement('veteran_retirement');
  }, [player.age, player.league, player.stats, player.seasonHistory, screen, unlockAchievement]);

  // HIS CHALLENGE, if this career is one. Looked at after every change, so
  // whatever finishes it, the career knows.
  const challengeAt = screen === 'creation' || screen === 'past-career' ? null
    : challengeProgress(player, screen === 'retirement' || player.coach?.phase === 'retired')?.state;
  useEffect(() => {
    const c = playerRef.current.challenge;
    if (!challengeAt || !c || c.state === 'done' || c.state === challengeAt) return;
    setPlayer(p => ({ ...p, challenge: { ...c, state: challengeAt } }));
    if (challengeAt !== 'done') return;
    const { id, name, goal } = challengeProgress(playerRef.current);
    fileChallenge(id, playerRef.current.name);
    setAchievementToast({ label: 'Challenge done', icon: '🏅', name, desc: goal });
    setTimeout(() => setAchievementToast(null), 4000);
  }, [challengeAt, setPlayer]);

  useEffect(() => {
    if (screen === 'playoffs') document.title = "Blue Chip Prospect | Playoffs";
    else if (screen === 'transfer') document.title = "Blue Chip Prospect | Free Agency";
    else document.title = "Blue Chip Prospect";
  }, [screen]);

  const newCareer = (who, first) => {
    clearSave();
    setSavedCareer(null);
    setPlayer(who);
    setSeasonRecap(null);
    setActiveEvent(null);
    setPendingPlayoffs(null);
    setSeasonEvents([]);
    setScreenProgress(null);
    setScreen(first);
  };
  const handleNewGame = () => newCareer(makeInitialPlayer(), 'creation');

  const safeJuniorLeagues = juniorLeagues || [];
  const safeEuroLeagues = euroLeagues || [];
  const safeNationalities = nationalities || [];
  const currentYear = seasonYear(player);
  const isJunior = safeJuniorLeagues.includes(player.league);
  // The European men's leagues are professional, so they count as pro seasons.
  const isAmateur = isJunior || player.league === 'NCAA';
  const isAHL = player.league === 'AHL';
  const lgKey = statBucketOf(player.league, player.age);

  const [pressAnswerKeys, setPressAnswerKeys] = useState([]);

  // THE SAVE. Everything a career needs to pick up where it left off is written
  // to the browser a moment after it changes, and straight away when the tab
  // is hidden, which is the last chance iOS gives before closing it. A finished
  // career is forgotten, since the retirement screen has already filed it.
  const [savedCareer, setSavedCareer] = useState(readSave);
  const latestSave = useRef(null);
  useEffect(() => {
    if (screen === 'retirement') { latestSave.current = null; clearSave(); return undefined; }
    // An old career being looked at isn't the one being played.
    if (screen === 'creation' || screen === 'past-career') { latestSave.current = null; return undefined; }
    latestSave.current = {
      screen, player, negotiation, activeTrainings, activeEvent, activeMinigame, activePress,
      minigameContext, seasonEvents, eventFeedback, statChanges, seasonRecap, freeAgencyOffers,
      hasDemandedTrade, playoffs, memCup, pendingPlayoffs, pendingSeasonResult, arbState,
      combinePhase, combineScore, pressAnswerKeys, screenProgress
    };
    const t = setTimeout(() => writeSave(latestSave.current), 300);
    return () => clearTimeout(t);
  }, [screen, player, negotiation, activeTrainings, activeEvent, activeMinigame, activePress,
      minigameContext, seasonEvents, eventFeedback, statChanges, seasonRecap, freeAgencyOffers,
      hasDemandedTrade, playoffs, memCup, pendingPlayoffs, pendingSeasonResult, arbState,
      combinePhase, combineScore, pressAnswerKeys, screenProgress]);
  useEffect(() => {
    const flush = () => { if (document.visibilityState === 'hidden' && latestSave.current) writeSave(latestSave.current); };
    document.addEventListener('visibilitychange', flush);
    return () => document.removeEventListener('visibilitychange', flush);
  }, []);

  // A finished career, opened from the Hall of Records.
  const [pastCareer, setPastCareer] = useState(null);
  const openPastCareer = async (id) => {
    const past = await openWhole(id);
    if (!past) return;
    setPastCareer(past);
    setScreen('past-career');
  };

  // Picks the saved career back up, on the screen it was saved on. A live play
  // that was under way goes back to its brief.
  const continueCareer = async () => {
    const s = savedCareer?.state;
    if (!s?.player) return;
    // The world he left is read in first. A career from before there was one
    // gets one now.
    const world = await openWorld(s.player);
    setPlayer({ ...s.player, world: world || newWorld(seasonsOf(s.player)) });
    setNegotiation(s.negotiation ?? null);
    setActiveTrainings(s.activeTrainings || []);
    setActiveEvent(s.activeEvent ?? null);
    setActiveMinigame(s.activeMinigame ?? null);
    setMinigameStarted(false);
    minigameLockedRef.current = false;
    if (s.activePress) setActivePress(s.activePress);
    setMinigameContext(s.minigameContext || 'season');
    setSeasonEvents(s.seasonEvents || []);
    setEventFeedback(s.eventFeedback || '');
    setStatChanges(s.statChanges ?? null);
    setSeasonRecap(s.seasonRecap ?? null);
    setFreeAgencyOffers(s.freeAgencyOffers || []);
    setHasDemandedTrade(!!s.hasDemandedTrade);
    if (s.playoffs) setPlayoffs(s.playoffs);
    if (s.memCup) setMemCup(s.memCup);
    setPendingPlayoffs(s.pendingPlayoffs ?? null);
    setPendingSeasonResult(s.pendingSeasonResult ?? null);
    setArbState(s.arbState ?? null);
    setCombinePhase(s.combinePhase ?? 1);
    setCombineScore(s.combineScore ?? 0);
    setPressAnswerKeys(s.pressAnswerKeys || []);
    setScreenProgress(s.screenProgress ?? null);
    setSavedCareer(null);
    setScreen(s.screen || 'preseason');
  };

  useEffect(() => {
    const q = activePress.questions[activePress.currentQ];
    if (!q) { setTimeout(() => setPressAnswerKeys([]), 0); return; }
    const keys = ['professional', 'passionate', 'humble', 'cocky'].filter(k => q.answers[k]);
    setTimeout(() => setPressAnswerKeys(keys.sort(() => 0.5 - Math.random())), 0);
  }, [activePress.currentQ, activePress.questions]);
  
  const generateTraining = useCallback((pos, contextPlayer = null) => {
    const activePool = pos === 'G' ? goalieTrainingPool || [] : skaterTrainingPool || [];
    const commons = activePool.filter(t => t.rarity === 'Common');
    const rares = activePool.filter(t => t.rarity === 'Rare');
    const epics = activePool.filter(t => t.rarity === 'Epic');

    const quality = getTrainingQuality(contextPlayer);
    // 5% Epic and 15% Rare per draw is the floor, which is what a junior gets.
    // The slope on top is deliberately shallow, so an NHL star notices the
    // difference without living on Epics.
    const epicCut = 0.965 - (0.02 * quality);
    const rareCut = 0.818 - (0.05 * quality);

    const drawByRarity = () => {
      const roll = Math.random();
      let pool = commons;
      if (roll > epicCut && epics.length) pool = epics;
      else if (roll > rareCut && rares.length) pool = rares;
      if (!pool.length) pool = activePool;
      return pool[Math.floor(Math.random() * pool.length)];
    };

    // Built inside the setter so the hand that was on screen last season is
    // known without extra state.
    setActiveTrainings(previousHand => {
      const previousIds = (previousHand || []).map(c => c.id);
      const hand = [];
      let tries = 0;

      const tryPush = (card, avoidPrevious) => {
        if (!card) return false;
        if (hand.find(c => c.id === card.id)) return false;
        if (avoidPrevious && previousIds.includes(card.id)) return false;
        const statKeys = Object.keys(card.effect || {}).filter(k => k !== 'stamina' && k !== 'fanStatus');
        const mainStat = statKeys.length > 0 ? statKeys[0] : null;
        const alreadyHasStat = mainStat ? hand.some(c => Object.keys(c.effect || {}).includes(mainStat)) : false;
        if (alreadyHasStat) return false;
        hand.push(card);
        return true;
      };

      // A summer group he paid for guarantees one or two of the stronger
      // cards. See summerGroupTier in utils/staff.
      const strong = summerGroupTier(contextPlayer);
      for (let t = 0; hand.length < strong && t < 40; t++) {
        const pool = epics.length && Math.random() < 0.25 ? epics : rares;
        if (pool.length) tryPush(pool[Math.floor(Math.random() * pool.length)], t < 20);
      }

      while (hand.length < 3 && tries < 60) {
        tries++;
        if (!commons.length && !rares.length && !epics.length) break;
        tryPush(drawByRarity(), true);
      }

      // Allow last season's cards back in rather than ever handing out fewer
      // than three options. This still rolls rarity: drawing flat from the pool
      // here handed out a Rare a third of the time, and that pushed the real
      // Epic and Rare rates well above the intended odds.
      let relaxed = 0;
      while (hand.length < 3 && relaxed < 60) {
        relaxed++;
        tryPush(drawByRarity(), false);
      }
      while (hand.length < 3) {
        const fallbackCard = commons[Math.floor(Math.random() * commons.length)];
        if (!hand.find(c => c.id === fallbackCard.id)) hand.push(fallbackCard);
      }
      // One of the three always suits the kind of player he is. When luck
      // didn't deal one, a card makes way for one of its own rarity.
      if (!hand.some(c => suitsPlayer(c, contextPlayer))) {
        for (const [i, out] of [...hand.entries()].sort(() => Math.random() - 0.5)) {
          const main = (c) => Object.keys(c.effect)[0];
          const fits = activePool.filter(c => c.rarity === out.rarity && suitsPlayer(c, contextPlayer)
            && !hand.some(h => h !== out && main(h) === main(c)));
          if (!fits.length) continue;
          hand[i] = fits[Math.floor(Math.random() * fits.length)];
          break;
        }
      }
      return hand;
    });
  }, []);

  const handleStart = useCallback(() => {
    let lg = player.startLeague;
    let currentNat = player.nat;

    if (!lg || lg === 'RANDOM' || lg === 'ANY') {
       const possibleLeagues = ['OHL', 'WHL', 'QMJHL', 'USHL', 'J20', 'U20', 'J18', 'U18', 'MHL'];
       lg = possibleLeagues[Math.floor(Math.random() * possibleLeagues.length)];
    }

    // Every league a career can start in needs its own pool here. Without one
    // the player falls through to the OHL and is handed a club his league
    // doesn't have, with no name or crest that match it.
    const START_POOLS = {
      OHL: ohlTeams, WHL: whlTeams, QMJHL: qmjhlTeams, USHL: ushlTeams,
      SHL: shlTeams, LIIGA: liigaTeams, J20: j20Teams, U20: u20Teams
    };
    let pool = START_POOLS[lg] || getOpponentPool(lg) || ohlTeams;
    pool = pool || [];
    
    // RULE: You must be American to play for the US National Team Development Program
    if (lg === 'USHL' && currentNat !== 'USA') {
        pool = pool.filter(t => t.id !== 'NTDP');
    }

    const startTeam = pool.length > 0 ? pool[Math.floor(Math.random() * pool.length)] : { id: 'UNK' };

    const isGen = Math.random() <= 0.02; 
    let bSht = 55, bSkt = 55, bPhy = 55, bIq = 55, bSta = 55;
    
    if (isGen) { bSht += 15; bSkt += 15; bPhy += 10; bIq += 20; bSta += 12; }
    if (player.pos === 'C') { bIq += 10; bSkt += 5; bSht -= 5; bPhy -= 5; bSta -= 5; }
    if (['LW', 'RW'].includes(player.pos)) { bSht += 10; bSkt += 5; bPhy -= 5; bIq -= 5; bSta -= 5; }
    if (isDefence(player.pos)) { bPhy += 10; bSta += 5; bIq += 5; bSkt -= 5; bSht -= 15; }
    if (player.pos === 'G') { bSht += 5; bSkt += 5; bPhy += 0; bIq -= 10; bSta -= 20; }

    const validReporters = getJournalistsForLeague(lg);
    const randomReporter = validReporters[Math.floor(Math.random() * validReporters.length)];

    let arch = '';
    if (player.pos === 'G') arch = (bSkt > bPhy && bSkt > bSht) ? 'Butterfly' : (bSht > bSkt && bSht > bPhy) ? 'Reflex' : 'Hybrid';
    else if (isDefence(player.pos)) arch = (bPhy > bSkt && bPhy > bSht) ? 'Shutdown' : (bSkt > bPhy && bSkt > bSht) ? 'Puck-Mover' : 'Two-Way';
    else arch = (bSht > bSkt && bSht > bIq) ? 'Sniper' : (bIq > bSht && bIq > bPhy) ? 'Playmaker' : (bPhy > bSht && bPhy > bSkt) ? 'Power Forward' : 'Two-Way';

    setPlayer(p => {
      const updated = {
        ...p, team: startTeam.id, league: lg, nat: currentNat, startLeague: lg, teamsPlayedFor: withClub([], startTeam.id, lg),
        shooting: bSht, skating: bSkt, physicality: bPhy, hockeyIQ: bIq, stamina: bSta,
        isGenerational: isGen, archetype: arch, storylines: { ...p.storylines, mediaNemesis: isGen ? 1 : 0 },
        // Hidden. Tilts every risky choice a little, for the whole career.
        // See withLuck in gameHelpers.
        luck: Math.floor(Math.random() * 101),
        nemesisName: isGen ? `${randomReporter.name} (${randomReporter.outlet})` : null,
        // The rest of your year group, created once, here, and aged alongside
        // you for the next twenty seasons. They are the other names on the
        // trophies and what a career is measured against.
        peers: createDraftClass(p.age || 16, 28, p.pos, p.leagueState),
        world: newWorld(),
        // A brother, a father or an uncle in the game, once in a while.
        family: drawRelative({ name: p.name, nat: currentNat }),
        leagueState: {}
      };
      const ovr = recomputeOvr(updated);
      // The CHL and USHL drafts he went through before the game starts. Kept,
      // not shown. See utils/juniorDrafts.js.
      const junior = juniorDraftHistory({ nat: currentNat, league: lg, team: startTeam.id, ovr, age: p.age || 16 });
      return { ...updated, ovr, ...junior };
    });
    
    generateTraining(player.pos, player);
    setSeasonEvents([]);

    if (isGen) {
       setActiveEvent({
         title: '🌟 THE CHOSEN ONE',
         desc: `Scouts have been talking about you since you were fourteen. You're sixteen now, and you're being compared to Crosby, McDavid and Celebrini. Every shift you play from here gets watched by thousands.`,
         choices: [{ label: 'Embrace the expectations', isRisky: false, feedback: 'Somebody is going to build a franchise around you. You may as well get used to the cameras.', effect: { fanStatus: 200, ovr: 0, money: 50000 }, action: 'GEN_REVEAL' }],
         // Not an offseason beat. This fires at creation, before a single game has
         // been played, and tagging it as one dropped a sixteen-year-old into a
         // training camp roster battle before he had picked his first training card.
         isIntroEvent: true
       });
       setScreen('event');
    } else setScreen('preseason');
  }, [generateTraining, player, setPlayer]);

  // One of the ten challenges (utils/challenges): a career that's already
  // under way, or a coach with a job. He keeps the name that was typed in.
  const startChallenge = (id) => {
    const who = challengeStart(id, player.name);
    newCareer(who, who.coach ? 'coach' : 'preseason');
    if (!who.coach) generateTraining(who.pos, who);
  };

  // Straight to the bench at 30, without a playing career in the game. He's an
  // ex-player nobody remembers, so he starts with no head start on reputation,
  // and nobody from a draft year of his own to follow. CoachApp makes him his
  // first offers.
  const startCoaching = (archetype) => {
    setPlayer(p => ({
      ...p, age: 30, team: null, league: null, peers: [], world: newWorld(), leagueState: {},
      coach: { ...makeCoachRecord({ fanStatus: 0, year: seasonYear(p), archetype }), direct: true }
    }));
    setScreen('coach');
  };

  const handleDraftDay = (...args) => _handleDraftDay(app)(...args);

  const handleDraftChoice = useCallback((choice) => {
     const draftedBy = seasonRecap?.draftedBy;
     const actionName = typeof choice === 'string' ? choice : (choice?.action || String(choice));

     if (actionName === 'ELC' && draftedBy) {
       setPlayer(p => ({ ...p, signedNhl: true, team: draftedBy.id, league: 'NHL', teamsPlayedFor: withClub(p.teamsPlayedFor, draftedBy.id, 'NHL'), contract: { salary: elcSalaryFor(currentYear), years: elcYears(p.age), role: getRole(elcSalaryFor(currentYear), p), bonuses: elcBonuses(p.pos), nhl: true, elc: true } }));
       setEventFeedback("You signed your ELC and are heading to your first NHL training camp.");
     } else if (actionName === 'EXPLORE_OPTIONS' || actionName === 'EXPLORE' || actionName === 'DECLINE') {
       let offers = [];
       let ncaaPool = ncaaTeams ? [...ncaaTeams].sort(() => 0.5 - Math.random()) : [];
       const numNcaa = Math.floor(Math.random() * 2) + 2; 
       for (let i = 0; i < numNcaa; i++) {
           if(ncaaPool[i]) offers.push({ team: ncaaPool[i].id, league: 'NCAA', type: 'SCHOLARSHIP', salary: Math.floor(Math.random() * 50000) + 25000, years: 4, role: 'Top Prospect', fanHit: 15, state: 'College Program', nmc: false });
       }
       let euroPool = [...(shlTeams||[]), ...(liigaTeams||[])].sort(() => 0.5 - Math.random());
       const numEuro = Math.floor(Math.random() * 2) + 1;
       for (let i = 0; i < numEuro; i++) {
           if(euroPool[i]) {
               const lg = (shlTeams||[]).find(t => t.id === euroPool[i].id) ? 'SHL' : 'LIIGA';
               offers.push({ team: euroPool[i].id, league: lg, type: 'PRO CONTRACT', salary: Math.floor(Math.random() * 40000) + 40000, years: 1, role: 'Pro Roster', fanHit: 5, state: 'European Pro', nmc: false });
           }
       }
       // This is a real fork in a career, so the programmes and clubs on offer
       // need something to tell them apart besides the cheque. A college offer
       // here is weighted toward perks, because being recruited means being
       // wanted.
       setFreeAgencyOffers(
         offers
           .map(o => withOfferPerks(o, o.league === 'NCAA' ? { minPerks: 1, maxPerks: 3, maxFlaws: 2, pos: player.pos } : { maxPerks: 2, maxFlaws: 2, pos: player.pos }))
           .sort((a, b) => b.salary - a.salary)
       );
       setScreen('transfer');
       return;
     } else if (actionName === 'UNDRAFTED') {
       setEventFeedback(`You went back to ${player.league} with something to prove.`);
     } else {
       setEventFeedback(`You decided to return to ${player.league} for another year of development.`);
     }
     
     // The draft is one beat in the middle of the summer. This screen hands
     // out a training card of its own while the offseason is still parked with
     // a training beat ahead of it, so the card is marked as given and the
     // rest of the summer doesn't offer a second one.
     if (player.offseason) {
       setPlayer(p => ({ ...p, offseason: { ...p.offseason, trainingGiven: true } }));
     }
     generateTraining(player.pos, player);
     setScreen('preseason');
  }, [currentYear, generateTraining, player, seasonRecap?.draftedBy, setPlayer]);

  const handlePressAnswer = (...args) => _handlePressAnswer(app)(...args);

  const handleEndPress = (...args) => _handleEndPress(app)(...args);

  const resetMinigameLock = () => { minigameLockedRef.current = false; };

  const triggerMinigame = (...args) => _triggerMinigame(app)(...args);


  const handleMinigameChoice = (...args) => _handleMinigameChoice(app)(...args);

  const handleInteractiveResult = (...args) => _handleInteractiveResult(app)(...args);

  // A player always carries these. A React synthetic event never does, so this
  // tells the two apart without trusting the call site.
  const isPlayerObject = (v) =>
    Boolean(v) && typeof v === 'object' && !v.nativeEvent &&
    typeof v.age === 'number' && typeof v.pos === 'string';

  const advancePlayoffRound = () => setPlayoffs(p => ({ ...p, activeRoundIndex: Math.min((p.bracket?.length || 1) - 1, p.activeRoundIndex + 1) }));

  const ctx = {
    get player() { return playerRef.current; },
    playoffs, seasonRecap, isAmateur, currentYear,
    safeEuroLeagues, safeJuniorLeagues, safeNationalities, activeEvent, minigameContext,
    setActiveEvent, setActivePress, setEventFeedback, setFreeAgencyOffers,
    setHasDemandedTrade, setMinigameContext, setPendingPlayoffs,
    setPendingSeasonResult, setPlayer, setPlayoffs, setScreen,
    setSeasonEvents, setSeasonRecap, setStatChanges,
    unlockAchievement, triggerMinigame, generateTraining,
  };

  // Takes an optional player: one the caller has just built (a contract signed,
  // an event resolved). It becomes the live player before the summer reads it.
  const advanceToOffseason = (maybePlayer = null) => {
    // Both of these take an OPTIONAL player, which makes them look like event
    // handlers, so `onClick={advanceToOffseason}` type-checks fine and would
    // hand React's click event in as the player. Call them with a player or
    // with nothing.
    // A player handed in is the one the caller has just made, so it becomes
    // the live one and the summer reads it through ctx like everything else.
    const overridePlayer = isPlayerObject(maybePlayer) ? maybePlayer : null;
    if (overridePlayer && overridePlayer !== playerRef.current) setPlayer(overridePlayer);
    const p0 = playerRef.current;
    const offCtx = ctx;

    // The offseason is re-entered after each of its beats resolves, so the
    // new-year reset below must only run when the summer is starting.
    // Re-running it would wipe the events the offseason has already produced.
    // Ageing out of amateur hockey is the summer's business (draftRights), where
    // a drafted player gets his club's entry-level offer first.
    if (p0.offseason) { _advanceToOffseason(offCtx); return; }

    // RESET POST-SEASON STATE FOR THE NEW YEAR
    setPlayoffs({ bracket: [], activeRoundIndex: 0, overallStatus: 'playing' });
    setPendingPlayoffs(null);
    setPendingSeasonResult(null);
    setSeasonRecap(null);
    setSeasonEvents([]);

    _advanceToOffseason(offCtx);
  };
  // Takes an optional player for the same reason advanceToOffseason does.
  const handleTrain        = (t, overridePlayer = null) => {
    if (isPlayerObject(overridePlayer) && overridePlayer !== playerRef.current) setPlayer(overridePlayer);
    _handleTrain(ctx, t);
  };

  // Ends the year from wherever the last event left off. The All-Star break
  // and the deadline both happen inside the season, so anything shown at the
  // end of it hands off here rather than routing back to one of them.
  const finishSeason = (maybePlayer = null) => {
    // The same guard as advanceToOffseason: AllStarScreen wires this straight
    // to onClick, and the click event is not a player.
    const who = isPlayerObject(maybePlayer) ? maybePlayer : playerRef.current;
    const res = pendingSeasonResult;
    if (!res?.recap) { setScreen('recap'); return; }
    setSeasonRecap(res.recap);
    // Carried on the result because this is the one route into the post-season
    // that goes through a screen first, and the injury flag has to survive it.
    runPostSeasonFlow(who.age, who.ovr, res.playedLg || res.currentLg, res.playedTeam || res.currentTeam, res.madePlayoffs,
      seasonYear(who), res.recap.standings || 16, { sidelined: !!res.sidelined });
  };
  ctx.finishSeason = finishSeason;
  // These are declared after ctx, so they are attached rather than listed in
  // it. The offseason calls handleDraftDay for an over-ager.
  ctx.handleTrain = handleTrain;
  ctx.handleDraftDay = handleDraftDay;
  const checkEarlyDemotion = (...args) => _checkEarlyDemotion(app)(...args);

  const runPostSeasonFlow  = (pAge, pOvr, currentLg, currentTeam, madePlayoffs, nextYear, standings) =>
                             _runPostSeasonFlow(ctx, pAge, pOvr, currentLg, currentTeam, madePlayoffs, nextYear, standings);
  const handleGridClick    = (rIndex, mIndex, cIndex) => _handleGridClick(ctx, rIndex, mIndex, cIndex);
  const generateOffers     = (isTradeRequest = false, overrideTeam = null, overrideLeague = null, opts = {}) =>
                             _generateOffers(ctx, isTradeRequest, overrideTeam, overrideLeague, opts);
  const checkPlayoffs      = (currentLg, currentTeamId, standings, opts) => _checkPlayoffs(ctx, currentLg, currentTeamId, standings, opts);
  const handleEventChoice  = (choice) => _handleEventChoice(ctx, choice);

  const proceedFromPlayoffs = (...args) => _proceedFromPlayoffs(app)(...args);

  const handleEndMemCup = () => { setSeasonRecap(r => ({ ...r, memCupStatus: memCup.status })); setScreen('recap'); };

  const signContract = (...args) => _signContract(app)(...args);

  const handleArbitration = (...args) => _handleArbitration(app)(...args);

  const startNegotiation = (...args) => _startNegotiation(app)(...args);

  const finishNegotiation = (...args) => _finishNegotiation(app)(...args);

  const startHoldout = (...args) => _startHoldout(app)(...args);
  
  // THE STORE'S FOUR ACTIONS. See utils/staff and utils/juniorClub.
  const shop = {
    hire: (id) => {
      if (id === 'agency') unlockAchievement('agent_hired');
      else if (itemOf(id)?.shelf === 'staff') unlockAchievement('staff_hired');
      setPlayer(p => hireStaff(p, id));
    },
    letGo: (id) => setPlayer(p => letGoStaff(p, id)),
    buyClub: (team, league) => {
      unlockAchievement('luxury_buyer');
      setPlayer(p => buyClub(p, team, league));
    },
    sellClub: () => setPlayer(p => sellClub(p)),
    // A legacy buy (utils/legacyBuys). The rink is felt the day it opens: by
    // the fans for a player, in his reputation for a coach.
    build: (id) => setPlayer(p => {
      const coaching = p.coach && p.coach.phase !== 'retired' ? p.coach : null;
      const next = buildOn(p, id, coaching ? coaching.since + coaching.seasons : seasonYear(p));
      if (next === p || id !== 'rink') return next;
      return coaching
        ? { ...next, coach: { ...next.coach, reputation: (next.coach.reputation || 0) + 60 } }
        : { ...next, fanStatus: fanGain(next.fanStatus || 0, 150) };
    }),
    // A coach's own assistants, paid at the end of each season.
    coachHire: (id) => setPlayer(p => ({ ...p, coach: { ...p.coach, staff: [...new Set([...(p.coach.staff || []), id])] } })),
    coachLetGo: (id) => setPlayer(p => ({ ...p, coach: { ...p.coach, staff: (p.coach.staff || []).filter(x => x !== id) } })),
    // Kept every summer from the next one on.
    summerPlan: (tier) => setPlayer(p => ({ ...p, summerPlan: tier }))
  };

  // Opening the preseason screen from outside the offseason machine.
  //
  // The machine has a beat of its own that hands out the training card, so any
  // other route to this screen has to say the card has been given or that beat
  // offers a second one later in the same summer. The draft screen already does
  // this; these are the two remaining doors.
  const openPreseason = (fromPlayer = null) => {
    if ((fromPlayer || player)?.offseason) {
      setPlayer(p => (p.offseason ? { ...p, offseason: { ...p.offseason, trainingGiven: true } } : p));
    }
    setScreen('preseason');
  };

  const proceedToNextScreen = (...args) => _proceedToNextScreen(app)(...args);

  ctx.proceedToNextScreen = proceedToNextScreen;
  ctx.checkPlayoffs = checkPlayoffs;
  // The free agency market, which handleEventChoice opens for the European
  // farewell.
  ctx.generateOffers = generateOffers;

  const tier = getFanTier(player.fanStatus, player);

  const contextValue = {
    BreakawayGame, BreakoutGame, CreaseGame, DeflectionGame, FaceoffGame,
    FilmRoomGame, OneTimerGame, ScreenedShotGame, ShootoutGame, ShotBlockGame, ZoneBattleGame,
    OpenIceHitGame, DekeGame, ReboundGame,
    TeamLogo, activeEvent, activeMinigame, activePress,
    activeTrainings, advancePlayoffRound, advanceToOffseason, arbState,
    checkEarlyDemotion, combinePhase, combineScore, currentYear,
    eventFeedback, finishNegotiation, startHoldout, freeAgencyOffers, handleArbitration,
    handleDraftChoice, handleDraftDay, handleEndMemCup,
    handleEndPress, handleEventChoice, handleGridClick, handleInteractiveResult,
    handleMinigameChoice, handleNewGame, handlePressAnswer,
    handleStart, startChallenge, startCoaching, handleTrain, hasDemandedTrade, savedCareer, continueCareer, openPastCareer,
    isJunior, memCup, minigameContext, minigameStarted,
    negotiation, pendingSeasonResult, player, playoffs,
    pressAnswerKeys, proceedFromPlayoffs, proceedToNextScreen, runPostSeasonFlow,
    safeNationalities, seasonEvents, setSeasonEvents, seasonRecap, setActiveEvent,
    setArbState, setCombinePhase, setCombineScore, screenProgress, setScreenProgress,
    setEventFeedback, generateOffers, setNegotiation, setHasDemandedTrade, setMemCup,
    setMinigameStarted, setPlayer, setPlayoffs, setScreen, setStatChanges,
    setSeasonRecap, signContract,
    startNegotiation, triggerMinigame, resetMinigameLock, unlockAchievement, unlockedAchievements,
  };

  // For testing: opening the game with ?coach in the address (npm run
  // dev:coach:quick) skips the playing career. The player starts with
  // defaults (see SKIP_TO_COACH by the player state), and this starts his
  // career, makes him 30, puts him behind the bench and takes ?coach out of
  // the address so a reload doesn't start over.
  // The state is set a tick later, so the effect doesn't set state itself.
  useEffect(() => {
    if (SKIP_TO_COACH) {
      window.history.replaceState(null, '', window.location.pathname);
      Promise.resolve().then(() => {
        handleStart();
        setPlayer(p => ({ ...p, age: 30, coach: makeCoachRecord({ fanStatus: p.fanStatus, year: seasonYear(p) }) }));
        setActiveEvent(null);
        setScreen('coach');
      });
    }
    // Once, on the first render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The career checker (npm run check) plays the game in a browser and reads
  // the state through this. It only exists while developing, never in the
  // built game.
  useEffect(() => {
    if (import.meta.env.DEV) Object.assign(window, { __bcp: { ...contextValue, ctx, screen } });
  });

  // What the handlers that take `app` read from App (draftDay, contractSigning,
  // proceedFromPlayoffs and the rest). Built on every render, so each one sees
  // the same values it would see if it were still written in here.
  const app = {
    activeEvent, activePress, advanceToOffseason, checkPlayoffs, generateOffers,
    generateTraining, handleTrain, memCup, minigameContext, minigameLockedRef,
    negotiation, openPreseason, pendingPlayoffs, pendingSeasonResult, playerRef,
    playoffs, proceedToNextScreen, runPostSeasonFlow, seasonRecap,
    setActiveEvent, setActiveMinigame, setActivePress, setArbState,
    setFreeAgencyOffers, setMemCup, setMinigameContext, setMinigameStarted,
    setNegotiation, setPendingPlayoffs, setPlayer, setPlayoffs, setScreen,
    setSeasonEvents, setSeasonRecap, signContract, unlockAchievement
  };

  // The card sits beside every screen of a career: the player's, or the coach's.
  // A coach who has just retired gets the whole page, as a player does.
  const coaching = screen === 'coach' && player?.coach?.phase !== 'retired';
  const showPlayerCard = !['creation', 'retirement', 'coach', 'past-career'].includes(screen) || coaching;

  return (
      <AppContext.Provider value={contextValue}>
    <div className="min-h-svh p-2 sm:p-6 flex flex-col font-sans bg-[#040505] text-white relative">
      {/* Keeps iOS Safari from showing white past the edge of the page when it overscrolls */}
      <style>{`
        html, body { background-color: #040505; }
      `}</style>
      
      {/* The toast is visual and slides away on its own, so a screen reader is
          told about it here instead, in a region that is always present. */}
      <div role="status" aria-live="polite" className="sr-only">
        {achievementToast ? `${achievementToast.label || 'Achievement unlocked'}: ${achievementToast.name}. ${achievementToast.desc || ''}` : ''}
      </div>
      <a href="#main"
         className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded-lg focus:bg-[#3F6CF5] focus:px-4 focus:py-2 focus:text-sm focus:font-black focus:text-white">
        Skip to the game
      </a>

      {achievementToast && (
        // Top of the screen on a phone, dropping in from above, where a
        // notification is expected and clear of the buttons under the player's
        // thumb. On a wider screen it slides in at the top right, clear of the
        // centred titles.
        <div data-nosnippet aria-hidden="true"
          className="achievement-toast fixed top-3 inset-x-3 mx-auto sm:top-6 sm:right-6 sm:left-auto sm:mx-0 z-50 max-w-sm sm:max-w-xs bg-[#101319] border border-[#F59E0B]/60 p-4 rounded-xl shadow-[0_18px_40px_-12px_rgba(0,0,0,0.8)] flex items-center gap-4 pointer-events-none"
        >
          <style>{`
            .achievement-toast { animation: toastDrop 4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
            @media (min-width: 640px) { .achievement-toast { animation-name: toastSlide; } }
            @keyframes toastDrop { 0% { transform: translateY(-140%); opacity: 0; } 10% { transform: translateY(0); opacity: 1; } 85% { transform: translateY(0); opacity: 1; } 100% { transform: translateY(-140%); opacity: 0; } }
            @keyframes toastSlide { 0% { transform: translateX(120%); opacity: 0; } 10% { transform: translateX(0); opacity: 1; } 85% { transform: translateX(0); opacity: 1; } 100% { transform: translateX(120%); opacity: 0; } }
          `}</style>
          <span className="text-3xl sm:text-4xl shrink-0">{achievementToast.icon}</span>
          <div className="text-left">
            <p className="text-[9px] font-bold text-[#F59E0B] uppercase tracking-widest font-sans">{achievementToast.label || 'Achievement unlocked'}</p>
            <h4 className="text-sm sm:text-base font-black text-white sports-font uppercase">{achievementToast.name}</h4>
            <p className="text-[10px] text-slate-300 font-sans">{achievementToast.desc}</p>
          </div>
        </div>
      )}
      {isShopOpen && (
        <Store
          player={player}
          shop={shop}
          onClose={() => setIsShopOpen(false)}
        />
      )}

      {/* The club's colour, for every panel on the page. See .game-panel in
          index.css: a strip across the top and a faint wash under it, so a
          season with one club looks like that club, and a trade or a call-up
          changes the room you're standing in. */}
      <div className={`w-full mx-auto pb-10 flex-1 ${showPlayerCard ? `max-w-7xl 2xl:max-w-[1600px] flex flex-col lg:flex-row gap-2 lg:gap-6 items-stretch` : 'max-w-5xl'}`}
           style={player?.team ? { '--club': teamAccent(getTeamData(player.team, player.league)) } : undefined}>
        {showPlayerCard && (
          <aside aria-label={coaching ? 'Your coach' : 'Your player'} className="w-full lg:w-[440px] shrink-0 z-40 flex flex-col lg:sticky lg:top-6 lg:self-start">
            {coaching ? (
              <CoachDashboard compact={!sheetOpen} onToggleCompact={() => setSheetOpen(o => !o)} onOpenShop={() => setIsShopOpen(true)} />
            ) : (
            <Dashboard
              player={player} tier={tier} statChanges={statChanges} 
              lgKey={lgKey} isAHL={isAHL} 
              onOpenShop={screen === 'event' ? null : () => setIsShopOpen(true)} 
              hasDemandedTrade={hasDemandedTrade} 
              setHasDemandedTrade={setHasDemandedTrade} 
              onRetire={() => setScreen('retirement')}
              setActiveEvent={setActiveEvent}
              setScreen={setScreen}
              compact={!sheetOpen}
              onToggleCompact={() => setSheetOpen(o => !o)}
            />
            )}
          </aside>
        )}

        <main id="main" ref={mainRef} tabIndex={-1} className="w-full flex-1 min-w-0 flex flex-col gap-4 mt-0 outline-none">
          {/* Every screen titles itself with a second-level heading, so the
              page needs one first-level heading above them all. */}
          {showPlayerCard && <h1 className="sr-only">Blue Chip Prospect</h1>}
          <ErrorBoundary key={screen} onRecover={() => setScreen(screen === 'coach' ? 'coach' : screen === 'past-career' ? 'creation' : 'preseason')}
                         recoverLabel={screen === 'coach' ? 'Back to the Bench' : undefined}>
            {screen === 'creation' && <CreationScreen />}
            {screen === 'retirement' && <RetirementScreen />}
            {screen === 'past-career' && pastCareer && (
            <AppContext.Provider value={{ ...contextValue, player: pastCareer.player }}>
              <PastCareer past={pastCareer} onBack={() => setScreen('creation')} />
            </AppContext.Provider>
            )}
            {/* A save from before 3.26 can still say press-result. */}
            {(screen === 'press' || screen === 'press-result') && <PressScreen />}
            {screen === 'combine' && <CombineScreen />}
            {screen === 'draft' && <DraftScreen />}
            {screen === 'preseason' && <PreseasonScreen />}
            {screen === 'arbitration_minigame' && <ArbitrationScreen />}
            {screen === 'trade-deadline' && <TradeDeadlineScreen />}
            {screen === 'intl-tournament' && <IntlTournamentScreen />}
            {screen === 'recap' && <RecapScreen />}
            {screen === 'event' && <EventScreen />}
            {screen === 'minigame' && <MinigameScreen />}
            {screen === 'playoffs' && <PlayoffsScreen />}
            {screen === 'memorial-cup' && <MemorialCupScreen />}
            {screen === 'transfer' && <TransferScreen />}
            {screen === 'negotiation' && <NegotiationScreen />}
            {screen === 'all-star' && <AllStarScreen />}
            {screen === 'coach' && <CoachApp />}
          </ErrorBoundary>
        </main>

        {/* On a wide screen the career, played or coached, sits on its own on the right. */}
        {showPlayerCard && (
          <aside aria-label={coaching ? 'Your coaching career' : 'Your career'} className="hidden 2xl:flex w-[320px] shrink-0 flex-col self-start mt-1 lg:mt-2">
            {coaching ? <CoachCareerCard /> : <CareerPanel />}
          </aside>
        )}
      </div> 
      {/* The footer: one quiet line, in the same place at every width.
          `relative` keeps it above the creation screen's backdrop, which is
          its own layer and would otherwise paint over it. */}
      <footer className="relative mt-auto w-full px-4 pt-5 pb-7">
        {window.location.search.includes('timing') && (
          <p className="mb-3 text-center text-[11px] text-[#8c96a8]">
            World: {Object.entries(worldTimes).map(([k, ms]) => `${k} in ${ms} ms`).join(', ') || 'nothing timed yet'}
          </p>
        )}
        <div className="mx-auto flex max-w-xl flex-wrap items-center justify-center gap-x-3 gap-y-0 sm:gap-y-2 text-[10px] font-black uppercase tracking-[0.18em] text-[#7f899b]">
          <span>Blue Chip Prospect <span className="normal-case tabular-nums">v{VERSION}</span></span>
          {/* On a phone the name and version get a line of their own. */}
          <span aria-hidden="true" className="h-3 w-px bg-[rgba(255,255,255,0.1)] max-sm:hidden" />
          <span aria-hidden="true" className="basis-full h-0 sm:hidden" />
          {/* Feedback by email or on X: two small links, so nobody is sent
              off to X who'd rather write an email. */}
          <span className="inline-flex items-center gap-1 text-[#8c96a8]">
            Send feedback
            <a
              href="mailto:ferreirahockey@gmail.com?subject=Blue%20Chip%20Prospect%20feedback"
              aria-label="Send feedback by email"
              title="ferreirahockey@gmail.com"
              className="ml-1 px-1.5 py-2 text-[13px] leading-none normal-case tracking-normal transition-colors hover:text-[#9FB4FF]"
            >
              @
            </a>
            <a
              href="https://x.com/ferreirahockey"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Send feedback on X"
              title="@ferreirahockey on X"
              className="px-1.5 py-2 text-[13px] leading-none normal-case tracking-normal transition-colors hover:text-[#9FB4FF]"
            >
              {'\u{1D54F}'}
            </a>
          </span>
          {/* On a phone the two page links go on a line of their own. */}
          <span aria-hidden="true" className="h-3 w-px bg-[rgba(255,255,255,0.1)] max-sm:hidden" />
          <span aria-hidden="true" className="basis-full h-0 sm:hidden" />
          <span className="inline-flex gap-x-3">
            <a href="/privacy.html" className="py-2 text-[#8c96a8] transition-colors hover:text-[#9FB4FF]">Privacy</a>
            <a href="/terms.html" className="py-2 text-[#8c96a8] transition-colors hover:text-[#9FB4FF]">Terms</a>
          </span>
        </div>
      </footer>
    </div>
      </AppContext.Provider>
  );
}

export default App;