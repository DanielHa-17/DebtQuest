import { GRADUATE } from "../data/scenario";
import { formatCents } from "../lib/finance/engine";
import { budgetFor } from "../lib/game/state";
import { initialGameState } from "../data/scenario";
import { aliasFor } from "./battle/characters";
import type { Screen } from "./navigation";
import { GRADUATE_ART_URL } from "./shared/assets";
import { backdrop } from "./shared/backdrop";
import { button, h, stat } from "./shared/dom";
import { tutorialList } from "./shared/tutorial";

const formatApr = (bp: number) => `${(bp / 100).toFixed(bp % 100 === 0 ? 0 : 2)}% APR`;

export const introScreen: Screen = (root, app, signal) => {
  // Every number comes from the same initial state startSession() will use.
  const state = initialGameState();
  const budget = budgetFor(state);
  const name = `The ${GRADUATE.name}`;

  const portrait = h(
    "div",
    { class: "dq-portrait" },
    GRADUATE_ART_URL
      ? h("img", { src: GRADUATE_ART_URL, alt: `${name}, a hooded traveller` })
      : h("div", { class: "dq-portrait__name" }, name),
  );

  root.append(
    h(
      "div",
      { class: "dq-screen" },
      backdrop(),
      h(
        "main",
        { class: "dq-container" },
        h(
          "div",
          { class: "dq-topbar" },
          h("p", { class: "dq-eyebrow", style: "margin:0" }, "Choose your path"),
          button("Main Menu", "ghost", () => app.go("menu"), signal),
        ),
        h(
          "div",
          { class: "dq-hero" },
          portrait,
          h(
            "div",
            { class: "dq-stack" },
            h(
              "div",
              {},
              h("p", { class: "dq-eyebrow" }, "Your character"),
              h("h1", { class: "dq-h1" }, name),
              h(
                "p",
                { class: "dq-lead" },
                `Fresh out of school with ${formatCents(state.startingDebtCents)} of debt. Your goal: defeat every debt, one month at a time, without running out of money for the essentials.`,
              ),
            ),
            h(
              "div",
              { class: "dq-grid dq-grid--stats" },
              stat("Monthly income", formatCents(state.incomeCents)),
              stat("Starting debt", formatCents(state.startingDebtCents), "ember"),
              stat("Repayment budget", `${formatCents(budget)}/mo`, "gold"),
              stat("Emergency savings", formatCents(state.emergencyFundCents)),
            ),
            h(
              "div",
              {},
              h("h2", { class: "dq-h3", style: "margin-bottom:8px" }, "Debts you will face"),
              h(
                "ul",
                { class: "dq-foes" },
                ...state.debts.map((d) =>
                  h(
                    "li",
                    {},
                    h("span", {}, aliasFor(d.id)),
                    h(
                      "span",
                      { class: "dq-num dq-muted" },
                      `${formatCents(d.balanceCents)} · ${formatApr(d.aprBasisPoints)} · min ${formatCents(d.minimumPaymentCents)}`,
                    ),
                  ),
                ),
              ),
            ),
            h(
              "section",
              { class: "dq-card", "aria-labelledby": "dq-tut" },
              h("h2", { class: "dq-h3", id: "dq-tut" }, "How the battle works"),
              tutorialList(),
            ),
            h(
              "div",
              { class: "dq-row" },
              button("Begin Journey", "primary", () => app.beginJourney(), signal, { class: "dq-btn--lg" }),
              button("Back", "secondary", () => app.go("menu"), signal),
            ),
          ),
        ),
      ),
    ),
  );
};
