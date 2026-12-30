// THE DAY HE GETS THERE: the number on his back if somebody has it already, and
// the contract he's just signed. App puts these over whatever comes next.
import { useState } from 'react';
import { Arrow, Band, Choice, Choices, Crest, Go, Lead, Moment, Page, Split, Stat, Title } from '../home/kit';
import { ground } from '../home/look';
import { useSlide } from '../home/turn';
import { say } from '../home/words';
import Sweater from '../home/Sweater';
import { surnameOf } from '../data/names';
import { getFullTeamName, goesBy, inPlace, placeOf } from '../utils/appHelpers';
import { clubLook } from '../utils/clubLook';
import { capFanStatus, formatMoney3, ordinal, withTeamArticle } from '../utils/gameHelpers';
import { roomFor } from '../utils/roster';
import { seasonYear } from '../utils/season';
import { freeNumber, numbersLike, withNumber } from '../utils/sweater';
import { CLUB_JERSEYS } from '../data/clubJerseys';
import { bannersOf, retiredFor } from '../data/retiredNumbers';

const WATCH = 40000, SALE = 60000;
const TIMES = ['', 'one season', 'two seasons', 'three seasons', 'four seasons', 'five seasons', 'six seasons', 'seven seasons', 'eight seasons', 'nine seasons', 'ten seasons'];

/** Picking another number: type it, step to it, or take one like the old one. */
function NewNumber({ player, look, taken, onPick }) {
  const { team, league, number: old } = player;
  const not = taken ? [taken] : [];
  const ideas = numbersLike(old, team, league, not);
  const [n, setN] = useState(ideas[0]?.n || freeNumber(old + 1, team, league, not));
  const retired = n && retiredFor(n, team, league);
  const step = (d) => { let m = n || 1; do m = ((m - 1 + d + 98) % 98) + 1; while (retiredFor(m, team, league) || not.includes(m)); setN(m); };
  const bad = !n ? 'Pick a number from 1 to 98.' : retired ? `${n} hangs in the rafters here, for ${retired}.` : not.includes(n) ? `${n} is on somebody else’s back.` : null;
  return (
    <>
      <h2 id="new-number" className="head text-[20px] web:text-[26px] leading-[1.1]">Your New Number, Type It or Step</h2>
      <div className="mt-3 flex gap-1.5">
        <button type="button" aria-label="One lower" onClick={() => step(-1)} className="press wide w-16 web:w-[84px] !text-center text-[32px] leading-none">−</button>
        <input type="text" inputMode="numeric" maxLength={2} aria-labelledby="new-number" value={n || ''} onChange={e => setN(Math.min(98, Number(e.target.value.replace(/\D/g, ''))))}
               className="worn flex-1 min-w-0 h-[108px] web:h-[128px] text-center text-[84px] web:text-[104px] leading-none focus:outline-4 focus:-outline-offset-4 focus:outline-picked" style={{ ...ground(look), color: '#fff', '--worn': '10px', '--edge': look.edge }} />
        <button type="button" aria-label="One higher" onClick={() => step(1)} className="press wide w-16 web:w-[84px] !text-center text-[32px] leading-none">+</button>
      </div>
      <div className="mt-3 web:mt-4 flex flex-col gap-1.5">
        {ideas.map(i => (
          <button key={i.n} type="button" aria-pressed={n === i.n} onClick={() => setN(i.n)} className={`press min-h-[58px] web:min-h-[66px] px-4 web:px-6 flex items-center gap-5 ${n === i.n ? '!bg-picked !text-ink' : ''}`}>
            <b className="wide w-[46px] web:w-[56px] text-[26px] web:text-[32px] leading-none">{i.n}</b><span className="text-[16px] web:text-[18px] font-semibold">{i.why}</span>
          </button>
        ))}
      </div>
      {bad ? <p role="status" className="mt-4 bg-white px-4 py-4 text-[16px] web:text-[18px] font-semibold">{bad}</p>
        : <Go className="mt-3 web:mt-[18px]" onClick={() => onPick(n)}>{`Wear ${n} ${inPlace(team, league)}`}</Go>}
    </>
  );
}

