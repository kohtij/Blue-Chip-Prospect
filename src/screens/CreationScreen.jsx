import { keys as storeKeys } from '../utils/store';
import LeagueLogo from '../components/LeagueLogo';
import { useState, useEffect } from 'react';
import { useAppContext } from '../AppContext';
import { MASTER_ACHIEVEMENTS, getFullTeamName } from '../utils/appHelpers';
import { seasonYear } from '../utils/season';
import { formatMoney } from '../utils/gameHelpers';
import TeamLogo from '../components/TeamLogo';
import { leagueNation } from '../utils/peers';
import { leagueWithArticle } from '../utils/format';

// Every part of the name starts with a capital, whatever was typed: "connor
// mcdavid" is saved as "Connor Mcdavid", "jean-luc" as "Jean-Luc". A part
// typed all in capitals is lowered first, so "SMITH" comes out "Smith"; any
// other capitals inside a part (McDavid) are left as typed.
function capitalizeName(raw) {
  return String(raw || '').replace(/[^\s-]+/g, (w) => {
    const word = w.length > 2 && w === w.toUpperCase() ? w.toLowerCase() : w;
    return word.charAt(0).toUpperCase() + word.slice(1);
  });
}

export default function CreationScreen() {
  const { continueCareer, openPastCareer, handleStart, player, safeNationalities, savedCareer, setPlayer, setShowAchievementsMenu, showAchievementsMenu, unlockedAchievements } = useAppContext();
  // A career saved in this browser, if there is one to pick back up.
  const saved = savedCareer?.state?.player;
  const savedYear = saved ? seasonYear(saved) : null;
  
  const [showRecordsMenu, setShowRecordsMenu] = useState(false);
  const [showManualSetup, setShowManualSetup] = useState(false);
  const [showAllNations, setShowAllNations] = useState(false);
  const [isQuickStarting, setIsQuickStarting] = useState(false);
  
  // NEW: Minecraft-style random splash text for the rookie card badge
  const [splashText] = useState(() => {
    const texts = [
      "BAR DOWN", "TOP CHEESE", "WHEEL, SNIPE, CELLY",
      "GENERATIONAL", "FRANCHISE SAVIOR", "DIRTY DANGLES", "PUCKS IN DEEP",
      "LIGHT THE LAMP", "TAPE TO TAPE", "FUTURE HOF'ER", "CLUTCH", "PING!", "REAL GUD PRO",
      "GAME 7 HERO", "DRAFT STEAL", "FORECHECK, BACKCHECK, PAYCHECK", "TOE DRAG RELEASE"
    ];
    return texts[Math.floor(Math.random() * texts.length)];
  });
    
  const [savedCareers] = useState(() => {
    try { return JSON.parse(localStorage.getItem('hockey_career_history') || '[]'); } 
    catch { return []; }
  });

  // The careers kept whole, which can be opened. Ones from before 3.7 only
  // left their line in the list.
  const [whole, setWhole] = useState(() => new Set());
  useEffect(() => { storeKeys().then(k => setWhole(new Set(k))); }, []);

  useEffect(() => {
    if (isQuickStarting && player.startLeague && player.nat) handleStart();
  }, [isQuickStarting, player.startLeague, player.nat, handleStart]);

  // Quick Start draws nationality roughly in line with where hockey players
  // actually come from, and the league from where a player of that nationality
  // would be playing at sixteen. Manual setup takes any combination you like,
  // since imports are a real thing.
  const NATION_WEIGHTS = [
    ['CAN', 42], ['USA', 28], ['SWE', 10], ['RUS', 6], ['FIN', 5],
    ['CZE', 4], ['SVK', 2], ['SUI', 2], ['GER', 2], ['DEN', 1], ['LAT', 1]
  ];

  // Where a sixteen-year-old of each nationality is actually playing. The CHL
  // entries for Europeans are the import route, hence the small shares.
  // A sixteen-year-old is in junior hockey, wherever he is from, so a Swede
  // starts in J20 and a Finn in U20, and the senior league is something they
  // earn their way into.
  const START_LEAGUES = {
    CAN: [['OHL', 34], ['WHL', 30], ['QMJHL', 26], ['USHL', 10]],
    USA: [['USHL', 62], ['OHL', 16], ['WHL', 14], ['QMJHL', 8]],
    // A sixteen-year-old Swede or Finn is usually in his club's under-18 team,
    // and the best of them are already a level up.
    SWE: [['J18', 55], ['J20', 25], ['OHL', 8], ['WHL', 7], ['QMJHL', 5]],
    FIN: [['U18', 55], ['U20', 25], ['OHL', 8], ['WHL', 7], ['QMJHL', 5]],
    RUS: [['MHL', 76], ['OHL', 10], ['WHL', 8], ['QMJHL', 6]],
    DEN: [['DENU18', 30], ['DENU20', 15], ['J20', 25], ['OHL', 12], ['WHL', 10], ['QMJHL', 8]],
    NOR: [['NORU18', 30], ['NORU20', 15], ['J20', 25], ['OHL', 12], ['WHL', 10], ['QMJHL', 8]],
    DEFAULT: [['J20', 34], ['U20', 30], ['OHL', 14], ['WHL', 12], ['QMJHL', 10]]
  };

  const weightedPick = (pairs) => {
    const total = pairs.reduce((n, [, w]) => n + w, 0);
    let roll = Math.random() * total;
    for (const [value, w] of pairs) { roll -= w; if (roll <= 0) return value; }
    return pairs[pairs.length - 1][0];
  };

  // The leagues a sixteen-year-old can start in, and which one is home for the
  // nationality he has picked. Home comes from the same table Quick Start draws
  // on, so the two agree about where a Finn actually plays.
  const LEAGUE_OPTIONS = [
    { id: 'OHL', label: 'OHL' },
    { id: 'WHL', label: 'WHL' },
    { id: 'QMJHL', label: 'QMJHL' },
    { id: 'USHL', label: 'USHL' },
    { id: 'J20', label: 'J20' },
    { id: 'U20', label: 'U20' },
    { id: 'J18', label: 'J18' },
    { id: 'U18', label: 'U18' },
    { id: 'MHL', label: 'MHL' },
    // Only shown to a Dane or a Norwegian, where they're home.
    { id: 'DENU18', label: 'DEN U18', nat: 'DEN' },
    { id: 'DENU20', label: 'DEN U20', nat: 'DEN' },
    { id: 'NORU18', label: 'NOR U18', nat: 'NOR' },
    { id: 'NORU20', label: 'NOR U20', nat: 'NOR' }
  ].filter(l => !l.nat || l.nat === player.nat);

  const homeLeague = player.nat
    ? (START_LEAGUES[player.nat] || START_LEAGUES.DEFAULT)[0][0]
    : null;
  const homeLabel = homeLeague ? leagueWithArticle(homeLeague) : null;
  const natName = (safeNationalities || []).find(n => n.id === player.nat)?.name || 'young';
  // Home first, then the rest of his own country's leagues, then the others.
  const rank = (id) => (id === homeLeague ? 0 : leagueNation(id) === player.nat ? 1 : 2);
  const orderedLeagues = homeLeague
    ? [...LEAGUE_OPTIONS].sort((a, b) => rank(a.id) - rank(b.id))
    : LEAGUE_OPTIONS;

  // Seven nations cover most of hockey; the other nineteen are a click away.
  const tierOne = (safeNationalities || []).filter(n => n.tier === 1);
  const restNations = (safeNationalities || []).filter(n => n.tier !== 1);
  const visibleNations = showAllNations ? [...tierOne, ...restNations] : tierOne;

  // Choosing where he is from moves him to that country's league, unless he has
  // already said he wants to go elsewhere.
  const pickNationality = (natId) => {
    const nextHome = (START_LEAGUES[natId] || START_LEAGUES.DEFAULT)[0][0];
    // A Danish or Norwegian junior league isn't on offer to anyone else.
    const lockedElsewhere = /^(DEN|NOR)U/.test(player.startLeague || '') && !player.startLeague.startsWith(natId);
    const stillDefault = !player.startLeague || player.startLeague === homeLeague || lockedElsewhere;
    setPlayer(p => ({
      ...p,
      nat: natId,
      startLeague: stillDefault ? nextHome : p.startLeague,
      team: null
    }));
  };

  const handleQuickStart = () => {
    // Only offer nationalities the game actually knows about.
    const known = new Set((safeNationalities || []).map(n => n.id));
    const pool = NATION_WEIGHTS.filter(([id]) => known.size === 0 || known.has(id));
    const randomNat = weightedPick(pool.length ? pool : NATION_WEIGHTS);
    const randomLg = weightedPick(START_LEAGUES[randomNat] || START_LEAGUES.DEFAULT);

    setPlayer(p => ({ ...p, startLeague: randomLg, nat: randomNat, team: null }));
    setIsQuickStarting(true);
  };

  // `isolate` makes this screen its own layer, so the background layers below
  // (z -1) sit behind the panel but in front of the page's own black.
  return (
          <div className="min-h-svh flex items-center justify-center p-6 text-white relative isolate">

            {/* LAYER 1: base radial ambient glow, dim green heartbeat at center,
                fading to deep black at the edges. Fixed, and as tall as the screen with
                Safari's address bar hidden (lvh), so it covers the window and
                doesn't resize while the bar slides. */}
            <div
              className="fixed inset-x-0 top-0 h-lvh pointer-events-none z-[-1]"
              style={{
                background: 'radial-gradient(ellipse 80% 60% at center, rgba(14, 22, 44, 1) 0%, rgba(7, 10, 20, 1) 40%, #030303 100%)'
              }}
            />

            {/* LAYER 2: spotlight cone from above, like arena rigging casting
                a soft beam down onto the panel. */}
            <div
              className="fixed inset-x-0 top-0 h-lvh pointer-events-none z-[-1]"
              style={{
                background: 'radial-gradient(ellipse 50% 90% at center top, rgba(63,108,245, 0.10) 0%, transparent 60%)'
              }}
            />

            {/* LAYER 3: vignette, darkens the outer corners so the eye is
                drawn firmly to the center. Layers 3 and 4 are fixed to the
                window like the first two, so they cover the whole page and
                not just the column the panel sits in. */}
            <div
              className="fixed inset-x-0 top-0 h-lvh pointer-events-none z-[-1]"
              style={{
                background: 'radial-gradient(ellipse at center, transparent 40%, rgba(0, 0, 0, 0.4) 100%)'
              }}
            />

            {/* LAYER 4: drifting ice particles, 12 slow-rising specks with
                staggered timings and positions. Pure CSS, no state, no
                intervals, zero JS overhead. */}
            <div className="fixed inset-x-0 top-0 h-lvh pointer-events-none z-[-1] overflow-hidden">
              {[...Array(12)].map((_, i) => (
                <span
                  key={`particle-${i}`}
                  className="absolute rounded-full bg-white"
                  style={{
                    width: `${1 + (i % 3)}px`,
                    height: `${1 + (i % 3)}px`,
                    left: `${(i * 8.3) % 100}%`,
                    bottom: '-10px',
                    opacity: 0,
                    boxShadow: '0 0 4px rgba(63,108,245,0.6)',
                    animation: `creationDrift ${18 + (i % 6) * 3}s linear ${i * 2.5}s infinite`
                  }}
                />
              ))}
            </div>

            <style>{`
              @keyframes creationTitleShimmer {
                0%, 85%, 100% { background-position: -200% center; opacity: 0; }
                88%           { opacity: 1; }
                95%           { background-position: 200% center; opacity: 1; }
                98%           { opacity: 0; }
              }
              @keyframes creationTitleGlow {
                0%, 100% { text-shadow: 0 0 20px rgba(63,108,245, 0.15), 0 0 40px rgba(63,108,245, 0.08); }
                50%      { text-shadow: 0 0 25px rgba(63,108,245, 0.35), 0 0 60px rgba(63,108,245, 0.18); }
              }
              @keyframes creationDrift {
                0%   { transform: translateY(0) translateX(0);      opacity: 0; }
                10%  { opacity: 0.6; }
                50%  { transform: translateY(-50vh) translateX(20px); opacity: 0.8; }
                90%  { opacity: 0.4; }
                100% { transform: translateY(-105vh) translateX(-15px); opacity: 0; }
              }
              
              /* NEW: Holographic Trading Card CSS */
              @keyframes foilShimmer {
                0% { background-position: 200% center; }
                100% { background-position: -200% center; }
              }
              @keyframes cardFloat {
                0%, 100% { transform: translateY(0px); }
                50% { transform: translateY(-8px); }
              }
              
              .rookie-card {
                position: relative;
                background: linear-gradient(135deg, #111722 0%, #080b11 100%);
                box-shadow: 
                  0 0 0 1px rgba(255,255,255,0.05),
                  0 20px 50px rgba(0,0,0,0.5),
                  inset 0 0 0 2px rgba(63,108,245, 0.2);
              }

              .rookie-card::after {
                content: '';
                position: absolute;
                inset: 0;
                border-radius: inherit;
                pointer-events: none;
                background: linear-gradient(
                  115deg, 
                  transparent 20%, 
                  rgba(63,108,245, 0.05) 30%, 
                  rgba(255, 255, 255, 0.15) 45%, 
                  rgba(63,108,245, 0.05) 60%, 
                  transparent 80%
                );
                background-size: 200% auto;
                mix-blend-mode: color-dodge;
                animation: foilShimmer 8s linear infinite;
              }
              
              .jumbotron-text {
                font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
                text-shadow: 0 0 8px rgba(63,108,245,0.4);
              }
              
              .creation-title-wrap {
                position: relative;
                display: inline-block;
                animation: creationTitleGlow 5s ease-in-out infinite;
              }
              .creation-title-shimmer {
                position: absolute; inset: 0; pointer-events: none;
                background: linear-gradient(115deg, transparent 35%, rgba(255,255,255,0.8) 50%, transparent 65%);
                background-size: 200% auto;
                -webkit-background-clip: text;
                -webkit-text-fill-color: transparent;
                animation: creationTitleShimmer 12s linear infinite;
              }
            `}</style>

            <div className="w-full max-w-xl p-2 sm:p-3 bg-white/5 rounded-2xl shadow-2xl backdrop-blur-sm border border-white/10 relative z-10">
              
              {/* The "Protective Sleeve" wraps the actual rookie card */}
              <div className="rookie-card rounded-xl p-6 sm:p-10 text-center relative overflow-hidden">
                
                {/* Random Splash Text Replaces "FUTURE WATCH" */}
                <h2 className="text-[#9FB4FF] font-bold tracking-widest mb-2 sports-font text-sm sm:text-base relative z-10 uppercase">
                  {splashText}
                </h2>
                
                <h1 className="text-5xl sm:text-7xl font-black mb-6 sm:mb-8 text-white italic sports-font uppercase tracking-tighter drop-shadow-lg relative z-10">
                  <span className="creation-title-wrap">
                    BLUE CHIP PROSPECT
                    <span className="creation-title-shimmer" aria-hidden="true">BLUE CHIP PROSPECT</span>
                  </span>
                </h1>            
                
                {saved && (
                  <div className="relative z-10 mb-8 max-w-sm mx-auto rounded-xl border border-[#3F6CF5]/40 bg-[#3F6CF5]/[0.06] p-4 text-left shadow-[0_0_24px_rgba(63,108,245,0.12)]">
                    <p className="text-[10px] font-black tracking-[0.18em] text-[#9FB4FF] uppercase">Your Saved Career</p>
                    <p className="mt-1 text-lg font-black text-white uppercase sports-font break-words">{saved.name || 'Unnamed'}</p>
                    <p className="text-sm text-slate-300 break-words">
                      {saved.coach
                        ? `Coach · OVR ${saved.coach.ovr}`
                        : [saved.pos, `Age ${saved.age}`, saved.team ? getFullTeamName(saved.team, saved.league) : null, `${savedYear}/${String(savedYear + 1).slice(2)}`].filter(Boolean).join(' · ')}
                    </p>
                    <button
                      onClick={continueCareer}
                      className="mt-3 w-full btn-primary py-3 rounded-xl text-sm sm:text-base cursor-pointer sports-font tracking-[0.18em]"
                    >
                      CONTINUE
                    </button>
                    <p className="mt-2 text-xs text-slate-400">Starting a new career replaces this one.</p>
                  </div>
                )}

                {/* Silver Stamped Name Input */}
                <div className="relative mb-8 max-w-sm mx-auto z-10">
                  <input
                    type="text" placeholder="ENTER PLAYER NAME"
                    aria-label="Player name"
                    aria-describedby="name-hint"
                    autoComplete="off"
                    data-own-focus
                    className="w-full bg-transparent text-white placeholder:text-[#8c96a8] border-b-2 border-slate-700 pb-2 text-center text-2xl sm:text-3xl font-black sports-font uppercase focus:border-white outline-none transition-all drop-shadow-sm"
                    onChange={(e) => setPlayer({ ...player, name: capitalizeName(e.target.value) })}
                  />
                  {/* The start buttons stay disabled until there is a name, and
                      a disabled button cannot say why, so the field does. */}
                  <span id="name-hint" className="sr-only">You need a name before you can start a career.</span>
                                  </div>

              <div data-nosnippet className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 mb-8">
                {[
                  { id: 'LW', name: 'Left Wing', num: 13 },
                  { id: 'C', name: 'Center', num: 97 },
                  { id: 'RW', name: 'Right Wing', num: 88 },
                  { id: 'LD', name: 'Left Defense', num: 77 },
                  { id: 'RD', name: 'Right Defense', num: 8 },
                  { id: 'G', name: 'Goaltender', num: 31 }
                ].map(p => (
                  <button
                    key={p.id}
                    onClick={() => setPlayer({ ...player, pos: p.id, number: p.num })}
                    aria-pressed={player.pos === p.id}
                    className={`p-3 sm:p-4 rounded-xl border transition-colors cursor-pointer ${player.pos === p.id ? 'border-[#3F6CF5] bg-[#3F6CF5]/10' : 'border-[rgba(255,255,255,0.065)] bg-[#101319] hover:border-slate-500'}`}
                  >
                    <span className="block text-2xl sm:text-3xl font-black text-white sports-font">{p.id}</span>
                    <p className="text-[9px] sm:text-[10px] text-slate-400 font-bold uppercase mt-1 font-sans">{p.name}</p>
                  </button>
                ))}
              </div>

              {!showManualSetup ? (
                 <div data-nosnippet className="flex flex-col sm:flex-row gap-3 mb-4 w-full">
                   <button 
                     onClick={() => {
                       // Open on a valid combination rather than an empty one,
                       // so the only thing that ever has to be touched here is
                       // whatever the player actually wants to change.
                       if (!player.nat) {
                         setPlayer(p => ({ ...p, nat: 'CAN', startLeague: p.startLeague || 'OHL', team: null }));
                       }
                       setShowManualSetup(true);
                     }} 
                     disabled={!player.name} 
                     className={`flex-1 py-4 rounded-xl text-base sm:text-xl font-black sports-font tracking-widest transition-all flex flex-col items-center justify-center gap-1.5 ${
                       !player.name 
                         ? 'bg-[#101319] border border-slate-800 text-[#7f899b] cursor-not-allowed shadow-none' 
                         : 'bg-[#3F6CF5]/10 hover:bg-[#3F6CF5]/20 border border-[#3F6CF5]/40 text-[#9FB4FF] shadow-[0_0_15px_rgba(63,108,245,0.15)] hover:shadow-[0_0_25px_rgba(63,108,245,0.25)] cursor-pointer hover:scale-[1.02]'
                     }`}
                   >
                     <span className="leading-none">CUSTOMIZE PATH</span>
                     <span className="text-[9px] font-sans font-bold uppercase tracking-widest leading-none opacity-80">
                       Manual Setup
                     </span>
                   </button>
   
                   <button 
                     onClick={handleQuickStart} 
                     disabled={!player.name} 
                     className={`flex-1 py-4 rounded-xl text-base sm:text-xl font-black sports-font tracking-widest transition-all flex flex-col items-center justify-center gap-1.5 ${
                       !player.name 
                         ? 'bg-[#101319] border border-slate-800 text-[#7f899b] cursor-not-allowed shadow-none' 
                         : 'bg-[#F59E0B]/10 hover:bg-[#F59E0B]/20 border border-[#F59E0B]/40 text-[#F59E0B] shadow-[0_0_15px_rgba(245,158,11,0.15)] hover:shadow-[0_0_25px_rgba(245,158,11,0.25)] cursor-pointer hover:scale-[1.02]'
                     }`}
                   >
                     <span className="leading-none">🎲 QUICK START</span>
                     <span className="text-[9px] font-sans font-bold uppercase tracking-widest leading-none opacity-80">
                       Random League & Nation
                     </span>
                   </button>
                 </div>
              ) : (
                <div data-nosnippet className="animate-fade-in">
                  {/* Manual setup, ordered around the one fact that decides
                      the rest of it: where a sixteen-year-old plays follows
                      from where he is from. So: nationality first, the seven
                      that cover most careers in one row and the rest behind a
                      toggle, then the leagues with his home one chosen already
                      and marked. You can still put a Czech in the QMJHL. */}
                  <div className="flex items-center justify-between mb-3">
                     <h3 className="text-xs font-bold text-slate-400 tracking-widest uppercase">Where are you from</h3>
                     <button onClick={() => setShowManualSetup(false)} className="text-xs font-bold text-[#8c96a8] hover:text-white uppercase cursor-pointer">Cancel</button>
                  </div>

                  <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                    {visibleNations.map(n => (
                      <button
                        key={n.id}
                        onClick={() => pickNationality(n.id)}
                        aria-pressed={player.nat === n.id}
                        className={`pt-3 pb-1.5 px-1 rounded-xl border transition-colors cursor-pointer flex flex-col items-center justify-center gap-1.5 ${
                          player.nat === n.id
                            ? 'border-[#3F6CF5] bg-[#3F6CF5]/10 shadow-[0_0_10px_rgba(63,108,245,0.15)]'
                            : 'border-[rgba(255,255,255,0.065)] bg-[#101319] hover:border-slate-500'
                        }`}
                        title={n.name}
                      >
                        <img src={n.img} alt={n.name} className="w-7 h-5 object-cover rounded-sm shadow-sm" />
                        <span className={`text-[9px] font-bold font-sans uppercase tracking-widest ${player.nat === n.id ? 'text-[#9FB4FF]' : 'text-slate-400'}`}>
                          {n.id}
                        </span>
                      </button>
                    ))}
                  </div>

                  {restNations.length > 0 && (
                    <button
                      onClick={() => setShowAllNations(v => !v)}
                      aria-expanded={showAllNations}
                      className="mt-2 text-[10px] font-bold text-[#8c96a8] hover:text-white uppercase tracking-widest cursor-pointer"
                    >
                      {showAllNations ? 'Show fewer' : `+ ${restNations.length} more nations`}
                    </button>
                  )}

                  <h3 className="text-xs font-bold text-slate-400 tracking-widest uppercase mt-6 mb-1 text-left">Where you play now</h3>
                  <p className="text-[10px] text-[#8c96a8] font-sans mb-3 text-left">
                    {homeLeague
                      ? `Most sixteen-year-olds in ${natName} play in ${homeLabel}.`
                      : 'Pick the league you start in.'}
                  </p>
                  <div className="grid grid-cols-3 gap-2.5 mb-6 w-full">
                    {orderedLeagues.map(lg => (
                      <button
                        key={lg.id}
                        onClick={() => setPlayer({ ...player, startLeague: lg.id, team: null })}
                        aria-pressed={player.startLeague === lg.id}
                        className={`relative pt-3.5 pb-2.5 px-2 rounded-xl border transition-colors cursor-pointer ${player.startLeague === lg.id ? 'border-[#3b82f6] bg-[#3b82f6]/10' : 'border-[rgba(255,255,255,0.065)] bg-[#101319] hover:border-slate-500'}`}
                      >
                        {/* The league's logo over its name; a league without one shows the name alone. */}
                        <span className="flex justify-center mb-1.5 h-8 sm:h-9">
                          <LeagueLogo league={lg.id} className="w-8 h-8 sm:w-9 sm:h-9" fallback={false} />
                        </span>
                        <span className="block text-sm sm:text-base font-black text-white sports-font tracking-wide">{lg.label}</span>
                        {lg.id === homeLeague && (
                          <span className="absolute top-1 right-1.5 text-[7px] font-black uppercase tracking-widest text-[#9FB4FF]">Home</span>
                        )}
                      </button>
                    ))}
                  </div>

                  <button
                    onClick={() => handleStart(false)}
                    disabled={!player.name}
                    className={`w-full py-4 rounded-xl text-base sm:text-xl font-black sports-font tracking-widest transition-all mb-2 ${
                      player.name
                        ? 'bg-[#3F6CF5]/10 hover:bg-[#3F6CF5]/20 border border-[#3F6CF5]/40 text-[#9FB4FF] shadow-[0_0_15px_rgba(63,108,245,0.15)] hover:shadow-[0_0_25px_rgba(63,108,245,0.25)] cursor-pointer hover:scale-[1.02]'
                        : 'bg-[#101319] border border-slate-800 text-[#7f899b] cursor-not-allowed'
                    }`}
                  >
                    LACE UP THE SKATES
                  </button>
                  {!player.name && (
                    <p className="text-[10px] text-[#8c96a8] font-bold uppercase tracking-widest mb-4">Give him a name first</p>
                  )}
                </div>
              )}
              
              </div>

              <div data-nosnippet className="pt-6 mt-6 w-full flex flex-col gap-3 relative z-10">
                <button 
                  type="button"
                  onClick={() => { setShowAchievementsMenu(!showAchievementsMenu); setShowRecordsMenu(false); }}
                  aria-expanded={!!showAchievementsMenu}
                  className="w-full bg-[#101319] hover:bg-[#151a22] border border-[rgba(255,255,255,0.1)] p-4 rounded-xl flex items-center justify-between text-left transition-colors cursor-pointer group"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xl sm:text-2xl">🏆</span>
                    <div>
                      <p className="text-xs sm:text-sm font-black text-white sports-font uppercase tracking-wider group-hover:text-[#9FB4FF] transition-colors">
                        CAREER ACHIEVEMENTS
                      </p>
                      <p className="text-[10px] sm:text-xs text-slate-400 font-sans">
                        {unlockedAchievements.length} OF {MASTER_ACHIEVEMENTS.length} UNLOCKED
                      </p>
                    </div>
                  </div>
                  <span className={`text-slate-400 text-lg transition-transform duration-300 ${showAchievementsMenu ? 'rotate-180' : ''}`}>
                    ▼
                  </span>
                </button>

                {showAchievementsMenu && (
                  <div className="bg-[#0a0d12] border border-[rgba(255,255,255,0.065)] p-4 sm:p-5 rounded-xl max-h-[420px] overflow-y-auto space-y-3 text-left">
                    <div className="flex justify-between items-center pb-2 mb-3">
                      <span className="text-[10px] font-bold text-[#8c96a8] uppercase tracking-widest font-sans">
                        HALL OF FAME TROPHY CASE
                      </span>
                      <span className="text-[10px] font-bold text-[#9FB4FF] uppercase tracking-widest font-sans">
                        {Math.round((unlockedAchievements.length / MASTER_ACHIEVEMENTS.length) * 100)}% COMPLETE
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
                      {MASTER_ACHIEVEMENTS.map(a => {
                        const isUnlocked = unlockedAchievements.includes(a.id);
                        return (
                          <div 
                            key={a.id} 
                            className={`p-2.5 sm:p-3 rounded-xl border flex items-start gap-2.5 sm:gap-3 transition-all ${
                              isUnlocked 
                                ? 'bg-[#F59E0B]/10 border-[#F59E0B]/40 shadow-[0_0_10px_rgba(245,158,11,0.1)]' 
                                : 'bg-[#101319] border-[rgba(255,255,255,0.04)] opacity-50 grayscale'
                            }`}
                          >
                            <span className="text-xl sm:text-2xl shrink-0 mt-0.5">{isUnlocked ? a.icon : '🔒'}</span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-start justify-between gap-1 mb-0.5">
                                <h4 className={`text-[11px] sm:text-xs font-black uppercase tracking-wider sports-font leading-tight break-words ${isUnlocked ? 'text-[#F59E0B]' : 'text-slate-400'}`}>
                                  {a.name}
                                </h4>
                                {isUnlocked && <span className="text-[10px] font-bold text-[#9FB4FF] font-sans shrink-0 ml-1">✓</span>}
                              </div>
                              <p className="text-[10px] text-slate-400 font-sans leading-tight mt-0.5">
                                {a.desc}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <button 
                  type="button"
                  onClick={() => { setShowRecordsMenu(!showRecordsMenu); setShowAchievementsMenu(false); }}
                  aria-expanded={showRecordsMenu}
                  className="w-full bg-[#101319] hover:bg-[#151a22] border border-[rgba(255,255,255,0.1)] p-4 rounded-xl flex items-center justify-between text-left transition-colors cursor-pointer group"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xl sm:text-2xl">🏛️</span>
                    <div>
                      <p className="text-xs sm:text-sm font-black text-white sports-font uppercase tracking-wider group-hover:text-[#3b82f6] transition-colors">
                        HALL OF RECORDS
                      </p>
                      <p className="text-[10px] sm:text-xs text-slate-400 font-sans">
                        {savedCareers.length} PAST {savedCareers.length === 1 ? 'CAREER' : 'CAREERS'} LOGGED
                      </p>
                    </div>
                  </div>
                  <span className={`text-slate-400 text-lg transition-transform duration-300 ${showRecordsMenu ? 'rotate-180' : ''}`}>
                    ▼
                  </span>
                </button>

                {showRecordsMenu && (
                  <div className="bg-[#0a0d12] border border-[rgba(255,255,255,0.065)] p-4 sm:p-5 rounded-xl max-h-[420px] overflow-y-auto space-y-3 text-left">
                    <div className="flex justify-between items-center pb-2 mb-3">
                      <span className="text-[10px] font-bold text-[#8c96a8] uppercase tracking-widest font-sans">
                        PAST LEGENDS
                      </span>
                    </div>

                    {savedCareers.length === 0 ? (
                       <p className="text-[#8c96a8] text-sm italic font-sans text-center py-4">No past careers yet. Finish one and it shows up here.</p>
                    ) : (
                       <div className="flex flex-col gap-3">
                         {savedCareers.map(c => {
                           const opens = whole.has(`career:${c.id}`);
                           const Row = opens ? 'button' : 'div';
                           return (
                           <Row key={c.id} {...(opens ? { type: 'button', onClick: () => openPastCareer(c.id) } : {})}
                                className={`w-full text-left bg-[#101319] border border-[rgba(255,255,255,0.08)] p-4 rounded-xl flex items-center gap-4 ${opens ? 'cursor-pointer hover:border-[#3F6CF5]/60 transition-colors' : ''}`}>
                             
                             <div className="w-12 h-12 shrink-0 flex items-center justify-center">
                               {c.logo ? <TeamLogo teamId={c.logo} league={c.league || 'NHL'} isAHL={c.league === 'AHL'} size="small" /> : <span className="text-2xl">🏒</span>}
                             </div>
                             
                             <div className="min-w-0 flex-1">
                               {/* The score and Legend badges wrap under a long name
                                   instead of running off the card. */}
                               <div className="flex flex-wrap justify-between items-start gap-x-2 gap-y-1.5 mb-1">
                                 <h4 className="text-base sm:text-lg font-black text-white sports-font uppercase leading-none break-words">
                                   {c.name}
                                 </h4>
                                 <div className="flex flex-wrap items-center gap-2">
                                   {c.careerScore !== undefined && (
                                      <span className="text-[9px] font-black text-white bg-white/10 border border-white/20 px-2 py-0.5 rounded">
                                        SCORE: {c.careerScore.toLocaleString()}
                                      </span>
                                   )}
                                   {c.isLegend && (
                                      <span className="text-[9px] font-black text-[#F59E0B] bg-[#F59E0B]/10 border border-[#F59E0B]/30 px-2 py-0.5 rounded">
                                        LEGEND
                                      </span>
                                   )}
                                 </div>
                               </div>
                               
                               <p className="text-[10px] text-slate-400 font-bold uppercase font-sans break-words mb-2">
                                 {c.pos} · {c.team}
                               </p>
                               
                               <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-black sports-font tracking-widest">
                                 <span className="text-[#3b82f6] whitespace-nowrap">{c.games} GP</span>
                                 <span className="text-[#9FB4FF] whitespace-nowrap">{c.points} {c.pos === 'G' ? 'SV%' : 'PTS'}</span>
                                 <span className="text-[#F59E0B] whitespace-nowrap">{c.cups} {c.cups === 1 ? 'CUP' : 'CUPS'}</span>
                                 {c.awards !== undefined && <span className="text-[#c084fc] whitespace-nowrap">{c.awards} {c.awards === 1 ? 'AWARD' : 'AWARDS'}</span>}
                                 <span className="text-slate-300 hidden sm:inline whitespace-nowrap">{formatMoney(c.earnings)}</span>
                               </div>
                               {c.built && (
                                 <p className="mt-1.5 text-[10px] font-black uppercase tracking-widest text-[#9FB4FF] break-words">{c.built}</p>
                               )}
                               {c.coaching && (
                                 <p className="mt-1.5 text-[10px] font-black uppercase tracking-widest text-slate-400 break-words">
                                   Coach · {c.coaching.seasons} {c.coaching.seasons === 1 ? 'season' : 'seasons'} · {c.coaching.w}-{c.coaching.l}-{c.coaching.otl}{c.coaching.titles ? ` · ${c.coaching.titles} ${c.coaching.titles === 1 ? 'title' : 'titles'}` : ''}{c.coaching.awards ? ` · ${c.coaching.awards} ${c.coaching.awards === 1 ? 'award' : 'awards'}` : ''}{c.coaching.tier ? ` · ${c.coaching.tier}` : ''}
                                 </p>
                               )}
                               {opens && <p className="mt-2 text-[10px] font-black uppercase tracking-widest text-[#9FB4FF]">See the career</p>}
                             </div>
                           </Row>
                           );
                         })}
                       </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
}
