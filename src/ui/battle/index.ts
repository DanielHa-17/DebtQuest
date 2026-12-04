import "./battle.css"
import "./responsive.css"

import { formatCents } from "../../lib/finance/engine"
import type { Strategy } from "../../lib/finance/types"
import { ACHIEVEMENTS } from "../../lib/game/progression"
import { budgetFor } from "../../lib/game/state"
import { buildReport, compareNow, endMonth, resolveEvent, setStrategy, startSession } from "../../lib/session"
import type { Session } from "../../lib/session"
import { floatText, restartClass, victoryParticles, wait } from "./animations"
import { createBoulder } from "./boulder"
import { createAtmosphere, createSfx, defeatBurst, impactFlash, strategyStrike, veil } from "./fx"
import type { Boulder } from "./boulder"
import { WANDERER_SVG, createEnemy } from "./characters"
import type { EnemyView } from "./characters"
import { openEventModal, openModal } from "./events"
import { createNavi } from "./navi"
import { STRATEGY_COPY, openCompareModal } from "./strategy"

export interface BattleOptions {
  onReport?: (s: Session) => void
}

export interface BattleHandle {
  destroy(): void
}

const TEMPLATE = `
  <header class="bq-hud bq-panel">
    <div class="bq-brand">
      <div class="bq-logo">DebtQuest</div>
      <div class="bq-tagline">Every decision is a step forward</div>
    </div>
    <div class="bq-stats">
      <div class="bq-stat"><span class="bq-stat-label">Month</span><span class="bq-stat-value" data-hud="month"></span></div>
      <div class="bq-stat"><span class="bq-stat-label">XP</span><span class="bq-stat-value" data-hud="xp"></span><span class="bq-stat-sub" data-hud="rank"></span></div>
      <div class="bq-stat"><span class="bq-stat-label">Repayment budget</span><span class="bq-stat-value" data-hud="budget"></span><span class="bq-stat-sub">per month</span></div>
      <div class="bq-stat"><span class="bq-stat-label">Emergency savings</span><span class="bq-stat-value" data-hud="savings"></span></div>
      <button type="button" class="bq-btn bq-btn--ghost bq-mute" data-action="mute" aria-pressed="false">Sound on</button>
    </div>
  </header>
  <main class="bq-arena">
    <div class="bq-hero">
      <div class="bq-figure bq-figure--hero">${WANDERER_SVG}<div class="bq-shadow"></div></div>
      <div class="bq-hero-name">The Wanderer</div>
    </div>
    <div class="bq-burden">
      <div class="bq-boulder-host"></div>
      <div class="bq-burden-label">
        <span class="bq-burden-name">The Golden Burden</span>
        <span class="bq-burden-total" data-hud="total"></span>
      </div>
    </div>
    <div class="bq-enemies"></div>
  </main>
  <footer class="bq-bottom">
    <div class="bq-navi-slot"></div>
    <div class="bq-controls bq-panel">
      <div class="bq-strategy" role="group" aria-label="Repayment strategy">
        <button type="button" class="bq-btn bq-btn--toggle" data-strategy="avalanche">
          <span>${STRATEGY_COPY.avalanche.label}</span><small>${STRATEGY_COPY.avalanche.hint}</small>
        </button>
        <button type="button" class="bq-btn bq-btn--toggle" data-strategy="snowball">
          <span>${STRATEGY_COPY.snowball.label}</span><small>${STRATEGY_COPY.snowball.hint}</small>
        </button>
      </div>
      <button type="button" class="bq-btn bq-btn--ghost" data-action="compare">Compare Strategies</button>
      <button type="button" class="bq-btn bq-btn--primary" data-action="end">End Month</button>
    </div>
  </footer>
  <div class="bq-modal-layer"></div>
`

