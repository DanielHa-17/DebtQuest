// Waitlist card backed by src/lib/waitlist.ts. That module stores only a timestamp in this
// browser's localStorage, so the copy says so plainly: it is a prototype sign-up, nothing is sent.
import { hasJoined, joinWaitlist } from "../../lib/waitlist";
import { h } from "./dom";

export function waitlistPanel(signal: AbortSignal): HTMLElement {
  const status = h("p", { class: "dq-muted", role: "status", "aria-live": "polite", style: "margin:0" });
  const join = h("button", { type: "button", class: "dq-btn dq-btn--primary" }, "Join the waitlist");

  const render = () => {
    const joined = hasJoined();
    join.disabled = joined;
    join.textContent = joined ? "You're on the list" : "Join the waitlist";
    status.textContent = joined
      ? "Thanks! Your spot is saved in this browser as a prototype registration. No personal details were collected or sent anywhere."
      : "Want DebtQuest to guide your real repayments? Join the prototype waitlist. No email or personal details needed.";
  };

  join.addEventListener(
    "click",
    () => {
      if (hasJoined()) return render(); // never register twice
      joinWaitlist();
      render();
      // hasJoined() can be false if storage is blocked; joining still counts for this visit.
      if (!hasJoined()) {
        join.disabled = true;
        join.textContent = "You're on the list";
        status.textContent =
          "Thanks! You're registered for this visit only (this browser blocks storage). Prototype registration; nothing was sent.";
      }
    },
    { signal },
  );

  render();
  return h(
    "section",
    { class: "dq-card dq-card--accent dq-stack", "aria-labelledby": "dq-waitlist-title", style: "gap:12px" },
    h("p", { class: "dq-eyebrow", style: "margin:0" }, "Early access"),
    h("h2", { class: "dq-h2", id: "dq-waitlist-title" }, "Get DebtQuest for real life"),
    status,
    h("div", {}, join),
  );
}
