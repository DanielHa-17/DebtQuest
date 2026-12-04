import { describe, expect, it } from "vitest";
import { compareStrategies, formatCents, projectPayoff, simulateMonth } from "../src/lib/finance/engine";
import type { Debt } from "../src/lib/finance/types";
import { ACHIEVEMENTS, rankFor, xpFor } from "../src/lib/game/progression";
import { advanceMonth, budgetFor } from "../src/lib/game/state";
import { applyLifeEvent } from "../src/lib/game/events";
import { explainComparison, explainMonth, explainEvent, playToPlanPitch } from "../src/lib/navi";
import { CHARACTERS, initialGameState } from "../src/data/scenario";

const A: Debt = { id: "interest-dragon", name: "A", balanceCents: 300000, aprBasisPoints: 2400, minimumPaymentCents: 9000 };
const B: Debt = { id: "credit-phantom", name: "B", balanceCents: 100000, aprBasisPoints: 1800, minimumPaymentCents: 3000 };
const pay = (plan: ReturnType<typeof simulateMonth>, id: string) => plan.payments.find((p) => p.debtId === id)!;

describe("interest", () => {
  it("accrues month 1 interest", () => {
    const plan = simulateMonth([A, B], 30000, "avalanche");
    expect(pay(plan, A.id).interestCents).toBe(6000);
    expect(pay(plan, B.id).interestCents).toBe(1500);
  });
  it("matches boss example", () => {
    const debts: Debt[] = [
      { id: "a", name: "a", balanceCents: 500000, aprBasisPoints: 2999, minimumPaymentCents: 10000 },
      { id: "b", name: "b", balanceCents: 300000, aprBasisPoints: 2299, minimumPaymentCents: 10000 },
      { id: "c", name: "c", balanceCents: 150000, aprBasisPoints: 1999, minimumPaymentCents: 10000 },
    ];
    const plan = simulateMonth(debts, 100000, "avalanche");
    expect(plan.payments.map((p) => p.interestCents)).toEqual([12496, 5748, 2499]);
  });
});

describe("simulateMonth", () => {
  it("avalanche fixture", () => {
    const plan = simulateMonth([A, B], 30000, "avalanche");
    expect(pay(plan, A.id)).toMatchObject({ amountCents: 27000, endingBalanceCents: 279000 });
    expect(pay(plan, B.id)).toMatchObject({ amountCents: 3000, endingBalanceCents: 98500 });
    expect(plan.endingDebts.reduce((s, d) => s + d.balanceCents, 0)).toBe(377500);
    expect(plan.principalReducedCents).toBe(22500);
    expect(plan.totalInterestCents).toBe(7500);
  });
  it("snowball fixture", () => {
    const plan = simulateMonth([A, B], 30000, "snowball");
    expect(pay(plan, A.id)).toMatchObject({ amountCents: 9000, endingBalanceCents: 297000 });
    expect(pay(plan, B.id)).toMatchObject({ amountCents: 21000, endingBalanceCents: 80500 });
    expect(plan.endingDebts.reduce((s, d) => s + d.balanceCents, 0)).toBe(377500);
    expect(plan.principalReducedCents).toBe(22500);
    expect(plan.totalInterestCents).toBe(7500);
  });
  it("caps payment at balance and cascades overflow", () => {
    const small: Debt = { id: "small", name: "s", balanceCents: 5000, aprBasisPoints: 0, minimumPaymentCents: 2000 };
    const big: Debt = { id: "big", name: "b", balanceCents: 100000, aprBasisPoints: 1200, minimumPaymentCents: 2000 };
    const plan = simulateMonth([small, big], 20000, "snowball");
    expect(pay(plan, "small")).toMatchObject({ amountCents: 5000, endingBalanceCents: 0 });
    expect(pay(plan, "big").amountCents).toBe(15000);
    expect(plan.defeatedDebtIds).toEqual(["small"]);
    expect(plan.shortfallCents).toBe(0);
  });
  it("ignores zero-balance debts", () => {
    const zero: Debt = { ...B, id: "zero", balanceCents: 0 };
    const plan = simulateMonth([A, zero], 30000, "avalanche");
    expect(pay(plan, "zero")).toMatchObject({ interestCents: 0, amountCents: 0, endingBalanceCents: 0 });
    expect(plan.defeatedDebtIds).toEqual([]);
  });
  it("reports shortfall and pays minimums in priority order", () => {
    const plan = simulateMonth([A, B], 10000, "avalanche");
    expect(plan.shortfallCents).toBe(2000);
    expect(pay(plan, A.id).amountCents).toBe(9000);
    expect(pay(plan, B.id).amountCents).toBe(1000);
  });
  it("breaks ties by id", () => {
    const x: Debt = { id: "x", name: "x", balanceCents: 10000, aprBasisPoints: 1200, minimumPaymentCents: 1000 };
    const y: Debt = { ...x, id: "y" };
    const plan = simulateMonth([y, x], 5000, "avalanche");
    expect(pay(plan, "x").amountCents).toBe(4000);
    expect(pay(plan, "y").amountCents).toBe(1000);
  });
});

