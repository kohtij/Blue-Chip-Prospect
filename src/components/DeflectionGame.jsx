import { useCallback, useEffect, useRef, useState } from 'react';
import { getActiveStat } from '../utils/gameHelpers';
import { momentEdge } from '../data/archetypes';
import { buildShot, judge } from '../utils/tipShot';
import { SlotSheet, Marker, Puck, Stick, Surface } from './rink/Ice';
import { SLOT, SLOT_VIEW } from './rink/geometry';
import { Stage, Hud, Verdict } from './minigame/Shell';
import { PLAY_MS, along, easeBoth, easeOut, netGive, span, usePlay } from '../utils/play';
import { isPress } from '../utils/a11y';

// Net-front screen and tip.
//
// The previous version drew the puck travelling down the slot while you held,
// and the lane you were aiming for was a slice of that same path, always
// somewhere in the band 55-80% along it. So the screen handed you the answer:
// one memorised release point, about two thirds of the way down, tipped it
// 64-71% of the time whoever you were. Worse, hockey IQ lengthened the puck's
// crossing time, which shrank the lane, so a 95-rated player won less often
// than a 50-rated one.
//
// What a man in the blue paint actually has is this: his back is to the point,
// a defenceman is leaning on him, and he cannot see the puck through the
// traffic. What he can see is the shooter winding up, and what he knows is how
// long each kind of shot takes to arrive. So that is the game now. You hold the
// screen, you watch the stick, and when it comes through you count the flight
// yourself and put the blade down.
//
// Reacting to the release is not enough: every shot takes longer to arrive than
// a person can react, so letting go on the flash is always early. The read is
// knowing what a slapper does against what a wrister does.
//
// What the ratings buy, the right way round this time:
//   physicality  how wide the tip window is. You are holding your ground
//                against a defenceman, and a stronger man gets his blade free.
//   hockey IQ    how true the flight runs. A good read means the shot arrives
//                when that kind of shot should; a poor one leaves it scattered.
//                At 75 and up you also pick the shot type out of his hands.

// Where everybody stands, and the line of the shot: off the point stick, past
// the man in the lane, across the spot my blade comes down on, and at the net.
const POINT = [80, 14.5];
const FROM = [72.5, 22];
const SPOT = [56, 52];
const ME = [45, 60];
const GOALIE = [50, SLOT.goalLine - 4.6];
const CORNER = [45, SLOT.goalLine + 2.8];
// How long the puck takes from the spot to the goalie, if nobody touches it.
const THROUGH = 140;
// His stick swings round him: at the puck, or this many degrees behind it.
const REST = Math.atan2(FROM[1] - POINT[1], FROM[0] - POINT[0]);
const swung = (deg) => { const a = REST + deg * Math.PI / 180; return [POINT[0] + Math.cos(a) * 10, POINT[1] + Math.sin(a) * 10]; };

// Side to side, this far each way, this long from one side to the other.
const sway = (far, ms) => ({ '--sway': `${far}px`, animationDuration: `${ms}ms` });

