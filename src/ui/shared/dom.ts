// Tiny DOM builder. Text is always set via text nodes (never innerHTML), so user-typed
// strings such as debt names cannot inject markup.

type Child = Node | string | number | null | undefined | false;
type Attrs = Record<string, string | number | boolean | null | undefined>;

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Attrs = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === false || value == null) continue;
    el.setAttribute(key, value === true ? "" : String(value));
  }
  append(el, ...children);
  return el;
}

export function append(parent: Node, ...children: Child[]): void {
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    parent.appendChild(typeof c === "string" || typeof c === "number" ? document.createTextNode(String(c)) : c);
  }
}

export function button(
  label: string,
  variant: "primary" | "secondary" | "ghost",
  onClick: () => void,
  signal: AbortSignal,
  extra: Attrs = {},
): HTMLButtonElement {
  const cls = ["dq-btn", `dq-btn--${variant}`, extra.class].filter(Boolean).join(" ");
  const el = h("button", { type: "button", ...extra, class: cls }, label);
  el.addEventListener("click", onClick, { signal });
  return el;
}

export function stat(label: string, value: string, tone?: "gold" | "ember"): HTMLElement {
  return h(
    "div",
    { class: `dq-stat${tone ? ` dq-stat--${tone}` : ""}` },
    h("div", { class: "dq-stat__label" }, label),
    h("div", { class: "dq-stat__value" }, value),
  );
}

export function naviPanel(lines: string[], heading = "Navi says"): HTMLElement {
  return h(
    "div",
    { class: "dq-card dq-card--raised dq-navi", role: "note", "aria-label": heading },
    h("div", { class: "dq-navi__mark", "aria-hidden": "true" }, "N"),
    h(
      "div",
      {},
      h("p", { class: "dq-eyebrow" }, heading),
      h("ul", {}, ...lines.map((l) => h("li", {}, l))),
    ),
  );
}
