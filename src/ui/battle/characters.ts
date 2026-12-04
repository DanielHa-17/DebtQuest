import { formatCents } from "../../lib/finance/engine"
import type { Debt } from "../../lib/finance/types"

// Visual aliases only. Engine ids and names stay as they are in src/lib and src/data.
export const ALIASES: Record<string, { name: string; title: string }> = {
  "interest-dragon": { name: "The Thief", title: "Steals the most in interest" },
  "credit-phantom": { name: "The Raccoon", title: "Small, but always rummaging" },
}

export function aliasFor(debtId: string): string {
  return ALIASES[debtId]?.name ?? debtId
}

/** Navi's scripted lines use the engine names; show the visual aliases instead. */
export function aliasText(line: string): string {
  return line
    .replace(/the Interest Dragon/g, "The Thief")
    .replace(/Interest Dragon/g, "The Thief")
    .replace(/the Credit Phantom/g, "The Raccoon")
    .replace(/Credit Phantom/g, "The Raccoon")
}

export const WANDERER_SVG = `
<svg viewBox="0 0 200 280" class="bq-figure-svg" aria-hidden="true">
  <defs>
    <radialGradient id="bqWEye">
      <stop offset="0" stop-color="#FFF8D6"/>
      <stop offset=".45" stop-color="#FFD54A"/>
      <stop offset="1" stop-color="#FFD54A" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="bqWCloak" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#3a3140"/>
      <stop offset="1" stop-color="#171417"/>
    </linearGradient>
    <radialGradient id="bqWFace" cx=".5" cy=".4" r=".6">
      <stop offset="0" stop-color="#1a151b"/>
      <stop offset="1" stop-color="#050405"/>
    </radialGradient>
  </defs>
  <rect x="86" y="214" width="9" height="50" rx="4" fill="#120f13"/>
  <rect x="105" y="214" width="9" height="50" rx="4" fill="#120f13"/>
  <ellipse cx="90" cy="266" rx="10" ry="4" fill="#120f13"/>
  <ellipse cx="110" cy="266" rx="10" ry="4" fill="#120f13"/>
  <path d="M100 112 C72 122 64 170 60 226 L140 226 C136 170 128 122 100 112Z" fill="url(#bqWCloak)"/>
  <path d="M60 226 L69 240 L79 227 L90 242 L100 228 L111 242 L121 227 L131 240 L140 226Z" fill="#171417"/>
  <rect x="146" y="120" width="5" height="110" rx="2" fill="#8d7f86" transform="rotate(14 148 175)"/>
  <path class="bq-scarf-tail" d="M120 118 C142 120 160 110 176 96 C168 116 154 130 128 134Z" fill="#C65D3B"/>
  <path d="M100 18 C60 18 46 58 50 94 C54 120 74 134 100 134 C126 134 146 120 150 94 C154 58 140 18 100 18Z" fill="#2A2228"/>
  <path d="M100 20 C112 6 128 0 140 2 C128 12 120 22 117 32Z" fill="#2A2228"/>
  <circle cx="100" cy="84" r="34" fill="url(#bqWFace)"/>
  <circle cx="100" cy="84" r="34" fill="none" stroke="#000" stroke-opacity=".45" stroke-width="5"/>
  <g class="bq-eyes">
    <circle cx="87" cy="86" r="13" fill="url(#bqWEye)"/>
    <circle cx="113" cy="86" r="13" fill="url(#bqWEye)"/>
    <ellipse cx="87" cy="86" rx="4.2" ry="5.5" fill="#FFE27A"/>
    <ellipse cx="113" cy="86" rx="4.2" ry="5.5" fill="#FFE27A"/>
  </g>
  <path d="M64 116 C80 130 120 130 136 116 L138 130 C120 144 80 144 62 130Z" fill="#D2692F"/>
  <path d="M70 122 C86 132 114 132 130 122" stroke="#9e4524" stroke-width="2" fill="none"/>
</svg>`