describe("projectPayoff", () => {
  it("is infeasible below minimums without looping", () => {
    const p = projectPayoff([A, B], 10000, "avalanche");
    expect(p.feasible).toBe(false);
    expect(p.schedule).toEqual([]);
  });
  it("respects maxMonths", () => {
    const p = projectPayoff([A, B], 12000, "avalanche", 5);
    expect(p.months).toBeLessThanOrEqual(5);
  });
  it("terminates on the Graduate scenario and avalanche is not worse", () => {
    const cmp = compareStrategies([A, B], 30000);
    expect(cmp.avalanche.feasible).toBe(true);
    expect(cmp.avalanche.balanceHistoryCents.at(-1)).toBe(0);
    expect(Object.keys(cmp.avalanche.payoffMonthByDebt).sort()).toEqual([A.id, B.id].sort());
    expect(cmp.avalanche.totalInterestCents).toBeLessThanOrEqual(cmp.snowball.totalInterestCents);
    expect(cmp.interestSavedCents).toBeGreaterThanOrEqual(0);
  });
});

describe("formatCents", () => {
  it("formats", () => {
    expect(formatCents(123456)).toBe("$1,234.56");
    expect(formatCents(-1200)).toBe("-$12.00");
    expect(formatCents(5)).toBe("$0.05");
  });
});

describe("progression", () => {
  it("rank boundaries", () => {
    expect(rankFor(0)).toBe("Financial Explorer");
    expect(rankFor(249)).toBe("Financial Explorer");
    expect(rankFor(250)).toBe("Money Navigator");
    expect(rankFor(750)).toBe("Debt Warrior");
    expect(rankFor(1500)).toBe("Financial Guardian");
    expect(rankFor(3000)).toBe("Debt Master");
    expect(rankFor(5000)).toBe("Freedom Champion");
    expect(xpFor("completeCampaign")).toBe(500);
  });
  it("halfwayHero checks balance against starting debt", () => {
    const s = initialGameState();
    const hero = ACHIEVEMENTS.find((a) => a.id === "halfwayHero")!;
    expect(hero.check(s)).toBe(false);
    expect(hero.check({ ...s, debts: s.debts.map((d) => ({ ...d, balanceCents: 100000 })) })).toBe(true);
  });
});

describe("game state", () => {
  it("advances a month purely and awards XP", () => {
    const s = initialGameState();
    const snapshot = JSON.parse(JSON.stringify(s));
    expect(budgetFor(s)).toBe(30000);
    const next = advanceMonth(s);
    expect(s).toEqual(snapshot);
    expect(next.month).toBe(1);
    expect(next.log).toHaveLength(1);
    expect(next.achievements).toContain("firstStrike");
    expect(next.xp).toBe(30 + 50 + 25);
  });
  it("floors budget at zero", () => {
    expect(budgetFor({ ...initialGameState(), pendingBudgetBonusCents: -99999999 })).toBe(0);
  });
});

describe("life events", () => {
  it("carRepair choices", () => {
    const s = initialGameState();
    const card = applyLifeEvent(s, "carRepair", "chargeToCard");
    expect(card.emergencyFundCents).toBe(50000);
    expect(card.debts.find((d) => d.id === "interest-dragon")!.balanceCents).toBe(330000);
    expect(card.achievements).not.toContain("unshakeable");
    expect(card.xp).toBe(100);
    const sav = applyLifeEvent(s, "carRepair", "useSavings");
    expect(sav.emergencyFundCents).toBe(20000);
    expect(sav.achievements).toContain("unshakeable");
    const split = applyLifeEvent(s, "carRepair", "split");
    expect(split.emergencyFundCents).toBe(35000);
    expect(budgetFor(split)).toBe(15000);
  });
  it("bonus and rent", () => {
    const s = initialGameState();
    expect(applyLifeEvent(s, "bonus", "attackDebt").pendingBudgetBonusCents).toBe(100000);
    expect(applyLifeEvent(s, "bonus", "buildShield").emergencyFundCents).toBe(150000);
    const half = applyLifeEvent(s, "bonus", "split");
    expect([half.pendingBudgetBonusCents, half.emergencyFundCents]).toEqual([50000, 100000]);
    expect(applyLifeEvent(s, "rentIncrease", "acknowledge").essentialExpensesCents).toBe(285000);
  });
  it("does not mutate input", () => {
    const s = initialGameState();
    const snapshot = JSON.parse(JSON.stringify(s));
    applyLifeEvent(s, "carRepair", "chargeToCard");
    applyLifeEvent(s, "carRepair", "split");
    expect(s).toEqual(snapshot);
  });
  it("rejects unknown ids", () => {
    expect(() => applyLifeEvent(initialGameState(), "nope", "x")).toThrow();
  });
});

describe("navi and data", () => {
  it("explains comparison and month", () => {
    const cmp = compareStrategies([A, B], 30000);
    const lines = explainComparison(cmp);
    expect(lines[0]).toBe(`Avalanche saves ${formatCents(cmp.interestSavedCents)} in total interest.`);
    expect(explainComparison({ ...cmp, interestSavedCents: 0 })[0]).toMatch(/same total interest/);
    const short = explainMonth(simulateMonth([A, B], 10000, "avalanche"));
    expect(short).toMatch(/talking to your lenders/);
    expect(short).not.toMatch(/great|congrat/i);
    expect(explainMonth(simulateMonth([A, B], 30000, "avalanche"))).toMatch(/interest/);
    expect(explainEvent("carRepair", "chargeToCard")).toMatch(/debt grows/);
    expect(playToPlanPitch()).toMatch(/^You've learned/);
  });
  it("lists locked characters", () => {
    expect(CHARACTERS.filter((c) => c.locked)).toHaveLength(3);
  });
});
