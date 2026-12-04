// Visual + audio polish for the Battle Arena. Everything here is presentation only: callers pass
// in values that already came out of the finance engine (payments, defeated ids, totals).
import type { Strategy } from "../../lib/finance/types"

export const reducedMotion = () =>
  typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches

const SVG_NS = "http://www.w3.org/2000/svg"

/** Layered mountains, fog, warm glow, ground and embers behind the arena. */
export function createAtmosphere(): HTMLElement {
  const atmos = document.createElement("div")
  atmos.className = "bq-atmos"
  atmos.setAttribute("aria-hidden", "true")

  const glow = document.createElement("div")
  glow.className = "bq-atmos-glow"
  atmos.appendChild(glow)

  const ridges: Array<[string, string]> = [
    ["#2a2228", "0,300 0,150 110,95 190,140 300,50 380,120 470,70 560,135 660,40 760,115 850,75 960,140 1040,100 1040,300"],
    ["#211b20", "0,300 0,200 130,150 230,195 330,135 430,190 520,155 620,210 720,160 820,205 930,170 1040,215 1040,300"],
  ]
  for (const [fill, points] of ridges) {
    const svg = document.createElementNS(SVG_NS, "svg")
    svg.setAttribute("viewBox", "0 0 1040 300")
    svg.setAttribute("preserveAspectRatio", "none")
    svg.setAttribute("class", "bq-atmos-ridge")
    const poly = document.createElementNS(SVG_NS, "polygon")
    poly.setAttribute("points", points)
    poly.setAttribute("fill", fill)
    svg.appendChild(poly)
    atmos.appendChild(svg)
  }

  for (const cls of ["bq-fog bq-fog--a", "bq-fog bq-fog--b", "bq-ground"]) {
    const el = document.createElement("div")
    el.className = cls
    atmos.appendChild(el)
  }

  const embers = document.createElement("div")
  embers.className = "bq-embers"
  for (let i = 0; i < 22; i++) {
    const e = document.createElement("span")
    e.style.left = `${(i * 41) % 100}%`
    e.style.animationDuration = `${6 + ((i * 7) % 6)}s`
    e.style.animationDelay = `${(i * 0.9) % 8}s`
    e.style.setProperty("--drift", `${((i % 5) - 2) * 20}px`)
    embers.appendChild(e)
  }
  atmos.appendChild(embers)
  return atmos
}

function centerIn(root: HTMLElement, el: HTMLElement) {
  const r = root.getBoundingClientRect()
  const b = el.getBoundingClientRect()
  return { x: b.left - r.left + b.width / 2, y: b.top - r.top + b.height / 2 }
}

/**
 * Strategy-specific attack aimed at the debt the engine actually paid the most this month.
 * Avalanche: copper-gold slash on the target. Snowball: icy projectile from the hero to it.
 */
