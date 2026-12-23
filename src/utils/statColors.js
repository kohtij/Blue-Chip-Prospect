import { EXTRA_LEAGUES } from '../data/euroLeagues';
import { TAG } from './ui';
// One colour per attribute, for the whole game.
//
// The training screen had this table inline and nothing else did, so the same
// attribute was amber on a training card and green on a shop row, and the
// colour stopped meaning anything. It lives here now and every pill that names
// an attribute reads from it.
//
// Colour means attribute. Anything that is not an attribute (fan status, a
// contract modifier, a duration) is neutral, so a coloured
// pill always tells you which of the five you are looking at.
//
// The class strings are written out in full rather than built from a hex at
// run time, because Tailwind scans this file as text: a template string would
// generate no CSS and every pill would come out unstyled.

export const STAT_PILL = {
  PHY: 'text-[#F59E0B]', POW: 'text-[#F59E0B]', AGI: 'text-[#F59E0B]',
  SKT: 'text-[#22E748]', POS: 'text-[#22E748]',
  SHT: 'text-[#60a5fa]', REF: 'text-[#60a5fa]',
  IQ: 'text-[#c084fc]', MIND: 'text-[#c084fc]',
  STM: 'text-[#06b6d4]', STA: 'text-[#06b6d4]',
  ALL: 'text-white'
};

// Just the text colour, for a label that sits on its own without a pill
// around it.
export const STAT_TEXT = {
  PHY: 'text-[#F59E0B]', POW: 'text-[#F59E0B]', AGI: 'text-[#F59E0B]',
  SKT: 'text-[#22E748]', POS: 'text-[#22E748]',
  SHT: 'text-[#3b82f6]', REF: 'text-[#3b82f6]',
  IQ: 'text-[#c084fc]', MIND: 'text-[#c084fc]',
  STM: 'text-[#06b6d4]', STA: 'text-[#06b6d4]'
};

// The whole pill, in the attribute's colour. Anything else is neutral.
export const statPillClass = (code) => `${TAG} ${STAT_PILL[code] || 'text-slate-300'}`;

// The attribute keys the player object uses, mapped to the short code a
// skater or a goalie sees. A goalie's physicality is his agility, his
// shooting is his reflexes, his skating is his positioning.
export const statCode = (key, isGoalie) => ({
  shooting: isGoalie ? 'REF' : 'SHT',
  skating: isGoalie ? 'POS' : 'SKT',
  physicality: isGoalie ? 'AGI' : 'POW',
  hockeyIQ: 'IQ',
  stamina: 'STM'
}[key] || null);

// Each level of hockey in its own colour, so a career reads at a glance: the
// junior years, the college years, the minors, Europe and the NHL are each a
// different band on the retirement screen's skyline and table, and the league
// under the crest on the dashboard is written in the same colour. Gold stays
// with the championships and green with you, so neither is used for a league.
export const LEAGUE_HUE = {
  NHL: '#60a5fa', AHL: '#fb923c', ECHL: '#f87171', SPHL: '#f87171',
  OHL: '#2dd4bf', WHL: '#2dd4bf', QMJHL: '#2dd4bf', USHL: '#2dd4bf', BCHL: '#2dd4bf',
  NCAA: '#c084fc',
  SHL: '#f472b6', LIIGA: '#f472b6', KHL: '#f472b6', SWISS: '#f472b6', DEL: '#f472b6', CZECH: '#f472b6',
  ICEHL: '#f472b6', SLOVAK: '#f472b6', J20: '#f472b6', U20: '#f472b6',
  // Every league in data/euroLeagues.js is European or Australian hockey, and
  // goes in the same band.
  ...Object.fromEntries(Object.keys(EXTRA_LEAGUES).map(id => [id, '#f472b6']))
};
export const leagueHue = (lg) => LEAGUE_HUE[lg] || '#94a3b8';
