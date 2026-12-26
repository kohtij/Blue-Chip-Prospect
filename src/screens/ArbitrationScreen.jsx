import { useState, useEffect } from 'react';
import { useAppContext } from '../AppContext';
import { Choices, Crest, Page, Press, Split, Stat, Title } from '../home/kit';
import { say } from '../home/words';
import { getRole } from '../utils/appHelpers';
import { clubLook } from '../utils/clubLook';
import { formatMoney, formatMoney3 } from '../utils/gameHelpers';
import { isDefence } from '../utils/production';

// The dice, outside the component so a render can never be the thing that rolls them.
const roll = () => Math.random();

export default function ArbitrationScreen() {
  const { arbState, player, setActiveEvent, setArbState, setScreen } = useAppContext();
  const [usedArgs, setUsedArgs] = useState([]);

  const mood = arbState.mood ?? 50;
  const moodModifier = (mood - 50) * 0.006; 

  // The two attributes the case is argued on.
  //
  // A goalie got his own pair and everybody else was put on shooting, so a
  // shutdown defenceman walked into the hearing and argued his own value on
  // the one attribute his overall rating weights least. These are the two that
  // recomputeOvr leans on for each position: a defenceman is a body and a
  // brain, a forward is a shot and a brain, a goalie is his positioning and
  // his read.
  const statSum = player.pos === 'G'
    ? (player.skating + player.hockeyIQ)
    : isDefence(player.pos)
      ? (player.physicality + player.hockeyIQ)
      : (player.shooting + player.hockeyIQ);
  const baseImpactChance = statSum > 165 ? 0.90 : statSum > 145 ? 0.65 : 0.35;
  const impactChance = Math.max(0.1, Math.min(0.95, baseImpactChance + moodModifier));

  const relSum = (player.relationships?.teammates ?? 50) + (player.relationships?.coach ?? 50);
  const baseLeadChance = relSum >= 150 ? 0.95 : relSum >= 110 ? 0.70 : 0.30;
  const leadershipChance = Math.max(0.1, Math.min(0.95, baseLeadChance + moodModifier));

  const handleArgument = (argType) => {
    const gap = arbState.playerAsk - arbState.teamOffer;
    let swing = 0;
    let logMsg = "";
    let moodSwing = 0;

    const isHardball = argType === 'hardball';
    const hardballChance = Math.max(0.1, Math.min(0.95, 0.35 + moodModifier));
    const baseSuccess = isHardball ? hardballChance : (argType === 'impact' ? impactChance : leadershipChance);
    const success = roll() < baseSuccess;

    if (argType === 'impact') {
      swing = Math.round((gap * 0.12) / 25000) * 25000;
      moodSwing = success ? 15 : -15;
      logMsg = success 
        ? "You walk the arbitrator through your underlying numbers, and your number goes up." 
        : "The team's lawyer points out defensive lapses. The arbitrator frowns.";
    } 
    else if (argType === 'leadership') {
      swing = Math.round((gap * 0.10) / 25000) * 25000;
      moodSwing = success ? 20 : -10;
      logMsg = success 
        ? "Your character references are strong, and the arbitrator gives weight to your leadership." 
        : "The team's lawyer points to friction behind the scenes, and the arbitrator takes the team's side.";
    } 
    else if (isHardball) {
      const upSwing = Math.round((gap * 0.25) / 25000) * 25000;
      const downSwing = Math.round((gap * 0.20) / 25000) * 25000;
      swing = success ? upSwing : -downSwing;
      moodSwing = success ? 10 : -30;
      logMsg = success 
        ? "You compared yourself to the stars of the league, and the arbitrator agreed with your assessment." 
        : "You asked for star money, and the team's lawyer spent twenty minutes going over the lapses in your game.";
    }

    const newRuling = arbState.currentRuling + (success || isHardball ? swing : 0);

    setArbState(prev => ({
      ...prev,
      currentRuling: Math.max(prev.teamOffer, Math.min(prev.playerAsk, newRuling)),
      rounds: prev.rounds - 1,
      mood: Math.max(0, Math.min(100, (prev.mood ?? 50) + moodSwing)),
      log: [logMsg, ...prev.log]
    }));
    
    setUsedArgs(prev => [...prev, argType]);
  };

  // Auto-advance when out of arguments
  useEffect(() => {
    if (arbState.rounds === 0) {
      const timer = setTimeout(() => {
        const finalSalary = Math.round(arbState.currentRuling / 25000) * 25000;
        setActiveEvent({
          title: 'The Ruling',
          desc: `The hearing is over, and the arbitrator's ruling is binding.\n\nYou are awarded a 1-year, ${formatMoney(finalSalary)} contract.`,
          choices: [
            {
              label: 'Sign the binding contract',
              isRisky: false,
              feedback: `You're locked in for 1 year at ${formatMoney(finalSalary)}. Your relationship with the front office is bruised after the hearing.`,
              effect: { fanStatus: 0, ovr: 0, money: 0, rel: { coach: -15, media: 5 } },
              action: 'ACCEPT_ARBITRATION',
              actionData: { team: arbState.offerData.team, salary: finalSalary, years: 1, role: getRole(finalSalary, player) }
            }
          ],
          isOffseasonEvent: true
        });
        setScreen('event');
      }, 1500); 
      return () => clearTimeout(timer);
    }
  }, [arbState.rounds, arbState.currentRuling, arbState.offerData.team, player, setActiveEvent, setScreen]);

  const { team } = arbState.offerData;
  const look = clubLook(team, 'NHL');
  const at = Math.max(0, Math.min(100, ((arbState.currentRuling - arbState.teamOffer) / (arbState.playerAsk - arbState.teamOffer)) * 100));
  const left = arbState.rounds;
  const args = [
    { key: 'impact', title: 'Highlight Your On-Ice Impact', line: 'Point to your production, your hockey IQ and your intangibles.', chance: impactChance },
    { key: 'leadership', title: 'Cite Your Leadership', line: 'Lean on how well you get on with your teammates and the staff.', chance: leadershipChance },
    { key: 'hardball', title: 'Demand Superstar Money', line: 'Compare yourself to the best-paid players in the league. It can backfire badly.', chance: Math.max(0.1, Math.min(0.95, 0.35 + moodModifier)) }
  ].filter(a => a.key === 'hardball' || !usedArgs.includes(a.key));
  return (
    <Page>
      <Split look={look} width="web:w-[520px]" storyClass="web:!py-10" story={(
        <>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1"><Title size={62} phone={38}>The Hearing</Title><p className="head mt-2 text-[16px] web:text-[20px]">Binding Arbitration</p></div>
            <Crest team={team} league="NHL" on={look} className="w-[72px] h-[72px] web:w-[96px] web:h-[96px]" />
          </div>
          <Stat className="mt-5 web:mt-10" v={formatMoney3(arbState.currentRuling)} l="Where the arbitrator is leaning" size="text-[50px] web:text-[92px]" small="text-[15px] web:text-[19px]" />
          <div className="mt-4 web:mt-7 relative h-6 web:h-[34px]" style={{ background: look.deep.bg }}>
            <span className="absolute -inset-y-1.5 w-1 -ml-0.5 bg-white" style={{ left: `${at}%`, transition: 'left .5s' }} />
          </div>
          <div className="mt-3.5 flex justify-between"><Stat v={formatMoney3(arbState.teamOffer)} l="Their Offer" size="text-[21px] web:text-[27px]" /><Stat v={formatMoney3(arbState.playerAsk)} l="Your Ask" size="text-[21px] web:text-[27px]" className="text-right" /></div>
          <div className="mt-5 web:mt-7 flex items-center gap-4 text-[16px] web:text-[18px] font-bold">
            <span>His Mood</span><span className="flex-1 h-3.5 web:h-[18px]" style={{ background: look.deep.bg }}><span className="block h-full bg-picked" style={{ width: `${mood}%`, transition: 'width .5s' }} /></span><span className="w-[92px] text-right">{mood > 60 ? 'Receptive' : mood > 40 ? 'Even' : 'Annoyed'}</span>
          </div>
        </>
      )}>
        <h2 className="head text-[20px] web:text-[25px] leading-[1.1]">{left > 0 ? `${left} ${left === 1 ? 'Argument' : 'Arguments'} Left` : 'The Ruling Is Coming'}</h2>
        <p role="status" className="mt-1.5 mb-4 web:mb-7 min-h-[4.2em] web:min-h-[3em] text-[17px] web:text-[20px] leading-[1.42] font-medium">{say(left > 0 ? arbState.log[0] : `${arbState.log[0]} The arbitrator is writing it down.`)}</p>
        {left > 0 && (
          <Choices>
            {args.map(a => (
              <button key={a.key} type="button" data-choice onClick={() => handleArgument(a.key)} className="press w-full px-4 py-4 web:px-6 web:py-5 web:min-h-[104px] flex items-center justify-between gap-5">
                <span className="min-w-0"><b className="head block text-[19px] web:text-[25px] leading-[1.12]">{a.title}</b><span className="block mt-1.5 text-[16px] web:text-[17px] leading-[1.35] font-medium">{a.line}</span></span>
                <span className="shrink-0 text-right"><b className="wide block text-[27px] web:text-[38px] leading-none">{Math.round(a.chance * 100)}%</b><span className="label block mt-1 text-[14px] web:text-[16px]">to land</span></span>
              </button>
            ))}
            {left < 3 && <Press onClick={() => setArbState(prev => ({ ...prev, rounds: 0 }))}>Rest Your Case and Settle</Press>}
          </Choices>
        )}
      </Split>
    </Page>
  );
}
