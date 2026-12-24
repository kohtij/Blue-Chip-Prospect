import { useCallback, useEffect, useRef, useState } from 'react';
import { lerpDifficulty } from '../utils/stakes';
import { getActiveStat } from '../utils/gameHelpers';
import { momentEdge } from '../data/archetypes';
import { shootsOf } from '../utils/peers';
import { ZoneSheet, Marker, Move, MovingPuck, Puck, Stick, Surface } from './rink/Ice';
import { ZONE_VIEW, GOAL_LINE, MID, DOT_X, TOP_DOT, BOT_DOT } from './rink/geometry';
import { Stage, Hud, Verdict } from './minigame/Shell';
import Press from './minigame/Press';
import { PLAY_MS, easeOut, mix, netGive, span, usePlay } from '../utils/play';

// The one-timer.
//
// A pass arrives across the seam and you hit it without stopping it, and the
// window is your own stick blade. The pass is drawn across the slot from the
// far circle to mine, and the window is the reach of my stick, which I can
// see, because a man can see his own stick. That is the difference between
// this and the deflection, where the puck is coming through traffic you have
// your back to and the lane is hidden.

// WHICH SIDE HE PLAYS.
//
// The two wings were the same player everywhere in this game: the same
// formula, the same attributes, the same screens, the same jersey with a
// different letter on the position. There is no stat in hockey that belongs
// to a left winger and not a right winger, so inventing one would be worse
// than leaving it alone. What is real is the ice: a winger takes this pass
// standing on his own side, and the feed crosses the slot the other way.
//
// Looking down on the offensive zone with the net to the right, his left is
// the top of the screen, so a left winger receives on the top dot and a right
// winger on the bottom one. The same is true of the two defence positions.
const RIGHT_SIDE = (pos) => pos === 'RW' || pos === 'RD';