/** A banner in the rafters. */
const Banner = ({ look, name, number }) => (
  <div aria-hidden="true" className="relative pt-5 web:pt-[26px] mx-auto w-[150px] web:w-[250px]">
    {['left-[14%]', 'right-[14%]'].map(x => <i key={x} className={`absolute top-0 h-[26px] w-0.5 bg-white ${x}`} />)}
    <div className="h-[172px] web:h-[286px] flex flex-col items-center justify-between" style={ground(look)}>
      <span className="mt-3 web:mt-5 px-1 text-center text-[18px] web:text-[30px] leading-[1.1] font-bold" style={{ fontStretch: '90%' }}>{name}</span>
      <b className="wide text-[64px] web:text-[120px] leading-[.9]">{number}</b>
      <span className="w-full"><i className="block h-2 web:h-3.5" style={{ background: look.edge }} /><i className="block h-3 web:h-6 bg-ink" /></span>
    </div>
  </div>
);

const PLAYS = { C: 'centre', LW: 'left winger', RW: 'right winger', LD: 'defenceman', RD: 'defenceman', D: 'defenceman', G: 'goalie' };
/** Who's asking: how old he is, how long he's been at it and how good he is, next to the rest of the room. */
function newcomer(player, man) {
  const same = (roomFor(player.rooms, player.team, player.league)?.men || []).filter(m => (m.pos === 'G') === (man.pos === 'G'));
  const above = same.filter(m => (m.ovr || 0) > (man.ovr || 0)).length;
  const good = man.pos === 'G' ? (above ? 'He’s here to back up.' : 'He’s here to start.')
    : above < 3 ? 'He’s already one of the best players on this team.' : above < same.length / 2 ? 'He’ll play big minutes for you.' : 'He’s here for depth, on the lower lines.';
  return `${man.name} is a ${man.age}-year-old ${PLAYS[man.pos] || 'forward'}, new here this summer and ${man.age >= 21 ? `starting his ${ordinal(man.age - 19)} season as a pro` : 'just out of junior'}. ${good} He wore ${player.number} everywhere he played before this. He's at your stall, and he's brought a watch.`;
}

