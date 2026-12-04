import type { GameState } from "./state";

export const XP_TABLE = {
  assessment: 50,
  feasiblePlan: 100,
  literacyChallenge: 25,
  coverMinimums: 50,
  monthlyReview: 30,
  handleEmergency: 100,
  affordableGoal: 100,
  compareStrategies: 50,
  completeCampaign: 500,
} as const;

export type XpAction = keyof typeof XP_TABLE;

export function xpFor(action: XpAction): number {
  return XP_TABLE[action];
}

export const RANKS: ReadonlyArray<{ name: string; minXp: number }> = [
  { name: "Financial Explorer", minXp: 0 },
  { name: "Money Navigator", minXp: 250 },
  { name: "Debt Warrior", minXp: 750 },
  { name: "Financial Guardian", minXp: 1500 },
  { name: "Debt Master", minXp: 3000 },
  { name: "Freedom Champion", minXp: 5000 },
];

export function rankFor(xp: number): string {
  let rank = RANKS[0].name;
  for (const r of RANKS) if (xp >= r.minXp) rank = r.name;
  return rank;
}

export const ACHIEVEMENT_XP = 25;

export interface Achievement {
  id: string;
  title: string;
  xp: number;
  check: (state: GameState) => boolean;
}

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: "firstStrike",
    title: "First Strike",
    xp: ACHIEVEMENT_XP,
    check: (s) =>
      s.log.some((plan) =>
        plan.payments.some((p) => {
          const debt = s.debts.find((d) => d.id === p.debtId);
          return !!debt && p.amountCents > debt.minimumPaymentCents;
        }),
      ),
  },
  {
    id: "interestSlayer",
    title: "Interest Slayer",
    xp: ACHIEVEMENT_XP,
    check: (s) => s.log.some((plan) => plan.defeatedDebtIds.length > 0),
  },
  {
    id: "unshakeable",
    title: "Unshakeable",
    xp: ACHIEVEMENT_XP,
    // Awarded by applyLifeEvent: the state has no record of how an emergency was paid for.
    check: () => false,
  },
  {
    id: "halfwayHero",
    title: "Halfway Hero",
    xp: ACHIEVEMENT_XP,
    check: (s) =>
      s.startingDebtCents > 0 &&
      s.debts.reduce((sum, d) => sum + d.balanceCents, 0) * 2 <= s.startingDebtCents,
  },
  {
    id: "freedom",
    title: "Freedom",
    xp: ACHIEVEMENT_XP,
    check: (s) => s.debts.length > 0 && s.debts.every((d) => d.balanceCents === 0),
  },
];

export function newlyEarned(state: GameState): Achievement[] {
  return ACHIEVEMENTS.filter((a) => !state.achievements.includes(a.id) && a.check(state));
}
