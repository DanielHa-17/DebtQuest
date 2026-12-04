import type { GameState } from "./state";
import { ACHIEVEMENT_XP, xpFor } from "./progression";

export interface LifeEvent {
  id: string;
  title: string;
  description: string;
  choices: Array<{ id: string; label: string; outcome: string }>;
}

export const LIFE_EVENTS: LifeEvent[] = [
  {
    id: "carRepair",
    title: "$300 essential car repair",
    description: "Your car needs a $300 repair to keep you getting to work.",
    choices: [
      { id: "chargeToCard", label: "Charge it to a credit card", outcome: "Cash stays put, but $300 is added to your highest-APR debt." },
      { id: "useSavings", label: "Pay from savings", outcome: "$300 comes out of your emergency fund. Debt is untouched." },
      { id: "split", label: "Split it: $150 savings, $150 from this month's budget", outcome: "No new debt, but this month's extra payment is $150 smaller." },
    ],
  },
  {
    id: "bonus",
    title: "+$1,000 work bonus",
    description: "Your employer pays you a $1,000 bonus.",
    choices: [
      { id: "attackDebt", label: "Throw it all at debt", outcome: "$1,000 is added to this month's payment budget." },
      { id: "buildShield", label: "Build your emergency fund", outcome: "$1,000 goes into savings." },
      { id: "split", label: "Split it evenly", outcome: "$500 goes to debt and $500 to savings." },
    ],
  },
  {
    id: "rentIncrease",
    title: "Rent up $150/month",
    description: "Your landlord raises your rent by $150 a month, starting now.",
    choices: [
      { id: "acknowledge", label: "Adjust your budget", outcome: "Essential expenses rise by $150 every month from here on." },
    ],
  },
];

export function getLifeEvent(eventId: string): LifeEvent | undefined {
  return LIFE_EVENTS.find((e) => e.id === eventId);
}

function withAchievement(state: GameState, id: string): GameState {
  if (state.achievements.includes(id)) return state;
  return { ...state, achievements: [...state.achievements, id], xp: state.xp + ACHIEVEMENT_XP };
}

export function applyLifeEvent(state: GameState, eventId: string, choiceId: string): GameState {
  const event = getLifeEvent(eventId);
  if (!event || !event.choices.some((c) => c.id === choiceId)) {
    throw new Error(`Unknown life event choice: ${eventId}/${choiceId}`);
  }
  const base: GameState = {
    ...state,
    debts: state.debts.map((d) => ({ ...d })),
    achievements: [...state.achievements],
    log: [...state.log],
  };

  if (eventId === "carRepair") {
    let next: GameState = { ...base, xp: base.xp + xpFor("handleEmergency") };
    if (choiceId === "chargeToCard") {
      const target = [...next.debts].sort(
        (a, b) => b.aprBasisPoints - a.aprBasisPoints || (a.id < b.id ? -1 : 1),
      )[0];
      if (target) {
        next = {
          ...next,
          debts: next.debts.map((d) =>
            d.id === target.id ? { ...d, balanceCents: d.balanceCents + 30000 } : d,
          ),
        };
      }
      return next;
    }
    if (choiceId === "useSavings") {
      next = { ...next, emergencyFundCents: Math.max(0, next.emergencyFundCents - 30000) };
    } else {
      next = {
        ...next,
        emergencyFundCents: Math.max(0, next.emergencyFundCents - 15000),
        pendingBudgetBonusCents: next.pendingBudgetBonusCents - 15000,
      };
    }
    return withAchievement(next, "unshakeable");
  }

  if (eventId === "bonus") {
    if (choiceId === "attackDebt") {
      return { ...base, pendingBudgetBonusCents: base.pendingBudgetBonusCents + 100000 };
    }
    if (choiceId === "buildShield") {
      return { ...base, emergencyFundCents: base.emergencyFundCents + 100000 };
    }
    return {
      ...base,
      pendingBudgetBonusCents: base.pendingBudgetBonusCents + 50000,
      emergencyFundCents: base.emergencyFundCents + 50000,
    };
  }

  return { ...base, essentialExpensesCents: base.essentialExpensesCents + 15000 };
}
