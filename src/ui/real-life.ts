import { formatCents } from "../lib/finance/engine";
import type { Screen } from "./navigation";
import { MAX_DEBTS, runPlan, validate } from "./real-life-model";
import type { DebtInput, RealLifeResult, StrategyOutcome } from "./real-life-model";
import { backdrop } from "./shared/backdrop";
import { button, h, naviPanel, stat } from "./shared/dom";
import { waitlistPanel } from "./shared/waitlist-panel";

export const DISCLAIMER = "Educational projections only. Results depend on your actual financial circumstances.";

const months = (n: number) => `${n} month${n === 1 ? "" : "s"}`;
const duration = (n: number) => {
  const y = Math.floor(n / 12);
  const m = n % 12;
  if (!y) return months(n);
  return `${y} yr${y === 1 ? "" : "s"}${m ? ` ${m} mo` : ""} (${n} months)`;
};

export const realLifeScreen: Screen = (root, app, signal) => {
  let rowSeq = 0;
  const list = h("div", { class: "dq-stack", style: "gap:10px" });
  const formError = h("p", { class: "dq-error", role: "alert" });
  const results = h("div", { class: "dq-stack", "aria-live": "polite" });

  const budgetInput = h("input", {
    class: "dq-input",
    id: "dq-budget",
    inputmode: "decimal",
    autocomplete: "off",
    placeholder: "400",
    "aria-describedby": "dq-budget-err",
  });
  const budgetError = h("p", { class: "dq-error", id: "dq-budget-err" });

  interface Row {
    el: HTMLElement;
    inputs: Record<keyof DebtInput, HTMLInputElement>;
    errors: Record<keyof DebtInput, HTMLElement>;
  }
  const rows: Row[] = [];

  const addBtn = button("+ Add debt", "secondary", () => addRow(), signal);

  function field(rowId: number, key: keyof DebtInput, label: string, placeholder: string, numeric: boolean) {
    const id = `dq-${key}-${rowId}`;
    const input = h("input", {
      class: "dq-input",
      id,
      placeholder,
      autocomplete: "off",
      inputmode: numeric ? "decimal" : null,
      maxlength: key === "name" ? 40 : 20,
      "aria-describedby": `${id}-err`,
    });
    const err = h("p", { class: "dq-error", id: `${id}-err` });
    return { wrap: h("div", { class: "dq-field" }, h("label", { class: "dq-label", for: id }, label), input, err), input, err };
  }

  function syncButtons() {
    addBtn.disabled = rows.length >= MAX_DEBTS;
    for (const r of rows) {
      const remove = r.el.querySelector<HTMLButtonElement>("[data-remove]")!;
      remove.disabled = rows.length <= 1;
    }
  }

  function addRow(preset?: Partial<DebtInput>) {
    if (rows.length >= MAX_DEBTS) return;
    const id = ++rowSeq;
    const name = field(id, "name", "Debt name", "Credit card", false);
    const balance = field(id, "balance", "Balance ($)", "2500", true);
    const apr = field(id, "apr", "APR (%)", "19.99", true);
    const minimum = field(id, "minimum", "Minimum ($/mo)", "75", true);
    const row: Row = {
      el: h("div", { class: "dq-debt-row", role: "group", "aria-label": `Debt ${id}` }),
      inputs: { name: name.input, balance: balance.input, apr: apr.input, minimum: minimum.input },
      errors: { name: name.err, balance: balance.err, apr: apr.err, minimum: minimum.err },
    };
    if (preset) for (const k of Object.keys(preset) as Array<keyof DebtInput>) row.inputs[k].value = preset[k] ?? "";
    const remove = button(
      "Remove",
      "ghost",
      () => {
        if (rows.length <= 1) return;
        rows.splice(rows.indexOf(row), 1);
        row.el.remove();
        syncButtons();
        rows[0]?.inputs.name.focus();
      },
      signal,
      { "data-remove": true, "aria-label": `Remove debt ${id}` },
    );
    row.el.append(name.wrap, balance.wrap, apr.wrap, minimum.wrap, remove);
    rows.push(row);
    list.append(row.el);
    syncButtons();
    if (!preset) name.input.focus();
  }

  function showErrors(result: ReturnType<typeof validate>) {
    rows.forEach((r, i) => {
      for (const key of Object.keys(r.inputs) as Array<keyof DebtInput>) {
        const msg = result.debtErrors[i]?.[key] ?? "";
        r.errors[key].textContent = msg;
        r.inputs[key].setAttribute("aria-invalid", msg ? "true" : "false");
      }
    });
    budgetError.textContent = result.budgetError ?? "";
    budgetInput.setAttribute("aria-invalid", result.budgetError ? "true" : "false");
    formError.textContent = result.formError ?? (result.ok ? "" : "Please fix the highlighted fields.");
  }

  const form = h("form", { class: "dq-stack", novalidate: true });
  form.addEventListener(
    "submit",
    (e) => {
      e.preventDefault();
      const input = rows.map((r) => ({
        name: r.inputs.name.value,
        balance: r.inputs.balance.value,
        apr: r.inputs.apr.value,
        minimum: r.inputs.minimum.value,
      }));
      const v = validate(input, budgetInput.value);
      showErrors(v);
      if (!v.ok) {
        results.replaceChildren();
        form.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus();
        return;
      }
      renderResults(runPlan(v.debts, v.budgetCents), v.budgetCents);
      results.scrollIntoView({ behavior: "smooth", block: "start" });
    },
    { signal },
  );

  function strategyCard(title: string, tag: string, o: StrategyOutcome, best: boolean) {
    return h(
      "section",
      { class: `dq-card${best ? " dq-card--accent" : ""}` },
      h(
        "div",
        { class: "dq-strategy__head" },
        h("h3", { class: "dq-h3" }, title),
        best ? h("span", { class: "dq-tag" }, "Less interest") : null,
      ),
      h("p", { class: "dq-small", style: "margin:0 0 12px" }, tag),
      o.paidOff
        ? h(
            "div",
            { class: "dq-grid dq-grid--stats" },
            stat("Debt-free in", duration(o.months), "gold"),
            stat("Total interest", formatCents(o.totalInterestCents), "ember"),
            stat("Total paid", formatCents(o.totalPaidCents)),
          )
        : h(
            "p",
            { class: "dq-notice dq-notice--danger", style: "margin:0" },
            `At this budget the balance is not paid off within ${duration(o.months)} (the projection limit). Interest is outpacing repayments.`,
          ),
    );
  }

  function renderResults(r: RealLifeResult, budgetCents: number) {
    results.replaceChildren();
    const head = h("div", {}, h("p", { class: "dq-eyebrow" }, "Your projection"), h("h2", { class: "dq-h2" }, "Snowball vs. Avalanche"));

    if (!r.coversMinimums) {
      results.append(
        head,
        h(
          "div",
          { class: "dq-notice dq-notice--danger" },
          h("strong", {}, "This budget can't cover your minimum payments. "),
          `Minimums total ${formatCents(r.minimumsTotalCents)}/mo but your budget is ${formatCents(budgetCents)}/mo, so no payoff projection is possible.`,
        ),
        naviPanel(r.naviLines),
        h("p", { class: "dq-small" }, DISCLAIMER),
      );
      return;
    }

    const avalancheBest = r.bothPayOff && r.interestSavedCents > 0;
    const snowballBest = r.bothPayOff && r.interestSavedCents < 0;
    const diff: string[] = [];
    if (r.bothPayOff) {
      if (r.interestSavedCents > 0) diff.push(`Avalanche saves ${formatCents(r.interestSavedCents)} in interest.`);
      else if (r.interestSavedCents < 0) diff.push(`Snowball saves ${formatCents(-r.interestSavedCents)} in interest.`);
      else diff.push("Both strategies cost the same total interest.");
      if (r.monthsDifference > 0) diff.push(`Avalanche finishes ${months(r.monthsDifference)} sooner.`);
      else if (r.monthsDifference < 0) diff.push(`Snowball finishes ${months(-r.monthsDifference)} sooner.`);
      else diff.push("Both finish in the same month.");
    }

    results.append(
      head,
      r.bothPayOff
        ? h(
            "div",
            { class: "dq-notice dq-notice--ok" },
            h("strong", {}, "Your budget covers every minimum. "),
            `${formatCents(budgetCents)}/mo vs. ${formatCents(r.minimumsTotalCents)}/mo in minimums. ${diff.join(" ")}`,
          )
        : h(
            "div",
            { class: "dq-notice dq-notice--danger" },
            h("strong", {}, "Your budget covers the minimums, but not enough to clear the debt. "),
            "Try a higher monthly budget, or talk to your lenders about lower rates or a hardship plan.",
          ),
      h(
        "div",
        { class: "dq-grid dq-grid--2" },
        strategyCard("Snowball", "Smallest balance first: quick wins.", r.snowball, snowballBest),
        strategyCard("Avalanche", "Highest APR first: least interest.", r.avalanche, avalancheBest),
      ),
      ...(r.naviLines.length ? [naviPanel(r.naviLines)] : []),
      h("p", { class: "dq-small" }, DISCLAIMER),
    );
  }

  form.append(
    h(
      "section",
      { class: "dq-card dq-stack" },
      h("h2", { class: "dq-h3" }, "Your debts"),
      list,
      h("div", {}, addBtn),
    ),
    h(
      "section",
      { class: "dq-card dq-stack" },
      h("h2", { class: "dq-h3" }, "Monthly repayment budget"),
      h(
        "div",
        { class: "dq-field", style: "max-width:280px" },
        h("label", { class: "dq-label", for: "dq-budget" }, "Total you can put toward debt each month ($)"),
        budgetInput,
        budgetError,
      ),
    ),
    formError,
    h("div", { class: "dq-row" }, h("button", { type: "submit", class: "dq-btn dq-btn--primary dq-btn--lg" }, "Calculate my plan")),
  );

  root.append(
    h(
      "div",
      { class: "dq-screen" },
      backdrop(),
      h(
        "main",
        { class: "dq-container dq-stack", style: "gap:24px" },
        h("div", { class: "dq-topbar", style: "margin:0" }, h("p", { class: "dq-eyebrow", style: "margin:0" }, "Real Life Mode"), button("Main Menu", "ghost", () => app.go("menu"), signal)),
        h(
          "header",
          {},
          h("h1", { class: "dq-h1" }, "Plan your real climb"),
          h(
            "p",
            { class: "dq-lead" },
            "Enter your debts and what you can pay each month. Everything stays in this browser: no bank connection, no account.",
          ),
        ),
        form,
        results,
        waitlistPanel(signal),
        h("p", { class: "dq-small" }, DISCLAIMER),
      ),
    ),
  );

  addRow({});
};