export function mountBattle(container: HTMLElement, opts: BattleOptions = {}): BattleHandle {
  let s = startSession()
  let busy = false
  let destroyed = false
  let modalOpen = false
  // Largest balance each debt has shown, so the HP bar has a fixed scale even when
  // a life event pushes a balance above where it started.
  const maxBalance = new Map<string, number>()

  const root = document.createElement("div")
  root.className = "bq-root"
  root.innerHTML = TEMPLATE
  root.prepend(createAtmosphere())
  container.appendChild(root)
  const sfx = createSfx()

  const $ = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!
  const hud = (key: string) => $(`[data-hud="${key}"]`)
  const layer = $(".bq-modal-layer")
  const enemiesEl = $(".bq-enemies")
  const boulderHost = $(".bq-boulder-host")
  const endBtn = $<HTMLButtonElement>('[data-action="end"]')
  const compareBtn = $<HTMLButtonElement>('[data-action="compare"]')
  const strategyBtns = [...root.querySelectorAll<HTMLButtonElement>("[data-strategy]")]
  const muteBtn = $<HTMLButtonElement>('[data-action="mute"]')
  const heroFigure = $(".bq-figure--hero")
  const burdenLabel = $(".bq-burden-label")
  const syncMute = () => {
    muteBtn.textContent = sfx.muted ? "Sound off" : "Sound on"
    muteBtn.setAttribute("aria-pressed", String(sfx.muted))
    muteBtn.setAttribute("aria-label", sfx.muted ? "Turn sound on" : "Turn sound off")
  }
  syncMute()

  const navi = createNavi()
  $(".bq-navi-slot").appendChild(navi.el)

  let enemies = new Map<string, EnemyView>()
  let boulder: Boulder

  const debtRatio = () => {
    const r = buildReport(s)
    return r.startingDebtCents > 0 ? r.remainingDebtCents / r.startingDebtCents : 0
  }

  function setup() {
    maxBalance.clear()
    enemies = new Map()
    enemiesEl.replaceChildren()
    for (const d of s.state.debts) {
      maxBalance.set(d.id, d.balanceCents)
      const view = createEnemy(d)
      enemies.set(d.id, view)
      enemiesEl.appendChild(view.el)
    }
    boulder = createBoulder(boulderHost, debtRatio())
    navi.setLines(s.naviLines)
    sync()
  }

  function sync() {
    const report = buildReport(s)
    hud("month").textContent = String(s.state.month)
    hud("xp").textContent = String(s.state.xp)
    hud("rank").textContent = report.rank
    hud("budget").textContent = formatCents(budgetFor(s.state))
    hud("savings").textContent = formatCents(s.state.emergencyFundCents)
    hud("total").textContent = `${formatCents(report.remainingDebtCents)} owed`

    for (const d of s.state.debts) {
      const max = Math.max(maxBalance.get(d.id) ?? 0, d.balanceCents)
      maxBalance.set(d.id, max)
      enemies.get(d.id)?.update(d, max)
    }
    boulder.setRatio(debtRatio())

    const inBattle = s.phase === "battle" && !s.pendingEvent
    for (const btn of strategyBtns) {
      const active = btn.dataset.strategy === s.state.strategy
      btn.classList.toggle("is-active", active)
      btn.setAttribute("aria-pressed", String(active))
      btn.disabled = busy || !inBattle
    }
    compareBtn.disabled = busy || !inBattle || modalOpen
    endBtn.disabled = busy || !inBattle || modalOpen
  }

  function showEvent() {
    const event = s.pendingEvent
    if (!event) return
    modalOpen = true
    sync()
    openEventModal(layer, event, (choiceId) => {
      modalOpen = false
      s = resolveEvent(s, choiceId)
      navi.setLines(s.naviLines)
      sync()
    })
  }

  function showReport() {
    const r = buildReport(s)
    const titles = new Map(ACHIEVEMENTS.map((a) => [a.id, a.title]))
    const body = document.createElement("div")
    body.className = "bq-report"
    body.innerHTML = `
      <div class="bq-eyebrow">Victory</div>
      <h2 class="bq-modal-title">The Golden Burden is gone</h2>
      <div class="bq-report-grid">
        <div><span>Months</span><strong>${r.monthsPlayed}</strong></div>
        <div><span>Debt remaining</span><strong>${formatCents(r.remainingDebtCents)}</strong></div>
        <div><span>Principal cleared</span><strong>${formatCents(r.principalReducedCents)}</strong></div>
        <div><span>Interest paid</span><strong>${formatCents(r.totalInterestCents)}</strong></div>
        <div><span>XP</span><strong>${r.xp}</strong></div>
        <div><span>Rank</span><strong>${r.rank}</strong></div>
      </div>
      <div class="bq-report-ach"></div>
      <p class="bq-report-pitch"></p>
      <button type="button" class="bq-btn bq-btn--primary" data-action="again">Play again</button>
    `
    const ach = body.querySelector<HTMLElement>(".bq-report-ach")!
    for (const id of r.achievements) {
      const chip = document.createElement("span")
      chip.className = "bq-chip"
      chip.textContent = titles.get(id) ?? id
      ach.appendChild(chip)
    }
    body.querySelector(".bq-report-pitch")!.textContent = r.playToPlan
    const modal = openModal(layer, body)
    body.querySelector<HTMLButtonElement>('[data-action="again"]')!.addEventListener("click", () => {
      modal.close()
      boulder.destroy()
      s = startSession()
      busy = false
      setup()
    })
  }

  async function runTurn() {
    if (busy || modalOpen || s.phase !== "battle" || s.pendingEvent) return
    busy = true
    sync()

    const strategy = s.state.strategy
    const owedBefore = buildReport(s).remainingDebtCents
    const next = endMonth(s)
    const plan = next.lastPlan

    if (plan) {
      for (const p of plan.payments) {
        const view = enemies.get(p.debtId)
        if (!view || p.interestCents <= 0) continue
        floatText(view.figure, `+${formatCents(p.interestCents)} interest`, "interest")
        restartClass(view.el, "is-regen")
      }
      if (plan.totalInterestCents > 0) sfx.interest()
      boulder.pulse()
      await wait(900)
      if (destroyed) return

      // The strike targets the debt the engine actually paid the most this month: the highest-APR
      // debt under avalanche, the smallest balance under snowball.
      const focus = plan.payments
        .filter((p) => p.amountCents > 0)
        .reduce<(typeof plan.payments)[number] | null>((best, p) => (!best || p.amountCents > best.amountCents ? p : best), null)
      restartClass(heroFigure, "bq-attack")
      const focusView = focus ? enemies.get(focus.debtId) : undefined
      if (focusView) {
        if (strategy === "avalanche") sfx.slash()
        else sfx.snowball()
        await strategyStrike(root, heroFigure, focusView.figure, strategy)
        if (destroyed) return
      }

      let hits = 0
      for (const p of plan.payments) {
        const view = enemies.get(p.debtId)
        if (!view || p.amountCents <= 0) continue
        floatText(view.figure, `-${formatCents(p.amountCents)}`, "damage")
        restartClass(view.figure, "bq-hit")
        impactFlash(view.figure)
        hits++
      }
      if (hits) sfx.hit()
    }

    s = next
    sync()

    // Net change in total debt this month: payments minus interest (and any new charges).
    const owedAfter = buildReport(s).remainingDebtCents
    const net = owedBefore - owedAfter
    if (net !== 0) {
      const el = document.createElement("div")
      el.className = `bq-float bq-float--net${net < 0 ? " is-up" : ""}`
      el.textContent = net > 0 ? `Net debt -${formatCents(net)}` : `Net debt +${formatCents(-net)}`
      burdenLabel.appendChild(el)
      el.addEventListener("animationend", () => el.remove(), { once: true })
    }
    if (plan) {
      for (const id of plan.defeatedDebtIds) {
        const view = enemies.get(id)
        if (view) defeatBurst(view.figure)
      }
      if (plan.defeatedDebtIds.length) sfx.defeat()
    }

    await wait(800)
    if (destroyed) return

    navi.setLines(s.naviLines)
    busy = false

    if (s.phase === "report") {
      sync()
      boulder.burst()
      victoryParticles(root)
      sfx.victory()
      await wait(1400)
      if (destroyed) return
      await veil(root)
      if (destroyed) return
      root.querySelector(".bq-veil")?.remove()
      showReport()
      opts.onReport?.(s)
      return
    }
    if (s.pendingEvent) {
      showEvent()
      return
    }
    sync()
  }

  function pickStrategy(strategy: Strategy) {
    if (busy || s.phase !== "battle" || s.state.strategy === strategy) return
    s = setStrategy(s, strategy)
    sync()
  }

  function compare() {
    if (busy || modalOpen || s.phase !== "battle") return
    const before = s
    s = compareNow(s)
    navi.setLines(s.naviLines)
    modalOpen = true
    sync()
    openCompareModal(layer, before, s, () => {
      modalOpen = false
      sync()
    })
  }

  for (const btn of strategyBtns) {
    btn.addEventListener("click", () => pickStrategy(btn.dataset.strategy as Strategy))
  }
  compareBtn.addEventListener("click", compare)
  muteBtn.addEventListener("click", () => {
    sfx.setMuted(!sfx.muted)
    syncMute()
  })
  endBtn.addEventListener("click", () => {
    runTurn().catch((err) => {
      busy = false
      console.error(err)
      sync()
    })
  })

  setup()

  return {
    destroy() {
      destroyed = true
      boulder.destroy()
      sfx.destroy()
      root.remove()
    },
  }
}
