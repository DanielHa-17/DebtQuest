export const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

export function floatText(anchor: HTMLElement, text: string, kind: "damage" | "interest") {
  const el = document.createElement("div")
  el.className = `bq-float bq-float--${kind}`
  el.textContent = text
  anchor.appendChild(el)
  el.addEventListener("animationend", () => el.remove(), { once: true })
}

export function restartClass(el: HTMLElement, cls: string) {
  el.classList.remove(cls)
  void el.offsetWidth
  el.classList.add(cls)
}

export function victoryParticles(host: HTMLElement) {
  const layer = document.createElement("div")
  layer.className = "bq-confetti"
  for (let i = 0; i < 60; i++) {
    const p = document.createElement("span")
    p.style.setProperty("--x", `${Math.random() * 100}%`)
    p.style.setProperty("--d", `${(Math.random() * 0.8).toFixed(2)}s`)
    p.style.setProperty("--dur", `${(1.6 + Math.random() * 1.4).toFixed(2)}s`)
    p.style.setProperty("--drift", `${(Math.random() * 80 - 40).toFixed(0)}px`)
    layer.appendChild(p)
  }
  host.appendChild(layer)
  setTimeout(() => layer.remove(), 3600)
}
