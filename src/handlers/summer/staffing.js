// THE SUMMER'S BILL, AND THE CLUB HE OWNS.
//
// Two beats just before the preseason cards. The first takes the season's
// fees (see chargeSummer in utils/staff). A pro is asked once how he spends
// his summers, at home or in a group he pays for, and the answer stands until
// he changes it in the store; he's asked again only when he can't pay for it.
// A coach who can still help him is offered once. A junior whose family is
// helping is asked what to spend it on. The second reports on the junior club he owns, if he owns one, and
// asks how to run it this season.
import {
  availability, chargeSummer, DRAFT_COVER, feeOf, hasStaff, isPro, itemOf, joinSummerGroup, SUMMER_GROUPS
} from '../../utils/staff';
import { clubOnOffer, clubSummer, PLANS } from '../../utils/juniorClub';
import { owns } from '../../utils/legacyBuys';
import { formatMoney, ordinal, withTeamArticle } from '../../utils/gameHelpers';

// What a choice costs, as a chip on the card the way the commercials show
// their fee, never in brackets in the label.
const costs = (name, amount) => ({ flaws: [{ name, effect: `-${formatMoney(amount)}` }] });
const listOf = (names) => (names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);
const lower = (id) => {
  const n = itemOf(id)?.name || id;
  return n === 'Your Own Foundation' ? 'your foundation' : n.toLowerCase().replace('top agency', 'your agency');
};

