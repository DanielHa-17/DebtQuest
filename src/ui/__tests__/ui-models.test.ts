import { describe, expect, it } from "vitest";
import { endMonth, resolveEvent, startSession } from "../../lib/session";
import type { Session } from "../../lib/session";
import { parseAprToBasisPoints, parseMoneyToCents, runPlan, validate } from "../real-life-model";
import { reportView } from "../report-model";

function playToEnd(): Session {
  let s = startSession();
  for (let i = 0; i < 100 && s.phase !== "report"; i++) {
    s = s.phase === "event" ? resolveEvent(s, s.pendingEvent!.choices[0].id) : endMonth(s);
  }
  return s;
}

describe("parseMoneyToCents", () => {
  it("parses dollars into integer cents without float error", () => {
    expect(parseMoneyToCents("2500")).toBe(250000);
    expect(parseMoneyToCents("$1,234.5")).toBe(123450);
    expect(parseMoneyToCents("0.29")).toBe(29);
    expect(parseMoneyToCents(" 19.99 ")).toBe(1999);
  });
  it("rejects malformed or negative input", () => {
    for (const bad of ["", "-5", "1.234", "abc", "1e3", "12.", ".5", "1,2,3x"]) {
      expect(parseMoneyToCents(bad)).toBeNull();
    }
  });
});

describe("parseAprToBasisPoints", () => {
  it("converts percent to basis points", () => {
    expect(parseAprToBasisPoints("19.99")).toBe(1999);
    expect(parseAprToBasisPoints("24%")).toBe(2400);
    expect(parseAprToBasisPoints("0")).toBe(0);
    expect(parseAprToBasisPoints("7.5")).toBe(750);
  });
  it("rejects malformed input", () => {
    expect(parseAprToBasisPoints("-1")).toBeNull();
    expect(parseAprToBasisPoints("abc")).toBeNull();
  });
});

describe("validate", () => {
  const good = { name: "Card", balance: "3000", apr: "24", minimum: "90" };

  it("accepts valid rows and converts units", () => {
    const v = validate([good], "300");
    expect(v.ok).toBe(true);
    expect(v.budgetCents).toBe(30000);
    expect(v.debts[0]).toMatchObject({ balanceCents: 300000, aprBasisPoints: 2400, minimumPaymentCents: 9000 });
  });

  it("flags every invalid field", () => {
    const v = validate([{ name: " ", balance: "0", apr: "150", minimum: "abc" }], "");
    expect(v.ok).toBe(false);
    expect(Object.keys(v.debtErrors[0]).sort()).toEqual(["apr", "balance", "minimum", "name"]);
    expect(v.budgetError).toBeTruthy();
  });

  it("rejects a minimum larger than the balance and an empty list", () => {
    expect(validate([{ ...good, minimum: "5000" }], "300").debtErrors[0].minimum).toBeTruthy();
    expect(validate([], "300").formError).toBeTruthy();
  });
});

describe("runPlan", () => {
  const debts = validate(
    [
      { name: "Interest Dragon", balance: "3000", apr: "24", minimum: "90" },
      { name: "Credit Phantom", balance: "1000", apr: "18", minimum: "30" },
    ],
    "300",
  ).debts;

  it("returns real engine projections when the budget is sufficient", () => {
    const r = runPlan(debts, 30000);
    expect(r.coversMinimums).toBe(true);
    expect(r.bothPayOff).toBe(true);
    expect(r.avalanche.months).toBeGreaterThan(0);
    expect(r.interestSavedCents).toBe(r.snowball.totalInterestCents - r.avalanche.totalInterestCents);
    expect(r.naviLines.length).toBeGreaterThan(0);
  });

  it("reports an insufficient budget without fabricated outcomes", () => {
    const r = runPlan(debts, 10000);
    expect(r.coversMinimums).toBe(false);
    expect(r.bothPayOff).toBe(false);
    expect(r.snowball.paidOff).toBe(false);
    expect(r.avalanche.paidOff).toBe(false);
    expect(r.naviLines[0]).toMatch(/short of the minimum/);
  });

  it("does not claim payoff when interest outpaces a budget that only covers minimums", () => {
    // $10,000 at 30% APR accrues $250/mo; a $100 minimum and $100 budget never pays it off.
    const big = validate([{ name: "Loan", balance: "10000", apr: "30", minimum: "100" }], "100").debts;
    const r = runPlan(big, 10000);
    expect(r.coversMinimums).toBe(true);
    expect(r.bothPayOff).toBe(false);
    expect(r.avalanche.paidOff).toBe(false);
    expect(r.naviLines).toEqual([]);
  });
});

describe("reportView", () => {
  it("shows Journey Progress while debt remains", () => {
    const s = endMonth(startSession());
    const v = reportView(s);
    expect(v.victory).toBe(false);
    expect(v.heading).toBe("Journey Progress");
    expect(v.remainingDebtCents).toBeGreaterThan(0);
    expect(v.monthsCompleted).toBe(1);
    expect(v.startingDebtCents).toBe(400000);
  });

  it("shows Journey Progress for a fresh session with no months played", () => {
    const v = reportView(startSession());
    expect(v.victory).toBe(false);
    expect(v.netEliminatedCents).toBe(0);
  });

  it("shows Freedom Achieved only when every debt is cleared", () => {
    const s = playToEnd();
    expect(s.phase).toBe("report");
    const v = reportView(s);
    expect(v.victory).toBe(true);
    expect(v.heading).toBe("Freedom Achieved");
    expect(v.remainingDebtCents).toBe(0);
    expect(v.defeatedDebtNames.sort()).toEqual(["Credit Phantom", "Interest Dragon"]);
    expect(v.achievementTitles).toContain("Freedom");
  });
});

describe("adaptMountBattle", () => {
  it("forwards onReport to host.finish and destroys on cleanup", async () => {
    const { adaptMountBattle } = await import("../navigation");
    let onReport: ((s: Session) => void) | undefined;
    let destroyed = 0;
    let container: unknown;
    const mount = adaptMountBattle((c, opts) => {
      container = c;
      onReport = opts.onReport;
      return { destroy: () => destroyed++ };
    });
    const finished: Session[] = [];
    const overlay = {} as HTMLElement;
    const s = startSession();
    const cleanup = mount(
      { app: {} as HTMLElement, canvas: {} as HTMLCanvasElement, overlay },
      { session: s, update: () => {}, finish: (x) => finished.push(x), exit: () => {} },
      new AbortController().signal,
    );
    expect(container).toBe(overlay);
    onReport!(s);
    expect(finished).toEqual([s]);
    (cleanup as () => void)();
    expect(destroyed).toBe(1);
  });
});
