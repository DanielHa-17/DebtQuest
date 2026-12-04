import type { LifeEvent } from "../../lib/game/events"

export interface Modal {
  el: HTMLElement
  close(): void
}

export function openModal(layer: HTMLElement, body: HTMLElement, opts: { onClose?: () => void; dismissable?: boolean } = {}): Modal {
  const backdrop = document.createElement("div")
  backdrop.className = "bq-modal-backdrop"
  const card = document.createElement("div")
  card.className = "bq-modal bq-panel"
  card.setAttribute("role", "dialog")
  card.setAttribute("aria-modal", "true")
  card.appendChild(body)
  backdrop.appendChild(card)
  layer.appendChild(backdrop)

  let closed = false
  const close = () => {
    if (closed) return
    closed = true
    backdrop.remove()
    opts.onClose?.()
  }
  if (opts.dismissable) {
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) close()
    })
    const x = document.createElement("button")
    x.className = "bq-modal-close"
    x.type = "button"
    x.setAttribute("aria-label", "Close")
    x.textContent = "×"
    x.addEventListener("click", close)
    card.appendChild(x)
  }
  return { el: card, close }
}

/** Renders a life event straight from s.pendingEvent; picking a choice hands its id back. */
export function openEventModal(layer: HTMLElement, event: LifeEvent, onChoose: (choiceId: string) => void): Modal {
  const body = document.createElement("div")
  body.className = "bq-event"
  body.innerHTML = `
    <div class="bq-eyebrow">Life event</div>
    <h2 class="bq-modal-title"></h2>
    <p class="bq-event-desc"></p>
    <div class="bq-event-choices"></div>
  `
  body.querySelector(".bq-modal-title")!.textContent = event.title
  body.querySelector(".bq-event-desc")!.textContent = event.description
  const choices = body.querySelector<HTMLElement>(".bq-event-choices")!

  let modal: Modal | null = null
  for (const choice of event.choices) {
    const btn = document.createElement("button")
    btn.type = "button"
    btn.className = "bq-choice"
    btn.innerHTML = `<span class="bq-choice-label"></span><span class="bq-choice-outcome"></span>`
    btn.querySelector(".bq-choice-label")!.textContent = choice.label
    btn.querySelector(".bq-choice-outcome")!.textContent = choice.outcome
    btn.addEventListener("click", () => {
      choices.querySelectorAll("button").forEach((b) => (b.disabled = true))
      modal?.close()
      onChoose(choice.id)
    })
    choices.appendChild(btn)
  }
  modal = openModal(layer, body)
  return modal
}
