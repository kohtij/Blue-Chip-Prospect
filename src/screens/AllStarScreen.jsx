import { useEffect, useState } from 'react';
import { useAppContext } from '../AppContext';
import { applyOvrDelta, recomputeOvr, capFanStatus } from '../utils/gameHelpers';
import AllStarAccuracy from '../components/AllStarAccuracy';
import { Sides } from '../components/rink/sides';
import { GameFrame } from '../components/minigame/Shell';
import { SHAPES } from '../components/minigame/frame';
import { clubLook } from '../utils/clubLook';
import { ALL_STARS } from '../utils/kits';
import AllStarHardestShot from '../components/AllStarHardestShot';
import AllStarFastestSkater from '../components/AllStarFastestSkater';
import AllStarSaveStreak from '../components/AllStarSaveStreak';
import { Choice, Choices, Gains, Go, Lead, Onward, Page, Press, Split, Steps, Tag, Title } from '../home/kit';
import { BLUE } from '../home/look';
import { signed } from '../home/words';
import { useSlide } from '../home/turn';

const getHostCities = (league) => {
    switch(league) {
        case 'NHL': return ['Las Vegas', 'Montreal', 'Nashville', 'Toronto', 'Tampa Bay', 'New York', 'Los Angeles', 'Chicago', 'Boston', 'Dallas', 'Denver'];
        case 'AHL': return ['Hershey', 'Coachella Valley', 'Chicago', 'Laval', 'Springfield', 'Syracuse', 'Grand Rapids'];
        case 'OHL': return ['London', 'Saginaw', 'Kitchener', 'Oshawa', 'Guelph', 'Windsor'];
        case 'WHL': return ['Kamloops', 'Moose Jaw', 'Kelowna', 'Portland', 'Saskatoon', 'Red Deer'];
        case 'QMJHL': return ['Halifax', 'Quebec City', 'Rouyn-Noranda', 'Moncton', 'Gatineau'];
        case 'USHL': return ['Fargo', 'Dubuque', 'Green Bay', 'Sioux City', 'Omaha'];
        case 'NCAA': return ['Boston', 'St. Paul', 'Tampa', 'Detroit', 'Pittsburgh', 'Buffalo'];
        case 'SHL': return ['Stockholm', 'Gothenburg', 'Karlstad', 'Skellefteå', 'Växjö'];
        case 'LIIGA': return ['Helsinki', 'Tampere', 'Oulu', 'Turku', 'Rauma'];
        default: return ['The Host City'];
    }
};

const SKILLS = {
  accuracy: { Play: AllStarAccuracy, name: 'Accuracy Shooting', story: 'Four targets hang in the corners. Hit all four in under 3.5 seconds to win. Two seconds is the record.' },
  hardestShot: { Play: AllStarHardestShot, name: 'Hardest Shot', story: 'Three shots, and the best one counts. Shoot when the marker is in the green. You need to beat 100 mph to win.' },
  fastestSkater: { Play: AllStarFastestSkater, name: 'Fastest Skater', story: 'One lap against the record. Left, right, left, right, and don’t break the rhythm.' },
  saveStreak: { Play: AllStarSaveStreak, name: 'Save Streak', story: 'Ten of the best shooters in the league come down one at a time. Get to the ring before the puck does. Seven saves wins it.' }
};

