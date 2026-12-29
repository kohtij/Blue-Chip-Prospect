// MARCH IN COLLEGE HOCKEY: his conference tournament, a game at a time, and
// then the day the sixteen are named. App puts it before the bracket, or before
// the season review if he isn't in it.
import { useState } from 'react';
import { Crest, Go, Lead, Onward, Page, Split, Title } from '../home/kit';
import { say } from '../home/words';
import { getFullTeamName } from '../utils/appHelpers';
import { clubLook } from '../utils/clubLook';
import { ordinal } from '../utils/gameHelpers';
import { inConference, ncaaFirstRound } from '../utils/ncaaTournament';

const Row = ({ name, crest, title, line, word, bg, quiet }) => (
  <li className={`flex items-stretch min-h-[72px] web:min-h-[92px] ${quiet ? 'bg-white/45' : 'bg-white'}`}>
    <span className="w-[54px] web:w-[88px] shrink-0 flex items-center justify-center">{crest && <Crest {...crest} alt="" className="w-9 h-9 web:w-[60px] web:h-[60px]" />}</span>
    <span className="flex-1 min-w-0 py-2.5 pr-3 flex flex-col justify-center">
      <span className="label text-[14px] web:text-[16px] leading-[1.2]">{name}</span>
      {title && <b className="head mt-0.5 block text-[17px] web:text-[21px] leading-[1.15]">{title}</b>}
      {line && <span className="mt-0.5 block text-[15px] web:text-[17px] leading-[1.3] font-medium">{say(line)}</span>}
    </span>
    {word && <b className="head w-[78px] web:w-[118px] shrink-0 flex items-center justify-center text-center text-white text-[18px] web:text-[23px] leading-[1.1]" style={{ background: bg }}>{word}</b>}
  </li>
);

export default function SelectionScreen({ team, standing, ncaa, onDone }) {
  // How many of his games are played, and whether the field is out.
  const games = ncaa.road || [];
  const [shown, setShown] = useState(games[0]?.bye ? 1 : 0);
  const [named, setNamed] = useState(false);
  const look = clubLook(team, 'NCAA');
  const played = games.slice(0, shown), last = played.at(-1);
  const left = games.length - shown;

  // Every round has its row from the start, so nothing moves as they fill up.
  const all = ncaa.of > 8 ? ['First Round', 'Quarterfinal', 'Semifinal', 'Final'] : ['Quarterfinal', 'Semifinal', 'Final'];
  const next = all[shown];
  const first = named && ncaa.in && ncaaFirstRound(ncaa.field).find(([a, b]) => a?.id === team || b?.id === team);
  const opp = first && (first[0].id === team ? first[1] : first[0]);
  const won = last?.round === 'Final' && last.won;

  const story = named
    ? (ncaa.in
      ? (ncaa.bid === 'auto' ? `Conference champions go straight in, so you’re one of the sixteen. You’re seeded ${ordinal(ncaa.seed)}.`
        : `The committee gave you one of the ten places it hands out, for being ${ordinal(ncaa.npiRank)} in the national ranking. You’re seeded ${ordinal(ncaa.seed)}.`)
      : `Sixteen teams were named, and yours wasn’t one of them. You’re ${ordinal(ncaa.npiRank)} in the national ranking${ncaa.lastAtLargeRank ? `, and the last place went to the team ranked ${ordinal(ncaa.lastAtLargeRank)}` : ''}.`)
    : !games.length ? 'Your school plays outside the conferences, so you have no tournament to win. Your place in the national ranking has to be high enough.'
      : won ? `You won the ${ncaa.conf} tournament. That puts you in the NCAA tournament, whatever your ranking.`
        : last && !last.won && !last.bye ? `You’re out of the ${ncaa.conf} tournament. Now it’s down to the committee, which picks ten teams by the national ranking. You’re ${ordinal(ncaa.npiRank)}.`
          : `You finished ${ordinal(ncaa.place)} of ${ncaa.of} in ${inConference(ncaa.conf)}, and ${ordinal(standing)} in the country. Win this tournament and you’re in the NCAA tournament. Lose, and the national ranking decides. It also counts how strong your opponents were, and you’re ${ordinal(ncaa.npiRank)}.`;

  return (
    <Page alone>
      <Split look={{ ...look, ...look.deep }} story={(
        <div className="max-web:min-h-[320px]">
          <Crest team={team} league="NCAA" on={look.deep} className="w-[84px] h-[72px] web:w-[190px] web:h-[170px]" />
          <Title size={games.length && !named ? 50 : 62} phone={32} className="mt-3 web:mt-6">{named || !games.length ? 'Selection Sunday' : `The ${ncaa.conf} Tournament`}</Title>
          <Lead className="web:!mt-4">{story}</Lead>
        </div>
      )}>
        <ol className="list-none p-0 flex flex-col gap-1.5">
          {games.length > 0 && all.map((round, i) => {
            const g = played[i];
            if (!g) return <Row key={round} name={round} quiet title={last && !last.won && !last.bye ? 'Without You' : null} />;
            if (g.bye) return <Row key={round} name={round} title="No Game to Play" line="You finished high enough to sit this one out." word="Bye" bg="#46505C" />;
            return <Row key={round} name={round} crest={{ team: g.opp, league: 'NCAA' }} title={getFullTeamName(g.opp, 'NCAA')} word={`${g.score.join('-')}${g.ot ? ' OT' : ''}`} bg={g.won ? '#0A7A3D' : '#C2122B'} />;
          })}
          {named && opp ? <Row name={`${ncaa.regional}, First Game`} crest={{ team: opp.id, league: 'NCAA' }} title={getFullTeamName(opp.id, 'NCAA')} word="In" bg="#0A7A3D" />
            : named ? <Row name="The NCAA Tournament" title="The Season Is Over" word="Out" bg="#C2122B" />
              : <Row name="Selection Sunday" quiet title="Sixteen Teams Are Named" />}
        </ol>
        <Onward>
          {left > 0 ? <Go onClick={() => setShown(shown + 1)}>On to the {next}</Go>
            : !named ? <Go onClick={() => setNamed(true)}>See Who’s In</Go>
              : <Go onClick={onDone}>{ncaa.in ? 'On to the NCAA Tournament' : 'Season Review'}</Go>}
        </Onward>
      </Split>
    </Page>
  );
}