/** issue is what utils/sweater says stands in the way. onDone gets the player as he leaves the room. */
export function NumberScreen({ player, issue, onDone }) {
  // null, or how it went: 'his' (he gets it), 'kept' (the other man does), 'pick' (he left it).
  const [went, setWent] = useState(null);
  useSlide(went);
  const [now, setNow] = useState(player);
  const { team, league, number } = player;
  const look = clubLook(team, league);
  const panel = { ...look, ...look.deep };
  const city = placeOf(team, league);
  const man = issue.man, last = man && surnameOf(man.name);
  const bank = player.stats?.earnings || 0;
  const after = (p, { money = 0, fans = 0, mates = 0 }) => ({
    ...p, fanStatus: capFanStatus((p.fanStatus || 0) + fans), stats: { ...p.stats, earnings: (p.stats?.earnings || 0) + money },
    relationships: { ...p.relationships, teammates: Math.max(0, Math.min(100, (p.relationships?.teammates ?? 50) + mates)) }
  });
  const ask = (chance, cost) => () => {
    const yes = Math.random() < chance;
    setNow(after(player, yes ? { money: -cost } : { mates: -5 }));
    setWent(yes ? 'his' : 'kept');
  };
  const wear = (n) => onDone(withNumber(now, n));
  const shirt = (name, n) => <Sweater team={team} league={league} name={name} number={n} look={look} className="mx-auto w-[200px] h-[210px] web:w-[310px] web:h-[325px]" />;
  const page = (art, title, text, right) => (
    <Page alone>
      <Split look={panel} story={<>{art}<Title size={68} phone={38} className="mt-3 web:mt-5">{title}</Title><Lead className="web:!mt-4 web:!text-[20px]">{text}</Lead></>}>{right}</Split>
    </Page>
  );
  const picker = <NewNumber player={player} look={look} taken={issue.kind === 'retired' ? null : number} onPick={wear} />;

  if (issue.kind === 'retired') return page(<Banner look={look} name={issue.by} number={number} />, `${number} Is in the Rafters`,
    `${bannersOf(team, league).some(b => b.number === Number(number)) ? withTeamArticle(getFullTeamName(team, league), league, true) : 'The whole league'} retired it for ${issue.by === 'The Fans' ? 'their fans' : issue.by.replaceAll('. ', '.\u00a0')}. You need another number.`, picker);

  if (issue.kind === 'taken') {
    if (went === 'his') return page(shirt(surnameOf(player.name), number), `${number} Is Yours`, `${last} takes another number and tells the equipment manager himself.`,
      <Go onClick={() => wear(number)}>{`Wear ${number} in ${city}`}</Go>);
    if (went) return page(shirt(last, number), went === 'kept' ? `${last} Keeps It` : `${number} Stays With Him`,
      went === 'kept' ? `He's had it too long to give it up, and he isn't thrilled that you asked.` : 'You told the equipment manager to leave it where it is. The room heard about it by lunch.', picker);
    return page(shirt(last, number), `${last} Wears ${number}`,
      `${man.name} has had it for ${TIMES[Math.max(1, man.years || 0)] || 'years'} in ${city}. The equipment manager wants to know what goes on your sweater.`, (
        <Choices>
          {bank >= WATCH && <Choice title="Offer Him a Watch for It" line="That's how most numbers change hands in this league." risk={0.65} onClick={ask(0.65, WATCH)} outs={[{ v: `-${formatMoney3(WATCH)}`, l: 'if yes', bad: true }, { v: '-5', l: 'teammates if no', bad: true }]} />}
          <Choice title="Ask Him to Give It Up" line={`You've worn ${number} since you started out. He might see it your way.`} risk={0.3} onClick={ask(0.3, 0)} outs={[{ v: 'Free', l: 'if yes' }, { v: '-5', l: 'teammates if no', bad: true }]} />
          <Choice title="Leave It With Him" line="You pick another number, and the room notices." onClick={() => { setNow(after(player, { mates: 5 })); setWent('pick'); }} outs={[{ v: '+5', l: 'teammates' }]} />
        </Choices>
      ));
  }

  // A newcomer wants yours.
  const give = (out) => () => { setNow({ ...after(player, out), numberAsked: true }); setWent('pick'); };
  if (went) return page(shirt(last, number), `${last} Has Your ${number}`, 'He puts it on that afternoon. You need another number.', <NewNumber player={player} look={look} taken={number} onPick={wear} />);
  return page(shirt(surnameOf(player.name), number), `${last} Wants Your ${number}`, newcomer(player, man), (
    <Choices>
      <Choice title="Sell It to Him" line="He pays what the number is worth to him." onClick={give({ money: SALE, fans: -10 })} outs={[{ v: `+${formatMoney3(SALE)}`, l: 'the watch' }, { v: '-10', l: 'fans', bad: true }]} />
      <Choice title="Let Him Have It" line="No watch, no speech. You hand it over." onClick={give({ mates: 10, fans: -10 })} outs={[{ v: '+10', l: 'teammates' }, { v: '-10', l: 'fans', bad: true }]} />
      <Choice title={`Keep Your ${number}`} line="Half the building already has it on their backs." onClick={() => onDone({ ...after(player, { mates: -5, fans: 10 }), numberAsked: true })} outs={[{ v: '+10', l: 'fans' }, { v: '-5', l: 'teammates', bad: true }]} />
    </Choices>
  ));
}

