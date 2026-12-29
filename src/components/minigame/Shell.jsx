// The furniture every minigame sits in, Home Ice. The ice and the buttons on
// the left, the club's panel on the right. Where there isn't the width for
// that, the panel comes first.
import { Fragment, useCallback, useContext, useEffect, useRef, useState } from 'react';
import Press from './Press';
import { Game, title } from './frame';
import { Still } from '../../utils/still';
import './minigame.css';

const says = (s) => (typeof s === 'string' ? s[0].toUpperCase() + s.slice(1) : s);

export const Arrow = ({ back }) => (
  <svg aria-hidden="true" className="hi-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" style={{ transform: back ? 'scaleX(-1)' : undefined }}>
    <path d="M7 3 L16 12 L7 21" />
  </svg>
);

// ask: the line is a question, so on a wide screen it sits right above its answers.
export function Stage({ hud, above, children, verdict, caption, ask, keys, how, who }) {
  const g = useContext(Game);
  // The last line keeps its room once the result is in, so nothing moves.
  const [kept, setKept] = useState(caption);
  if (caption && caption !== kept) setKept(caption);
  // What to do, as it was at the start. Hidden after that, it keeps its height, so nothing under it moves.
  const [opening] = useState(how || caption);
  const ice = useRef(null);
  // Once it's under way, the page moves only as far as it takes to have the ice
  // and the buttons on screen.
  useEffect(() => {
    if (g.still || !ice.current) return;
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    ice.current.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
  }, [g.still]);
  const first = g.still ? how || caption : caption;
  const line = <p className="hi-line" style={{ visibility: first ? 'visible' : 'hidden' }}>{first || kept}</p>;
  // The way in: at the foot of the panel with room, between the ice and the buttons on a phone. Never on the ice.
  const gate = (at) => g.go && (
    <div className={`hi-gate ${at}`}><button type="button" data-play onClick={g.go}>{g.still ? g.start : 'Carry On'} <Arrow /></button></div>
  );
  // On a phone what to do stands in the panel, on the rows that wait for the start.
  const before = !ask && opening && <p className="hi-before" style={{ visibility: g.still ? 'visible' : 'hidden' }}>{opening}</p>;
  return (
    <div className={`hi ${g.still ? 'wait' : ''} ${g.club.fg === '#FFFFFF' ? 'dark' : ''}`} style={{ '--club': g.club.bg, '--on': g.club.fg }}>
      <div className="hi-panel">
        <div className="hi-head">
          <div className={`hi-sides ${g.versus ? 'two' : ''}`}>
            {g.club.crest && <img src={g.club.crest} alt="" />}
            {g.club.flag && <img src={g.club.flag} alt="" className="hi-flag" />}
            {g.versus && <><span>vs.</span><img src={g.versus.crest} alt={g.versus.name} className={g.club.flag ? 'hi-flag' : ''} /></>}
          </div>
          <div>
            <h1 tabIndex={-1}>{g.title.split(' ').map((w, i) => <Fragment key={i}>{i > 0 && ' '}<span className="hi-word">{w}</span></Fragment>)}</h1>
            <p className="hi-when">{g.when}</p>
          </div>
        </div>
        <p className={`hi-story ${ask ? 'swaps' : ''}`}>{g.lead && <span className="hi-lead">{g.lead} </span>}{g.story}</p>
        {above}
        {hud && <div className="hi-hud">{hud}{before}</div>}
        {!ask && <div className="hi-beside">{line}</div>}
        {(how || keys) && <p className={`hi-keys ${how && g.still ? 'later' : ''}`}>{how || keys}</p>}
        {who && <p className="hi-who">{who.map(([l, what]) => <span key={l}><b>{l}</b>{what}</span>)}</p>}
        {gate('wide')}
      </div>
      <div className="hi-ice" ref={ice}>
        {children}
        {verdict}
        <div className={`${ask ? 'hi-ask' : 'hi-under'} ${g.go ? 'gone' : ''}`}>{line}</div>
        {gate('narrow')}
      </div>
    </div>
  );
}

/**
 * A minigame on its page. It stands still behind its way in until onStart, then
 * runs from the top. children is given what to call with the result. versus is
 * the other club, { name, crest }, where the moment has one. shape is one of SHAPES; one with hold keeps the result on screen until Carry On.
 */