export function summerBill({ done, mark, marks, player, setActiveEvent, setPlayer, setScreen, TRAINED }) {
  if (done >= TRAINED || marks.bill) return true;
  mark('bill');
  const res = chargeSummer(player);
  setPlayer(p => chargeSummer(p).player);
  const p = res.player;
  const pro = isPro(p);
  if (!pro && !res.credited && !res.dropped.length) return true;

  const parts = [];
  if (res.credited) parts.push(`Your family is putting ${formatMoney(res.credited)} toward your summer.`);
  // The payroll, shown under the text as a bar split by person and coloured
  // by group, then a line each. See EventScreen.
  const GROUP = { skating_coach: 'dev', goalie_coach: 'dev', strength: 'dev', video: 'dev', nutritionist: 'health', physio: 'health', mental: 'health' };
  const RANK = { biz: 0, health: 1, dev: 2 };
  const lines = (p.staff || []).map(id => ({ label: itemOf(id)?.name || id, amount: feeOf(p, itemOf(id)), group: GROUP[id] || 'biz' }));
  if (p.cover?.kind === 'pro') lines.push({ label: 'Disability Insurance', amount: feeOf(p, itemOf('insurance')), group: 'biz' });
  lines.sort((a, b) => RANK[a.group] - RANK[b.group] || b.amount - a.amount);
  const bill = lines.length ? { lines, total: lines.reduce((n, l) => n + l.amount, 0), salary: p.contract?.salary || 0 } : null;
  if (res.dropped.length) parts.push(`You couldn't cover ${listOf(res.dropped.map(lower))}, so ${res.dropped.length === 1 ? "that's" : "they've"} gone.`);

  const bank = p.stats?.earnings || 0;
  const choices = [];
  let title = '🗓️ THE SUMMER PLAN';
  if (pro) {
    // The plan is a standing choice. He's asked once, then again only when he
    // can't pay for it. A coach is offered once, when one can still help him.
    // A summer with nothing to decide passes without an event.
    const standing = p.summerPlan;
    const plan = SUMMER_GROUPS[standing ?? 0] || SUMMER_GROUPS[0];
    // His own training centre is an elite summer every year, for nothing.
    const centre = owns(p, 'centre');
    if (centre && standing) setPlayer(q => ({ ...q, summerPlan: 0 }));
    const askPlan = !centre && (standing == null || bank < plan.cost);
    const coach = [
      { id: p.pos === 'G' ? 'goalie_coach' : 'skating_coach', stat: 'skating', until: 26 },
      { id: 'strength', stat: 'physicality', until: 28 },
      { id: 'video', stat: 'hockeyIQ', until: 30 }
    ].filter(c => (p.age || 0) < c.until && !hasStaff(p, c.id) && !(p.coachesOffered || []).includes(c.id)
      && availability(p, itemOf(c.id)).ok && bank >= feeOf(p, itemOf(c.id)) + plan.cost)
      .sort((a, b) => (p[a.stat] || 0) - (p[b.stat] || 0))[0];

    if (!askPlan && !coach && !res.dropped.length) {
      setPlayer(q => joinSummerGroup(q, centre ? 0 : standing));
      return true;
    }

    if (askPlan) {
      if (standing != null) parts.push(`You can't pay for the ${plan.label.toLowerCase()} this summer.`);
      parts.push("How do you spend your summers? It's the same every year until you change it in the store.");
      for (const g of SUMMER_GROUPS) {
        // Training at home is free, so it's there even when he's in the red.
        if (g.cost && bank < g.cost) continue;
        choices.push({
          label: g.cost ? (g.tier === 2 ? 'Join an elite summer group' : 'Join a summer training group') : 'Train at home',
          subLabel: g.effect, isRisky: false, ...(g.cost ? costs('Every summer', g.cost) : {}),
          feedback: g.tier === 2 ? 'You signed up with the best group in the country, NHL players and a strength coach who trains them.'
            : g.tier === 1 ? 'You signed up with a group of pros and a coach who pushes all of them.'
              : 'You spent the summer at home, in the gym and on the lake.',
          effect: { fanStatus: 0, ovr: 0 }, action: 'SUMMER_PLAN', actionData: { tier: g.tier, standing: true }
        });
      }
    } else if (coach) {
      const item = itemOf(coach.id);
      title = '🗓️ A COACH OF YOUR OWN';
      parts.push(`There's a ${item.name.toLowerCase()} who'd work with you, for ${formatMoney(feeOf(p, item))} a year.`);
      choices.push({
        label: `Hire the ${item.name.toLowerCase()}`, subLabel: `${item.effect}.`, isRisky: false, ...costs('Every year', feeOf(p, item)),
        feedback: `You hired a ${item.name.toLowerCase()} and spent the summer working with him.`,
        effect: { fanStatus: 0, ovr: 0 }, action: 'SUMMER_PLAN', actionData: { tier: centre ? 0 : standing, hire: coach.id, offered: coach.id }
      }, {
        label: 'Not now', subLabel: "You can hire one in the store whenever you want.", isRisky: false,
        feedback: 'You told him you were fine as you were.', effect: { fanStatus: 0, ovr: 0 },
        action: 'SUMMER_PLAN', actionData: { tier: centre ? 0 : standing, offered: coach.id }
      });
    } else {
      choices.push({
        label: 'Carry on', subLabel: centre ? 'A summer at your own training centre, as usual.' : `${plan.label} this summer, as usual.`, isRisky: false,
        feedback: 'You got on with your summer.', effect: { fanStatus: 0, ovr: 0 },
        action: 'SUMMER_PLAN', actionData: { tier: centre ? 0 : standing }
      });
    }
  } else {
    // What's already being paid comes out of the family's money first, so the
    // question is about what's left, and it isn't asked when nothing is left
    // to buy.
    if (bill) {
      const names = listOf(bill.lines.map(l => l.label.toLowerCase()));
      parts.push(`Your ${names} ${bill.lines.length === 1 ? 'takes' : 'take'} ${formatMoney(bill.total)} of it.`);
    }
    const goalie = p.pos === 'G';
    const coach = goalie ? 'goalie_coach' : 'skating_coach';
    const options = [
      { id: coach, label: `Hire a ${goalie ? 'goalie' : 'skating'} coach`, per: 'Every year', sub: goalie ? 'Your positioning grows faster until 26.' : 'Your skating grows faster until 26.', feedback: 'You hired a coach and spent the summer on the ice with him.' },
      { id: 'pre_draft', label: 'Book pre-draft training', per: 'Once', sub: 'A summer getting ready for the Combine tests.', feedback: 'You booked a summer at a combine-prep gym.' },
      { id: 'insurance', label: 'Take out draft insurance', per: 'Once', sub: 'Pays out if an injury ends your career, or costs you draft position.', feedback: 'You signed the policy. You hope you never need it.' }
    ];
    for (const o of options) {
      const cost = o.id === 'insurance' ? Math.round(DRAFT_COVER * itemOf('insurance').premium) : feeOf(p, itemOf(o.id));
      if (hasStaff(p, o.id) || !availability(p, itemOf(o.id)).ok || bank < cost) continue;
      choices.push({ label: o.label, subLabel: o.sub, isRisky: false, ...costs(o.per, cost), feedback: o.feedback, effect: { fanStatus: 0, ovr: 0 }, action: 'SUMMER_PLAN', actionData: { hire: o.id } });
    }
    const nothingToBuy = !choices.length;
    parts.push(nothingToBuy
      ? `There's nothing else worth buying this summer, so ${bill ? 'the rest' : 'it'} goes in the bank.`
      : `What do you spend ${bill ? 'the rest' : 'it'} on?`);
    choices.push({
      label: nothingToBuy ? 'Carry on' : 'Save it', subLabel: 'Keep the money for later.', isRisky: false,
      feedback: 'You put the money away for later.', effect: { fanStatus: 0, ovr: 0 },
      action: 'SUMMER_PLAN', actionData: { tier: 0 }
    });
  }

  setActiveEvent({ title, desc: parts.join(' '), bill, choices, isOffseasonEvent: true });
  setScreen('event');
  return;
}

