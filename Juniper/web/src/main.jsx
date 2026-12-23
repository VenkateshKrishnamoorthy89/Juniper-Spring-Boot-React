import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  start,
  list,
  save,
  remove,
  today,
  dateLabel,
  api,
  warn,
} from "./session";
const seed = [
  ["Studio payroll", "Salary", 4800, "Income"],
  ["Apartment rent", "Housing", 1580],
  ["Farmers market", "Groceries", 129.45],
  ["GO Transit", "Transport", 87.5],
  ["Weekend pottery class", "Leisure", 165],
  ["Dinner with friends", "Dining", 78.25],
  ["Design contract", "Freelance", 620, "Income"],
  ["Fresh produce", "Groceries", 68.9],
  ["Internet", "Utilities", 65, "Bill"],
  ["Phone plan", "Utilities", 42, "Bill", 3],
].map(([title, category, amount, kind = "Expense", offset], i) => ({
  title,
  category,
  amount,
  kind,
  eventDate:
    kind === "Bill"
      ? today(offset)
      : today(-Math.min(+today().slice(-2) - 1, 8 - i)),
}));
const cash = (n) =>
  n.toLocaleString("en-CA", { style: "currency", currency: "CAD" });
const colors = [
  "#116853",
  "#e7ab52",
  "#85bdae",
  "#bb94e2",
  "#e48369",
  "#7b91d3",
];
function Spending({ report }) {
  let angle = 0;
  const parts = Object.entries(report.spending).sort((a, b) => b[1] - a[1]);
  const background = parts.length
    ? "conic-gradient(" +
      parts
        .map(([, v], i) => {
          const from = angle;
          angle += (v / report.expenses) * 360;
          return (
            colors[i % colors.length] + " " + from + "deg " + angle + "deg"
          );
        })
        .join(",") +
      ")"
    : "#ecefea";
  return (
    <article>
      <h3>Spending by category</h3>
      <div className="ring" style={{ background }}>
        <strong>{cash(report.expenses)}</strong>
      </div>
      {parts.map(([category, v], i) => (
        <p className="row" key={category}>
          <span>
            <b
              className="dot"
              style={{ background: colors[i % colors.length] }}
            />
            {category}
          </span>
          <strong>{cash(v)}</strong>
        </p>
      ))}
    </article>
  );
}
function download(rows, month) {
  const quote = (value) => {
    let s = String(value);
    if (/^[\s]*[=+@-]|^[\t\r\n]/.test(s)) s = "'" + s;
    return '"' + s.replaceAll('"', '""') + '"';
  };
  const csv = [
    ["Date", "Description", "Category", "Type", "CAD"],
    ...rows.map((t) => [
      t.eventDate,
      t.title,
      t.category,
      t.kind,
      t.amount.toFixed(2),
    ]),
  ]
    .map((row) => row.map(quote).join(","))
    .join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8" }),
  );
  link.download = "juniper-" + month + ".csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
