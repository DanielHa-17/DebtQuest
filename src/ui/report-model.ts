// Pure view model for the Journey Report, derived only from the session and buildReport().
import { ACHIEVEMENTS } from "../lib/game/progression";
import { buildReport } from "../lib/session";
import type { Session } from "../lib/session";

export interface ReportView {
  victory: boolean;
  heading: "Freedom Achieved" | "Journey Progress";
  startingDebtCents: number;
  remainingDebtCents: number;
  /** startingDebt - remainingDebt. Negative when new debt (e.g. a charged repair) outgrew repayments. */
  netEliminatedCents: number;
  monthsCompleted: number;
  defeatedDebtNames: string[];
  xp: number;
  rank: string;
  achievementTitles: string[];
  playToPlan: string;
}

export function reportView(session: Session): ReportView {
  const r = buildReport(session);
  // Victory requires every debt to be at zero. Starting debt of zero is not a "win".
  const victory = r.startingDebtCents > 0 && r.remainingDebtCents === 0 && session.state.debts.every((d) => d.balanceCents === 0);
  const names = new Map(session.state.debts.map((d) => [d.id, d.name]));
  const defeated = [...new Set(r.defeatedDebtIds)].map((id) => names.get(id) ?? id);
  const titles = new Map(ACHIEVEMENTS.map((a) => [a.id, a.title]));
  return {
    victory,
    heading: victory ? "Freedom Achieved" : "Journey Progress",
    startingDebtCents: r.startingDebtCents,
    remainingDebtCents: r.remainingDebtCents,
    netEliminatedCents: r.startingDebtCents - r.remainingDebtCents,
    monthsCompleted: r.monthsPlayed,
    defeatedDebtNames: defeated,
    xp: r.xp,
    rank: r.rank,
    achievementTitles: r.achievements.map((id) => titles.get(id) ?? id),
    playToPlan: r.playToPlan,
  };
}
