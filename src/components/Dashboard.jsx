import { clubPerksHere } from '../utils/clubPerks';
import { useMemo, useState } from 'react';
import { getTeamData, juniorLeagues, nationalities, nhlAndAhl } from '../data/teams';
import { accruedSeasons, careerTrophies, formatMoney, getActiveStat, isRestricted, onNhlContract, ordinal, resolveRole, statBucketOf, summariseStints } from '../utils/gameHelpers';
import { getFullTeamName } from '../utils/appHelpers';
import { classWord, compGroup, rivalOf, groupName, leagueFlag, leagueLabel, peerStatLine, peerUnit, peerValue, playerCareerValue, playerStatLine, rivalWhy, shootsOf } from '../utils/peers';
import { centralScouting } from '../utils/draftNight';
import { deploymentLabel, isDefence } from '../utils/production';
import { formOf, stretchLine } from '../utils/form';
import { bonusCeiling, bonusLabels, salaryParts } from '../utils/bonuses';
import { howYouKnow, relativeRow } from '../utils/family';
import { CAPTAIN_TASTE_LINE, COACH_SYSTEMS, captainTaste, coachFor, depthAhead, goaliePartner, lineFor, roomFor } from '../utils/roster';
import { STAT_TEXT, leagueHue, statCode } from '../utils/statColors';
import TeamLogo from './TeamLogo';
import ChallengeStrip from './ChallengeStrip';
import LeagueTag from './LeagueTag';
import { isElc, seasonYear } from '../utils/season';
import { TAG } from '../utils/ui';

// The player card.
//
// This sits beside every screen in the game, all season, so it is the thing
// looked at more than anything else. It had grown into eight stacked blocks of
// equal weight, separated by hairlines: identity, fan status, contract,
// relationships, a season line, attributes, value and earnings, all-time
// totals, milestones, and two large buttons. Nothing was louder than anything
// else, so nothing was findable, and at four hundred and forty pixels wide it
// ran to thirteen hundred tall and had to be scrolled past the fold on a
// laptop.
//
// Everything sits on one surface, with nothing to click to reach it. A pass at
// this put money, career and the room behind three tabs, which made the card
// short but turned a glance into two clicks and hid two thirds of it at any
// moment. The card is a thing you read, not a thing you operate.
//
// The height came back under control a different way: by giving the numbers
// room and the prose none. Four numeric strips share one cell layout, each
// reading across in a single line, the three relationship bars sit side by
// side instead of stacked, and the writing that is left (the contract verdict,
// the fan requirement, the milestone labels) is one line each.

// One cell of a stat strip.
export const Cell = ({ value, label, tone = 'text-white', hint, children }) => (
  <div className="relative px-1 py-2 flex flex-col justify-center items-center min-h-[48px]">
    {children}
    {/* A goalie's record is three numbers and two dashes in a cell built for
        two digits, so a long value steps down a size rather than spilling. */}
    <p className={`font-black number-font leading-none whitespace-nowrap ${tone} ${
      String(value).length > 8 ? 'text-[10px] sm:text-xs'
        : String(value).length > 6 ? 'text-xs sm:text-sm'
          : String(value).length > 4 ? 'text-sm sm:text-base'
            : 'text-lg sm:text-xl'}`}>{value}</p>
    <p className="mt-1 break-words text-[7px] md:text-[8px] font-black uppercase tracking-wide text-slate-400">{label}</p>
    {hint}
  </div>
);

// The heading over a group: a name, and nothing else. Anything beside it would
// repeat something the card already says better.
export const Heading = ({ children }) => (
  <p className="text-[9px] font-black uppercase tracking-[0.18em] text-[#8c96a8] mb-1.5 px-0.5">{children}</p>
);

// The ladder the fan status climbs. These thresholds are getFanTier's, and
// the point of showing all five is that a player can see the one he is on and
// the one he is working toward instead of a bare number.
const FAN_LADDER = [
  { label: 'Unknown', at: 0 },
  { label: 'Known', at: 100 },
  { label: 'Loved', at: 300 },
  { label: 'Icon', at: 600 },
  { label: 'Legend', at: 1000 }
];

export const Strip = ({ title, children, cols = 5, footer = null }) => (
  <div>
    {title && <Heading>{title}</Heading>}
    <div className="bg-[#101319] border border-[rgba(255,255,255,0.08)] rounded-xl overflow-hidden shadow-lg">
      <div
        className="grid divide-x divide-[rgba(255,255,255,0.05)] text-center"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      >
        {children}
      </div>
      {footer}
    </div>
  </div>
);

export const Bar = ({ pct, color, className = '' }) => (
  <div className={`h-1.5 w-full bg-[#0a0d12] rounded-full overflow-hidden border border-[rgba(255,255,255,0.05)] ${className}`}>
    <div className="h-full rounded-full transition-all duration-500"
         style={{ width: `${Math.max(0, Math.min(100, pct))}%`, background: color }} />
  </div>
);

