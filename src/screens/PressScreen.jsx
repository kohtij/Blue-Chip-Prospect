import { useAppContext } from '../AppContext';
import { pressHits } from '../handlers/pressConference';
import { Choices, Gains, Go, Onward, Page, Split, Story, Tag, Verdict } from '../home/kit';
import { ground, useLook } from '../home/look';
import { say } from '../home/words';
import { PRESS_VIBES } from '../utils/appHelpers';

// What the room made of him, by how many answers landed.
const VERDICTS = [
  { title: 'PR Disaster', text: 'You alienated everyone. None of the three landed.', gains: [{ v: '-15', l: 'Fans', bad: true }, { v: '-1', l: 'OVR', bad: true }] },
  { title: 'Mixed Reception', text: 'They twisted your words. One of the three landed.', gains: [{ v: '-5', l: 'Fans', bad: true }] },
  { title: 'Good Conference', text: 'Solid, measured answers. Two of the three landed.', gains: [{ v: '+5', l: 'Fans' }] },
  { title: 'Flawless Conference', text: 'You read every one of them right.', gains: [{ v: '+15', l: 'Fans' }, { v: '+1', l: 'OVR' }] }
];
const VIBE = { professional: '#1F5FD0', passionate: '#C2122B', humble: '#0A7A3D', cocky: '#8A5208' };

export default function PressScreen() {
  const { activePress, handleEndPress, handlePressAnswer, player, pressAnswerKeys } = useAppContext();
  const look = useLook();
  const { currentQ, answers, journalists = [], questions } = activePress;
  const hit = (i) => answers[i] === journalists[i]?.id;
  const label = (id) => (PRESS_VIBES[id]?.label || '').toLowerCase();

  if (answers.length === 3) {
    const v = VERDICTS[pressHits(activePress)];
    return (
      <Page>
        <Split look={look} story={(
          <Story look={look} team={player.team} league={player.league} title={v.title} size={66} after={<Gains items={v.gains} className="mt-4 web:mt-7" />}>{v.text}</Story>
        )}>
          <div role="status" className="flex flex-col gap-2 web:gap-3">
            {answers.map((ans, i) => (
              <Verdict key={i} good={hit(i)} word={hit(i) ? 'Match' : 'Miss'}
                       title={[journalists[i]?.name, journalists[i]?.outlet].filter(Boolean).join(', ') || `Question ${i + 1}`}
                       line={`Called for ${label(journalists[i]?.id)}, got ${hit(i) ? 'it' : label(ans)}.`} />
            ))}
          </div>
          <Onward><Go onClick={handleEndPress}>Back to the Season</Go></Onward>
        </Split>
      </Page>
    );
  }

  const who = journalists[currentQ];
  // How well he reads the room: a clever player knows what the reporter is
  // after, an average one knows who's asking, and the rest know neither.
  const reads = player.hockeyIQ >= 75, knows = player.hockeyIQ >= 60;
  return (
    <Page>
      <Split look={look} story={(
        <Story look={look} team={player.team} league={player.league} title="The Press Conference" size={52} after={<>
          <div className="mt-4 web:mt-6 px-4 py-3.5 web:px-[22px] web:py-5" style={ground(look.deep)}>
            <b className="head block text-[19px] web:text-[23px] leading-[1.15]">{knows ? who?.name : 'Unfamiliar Reporter'}</b>
            {knows && who?.outlet && <b className="block text-[15px] web:text-[17px]">{who.outlet}</b>}
            <p className="mt-2 text-[16px] web:text-[17px] leading-[1.4] font-medium">
              {reads ? <>Looking for {/^[aeiou]/.test(who?.id) ? 'an' : 'a'} <b>{who?.id}</b> answer.</>
                : knows ? 'You can’t quite tell what they’re after. The question itself might give it away.' : 'You have no idea who this is or what they want to hear.'}
            </p>
          </div>
          <ol aria-label="The questions" className="list-none mt-2 flex gap-2">
            {[0, 1, 2].map(i => (
              <li key={i} aria-current={i === currentQ ? 'step' : undefined} className={`flex-1 py-2 web:py-2.5 ${i === currentQ ? '' : 'opacity-75'}`}>
                <span className="block text-[14px] web:text-[15px] leading-[1.2] font-semibold">Question {i + 1}</span>
                <b className={`head block w-fit text-[15px] web:text-[18px] leading-[1.2] ${i === currentQ ? 'border-b-4 border-current pb-0.5' : ''}`}>{i < currentQ ? (hit(i) ? 'Match' : 'Miss') : i === currentQ ? 'Now' : 'Next'}</b>
              </li>
            ))}
          </ol>
        </>} />
      )}>
        {/* All three questions take up their room from the start, so nothing moves from one to the next. */}
        <div className="grid">{questions.map((x, i) => (
          <h2 key={i} tabIndex={-1} aria-hidden={i !== currentQ} className={`[grid-area:1/1] head text-[21px] web:text-[27px] leading-[1.22] ${i === currentQ ? '' : 'invisible'}`}>{say(`"${x.q}"`)}</h2>
        ))}</div>
        <div className="grid mt-4 web:mt-5">{questions.map((x, i) => (
          <Choices key={i} className={`[grid-area:1/1] ${i === currentQ ? '' : 'invisible'}`}>
            {pressAnswerKeys.map(key => {
              const words = x.answers[key];
              // One wording for the whole question, whatever redraws the screen.
              const seed = (player.age || 18) + i + (player.stats?.seasonsPlayed || 0);
              return (
                <button key={key} type="button" data-choice disabled={i !== currentQ} onClick={() => handlePressAnswer(key)} className="press w-full px-4 py-3.5 web:px-6 web:py-4">
                  {reads && <span className="block mb-2"><Tag bg={VIBE[key]}>{PRESS_VIBES[key]?.label}</Tag></span>}
                  <span className="block text-[17px] web:text-[19px] leading-[1.35] font-semibold">{say(Array.isArray(words) ? words[seed % words.length] : words)}</span>
                </button>
              );
            })}
          </Choices>
        ))}</div>
      </Split>
    </Page>
  );
}