export async function strategyStrike(
  root: HTMLElement,
  hero: HTMLElement,
  target: HTMLElement,
  strategy: Strategy,
): Promise<void> {
  if (reducedMotion()) return
  if (strategy === "avalanche") {
    const slash = document.createElement("div")
    slash.className = "bq-slash"
    target.appendChild(slash)
    await settle(slash, 520)
    return
  }
  const from = centerIn(root, hero)
  const to = centerIn(root, target)
  const ball = document.createElement("div")
  ball.className = "bq-snowball"
  ball.style.left = `${from.x}px`
  ball.style.top = `${from.y}px`
  root.appendChild(ball)
  const dx = to.x - from.x
  const dy = to.y - from.y
  const anim = ball.animate(
    [
      { transform: "translate(-50%, -50%) scale(0.6)" },
      { transform: `translate(calc(-50% + ${dx / 2}px), calc(-50% + ${dy / 2 - 70}px)) scale(1)`, offset: 0.5 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(1.1)` },
    ],
    { duration: 520, easing: "cubic-bezier(0.3, 0, 0.7, 1)" },
  )
  await anim.finished.catch(() => undefined)
  ball.remove()
  const frost = document.createElement("div")
  frost.className = "bq-frost"
  target.appendChild(frost)
  frost.addEventListener("animationend", () => frost.remove(), { once: true })
}

/** Resolves when the element's CSS animation ends (or after `fallbackMs`), then removes it. */
function settle(el: HTMLElement, fallbackMs: number): Promise<void> {
  return new Promise((resolve) => {
    const done = () => {
      el.remove()
      resolve()
    }
    el.addEventListener("animationend", done, { once: true })
    setTimeout(done, fallbackMs)
  })
}

/** Brief bright flash on a hit figure (paired with the existing bq-hit shake). */
export function impactFlash(figure: HTMLElement) {
  figure.classList.remove("bq-flash")
  void figure.offsetWidth
  figure.classList.add("bq-flash")
}

/** Ember shards bursting out of a defeated enemy. */
export function defeatBurst(figure: HTMLElement) {
  if (reducedMotion()) return
  const layer = document.createElement("div")
  layer.className = "bq-shatter"
  for (let i = 0; i < 18; i++) {
    const p = document.createElement("span")
    const angle = (i / 18) * Math.PI * 2
    const dist = 60 + (i % 4) * 22
    p.style.setProperty("--tx", `${Math.cos(angle) * dist}px`)
    p.style.setProperty("--ty", `${Math.sin(angle) * dist - 30}px`)
    p.style.animationDelay = `${(i % 3) * 40}ms`
    layer.appendChild(p)
  }
  figure.appendChild(layer)
  setTimeout(() => layer.remove(), 1100)
}

/** Dims the arena to obsidian, resolving at full cover so the next screen can take over. */
export function veil(root: HTMLElement): Promise<void> {
  const v = document.createElement("div")
  v.className = "bq-veil"
  root.appendChild(v)
  return new Promise((resolve) => setTimeout(resolve, reducedMotion() ? 0 : 650))
}

// ---------- sound ----------

const MUTE_KEY = "debtquest.muted"

export interface Sfx {
  readonly muted: boolean
  setMuted(m: boolean): void
  interest(): void
  slash(): void
  snowball(): void
  hit(): void
  defeat(): void
  victory(): void
  destroy(): void
}

/** Tiny synthesized effects (WebAudio, no files). Created lazily on the first user-driven sound. */
export function createSfx(): Sfx {
  let ctx: AudioContext | null = null
  let muted = false
  try {
    muted = localStorage.getItem(MUTE_KEY) === "1"
  } catch {
    // storage blocked: default to sound on
  }

  const audio = (): AudioContext | null => {
    if (muted) return null
    try {
      ctx ??= new AudioContext()
      if (ctx.state === "suspended") void ctx.resume()
      return ctx
    } catch {
      return null
    }
  }

  function tone(f0: number, f1: number, dur: number, type: OscillatorType, peak: number, delay = 0) {
    const a = audio()
    if (!a) return
    const t = a.currentTime + delay
    const osc = a.createOscillator()
    const gain = a.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(f0, t)
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur)
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(peak, t + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    osc.connect(gain).connect(a.destination)
    osc.start(t)
    osc.stop(t + dur + 0.02)
  }

  function noise(dur: number, freq: number, peak: number) {
    const a = audio()
    if (!a) return
    const buf = a.createBuffer(1, Math.ceil(a.sampleRate * dur), a.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length)
    const src = a.createBufferSource()
    src.buffer = buf
    const filter = a.createBiquadFilter()
    filter.type = "bandpass"
    filter.frequency.value = freq
    const gain = a.createGain()
    gain.gain.value = peak
    src.connect(filter).connect(gain).connect(a.destination)
    src.start()
  }

  return {
    get muted() {
      return muted
    },
    setMuted(m) {
      muted = m
      try {
        localStorage.setItem(MUTE_KEY, m ? "1" : "0")
      } catch {
        // ignore
      }
      if (m) void ctx?.suspend()
    },
    interest: () => tone(320, 380, 0.12, "triangle", 0.04),
    slash: () => {
      noise(0.22, 2600, 0.35)
      tone(260, 120, 0.2, "sawtooth", 0.05)
    },
    snowball: () => tone(500, 1300, 0.32, "sine", 0.08),
    hit: () => tone(150, 60, 0.16, "square", 0.05),
    defeat: () => {
      tone(392, 196, 0.35, "triangle", 0.08)
      noise(0.3, 900, 0.2)
    },
    victory: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.5, "triangle", 0.07, i * 0.12)),
    destroy: () => {
      void ctx?.close()
      ctx = null
    },
  }
}
