import { useState } from 'react';
import { useAppContext } from '../AppContext';
import hanger from '../art/hanger.svg?raw';
import { euroLeagues, getTeamData, juniorLeagues } from '../data/teams';
import { Art, Crest, Go, Lead, Moment, Onward, Page, Press, Split, Title } from '../home/kit';
import { BLUE, ground } from '../home/look';
import { say } from '../home/words';
import { getFullTeamName } from '../utils/appHelpers';
import { clubLook } from '../utils/clubLook';
import { familyLine } from '../utils/family';
import { leagueWithArticle } from '../utils/format';
import { formatMoney, ordinal, rightsExpiryYear, withTeamArticle } from '../utils/gameHelpers';
import { classSalt, compGroup, draftBoard, flagFor, groupName, leagueLabel, positionDraftSlot, roomProspect } from '../utils/peers';

export default function DraftScreen() {
  const { handleDraftChoice, player, seasonRecap } = useAppContext();

  const isFirstRound = seasonRecap?.draftPick <= 32;

  // The night as it was run (see utils/draftNight.js). A save drafted before
  // the room was simulated has none, and falls back to the class board.
  const night = player.draftNight && player.draftNight.myPick === seasonRecap?.draftPick ? player.draftNight : null;

  // Drawn once, so the room doesn't reshuffle while the player reads it.
  const [board] = useState(() => {
    if (!seasonRecap?.draftPick) return null;
    if (!night) return draftBoard(player.peers, seasonRecap.draftPick, player.name, 3, player.leagueState, seasonRecap.draftedBy?.id);
    // Past the second round the game doesn't run the room pick by pick, so
    // the picks around a late one are the rest of the room, in standard order.
    const byPick = new Map(night.picks.map(r => [r.pick, r]));
    const salt = classSalt(player.peers);
    const taken = new Set(night.picks.map(r => r.name));
    // There are 224 picks and no more: the board around the last one stops at it.
    const at = (n) => {
      if (n < 1 || n > 224) return null;
      const r = byPick.get(n);
      if (r) return { name: r.name, worldId: r.worldId, pick: n, pos: r.pos, flag: flagFor(r.nat), team: r.team, via: r.from, from: r.juniorTeam, fromLeague: r.juniorLeague };
      const x = roomProspect(salt, n, taken);
      return { name: x.name, pick: n, pos: x.pos, flag: flagFor(x.nat), team: night.standard?.[(n - 1) % (night.standard?.length || 32)] || null, from: x.juniorTeam, fromLeague: x.juniorLeague };
    };
    const me = night.myPick;
    const before = [me - 3, me - 2, me - 1].map(at).filter(Boolean);
    const after = [me + 1, me + 2, me + 3].map(at).filter(Boolean);
    return { before, after, via: night.myFrom, family: familyLine(player, [...before, ...after]) };
  });

  // PASSED OVER. The whole night went by without his name.
  if (seasonRecap?.undrafted) {
    const nextAgeOut = juniorLeagues.includes(player.league) ? 21 : 22;
    const againNextYear = (player.age + 1) < nextAgeOut;
    const isUSHL = player.league === 'USHL';
    const backLabel = player.league === 'NCAA' ? 'Back to the NCAA'
      : euroLeagues.includes(player.league) ? `Back to ${leagueWithArticle(player.league)}`
        : 'Return to Juniors';
    return (
      <Moment look={BLUE} title="Not Drafted" size={88} art={<Art svg={hanger} className="w-[230px] h-[232px] web:w-[480px] web:h-[484px]" />}
              note={againNextYear ? "You're eligible again next summer." : 'That was your last draft.'}
              go={!isUSHL && <Go onClick={() => handleDraftChoice('UNDRAFTED')}>{backLabel}</Go>}
              choices={isUSHL && [
                <Go key="back" onClick={() => handleDraftChoice('UNDRAFTED')}>{backLabel}</Go>,
                <Go key="look" onClick={() => handleDraftChoice('EXPLORE_OPTIONS')}>Explore Options</Go>
              ]}>
        <p>All 224 picks went by, and your name wasn’t called.</p>
        <p>{againNextYear ? 'Clubs like taking a second look at players to see how good they can get a year later.' : 'The way in from here is a free-agent deal.'} Plenty of NHL players were never drafted at all.</p>
        {seasonRecap.insurancePaid > 0 && <p>Your loss-of-value policy pays out {formatMoney(seasonRecap.insurancePaid)} for the draft position the injury cost you.</p>}
      </Moment>
    );
  }

  // The night around him: the lottery, and why the club that took him did.
  const clubName = (id) => withTeamArticle(getFullTeamName(id, 'NHL'), 'NHL');
  const ClubName = (id) => withTeamArticle(getFullTeamName(id, 'NHL'), 'NHL', true);
  const lotteryLine = night?.lottery?.length
    ? night.lottery.map(w => {
      const drew = w.draw === 2 ? 'the second draw' : 'the Draft Lottery';
      return w.capped
        ? `${ClubName(w.teamId)} won ${drew} from ${ordinal(w.from)}. A team can only move up ten places, so they pick ${ordinal(w.to)}.`
        : `${ClubName(w.teamId)} won ${drew} and moved up from ${ordinal(w.from)} to ${ordinal(w.to)}.`;
    }).join(' ')
    : null;
  const reasonLine = (() => {
    if (!night?.reason) return null;
    const gm = night.reason.gm;
    const said = [];
    for (const l of night.reason.lines || []) {
      if (l.kind === 'traded') said.push(`${ClubName(night.myTeam)} made this pick with one they got from a trade with ${clubName(l.from)}.`);
      if (!gm) continue;
      const who = `General Manager ${gm}`;
      if (l.kind === 'need') said.push(`${who} came into the night short of ${l.group} in the system.`);
      if (l.kind === 'likes') said.push(`${who} has always favoured ${l.group}.`);
      if (l.kind === 'nation') said.push(`${who} leans on his ${l.adj} scouts more than most.`);
      if (l.kind === 'route') said.push(`${who} likes ${l.text}.`);
      if (l.kind === 'upside') said.push(`${who} drafts for ceiling over certainty.`);
      if (l.kind === 'safe') said.push(`${who} prefers prospects he's sure about.`);
    }
    return said.length ? said.join(' ') : null;
  })();

  const clubId = seasonRecap?.draftedBy?.id;
  const look = clubLook(clubId, 'NHL');
  const pick = seasonRecap?.draftPick;

  // How many players at his position the whole draft took before him. The
  // night is run pick by pick and kept, so this is a count, not an estimate.
  const draftSlot = (() => {
    if (!pick) return null;
    const group = compGroup(player.pos);
    if (night) return night.picks.filter(r => !r.me && r.pick < night.myPick && compGroup(r.pos) === group).length + 1;
    return positionDraftSlot(player.peers, player.pos, pick).draftSlot;
  })();
  const takenLine = draftSlot
    ? `You were the ${draftSlot === 1 ? 'first' : ordinal(draftSlot)} ${groupName(compGroup(player.pos), false)} taken.`
    : null;

  // Where he went, and where the final Central Scouting list had him. The list
  // and the projection are read off the same field the room drafted from (see
  // centralScouting), so the two can be compared. A player passed over in an
  // earlier year has no board in this draft.
  const passed = (player.passedOver || []).length > 0 && seasonRecap?.classDone;
  const placeLine = passed ? `Passed over in ${player.passedOver.join(' and ')}, you went ${ordinal(pick)} overall in ${seasonRecap.draftYear}. ${takenLine || ''}`
    : !pick || seasonRecap?.classDone ? null : (() => {
      const proj = seasonRecap.projectedPick, diff = proj ? proj - pick : null;
      const tail = !player.scoutRank ? '' : proj
        ? ` Central Scouting had you going around pick ${proj}, and you went ${diff >= 4 ? `${diff} picks earlier than that` : diff <= -4 ? `${-diff} picks later than that` : 'about where they said'}.`
        : ` Central Scouting's final list had you ${ordinal(player.scoutRank)} among ${seasonRecap.scoutList || `the ${groupName(compGroup(player.pos))}`}, outside the seven rounds.`;
      return `${takenLine || ''}${tail}`.trim();
    })();

  const offered = isFirstRound || player.ovr >= 65;
  const until = rightsExpiryYear(player);
  const backLabel = player.league === 'NCAA' ? 'Return to the NCAA' : euroLeagues.includes(player.league) ? `Back to ${leagueWithArticle(player.league)}` : 'Return to Juniors';
  const back = player.league === 'USHL' ? ['Explore Options', () => handleDraftChoice('EXPLORE_OPTIONS')] : [backLabel, () => handleDraftChoice('RETURN')];
  const short = getTeamData(clubId, 'NHL')?.name || getFullTeamName(clubId, 'NHL');
  const rows = board ? [...board.before, {
    name: player.name, pick, me: true, pos: player.pos, flag: flagFor(player.nat), team: clubId, via: board.via,
    from: seasonRecap?.juniorTeam, fromLeague: seasonRecap?.juniorLeague
  }, ...board.after] : [];
  return (
    <Page alone>
      <Split look={look} storyClass="web:!pt-0" story={(
        <>
          <div aria-hidden="true" className="relative overflow-hidden web:overflow-visible h-[176px] web:h-[410px] -mx-4 web:-ml-10 web:mr-0 -mt-5 web:mt-0">
            <Crest team={clubId} league="NHL" on={look} className="absolute -right-10 -top-3 w-[270px] h-[205px] web:right-auto web:-left-[90px] web:-top-10 web:w-[540px] web:h-[440px] !max-w-none" />
            <p className="web:hidden absolute left-4 top-4 head text-[17px]">Round {seasonRecap?.draftRound}, Pick</p>
            <b className="worn absolute left-4 bottom-8 web:left-auto web:right-0 web:bottom-0 leading-[.8] text-[84px] web:text-[178px]" style={{ '--worn': 'clamp(8px, 1.1vw, 14px)', '--edge': look.edge }}>{pick}</b>
          </div>
          <p className="head max-web:sr-only mt-9 text-[21px] leading-[1.2]">Round {seasonRecap?.draftRound}, Pick {pick}</p>
          <Title size={54} phone={36} className="web:mt-3">{`The ${short} Select You`}</Title>
          {placeLine && <Lead className="web:!mt-4 web:!text-[19px]">{placeLine}</Lead>}
          {reasonLine && <p className="mt-2.5 text-[16px] web:text-[17px] leading-[1.45] font-medium">{say(reasonLine)}</p>}
          {seasonRecap?.insurancePaid > 0 && <p className="mt-2.5 text-[16px] web:text-[17px] leading-[1.45] font-medium">Your loss-of-value policy pays out {formatMoney(seasonRecap.insurancePaid)} for the draft position the injury cost you.</p>}
        </>
      )}>
        {rows.length > 1 && (
          <>
            <h1 className="sr-only">The {seasonRecap?.draftYear} NHL Draft</h1>
            <h2 className="head text-[20px] web:text-[26px] leading-[1.1] mb-3 web:mb-4">Around Your Pick</h2>
            <ol className="list-none flex flex-col gap-[3px] web:gap-1">
              {rows.map((r, i) => {
                const c = r.team ? clubLook(r.team, 'NHL') : BLUE;
                return (
                  <li key={`${r.name}-${i}`} className={`flex items-stretch ${r.me ? 'min-h-[68px] web:min-h-[78px]' : 'min-h-[66px] web:min-h-[64px] bg-white'}`} style={r.me ? ground(look) : undefined}>
                    <span className="shrink-0 w-[92px] web:w-[150px] px-2 web:pl-4 flex flex-col justify-center" style={ground(c)}>
                      <span className="flex items-center gap-1.5 web:gap-4"><b className="wide w-[38px] web:w-[52px] text-[19px] web:text-[25px] leading-none">{r.pick}</b>{r.team && <Crest team={r.team} league="NHL" on={c} className="w-[42px] h-[36px] web:w-[54px] web:h-[42px]" />}</span>
                      {r.via && <span className="max-web:hidden text-[13px] leading-[1.1] font-bold">From {r.via}</span>}
                    </span>
                    <span className="flex-1 min-w-0 flex items-center gap-3 px-3 web:px-[18px] py-2">
                      {r.flag && <img src={r.flag} alt="" className="max-web:hidden w-7 h-[19px] object-cover shrink-0" />}
                      <span className="min-w-0 flex-1">
                        <b className="head block text-[16px] web:text-[19px] leading-[1.15]">{r.name}{r.me && <span className="sr-only">, you</span>}</b>
                        <span className="block mt-0.5 text-[14px] web:text-[16px] leading-[1.25] font-medium">{say([r.pos, r.from && getFullTeamName(r.from, r.fromLeague)].filter(Boolean).join(', '))}{r.fromLeague && <span className="max-web:hidden">, {leagueLabel(r.fromLeague)}</span>}</span>
                        {r.via && <b className="web:hidden block text-[13px] leading-[1.2]">Pick from {r.via}</b>}
                      </span>
                      {r.from && <Crest team={r.from} league={r.fromLeague} on={r.me ? look : 'light'} className="w-10 h-10 web:w-[46px] web:h-[46px]" />}
                    </span>
                  </li>
                );
              })}
            </ol>
            {board.family && <p className="mt-3 text-[16px] leading-[1.4] font-medium">{say(board.family)}</p>}
          </>
        )}
        {!offered && <p className="mt-4 web:max-w-[640px] text-[16px] web:text-[18px] leading-[1.42] font-medium">{say(`${ClubName(clubId)} want you to develop for another year before they offer you an entry-level contract.${until ? ` They hold your rights until the summer of ${until}.` : ''}`)}</p>}
        {lotteryLine && <p className="label mt-4 web:max-w-[600px] text-[16px] leading-[1.4]">{say(lotteryLine)}</p>}
        <Onward className="flex flex-col-reverse web:flex-row gap-2 web:gap-2.5">
          {offered ? (
            <>
              <Press onClick={back[1]} className="web:!px-6 web:min-h-[86px]">{back[0]}</Press>
              <Go onClick={() => handleDraftChoice('ELC')} className="web:flex-1 web:!w-auto web:whitespace-nowrap max-web:!text-[18px] web:!text-[21px]">Sign Your Entry-Level Deal</Go>
            </>
          ) : <Go onClick={back[1]}>{back[0]}</Go>}
        </Onward>
      </Split>
    </Page>
  );
}