export default function DeflectionGame({ player, onComplete, difficulty = 0 }) {
  const physicality = getActiveStat(player, 'physicality') + momentEdge(player, 'deflect');
  const iq = getActiveStat(player, 'hockeyIQ') + momentEdge(player, 'deflect');

  // Rolled once, lazily, so the shot is fixed before a finger goes down and the
  // roll never happens during a render.
  const [shot] = useState(() => buildShot({ physicality, hockeyIQ: iq, difficulty }));

  const [phase, setPhase] = useState('ready');   // ready, winding, flying, result
  const [outcome, setOutcome] = useState(null);

  const [beat, setBeat] = useState(0);

  const shotAtRef = useRef(null);
  const releaseTimer = useRef(null);
  const lateTimer = useRef(null);
  const beatTimer = useRef(null);
  const doneRef = useRef(false);

  useEffect(() => () => {
    clearTimeout(releaseTimer.current);
    clearTimeout(lateTimer.current);
    clearInterval(beatTimer.current);
  }, []);

  const settle = useCallback((kind, sinceShot) => {
    if (doneRef.current) return;
    doneRef.current = true;
    clearTimeout(releaseTimer.current);
    clearTimeout(lateTimer.current);
    clearInterval(beatTimer.current);

    const won = kind === 'TIPPED';
    setOutcome({ kind, sinceShot, won });
    setPhase('result');
    setTimeout(() => onComplete(won), 2400 + PLAY_MS);
  }, [onComplete]);

  // HOW IT IS PLAYED.
  //
  // One press. Start it, watch his taps light up a row of dots at the speed of
  // this kind of shot, and press TIP on the empty dot after the shot, which is
  // when the puck reaches you.
  const start = () => {
    if (phase !== 'ready' || doneRef.current) return;
    setPhase('winding');

    // He taps the ice while he loads, on the tempo this shot travels at. The
    // first tap lands as the hold begins and the last one is the shot itself,
    // so the beat runs unbroken into the release and you simply keep it.
    setBeat(1);
    beatTimer.current = setInterval(() => setBeat(b => b + 1), shot.beatMs);

    releaseTimer.current = setTimeout(() => {
      if (doneRef.current) return;
      clearInterval(beatTimer.current);
      shotAtRef.current = performance.now();
      setPhase('flying');

      // If he never lets go, the puck goes past him and the whistle goes. This
      // runs outside the state updater, so it reads the current phase.
      lateTimer.current = setTimeout(
        () => settle('LATE', shot.flightMs + shot.windowMs + 400),
        shot.flightMs + shot.windowMs + 400
      );
    }, shot.windupMs);
  };

  const tip = () => {
    if (doneRef.current) return;
    if (phase === 'winding') { settle('EARLY', -1); return; }
    if (phase !== 'flying') return;
    settle(judge(shot, performance.now() - shotAtRef.current), performance.now() - shotAtRef.current);
  };

  const revealed = phase === 'result';

  // THE PLAY, OFF THREE CLOCKS: him loading it, the shot on its way, and what
  // came of it. The puck is where it really was all along, but it's only drawn
  // off his blade and once it's too late to use: through the bodies you can't
  // see it, and drawing it is what made this a metronome once.
  const wind = usePlay(phase === 'winding' && 'wind', shot.windupMs, true);
  const fly = usePlay(phase === 'flying' && 'fly', 2000, true);
  const t = usePlay(revealed && 'end', 1100);
  const won = !!outcome?.won;
  const jumped = revealed && outcome.sinceShot < 0;   // before he'd even shot

  // His stick: up and down on every tap, then all the way back and through it.
  const LOAD = 180;
  const u = (wind % shot.beatMs) / shot.beatMs;
  const last = wind >= shot.windupMs - shot.beatMs;
  const swing = phase === 'winding' ? (last ? 125 * (easeOut(span(u, 0, 0.55)) - span(u, 0.72, 1) ** 2) : 30 * Math.sin(Math.PI * u))
    : phase === 'flying' ? -55 * easeOut(span(fly, 0, 130))
      : jumped ? (t < LOAD ? 110 * (1 - (t / LOAD) ** 2) : -55 * easeOut(span(t, LOAD, LOAD + 130)))
        : revealed ? -55 : 0;

  // Where the puck is, this many milliseconds after he hits it.
  const at = (ms) => ms <= shot.flightMs ? along(FROM, SPOT, Math.max(0, ms) / shot.flightMs) : along(SPOT, GOALIE, span(ms, shot.flightMs, shot.flightMs + THROUGH));
  const HIT = Math.max(60, shot.flightMs - (outcome?.sinceShot || 0));
  const THERE = HIT + 210;
  const since = jumped ? (t - LOAD) * 1.5 : (outcome?.sinceShot || 0) + t;
  const puck = !revealed ? at(fly)
    : won ? (t < HIT ? along(at(outcome.sinceShot), SPOT, t / HIT) : along(SPOT, CORNER, span(t, HIT, THERE)))
      : at(since);
  const tail = won && t >= HIT ? along(SPOT, puck, 0.55) : along(FROM, puck, puck[1] > SPOT[1] ? 0.86 : 0.7);
  const moving = revealed && t > 0 && (won ? t < THERE : since > 0 && since < shot.flightMs + THROUGH);
  const seen = revealed ? 1 : phase === 'flying' ? 1 - span(fly, 40, 120) : 1;

  // My blade comes down across the lane, and too early it's back up before the
  // puck gets there; the goalie looks round me, and goes
  // with the shot he saw.
  const reach = !revealed ? 0 : easeOut(span(t, 0, 90)) * (outcome.kind === 'EARLY' ? 1 - easeBoth(span(t, 100, 180)) : 1);
  const blade = along([48, 50.5], SPOT, reach);
  const goalie = [GOALIE[0] + (won ? 4.2 * easeBoth(span(t, 0, HIT + 90)) : 0), GOALIE[1]];
  const off = outcome && !jumped ? Math.round(outcome.sinceShot - shot.flightMs) : 0;

  const detail = !outcome ? '' : {
    EARLY: outcome.sinceShot < 0
      ? 'You went for it before he had even shot. Wait for the shot, then one more beat.'
      : 'Your blade went down while it was still coming, and it went under you untouched.',
    LATE: 'It was past you before you moved, and the whistle went for goaltender interference.',
    TIPPED: 'Blade down, half a stick in the lane, and it changes direction.'
  }[outcome.kind];

  return (
    <Stage
      hud={
        <Hud
          left={<span className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.16em] text-[#8c96a8]">
            Net front screen
          </span>}
          right={
            <span className={`text-[9px] sm:text-[10px] font-black uppercase tracking-[0.16em] ${
              phase === 'flying' ? 'text-[#F59E0B]' : phase === 'winding' ? 'text-[#22E748]' : 'text-[#7f899b]'
            }`}>
              {phase === 'flying'
                ? (shot.telegraphed ? `${shot.typeLabel} · now` : 'Shot away · now')
                : phase === 'winding'
                  ? `Tap ${Math.min(beat, shot.beats)} of ${shot.beats}`
                  : phase === 'ready' ? 'He\'s loading it up' : '--'}
            </span>
          }
        />
      }
      verdict={<Verdict after={PLAY_MS} show={revealed} won={!!outcome?.won}
                        word={outcome?.kind === 'TIPPED' ? 'TIPPED IT'
                          : outcome?.kind === 'LATE' ? 'TOO LONG' : 'TOO EARLY'}
                        detail={detail} />}
      caption={
        revealed ? null
          : phase === 'flying'
            ? 'He has shot it. Press TIP on the next beat.'
            : phase === 'winding'
              ? 'Count along with his taps.'
              : 'You can\'t see the puck through the bodies, so your defenceman taps his stick before he shoots. The taps are the speed of the shot: the puck reaches you one beat after he hits it. Press TIP on that beat.'
      }
    >
      <Surface view={SLOT_VIEW}>
        <SlotSheet seams={false} give={won ? netGive(span(t, THERE, THERE + 420)) : 0} />

        {/* What the bodies hide from me: the ice between the man in the lane
            and my own spot. */}
        <defs>
          <linearGradient id="blind" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#94a3b8" stopOpacity="0.02" />
            <stop offset="1" stopColor="#94a3b8" stopOpacity="0.13" />
          </linearGradient>
        </defs>
        <path d={`M ${ME[0] + 3} ${ME[1] - 4} L 55 28 L 76 31 Z`} fill="url(#blind)" />

        {/* Once it's over: the line of the shot, and the stretch of it my blade
            had to be down for. */}
        {revealed && (
          <g strokeLinecap="round">
            <line x1={FROM[0]} y1={FROM[1]} x2={SPOT[0]} y2={SPOT[1]} stroke="rgba(251,191,36,0.35)" strokeWidth="0.9" strokeDasharray="2.2 2.8" />
            <path d={`M ${at(shot.flightMs - shot.windowMs).join(' ')} L ${SPOT.join(' ')} L ${at(shot.flightMs + shot.windowMs).join(' ')}`}
                  fill="none" stroke="rgba(34,231,72,0.55)" strokeWidth="1.8" />
          </g>
        )}

        {/* The tap. One ring off his blade on every beat, so the tempo is
            something you can see rather than something you were told to have
            counted. The key remounts the element, which replays the animation. */}
        {phase === 'winding' && beat > 0 && (
          <circle key={beat} className="bcp-tap" cx={FROM[0]} cy={FROM[1]} r="6" fill="none" stroke="#22E748" strokeWidth="1.5" />
        )}
        {/* The shot: a flash off his blade. */}
        {phase === 'flying' && fly < 320 && (
          <circle cx={FROM[0]} cy={FROM[1]} r={3 + 9 * easeOut(fly / 320)} fill="none" stroke="#F59E0B" strokeWidth="1.5" opacity={1 - fly / 320} />
        )}
        <Stick from={POINT} to={swung(swing)} width={1.3} />
        <Marker at={POINT} kind="mate" label="D" r="4.3" />

        {/* The man in the lane, the goalie looking round me, and the one leaning
            on me. The browser moves them (bcp-sway), a stick with its man. */}
        <g className="bcp-sway" style={sway(0.6, 1500)}>
          <Stick from={[60, 32]} to={[65.5, 38]} width={1.1} />
          <Marker at={[60, 31.5]} kind="opp" label="F" r="4.3" />
        </g>
        <g className="bcp-sway" style={sway(2.2, 1300)}><Marker at={goalie} kind="opp" label="G" r="3.4" /></g>
        <g className="bcp-sway" style={sway(1.1, 1000)}><Marker at={[ME[0] - 9.2, ME[1] + 0.6]} kind="opp" label="D" r="4.8" /></g>
        <g className="bcp-sway" style={sway(0.6, 1000)}>
          <Stick from={[ME[0] + 1.5, ME[1] - 1]} to={blade} width={1.3} />
          <Marker at={ME} kind="me" label="YOU" r="5.2" />
        </g>

        {/* The puck: on his blade, gone behind the bodies, and back at the end. */}
        {moving && <line x1={tail[0]} y1={tail[1]} x2={puck[0]} y2={puck[1]} stroke="rgba(255,255,255,0.35)" strokeWidth="2.6" strokeLinecap="round" />}
        {seen > 0 && <g opacity={seen}><Puck at={puck} r={2.1} /></g>}
        {won && t > HIT && t < HIT + 300 && (
          <circle cx={SPOT[0]} cy={SPOT[1]} r={2.5 + 6 * easeOut(span(t, HIT, HIT + 300))} fill="none" stroke="#22E748" strokeWidth="1.3" opacity={1 - span(t, HIT, HIT + 300)} />
        )}
      </Surface>

      <div className="p-3 space-y-3">
        {/* THE BEAT, WHERE YOU CAN SEE IT.
            His taps, then the shot, then the beat the puck reaches you on. The
            taps light as they land and the shot lights when it goes. The last
            dot never lights while it is live, because that is the one you are
            supposed to press on. */}
        <div className="flex justify-center" aria-hidden="true">
          {[...Array.from({ length: shot.beats }, () => 'Tap'), 'Shot', 'Tip'].map((label, i) => {
            const tipDot = label === 'Tip';
            const lit = tipDot ? revealed : label === 'Shot' ? phase === 'flying' || (revealed && !jumped) : phase !== 'ready' && (beat > i || phase === 'flying' || revealed);
            const color = tipDot ? (won ? '#22E748' : revealed ? '#ef4444' : '#e2e8f0') : label === 'Shot' ? '#F59E0B' : '#22E748';
            return (
              <div key={i} className="relative w-12 sm:w-16 flex flex-col items-center gap-1.5">
                {i > 0 && <span className="absolute top-[11px] right-1/2 w-full h-0.5 bg-[#1c2430]" />}
                <span className="relative z-10 h-6 flex items-center">
                  <span className={`block rounded-full border-2 ${tipDot ? 'w-6 h-6' : label === 'Shot' ? 'w-5 h-5' : 'w-3.5 h-3.5'} ${tipDot && !revealed ? 'border-dashed' : ''}`}
                        style={{ borderColor: lit || tipDot ? color : '#475569', background: lit ? color : '#0a0d12' }} />
                </span>
                <span className="text-[8px] font-black uppercase tracking-widest" style={{ color: label === 'Tap' ? '#8c96a8' : tipDot ? '#e2e8f0' : '#F59E0B' }}>{label}</span>
              </div>
            );
          })}
        </div>

        {phase === 'ready' && (
          <button
            type="button"
            onPointerDown={start}
            onKeyDown={e => { if (isPress(e)) start(); }}
            className="w-full h-14 rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#101319] text-slate-200 font-black text-sm sm:text-base sports-font uppercase tracking-[0.18em] hover:border-[#3F6CF5]/70 hover:text-white transition-all active:scale-[0.99] cursor-pointer select-none"
          >
            Get set in front
          </button>
        )}
        {(phase === 'winding' || phase === 'flying') && (
          <button
            type="button"
            onPointerDown={tip}
            onKeyDown={e => { if (isPress(e)) tip(); }}
            // The start button has just gone, so focus is put here for a
            // keyboard player, who would otherwise be left with nothing focused
            // halfway through the play.
            autoFocus
            className={`w-full h-14 rounded-xl border font-black text-sm sm:text-base sports-font uppercase tracking-[0.18em] cursor-pointer select-none transition-colors active:scale-[0.99] ${
              phase === 'flying'
                ? 'border-[#F59E0B] bg-[#F59E0B]/15 text-[#F59E0B]'
                : 'border-[rgba(255,255,255,0.14)] bg-[#101319] text-slate-300'
            }`}
          >
            Tip
          </button>
        )}
        {revealed && (
          <div className="w-full h-14 flex items-center justify-center rounded-xl border border-[rgba(255,255,255,0.08)] bg-[#0a0d12] text-center text-[11px] sm:text-xs font-black uppercase tracking-[0.16em] text-[#8c96a8]">
            {shot.typeLabel} · {jumped ? 'he hadn\'t shot yet' : Math.abs(off) < 15 ? 'right on it' : `${Math.abs(off)} ms ${off < 0 ? 'early' : 'late'}`}
          </div>
        )}
      </div>
    </Stage>
  );
}
