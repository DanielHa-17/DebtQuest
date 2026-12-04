import { h } from "./dom";

const RULES: Array<[icon: string, title: string, text: string]> = [
  ["⚔", "Each enemy is a debt account.", "Its HP is the balance you still owe."],
  ["✦", "Repayments deal damage.", "Every dollar you pay reduces that enemy's HP."],
  ["♨", "Interest heals enemies.", "Each month, interest restores HP to every debt that is still alive."],
  ["●", "The golden boulder is your total debt.", "It shrinks as you pay down all of your debts together."],
  ["☾", "One turn is one month.", "Ending a turn makes that month's payments and adds that month's interest."],
];

export function tutorialList(): HTMLElement {
  return h(
    "ul",
    { class: "dq-rules" },
    ...RULES.map(([icon, title, text]) =>
      h(
        "li",
        {},
        h("span", { class: "dq-rules__icon", "aria-hidden": "true" }, icon),
        h("div", {}, h("strong", {}, title), " ", h("span", {}, text)),
      ),
    ),
  );
}

/** Opens a native <dialog> (focus trap + Escape handled by the browser). Removed on close. */
export function openHowToPlay(host: HTMLElement, signal: AbortSignal): void {
  const close = h("button", { type: "button", class: "dq-btn dq-btn--primary" }, "Got it");
  const dialog = h(
    "dialog",
    { class: "dq-modal", "aria-labelledby": "dq-howto-title" },
    h(
      "div",
      { class: "dq-modal__body" },
      h("p", { class: "dq-eyebrow" }, "How to play"),
      h("h2", { class: "dq-h2", id: "dq-howto-title" }, "Every battle is a month of your finances"),
      tutorialList(),
      h(
        "p",
        { class: "dq-small", style: "margin-top:16px" },
        "Pick a repayment strategy, then end the month. Clear every debt to reach the summit.",
      ),
      h("div", { class: "dq-modal__actions" }, close),
    ),
  );
  close.addEventListener("click", () => dialog.close(), { signal });
  dialog.addEventListener("close", () => dialog.remove(), { signal });
  signal.addEventListener("abort", () => dialog.remove());
  host.appendChild(dialog);
  dialog.showModal();
  close.focus();
}