export const THIEF_SVG = `
<svg viewBox="0 0 200 260" class="bq-figure-svg" aria-hidden="true">
  <defs>
    <linearGradient id="bqTBody" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#2f2733"/>
      <stop offset="1" stop-color="#121014"/>
    </linearGradient>
    <radialGradient id="bqTPouch" cx=".4" cy=".35" r=".7">
      <stop offset="0" stop-color="#F3D37A"/>
      <stop offset="1" stop-color="#8a5a24"/>
    </radialGradient>
  </defs>
  <rect x="82" y="200" width="12" height="46" rx="5" fill="#0f0d10"/>
  <rect x="106" y="200" width="12" height="46" rx="5" fill="#0f0d10"/>
  <path d="M100 96 C66 104 58 160 60 212 L140 212 C142 160 134 104 100 96Z" fill="url(#bqTBody)"/>
  <path d="M60 150 L140 140 L140 152 L60 162Z" fill="#5b2a1e"/>
  <path d="M64 130 C48 150 40 170 42 186" stroke="#1d181f" stroke-width="14" stroke-linecap="round" fill="none"/>
  <g class="bq-pouch">
    <path d="M28 190 C20 212 34 232 54 232 C74 232 86 212 76 190 C70 182 36 182 28 190Z" fill="url(#bqTPouch)"/>
    <path d="M36 186 C46 178 62 178 70 186" stroke="#5a3a1c" stroke-width="4" fill="none"/>
    <text x="52" y="220" text-anchor="middle" font-family="Cinzel, serif" font-weight="800" font-size="24" fill="#4a2c12">$</text>
  </g>
  <path d="M100 18 C66 18 54 50 58 78 C62 102 80 112 100 112 C120 112 138 102 142 78 C146 50 134 18 100 18Z" fill="#231d26"/>
  <path d="M60 52 C72 30 128 30 140 52 C130 46 70 46 60 52Z" fill="#171417"/>
  <ellipse cx="100" cy="74" rx="32" ry="26" fill="#3a2e30"/>
  <path d="M64 64 C80 56 120 56 136 64 L138 80 C120 86 80 86 62 80Z" fill="#C65D3B"/>
  <path d="M136 66 C150 64 160 70 166 78 C154 76 146 76 138 76Z" fill="#a24a2c"/>
  <ellipse cx="86" cy="71" rx="7" ry="5" fill="#F3E6D7"/>
  <ellipse cx="114" cy="71" rx="7" ry="5" fill="#F3E6D7"/>
  <circle cx="88" cy="71" r="2.6" fill="#171417"/>
  <circle cx="112" cy="71" r="2.6" fill="#171417"/>
  <path d="M90 94 Q100 99 110 94" stroke="#171417" stroke-width="3" fill="none" stroke-linecap="round"/>
</svg>`