/** The contract he's just put his name on. */
export function SignedScreen({ player, next, onDone }) {
  const { team, league, justSigned: s } = player;
  const look = clubLook(team, league), college = league === 'NCAA';
  const from = seasonYear(player), city = placeOf(team, league), club = goesBy(team, league);
  const title = college ? `Off to Play for the ${getFullTeamName(team, league)}` : s.matched ? `${club} Matched It` : s.traded ? `Traded to ${club}` : s.isNew ? `Signed in ${city}` : `Staying in ${city}`;
  return (
    <Page alone>
      <Band look={look} className="overflow-hidden web:flex-1 web:flex" inner="web:min-h-[580px] pt-5 pb-7 web:py-9 web:flex web:flex-col web:items-end web:justify-end">
        <div aria-hidden="true" className="relative h-[290px] web:static web:h-auto">
          <Crest team={team} league={league} on={look} className="absolute max-w-none -left-20 -top-4 w-[380px] h-[270px] web:-left-24 web:top-0 web:w-[820px] web:h-[580px]" />
          {player.number && <b className={`worn absolute right-3 bottom-0 web:relative web:right-0 web:bottom-0 web:block web:mb-9 text-[190px] leading-[.8] ${title.length > 24 ? 'web:text-[220px]' : 'web:text-[330px]'}`} style={{ '--worn': 'clamp(14px, 1.9vw, 24px)', '--edge': look.edge }}>{player.number}</b>}
        </div>
        <div className="relative web:w-[440px]">
          <Title size={title.length > 24 ? 44 : 72} phone={title.length > 24 ? 32 : 40} className="mt-4">{title}</Title>
          {player.number && <p className="mt-2.5 text-[17px] web:text-[19px] font-medium">{say(s.matched ? `They matched the offer sheet, on the same terms. You wear number ${player.number}.` : `You wear number ${player.number}.`)}</p>}
        </div>
      </Band>
      <section className="bleed" style={{ '--ground': look.deep.bg, ...ground(look.deep) }}>
        <div className="max-w-[1280px] mx-auto px-4 py-4 web:px-10 web:py-0 web:min-h-[170px] flex flex-col web:flex-row web:items-center gap-4 web:gap-12">
          <div className="flex justify-between web:justify-start gap-3 web:gap-[50px]">
            <Stat v={`${s.years} ${s.years === 1 ? 'Year' : 'Years'}`} l={`Through ${from + s.years}`} size="text-[26px] web:text-[52px]" />
            {!college && <Stat v={formatMoney3(s.salary)} l="a Year" size="text-[26px] web:text-[52px]" />}
            {!college && s.years > 1 && <Stat v={formatMoney3(s.salary * s.years)} l="in All" size="text-[26px] web:text-[52px]" />}
          </div>
          <button type="button" data-play onClick={onDone} className="press wide web:flex-1 web:!bg-white web:!text-ink web:hover:!bg-picked rounded-r-full min-h-[66px] web:min-h-[104px] pl-[22px] pr-6 web:pl-9 web:pr-8 flex items-center justify-between text-[22px] web:text-[28px]">{next}<Arrow /></button>
        </div>
      </section>
    </Page>
  );
}

/** The day the letter goes on, the club's or his country's: who he is, and the front of the sweater. */
export function LetterScreen({ player, letter, country = null, next, onDone }) {
  const { team, league } = player;
  const look = country ? country.look : clubLook(team, league), captain = letter === 'C';
  const whose = country ? country.name : withTeamArticle(getFullTeamName(team, league), league);
  const art = (
    <div className="relative w-[250px] web:w-[540px]">
      {country ? (
        <svg viewBox="-17.5 -62 377 404" role="img" aria-label={`${country.name}'s home jersey with the ${letter} on the front`} className="block w-full h-auto">
          <image href={look.jersey} x="-17.5" y="-62" width="377" height="404" />
          <text x="241" y="75" textAnchor="middle" fill={look.ink} style={{ fontSize: 38, fontWeight: 900 }}>{letter}</text>
        </svg>
      ) : (
        <>
          <Sweater team={team} league={league} letter={letter} look={look} className="w-full h-auto" />
          {!CLUB_JERSEYS[league]?.[team] && <Crest team={team} league={league} on={look} alt="" className="absolute left-1/2 -translate-x-1/2 top-[41%] w-[33%] h-[23%]" />}
        </>
      )}
    </div>
  );
  return (
    <Moment look={country ? look.deep : { ...look, ...look.deep }} title={captain ? `Captain of ${country ? country.name : goesBy(team, league)}` : 'You Wear the A'} art={art}
            note={captain ? (country ? 'Everybody back home will know who’s wearing it.' : 'The C stays on for as long as you’re here.') : 'An alternate speaks to the officials when the captain is off the ice.'} go={<Go onClick={onDone}>{next}</Go>}>
      <p>{country ? (captain ? `The federation gave you the C, so you lead ${whose} at this tournament. The coaches told the room at the first practice, and nobody looked surprised.` : `The federation gave you an A. You're one of the men ${whose} will be looking to at this tournament.`)
        : captain ? `You're the new captain of ${whose}. The equipment manager had the letter sewn on before you got to your stall, and he wouldn't let you see it until the room was full.`
        : `You're an alternate captain of ${whose}. The A was already on your sweater when you got to your stall this morning.`}</p>
    </Moment>
  );
}
