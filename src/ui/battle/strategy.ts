import { compareStrategies, formatCents } from "../../lib/finance/engine"
import type { Projection, Strategy } from "../../lib/finance/types"
import { budgetFor } from "../../lib/game/state"
import type { Session } from "../../lib/session"
import { aliasFor, aliasText } from "./characters"
import { openModal } from "./events"
import type { Modal } from "./events"

export const STRATEGY_COPY: Record<Strategy, { label: string; hint: string }> = {
  avalanche: { label: "Avalanche", hint: "Highest APR first" },
  snowball: { label: "Snowball", hint: "Smallest balance first" },
}

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? "" : "s"}`
}

function firstPayoff(p: Projection): string {
  const entries = Object.entries(p.payoffMonthByDebt)
  if (!entries.length) return "None in range"
  const [id, month] = entries.reduce((best, e) => (e[1] < best[1] ? e : best))
  return `${aliasFor(id)}, month ${month}`
}

function projectionColumn(strategy: Strategy, p: Projection, active: boolean): string {
  const copy = STRATEGY_COPY[strategy]
  return `
    <div class="bq-cmp-col${active ? " is-active" : ""}">
      <div class="bq-cmp-head">${copy.label}${active ? '<span class="bq-tag">Current</span>' : ""}</div>
      <div class="bq-cmp-hint">${copy.hint}</div>
      <dl>
        <dt>Debt free in</dt><dd>${p.feasible ? plural(p.months, "month") : "Not reachable on this budget"}</dd>
        <dt>Total interest</dt><dd>${formatCents(p.totalInterestCents)}</dd>
        <dt>First debt defeated</dt><dd>${firstPayoff(p)}</dd>
      </dl>
    </div>`
}

/**
 * Numbers come from compareStrategies on the live state; the commentary comes from
 * the Session that compareNow returned, so Navi and the table never disagree.
 */
export function openCompareModal(layer: HTMLElement, before: Session, after: Session, onClose: () => void): Modal {
  const cmp = compareStrategies(before.state.debts, budgetFor(before.state))
  const saved = cmp.interestSavedCents
  const savedLine =
    saved > 0
      ? `Avalanche saves <strong>${formatCents(saved)}</strong> in interest.`
      : saved < 0
        ? `Snowball saves <strong>${formatCents(-saved)}</strong> in interest here.`
        : "Both strategies cost the same total interest."
  const d = cmp.firstPayoffMonthDelta
  const deltaLine =
    d < 0
      ? `Avalanche defeats its first debt ${plural(-d, "month")} sooner.`
      : d > 0
        ? `Snowball defeats its first debt ${plural(d, "month")} sooner.`
        : "Both defeat their first debt in the same month."

  const body = document.createElement("div")
  body.className = "bq-compare"
  body.innerHTML = `
    <div class="bq-eyebrow">Strategy projection</div>
    <h2 class="bq-modal-title">Avalanche or Snowball</h2>
    <p class="bq-cmp-budget">Projected from today at ${formatCents(budgetFor(before.state))} a month.</p>
    <div class="bq-cmp-grid">
      ${projectionColumn("avalanche", cmp.avalanche, before.state.strategy === "avalanche")}
      ${projectionColumn("snowball", cmp.snowball, before.state.strategy === "snowball")}
    </div>
    <div class="bq-cmp-summary">
      <p>${savedLine}</p>
      <p>${deltaLine}</p>
    </div>
    <div class="bq-cmp-navi"></div>
  `
  const naviBox = body.querySelector<HTMLElement>(".bq-cmp-navi")!
  for (const line of after.naviLines) {
    const p = document.createElement("p")
    p.textContent = aliasText(line)
    naviBox.appendChild(p)
  }
  return openModal(layer, body, { dismissable: true, onClose })
}
