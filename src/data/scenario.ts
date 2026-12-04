import type { Debt } from "../lib/finance/types";
import type { GameState } from "../lib/game/state";

export interface Character {
  id: string;
  name: string;
  locked: boolean;
  incomeCents: number | null;
  totalDebtCents: number;
}

export const GRADUATE_DEBTS: Debt[] = [
  { id: "interest-dragon", name: "Interest Dragon", balanceCents: 300000, aprBasisPoints: 2400, minimumPaymentCents: 9000 },
  { id: "credit-phantom", name: "Credit Phantom", balanceCents: 100000, aprBasisPoints: 1800, minimumPaymentCents: 3000 },
];

export const GRADUATE = {
  id: "graduate",
  name: "Graduate",
  locked: false,
  incomeCents: 300000,
  essentialExpensesCents: 270000,
  emergencyFundCents: 50000,
  debts: GRADUATE_DEBTS,
};

export const CHARACTERS: Character[] = [
  { id: "graduate", name: "Graduate", locked: false, incomeCents: 300000, totalDebtCents: 400000 },
  { id: "young-professional", name: "Young Professional", locked: true, incomeCents: 450000, totalDebtCents: 1200000 },
  { id: "family-provider", name: "Family Provider", locked: true, incomeCents: 600000, totalDebtCents: 2500000 },
  { id: "entrepreneur", name: "Entrepreneur", locked: true, incomeCents: null, totalDebtCents: 1800000 },
];

export function initialGameState(): GameState {
  const debts = GRADUATE.debts.map((d) => ({ ...d }));
  return {
    month: 0,
    incomeCents: GRADUATE.incomeCents,
    essentialExpensesCents: GRADUATE.essentialExpensesCents,
    emergencyFundCents: GRADUATE.emergencyFundCents,
    debts,
    startingDebtCents: debts.reduce((s, d) => s + d.balanceCents, 0),
    xp: 0,
    achievements: [],
    strategy: "avalanche",
    log: [],
    pendingBudgetBonusCents: 0,
  };
}
