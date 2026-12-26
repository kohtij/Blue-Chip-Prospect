import { EXTRA_LEAGUES } from '../data/euroLeagues';
// Each level of hockey in its own colour, so a career reads at a glance: the
// junior years, the college years, the minors, Europe and the NHL are each a
// different band on the retirement screen's skyline and table, and the league
// under the crest on the dashboard is written in the same colour. Gold stays
// with the championships and green with you, so neither is used for a league.
export const LEAGUE_HUE = {
  NHL: '#2456A6', AHL: '#A65410', ECHL: '#5A6673', SPHL: '#5A6673',
  OHL: '#0F7466', WHL: '#0F7466', QMJHL: '#0F7466', USHL: '#0F7466', BCHL: '#0F7466',
  NCAA: '#6B4BA3',
  SHL: '#A83A72', LIIGA: '#A83A72', KHL: '#A83A72', SWISS: '#A83A72', DEL: '#A83A72', CZECH: '#A83A72',
  ICEHL: '#A83A72', SLOVAK: '#A83A72', J20: '#A83A72', U20: '#A83A72',
  // Every league in data/euroLeagues.js is European or Australian hockey, and
  // goes in the same band.
  ...Object.fromEntries(Object.keys(EXTRA_LEAGUES).map(id => [id, '#A83A72']))
};
export const leagueHue = (lg) => LEAGUE_HUE[lg] || '#5A6673';
