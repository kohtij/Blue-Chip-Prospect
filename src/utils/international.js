// Which room a nation plays in.
//
// A player's division is only ever written onto him when his nation is
// promoted or relegated, so for every career before that happens it is simply
// undefined. Resolved here, from the nationality table, so every caller and
// every existing career gets the same answer.
//
// The tournament itself is played game by game in intlRun.

// The World Juniors have their own divisions, kept on natDivU20; the Worlds
// and the Olympics read the senior one.
export function resolveNatDivision(player, safeNationalities, context = null) {
  if (context === 'wjc') {
    if (player?.natDivU20) return player.natDivU20;
  } else if (player?.natDiv) return player.natDiv;
  const nat = (safeNationalities || []).find(n => n.id === player?.nat);
  return nat?.division || 'Top Division';
}
