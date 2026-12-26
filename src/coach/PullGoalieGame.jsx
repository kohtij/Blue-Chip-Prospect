import { useContext, useRef, useState } from 'react';
import { useEffect } from '../utils/still';
import { Burst, Goalie, Marker, MovingPuck, NetMouth, Puck } from '../components/rink/Ice';
import { Sides } from '../components/rink/sides';
import { ActionButton, Hud, Stage, Verdict } from '../components/minigame/Shell';
import { useGameKeys } from '../utils/a11y';
import { along, calm, easeBoth, easeOut, mix, netGive, span, useNow } from '../utils/play';
import BenchRink from './BenchRink';
import { GATE, camFor, onTrack, pullTrack, seat, sizeAt } from './benchMoves';
import { PULL_EARLY, PULL_LATE, PULL_START, makePossessions, possessionAt, pullVerdict } from './minigameLogic';

// Pull the goalie.
//
// The clock runs down from 2:30 at about six times real speed, and the puck
// goes end to end. One press pulls the goalie (minigameLogic, pullVerdict). He
// has his own picture under the rink, because the play is at the other end.

const PLAY = 1700;
const clockText = (c) => `${Math.floor(Math.max(0, c) / 60)}:${String(Math.floor(Math.max(0, c) % 60)).padStart(2, '0')}`;
const pct = (c) => `${(1 - c / PULL_START) * 100}%`;