export function GameFrame({ name, story, lead, when, versus, club, shape = {}, started, onStart, onComplete, children }) {
  const [end, setEnd] = useState(null);
  const done = useCallback((...result) => (shape.hold ? setEnd(result) : onComplete(...result)), [shape.hold, onComplete]);
  const g = {
    title: name, story, lead, when, versus, club, still: !started, tall: shape.tall, start: shape.start || 'Take the Ice',
    go: !started ? onStart : end ? () => onComplete(...end) : null
  };
  return (
    <Game.Provider value={g}>
      <Still.Provider value={!started}>
        <div className="home hi-frame" style={{ '--narrow': shape.narrow || 0.8, '--wide': shape.wide || 0.8, '--below': `${shape.below ?? 96}px`, '--also': shape.also || 0 }}>
          <Fragment key={String(!!started)}>{children(done)}</Fragment>
        </div>
      </Still.Provider>
    </Game.Provider>
  );
}

/** A count, as blocks you can see filling without reading the number. marks is right or wrong for each try, where every try has a block of its own. */
export function Pips({ label, filled, total, tone = 'good', marks = null }) {
  return (
    <div className="hi-row">
      <b>{label}</b>
      <span className="hi-blocks">{Array.from({ length: total }, (_, i) => <i key={i} className={marks ? (marks[i] == null ? '' : marks[i] ? 'on' : 'bad') : i < filled ? (tone === 'bad' ? 'bad' : 'on') : ''} />)}</span>
      <strong>{filled}/{total}</strong>
    </div>
  );
}

export function Clock({ msLeft, msTotal, urgentAt = 2000 }) {
  const pct = Math.max(0, Math.min(100, (msLeft / msTotal) * 100));
  return (
    <div className="hi-row">
      <b>Time</b>
      <span className="hi-bar"><i className={msLeft <= urgentAt ? 'bad' : ''} style={{ width: `${pct}%` }} /></span>
      <strong>{(Math.max(0, msLeft) / 1000).toFixed(1)}</strong>
    </div>
  );
}

export const Hud = ({ left, right }) => <>{left}{right}</>;

/** The word, in a band across the ice, once the play has run (after). */
export function Verdict({ show, won, word, detail, after = 0 }) {
  if (!show) return null;
  return (
    <div className="hi-verdict" role="status" style={{ animationDelay: `${after}ms`, background: won ? '#0A7A3D' : '#C2122B' }}>
      <b>{title(word.toLowerCase())}</b>
      {detail && <span>{says(detail)}</span>}
    </div>
  );
}

export const Callout = ({ text, y = '12%' }) => (text ? <div className="hi-call" style={{ top: `calc(var(--ih) * ${parseFloat(y) / 100})` }}>{text}</div> : null);

/** The key that presses it, on the button. Only where there's a keyboard and the room. */
export const Cap = ({ k }) => (k ? <kbd className={`hi-cap ${k.length > 1 ? 'long' : ''}`}>{k}</kbd> : null);
export function ActionButton({ children, onClick, disabled, state = 'idle', k }) {
  const t = title(children);
  if (useContext(Still)) state = 'idle';
  const left = /\bleft$/i.test(t); const right = /\bright$/i.test(t);
  // Buttons in a row all take two lines or all take one. On a phone Through
  // the Middle takes two, so Left Wall and Right Wall do too.
  const twin = typeof t === 'string' && t.match(/^(\S+) (Side|Wall)$/);
  const arrow = typeof t === 'string' && !/\bwing$/i.test(t);
  return (
    <Press onPress={onClick} disabled={disabled} className={`hi-btn ${state}`}>
      {arrow && left && <Arrow back />}<span>{twin ? <>{twin[1]} <br className={twin[2] === 'Wall' ? 'hi-narrow' : ''} />{twin[2]}</> : t}</span>{arrow && right && <Arrow />}<Cap k={k} />
    </Press>
  );
}

/** A skills event: the number that matters, big. */
export function EventHeader({ buff, readout, unit, note }) {
  return (
    <div className="hi-event">
      <strong>{readout}<small>{unit}</small></strong>
      <span>{note}{buff && ', with the captain’s buff'}</span>
    </div>
  );
}