export const RACCOON_SVG = `
<svg viewBox="0 0 200 220" class="bq-figure-svg" aria-hidden="true">
  <defs>
    <radialGradient id="bqRCoin" cx=".4" cy=".35" r=".7">
      <stop offset="0" stop-color="#FFF0B0"/>
      <stop offset="1" stop-color="#C7922F"/>
    </radialGradient>
  </defs>
  <g class="bq-tail">
    <path d="M128 168 C160 160 186 132 182 96 C180 84 168 82 166 94 C164 124 146 146 122 152Z" fill="#7d7480"/>
    <path d="M170 92 L182 96 L181 108 L167 104Z" fill="#2a2228"/>
    <path d="M160 126 L176 128 L171 140 L155 136Z" fill="#2a2228"/>
    <path d="M140 150 L156 148 L150 160 L136 160Z" fill="#2a2228"/>
  </g>
  <ellipse cx="100" cy="160" rx="42" ry="44" fill="#8a8190"/>
  <ellipse cx="100" cy="170" rx="26" ry="30" fill="#c9c0c4"/>
  <ellipse cx="78" cy="204" rx="14" ry="8" fill="#2a2228"/>
  <ellipse cx="122" cy="204" rx="14" ry="8" fill="#2a2228"/>
  <path d="M58 58 L64 24 L86 46Z" fill="#7d7480"/>
  <path d="M142 58 L136 24 L114 46Z" fill="#7d7480"/>
  <path d="M64 50 L66 34 L78 46Z" fill="#2a2228"/>
  <path d="M136 50 L134 34 L122 46Z" fill="#2a2228"/>
  <ellipse cx="100" cy="80" rx="48" ry="40" fill="#8a8190"/>
  <path d="M56 78 C70 64 90 70 100 80 C110 70 130 64 144 78 C134 94 112 92 100 86 C88 92 66 94 56 78Z" fill="#1f1a20"/>
  <ellipse cx="100" cy="100" rx="22" ry="16" fill="#e7dfe2"/>
  <circle cx="82" cy="79" r="6" fill="#F3E6D7"/>
  <circle cx="118" cy="79" r="6" fill="#F3E6D7"/>
  <circle cx="83" cy="80" r="3" fill="#171417"/>
  <circle cx="117" cy="80" r="3" fill="#171417"/>
  <ellipse cx="100" cy="96" rx="6" ry="4" fill="#171417"/>
  <path d="M94 106 Q100 110 106 106" stroke="#171417" stroke-width="2" fill="none" stroke-linecap="round"/>
  <g class="bq-coin">
    <circle cx="60" cy="150" r="17" fill="url(#bqRCoin)" stroke="#8a5a24" stroke-width="2"/>
    <circle cx="60" cy="150" r="11" fill="none" stroke="#b07a2a" stroke-width="1.5"/>
    <ellipse cx="72" cy="158" rx="9" ry="7" fill="#7d7480"/>
  </g>
</svg>`

export interface EnemyView {
  el: HTMLElement
  figure: HTMLElement
  update(debt: Debt, maxBalanceCents: number): void
}

export function createEnemy(debt: Debt): EnemyView {
  const alias = ALIASES[debt.id] ?? { name: debt.name, title: "" }
  const el = document.createElement("div")
  el.className = `bq-enemy bq-enemy--${debt.id}`
  el.dataset.debtId = debt.id
  el.innerHTML = `
    <div class="bq-enemy-card bq-panel">
      <div class="bq-enemy-head">
        <span class="bq-enemy-name">${alias.name}</span>
        <span class="bq-enemy-apr"></span>
      </div>
      <div class="bq-hp"><div class="bq-hp-fill"></div><div class="bq-hp-regen"></div></div>
      <div class="bq-enemy-balance"></div>
      <div class="bq-enemy-title">${alias.title}</div>
    </div>
    <div class="bq-figure">${debt.id === "credit-phantom" ? RACCOON_SVG : THIEF_SVG}<div class="bq-shadow"></div></div>
  `
  const fill = el.querySelector<HTMLElement>(".bq-hp-fill")!
  const balance = el.querySelector<HTMLElement>(".bq-enemy-balance")!
  const apr = el.querySelector<HTMLElement>(".bq-enemy-apr")!
  const figure = el.querySelector<HTMLElement>(".bq-figure")!

  return {
    el,
    figure,
    update(d, maxBalanceCents) {
      const ratio = maxBalanceCents > 0 ? Math.max(0, Math.min(1, d.balanceCents / maxBalanceCents)) : 0
      fill.style.transform = `scaleX(${ratio.toFixed(4)})`
      fill.classList.toggle("is-low", ratio < 0.3)
      balance.textContent = d.balanceCents > 0 ? formatCents(d.balanceCents) : "Defeated"
      apr.textContent = `${(d.aprBasisPoints / 100).toFixed(d.aprBasisPoints % 100 ? 2 : 0)}% APR`
      el.classList.toggle("is-defeated", d.balanceCents === 0)
    },
  }
}