export function ownersReport({ done, mark, marks, player, setActiveEvent, setPlayer, setScreen, TRAINED }) {
  if (done >= TRAINED || marks.club) return true;
  mark('club');
  const res = clubSummer(player);
  if (!res) return true;
  setPlayer(p => clubSummer(p)?.player || p);
  const r = res.report;
  const placed = r.finish ? `${r.name} finished ${ordinal(r.finish)} of ${r.size}` : `${r.name} finished their season`;
  const won = r.memCup ? ', won the league and then the Memorial Cup' : r.champion ? ' and won the league' : '';
  const drafted = r.drafted ? ` ${r.drafted === 1 ? 'One of your players was' : `${r.drafted} of your players were`} picked in the NHL draft.` : '';
  const money = r.pnl >= 0 ? `The season made ${formatMoney(r.pnl)}.` : `The season lost ${formatMoney(-r.pnl)}.`;
  const plan = (key) => ({
    label: PLANS[key].label, ...costs('This season', PLANS[key].cost),
    subLabel: key === 'win' ? 'A better coach and the top import picks. Stronger next season.' : 'Play the kids and keep the costs down. Better in a few years.',
    isRisky: false,
    feedback: key === 'win' ? 'You signed off on the budget. The GM went looking for a coach that week.' : 'You told the GM to play the kids and keep the costs down.',
    effect: { fanStatus: 0, ovr: 0 }, action: 'CLUB_PLAN', actionData: { plan: key }
  });
  setActiveEvent({
    title: '🏟️ YOUR CLUB',
    from: { team: player.club.team, league: player.club.league },
    desc: `${placed}${won}.${drafted} ${money} Your stake is worth about ${formatMoney(r.value)}. How do you run it this season?`,
    choices: [plan('win'), plan('build'), {
      label: 'Sell your stake', subLabel: 'Take the money and step away.', isRisky: false,
      perks: [{ name: 'Sale', effect: `+${formatMoney(r.value)}` }], flaws: [{ name: 'Fans', effect: '-10' }],
      feedback: `You sold your stake in ${r.name}.`, effect: { fanStatus: -10, ovr: 0 }, action: 'CLUB_SELL'
    }],
    isOffseasonEvent: true
  });
  setScreen('event');
  return;
}

// AN OWNER CALLS.
//
// Once, late in a career, somebody offers him a junior club: his old one if he
// can pay for it, another one if not. Saying no loses nothing, since the store
// sells them too.
export function clubOffer({ done, player, setActiveEvent, setPlayer, setScreen, TRAINED }) {
  const club = done < TRAINED && clubOnOffer(player);
  if (!club) return true;
  setPlayer(p => ({ ...p, clubOffered: true }));
  const name = withTeamArticle(club.name, club.league);
  setActiveEvent({
    title: '🏟️ A CLUB FOR SALE',
    from: { team: club.team, league: club.league },
    desc: `${club.mine
      ? `The owner of ${name} called. He's selling, and since you played there he wanted to ask you before anybody else.`
      : `The owner of ${name} is selling, and he'd like it to go to somebody who has played the game. Your agent gave him your number.`} He wants ${formatMoney(club.price)} for 51% of the club, and you have ${formatMoney(player.stats?.earnings || 0)} in the bank.`,
    choices: [{
      label: 'Buy it', subLabel: 'You keep playing. Every summer you hear how the club did and decide how to run it.', isRisky: false,
      ...costs('Price', club.price),
      feedback: `You signed the papers. You own ${name} now.`,
      effect: { fanStatus: 0, ovr: 0 }, action: 'CLUB_BUY', actionData: { team: club.team, league: club.league }
    }, {
      label: 'Say no', subLabel: 'If you change your mind, the store has clubs for sale too.', isRisky: false,
      feedback: 'You thanked him for asking and told him to find someone else.', effect: { fanStatus: 0, ovr: 0 }
    }],
    isOffseasonEvent: true
  });
  setScreen('event');
  return;
}
