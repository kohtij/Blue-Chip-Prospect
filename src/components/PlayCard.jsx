// One play on the board, drawn the way a coach draws it.
//
// The sheet and the notation come from components/rink/Ice, so a play card and
// a minigame are the same ice with the same lines on it, and a change to the
// geometry reaches both.
//
// The notation is the standard drill-book key: a solid line is a player
// skating, a solid line with cross ticks is a player carrying the puck, a
// dashed line is a pass and a wavy line is a shot. Ice.jsx holds the drawing.

import { ZoneSheet, Marker, Move, Puck, Surface, NetMouth, Goalie } from './rink/Ice';
import { titled } from '../home/words';
import { MOUTH, MOUTH_VIEW, ZONE_VIEW } from './rink/geometry';

function Rink({ diagram, tone, myLabel, view }) {
  const d = diagram || {};
  // Everywhere a body is standing: arrows stop short of these, and a puck
  // underneath one is not drawn.
  const stops = [
    ...(d.opp || []).map(o => o.at || o),
    ...(d.mates || []).map(m => m.at || m),
    ...(d.me ? [d.me] : [])
  ];
  const dim = tone === 'dim';

  return (
    <Surface view={view || ZONE_VIEW}>
      <ZoneSheet />
      {(d.opp || []).map((p, i) => <Marker key={`o${i}`} at={p.at || p} label={p.label} kind="opp" />)}
      {(d.mates || []).map((p, i) => <Marker key={`m${i}`} at={p.at || p} label={p.label} kind="mate" />)}
      {(d.moves || []).map((m, i) => <Move key={`v${i}`} move={m} tone={tone} stops={stops} />)}
      {d.me && <Marker at={d.me} label={myLabel} ring={dim ? '#8ea0b5' : tone} tired={dim ? 1 : 0} />}
      {d.puck
        && !stops.some(s => Math.hypot(d.puck[0] - s[0], d.puck[1] - s[1]) < 5)
        && !(d.moves || []).some(m => Math.hypot(d.puck[0] - m.from[0], d.puck[1] - m.from[1]) < 6) && (
        <Puck at={d.puck} />
      )}
    </Surface>
  );
}

// A goaltender's play, seen the way he sees it coming: from the shooter's
// side, with the goal mouth behind him. The same goalie figure the save games
// use, set in the stance the play asks for (down in the butterfly, standing
// tall, out to the top of the crease, stacked across the line), with the same
// notation as every other card: a wavy line is the shot, a dashed line a pass,
// a solid one somebody moving.
function SaveRink({ save, tone, wears }) {
  const s = save || {};
  const st = s.stance || {};
  const cx = 50 + (st.shift || 0) * 17;
  const ice = MOUTH.yBot;
  // Out at the top of the crease he's closer to the shooter, so he's drawn
  // bigger. Stacking the pads, he's on his side across the goal line.
  const scale = st.scale || 1;
  const figure = st.lie
    ? `translate(0 ${st.lieLift ?? -9}) rotate(${st.lie} ${cx} ${ice})`
    : scale !== 1 ? `translate(${cx} ${ice}) scale(${scale}) translate(${-cx} ${-ice})` : undefined;
  const stops = [...(s.opp || []).map(o => o.at), ...(s.mates || []).map(m => m.at)];
  return (
    <Surface view={MOUTH_VIEW}>
      <NetMouth>
        <g transform={figure}>
          <Goalie shift={st.shift || 0} down={!!st.down} wears={wears} />
        </g>
      </NetMouth>
      {/* The angle he takes away by coming out: the shooter's lines to each post. */}
      {s.angleFrom && [MOUTH.x1, MOUTH.x2].map(x => (
        <line key={x} x1={s.angleFrom[0]} y1={s.angleFrom[1]} x2={x} y2={ice}
              stroke="rgba(255,255,255,0.28)" strokeWidth="0.5" strokeDasharray="1.6 1.6" />
      ))}
      {s.held && (
        <g>
          <circle cx={s.held[0]} cy={s.held[1]} r="4.6" fill="none" stroke={tone === 'dim' ? '#8ea0b5' : '#22E748'}
                  strokeWidth="0.8" strokeDasharray="1.8 1.4" />
          <Puck at={s.held} r={1.7} />
        </g>
      )}
      {(s.opp || []).map((p, i) => <Marker key={`o${i}`} at={p.at} label={p.label} kind="opp" r={p.r || 4.1} />)}
      {(s.mates || []).map((p, i) => <Marker key={`m${i}`} at={p.at} label={p.label} kind="mate" />)}
      {(s.moves || []).map((m, i) => <Move key={`v${i}`} move={m} tone={tone === 'dim' ? 'dim' : undefined} stops={stops} />)}
      {s.puck && <Puck at={s.puck} />}
    </Surface>
  );
}

const TAGS = { tape: ['On Tape', '#C2122B'], flagged: ['Scouted', '#C2122B'], favourite: ['Room’s Play', '#1443C4'] };

/**
 * state: 'open' | 'tape' (they've watched it) | 'flagged' (the timeout found it) | 'favourite'
 * wears: the goalie's sweater (utils/kits), on a goaltender's plays
 */
export default function PlayCard({ play, state = 'open', onPick, myLabel = '', view, wears = null }) {
  // Lines are coloured by what they are (see INK in Ice.jsx). This is only the ring round you.
  const seen = state === 'tape' || state === 'flagged';
  const tone = state === 'favourite' ? '#1443C4' : seen ? 'dim' : '#0A7A3D';
  const tag = TAGS[state];
  return (
    <button type="button" data-choice onClick={() => onPick?.(play)} title={play.blurb} className="press group relative h-full w-full flex flex-col web:flex-row !p-0 items-stretch text-left">
      <span className="block shrink-0 bg-white web:w-[58%]"><span className={`block ${seen ? 'opacity-45' : ''}`}>
        {play.save
          ? <SaveRink save={play.save} tone={tone} wears={wears} />
          : <Rink diagram={play.diagram} tone={tone} myLabel={myLabel} view={view} />}
      </span></span>
      <span className="flex-1 min-w-0 flex items-center justify-center web:justify-start px-1 py-2 min-[1280px]:px-2 text-center web:text-left text-[14px] web:text-[14px] min-[1280px]:text-[15px] leading-[1.15] font-extrabold">{titled(play.name)}</span>
      {tag && <span className="absolute left-0 top-0 whitespace-nowrap px-1.5 web:px-2 py-1 text-white text-[13px] web:text-[14px] leading-[1.1] font-extrabold" style={{ background: tag[1] }}>{tag[0]}</span>}
    </button>
  );
}
