// What a perk or a drawback says, for an offer's columns and a choice's boxes.
import { splitPerk } from '../data/offerPerks';
import { titled } from './words';

const SIGN = /^[\p{Extended_Pictographic}\u{FE0F}\u{200D}\s]+/u;

/** As a line on an offer: [what it is, what it's worth]. */
export const perkRow = (perk) => {
  if (Array.isArray(perk)) return perk;
  const { name, effect } = splitPerk(perk);
  const clean = String(name || '').replace(SIGN, '').trim();
  return [clean.charAt(0).toUpperCase() + clean.slice(1), String(effect || '').replace(/\bfans\b/i, 'fans')];
};

/** As one of the coloured boxes on a choice. */
export const outOf = (perk, bad) => {
  const [name, effect] = perkRow(perk);
  const m = effect.match(/^([+-]?\$?[\d.,]+[KM%]?)\s*(.*)$/);
  if (!m) return { first: titled(name), l: effect || undefined, bad };
  const [, v, unit] = m;
  if (/^ovr/i.test(unit)) return { v: `${v} OVR`, l: name, bad };
  return { v, l: !unit || new RegExp(unit, 'i').test(name) ? name : `${name}, ${unit}`, bad };
};
