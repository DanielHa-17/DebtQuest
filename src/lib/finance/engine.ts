import type { Debt, DebtPayment, MonthPlan, Projection, Strategy } from "./types";

export function monthlyInterestCents(balanceCents: number, aprBasisPoints: number): number {
  // APR is in basis points, so rate/month = bp / 10000 / 12 = bp / 120000. Round half up to whole cents.
  return Math.round((balanceCents * aprBasisPoints) / 120000);
}

function byPriority(strategy: Strategy) {
  return (a: Debt, b: Debt): number => {
    if (strategy === "avalanche") {
      if (a.aprBasisPoints !== b.aprBasisPoints) return b.aprBasisPoints - a.aprBasisPoints;
    } else if (a.balanceCents !== b.balanceCents) {
      return a.balanceCents - b.balanceCents;
    }
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  };
}

export function simulateMonth(debts: Debt[], budgetCents: number, strategy: Strategy): MonthPlan {
  const budget = Math.max(0, Math.floor(budgetCents));
  const accrued = new Map<string, number>();
  const balances = new Map<string, number>();
  const paid = new Map<string, number>();

  for (const d of debts) {
    const start = Math.max(0, d.balanceCents);
    const interest = start > 0 ? monthlyInterestCents(start, d.aprBasisPoints) : 0;
    accrued.set(d.id, interest);
    balances.set(d.id, start + interest);
    paid.set(d.id, 0);
  }

  const active = debts.filter((d) => (balances.get(d.id) ?? 0) > 0);
  const ordered = [...active].sort((a, b) =>
    byPriority(strategy)({ ...a, balanceCents: balances.get(a.id)! }, { ...b, balanceCents: balances.get(b.id)! }),
  );

  let remaining = budget;
  let minimumsDue = 0;
  for (const d of ordered) {
    const due = Math.min(Math.max(0, d.minimumPaymentCents), balances.get(d.id)!);
    minimumsDue += due;
    const pay = Math.min(due, remaining);
    paid.set(d.id, pay);
    remaining -= pay;
  }
  const shortfallCents = Math.max(0, minimumsDue - budget);

  const targets = ordered.filter((d) => balances.get(d.id)! - paid.get(d.id)! > 0);
  for (const t of targets) {
    if (remaining <= 0) break;
    const room = balances.get(t.id)! - paid.get(t.id)!;
    const extra = Math.min(room, remaining);
    paid.set(t.id, paid.get(t.id)! + extra);
    remaining -= extra;
  }

  const payments: DebtPayment[] = [];
  const endingDebts: Debt[] = [];
  const defeatedDebtIds: string[] = [];
  let totalInterestCents = 0;
  let totalPaidCents = 0;

  for (const d of debts) {
    const interestCents = accrued.get(d.id)!;
    const amountCents = paid.get(d.id)!;
    const endingBalanceCents = balances.get(d.id)! - amountCents;
    payments.push({
      debtId: d.id,
      interestCents,
      amountCents,
      principalCents: amountCents - interestCents,
      endingBalanceCents,
    });
    endingDebts.push({ ...d, balanceCents: endingBalanceCents });
    totalInterestCents += interestCents;
    totalPaidCents += amountCents;
    if (d.balanceCents > 0 && endingBalanceCents === 0) defeatedDebtIds.push(d.id);
  }

  return {
    payments,
    endingDebts,
    totalInterestCents,
    totalPaidCents,
    principalReducedCents: totalPaidCents - totalInterestCents,
    defeatedDebtIds,
    shortfallCents,
  };
}

export function projectPayoff(
  debts: Debt[],
  budgetCents: number,
  strategy: Strategy,
  maxMonths = 600,
): Projection {
  const empty: Projection = {
    feasible: false,
    months: 0,
    totalInterestCents: 0,
    totalPaidCents: 0,
    schedule: [],
    payoffMonthByDebt: {},
    balanceHistoryCents: [],
  };
  const minimums = debts
    .filter((d) => d.balanceCents > 0)
    .reduce((sum, d) => sum + Math.max(0, d.minimumPaymentCents), 0);
  if (budgetCents < minimums) return empty;

  const schedule: MonthPlan[] = [];
  const payoffMonthByDebt: Record<string, number> = {};
  const balanceHistoryCents: number[] = [];
  let current = debts.map((d) => ({ ...d }));
  let totalInterestCents = 0;
  let totalPaidCents = 0;

  while (schedule.length < maxMonths && current.some((d) => d.balanceCents > 0)) {
    const plan = simulateMonth(current, budgetCents, strategy);
    schedule.push(plan);
    const month = schedule.length;
    for (const id of plan.defeatedDebtIds) payoffMonthByDebt[id] = month;
    totalInterestCents += plan.totalInterestCents;
    totalPaidCents += plan.totalPaidCents;
    current = plan.endingDebts;
    balanceHistoryCents.push(current.reduce((s, d) => s + d.balanceCents, 0));
  }

  return {
    feasible: true,
    months: schedule.length,
    totalInterestCents,
    totalPaidCents,
    schedule,
    payoffMonthByDebt,
    balanceHistoryCents,
  };
}

export interface StrategyComparison {
  snowball: Projection;
  avalanche: Projection;
  interestSavedCents: number;
  firstPayoffMonthDelta: number;
}

function firstDefeatMonth(p: Projection): number {
  const months = Object.values(p.payoffMonthByDebt);
  return months.length ? Math.min(...months) : 0;
}

export function compareStrategies(
  debts: Debt[],
  budgetCents: number,
  maxMonths?: number,
): StrategyComparison {
  const snowball = projectPayoff(debts, budgetCents, "snowball", maxMonths);
  const avalanche = projectPayoff(debts, budgetCents, "avalanche", maxMonths);
  const s = firstDefeatMonth(snowball);
  const a = firstDefeatMonth(avalanche);
  return {
    snowball,
    avalanche,
    interestSavedCents: snowball.totalInterestCents - avalanche.totalInterestCents,
    firstPayoffMonthDelta: s === 0 || a === 0 ? 0 : a - s,
  };
}

export function formatCents(cents: number): string {
  const negative = cents < 0;
  const abs = Math.abs(Math.round(cents));
  const dollars = Math.floor(abs / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const rem = (abs % 100).toString().padStart(2, "0");
  return `${negative ? "-" : ""}$${dollars}.${rem}`;
}
