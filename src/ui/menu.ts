import type { Screen } from "./navigation";
import { LOGO_URL } from "./shared/assets";
import { backdrop } from "./shared/backdrop";
import { button, h } from "./shared/dom";
import { openHowToPlay } from "./shared/tutorial";

export const TAGLINE = "Every decision is a step forward.";

export const menuScreen: Screen = (root, app, signal) => {
  // No save/load exists in the session module, so there is no "Continue Journey" option.
  const title = LOGO_URL
    ? h("h1", { class: "dq-title" }, h("img", { class: "dq-logo", src: LOGO_URL, alt: "DebtQuest" }))
    : h("h1", { class: "dq-wordmark" }, "DebtQuest");

  root.append(
    h(
      "div",
      { class: "dq-screen" },
      backdrop({ embers: true }),
      h(
        "main",
        { class: "dq-menu" },
        h(
          "div",
          { class: "dq-menu__inner" },
          title,
          h("p", { class: "dq-tagline" }, TAGLINE),
          h(
            "nav",
            { class: "dq-menu__actions", "aria-label": "Main menu" },
            button("Start Adventure", "primary", () => app.go("intro"), signal, { class: "dq-btn--lg" }),
            button("Real Life Mode", "secondary", () => app.go("realLife"), signal, { class: "dq-btn--lg" }),
            button("How to Play", "ghost", () => openHowToPlay(root, signal), signal),
          ),
        ),
      ),
      h("p", { class: "dq-attribution" }, "A Debt Navigator experience"),
    ),
  );
};