export default function AllStarScreen() {
  const { handleTrain, player, setPlayer, screenProgress, setScreenProgress } = useAppContext();

  // WHERE THE WEEKEND HAD GOT TO. Saved with the career (see screenProgress
  // in App), so a reload comes back to the same city, the same step and the
  // same results instead of a fresh weekend. Tied to the season, so last
  // year's weekend is never read for this one.
  const weekendKey = `asg-${player.stats?.seasonsPlayed || 0}`;
  const saved = screenProgress?.kind === 'all-star' && screenProgress.key === weekendKey ? screenProgress.data : null;

  // The All-Star Game is an exhibition in late January, about sixty per cent of
  // the way through the schedule. The weekend ending does not end the season: it
  // sends the player back out to play on towards the deadline in March.
  // `who` is the player with the weekend applied.
  const finishSeason = (who) => {
    setScreenProgress(null);
    handleTrain(null, who);
  };
  
  // Use the league the player earned the nod in, which may not be the one he is
  // active in now
  const asgLeague = player.currentAsg || player.league;
  
  const [city] = useState(() => {
     if (saved?.city) return saved.city;
     const pool = getHostCities(asgLeague);
     return pool[Math.floor(Math.random() * pool.length)];
  });
  
  const isCaptain = player.ovr >= 90 || player.fanStatus >= 600;

  const [phase, setPhase] = useState(saved?.phase || 'intro');
  useSlide(phase);
  // The captain's draft philosophy starts on a sensible default rather than
  // being a screen of its own. It buffs the skills competition, so having one
  // selected is strictly better than being made to pick one before you are
  // allowed to see the weekend.
  const [captainStrategy, setCaptainStrategy] = useState(saved ? saved.captainStrategy : (isCaptain ? 'speed' : null));
  const [carpetFeedback, setCarpetFeedback] = useState(saved?.carpetFeedback || null);
  const [skillsFeedback, setSkillsFeedback] = useState(saved?.skillsFeedback || null);

  // Whether the flashy suit lands is rolled when the weekend opens rather than
  // at the moment of the click, which keeps the roll out of render entirely.
  const [dripLands] = useState(() => saved ? !!saved.dripLands : Math.random() > 0.4);

  const [minigameType] = useState(() => {
     if (player.pos === 'G') return 'saveStreak';
     const games = ['accuracy', 'hardestShot', 'fastestSkater'];
     return games[(player.stats?.seasonsPlayed || 0) % games.length];
  });

  useEffect(() => {
    setScreenProgress({
      kind: 'all-star', key: weekendKey,
      data: { city, phase, captainStrategy, carpetFeedback, skillsFeedback, dripLands }
    });
  }, [weekendKey, city, phase, captainStrategy, carpetFeedback, skillsFeedback, dripLands, setScreenProgress]);

  const handleDecline = () => {
     setPlayer(p => ({ 
         ...p, 
         stamina: Math.min(100, p.stamina + 1),
         fanStatus: Math.max(0, p.fanStatus - 5),
         relationships: {
             ...p.relationships,
             media: Math.max(0, (p.relationships?.media ?? 50) - 15)
         }
     }));
     setPhase('declined');
  };

  const handleQuickSim = () => {
     setCarpetFeedback({ msg: "You kept a low profile and saved your energy for the regular season.", fanHit: 5, mediaHit: 0, coachHit: 0 });
     // No event was entered and no score was posted, so the result panel
     // doesn't report one.
     setSkillsFeedback({ msg: "You made a brief, respectful appearance at the skills competition and left the stage to the others.", ovrBoost: 0, fanBoost: 5, simmed: true });
     setPhase('result');
  };

  // Picking a philosophy doesn't advance anything; the entrance below is what
  // commits the weekend.
  const handleCaptainDraft = (strategy) => setCaptainStrategy(strategy);

  const handleCarpetChoice = (type) => {
    let msg, fanHit = 0, mediaHit = 0, coachHit = 0, goodWork = 0;

    if (type === 'safe') {
      msg = "You spent an hour signing autographs for kids.";
      fanHit = 15;
    } else if (type === 'risky') {
      if (dripLands) {
        msg = "Your suit went viral, and the fans loved it.";
        fanHit = 40;
      } else {
        msg = "You wore something nobody could explain and got roasted online for it.";
        fanHit = -15;
      }
    } else if (type === 'classy') {
      msg = "You went to the hospital fundraiser, and your coach and the media both noticed.";
      fanHit = 10; mediaHit = 10; coachHit = 5; goodWork = 1;
    } else if (type === 'spicy') {
      msg = "You called out your division rivals in an interview. The fans loved it, and the media thought it was out of line.";
      fanHit = 25; mediaHit = -10;
    }

    setCarpetFeedback({ msg, fanHit, mediaHit, coachHit, goodWork });
    // Straight onto the ice. What the entrance earned is shown once, on the
    // result screen at the end of the weekend.
    setPhase('skills-comp');
  };

  const handleMinigameComplete = (result) => {
    setSkillsFeedback(result);
    setPhase('result');
  };

  const finishAllStar = () => {
    const totalFans = Math.min(50, (carpetFeedback?.fanHit || 0) + (skillsFeedback?.fanBoost || 0));
    const totalOvr = Math.min(2, skillsFeedback?.ovrBoost || 0);

    // Built here and handed on, because the season carries on straight away
    // from this player.
    const withOvr = applyOvrDelta(player, totalOvr);
    const after = {
        ...withOvr,
        fanStatus: capFanStatus(withOvr.fanStatus + totalFans),
        communityWork: (withOvr.communityWork || 0) + (carpetFeedback?.goodWork || 0),
        ovr: recomputeOvr(withOvr),
        relationships: {
           ...withOvr.relationships,
           media: Math.min(100, Math.max(0, (withOvr.relationships?.media ?? 50) + (carpetFeedback?.mediaHit || 0))),
           coach: Math.min(100, Math.max(0, (withOvr.relationships?.coach ?? 50) + (carpetFeedback?.coachHit || 0)))
        }
    };
    setPlayer(after);
    finishSeason(after);
  };

  const [onIce, setOnIce] = useState(false);
  if (phase === 'skills-comp') {
    const { Play, name, story } = SKILLS[minigameType];
    return (
      <Sides.Provider value={ALL_STARS}>
        <GameFrame name={name} story={story} when="All-Star Weekend, the Skills Night" club={clubLook(player.team, player.league)} shape={SHAPES[minigameType]}
                   started={onIce} onStart={() => setOnIce(true)} onComplete={handleMinigameComplete}>
          {(onComplete) => <Play onComplete={onComplete} strategy={captainStrategy} />}
        </GameFrame>
      </Sides.Provider>
    );
  }

  const eventName = asgLeague === 'NCAA' ? 'NCAA All-American Game' : `${asgLeague} All-Star Game`;
  const steps = <Steps look={BLUE} at={phase === 'intro' ? 0 : 2} steps={[{ name: 'Friday', sub: 'Red Carpet' }, { name: 'Saturday', sub: 'Skills' }, { name: 'Sunday', sub: 'The Game' }]} />;
  const stars = (
    <div aria-hidden="true" className="flex gap-2 web:gap-3.5 mb-3 web:mb-8">
      {[0, 1, 2].map(i => <svg key={i} viewBox="0 0 24 24" className="w-9 h-9 web:w-[90px] web:h-[90px]"><path d="M12 1L15.4 8.6L23.6 9.4L17.4 14.9L19.2 23L12 18.7L4.8 23L6.6 14.9L.4 9.4L8.6 8.6Z" fill="#FFC61A" /></svg>)}
    </div>
  );

  if (phase === 'declined') {
    return (
      <Page>
        <Split look={BLUE} story={<><Title size={66}>Invitation Declined</Title><Lead>You skipped the All-Star Weekend to rest. The league suspends you for one game for that, and the media wonder how much you care.</Lead></>}>
          <Gains items={[{ v: '+1', l: 'Stamina' }, { v: '-5', l: 'Fans', bad: true }, { v: '-15', l: 'Media', bad: true }]} />
          <Onward><Go onClick={() => finishSeason(player)}>Back to the Season</Go></Onward>
        </Split>
      </Page>
    );
  }

  if (phase === 'result' && skillsFeedback && carpetFeedback) {
    const fans = Math.min(50, carpetFeedback.fanHit + skillsFeedback.fanBoost);
    const score = minigameType === 'saveStreak' ? [skillsFeedback.time, 'Saves in a Row']
      : skillsFeedback.time ? [skillsFeedback.time.toFixed(2), 'Seconds'] : [skillsFeedback.speed?.toFixed(1), 'Miles an Hour'];
    const gains = [
      fans && { v: signed(fans), l: 'Fans', bad: fans < 0 },
      skillsFeedback.ovrBoost > 0 && { v: `+${Math.min(2, skillsFeedback.ovrBoost)}`, l: 'OVR' },
      carpetFeedback.mediaHit && { v: signed(carpetFeedback.mediaHit), l: 'Media', bad: carpetFeedback.mediaHit < 0 },
      carpetFeedback.coachHit > 0 && { v: `+${carpetFeedback.coachHit}`, l: 'Coach' }
    ].filter(Boolean);
    return (
      <Page>
        {steps}
        <Split look={BLUE} story={(
          <>
            {stars}
            <Title size={skillsFeedback.simmed ? 60 : 54}>{skillsFeedback.simmed ? 'Your Weekend' : skillsFeedback.eventName}</Title>
            {!skillsFeedback.simmed && <p className="mt-3 web:mt-6"><b className="wide block text-[56px] web:text-[104px] leading-[.9]">{score[0]}</b><span className="label text-[17px] web:text-[20px]">{score[1]}</span></p>}
          </>
        )}>
          <div className="bg-white px-4 py-3.5 web:px-6 web:py-5 flex flex-col gap-2 web:gap-3 text-[17px] web:text-[20px] leading-[1.4] font-medium">
            <p>{carpetFeedback.msg}</p><p>{skillsFeedback.msg}</p>
          </div>
          <Gains items={gains} className="mt-2 web:mt-3" />
          <Onward><Go onClick={finishAllStar}>Back to the Season</Go></Onward>
        </Split>
      </Page>
    );
  }

  return (
    <Page>
      {steps}
      <Split look={BLUE} story={(
        <>
          {stars}
          <Title size={80}>{player.league === 'NCAA' ? 'All-American Weekend' : 'All-Star Weekend'}</Title>
          <Lead>{isCaptain ? 'You’re a captain, one of the league’s top vote-getters. ' : ''}The carpet outside the arena in {city} is swarming with media. How do you turn up?</Lead>
          {isCaptain && (
            <div className="mt-4 web:mt-7 bg-navy px-4 py-3.5 web:px-[22px] web:py-5">
              <h2 className="head text-[18px] web:text-[21px] leading-[1.12]">Pick Your Team</h2>
              <p className="mt-1 text-[16px] web:text-[17px] leading-[1.4] font-medium">You draft a squad for the {eventName}. What you go for helps you in the skills on Saturday.</p>
              <div role="group" aria-label="What you go for" className="mt-3 grid grid-cols-3 gap-1.5">
                {[['speed', 'Speed'], ['power', 'Power'], ['grit', '200-Foot']].map(([key, label]) => <Press key={key} on={captainStrategy === key} onClick={() => handleCaptainDraft(key)} className="!px-2">{label}</Press>)}
              </div>
            </div>
          )}
        </>
      )}>
        <Choices>
          <Choice title="Sign autographs" line="Sign hockey sticks and posters for the kids until the Sharpie runs out." tag={<span className="block mb-[9px]"><Tag>Safe</Tag></span>} onClick={() => handleCarpetChoice('safe')} />
          <Choice title="Drip check" line="Wear an absurdly flashy designer outfit." risk={0.6} onClick={() => handleCarpetChoice('risky')} />
          <Choice title="Charity gala" line="Attend the host city hospital fundraiser." tag={<span className="block mb-[9px]"><Tag bg="#1F5FD0">Classy</Tag></span>} onClick={() => handleCarpetChoice('classy')} />
          <Choice title="Rivalry banter" line="Talk some trash about your division rivals." tag={<span className="block mb-[9px]"><Tag bg="#8A5208">Spicy</Tag></span>} onClick={() => handleCarpetChoice('spicy')} />
          <div className="flex gap-2">
            <Press onClick={handleQuickSim} className="flex-1 !min-h-[56px]">Skip to Sunday Night</Press>
            {player.age >= 32 && <Press onClick={handleDecline} className="flex-1 !min-h-[56px]">Decline and Rest</Press>}
          </div>
        </Choices>
      </Split>
    </Page>
  );
}
