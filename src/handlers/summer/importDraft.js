// THE CHL IMPORT DRAFT.
//
// For players developed outside North America, at sixteen or seventeen.
import { chlLeagues, getOpponentPool, nordicJuniorLeagues } from '../../data/teams';
import { getFullTeamName } from '../../utils/appHelpers';
import { rollOfferPerks } from '../../data/offerPerks';
import { withTeamArticle } from '../../utils/gameHelpers';

// The CHL Import Draft is, by rule, for players developed outside North
// America. A Canadian or American teenager playing a season in Sweden is not
// an import: he comes back through the ordinary CHL route, not this one.
export function chlImportDraft({
  enterStage, player, safeEuroLeagues, setActiveEvent, setPlayer, setScreen,
  SUMMER_DONE
}) {
  const isImportEligible = !['CAN', 'USA'].includes(player.nat);

  // Where he went in the import draft. It's three rounds (since 2025), one
  // pick a club a round, so about 180 picks; a better prospect goes earlier.
  // A sixteen-year-old can only be taken in the first round (since 2026).
  const importPickNo = () => Math.max(1, Math.min((player.age || 17) <= 16 ? 60 : 180, Math.round((84 - (player.ovr || 60)) * 4.5 + Math.random() * 36)));
  const ordinal = (n) => {
    const tail = n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th');
    return `${n}${tail}`;
  };

  // THE CHL IMPORT DRAFT.
  //
  // One event for a European in a men's league and a seventeen-year-old in
  // J20 or U20 alike, drawn the way the college recruitment is: the club
  // that picked him as a card with what it offers and what it costs, and
  // staying home as the other choice.
  const importDraftEvent = () => {
    const lg = chlLeagues[Math.floor(Math.random() * chlLeagues.length)];
    let pool = getOpponentPool(lg) || [];
    if (pool.length === 0) return null;
    const team = pool[Math.floor(Math.random() * pool.length)];
    const fullName = getFullTeamName(team.id, lg);
    const pick = importPickNo();
    const { perks, flaws } = rollOfferPerks(lg, { maxPerks: 2, maxFlaws: 2, pos: player.pos });
    const tot = [...perks, ...flaws].reduce((acc, x) => ({
      ovr: acc.ovr + (x.ovr || 0), fans: acc.fans + (x.fanStatus || 0), money: acc.money + (x.money || 0)
    }), { ovr: 0, fans: 0, money: 0 });
    return {
      title: '🇨🇦 THE CHL IMPORT DRAFT',
      desc: `${withTeamArticle(fullName, lg, true)} took you ${ordinal(pick)} overall in the CHL Import Draft. They want you to leave Europe and play major junior in North America, on the smaller ice you'd play on as a pro.`,
      choices: [
        {
          label: `Sign with ${withTeamArticle(fullName, lg)}`,
          subLabel: 'Move to North America for a full junior season on the smaller ice.',
          perks, flaws,
          isRisky: false,
          feedback: `You signed with ${withTeamArticle(fullName, lg)}. The smaller ice takes some getting used to, and NHL scouts are watching closely.`,
          effect: { fanStatus: tot.fans + 10, ovr: Math.max(0, tot.ovr + 1), money: tot.money },
          action: 'ACCEPT_IMPORT_DRAFT',
          actionData: { teamObj: team, league: lg, importPick: pick }
        },
        {
          label: 'Stay in Europe',
          subLabel: `Keep developing at home. ${team.name} keep your CHL rights in case you change your mind.`,
          isRisky: false,
          feedback: `You stayed in Europe. ${withTeamArticle(fullName, lg)} keep your CHL rights in case you change your mind.`,
          effect: { fanStatus: 5, ovr: 1, money: 0 },
          action: 'DECLINE_IMPORT_DRAFT',
          actionData: { teamObj: team, league: lg }
        }
      ],
      isOffseasonEvent: true
    };
  };

  if (isImportEligible && !player.storylines?.importDraft && !player.chlRights && (player.age === 16 || player.age === 17) && safeEuroLeagues.includes(player.league) && Math.random() > 0.4) {
      const ev = importDraftEvent();
      if (ev) {
        setPlayer(p => ({ ...p, storylines: { ...(p.storylines || {}), importDraft: 1 } }));
        setActiveEvent(ev);
        enterStage(SUMMER_DONE);
        setScreen('event');
        return;
      }
  }
  return { importDraftEvent, isImportEligible };
}

// A seventeen-year-old European the CHL wants is playing junior at home, in
// J20 or U20, not in a men's professional league, so this has to look in
// both places or the import draft never reaches the players it is for.
export function importDraftAtHome({
  currentLeague, enterStage, importDraftEvent, isImportEligible, player,
  safeEuroLeagues, setActiveEvent, setPlayer, setScreen, SUMMER_DONE
}) {
  const importHome = safeEuroLeagues.includes(currentLeague)
    || nordicJuniorLeagues.includes(currentLeague);
  if (player.age === 17 && importHome && isImportEligible && !player.storylines?.importDraft
      && !player.chlRights && Math.random() > 0.4) {
       const ev = importDraftEvent();
       if (ev) {
         setPlayer(p => ({ ...p, storylines: { ...(p.storylines || {}), importDraft: 1 } }));
         setActiveEvent(ev);
         enterStage(SUMMER_DONE);
         setScreen('event');
         return;
       }
  }
  return true;
}