function Dashboard() {
  const [month, setMonth] = useState(today().slice(0, 7)),
    [data, setData] = useState(null),
    [revision, refresh] = useState(0);
  const [draft, edit] = useState(null),
    [busy, setBusy] = useState(false),
    [query, search] = useState("");
  useEffect(() => {
    let current = true;
    Promise.all([list(), api("/api/items/report?month=" + month)])
      .then(([all, report]) => {
        if (current) setData({ all, report, month });
      })
      .catch((e) => warn(e.message));
    return () => {
      current = false;
    };
  }, [month, revision]);
  async function commit(item, deleting = false) {
    if (busy) return;
    setBusy(true);
    try {
      if (deleting) {
        if (!confirm("Delete this record?")) return;
        await remove(item.id);
      } else {
        await save(item);
        setMonth(item.eventDate.slice(0, 7));
      }
      edit((current) => (current === draft ? null : current));
      refresh((v) => v + 1);
    } catch (e) {
      warn(e.message);
    } finally {
      setBusy(false);
    }
  }
  if (!data) return <p>Loading your dashboard…</p>;
  const { all, report } = data;
  const rows = all
    .filter(
      (t) =>
        t.eventDate.startsWith(data.month) &&
        t.kind !== "Bill" &&
        (t.title + " " + t.category)
          .toLowerCase()
          .includes(query.toLowerCase()),
    )
    .reverse();
  const bills = all.filter((t) => t.kind === "Bill");
  return (
    <>
      <div className="row heading">
        <div>
          <small>PERSONAL LEDGER / CAD</small>
          <h1>Overview</h1>
        </div>
        <div className="row">
          <input
            aria-label="Report month"
            type="month"
            value={month}
            onChange={(e) => e.target.value && setMonth(e.target.value)}
          />
          <button
            className="primary"
            onClick={() =>
              edit({
                title: "",
                category: "",
                amount: "",
                kind: "Expense",
                eventDate:
                  month === today().slice(0, 7) ? today() : month + "-01",
              })
            }
          >
            ＋ Add record
          </button>
        </div>
      </div>
      <section className="banner row">
        {[
          ["Net cash flow", report.income - report.expenses],
          ["↗ Income", report.income],
          ["↘ Expenses", report.expenses],
        ].map(([k, v]) => (
          <div key={k}>
            <small>{k}</small>
            <h2>{cash(v)}</h2>
          </div>
        ))}
      </section>
      <div className="dashboard">
        <div>
          <article>
            <div className="row">
              <h3>Transactions</h3>
              <button
                disabled={!rows.length}
                onClick={() => download(rows, data.month)}
              >
                ↓ Export CSV
              </button>
            </div>
            <input
              placeholder="Search by name or category…"
              aria-label="Search transactions"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
            {rows.map((t) => (
              <button
                key={t.id}
                className="transaction row"
                onClick={() => edit(t)}
              >
                <span className="avatar">{t.title[0]}</span>
                <span>
                  {t.title}
                  <small>
                    {t.category} · {dateLabel(t.eventDate)}
                  </small>
                </span>
                <strong className={t.kind === "Income" ? "green" : ""}>
                  {t.kind === "Income" ? "+" : "−"}
                  {cash(t.amount)}
                </strong>
              </button>
            ))}
            {!rows.length && <p>No matching transactions this month.</p>}
          </article>
        </div>
        <aside>
          <Spending report={report} />
          <article>
            <h3>Unpaid bills · all dates</h3>
            {!bills.length && <p>No payments pending.</p>}
            {bills.map((t) => (
              <div key={t.id} className="row foot">
                <button className="plain" onClick={() => edit(t)}>
                  {t.title} · {cash(t.amount)}
                  <small className={t.eventDate <= today(3) ? "red" : ""}>
                    {t.eventDate < today()
                      ? "Overdue"
                      : t.eventDate === today()
                        ? "Due today"
                        : "Due " + dateLabel(t.eventDate)}
                  </small>
                </button>
                <button
                  disabled={busy}
                  onClick={() =>
                    commit({ ...t, kind: "Expense", eventDate: today() })
                  }
                >
                  Mark paid
                </button>
              </div>
            ))}
          </article>
        </aside>
      </div>
      {draft && (
        <div
          className="overlay"
          onKeyDown={(e) => e.key === "Escape" && edit(null)}
        >
          <form
            role="dialog"
            aria-label="Record details"
            onSubmit={(e) => {
              e.preventDefault();
              commit({ ...draft, amount: Number(draft.amount) });
            }}
            onChange={(e) => setDraftField(e.target)}
          >
            <div className="row">
              <h2>{draft.id ? "Edit" : "Add"} record</h2>
              <button
                aria-label="Close"
                type="button"
                onClick={() => edit(null)}
              >
                ×
              </button>
            </div>
            <label>
              Type
              <select name="kind" defaultValue={draft.kind}>
                <option>Income</option>
                <option>Expense</option>
                <option>Bill</option>
              </select>
            </label>
            <label>
              Description
              <input
                autoFocus
                required
                name="title"
                maxLength="90"
                defaultValue={draft.title}
              />
            </label>
            <label>
              Amount (CAD)
              <input
                required
                name="amount"
                type="number"
                min="0.01"
                max="999999999.99"
                step="0.01"
                defaultValue={draft.amount}
              />
            </label>
            <label>
              Category
              <input
                required
                name="category"
                list="cats"
                maxLength="32"
                defaultValue={draft.category}
              />
            </label>
            <datalist id="cats">
              {Array.from(new Set(all.map((t) => t.category))).map((c) => (
                <option key={c}>{c}</option>
              ))}
            </datalist>
            <label>
              {draft.kind === "Bill" ? "Due date" : "Transaction date"}
              <input
                required
                type="date"
                name="eventDate"
                defaultValue={draft.eventDate}
              />
            </label>
            <div className="row">
              {draft.id && (
                <button
                  type="button"
                  className="red"
                  onClick={() => commit(draft, true)}
                >
                  Delete
                </button>
              )}
              <button disabled={busy} className="primary">
                Save record
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
  function setDraftField(field) {
    edit({ ...draft, [field.name]: field.value });
  }
}
start(seed, () =>
  createRoot(document.querySelector("app-root")).render(<Dashboard />),
).catch((e) => warn(e.message));
