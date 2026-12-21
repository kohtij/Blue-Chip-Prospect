import { useCallback, useEffect, useRef, useState } from 'react';
import { lerpDifficulty } from '../utils/stakes';
import { getActiveStat } from '../utils/gameHelpers';
import { momentEdge } from '../data/archetypes';
import { shootsOf } from '../utils/peers';
import { ZoneSheet, Marker, Move, Surface } from './rink/Ice';
import { ZONE_VIEW, MID, DOT_X, TOP_DOT, BOT_DOT, wavePath } from './rink/geometry';
import { Stage, Hud, Verdict } from './minigame/Shell';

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
  const [pct, setPct] = useState(0);
  const [firedAt, setFiredAt] = useState(null);
  const [note, setNote] = useState(null);
  const doneRef = useRef(false);

  // My wheelhouse: where the blade is, and how much of the seam it covers. Good
  // hands make the window wider, never easier to find.
  const half = Math.min(13, 6 + shooting * 0.075) + (offWing ? 1.5 : -1);
  const sweet = { min: 76 - half, max: 76 + half };

  const finish = useCallback((win, why, delay = 1500) => {
    if (doneRef.current) return;
    doneRef.current = true;
    setStatus(win ? 'won' : 'lost');
    setNote(why);
    setTimeout(() => onComplete(win), delay);
  }, [onComplete]);

  // The set-up pause has its own effect. The one below restarts whenever the
  // screen around it redraws, and sharing it would keep pushing the pass back
  // on a busy screen.
  useEffect(() => {
    if (status !== 'waiting') return;
    const t = setTimeout(() => setStatus('live'), 600 + Math.random() * 1700);
    return () => clearTimeout(t);
  }, [status]);

  useEffect(() => {
    if (status !== 'live') return;

    // Capped so the pass never outruns the eye.
    let step = Math.min(3.4, Math.max(1.3, 3.1 - shooting * 0.017) * lerpDifficulty(1.0, 1.35, difficulty));

    const tick = setInterval(() => {
      setPct(p => {
        const next = p + step;
        if (next > 112) {
          finish(false, 'the pass went through the seam behind you and out the far side');
          return 112;
        }
        return next;
      });
    }, 20);
    return () => clearInterval(tick);
  }, [status, shooting, difficulty, finish]);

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

  const y = (p) => FROM[1] + (SPAN * Math.max(0, Math.min(112, p))) / 100;
  const puckY = y(firedAt ?? pct);
  const live = status === 'live';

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
        />
      }
      caption={
        status === 'won' || status === 'lost' ? null
          : 'The window is your own stick blade. Swing when the puck is on it, not when it\'s coming.'
      }
      keys="Space or Enter to shoot"
    >
      <Surface view={ZONE_VIEW}>
        <ZoneSheet />

        {/* The feed, drawn as the pass it is. */}
        <Move move={{ type: 'pass', from: FROM, to: TO }} stops={[TO]} />

        {/* My wheelhouse: the part of the seam my blade covers. Visible, because
            I can see my own stick. */}
        <g>
          <line
            x1={FROM[0] - 3.4} y1={y(sweet.min)} x2={FROM[0] - 3.4} y2={y(sweet.max)}
            stroke="rgba(245,158,11,0.75)" strokeWidth="2.2" strokeLinecap="round"
          />
          {[sweet.min, sweet.max].map(p => (
            <line key={p} x1={FROM[0] - 5.4} y1={y(p)} x2={FROM[0] - 1.6} y2={y(p)}
                  stroke="rgba(245,158,11,0.75)" strokeWidth="0.7" />
          ))}
        </g>

        {/* The man feeding it, and me waiting on my dot. */}
        <Marker at={FROM} kind="mate" label="C" r="4.1" />
        <Marker at={TO} kind="me" label="YOU" r="4.4" />
        {/* My stick, out in the seam where the puck has to be. It reaches
            toward the man feeding it, which is up the ice on one wing and
            down it on the other, so the offset follows the side he plays
            rather than being written in. */}
        <path d={`M ${TO[0] - 1.5} ${TO[1] + (onRight ? -3 : 3)} L ${FROM[0] - 3.4} ${y(76)}`}
              stroke="rgba(203,213,225,0.85)" strokeWidth="1" strokeLinecap="round" />

        {/* The shot, once it is away. */}
        {status === 'won' && (
          <path d={wavePath([FROM[0] - 3.4, puckY], [90.5, MID - 1.5], [84, 24], 1.5, 7)}
                fill="none" stroke="#fbbf24" strokeWidth="1.7" strokeLinecap="round" />
        )}

        {/* The puck on the seam. */}
        {status !== 'waiting' && (
          <g>
            {firedAt !== null && (
              <circle cx={FROM[0] - 3.4} cy={puckY} r="4"
                      fill="none" stroke={status === 'won' ? '#22E748' : '#ef4444'} strokeWidth="0.9" />
            )}
            <circle cx={FROM[0] - 3.4} cy={puckY} r="1.9" fill="#fff"
                    stroke="rgba(0,0,0,0.6)" strokeWidth="0.55" />
          </g>
        )}
      </Surface>

      <div className="p-3">
        <button
          type="button"
          onClick={fire}
          disabled={!live}
          className={`w-full py-4 rounded-xl border font-black text-sm sm:text-base sports-font uppercase tracking-[0.18em] transition-all ${
            live
              ? 'border-[#F59E0B] bg-[#F59E0B]/15 text-[#F59E0B] cursor-pointer active:scale-[0.99]'
              : 'border-[rgba(255,255,255,0.08)] bg-[#0a0d12] text-[#7f899b] cursor-default'
          }`}
        >
          {status === 'waiting' ? 'Wait for the feed' : live ? 'Rip it' : 'Shot gone'}
        </button>
      </div>
    </Stage>
  );
}