export default function PullGoalieGame({ onComplete, difficulty }) {
  const { mine } = useContext(Sides);
  const [segs] = useState(() => makePossessions(Math.random, difficulty));
  const msPerSec = 170 - difficulty * 40;
  const [track] = useState(() => pullTrack(segs, msPerSec));
  const [began] = useState(() => performance.now());
  const [call, setCall] = useState(null);
  const callRef = useRef(null);
  const now = useNow();
  const decide = (clock) => {
    if (callRef.current) return;
    callRef.current = { ...pullVerdict(segs, clock), clock, late: clock < PULL_LATE, who: possessionAt(segs, Math.max(0.01, clock)).who, at: performance.now() };
    setCall(callRef.current);
  };
  const clockNow = () => PULL_START - (performance.now() - began) / msPerSec;
  // Past a minute with him still in, it's too late.
  useEffect(() => {
    const t = setTimeout(() => decide(PULL_LATE - 0.01), (PULL_START - PULL_LATE) * msPerSec);
    return () => clearTimeout(t);
    // One timer for the whole game: decide does nothing once there's a call.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!call) return undefined;
    const t = setTimeout(() => onComplete(call.right), PLAY + 1600);
    return () => clearTimeout(t);
    // The result is settled by the call. A new onComplete doesn't change it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [call]);
  const pull = () => decide(clockNow());
  useGameKeys({ ' ': pull, Enter: pull }, !call);

  // --- the drawing ---------------------------------------------------------
  const clock = call ? call.clock : Math.min(PULL_START, PULL_START - Math.max(0, now - began) / msPerSec);
  const t = !call ? 0 : calm() ? PLAY : Math.max(0, now - call.at);
  const ours = (call ? call.who : possessionAt(segs, Math.max(0.01, clock)).who) === 'us';
  const left = !!call && !call.late;            // he's off
  const scored = left && !call.right;           // and they hit the empty net
  let { us, them, puck: at } = onTrack(track, (PULL_START - clock) * msPerSec);
  let puck = null; let burst = null; let give = [0, 0];
  let goalie = [15.5, 50 + Math.sin(now / 400) * 1.2];
  let sixth = seat(2);

  if (left) {
    const k = span(t, 0, 1000);
    goalie = k < 0.7 ? along(goalie, GATE, easeBoth(k / 0.7)) : along(GATE, seat(4), easeOut((k - 0.7) / 0.3));
  }
  if (left && call.right) {
    // The extra man jumps on, gets in front, and it goes in.
    const from = [us[0][0] + 5.6, us[0][1] - 1];
    const [point, wing, front] = [[150, 24], [172, 66], [177.6, 51.6]];
    const over = [GATE[0] + 8, GATE[1]];
    const in2 = easeBoth(span(t, 420, 1120));
    sixth = t < 420 ? along(seat(2), over, easeOut(span(t, 60, 420))) : along(along(over, [160, 92], in2), along([160, 92], [173, 53], in2), in2);
    us = us.map((p, i) => (i === 1 ? along(p, [point[0] - 5, point[1]], easeBoth(span(t, 0, 420))) : i === 2 ? along(p, [wing[0] - 1, wing[1] + 5.6], easeBoth(span(t, 0, 760))) : p));
    them = them.map((p, i) => along(p, [[164, 40], [156, 30], [166, 62], [175, 37], [175, 68]][i], easeBoth(span(t, 0, 800))));
    const pass = [[260, 500, from, point], [500, 860, point, wing], [900, 1080, wing, front], [1090, 1170, front, [189.6, 49.5]]].filter(l => t >= l[0]).at(-1);
    at = pass ? along(pass[2], pass[3], span(t, pass[0], pass[1])) : from;
    if (pass) puck = <MovingPuck from={pass[2]} to={pass[3]} k={span(t, pass[0], pass[1])} r={2.1} />;
    give = [0, netGive(span(t, 1160, PLAY))];
    burst = <Burst at={[189, 50]} k={span(t, 1160, PLAY)} />;
  } else if (scored) {
    // They get it, look up, and there's nobody home.
    const from = at;
    const [take, shot, there] = [300, 520, 1090];
    them = them.map((p, i) => (i ? p : along(p, [from[0] + 5.6, from[1] + 1], easeOut(span(t, 0, take)))));
    us = us.map((p, i) => (i === 0 && ours ? along(p, [p[0] - 4, p[1] + 6], easeOut(span(t, 60, take))) : [p[0] - 10 * span(t, shot, PLAY), p[1]]));
    sixth = along(seat(2), [GATE[0] + 4, GATE[1] - 6], easeBoth(span(t, 100, 900)));
    at = along(from, [10.4, 50.4], span(t, shot, there));
    if (t >= shot) puck = <MovingPuck from={from} to={[10.4, 50.4]} k={span(t, shot, there)} r={2.1} />;
    give = [netGive(span(t, there - 10, PLAY)), 0];
    burst = <Burst at={[11, 50]} k={span(t, there, PLAY)} />;
  } else if (call) {
    // He never came off. They fire it down the ice and the seconds go with it.
    const from = at;
    const k = easeOut(span(t, 60, 1100));
    at = along(from, [21, 84], k);
    puck = <MovingPuck from={from} to={[21, 84]} k={k} r={2.1} />;
    us = us.map(p => along(p, [p[0] - 34, p[1] + 5], easeBoth(span(t, 160, PLAY))));
    them = them.map(p => along(p, [p[0] - 16, p[1]], easeBoth(span(t, 160, PLAY))));
  }

  const walk = left ? span(t, 60, 760) : 0;
  const inNet = scored ? span(t, 1080, 1130) : 0;
  const word = call?.right ? 'TIED IT UP' : call?.late ? 'TOO LATE' : 'EMPTY NET';
  const score = [scored && t > 1100 ? 4 : 3, left && call.right && t > 1180 ? 3 : 2];
  const skater = (p, i, kind, has) => <Marker key={`${kind}${i}`} at={p} kind={kind} label={has ? 'F' : ''} r={has ? 5.2 : 4.2} ring={has && '#fff'} />;

  return (
    <Stage
      above={<div className="hi-late">
        <div><span>Them<b>{score[0]}</b></span><strong>{clockText(clock)}</strong><span>You<b>{score[1]}</b></span></div>
        <div className="hi-window"><i style={{ left: pct(PULL_EARLY), right: `${100 * PULL_LATE / PULL_START}%` }} /><b style={{ left: pct(clock) }} /></div>
        <p><span>2:30</span><span style={{ left: pct(PULL_EARLY) }}>2:00</span><span style={{ left: pct(PULL_LATE) }}>1:00</span><span style={{ left: '100%' }}>0:00</span></p>
      </div>}
      hud={<Hud left={null}
                right={<span className="hi-say">{ours ? 'Your puck' : 'Their puck'}</span>} />}
      caption="Watch who has the puck, and which end it's in."
      keys="Space or Enter pulls the goalie.">
      <div className="hi-over">
        <BenchRink cam={camFor(at[0])} now={now} gate={[76, 89]} open={left} give={give} noGoalie
                   beaten={[0, left && call.right ? -0.75 * span(t, 860, 1080) : 0]}>
          {[0, 1, 3, 5].map(i => <circle key={i} cx={seat(i)[0]} cy={seat(i)[1]} r="2.8" fill={mine.body} stroke={mine.ring} strokeWidth="0.5" opacity="0.7" />)}
          {them.map((p, i) => skater(p, i, 'opp', i === 0 && !ours))}
          {us.map((p, i) => skater(p, i, 'mate', i === 0 && ours))}
          <Marker at={sixth} kind="mate" label={sixth[1] < 98 ? '6' : ''} r={sizeAt(sixth[1], 5.2)} ring={sixth[1] < 98 && '#fff'} />
          <Marker at={goalie} kind="mate" label="G" r={sizeAt(goalie[1])} />
          {puck || <Puck at={at} r={2.1} />}
          {burst}
        </BenchRink>
        <Verdict show={!!call} won={call?.right} word={word} detail={call?.text} after={PLAY} />
      </div>
      <div className="hi-btns">
        <svg viewBox="8 7 84 54" className="hi-net">
            <NetMouth hit={inNet > 0 ? [47, 36, give[0]] : null}>
              {inNet > 0 && <Puck at={[47, mix(60, 38, inNet)]} r={3.4} />}
              {walk < 1 && (
                <g transform={`translate(${78 * walk * walk} ${6 * walk}) scale(${1 + 0.12 * walk})`}>
                  <Goalie shift={call ? 0 : Math.sin(now / 520) * 0.12} wears={mine} />
                </g>
              )}
            </NetMouth>
          </svg>
        <ActionButton onClick={pull} disabled={!!call} state={call ? (call.right ? 'right' : 'wrong') : 'idle'}>Pull the Goalie</ActionButton>
      </div>
    </Stage>
  );
}