const Dashboard = ({ player, tier, statChanges, isAHL, onOpenShop, onRetire, setActiveEvent, setScreen, compact = false, onToggleCompact = null }) => {
  const [showMore, setShowMore] = useState(false);
  const safeNationalities = nationalities || [];
  const currentYear = seasonYear(player);
  const nextYear = currentYear + 1;

  const isGoalie = player.pos === 'G';
  const isDman = isDefence(player.pos);
  const teamObj = getTeamData(player.team, player.league);
  const teamBg = player.ovr >= 90 ? '#F59E0B' : (teamObj?.bg || '#101319');


  // How the deal reads against what the club thinks you are worth.

  // Only the text colour.
  const intlStatus = (() => {
    if (player.age <= 19) {
      if (player.ovr >= 68) return { label: 'U20 star', text: 'text-[#22E748]' };
      if (player.ovr >= 60) return { label: 'U20 squad', text: 'text-[#3b82f6]' };
      if (player.ovr >= 55) return { label: 'U20 bubble', text: 'text-[#F59E0B]' };
      return { label: 'U20 radar', text: 'text-[#8c96a8]' };
    }
    if (player.ovr >= 88) return { label: "Nat'l icon", text: 'text-[#F59E0B]' };
    if (player.ovr >= 80) return { label: "Nat'l squad", text: 'text-[#22E748]' };
    if (player.ovr >= 75) return { label: "Nat'l bubble", text: 'text-[#3b82f6]' };
    return { label: 'Domestic', text: 'text-[#8c96a8]' };
  })();

  // HIS LETTER FOR HIS COUNTRY.
  //
  // The national team names its captain and alternates for each tournament.
  // This is the letter from his most recent tournament at his level (the
  // junior ones while he's a junior, the senior ones after), so it stays on
  // the card between tournaments and goes if the next one gives it to somebody
  // else.
  const natLetter = (() => {
    const junior = (player.age || 0) <= 19;
    const isJuniorEvent = (t) => /junior|u20|u18/i.test(String(t?.tournamentName || ''));
    const all = [];
    for (const s of player.seasonHistory || []) all.push(...(s.intl || (s.intlData ? [s.intlData] : [])));
    if (player.pendingIntl?.intlData) all.push(player.pendingIntl.intlData);
    if (player.intlRun) all.push({ tournamentName: player.intlRun.tournamentName, letter: player.intlRun.letter || null });
    const mine = all.filter(t => isJuniorEvent(t) === junior);
    return mine.length ? (mine[mine.length - 1].letter || null) : null;
  })();
  // A man wearing a letter is on the team, whatever his rating says about the
  // bubble. A smaller nation's captain can be rated well under 75.
  const intlShown = natLetter && ['Domestic', "Nat'l bubble", 'U20 bubble', 'U20 radar'].includes(intlStatus.label)
    ? (player.age <= 19 ? { label: 'U20 squad', text: 'text-[#3b82f6]' } : { label: "Nat'l squad", text: 'text-[#22E748]' })
    : intlStatus;

  const fanBarColor = (f) =>
    f < 300 ? 'linear-gradient(90deg, color-mix(in srgb, #64748b 55%, #1e293b), #94a3b8)'
      : f < 600 ? 'linear-gradient(90deg, color-mix(in srgb, #3b82f6 55%, #1e3a8a), #60a5fa)'
        : f < 900 ? 'linear-gradient(90deg, color-mix(in srgb, #F59E0B 55%, #78350f), #fbbf24)'
          : 'linear-gradient(90deg, color-mix(in srgb, #22E748 55%, #14532d), #4ade80)';

  // The same four buckets the season is banked into (see statBucketOf), so a
  // KHL or ECHL player sees his own league's totals under its own heading.
  const activeBucket = statBucketOf(player.league, player.age);
  const bName = activeBucket === 'nhl' ? 'NHL' : activeBucket === 'ahl' ? 'AHL' : activeBucket === 'pro' ? 'OTHER PRO' : 'PRE-NHL';

  const cGP = player.stats?.[activeBucket]?.games || 0;
  const cG = player.stats?.[activeBucket]?.goals || 0;
  const cA = player.stats?.[activeBucket]?.assists || 0;
  const cPts = cG + cA;
  const cBLK = player.stats?.[activeBucket]?.blocks || 0;
  // A forward's career rates. Shooting percentage is the mirror of the save
  // percentage a goalie has always had, and the faceoff percentage is the one
  // number on a stat sheet that belongs to centres and to nobody else.
  const cSOG = player.stats?.[activeBucket]?.sog || 0;
  const cFOT = player.stats?.[activeBucket]?.fot || 0;
  const cFOW = player.stats?.[activeBucket]?.fow || 0;
  // The sign lives in the label, not in the value. Six cells across a phone
  // leave about fifty pixels of room and a five-character number at this size
  // needs sixty-eight, so "54.7%" wouldn't fit. The goalie's save percentage
  // reads ".912" under an SV% label, which is the same answer.
  const cShPct = cSOG > 0 ? ((cG / cSOG) * 100).toFixed(1) : '--';
  const cFOPct = cFOT > 0 ? ((cFOW / cFOT) * 100).toFixed(1) : '--';
  const cShots = player.stats?.[activeBucket]?.shots || 0;
  const cSaves = player.stats?.[activeBucket]?.saves || 0;
  const cSHO = player.stats?.[activeBucket]?.shutouts || 0;
  const cW = player.stats?.[activeBucket]?.wins || 0;
  const cL = player.stats?.[activeBucket]?.losses || 0;
  const cOTL = player.stats?.[activeBucket]?.otl || 0;
  const cRecord = `${cW}-${cL}-${cOTL}`;
  const cSV = cShots > 0 ? (cSaves / cShots).toFixed(3).replace('0.', '.') : '.000';
  const cGAA = cGP > 0 ? ((cShots - cSaves) / cGP).toFixed(2) : '0.00';

  // What the career has actually won, from careerTrophies, the same count the
  // saved career record uses.
  const trophies = careerTrophies(player).total;

  // The role the engine will actually play him in, named.
  const role = resolveRole({
    contractRole: player.contract?.role || '',
    ovr: player.ovr, pos: player.pos, league: player.league,
    coachTrust: player.relationships?.coach ?? 50,
    // The men already doing his job, so the card and the engine cannot say
    // different things about what line he is on.
    depth: depthAhead(roomFor(player.rooms, player.team, player.league), player.pos, player.ovr),
    floor: clubPerksHere(player)?.floor || 0
  });

  // The one from your draft class whose career is the measuring stick. Goalies
  // are ranked on shutouts rather than points. A defenceman is ranked against
  // his classmates on his points and his goal difference, which counts the
  // half of the job the scoresheet does not.
  const myCareerValue = playerCareerValue(player);
  const rival = rivalOf(player);
  const rivalValue = rival ? peerValue(rival, player.pos) : 0;
  const compareUnit = peerUnit(player.pos);
  const myGroup = groupName(compGroup(player.pos));

  // Before the draft there are no careers to compare, so this panel showed
  // nothing at all for the two or three seasons when the question "who else
  // is in my year" is most on the player's mind. What exists then is the
  // scouting board, the same comparison in the only currency a seventeen-year-
  // old has: where he is ranked and who is next to him.
  const undrafted = !player.draftTeam && !player.rights;
  const board = useMemo(() => (undrafted ? centralScouting(player, { classDone: !!player.classDraftYear }) : null), [undrafted, player]);
  const boardLines = !!board?.near?.some(r => r.line);
  // Which way he has moved since the last board, which the recap screen has
  // always shown him and the card never did.
  const boardMove = board?.myRank && player.prevScoutRank
    ? player.prevScoutRank - board.myRank
    : 0;

  const earnings = player.stats?.earnings || 0;


  // The season being played, if one is under way, otherwise the last one
  // finished. seasonHistory isn't written until a season ends, so the season
  // in progress is read too. The nine-game look and the NHL debut are played
  // before a season object exists and are parked on the player while the event
  // is on screen, so they are read here too.
  const live = summariseStints(
    player.season?.stints
    || (player.trial ? [player.trial.segment] : null)
    || (player.debut ? [player.debut.segment] : null)
  );
  const ls = live
    || (player.seasonHistory?.length ? player.seasonHistory[player.seasonHistory.length - 1] : {});
  const inProgress = !!live;
  const toi = `${Math.floor(ls.avgToi || 0)}:${Math.round(((ls.avgToi || 0) % 1) * 60).toString().padStart(2, '0')}`;

  // Open to juniors and college players too, for pre-draft training and
  // draft cover. Not in the middle of an event: an event's choices are the
  // whole of what's on offer at that moment (the summer plan, say).
  const canShop = !!onOpenShop;
  const showMeeting = player.isCaptain && player.storylines?.lastMeetingYear !== currentYear;

  const callMeeting = () => {
    setActiveEvent({
      title: '📢 CALL TEAM MEETING',
      desc: 'As captain, you can shut the dressing room door and talk to the team. A good speech lifts the room. Do it too often and they stop listening.',
      choices: [
        {
          label: 'Deliver a fiery speech', isRisky: true, successChance: 0.65,
          successFeedback: 'Nobody said a word while you talked, and they went out of that room flying.',
          successEffect: { fanStatus: 15, ovr: 1, rel: { teammates: 25 } },
          failFeedback: 'You stumbled over your words. The veterans rolled their eyes.',
          failEffect: { fanStatus: -10, ovr: -1, rel: { teammates: -20 } },
          action: 'TEAM_MEETING'
        }
      ],
      madePlayoffs: false
    });
    setScreen('event');
  };

  // WHO IS IN THE ROOM WITH HIM.
  //
  // Four names at most, chosen by what they are to him rather than by rating:
  // the men he plays with, the one directly in front of him on the depth
  // chart, and the captain. A goaltender's first name is always the other
  // goaltender, because that is the relationship his season turns on.
  const myRoom = roomFor(player.rooms, player.team, player.league);
  const coachHere = coachFor(player.coaches, player.team, player.league);
  const relative = relativeRow(player);
  const roomMen = (() => {
    if (!myRoom) return [];
    const out = [];
    const seen = new Set();
    const add = (m, tag, tagTone) => {
      if (!m || seen.has(m.id)) return;
      seen.add(m.id);
      out.push({ ...m, tag, tagTone, known: howYouKnow(player, m)?.short });
    };
    // Said in words. The tags were NET, LINE, AHEAD and CAPT, which read as
    // codes: NET could have been anything, and nobody knew why one name had a
    // (C) after it.
    const isG = player.pos === 'G';
    const isDman = isDefence(player.pos);
    if (isG) add(goaliePartner(myRoom), 'The other goalie', 'text-[#F59E0B]');
    lineFor(myRoom, player.pos).forEach(m => add(m,
      isG ? 'Plays in front of you' : isDman ? 'Your defence partner' : 'Your linemate',
      'text-[#22E748]'));
    const rival = myRoom.men
      .filter(m => m.pos === player.pos && m.ovr > (player.ovr || 0))
      .sort((a, b) => a.ovr - b.ovr)[0];
    add(rival, isG ? 'Ahead of you for the net' : 'Ahead of you on the depth chart', 'text-[#ef4444]');
    // When he wears the C himself there's no other captain to name: the room
    // kept the man it had picked before, and the card showed him as captain
    // beside a player who was.
    if (!player.isCaptain) add(myRoom.men.find(m => m.captain && m.pos !== 'G'), 'Captain', 'text-slate-400');
    return out.slice(0, 4);
  })();

  const rels = [
    // Called "Front office" here and "Coach Trust" on the playoffs screen,
    // for the same number. It governs ice time and deployment, so it is the
    // coach.
    { label: 'Coach', key: 'coach', color: '#3b82f6' },
    { label: 'Teammates', key: 'teammates', color: '#22E748' },
    { label: 'Media', key: 'media', color: '#F59E0B' }
  ];

  // What the contract looks like in one cell: the years left on it, and under
  // them the kind of deal, next to the money it describes.
  const deal = (() => {
    const junior = juniorLeagues.includes(player.league);
    const years = player.contract?.years;
    const yrs = years !== undefined ? `${years} ${years === 1 ? 'yr' : 'yrs'}` : null;
    if (junior && player.age >= 20) return { term: 'Overager', status: 'Junior', tone: 'text-[#ef4444]' };
    if (player.league === 'NCAA' || player.contract?.isScholarship) {
      return yrs ? { term: yrs, status: 'Eligibility', tone: 'text-white' } : null;
    }
    if (junior || !yrs) return null;
    if (!nhlAndAhl.includes(player.league)) return { term: yrs, status: 'Left', tone: 'text-white' };
    // The same rule free agency uses, so the two can't disagree. An AHL deal
    // is with the AHL club alone and carries no NHL status at all.
    const nhlDeal = onNhlContract(player);
    if (!nhlDeal) return { term: yrs, status: `${player.league} deal`, tone: 'text-white' };
    const isRFA = isRestricted(player);
    const isELC = isElc(player.contract)
      || (isRFA && accruedSeasons(player) < 3 && player.contract.salary <= 1000000);
    return {
      term: yrs,
      status: isELC ? 'ELC' : isRFA ? 'RFA' : 'UFA',
      tone: isELC ? 'text-[#22E748]' : isRFA ? 'text-[#F59E0B]' : 'text-[#c084fc]'
    };
  })();

  const letter = player.isCaptain ? 'C' : player.isAlternate ? 'A' : null;
  const flagImg = safeNationalities.find(n => n.id === player.nat)?.img;

  // The name steps down a size when its longest word would otherwise break
  // mid-word. Going by the whole name shrank "Bergeron-Lafontaine" as much as
  // a single surname of the same length, though it can wrap at the hyphen.
  const longestWord = Math.max(...player.name.split(/[\s-]+/).map(w => w.length));
  const nameSize = longestWord > 14 ? 'text-sm sm:text-base'
    : longestWord > 11 || player.name.length > 22 ? 'text-base sm:text-lg'
      : player.name.length > 9 ? 'text-lg sm:text-xl'
        : 'text-xl sm:text-2xl lg:text-3xl';

  // Form is read off the stretch just played, so it only exists mid-season.
  const segs = inProgress ? (player.season?.stints || []) : [];
  const lastSeg = segs[segs.length - 1] || null;
  const form = formOf(lastSeg);
  const stretch = form ? stretchLine(lastSeg, player.pos) : null;

  return (
    <div className={`w-full max-w-[440px] md:max-w-2xl lg:max-w-[440px] mx-auto mb-0 z-10 relative drop-shadow-2xl mt-1 lg:mt-2 flex-1 flex flex-col ${compact ? 'bcp-compact' : ''}`}>
      <div
        className="border border-[rgba(255,255,255,0.08)] rounded-[14px] overflow-hidden relative p-4 sm:p-5 flex-1 flex flex-col"
        style={{ background: `linear-gradient(180deg, color-mix(in srgb, ${teamBg} 12%, #12161c) 0%, #0a0d12 38%)` }}
      >
        {(player.ovr >= 90 || player.isGenerational) && <div className="bluechip-foil-overlay" />}

        <div className="relative z-10 flex flex-col gap-3.5 h-full w-full flex-1">

          {/* WHO YOU ARE.
              The rating, then the lines of text: the name, the club, the
              position, hand and age, and the archetype. The captain's letter and the league belong to
              the crest, which never changes size, so a long name or club can't
              push them about. Role, contract and international standing are in
              their own sections below. */}
          <div className="flex items-center justify-between gap-3 w-full min-w-0 shrink-0">
            <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
              <div className="flex flex-col items-center shrink-0">
                <span className="number-font text-5xl sm:text-6xl text-white leading-none">{player.ovr}</span>
                <p className="text-[9px] md:text-[10px] font-black uppercase tracking-widest text-[#8c96a8] mt-1 leading-none">OVR</p>
              </div>

              <div className="flex flex-col min-w-0 flex-1 justify-center gap-1">
                <p className={`min-w-0 font-black sports-font leading-[1.05] text-white uppercase break-words tracking-tight ${nameSize}`}>
                  {player.name}
                </p>
                <p className="text-[11px] font-black uppercase tracking-wider text-slate-400 leading-tight break-words">
                  {getFullTeamName(player.team, player.league)}
                </p>
                <p className="text-[11px] font-black uppercase tracking-tight leading-tight break-words text-white">
                  <img src={flagImg} alt={player.nat} className="inline-block h-[10px] w-[15px] mr-1.5 -mt-[2px] rounded-[1px] object-cover" />
                  {player.pos}
                  <span className="text-[#8c96a8]"> · {isGoalie ? 'Catches' : 'Shoots'}{'\u00A0'}</span>{shootsOf(player)}
                  <span className="text-[#8c96a8]"> · Age{'\u00A0'}</span>{player.age}
                </p>
                {/* The archetype has a line of its own, since some are long, and
                    only once you've picked it at your first camp. A save from
                    before the flag existed has picked it if a season is done. */}
                {player.archetype && (player.archetypeChosen || (player.stats?.seasonsPlayed || 0) > 0) && (
                  <p className="text-[11px] font-black uppercase tracking-wide leading-tight break-words text-[#9FB4FF]">
                    {player.archetype}
                  </p>
                )}
              </div>
            </div>

            {/* The crest, with the letter on its corner as a small version of
                the card itself, and under it the league, in the colour it has on the retirement screen's
                season table, and the year. */}
            {/* Nudged down so the crest lines up with the name rather than
                sitting above it. A shift, not a margin, so the header keeps
                its height. */}
            <div className="shrink-0 flex flex-col items-center gap-1 translate-y-1.5 sm:translate-y-2">
              <div className="relative">
                <div className="w-12 h-12 sm:w-16 sm:h-16 flex items-center justify-center">
                  <TeamLogo teamId={player.team} league={player.league} isAHL={isAHL} />
                </div>
                {letter && (
                  <span className="absolute -top-1 -right-2 w-[23px] h-[23px] sm:w-[26px] sm:h-[26px] rounded-[7px] text-[14px] sm:text-[16px] font-black leading-none tracking-tight flex items-center justify-center text-white bg-linear-135 from-[#111722] to-[#080b11] shadow-[inset_0_0_0_1.5px_#3F6CF5]"
                        title={letter === 'C' ? 'Captain' : 'Alternate captain'}>
                    {letter}
                  </span>
                )}
              </div>
              <p className="mt-0.5 flex items-center gap-1 text-[10px] font-black uppercase tracking-wider leading-none"
                 style={{ color: leagueHue(player.league) }}>
                {leagueFlag(player.league) && (
                  <img src={leagueFlag(player.league)} alt="" className="w-[13px] h-[9px] object-cover rounded-[1px]" />
                )}
                {leagueLabel(player.league)}
              </p>
              <span className="text-[9px] font-black uppercase tracking-widest text-[#8c96a8] number-font leading-none whitespace-nowrap">
                {currentYear}/{String(nextYear).slice(2)}
              </span>
            </div>
          </div>

          <ChallengeStrip player={player} />

          {/* WHAT YOU ARE MADE OF */}
          <div className="bcp-attrs">
          <Strip title="Attributes">
            {[
              { label: isGoalie ? 'Reflexes' : 'Shooting', key: 'shooting' },
              { label: isGoalie ? 'Position' : 'Skating', key: 'skating' },
              { label: isGoalie ? 'Agility' : 'Power', key: 'physicality' },
              { label: 'Hockey IQ', key: 'hockeyIQ' },
              { label: 'Stamina', key: 'stamina' }
            ].map(attr => {
              const change = statChanges ? statChanges[attr.key] : 0;
              const up = change > 0, down = change < 0;
              // The label carries the attribute's colour, the same one the
              // training cards and the shop rows use, so the five are
              // recognisable without reading them.
              const hue = STAT_TEXT[statCode(attr.key, isGoalie)] || 'text-slate-400';
              return (
                <div key={attr.key}
                     className={`relative px-0.5 py-2 flex flex-col justify-center items-center min-h-[48px] transition ${
                       up ? 'bg-[#22E748]/10 shadow-[inset_0_0_8px_rgba(34,231,72,0.15)]'
                         : down ? 'bg-[#ef4444]/10 shadow-[inset_0_0_8px_rgba(239,68,68,0.15)]' : ''}`}>
                  {up && <span className="absolute top-1 right-1 text-[#22E748] text-[8px] font-black leading-none">▲{change}</span>}
                  {down && <span className="absolute top-1 right-1 text-[#ef4444] text-[8px] font-black leading-none">▼{Math.abs(change)}</span>}
                  <p className={`text-lg sm:text-xl font-black number-font leading-none ${up ? 'text-[#22E748]' : down ? 'text-[#ef4444]' : 'text-white'}`}>
                    {getActiveStat(player, attr.key)}
                  </p>
                  <p className={`break-words px-0.5 mt-1 text-[10.5px] font-bold uppercase tracking-normal whitespace-nowrap ${up || down ? 'text-slate-400' : hue}`}>{attr.label}</p>
                </div>
              );
            })}
          </Strip>
          </div>
          {onToggleCompact && (
            <button type="button" onClick={onToggleCompact} aria-expanded={!compact}
                    className="bcp-toggle lg:hidden -mt-1 w-full flex items-center justify-center gap-2 min-h-[40px] text-[10px] font-black uppercase tracking-[0.18em] text-slate-400 hover:text-white cursor-pointer">
              <span>{compact ? 'Season, contract and fans' : 'Hide the rest of your card'}</span>
              <span aria-hidden="true" className={`transition-transform ${compact ? '' : 'rotate-180'}`}>▾</span>
            </button>
          )}

          {/* WHAT YOU HAVE DONE THIS YEAR.
              Labelled, which it never was: the same five numbers sat under the
              card with nothing saying whether they were this season, last
              season or a career. */}
          {/* A skater gets six fixed columns and a goalie four, and neither
              moves, so a slot always means the same stat. "Games" matches the
              career strip below. */}
          <Strip title={inProgress ? 'This season' : 'Last season'} cols={isGoalie ? 4 : isDman ? 5 : 6} footer={(() => {
            // How well he shoots, how he does on the draw and how often he
            // scores. S% and FO% sat on the line above and crowded it; they
            // read better as rates next to points per game. A defenceman takes
            // no draws, so his row has two.
            if (isGoalie || !(ls.games > 0)) return null;
            const pts = (ls.goals || 0) + (ls.assists || 0);
            const bits = [
              { label: 'S%', value: ls.sog > 0 ? (((ls.goals || 0) / ls.sog) * 100).toFixed(1) : '--', tone: 'text-[#F59E0B]' },
              !isDman && { label: 'FO%', value: ls.fot > 0 ? ((ls.fow / ls.fot) * 100).toFixed(1) : '--', tone: 'text-[#c084fc]' },
              { label: 'Points / game', value: (pts / ls.games).toFixed(2), tone: 'text-white' }
            ].filter(Boolean);
            return (
              <div className="grid divide-x divide-[rgba(255,255,255,0.05)] text-center" style={{ gridTemplateColumns: `repeat(${bits.length}, minmax(0, 1fr))` }}>
                {bits.map(b => (
                  <div key={b.label} className="py-1.5 px-1">
                    <p className={`text-sm font-black number-font leading-none ${b.tone}`}>{b.value}</p>
                    <p className="text-[8px] font-black uppercase tracking-normal text-[#8c96a8] mt-1">{b.label}</p>
                  </div>
                ))}
              </div>
            );
          })()}>
            {isGoalie ? (
              <>
                <Cell value={ls.games || 0} label="Games" />
                <Cell tone="text-[#22E748]" label="SV%"
                      value={ls.shots > 0 ? (ls.saves / ls.shots).toFixed(3).replace('0.', '.') : '.000'} />
                <Cell label="GAA"
                      value={ls.games > 0 ? ((ls.shots - ls.saves) / ls.games).toFixed(2) : '0.00'} />
                <Cell tone="text-sky-400" value={ls.shutouts || 0} label="SHO" />
              </>
            ) : isDman ? (
              /* A defenceman's own five: counting stats a reader can check
                 against a real stat sheet. There's no mark out of ten: a grade
                 the game works out for itself tells him what to think of his
                 season instead of what happened in it. The engine still
                 computes it, where it decides the awards and where his career
                 lands. */
              <>
                <Cell value={ls.games || 0} label="Games" />
                <Cell tone="text-[#22E748]" value={ls.goals || 0} label="Goals" />
                <Cell value={ls.assists || 0} label="Assists" />
                <Cell tone="text-[#c084fc]" value={ls.blocks || 0} label="Blocks" />
                <Cell value={ls.games > 0 ? (ls.pim || 0) : '--'} label="PIM" />
              </>
            ) : (
              /* A forward's six. Plus-minus, which is four other men's work,
                 and the minutes, which say what the coach thinks, were dropped
                 from here long ago. Shots are his; the percentage he finished
                 them at and his faceoffs are in the row below. */
              <>
                <Cell value={ls.games || 0} label="Games" />
                <Cell tone="text-[#22E748]" value={ls.goals || 0} label="Goals" />
                <Cell value={ls.assists || 0} label="Assists" />
                <Cell value={(ls.goals || 0) + (ls.assists || 0)} label="Points" />
                <Cell tone="text-sky-400" value={ls.sog || 0} label="SOG" />
                <Cell value={ls.games > 0 ? (ls.pim || 0) : '--'} label="PIM" />
              </>
            )}
          </Strip>

          {/* HOW YOU'RE BEING USED.
              The role, the form he's in, his minutes and where his shifts
              start. They describe what the coach does with him rather than
              what he has scored, so they're a strip of their own. A goalie has
              no minutes or zone starts to show. */}
          {(() => {
            const oz = isGoalie ? null : (ls.ozPct ?? null);
            const words = role.label.split(' ');
            return (
              <Strip title="How you're used" cols={isGoalie ? 2 : 4}>
                <Cell value={words.length > 2 ? words.slice(0, 2).join(' ') : role.label}
                      label={words.length > 2 ? words.slice(2).join(' ') : 'Role'} />
                {/* "1 pts" reads as a typo, so one point is singular. */}
                <Cell value={form ? form.label : '--'} tone={form ? form.tone : 'text-[#7f899b]'}
                      label={stretch ? `${stretch.value.replace(/^1 pts$/, '1 pt')} ${stretch.label}` : 'Form'} />
                {!isGoalie && <Cell value={ls.avgToi > 0 ? toi : '--'} label="TOI" tone="text-sky-400" />}
                {!isGoalie && <Cell value={oz != null ? `${oz}%` : '--'} label={oz != null ? `OZ · ${deploymentLabel(oz)}` : 'OZ starts'} />}
              </Strip>
            );
          })()}

          {/* WHAT YOU ARE PAID.
              Not shown before his first contract: a sixteen-year-old in the
              OHL has no salary, no market value and nothing in the bank. */}
          {(earnings > 0 || player.contract?.salary || player.stats?.value > 0) && (
          <div>
            <Heading>Contract &amp; earnings</Heading>
            <div className={`grid ${deal ? 'grid-cols-4' : 'grid-cols-3'} bg-[#101319] border border-[rgba(255,255,255,0.08)] rounded-xl overflow-hidden divide-x divide-[rgba(255,255,255,0.05)] text-center shadow-lg`}>
              <Cell value={formatMoney(earnings)} label="In the bank" tone="text-amber-300" />
              <Cell value={formatMoney(player.stats?.value || 0)} label="Market value" tone="text-sky-300" />
              <Cell
                value={player.contract?.salary ? formatMoney(player.contract.salary) : '--'}
                label={player.contract?.salary ? 'Salary / yr' : 'No deal'}
                tone={player.contract?.salary ? 'text-white' : 'text-[#7f899b]'}
              />
              {deal && <Cell value={deal.term} label={deal.status} tone={deal.tone} />}
            </div>
            {/* The small print: what the deal protects, how it is paid, what it
                pays on top, and what an old club still owes him. */}
            {(() => {
              const c = player.contract || {};
              const live = (c.years || 0) > 0;
              const notes = [];
              if (live && c.nmc) notes.push({ text: 'No-movement clause', tone: 'text-[#c084fc]' });
              else if (live && c.ntc) notes.push({ text: 'No-trade clause', tone: 'text-[#c084fc]' });
              if (live && c.sbShare > 0) {
                notes.push({ text: `${formatMoney(salaryParts(c).bonus)} of it as a signing bonus every July 1`, tone: 'text-[#F59E0B]' });
              }
              if (live && c.bonuses?.length) {
                notes.push({
                  text: `Bonuses worth up to ${formatMoney(bonusCeiling(c.bonuses))} a season`,
                  // The full list (eleven targets on a rookie deal) was printed
                  // on the card. It's the tooltip now.
                  hint: bonusLabels(c.bonuses).join(', '),
                  tone: 'text-[#F59E0B]'
                });
              }
              for (const b of player.buyouts || []) {
                notes.push({
                  text: `Buyout from the ${getFullTeamName(b.team, 'NHL')}: ${formatMoney(b.perYear)} a year, ${b.seasonsLeft} more ${b.seasonsLeft === 1 ? 'season' : 'seasons'}`,
                  tone: 'text-slate-300'
                });
              }
              if (!notes.length) return null;
              return (
                <ul className="mt-2 space-y-1 px-1">
                  {notes.map(nt => (
                    <li key={nt.text} className="text-[10px] font-bold leading-snug" title={nt.hint || undefined}>
                      <span className={nt.tone}>{nt.text}</span>
                    </li>
                  ))}
                </ul>
              );
            })()}
          </div>
          )}

          {/* WHERE YOU STAND WITH EVERYONE.
              Headed "Fan status" while it only held the fan ladder. It now
              holds the room, the coach and the media as well, so the heading
              names the whole panel and the fans are its first part. */}
          <div>
            <Heading>Where you stand</Heading>
            <div className="bg-[#101319] border border-[rgba(255,255,255,0.08)] rounded-xl p-3 shadow-lg flex flex-col gap-3">
              {/* THE LADDER.
                  Two things were wrong with the last version. It was headed
                  "Reputation", which is not what this is called anywhere else
                  in the game. And a rung lit up as reached the moment the
                  points passed its threshold, ignoring the honours gate, so a
                  player on 640 fans who had won nothing saw Icon lit green
                  while the tier under his name still said Loved, a full gold
                  bar underneath, and a line about cups with nothing joining it
                  to any of that. The rungs now follow the tier he is actually
                  on, and a rung his points reach but his trophy case does not
                  is drawn as locked rather than earned. */}
              {(() => {
                const currentIdx = Math.max(0, FAN_LADDER.findIndex(t => t.label === tier.label));
                const floor = FAN_LADDER[currentIdx]?.at ?? 0;
                const ceil = tier.next || 900;
                const gated = tier.req === 0 && !!tier.need;
                const atTop = tier.req === 0 && !tier.need;
                const pct = atTop || gated ? 100
                  : ((player.fanStatus - floor) / Math.max(1, ceil - floor)) * 100;

                return (
                  <div>
                    {/* The number itself, which was never actually printed. */}
                    <div className="flex items-baseline justify-between gap-2 mb-2.5">
                      <span className="text-2xl font-black number-font text-white leading-none">
                        {Math.round(player.fanStatus || 0)}
                        <span className="text-[10px] font-black uppercase tracking-widest text-[#8c96a8] ml-1.5">fans</span>
                      </span>
                      <span className="text-[11px] font-black uppercase tracking-widest text-[#F59E0B]">
                        {tier.label}
                      </span>
                    </div>

                    <div className="grid grid-cols-5 gap-1">
                      {FAN_LADDER.map((t, i) => {
                        const passed = i < currentIdx;
                        const here = i === currentIdx;
                        // Points enough, honours not. Drawn amber and hollow
                        // rather than green, because it is not his yet.
                        const reachable = !here && !passed && player.fanStatus >= t.at;
                        return (
                          <div key={t.label} className="text-center">
                            <div className={`h-[3px] rounded-full mb-1.5 ${
                              here ? 'bg-[#F59E0B]'
                                : passed ? 'bg-[#22E748]/60'
                                  : reachable ? 'bg-[#F59E0B]/25'
                                    : 'bg-[rgba(255,255,255,0.08)]'}`} />
                            <p className={`text-[8px] font-black uppercase tracking-normal sm:tracking-wide leading-none ${
                              here ? 'text-[#F59E0B]'
                                : passed ? 'text-slate-300'
                                  : 'text-[#7f899b]'}`}>
                              {t.label}
                            </p>
                            <p className={`text-[7px] font-bold number-font mt-0.5 leading-none ${
                              here ? 'text-[#F59E0B]/70' : 'text-[#7f899b]'}`}>
                              {i === 0 ? '0' : t.at}
                            </p>
                          </div>
                        );
                      })}
                    </div>

                    <Bar pct={pct} color={fanBarColor(player.fanStatus)} className="mt-2.5" />

                    <p className="text-[10px] font-bold leading-snug mt-1.5 text-[#8c96a8]">
                      {atTop ? (
                        <span className="text-[#F59E0B]">Nothing left to prove.</span>
                      ) : gated ? (
                        <span className="text-slate-300">{tier.need}.</span>
                      ) : (
                        `${Math.round(tier.req)} more fans to reach ${tier.nextLabel}.`
                      )}
                    </p>
                  </div>
                );
              })()}

              {/* The three relationships were three stacked rows, each with a
                  long label of its own. Same three bars, side by side. */}
              <div className="pt-2.5">
              <div className="grid grid-cols-3 gap-2.5">
                {rels.map(r => {
                  const v = player.relationships?.[r.key] ?? 50;
                  return (
                    <div key={r.key}>
                      <div className="flex items-baseline justify-between gap-1 mb-1">
                        <span className="text-[8px] font-black text-[#8c96a8] uppercase tracking-widest break-words">{r.label}</span>
                        <span className="text-[9px] font-black number-font text-slate-300 shrink-0">{v}</span>
                      </div>
                      <Bar pct={v} color={r.color} />
                    </div>
                  );
                })}
              </div>
              </div>

              {/* Where he stands with his country, which was a line in the
                  facts grid under his name. */}
              {intlShown?.label && (
                <div className="flex items-center justify-between gap-2 pt-2.5">
                  <span className="flex items-center gap-1.5 text-[8px] font-black text-[#8c96a8] uppercase tracking-widest">
                    {flagImg && <img src={flagImg} alt="" className="h-2.5 w-4 rounded-[1px] object-cover" />}
                    National team
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className={`text-[10px] font-black uppercase tracking-wider ${intlShown.text}`}>{intlShown.label}</span>
                    {natLetter && (
                      <span className={`w-4 h-4 rounded-[4px] text-[9px] font-black leading-none flex items-center justify-center text-white ${natLetter === 'C' ? 'bg-[#ef4444]' : 'bg-[#3b82f6]'}`}
                            title={natLetter === 'C' ? 'Captain of the national team' : 'Alternate captain of the national team'}>
                        {natLetter}
                      </span>
                    )}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* The two things you can actually do from the card. */}
          {(canShop || showMeeting) && (
            <div className="flex gap-2 mt-auto pt-1">
              {canShop && (
                <button
                  type="button"
                  onClick={onOpenShop}
                  className="btn-secondary flex-1 py-2.5 rounded-lg sports-font tracking-[0.16em] text-xs cursor-pointer"
                >
                  🛒 Shop
                </button>
              )}
              {showMeeting && (
                <button
                  type="button"
                  onClick={callMeeting}
                  className="btn-secondary flex-1 py-2.5 rounded-lg sports-font tracking-[0.16em] text-xs cursor-pointer"
                >
                  Team meeting
                </button>
              )}
            </div>
          )}

          {/* THE REST OF THE CARD.
              Everything above is what a decision this season turns on. The
              people in the room, the career totals and the draft class are
              worth a look now and then, so they're one tap away rather than
              stacked under the rest and making the card twice as long. */}
          <div>
            <button type="button" onClick={() => setShowMore(v => !v)} aria-expanded={showMore}
                    className="w-full flex items-center justify-between py-2 px-1 text-[10px] font-black uppercase tracking-[0.18em] text-[#8c96a8] hover:text-slate-300 cursor-pointer">
              <span>{showMore ? 'Show less' : <>The room<span className="2xl:hidden">, your career</span> and your {classWord(player)}</>}</span>
              <span aria-hidden="true" className={`transition-transform ${showMore ? 'rotate-180' : ''}`}>▾</span>
            </button>
            {showMore && (
              <div className="flex flex-col gap-4 pt-1">
                {!!roomMen.length && (
                  <div>
                    <Heading>In the room</Heading>
              {/* THE MEN, NOT THE NUMBER.
                  "In the room" was three bars and nobody in it. The club he
                  turns up to every day now has names, and these are the four
                  that matter to him: who he plays with, who wants his job, and
                  who wears the letter. The bar underneath each is what that man
                  thinks of him. See utils/roster.js. */}
              {!!roomMen.length && (
                <div className="mb-3 space-y-1.5">
                  <div className="flex items-center gap-2 text-[8px] font-black uppercase tracking-widest text-[#7f899b]">
                    <span className="min-w-0 flex-1" />
                    <span className="shrink-0 w-7 text-right">Pos</span>
                    <span className="shrink-0 w-6 text-right">Age</span>
                    <span className="shrink-0 w-6 text-right">Ovr</span>
                    <span className="shrink-0 w-12 text-right">His view</span>
                  </div>
                  {roomMen.map(m => (
                    <div key={m.id} className="flex items-center gap-2">
                      <span className="min-w-0 flex-1">
                        <span className="block break-words text-[11px] text-slate-300 font-medium leading-tight">{m.name}</span>
                        <span className={`block break-words text-[9px] font-bold leading-tight ${m.tagTone}`}>
                          {m.tag}{m.captain && !player.isCaptain && m.pos !== 'G' && m.tag !== 'Captain' ? ' · Captain' : ''}
                        </span>
                        {m.known && <span className="block break-words text-[9px] leading-tight text-[#8c96a8]">{m.known}</span>}
                      </span>
                      <span className="shrink-0 text-[9px] font-black uppercase tracking-widest text-[#7f899b] w-7 text-right">{m.pos}</span>
                      <span className="shrink-0 number-font text-[10px] text-slate-400 w-6 text-right">{m.age ?? ''}</span>
                      <span className="shrink-0 number-font text-[10px] text-slate-400 w-6 text-right">{m.ovr}</span>
                      <span className="shrink-0 w-12"><Bar pct={m.trust ?? 50} color={(m.trust ?? 50) >= 60 ? '#22E748' : (m.trust ?? 50) >= 40 ? '#F59E0B' : '#ef4444'} /></span>
                    </div>
                  ))}
                  {!!coachHere && (
                    <div className="flex items-center gap-2 pt-1">
                      <span className="min-w-0 flex-1">
                        <span className="block break-words text-[11px] text-slate-300 font-medium leading-tight">{coachHere.name}</span>
                        <span className="block break-words text-[9px] font-bold leading-tight text-sky-400">Head coach</span>
                      </span>
                      <span className="shrink-0 text-[9px] font-black uppercase tracking-widest text-[#7f899b] text-right">
                        {COACH_SYSTEMS[coachHere.system]?.label || ''}
                      </span>
                    </div>
                  )}
                  {/* Which way this club leans when it hands out the C (see
                      captainMaterial). */}
                  <p className="pt-1 text-[10px] text-[#8c96a8] leading-snug">{CAPTAIN_TASTE_LINE[captainTaste(player.team)]}</p>
                </div>
              )}

                  </div>
                )}
          {relative && (
            <div>
              <Heading>Family</Heading>
              <p className="text-[11px] text-slate-300 font-medium leading-tight">{relative.name}</p>
              <p className="text-[9px] font-bold leading-tight text-[#F59E0B]">{relative.tag}</p>
              <p className="mt-0.5 text-[10px] leading-snug text-[#8c96a8]">{relative.line}</p>
            </div>
          )}
          {/* WHAT THE CAREER ADDS UP TO */}
          <div>
            {/* On a wide screen these are on the right (see CareerPanel). */}
            <div className="2xl:hidden">
            <Heading>{bName} career</Heading>
            <div
              className="grid bg-[#101319] border border-[rgba(255,255,255,0.08)] rounded-xl overflow-hidden divide-x divide-[rgba(255,255,255,0.05)] text-center shadow-lg"
              style={{ gridTemplateColumns: `repeat(${isGoalie ? 5 : 5}, minmax(0, 1fr))` }}
            >
              {(isGoalie
                // A goalie's career was five numbers without the one he is
                // actually remembered by. Games goes: the record contains it.
                ? [[cRecord, 'W-L-OTL', 'text-white'], [cSV, 'SV%', 'text-white'], [cGAA, 'GAA', 'text-white'], [cSHO, 'SHO', 'text-[#22E748]']]
                : isDman
                  // A goalie's career line has been his own since the card was
                  // written. A defenceman's was the forwards', so nine hundred
                  // games of blocking shots and holding a plus had nowhere to
                  // appear.
                  ? [[cGP, 'Games', 'text-white'], [cG, 'Goals', 'text-white'],
                     [cA, 'Assists', 'text-white'], [cBLK, 'Blocks', 'text-[#c084fc]']]
                  // A forward's career, with the rate he is actually known
                  // by in it. Assists come off because points minus goals is
                  // the one cell a reader can do in his head, and the slot is
                  // worth more to the number that cannot be derived from the
                  // other four.
                  : player.pos === 'C'
                    ? [[cGP, 'Games', 'text-white'], [cG, 'Goals', 'text-white'],
                       [cPts, 'Points', 'text-[#22E748]'], [cFOPct, 'FO%', 'text-[#c084fc]']]
                    : [[cGP, 'Games', 'text-white'], [cG, 'Goals', 'text-white'],
                       [cPts, 'Points', 'text-[#22E748]'], [cShPct, 'S%', 'text-[#F59E0B]']]
              ).concat([[trophies, 'Trophies', 'text-[#F59E0B]']]).map(([v, l, tone]) => (
                <Cell key={l} value={v} label={l} tone={tone} />
              ))}
            </div>
            </div>

            {/* THE BOARD, DRAWN AS A BOARD.
                It was two rows in which the same slot meant two different
                things: "10 of 19" under his own name and "9 SHL" under the
                name above it, so the small grey text after the bold number was
                a class size on one line and a league on the other, and the
                two bold numbers were a rank both times but did not look like a
                sequence. Neither row said anything at all about why one of
                them was ninth and the other tenth, which makes a ranking a
                number to take on faith.

                Every column means one thing on every row now: the place, who,
                where he plays, and what he did last season, written the same
                way the free agency comparables write it. The size of the class
                moves up beside the heading, where it belongs, because it is a
                fact about the board rather than about him. */}
            {board?.myRank && board.near?.length > 0 && (
              <div className="mt-3 pt-3">
                <div className="flex items-baseline justify-between gap-2">
                  <Heading>Your draft year</Heading>
                  <span className="shrink-0 text-[10px] font-bold text-slate-400 tabular-nums">
                    {ordinal(board.myRank)}<span className="text-[#7f899b]"> of {board.total}</span>
                  </span>
                </div>
                <p className="text-[10px] text-[#8c96a8] leading-snug mb-2">
                  Central Scouting&rsquo;s list of {board.list}, the one your league puts you on.
                </p>

                {/* The header names each unit once, so no cell has to carry a
                    suffix. The draft-class block below works to the same rule.
                    Note the absence of number-font on the figures: that class
                    sets text-transform uppercase, so any cell with a word in it
                    comes out shouting, which is half of why the old pair of rows
                    looked the way they did. tabular-nums is what was wanted
                    here, and it lines the digits up into columns. */}
                <div className="flex items-center gap-2 pb-1 border-b border-[rgba(255,255,255,0.06)]
                                text-[8.5px] font-black uppercase tracking-[0.12em] text-[#7f899b]">
                  <span className="w-4 text-right shrink-0">#</span>
                  <span className="min-w-0 flex-1">Player</span>
                  <span className="hidden sm:block w-14 shrink-0">League</span>
                  <span className="w-7 text-right shrink-0">Pos</span>
                  <span className="w-8 text-right shrink-0">{board.goalie ? 'Catch' : 'Shot'}</span>
                  {boardLines && <span className="w-5 text-right shrink-0">GP</span>}
                  {boardLines && <span className="w-7 text-right shrink-0">{board.goalie ? 'SV%' : 'Pts'}</span>}
                </div>

                {board.near.map(r => (
                  <div
                    key={r.id}
                    className={`flex items-center gap-2 py-[3.5px] ${
                      r.me ? '-mx-1 px-1 rounded bg-[rgba(63,108,245,0.32)]' : ''}`}
                  >
                    <span className={`w-4 text-right shrink-0 text-[11px] tabular-nums ${
                      r.me ? 'text-[#9FB4FF] font-black' : 'text-[#7f899b] font-bold'}`}>
                      {r.rank}
                    </span>
                    <span className={`min-w-0 flex-1 break-words text-xs ${
                      r.me ? 'text-white font-black' : 'text-slate-300 font-medium'}`}>
                      {r.me ? 'You' : r.name}
                      {/* Narrow enough to lose the league column and the point
                          totals stop meaning anything, because fifty in the
                          SHL is not fifty in the USHL. It rides with the name
                          instead of disappearing. */}
                      {r.league && (
                        <span className={`sm:hidden font-medium ${r.me ? 'text-slate-300' : 'text-[#7f899b]'}`}>
                          {' · '}
                          {leagueFlag(r.league) && (
                            <img src={leagueFlag(r.league)} alt=""
                                 className="inline-block w-[11px] h-[8px] object-cover rounded-[1px] mr-[3px]" />
                          )}
                          {leagueLabel(r.league)}
                        </span>
                      )}
                    </span>
                    <span className={`hidden sm:flex w-14 shrink-0 items-center gap-1 text-[9.5px] font-bold ${r.me ? 'text-slate-300' : 'text-[#8c96a8]'}`}>
                      <LeagueTag league={r.league} flagClass="w-[13px] h-[9px]" />
                    </span>
                    <span className={`w-7 text-right shrink-0 text-[9px] font-black uppercase tracking-widest ${
                      r.me ? 'text-white' : 'text-[#7f899b]'}`}>
                      {r.pos}
                    </span>
                    <span className={`w-8 text-right shrink-0 text-[9px] font-black uppercase tracking-widest ${
                      r.me ? 'text-white' : 'text-[#7f899b]'}`}>
                      {r.shoots}
                    </span>
                    {boardLines && <span className={`w-5 text-right shrink-0 text-[11px] tabular-nums ${r.me ? 'text-slate-300' : 'text-[#8c96a8]'}`}>{r.line?.gp ?? ''}</span>}
                    {boardLines && (
                      <span className={`w-7 text-right shrink-0 text-[11px] font-bold tabular-nums ${r.me ? 'text-white' : 'text-slate-300'}`}>
                        {(board.goalie ? r.line?.sv : r.line?.pts) ?? ''}
                      </span>
                    )}
                  </div>
                ))}

                {board.nearFamily && <p className="text-[10px] text-slate-300 mt-1.5 leading-snug">{board.nearFamily}</p>}
                <p className="text-[10px] text-[#8c96a8] mt-1.5 leading-snug">
                  {board.myRank === 1
                    ? 'Nobody in your year is ranked above you.'
                    : `${board.ahead?.name || 'The man above you'} is the one to pass.`}
                  {boardMove !== 0 && (
                    <span className={boardMove > 0 ? 'text-[#22E748]' : 'text-[#ef4444]'}>
                      {` ${boardMove > 0 ? 'Up' : 'Down'} ${Math.abs(boardMove)} ${
                        Math.abs(boardMove) === 1 ? 'place' : 'places'} since last winter.`}
                    </span>
                  )}
                </p>
              </div>
            )}

            {/* YOUR DRAFT CLASS.
                Two names, a number each and "291 PTS" in nine-point grey,
                with no statement anywhere of what was being compared or to
                whom. It was also comparing across positions, so a goalie was
                shown a career point total and a shutdown defenceman was told
                he was four hundred behind the best centre in his year. The
                line under the heading now says the group and the measure
                once, which means the numbers themselves need no suffix. */}
            {rival && rival.career.seasons > 1 && (
              <div className="mt-3 pt-3">
                <Heading>{classWord(player) === 'draft class' ? 'Your draft class' : 'Your draft year'}</Heading>
                <p className="text-[10px] text-[#8c96a8] leading-snug mb-2">
                  Career {compareUnit}, against the best of the {myGroup} in your year.
                </p>
                {/* Why this name, in a line (peers.rivalWhy). */}
                <p className="text-[10px] text-slate-300 leading-snug mb-2">
                  Your rival, {rival.name}. {rivalWhy(player, rival)}
                </p>
                {[
                  { who: 'You', val: myCareerValue, line: playerStatLine(player), mine: true },
                  { who: rival.name, val: rivalValue, line: peerStatLine(rival, player.pos), mine: false }
                ].sort((x, y) => y.val - x.val).map((row, i) => (
                  <div key={row.who}
                       className={`flex items-center justify-between gap-3 py-1.5 ${
                         i === 0 ? 'border-b border-[rgba(255,255,255,0.05)]' : ''}`}>
                    <div className="min-w-0">
                      <p className={`text-xs break-words ${row.mine ? 'text-white font-black' : 'text-slate-300 font-medium'}`}>
                        {row.who}
                        {!row.mine && rival.retired && (
                          <span className={`${TAG} ml-1.5 align-middle text-slate-400`}>Retired</span>
                        )}
                      </p>
                      {/* A defenceman's number is two numbers added together,
                          so the two have to be legible underneath it. Without
                          this the card showed him a 592 and no way of telling
                          which half of his game it came from. */}
                      {isDman && (
                        <p className="text-[10px] text-[#7f899b] leading-tight mt-0.5 ">{row.line}</p>
                      )}
                      {/* Cups and trophies, for him and for you alike. */}
                      {(() => {
                        const mineT = careerTrophies(player);
                        const cups = row.mine ? mineT.team : (rival.career.titles || 0);
                        const awards = row.mine ? mineT.individual : (rival.career.trophies || 0);
                        const bits = [
                          cups > 0 && <span key="c" className="text-[#F59E0B] font-bold">{cups === 1 ? '1 cup' : `${cups} cups`}</span>,
                          awards > 0 && <span key="t" className="text-[#F59E0B] font-bold">{awards === 1 ? '1 trophy' : `${awards} trophies`}</span>
                        ].filter(Boolean);
                        return bits.length > 0 && (
                          <p className="text-[10px] leading-tight mt-0.5 flex flex-wrap gap-x-2">{bits}</p>
                        );
                      })()}
                    </div>
                    {/* A DEFENCEMAN GETS NO BLENDED NUMBER.
                        His rank comes from points plus a quarter of his
                        blocks, which put a bare 491 on the card next to a line
                        reading "238 points and 1010 blocks" and left the
                        reader to work out what the third number was. It exists
                        to order these two rows and nothing else, so it can do
                        that without being printed. A forward's figure is his
                        points and a goalie's is his shutouts, which say what
                        they are. */}
                    {!isDman && (
                      <span className={`shrink-0 number-font ${
                        row.mine ? 'text-white font-black text-base' : 'text-slate-300 font-bold text-sm'}`}>
                        {row.val}
                      </span>
                    )}
                  </div>
                ))}
                <p className="text-[10px] text-[#8c96a8] mt-1.5 leading-snug">
                  {myCareerValue === rivalValue
                    ? 'Dead level with him.'
                    : isDman
                      // "120 points and plus-minus clear of him" is not a
                      // sentence. For a defenceman the two halves are reported
                      // as the two things they are.
                      ? (() => {
                          const pts = cPts - ((rival.career.g || 0) + (rival.career.a || 0));
                          const blk = cBLK - (rival.career.blk || 0);
                          const half = (n, unit) => n === 0 ? `level on ${unit}`
                            : `${Math.abs(n)} ${unit} ${n > 0 ? 'up' : 'down'}`;
                          return `${half(pts, 'points')}, ${half(blk, 'blocks')}.`;
                        })()
                      : `${Math.abs(myCareerValue - rivalValue)} ${compareUnit} ${
                          myCareerValue > rivalValue ? 'clear of him' : 'behind him'}.`}
                </p>
              </div>
            )}

          </div>

              </div>
            )}
          </div>

          {/* Retiring ends the save, so it sits apart from the routine buttons
              around it. */}
          <button
            type="button"
            onClick={() => {
              if (window.confirm('Are you sure you want to retire? This will end your career permanently and calculate your final score.')) onRetire();
            }}
            className="w-full min-h-[44px] rounded-xl border border-[rgba(255,255,255,0.15)] bg-white/[0.03] text-[11px] font-black uppercase tracking-[0.18em] text-slate-200 hover:border-[#ef4444]/60 hover:text-[#ef4444] transition-colors cursor-pointer px-3 shrink-0"
          >
            Retire Now
          </button>

        </div>
      </div>
    </div>
  );
};

export default Dashboard;
