// TEMPORARY integration stand-in for the Battle Arena, owned by the UI screens work only so the
// menu → intro → battle → report flow can be exercised end to end before the real battle lands.
// It shows the existing Inglorious canvas scene and a minimal control strip that drives the
// session through the existing session functions (endMonth / resolveEvent). It deliberately has
// no combat visuals, strategy comparison, or Navi.
//
// The battle developer replaces it by passing their own BattleMount to createApp() in main.ts.
import { formatCents } from "../lib/finance/engine";
import { endMonth, resolveEvent } from "../lib/session";
import type { Session } from "../lib/session";
import { runCanvasEngine } from "./canvas-engine";
import type { BattleMount } from "./navigation";
import { button, h } from "./shared/dom";

export const battleStandIn: BattleMount = ({ canvas, overlay }, host, signal) => {
  let session: Session = host.session;
  const stopCanvas = runCanvasEngine(canvas, signal);

  const panel = h("div", { class: "panel dq-standin", role: "region", "aria-label": "Battle controls" });
  overlay.append(panel);

  const render = () => {
    const remaining = session.state.debts.reduce((s, d) => s + d.balanceCents, 0);
    panel.replaceChildren(
      h(
        "p",
        { class: "dq-standin__status", role: "status" },
        `Month ${session.monthsPlayed} · Debt remaining ${formatCents(remaining)} · ${session.state.strategy}`,
      ),
    );
    if (session.phase === "event" && session.pendingEvent) {
      const ev = session.pendingEvent;
      panel.append(
        h("p", { class: "dq-standin__event" }, `${ev.title}: ${ev.description}`),
        h(
          "div",
          { class: "dq-standin__actions" },
          ...ev.choices.map((c) => button(c.label, "secondary", () => apply(resolveEvent(session, c.id)), signal)),
        ),
      );
      return;
    }
    panel.append(
      h(
        "div",
        { class: "dq-standin__actions" },
        button("End Month", "primary", () => apply(endMonth(session)), signal),
        button("End Journey", "ghost", () => host.finish(session), signal),
      ),
    );
  };

  const apply = (next: Session) => {
    session = next;
    host.update(next);
    if (next.phase === "report") host.finish(next);
    else render();
  };

  render();
  return stopCanvas;
};
