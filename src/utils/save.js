// THE CAREER SAVE.
//
// The game writes the career to the browser after every change, and the
// creation screen offers to continue it, so a refresh, or iOS closing the tab
// in the background, doesn't lose it.
//
// The save carries a version number. When the shape of the save changes, the
// version goes up and an upgrade step is added to UPGRADES below, so a career
// started on an older version still loads.

import { upgradeOldShop } from './staff';
import { clubKey } from './clubs';
import { renameAwards } from '../data/leagueAwards';

const KEY = 'hockey_career_save';
export const SAVE_VERSION = 4;

// One step per version: UPGRADES[n] turns a version-n save into version n+1,
// taking the whole save and returning it changed.
const UPGRADES = {
  // Version 2 keeps dressing rooms and coaches by league and club together
  // (utils/clubs). Each one already knows its league, so the old bare-id keys
  // are rewritten from that. A coach with no league takes his room's; one with
  // neither is dropped, and the club builds a new one when he next plays there.
  1: (save) => {
    const p = save.state?.player;
    if (!p) return save;
    const rekey = (map, leagueOf) => {
      const out = {};
      for (const [id, v] of Object.entries(map || {})) {
        if (id.includes(':')) { out[id] = v; continue; }
        const lg = leagueOf(id, v);
        if (lg) out[clubKey(id, lg)] = v;
      }
      return out;
    };
    const rooms = p.rooms || {};
    p.rooms = rekey(rooms, (id, room) => room?.league);
    p.coaches = rekey(p.coaches, (id, coach) => coach?.league || rooms[id]?.league);
    return save;
  },
  // Version 3 replaces the old store: staff move to their new versions with
  // this season paid, and everything else is refunded. See utils/staff.
  2: (save) => {
    if (save.state?.player) save.state.player = upgradeOldShop(save.state.player);
    return save;
  },
  // Version 4 gives the awards their real names.
  3: renameAwards
};

/** Writes the career to the browser. Returns false if the browser refused. */
export function writeSave(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ version: SAVE_VERSION, savedAt: Date.now(), state }));
    return true;
  } catch {
    return false;
  }
}

/** The saved career, upgraded to the current version, or null if there isn't one it can use. */
export function readSave() {
  let save;
  try { save = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; }
  if (!save || !save.state || typeof save.version !== 'number') return null;
  // A save from a newer version of the game than this one can't be read safely.
  if (save.version > SAVE_VERSION) return null;
  try {
    while (save.version < SAVE_VERSION) {
      const step = UPGRADES[save.version];
      if (!step) return null;
      save = step(save);
      save.version += 1;
    }
  } catch {
    return null;
  }
  return save;
}

/** Forgets the saved career. */
export function clearSave() {
  try { localStorage.removeItem(KEY); } catch { /* nothing to forget */ }
}
