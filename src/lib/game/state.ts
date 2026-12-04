import { simulateMonth } from "../finance/engine";
import type { Debt, MonthPlan, Strategy } from "../finance/types";
import { newlyEarned, xpFor } from "./progression";

export interface GameState {
  month: number;
  incomeCents: number;
  essentialExpensesCents: number;
  emergencyFundCents: number;
  debts: Debt[];
  startingDebtCents: number;
  xp: number;
  achievements: string[];
  strategy: Strategy;
  log: MonthPlan[];
  pendingBudgetBonusCents: number;
}

export function budgetFor(state: GameState): number {
  return Math.max(
    0,
    state.incomeCents - state.essentialExpensesCents + state.pendingBudgetBonusCents,
  );
}

export function advanceMonth(state: GameState): GameState {
  const plan = simulateMonth(state.debts, budgetFor(state), state.strategy);
  let xp = state.xp + xpFor("monthlyReview");
  if (plan.shortfallCents === 0) xp += xpFor("coverMinimums");

  const next: GameState = {
    ...state,
    month: state.month + 1,
    debts: plan.endingDebts,
    log: [...state.log, plan],
    xp,
    pendingBudgetBonusCents: 0,
  };
  const earned = newlyEarned(next);
  return {
    ...next,
    xp: next.xp + earned.reduce((s, a) => s + a.xp, 0),
    achievements: [...next.achievements, ...earned.map((a) => a.id)],
  };
}
