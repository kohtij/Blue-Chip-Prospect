// CLUBS THAT WANT YOU, one row each: who they are and what they pay in their
// colour, what's good about it in green, what isn't in red, and the button.
// Free agency, trades, college and the coach's jobs all use these.
import { LEAGUE_CONFIG } from '../data/teams';
import { leagueLabel } from '../utils/peers';
import { getFullTeamName } from '../utils/appHelpers';
import { offerLook } from '../utils/clubLook';
import Fit from './Fit';
import { Arrow, Band, Crest, Page, Title } from './kit';
import { BLUE, ground } from './look';
import { perkRow } from './perks';
import { say } from './words';

// A league's logo goes straight on the club's colour, with nothing round it. The
// ones drawn in white or in one blue take the colour of the words where they'd
// be lost, and the dark ones with words inside them turn light on a dark ground.
const WHITE_INK = ['SHL', 'J20', 'ALLSV', 'NOR1', 'NORU20', 'NORU18'];
const BLUE_INK = ['OHL', 'QMJHL'];
const DARK_INK = ['ETTAN', 'MESTIS', 'SUOMI', 'U20M', 'U18', 'U18M'];
const inkOf = (league, look) => (look.fg !== '#FFFFFF' ? (WHITE_INK.includes(league) ? 'brightness(0)' : undefined)
  : BLUE_INK.includes(league) ? 'brightness(0) invert(1)' : DARK_INK.includes(league) ? 'invert(1) hue-rotate(180deg)' : undefined);

const NAME = [24, 22, 20]; const NAME2 = [20, 18, 16];

/** The page around them: the title and the story side by side, then the rows. */
export function OfferPage({ look, title, line, children, after, size = 72 }) {
  return (
    <Page>
      <Band look={look} inner="py-5 web:py-0 web:min-h-[184px] web:flex web:items-center web:gap-11">
        <Title size={size} className="web:shrink-0 web:max-w-[720px]">{title}</Title>
        <p className="max-web:mt-2.5 web:max-w-[660px] text-[16px] web:text-[19px] leading-[1.45] font-medium">{say(line)}</p>
      </Band>
      <Band inner="max-web:!px-0 pt-0 pb-4 web:py-6 flex flex-col gap-5 web:gap-4">{children}</Band>
      {after}
    </Page>
  );
}

// What it's worth leads, big, where that is a number: +25 fans, $250K. What comes every season says so in its name.
const NUMBER = /^([+-]?\$?[\d.,]+[KM%]?(?: (?:fans|OVR|years?|places?))?)( a season)?$/i;

const Column = ({ title, rows, bad }) => (
  <div className="flex-1 min-w-0 px-4 py-3 web:px-[clamp(12px,1.7vw,22px)] web:py-5 text-white" style={{ background: bad ? '#C2122B' : '#0A7A3D' }}>
    <h3 className="head flex items-center gap-2.5 text-[18px] web:text-[21px] leading-none">
      <svg viewBox="0 0 18 18" aria-hidden="true" className="w-[18px] h-[18px]"><path d={bad ? 'M1 9H17' : 'M1 9H17M9 1V17'} stroke="currentColor" strokeWidth="4" /></svg>{title}
    </h3>
    <ul className="mt-2.5 web:mt-3.5 flex flex-col gap-1.5 web:gap-2 list-none p-0">
      {rows.map(([name, worth]) => {
        const [, number, yearly] = NUMBER.exec(worth) || [];
        return number ? (
          <li key={name + worth} className="flex items-baseline gap-2.5 web:block leading-[1.2]"><b className="wide block shrink-0 max-web:w-[122px] text-[21px] web:text-[25px] leading-[1.05] whitespace-nowrap">{number}</b><span className="block text-[16px] font-medium">{say(name)}{yearly && ', every season'}</span></li>
        ) : (
          <li key={name + worth} className="text-[16px] leading-[1.3] font-medium">{say(name)}{worth && <>, <b className="!font-black">{worth}</b></>}</li>
        );
      })}
    </ul>
  </div>
);

