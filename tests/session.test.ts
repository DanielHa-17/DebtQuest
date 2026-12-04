import { describe, expect, it } from "vitest";
import type { Debt } from "../src/lib/finance/types";
import {
  buildReport,
  compareNow,
  endMonth,
  planRealLife,
  resolveEvent,
  setStrategy,
  startSession,
} from "../src/lib/session";
import type { Session } from "../src/lib/session";
import { hasJoined, joinWaitlist } from "../src/lib/waitlist";

function resolvePending(s: Session): Session {
  return resolveEvent(s, s.pendingEvent!.choices[0].id);
}

describe("session playthrough", () => {
  it("runs from start to report", () => {
    let s = startSession();
    expect(s.phase).toBe("battle");
    const xp0 = s.state.xp;

    s = compareNow(s);
    expect(s.state.xp).toBe(xp0 + 50);
    s = compareNow(s);
    expect(s.state.xp).toBe(xp0 + 50);

    s = endMonth(s);
    expect(s.phase).toBe("battle");
    s = endMonth(s);
    expect(s.phase).toBe("event");
    expect(s.pendingEvent?.id).toBe("carRepair");

    const fundBefore = s.state.emergencyFundCents;
    s = resolveEvent(s, "useSavings");
    expect(s.phase).toBe("battle");
    expect(s.pendingEvent).toBeNull();
    expect(s.state.emergencyFundCents).toBe(fundBefore - 30000);

    for (let i = 0; i < 30 && s.phase !== "report"; i++) {
      s = endMonth(s);
      if (s.phase === "event") s = resolvePending(s);
    }

    expect(s.phase).toBe("report");
    expect(s.state.debts.every((d) => d.balanceCents === 0)).toBe(true);
    expect(s.monthsPlayed).toBeLessThanOrEqual(20);

    const report = buildReport(s);
    expect(report.remainingDebtCents).toBe(0);
    expect(report.monthsPlayed).toBe(s.monthsPlayed);
    expect(report.defeatedDebtIds.sort()).toEqual(["credit-phantom", "interest-dragon"]);
    expect(report.achievements).toContain("freedom");
    expect(report.xp).toBeGreaterThanOrEqual(500 + 50 + 100);
    expect(report.playToPlan.length).toBeGreaterThan(0);
  });

  it("fires the bonus and rent events on schedule", () => {
    let s = startSession();
    const seen: string[] = [];
    for (let i = 0; i < 8 && s.phase !== "report"; i++) {
      s = endMonth(s);
      if (s.phase === "event") {
        seen.push(s.pendingEvent!.id);
        s = resolvePending(s);
      }
    }
    expect(seen).toEqual(["carRepair", "bonus", "rentIncrease"]);
  });

  it("refuses to end a month while an event is pending", () => {
    let s = startSession();
    s = endMonth(endMonth(s));
    expect(() => endMonth(s)).toThrow();
    expect(() => resolveEvent(startSession(), "split")).toThrow();
  });
});

describe("purity", () => {
  it("endMonth and setStrategy do not mutate their input", () => {
    const s = startSession();
    const monthBefore = s.state.month;
    const debtsBefore = JSON.parse(JSON.stringify(s.state.debts));
    const snapshot = JSON.stringify(s);

    const next = endMonth(s);
    setStrategy(s, "snowball");
    compareNow(s);

    expect(s.state.month).toBe(monthBefore);
    expect(s.state.debts).toEqual(debtsBefore);
    expect(JSON.stringify(s)).toBe(snapshot);
    expect(next).not.toBe(s);
    expect(next.state.month).toBe(monthBefore + 1);
  });

  it("setStrategy changes the strategy only", () => {
    const s = setStrategy(startSession(), "snowball");
    expect(s.state.strategy).toBe("snowball");
  });
});

describe("startSession", () => {
  it("throws on a locked character", () => {
    expect(() => startSession("entrepreneur")).toThrow();
  });
  it("throws on an unknown character", () => {
    expect(() => startSession("nobody")).toThrow();
  });
});

describe("planRealLife", () => {
  const debts: Debt[] = [
    { id: "a", name: "A", balanceCents: 500000, aprBasisPoints: 2400, minimumPaymentCents: 10000 },
    { id: "b", name: "B", balanceCents: 100000, aprBasisPoints: 600, minimumPaymentCents: 2000 },
  ];

  it("handles a feasible budget", () => {
    const plan = planRealLife({ debts, budgetCents: 40000 });
    expect(plan.feasible).toBe(true);
    expect(plan.avalanche.totalInterestCents).toBeLessThanOrEqual(plan.snowball.totalInterestCents);
    expect(plan.interestSavedCents).toBeGreaterThanOrEqual(0);
    expect(plan.lines.length).toBeGreaterThan(0);
  });

  it("flags an infeasible budget with guidance", () => {
    const hard = debts.map((d) => ({ ...d, minimumPaymentCents: 6000 }));
    const plan = planRealLife({ debts: hard, budgetCents: 1000 });
    expect(plan.feasible).toBe(false);
    expect(plan.lines.length).toBeGreaterThan(0);
    expect(plan.lines.join(" ")).toMatch(/lenders/);
  });

  it("drops zero-balance debts and clamps negatives", () => {
    const messy: Debt[] = [
      ...debts,
      { id: "z", name: "Z", balanceCents: 0, aprBasisPoints: 1000, minimumPaymentCents: 99999 },
      { id: "n", name: "N", balanceCents: -5000, aprBasisPoints: 1000, minimumPaymentCents: 99999 },
    ];
    const plan = planRealLife({ debts: messy, budgetCents: 40000 });
    expect(plan.feasible).toBe(true);
    expect(plan.snowball.payoffMonthByDebt).not.toHaveProperty("z");
    expect(plan.snowball.payoffMonthByDebt).not.toHaveProperty("n");
    expect(plan.snowball.totalPaidCents).toBe(planRealLife({ debts, budgetCents: 40000 }).snowball.totalPaidCents);
  });
});

describe("waitlist in node", () => {
  it("runs in node", () => {
    const r = joinWaitlist();
    expect(r.joined).toBe(true);
    expect(Number.isNaN(Date.parse(r.at))).toBe(false);
    expect(typeof hasJoined()).toBe("boolean");
  });
});
