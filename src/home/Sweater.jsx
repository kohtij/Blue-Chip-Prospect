import { clubJersey } from '../utils/jersey';
import JerseyArt from './Jersey';

/** The back of a club's home sweater on its hanger, with a name and a number, or the front of it with a letter. A club without a real one (data/clubJerseys) has its colours, and its crest is laid over the front (LetterScreen). A national team's is a drawing of its own (data/jerseys). */
export default function Sweater({ team, league, name, number, letter, look, className = '' }) {
  const real = clubJersey(team, league, true, !letter);
  if (real) {
    const sewn = (of, width) => ({ textAnchor: 'middle', fill: of.fill, stroke: of.edge, strokeWidth: width, strokeLinejoin: 'round' });
    return (
      <svg viewBox="-17.5 -62 377 404" role="img" aria-label={letter ? `A sweater with the ${letter} on the front` : `A sweater with ${name}, number ${number}, on the back`} className={className}>
        <JerseyArt art={real.art} patch={real.patch} />
        {letter ? <text x="241" y="75" {...sewn(real.letter, 5)} style={{ fontSize: 38, fontWeight: 900, paintOrder: 'stroke' }}>{letter}</text> : (
          <>
            <text x="171" y="99" {...sewn(real.number, 6)} textLength={name.length > 11 ? 156 : undefined} lengthAdjust="spacingAndGlyphs" className="head" style={{ fontSize: 28, letterSpacing: '.02em', paintOrder: 'stroke' }}>{name}</text>
            <text x="171" y="208" {...sewn(real.number, 12)} style={{ fontSize: 112, fontWeight: 900, fontStretch: '104%', letterSpacing: '-.045em', paintOrder: 'stroke' }}>{number}</text>
          </>
        )}
      </svg>
    );
  }
  const cut = 'M152 92L112 108Q84 118 74 148L36 300L92 318L116 226V392H284V226L308 318L364 300L326 148Q316 118 288 108L248 92Q200 116 152 92Z';
  const body = look.bg, trim = look.edge, stripe = look.fg === '#FFFFFF' ? '#FFFFFF' : '#14120E';
  return (
    <svg viewBox="0 0 400 420" role="img" aria-label={letter ? `A sweater with the ${letter} on the front` : `A sweater with ${name}, number ${number}, on the back`} className={className}>
      <path d="M0 18H400V30H0Z" fill="#14120E" opacity=".4" />
      <path d="M200 78V58Q200 50 209 47Q222 42 222 29Q222 14 206 14Q191 14 191 28" fill="none" stroke="#C2CCD6" strokeWidth="7" strokeLinecap="round" />
      <path d="M128 112Q196 74 200 76Q204 74 272 112" fill="none" stroke="#C98650" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" />
      <defs><clipPath id="sweater-cut"><path d={cut} /></clipPath></defs>
      <path d={cut} fill={body} />
      <g clipPath="url(#sweater-cut)">
        <path d="M100 330H300V362H100ZM26 252L112 278L104 306L18 280ZM374 252L288 278L296 306L382 280Z" fill={stripe} />
        <path d="M100 340H300V352H100ZM23 262L109 288L106 298L20 272ZM377 262L291 288L294 298L380 272Z" fill={trim} />
        <path d="M116 226V180M284 226V180" stroke={trim} strokeWidth="3" fill="none" />
      </g>
      <path d="M152 92Q200 116 248 92L242 84Q200 106 158 84Z" fill={trim} />
      {letter ? <text x="264" y="157" textAnchor="middle" fill="#fff" stroke={trim} strokeWidth="6.5" strokeLinejoin="round" style={{ fontSize: 50, fontWeight: 900, paintOrder: 'stroke' }}>{letter}</text> : (
        <>
          <text x="200" y="158" textAnchor="middle" fill={look.fg} textLength={name.length > 11 ? 152 : undefined} lengthAdjust="spacingAndGlyphs" className="head" style={{ fontSize: 30, letterSpacing: '.02em' }}>{name}</text>
          <text x="200" y="263" textAnchor="middle" fill="#fff" stroke={trim} strokeWidth="10" strokeLinejoin="round" style={{ fontSize: 100, fontWeight: 900, fontStretch: '104%', letterSpacing: '-.045em', paintOrder: 'stroke' }}>{number}</text>
        </>
      )}
    </svg>
  );
}
