import { compareStrategies } from "./finance/engine";
import type { Debt, MonthPlan, Projection, Strategy } from "./finance/types";
import { applyLifeEvent, getLifeEvent } from "./game/events";
import type { LifeEvent } from "./game/events";
import { rankFor, xpFor } from "./game/progression";
import { advanceMonth, budgetFor } from "./game/state";
import type { GameState } from "./game/state";
import { explainComparison, explainEvent, explainMonth, playToPlanPitch } from "./navi";
import { CHARACTERS, initialGameState } from "../data/scenario";

export type Phase = "select" | "battle" | "event" | "report";

export interface Session {
  state: GameState;
  phase: Phase;
  pendingEvent: LifeEvent | null;
  naviLines: string[];
  lastPlan: MonthPlan | null;
  comparedThisSession: boolean;
  monthsPlayed: number;
}

// Keyed by monthsPlayed after the month resolves. Fixed so the demo plays the same every run.
const EVENT_SCHEDULE: Record<number, string> = { 2: "carRepair", 4: "bonus", 6: "rentIncrease" };

const totalDebt = (debts: Debt[]): number => debts.reduce((s, d) => s + d.balanceCents, 0);

export function startSession(characterId = "graduate"): Session {
  const character = CHARACTERS.find((c) => c.id === characterId);
  if (!character) throw new Error(`Unknown character: ${characterId}`);
  if (character.locked) throw new Error(`Character is locked: ${characterId}`);
  return {
    state: initialGameState(),
    phase: "battle",
    pendingEvent: null,
    naviLines: [
      "Welcome, Graduate. Two debts stand in your way: the Interest Dragon and the Credit Phantom.",
      "Pick a strategy, then end the month to make your payment.",
    ],
    lastPlan: null,
    comparedThisSession: false,
    monthsPlayed: 0,
  };
}

export function setStrategy(session: Session, strategy: Strategy): Session {
  return { ...session, state: { ...session.state, strategy } };
}

export function compareNow(session: Session): Session {
  const cmp = compareStrategies(session.state.debts, budgetFor(session.state));
  const award = session.comparedThisSession ? 0 : xpFor("compareStrategies");
  return {
    ...session,
    state: { ...session.state, xp: session.state.xp + award },
    comparedThisSession: true,
    naviLines: explainComparison(cmp),
  };
}

export function endMonth(session: Session): Session {
  if (session.phase === "event" || session.phase === "report") {
    throw new Error(`Cannot end a month during phase "${session.phase}"`);
  }
  let state = advanceMonth(session.state);
  const lastPlan = state.log[state.log.length - 1];
  const monthsPlayed = session.monthsPlayed + 1;
  const naviLines = [explainMonth(lastPlan)];
  const cleared = state.debts.every((d) => d.balanceCents === 0);

  if (cleared) {
    state = { ...state, xp: state.xp + xpFor("completeCampaign") };
    return { ...session, state, phase: "report", pendingEvent: null, lastPlan, naviLines, monthsPlayed };
  }

  const eventId = EVENT_SCHEDULE[monthsPlayed];
  const pendingEvent = eventId ? (getLifeEvent(eventId) ?? null) : null;
  return {
    ...session,
    state,
    phase: pendingEvent ? "event" : "battle",
    pendingEvent,
    lastPlan,
    naviLines,
    monthsPlayed,
  };
}

export function resolveEvent(session: Session, choiceId: string): Session {
  if (!session.pendingEvent) throw new Error("No pending event to resolve");
  const eventId = session.pendingEvent.id;
  return {
    ...session,
    state: applyLifeEvent(session.state, eventId, choiceId),
    pendingEvent: null,
    phase: "battle",
    naviLines: [explainEvent(eventId, choiceId)],
  };
}

export interface Report {
  monthsPlayed: number;
  startingDebtCents: number;
  remainingDebtCents: number;
  principalReducedCents: number;
  totalInterestCents: number;
  xp: number;
  rank: string;
  achievements: string[];
  defeatedDebtIds: string[];
  playToPlan: string;
}

export function buildReport(session: Session): Report {
  const { state } = session;
  return {
    monthsPlayed: session.monthsPlayed,
    startingDebtCents: state.startingDebtCents,
    remainingDebtCents: totalDebt(state.debts),
    principalReducedCents: state.log.reduce((s, p) => s + p.principalReducedCents, 0),
    totalInterestCents: state.log.reduce((s, p) => s + p.totalInterestCents, 0),
    xp: state.xp,
    rank: rankFor(state.xp),
    achievements: [...state.achievements],
    defeatedDebtIds: state.log.flatMap((p) => p.defeatedDebtIds),
    playToPlan: playToPlanPitch(),
  };
}

export interface RealLifePlan {
  feasible: boolean;
  snowball: Projection;
  avalanche: Projection;
  interestSavedCents: number;
  lines: string[];
}

export function planRealLife(input: { debts: Debt[]; budgetCents: number }): RealLifePlan {
  // User-typed numbers can be negative or zero; a zero-balance debt would only add noise to the plan.
  const debts = input.debts
    .map((d) => ({
      ...d,
      balanceCents: Math.max(0, d.balanceCents),
      aprBasisPoints: Math.max(0, d.aprBasisPoints),
      minimumPaymentCents: Math.max(0, d.minimumPaymentCents),
    }))
    .filter((d) => d.balanceCents > 0);
  const budgetCents = Math.max(0, input.budgetCents);

  const cmp = compareStrategies(debts, budgetCents);
  if (!cmp.snowball.feasible || !cmp.avalanche.feasible) {
    // simulateMonth reports the shortfall, which explainMonth words as the hardship guidance.
    const month = compareStrategiesShortfall(debts, budgetCents);
    return {
      feasible: false,
      snowball: cmp.snowball,
      avalanche: cmp.avalanche,
      interestSavedCents: 0,
      lines: [month],
    };
  }
  return {
    feasible: true,
    snowball: cmp.snowball,
    avalanche: cmp.avalanche,
    interestSavedCents: cmp.interestSavedCents,
    lines: explainComparison(cmp),
  };
}

function compareStrategiesShortfall(debts: Debt[], budgetCents: number): string {
  const minimums = debts.reduce((s, d) => s + d.minimumPaymentCents, 0);
  const plan: MonthPlan = {
    payments: [],
    endingDebts: debts,
    totalInterestCents: 0,
    totalPaidCents: 0,
    principalReducedCents: 0,
    defeatedDebtIds: [],
    shortfallCents: Math.max(1, minimums - budgetCents),
  };
  return explainMonth(plan);
}
