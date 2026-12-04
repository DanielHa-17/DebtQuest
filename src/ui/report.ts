import { formatCents } from "../lib/finance/engine";
import { aliasText } from "./battle/characters";
import type { Screen } from "./navigation";
import { reportView } from "./report-model";
import { backdrop, embers } from "./shared/backdrop";
import { button, h, naviPanel, stat } from "./shared/dom";

const SVG_NS = "http://www.w3.org/2000/svg";

/** Mountain with a climber marker at `progress` (0..1) of the way up; a gold banner at the top on victory. */
function summit(progress: number, victory: boolean): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 420 220");
  svg.setAttribute("class", "dq-summit");
  svg.setAttribute("aria-hidden", "true");
  const add = (tag: string, attrs: Record<string, string>) => {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    svg.appendChild(el);
    return el;
  };
  add("polygon", { points: "0,220 70,140 120,170 210,40 300,160 350,130 420,220", fill: "#2a2228" });
  add("polygon", { points: "210,40 186,78 200,72 212,86 224,74 236,80", fill: "#f3e6d7", opacity: "0.85" });
  add("polyline", {
    points: "40,214 110,188 150,176 180,120 196,96 210,40",
    fill: "none",
    stroke: "#d08a45",
    "stroke-width": "2",
    "stroke-dasharray": "4 6",
    opacity: "0.6",
  });
  // climber position along the trail (piecewise linear between trail points)
  const trail: Array<[number, number]> = [[40, 214], [110, 188], [150, 176], [180, 120], [196, 96], [210, 40]];
  const p = Math.min(1, Math.max(0, progress));
  const segs = trail.length - 1;
  const t = p * segs;
  const i = Math.min(segs - 1, Math.floor(t));
  const f = t - i;
  const x = trail[i][0] + (trail[i + 1][0] - trail[i][0]) * f;
  const y = trail[i][1] + (trail[i + 1][1] - trail[i][1]) * f;
  if (victory) {
    add("line", { x1: "210", y1: "40", x2: "210", y2: "8", stroke: "#f3e6d7", "stroke-width": "2" });
    add("polygon", { points: "210,8 238,15 210,22", fill: "#e5b94b" });
    add("circle", { cx: "210", cy: "40", r: "26", fill: "#e5b94b", opacity: "0.18" });
  } else {
    add("circle", { cx: String(x), cy: String(y), r: "7", fill: "#e5b94b" });
    add("circle", { cx: String(x), cy: String(y), r: "14", fill: "#e5b94b", opacity: "0.2" });
  }
  return svg;
}

export const reportScreen: Screen = (root, app, signal) => {
  const session = app.session;
  if (!session) {
    app.go("menu");
    return;
  }
  const v = reportView(session);
  const progress = v.startingDebtCents > 0 ? Math.max(0, v.netEliminatedCents) / v.startingDebtCents : 0;

  const net =
    v.netEliminatedCents >= 0
      ? stat("Net debt eliminated", formatCents(v.netEliminatedCents), "gold")
      : stat("Net debt added", formatCents(-v.netEliminatedCents), "ember");

  const screen = h(
    "div",
    { class: "dq-screen" },
    backdrop(),
    v.victory ? h("div", { class: "dq-backdrop", "aria-hidden": "true", style: "background:none" }, embers(24)) : null,
    h(
      "main",
      { class: "dq-container" },
      h("div", { class: "dq-topbar" }, h("span"), button("Main Menu", "ghost", () => app.go("menu"), signal)),
      h(
        "header",
        { class: "dq-report-head" },
        summit(v.victory ? 1 : progress, v.victory),
        h("p", { class: "dq-eyebrow", style: "margin-top:16px" }, v.victory ? "The summit is yours" : "The climb continues"),
        h("h1", { class: "dq-h1" }, v.heading),
        h(
          "p",
          { class: "dq-lead", style: "margin-left:auto;margin-right:auto" },
          v.victory
            ? `Every debt is cleared after ${v.monthsCompleted} month${v.monthsCompleted === 1 ? "" : "s"}.`
            : `${formatCents(v.remainingDebtCents)} of debt still remains. Every month you keep paying moves you closer to the top.`,
        ),
      ),
      h(
        "div",
        { class: "dq-stack" },
        h(
          "div",
          { class: "dq-grid dq-grid--stats" },
          stat("Starting debt", formatCents(v.startingDebtCents)),
          stat("Remaining debt", formatCents(v.remainingDebtCents), v.remainingDebtCents > 0 ? "ember" : "gold"),
          net,
          stat("Months completed", String(v.monthsCompleted)),
          stat("Debts defeated", String(v.defeatedDebtNames.length)),
          stat("XP earned", v.xp.toLocaleString("en-US"), "gold"),
        ),
        h(
          "div",
          { class: "dq-grid dq-grid--2" },
          h(
            "section",
            { class: "dq-card" },
            h("p", { class: "dq-eyebrow" }, "Final rank"),
            h("p", { class: "dq-rank", style: "margin:0" }, v.rank),
            v.defeatedDebtNames.length
              ? h("p", { class: "dq-muted", style: "margin:8px 0 0" }, `Defeated: ${v.defeatedDebtNames.map(aliasText).join(", ")}`)
              : null,
          ),
          h(
            "section",
            { class: "dq-card" },
            h("p", { class: "dq-eyebrow" }, "Achievements"),
            v.achievementTitles.length
              ? h("ul", { class: "dq-badges" }, ...v.achievementTitles.map((t) => h("li", { class: "dq-badge" }, t)))
              : h("p", { class: "dq-muted", style: "margin:0" }, "No achievements yet. Try again and claim your first."),
          ),
        ),
        naviPanel([v.playToPlan]),
        h(
          "div",
          { class: "dq-row" },
          button("Start Your Real Life Journey", "primary", () => app.go("realLife"), signal, { class: "dq-btn--lg" }),
          button("Play Again", "secondary", () => app.beginJourney(), signal),
          button("Main Menu", "ghost", () => app.go("menu"), signal),
        ),
      ),
    ),
  );
  root.append(screen);
};
