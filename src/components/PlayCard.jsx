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

/**
 * state: 'open' | 'tape' | 'flagged' | 'picked' | 'burned' | 'favourite'
 * wears: the goalie's sweater (utils/kits), on a goaltender's plays
 */
export default function PlayCard({ play, state = 'open', disabled, onPick, myLabel = '', view, wears = null }) {
  // Lines are coloured by what they are (see INK in Ice.jsx). This is only the
  // ring round you and anything that reflects the card's state.
  const tone =
    state === 'favourite' ? '#38bdf8'
      : state === 'burned' ? '#ef4444'
        : state === 'picked' ? '#3F6CF5'
          : state === 'flagged' ? '#F59E0B'
            : state === 'tape' ? 'dim'
              : '#22E748';

  const frame =
    state === 'favourite' ? 'border-[#38bdf8]/70 bg-[#38bdf8]/[0.07] shadow-[0_0_12px_rgba(56,189,248,0.18)]'
      : state === 'burned' ? 'border-[#ef4444] bg-[#ef4444]/[0.08]'
        : state === 'picked' ? 'border-[#3F6CF5] bg-[#3F6CF5]/[0.08] shadow-[0_0_14px_rgba(63,108,245,0.25)]'
          : state === 'flagged' ? 'border-[#F59E0B]/60 bg-[#F59E0B]/[0.05]'
            : state === 'tape' ? 'border-[rgba(255,255,255,0.10)] bg-[#0a0d12] opacity-80'
              : 'border-[rgba(255,255,255,0.10)] bg-[#0a0d12]';

  const Tag = disabled ? 'div' : 'button';

  // The line under the name, if the card has one.
  const tag =
    state === 'tape' ? { text: 'On tape', cls: 'text-[#8c96a8]' }
      : state === 'flagged' ? { text: 'In their pre-scout', cls: 'text-[#F59E0B]' }
        : state === 'favourite' ? { text: 'The room’s play', cls: 'text-[#38bdf8]' }
          : state === 'burned' ? { text: 'Scouted', cls: 'text-[#ef4444]' }
            : null;

  // EVERY CARD THE SAME SHAPE.
  //
  // A card is a button, and a button centres what's in it. In a grid row
  // stretched to its tallest card, that would move the rink down on any card
  // whose name fit on one line and had no tag under it. So the content starts
  // at the top, the name always has room for two lines, and the tag line is
  // always there, empty or not.
  return (
    <Tag
      {...(disabled ? {} : { type: 'button', onClick: () => onPick?.(play) })}
      title={play.blurb}
      className={`group h-full w-full flex flex-col justify-start items-stretch rounded-xl border p-1.5 sm:p-2 text-left transition-all ${frame} ${
        disabled ? '' : 'cursor-pointer hover:border-[#3F6CF5]/70 hover:scale-[1.03] active:scale-[0.99]'
      }`}
    >
      <div className="rounded-lg overflow-hidden shrink-0">
        {play.save
          ? <SaveRink save={play.save} tone={tone} wears={wears} />
          : <Rink diagram={play.diagram} tone={tone} myLabel={myLabel} view={view} />}
      </div>
      <div className="mt-1.5 px-0.5 pb-0.5">
        <p className="text-[8px] sm:text-[9px] font-black uppercase tracking-widest text-slate-300 leading-tight break-words min-h-[3.75em] sm:min-h-[2.5em]">
          {play.name}
        </p>
        <p className={`text-[7px] sm:text-[8px] font-black uppercase tracking-widest leading-none mt-1 min-h-[1em] ${tag ? tag.cls : ''}`}
           aria-hidden={tag ? undefined : true}>
          {tag ? tag.text : ' '}
        </p>
      </div>
    </Tag>
  );
}
