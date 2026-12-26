// WINNING IT: the trophy standing on the word Champions, for every cup there
// is. On a phone both words go together under it.
import { getPlayoffTrophyImage } from '../data/awards';
import { getTeamData } from '../data/teams';
import { championsOf, getFullTeamName, getPlayoffTitles } from '../utils/appHelpers';
import { clubLook } from '../utils/clubLook';
import { Band, Crest, Go, Page, Stat } from './kit';
import { say } from './words';

// What the winners of each league are called.
const WORDS = {
  NHL: 'Stanley Cup', AHL: 'Calder Cup', ECHL: 'Kelly Cup', OHL: 'OHL', WHL: 'WHL', QMJHL: 'QMJHL', USHL: 'Clark Cup', NCAA: 'National',
  KHL: 'Gagarin Cup', SHL: 'Swedish', LIIGA: 'Finnish', SWISS: 'Swiss', DEL: 'German', CZECH: 'Czech', SLOVAK: 'Slovak'
};
/** Stanley Cup, OHL, Swedish: what goes in front of Champions. */
const titleWord = (league) => WORDS[league] || championsOf(getPlayoffTitles(league).cupName).replace(/ Champions$/, '');

/** One line of the night, by what was won. */
function storyOf(league, team, { first, conference }) {
  const club = getTeamData(team, league) || {};
  const city = club.city || club.name || 'Your club';
  const cup = getPlayoffTitles(league).cupName;
  return {
    NHL: 'Your name goes on the Stanley Cup. It came down the line from the captain, and then it was in your hands.',
    AHL: `${first ? 'Your first pro title. ' : ''}The Cup goes around the room in ${city}, and the call from the big club can wait a day.`,
    NCAA: `Four wins in the tournament, two of them at the Frozen Four. The caps go up in ${city}.`,
    KHL: `The Gagarin Cup comes home to ${city}, and nobody in the room is going to sleep.`,
    SHL: `The gold helmets come out, and ${city} stays up all night.`,
    LIIGA: `Kanada-malja is lifted in ${city}, and it takes two of you to hold it.`
  }[league] || (['OHL', 'WHL', 'QMJHL'].includes(league)
    ? `The gloves go up and the bench empties. ${city} wins the ${league}, and the Memorial Cup is next.`
    : `The final horn goes and the gloves go with it. The ${cup.replace(/^the /i, '')} is ${city}’s${conference ? `, and so is the ${conference}` : ''}.`);
}

/** How far the letters of Champions reach at a size of 1. */
const REACH = 6.97;

export default function Champions({ league, team, year, word, story, trophy, first, stats = [], side, go, onGo }) {
  const look = clubLook(team, league);
  const front = word || titleWord(league);
  return (
    <Page alone>
      <Band look={look} className="web:flex-1 web:flex" inner="pt-6 pb-6 web:pt-8 web:pb-0 web:min-h-[560px] web:flex web:flex-col web:justify-end">
        <h1 tabIndex={-1} className="contents">
          <span className="sr-only">{front} Champions</span>
        </h1>
        <div className="flex max-web:flex-col web:items-end web:gap-7">
          <div aria-hidden="true" className="max-web:hidden shrink-0 max-w-[420px] pb-3"><span className="wide block text-[84px] leading-[.95]" style={front.length > 11 || Math.max(...front.split(' ').map(w => w.length)) > 8 ? { fontSize: 62 } : undefined}>{front}</span></div>
          <img src={trophy || getPlayoffTrophyImage(league)} alt="" className="max-web:mx-auto h-[250px] web:h-[344px] web:max-w-[300px] object-contain object-bottom web:-mb-7 relative z-10 shrink-0" />
          <div className="web:hidden mt-3 [container-type:inline-size]" aria-hidden="true">
            <span className="wide block whitespace-nowrap leading-[.95]" style={{ fontSize: `min(calc(100cqw / ${REACH}), calc(100cqw / ${(front.length * 0.715).toFixed(2)}))` }}>{front}</span>
            <span className="wide block whitespace-nowrap leading-[1]" style={{ fontSize: `calc(100cqw / ${REACH})` }}>Champions</span>
          </div>
          <div className="flex-1 min-w-0 web:pb-5 flex flex-col-reverse web:flex-col gap-4">
            <div className="flex items-center gap-4 web:gap-[22px]">
              <Crest team={team} league={league} on={look} className="w-[68px] h-[68px] web:w-24 web:h-24" />
              <div><b className="wide block text-[30px] web:text-[46px] leading-none">{year}</b><b className="block mt-0.5 text-[15px] web:text-[18px] leading-[1.25]">{getFullTeamName(team, league)}</b></div>
            </div>
            <p className="max-web:mt-2 text-[17px] web:text-[19px] leading-[1.45] font-medium">{say(story || storyOf(league, team, { first }))}</p>
          </div>
        </div>
        <svg viewBox="0 0 1200 208" aria-hidden="true" className="max-web:hidden block w-full shrink-0 overflow-visible"><text x="-9" y="152" textLength="1212" lengthAdjust="spacingAndGlyphs" fill="currentColor" className="wide" style={{ fontSize: 174 }}>Champions</text></svg>
      </Band>
      <Band inner="py-5 web:py-0 web:min-h-[180px] web:flex web:items-center web:gap-10">
        <div className="flex flex-wrap justify-between web:justify-start gap-x-3 gap-y-3 web:gap-x-[42px] web:shrink-0">{stats.filter(Boolean).map(s => <Stat key={s.l} {...s} size="text-[30px] web:text-[46px]" small="text-[15px] web:text-[17px]" />)}</div>
        {side}
        <Go onClick={onGo} className="max-web:mt-5 web:flex-1 web:!min-w-[300px] web:!min-h-[104px] web:!text-[25px]">{go}</Go>
      </Band>
    </Page>
  );
}
