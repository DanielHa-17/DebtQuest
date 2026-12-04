import { aliasText } from "./characters"
import { restartClass } from "./animations"

const FLAME_SVG = `
<svg viewBox="0 0 60 80" class="bq-flame" aria-hidden="true">
  <defs>
    <radialGradient id="bqFlameCore" cx=".5" cy=".7" r=".6">
      <stop offset="0" stop-color="#FFF6D0"/>
      <stop offset=".45" stop-color="#E5B94B"/>
      <stop offset="1" stop-color="#C65D3B"/>
    </radialGradient>
  </defs>
  <path class="bq-flame-outer" d="M30 4 C40 22 54 34 52 52 C50 68 40 76 30 76 C20 76 10 68 8 52 C6 36 22 28 30 4Z" fill="url(#bqFlameCore)"/>
  <path d="M30 34 C36 44 42 50 40 60 C38 68 34 70 30 70 C26 70 22 68 20 60 C18 50 26 46 30 34Z" fill="#FFF3C4" opacity=".85"/>
  <circle cx="25" cy="56" r="2.4" fill="#2A2228"/>
  <circle cx="35" cy="56" r="2.4" fill="#2A2228"/>
</svg>`

export interface NaviView {
  el: HTMLElement
  setLines(lines: string[]): void
}

export function createNavi(): NaviView {
  const el = document.createElement("div")
  el.className = "bq-navi"
  el.innerHTML = `
    <div class="bq-navi-flame">${FLAME_SVG}<span class="bq-navi-label">Navi</span></div>
    <div class="bq-navi-bubble bq-panel" aria-live="polite"></div>
  `
  const bubble = el.querySelector<HTMLElement>(".bq-navi-bubble")!
  return {
    el,
    setLines(lines) {
      bubble.replaceChildren(
        ...lines.map((line) => {
          const p = document.createElement("p")
          p.textContent = aliasText(line)
          return p
        }),
      )
      restartClass(bubble, "bq-bubble-in")
    },
  }
}
