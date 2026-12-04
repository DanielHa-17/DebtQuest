// Pure input parsing / validation and result interpretation for Real Life Mode.
// Money is parsed from the typed string (never via float math) into integer cents; APR percent
// into integer basis points, as the finance engine requires.
import type { Debt, Projection } from "../lib/finance/types";
import { planRealLife } from "../lib/session";
import type { RealLifePlan } from "../lib/session";

export const MAX_DEBTS = 10;
const MAX_BALANCE_CENTS = 100_000_000_00; // $100M: anything larger is a typo
const MAX_APR_BP = 100_00; // 100% APR

export interface DebtInput {
  name: string;
  balance: string;
  apr: string;
  minimum: string;
}

export type FieldErrors = Partial<Record<keyof DebtInput, string>>;

export interface ValidationResult {
  ok: boolean;
  debts: Debt[];
  budgetCents: number;
  debtErrors: FieldErrors[];
  budgetError?: string;
  formError?: string;
}

const DECIMAL = /^\d+(\.\d{1,2})?$/;

/** "$1,234.5" → 123450. Returns null if the text is not a non-negative amount with ≤2 decimals. */
export function parseMoneyToCents(text: string): number | null {
  const cleaned = text.trim().replace(/^\$/, "").replace(/,/g, "");
  if (!DECIMAL.test(cleaned)) return null;
  const [whole, frac = ""] = cleaned.split(".");
  const cents = Number(whole) * 100 + Number(frac.padEnd(2, "0"));
  return Number.isSafeInteger(cents) ? cents : null;
}

/** "19.99" or "19.99%" → 1999 basis points. Returns null if not a non-negative percent with ≤2 decimals. */
export function parseAprToBasisPoints(text: string): number | null {
  const cleaned = text.trim().replace(/%$/, "").trim();
  if (!DECIMAL.test(cleaned)) return null;
  const [whole, frac = ""] = cleaned.split(".");
  return Number(whole) * 100 + Number(frac.padEnd(2, "0"));
}

export function validate(rows: DebtInput[], budget: string): ValidationResult {
  const debtErrors: FieldErrors[] = [];
  const debts: Debt[] = [];
  let ok = true;

  rows.forEach((row, i) => {
    const e: FieldErrors = {};
    const name = row.name.trim();
    if (!name) e.name = "Give this debt a name.";
    else if (name.length > 40) e.name = "Keep the name under 40 characters.";

    const balance = parseMoneyToCents(row.balance);
    if (balance === null) e.balance = "Enter an amount like 2500 or 2500.00.";
    else if (balance <= 0) e.balance = "Balance must be more than $0.";
    else if (balance > MAX_BALANCE_CENTS) e.balance = "That balance looks too large.";

    const apr = parseAprToBasisPoints(row.apr);
    if (apr === null) e.apr = "Enter a rate like 19.99.";
    else if (apr > MAX_APR_BP) e.apr = "APR must be 100% or less.";

    const min = parseMoneyToCents(row.minimum);
    if (min === null) e.minimum = "Enter an amount like 75.";
    else if (min <= 0) e.minimum = "Minimum payment must be more than $0.";
    else if (balance !== null && balance > 0 && min > balance) e.minimum = "Minimum can't exceed the balance.";

    if (Object.keys(e).length) ok = false;
    debtErrors.push(e);
    if (!Object.keys(e).length) {
      debts.push({ id: `debt-${i + 1}`, name, balanceCents: balance!, aprBasisPoints: apr!, minimumPaymentCents: min! });
    }
  });

  let budgetError: string | undefined;
  const budgetCents = parseMoneyToCents(budget);
  if (budgetCents === null) budgetError = "Enter your monthly repayment budget, like 400.";
  else if (budgetCents <= 0) budgetError = "Budget must be more than $0.";
  if (budgetError) ok = false;

  let formError: string | undefined;
  if (rows.length === 0) {
    formError = "Add at least one debt.";
    ok = false;
  } else if (rows.length > MAX_DEBTS) {
    formError = `Up to ${MAX_DEBTS} debts are supported.`;
    ok = false;
  }

  return { ok, debts, budgetCents: budgetCents ?? 0, debtErrors, budgetError, formError };
}

export interface StrategyOutcome {
  /** True only if the engine's projection actually reaches a $0 balance. */
  paidOff: boolean;
  months: number;
  totalInterestCents: number;
  totalPaidCents: number;
}

export interface RealLifeResult {
  /** Budget covers all minimums (engine's own feasibility check). */
  coversMinimums: boolean;
  /** Both strategies reach $0 within the engine's projection horizon. */
  bothPayOff: boolean;
  snowball: StrategyOutcome;
  avalanche: StrategyOutcome;
  interestSavedCents: number;
  monthsDifference: number; // snowball.months - avalanche.months
  minimumsTotalCents: number;
  naviLines: string[];
  plan: RealLifePlan;
}

function outcome(p: Projection): StrategyOutcome {
  const last = p.balanceHistoryCents[p.balanceHistoryCents.length - 1];
  return {
    paidOff: p.feasible && p.months > 0 && last === 0,
    months: p.months,
    totalInterestCents: p.totalInterestCents,
    totalPaidCents: p.totalPaidCents,
  };
}

export function runPlan(debts: Debt[], budgetCents: number): RealLifeResult {
  const plan = planRealLife({ debts, budgetCents });
  const snowball = outcome(plan.snowball);
  const avalanche = outcome(plan.avalanche);
  const bothPayOff = plan.feasible && snowball.paidOff && avalanche.paidOff;
  return {
    coversMinimums: plan.feasible,
    bothPayOff,
    snowball,
    avalanche,
    interestSavedCents: bothPayOff ? plan.interestSavedCents : 0,
    monthsDifference: bothPayOff ? snowball.months - avalanche.months : 0,
    minimumsTotalCents: debts.reduce((s, d) => s + d.minimumPaymentCents, 0),
    // Navi's comparison lines assume both projections finished; otherwise they would compare truncated totals.
    naviLines: plan.feasible && !bothPayOff ? [] : plan.lines,
    plan,
  };
}