/** art goes where there's no crest, and level is the league, for the coach checker. Its logo goes under the club's crest. big is the number that leads, small what it is, lines the facts under it. go and second are { label, onClick }. */
export default function Offer({ team, league, name, sub, big, small, lines = [], perks = [], flaws = [], go, second, tag, disabled, label, art, level }) {
  const look = team ? offerLook(team, league) : BLUE;
  const full = name || getFullTeamName(team, league);
  return (
    <article className="flex flex-col web:flex-row web:min-h-[186px]" aria-label={full}>
      <div className="web:w-[clamp(320px,38.4%,460px)] shrink-0 px-4 py-4 web:pl-6 web:pr-4 flex items-center gap-4 web:gap-[22px]" style={ground(look)}>
        {art || (
          <div className="self-start web:self-center shrink-0 flex flex-col items-center gap-2.5 web:gap-3">
            <Crest team={team} league={league} on={look} className="w-[76px] h-[72px] web:w-[clamp(84px,9.7vw,124px)] web:h-[clamp(80px,9.2vw,118px)]" alt="" />
            {LEAGUE_CONFIG[league]?.logo && <img src={LEAGUE_CONFIG[league].logo} alt={leagueLabel(league)} className="w-[46px] h-[28px] web:w-[54px] web:h-[34px] object-contain" style={{ filter: inkOf(league, look) }} />}
          </div>
        )}
        <div className="min-w-0 flex-1">
          {tag && <p className="w-fit mb-1.5 px-2 py-0.5 bg-white text-ink text-[14px] font-extrabold">{tag}</p>}
          <Fit as="h2" text={full} one={NAME} two={NAME2} className="head leading-[1.08]" />
          {sub && <p className="mt-1 text-[15px] web:text-[16px] leading-[1.25] font-medium">{say(sub)}</p>}
          {big && (
            <p className="mt-2 web:mt-2.5 flex flex-wrap items-baseline gap-x-1.5"><b className="wide text-[36px] web:text-[46px] leading-[.95]">{big}</b><span className="label text-[16px] web:text-[17px]">{small}</span></p>
          )}
          {lines.filter(Boolean).map((l, i) => <p key={i} className={`mt-1 text-[15px] web:text-[16px] leading-[1.25] ${i ? 'font-medium' : 'font-extrabold first-of-type:mt-2'}`}>{say(l)}</p>)}
        </div>
      </div>
      {perks.length > 0 && <Column title="Perks" rows={perks.map(perkRow)} />}
      {flaws.length > 0 && <Column title="Drawbacks" rows={flaws.map(perkRow)} bad />}
      {!perks.length && !flaws.length && <div className="max-web:hidden flex-1 bg-white" />}
      <div className="flex web:flex-col max-web:flex-row-reverse gap-1.5 web:gap-2 max-web:px-4 max-web:mt-2.5 web:w-[clamp(166px,17.7%,212px)] web:pl-2.5 shrink-0">
        <button type="button" data-choice data-level={level} disabled={disabled} onClick={go.onClick} aria-label={label || `${go.label}, ${full}`}
                className="press wide flex-1 min-h-[62px] rounded-r-full pl-[18px] pr-5 web:pr-6 flex items-center justify-between gap-2 text-[20px] web:text-[23px] leading-[1.05] disabled:bg-[#C9D3DE] disabled:text-[#46505C]">
          <span className="web:max-w-[120px]">{go.label}</span><Arrow />
        </button>
        {second && <button type="button" onClick={second.onClick} disabled={disabled} className="press min-h-[62px] web:min-h-[60px] px-3.5 !text-center text-[16px] web:text-[18px] font-bold">{second.label}</button>}
      </div>
    </article>
  );
}

/** The long button under them, to stay where you are. */
export const Stay = ({ children, ...rest }) => (
  <div className="max-web:px-4"><button type="button" data-choice className="press w-full min-h-[56px] web:min-h-[60px] px-4 py-2 !text-center text-[17px] web:text-[19px] leading-[1.2] font-bold" {...rest}>{say(children)}</button></div>
);