export default function OneTimerGame({ player, onComplete, difficulty = 0 }) {
  const shooting = getActiveStat(player, 'shooting') + momentEdge(player, 'onetimer');
  const onRight = RIGHT_SIDE(player.pos);
  // His hand against his side. On the off wing (a left shot on the right side)
  // the pass across the seam lands on his forehand with the net open to it,
  // which is why the best one-timer shooters live there.
  const offWing = onRight !== (shootsOf(player) === 'R');
  const myDot = onRight ? BOT_DOT : TOP_DOT;
  const FROM = [DOT_X - 3, onRight ? TOP_DOT : BOT_DOT]; // the far dot, across the seam
  const TO = [DOT_X - 3, myDot];                         // my dot, on my own wing
  const SPAN = TO[1] - FROM[1];

  const [status, setStatus] = useState('waiting');   // waiting, live, won, lost
  const [firedAt, setFiredAt] = useState(null);
  const [note, setNote] = useState(null);
  const doneRef = useRef(false);

  // My wheelhouse: where the blade is, and how much of the seam it covers. Good
  // hands make the window wider, never easier to find.
  const half = Math.min(13, 6 + shooting * 0.075) + (offWing ? 1.5 : -1);
  const sweet = { min: 76 - half, max: 76 + half };

  const finish = useCallback((win, why, delay = 1500 + PLAY_MS) => {
    if (doneRef.current) return;
    doneRef.current = true;
    setStatus(win ? 'won' : 'lost');
    setNote(why);
    setTimeout(() => onComplete(win), delay);
  }, [onComplete]);

  // The set-up pause, and then the pass.
  useEffect(() => {
    if (status !== 'waiting') return;
    const t = setTimeout(() => setStatus('live'), 600 + Math.random() * 1700);
    return () => clearTimeout(t);
  }, [status]);

  // Capped so the pass never outruns the eye: how far along the seam it gets in
  // a millisecond.
  const pace = Math.min(3.4, Math.max(1.3, 3.1 - shooting * 0.017) * lerpDifficulty(1.0, 1.35, difficulty)) / 20;
  const GONE = 112;
  const pct = usePlay(status !== 'waiting' && 'pass', GONE / pace, true) * pace;
  const finishRef = useRef(finish);
  useEffect(() => { finishRef.current = finish; });
  useEffect(() => {
    if (status !== 'live') return;
    const gone = setTimeout(() => finishRef.current(false, 'the pass went through the seam behind you and out the far side'), GONE / pace);
    return () => clearTimeout(gone);
  }, [status, pace]);

  const fire = () => {
    if (status !== 'live' || doneRef.current) return;
    setFiredAt(pct);
    if (pct >= sweet.min && pct <= sweet.max) {
      finish(true, 'caught it flush and it was in before the goalie moved');
    } else if (pct < sweet.min) {
      finish(false, 'you swung before it got to you and caught nothing but ice');
    } else {
      finish(false, 'it was past your blade and you fanned on it');
    }
  };

  // Space or Enter takes the shot, for anybody playing on a keyboard.
  const fireRef = useRef(fire);
  useEffect(() => { fireRef.current = fire; });
  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat || !(e.key === ' ' || e.key === 'Enter')) return;
      e.preventDefault();
      fireRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const y = (p) => FROM[1] + (SPAN * Math.min(142, p)) / 100;
  const live = status === 'live';
  const won = status === 'won';

  // THE SWING, PLAYED OUT. The stick is on the puck two frames after the press. If
  // the puck is on it, it goes; if it isn't, the puck carries on past.
  const HIT = 35; const THERE = 360;
  const p = usePlay((won || status === 'lost') && 'swing');
  const SEAM = FROM[0] - 3.4;
  const at = [SEAM, y(won ? firedAt : status === 'lost' ? (firedAt ?? GONE) + p * pace : pct)];
  const NEAR = [GOAL_LINE + 2, MID + (onRight ? 2.2 : -2.2)];   // inside the post on his side
  // His stick turns about his hands: back, through the puck, and round to the net.
  const swung = onRight ? -1 : 1;
  const reach = 10;
  const contact = Math.atan2(y(won ? firedAt : 76) - TO[1], SEAM - TO[0]);
  const angle = p < HIT ? mix(contact + swung * 0.75, contact, span(p, 0, HIT))
    : mix(contact, contact - swung * 1.5, easeOut(span(p, HIT, HIT + 90)));
  const blade = [TO[0] + Math.cos(angle) * reach, TO[1] + Math.sin(angle) * reach];
  // The goalie comes across with the pass and is a step late for the shot.
  const across = (onRight ? 1 : -1) * mix(-2.4, won ? -1.2 : 1, Math.min(1, pct / 100)) + (won ? (onRight ? 1 : -1) * 0.9 * easeOut(span(p, 180, 460)) : 0);
  const give = won ? netGive(span(p, THERE, PLAY_MS)) : 0;

  return (
    <Stage
      hud={
        <Hud
          left={<span className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.16em] text-[#8c96a8]">
            {`Cross-seam feed, ${offWing ? 'your off wing' : 'your strong side'}`}
          </span>}
          right={
            <span className={`text-[9px] sm:text-[10px] font-black uppercase tracking-[0.16em] ${
              live ? 'text-[#F59E0B]' : 'text-[#7f899b]'
            }`}>
              {status === 'waiting' ? 'Setting it up' : live ? 'On its way' : '--'}
            </span>
          }
        />
      }
      verdict={
        <Verdict
          show={status === 'won' || status === 'lost'}
          won={status === 'won'}
          word={status === 'won' ? 'ONE-TIMER' : 'FANNED ON IT'}
          detail={note}
          after={PLAY_MS}
        />
      }
      caption={
        status === 'won' || status === 'lost' ? null
          : 'Your stick comes through at the amber bar. Swing when the puck is on it, not when it\'s coming.'
      }
      keys="Space or Enter to shoot"
    >
      <Surface view={ZONE_VIEW}>
        <ZoneSheet give={give} />

        {/* The feed, drawn as the pass it is, on the line the puck comes down. */}
        <Move move={{ type: 'pass', from: [SEAM, y(4)], to: [SEAM, y(sweet.min - 4)] }} />

        {/* My wheelhouse: the part of the seam my blade covers. Visible, because
            I can see my own stick. */}
        <g>
          <line
            x1={SEAM} y1={y(sweet.min)} x2={SEAM} y2={y(sweet.max)}
            stroke="rgba(245,158,11,0.75)" strokeWidth="2.2" strokeLinecap="round"
          />
          {[sweet.min, sweet.max].map(p => (
            <line key={p} x1={FROM[0] - 5.4} y1={y(p)} x2={FROM[0] - 1.6} y2={y(p)}
                  stroke="rgba(245,158,11,0.75)" strokeWidth="0.7" />
          ))}
        </g>

        {/* Their goalie, coming across with the pass. */}
        <Marker at={[GOAL_LINE - 3.4, MID + across]} kind="opp" label="G" r="2.6" />

        {/* The man feeding it, and me waiting on my dot. */}
        <Stick from={FROM} to={[SEAM - 0.4, y(2)]} />
        <Marker at={FROM} kind="mate" label="C" r="4.1" />
        <Stick from={TO} to={blade} />
        <Marker at={TO} kind="me" label="YOU" r="4.4" />

        {/* Where it was when I swung. */}
        {firedAt !== null && (
          <circle cx={SEAM} cy={y(firedAt)} r="4"
                  fill="none" stroke={won ? '#22E748' : '#ef4444'} strokeWidth="0.9" />
        )}
        {live && pct > 0 && (
          <line x1={SEAM} y1={y(Math.max(0, pct - 18))} x2={SEAM} y2={y(pct)}
                stroke="rgba(255,255,255,0.4)" strokeWidth="3" strokeLinecap="round" />
        )}
        {won && p >= HIT
          ? <MovingPuck from={at} to={NEAR} k={span(p, HIT, THERE)} r={2.4} />
          : <Puck at={at} r={2.4} glow={live} />}
      </Surface>

      <div className="p-3">
        <Press
          onPress={fire}
          disabled={!live}
          className={`w-full py-4 rounded-xl border font-black text-sm sm:text-base sports-font uppercase tracking-[0.18em] select-none ${
            live
              ? 'border-[#F59E0B] bg-[#F59E0B]/15 text-[#F59E0B] cursor-pointer active:scale-[0.99]'
              : 'border-[rgba(255,255,255,0.08)] bg-[#0a0d12] text-[#7f899b] cursor-default'
          }`}
        >
          {status === 'waiting' ? 'Wait for the feed' : live ? 'Rip it' : 'Shot gone'}
        </Press>
      </div>
    </Stage>
  );
}
