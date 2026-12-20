// THE ROLE ON THE ROSTER.
//
// What his contract and rating make him on his club: from the top line to
// the press box.
import { leagueLevel } from '../data/teams';
import { isDefence } from './production';

// Where a player actually plays, which is not always what his contract says.
//
// The engine and the dashboard both call this, so the label on the card is the
// role being played: an 86 OVR on a bottom-six deal is used, and shown, as
// more than a checking forward.
const CONTRACT_TIERS = [
  [['Two-Way Deal', 'Two-Way Contract', 'AHL Start'], 0.50],
  [['Core', 'Sniper', 'Playmaker', 'Offensive', 'Starter'], 1.25],
  // Shutdown is a top-four tier. A shutdown defenceman is a top-four player
  // paid to defend, and the Selke and the blocked-shot model are built around
  // him playing those minutes.
  [['Middle', 'Top 4', 'Two-Way', 'Shutdown'], 0.90],
  [['Grinder', 'Depth', 'Bottom'], 0.60],
  [['Backup'], 0.40]
];

// About one line of movement, which is what a coach does in a season.
const ROLE_STEP = 0.22;

export const resolveRole = ({ contractRole = '', ovr = 50, pos = 'C', league = 'NHL',
                              coachTrust = 50, lastRoleMulti = null, sameLeague = true,
                              depth = 0, floor = 0 }) => {
  // 1. What he signed for.
  let signed = null;
  for (const [keys, multi] of CONTRACT_TIERS) {
    if (keys.some(k => contractRole.includes(k))) { signed = multi; break; }
  }
  if (signed === null) {
    signed = ovr >= 70 ? 1.30 : ovr >= 62 ? 1.00 : ovr >= 56 ? 0.65 : 0.35;
  }

  // 2. What he is worth, read against his league rather than against the NHL.
  const standing = ovr + leagueLevel(league);
  const deserved = standing >= 85 ? 1.30 : standing >= 78 ? 1.08
                 : standing >= 71 ? 0.88 : standing >= 64 ? 0.66 : 0.46;

  // 3. How far the coach moves him over a season.
  //
  // Capped, because a coach promotes a man a line at a time: he plays the deal
  // he signed, earns a promotion inside it, and argues for a better one in the
  // summer.
  //
  // Two pulls, one each way. Trust earns a promotion and it also buys
  // patience, which is what trust is for: the coach who rates him leaves him
  // up there a while longer. Demotion runs further than promotion, because a
  // coach sits a struggling man sooner than he hands a job to an unproven one.
  //
  // 4. And the men already doing the job.
  //
  // There are three lines and somebody is on the third of them: a seventy-two
  // rated centre behind an eighty-five and an eighty doesn't get the minutes
  // of a club's best centre, and no amount of coach trust creates a second
  // top-six slot. Each man ahead of him costs him most of a line, and the
  // squeeze is capped so a bad week at the bottom of a deep club doesn't bury
  // him in the press box for good.
  const blocked = Math.max(0, depth || 0);
  // A goaltender is a different case and a much harder one. There are three
  // forward lines and somebody is on the third of them, but there is one net.
  // A better goalie on the same club is not a man taking minutes off him, it
  // is a man who has his job, and the gap between a starter and the fellow
  // behind him is most of a career.
  const squeeze = pos === 'G'
    ? Math.min(0.80, blocked * 0.46)
    : Math.min(0.42, blocked * 0.17);

  const t = (coachTrust - 50) / 50;
  const wanted = (deserved - squeeze) - signed;
  const pull = wanted >= 0
    ? Math.min(0.80, Math.max(0.15, 0.45 + t * 0.35))   // trust promotes him
    : Math.min(0.80, Math.max(0.15, 0.45 - t * 0.35));  // and protects him
  const moved = wanted * pull;

  let multi = signed + Math.max(-0.30, Math.min(0.22, moved));
  // A queue in front of him caps what the contract alone can buy: a depth
  // deal does not become top-line minutes because the paperwork says so when
  // two better men are playing those minutes.
  if (blocked > 0) multi = Math.min(multi, Math.max(pos === 'G' ? 0.30 : 0.42, 1.34 - squeeze));

  // AND HIS MINUTES CANNOT HALVE OVER ONE SUMMER.
  //
  // Everything above reads this season's contract and this season's coach, so
  // nothing connected a year to the one before it: a new deal with different
  // words on it moved a man two lines in a single July. Real hockey demotes a
  // first-liner to the second line, and then to the third the year after.
  //
  // lastRoleMulti is where he actually finished last season. Inside the same
  // league he moves about a line from it at most. A league change is exempt,
  // because being sent to the AHL is a cliff and is supposed to feel like one.
  if (lastRoleMulti != null && sameLeague) {
    multi = Math.max(lastRoleMulti - ROLE_STEP, Math.min(lastRoleMulti + ROLE_STEP, multi));
  }

  // A role his club promised him when he signed, kept while he's there (see
  // utils/clubPerks). The coach can't play him below it.
  if (floor) multi = Math.max(multi, floor);

  // The name for where that lands him.
  const isDef = isDefence(pos);
  let label;
  // Boundaries set to meet the interpolated minutes. The space between anchors
  // is a slope, so a man at 0.89 is playing a shade under fifteen
  // even-strength minutes, which is a second-line shift, not third-line depth.
  if (pos === 'G') label = multi >= 0.95 ? 'Starter' : multi >= 0.6 ? 'Tandem' : 'Backup';
  else if (multi >= 1.12) label = isDef ? '1st Pair Core' : '1st Line Core';
  else if (multi >= 0.87) label = isDef ? '2nd Pair Top-Four' : '2nd Line Top-Six';
  else if (multi >= 0.68) label = isDef ? '3rd Pair Depth' : '3rd Line Depth';
  else label = isDef ? '7th D Fringe' : '4th Line Fringe';

  return { multi, label, signed, deserved };
};
