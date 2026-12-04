import { formatCents } from "./finance/engine";
import type { StrategyComparison } from "./finance/engine";
import type { MonthPlan } from "./finance/types";

function months(n: number): string {
  return `${n} month${n === 1 ? "" : "s"}`;
}

export function explainComparison(cmp: StrategyComparison): string[] {
  const lines: string[] = [];
  if (cmp.interestSavedCents > 0) {
    lines.push(`Avalanche saves ${formatCents(cmp.interestSavedCents)} in total interest.`);
  } else if (cmp.interestSavedCents === 0) {
    lines.push("Both strategies cost the same total interest on these debts.");
  } else {
    lines.push(
      `Snowball costs ${formatCents(-cmp.interestSavedCents)} less interest on these debts, so avalanche has no edge here.`,
    );
  }

  const d = cmp.firstPayoffMonthDelta;
  if (d < 0) lines.push(`Avalanche defeats its first boss ${months(-d)} sooner.`);
  else if (d > 0) lines.push(`Snowball defeats its first boss ${months(d)} sooner.`);
  else lines.push("Both strategies defeat their first boss in the same month.");

  lines.push(
    "Snowball can still help: clearing the smallest debt first gives you quick wins, and staying motivated matters more than the math if it keeps you paying.",
  );
  return lines;
}

export function explainMonth(plan: MonthPlan): string {
  if (plan.shortfallCents > 0) {
    return `Your budget fell ${formatCents(plan.shortfallCents)} short of the minimum payments. When minimums aren't affordable, the right move is talking to your lenders, not a bigger attack.`;
  }
  return `This month ${formatCents(plan.totalInterestCents)} went to interest and ${formatCents(plan.principalReducedCents)} cut into what you owe.`;
}

const EVENT_LINES: Record<string, Record<string, string>> = {
  carRepair: {
    chargeToCard: "Charging it keeps your cash, but the debt grows and starts costing interest.",
    useSavings: "Paying from savings keeps your debt plan on track, but your safety cushion is thinner.",
    split: "Splitting avoids new borrowing, but it slows your repayment this month.",
  },
  bonus: {
    attackDebt: "Putting it all on debt cuts interest fastest, but leaves your savings where they were.",
    buildShield: "Building savings protects you from the next surprise, but your debt keeps costing interest meanwhile.",
    split: "Splitting gets you some progress on debt and some protection, at the price of full speed on either.",
  },
  rentIncrease: {
    acknowledge: "Higher rent permanently shrinks the money you can aim at debt each month.",
  },
};

export function explainEvent(eventId: string, choiceId: string): string {
  return EVENT_LINES[eventId]?.[choiceId] ?? "Every choice trades something now for something later.";
}

export function playToPlanPitch(): string {
  return "You've learned how to defeat high-interest debt in the game. Ready to create a personalized strategy for your real financial life?";
}
