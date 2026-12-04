export interface Debt {
  id: string;
  name: string;
  balanceCents: number;
  aprBasisPoints: number;
  minimumPaymentCents: number;
}

export type Strategy = "snowball" | "avalanche";

export interface DebtPayment {
  debtId: string;
  interestCents: number;
  amountCents: number;
  principalCents: number;
  endingBalanceCents: number;
}

export interface MonthPlan {
  payments: DebtPayment[];
  endingDebts: Debt[];
  totalInterestCents: number;
  totalPaidCents: number;
  principalReducedCents: number;
  defeatedDebtIds: string[];
  shortfallCents: number;
}

export interface Projection {
  feasible: boolean;
  months: number;
  totalInterestCents: number;
  totalPaidCents: number;
  schedule: MonthPlan[];
  payoffMonthByDebt: Record<string, number>;
  balanceHistoryCents: number[];
}
