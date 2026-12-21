"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CaretDown, CaretLeft, CaretRight, CheckCircle, ClipboardText,
  CurrencyCircleDollar, Leaf, ListChecks, Plant, Plus, ShareNetwork,
  TrendUp, WarningCircle, X,
} from "@phosphor-icons/react";

type RecordKind = "Harvest" | "Payment" | "Expense" | "Spray" | "Challenge";

type FarmRecord = {
  id: string;
  kind: RecordKind;
  title: string;
  detail: string;
  amount?: number;
  date: string;
  greenhouse: string;
  demo?: boolean;
};

type Greenhouse = {
  id: string;
  name: string;
  owner: string;
  crop: string;
  size?: string;
  plantingDate?: string;
  expectedHarvestDate?: string;
};

type Transaction = {
  id: string;
  type: "Income" | "Expense";
  title: string;
  description: string;
  category: string;
  amount: number;
  date: string;
  greenhouse?: string;
};


const navItems = [
  ["Dashboard", "GridFour"], ["Greenhouses", "Plant"], ["Crops", "Leaf"],
  ["Transactions", "Wallet"], ["Expenses", "Receipt"], ["Harvest Records", "Plant"],
  ["Reports", "ChartBar"], ["Settings", "Gear"], ["Profile", "Users"],
] as const;

function IconFor({ name }: { name: string }) {
  const props = { size: 19, weight: "duotone" as const };
  if (name === "Plant") return <Plant {...props} />;
  if (name === "Plant") return <Plant {...props} />;
  if (name === "Wallet") return <CurrencyCircleDollar {...props} />;
  if (name === "Receipt") return <ClipboardText {...props} />;
  if (name === "Warning") return <WarningCircle {...props} />;
  if (name === "ChartBar") return <TrendUp {...props} />;
  if (name === "Gear") return <ListChecks {...props} />;
  if (name === "Users") return <ListChecks {...props} />;
  if (name === "Drop") return <Leaf {...props} />;
  return <span className="grid-icon" />;
}

export default function Home() {
  const [active, setActive] = useState("Dashboard");
  const [records, setRecords] = useState<FarmRecord[]>([]);
  const [modal, setModal] = useState<RecordKind | null>(null);
  const [monthOffset, setMonthOffset] = useState(0);
  const [toast, setToast] = useState("");
  const [sharedRecord, setSharedRecord] = useState<FarmRecord | null>(null);
  const [greenhouses, setGreenhouses] = useState<Greenhouse[]>([]);
  const [harvestKg, setHarvestKg] = useState(0);
  const [pricePerKg, setPricePerKg] = useState(0);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [transactionTypeFilter, setTransactionTypeFilter] = useState("All");
  const [transactionSearch, setTransactionSearch] = useState("");

  useEffect(() => {
    const stored = window.localStorage.getItem("biwotts-records");
    if (stored) {
      const savedRecords = JSON.parse(stored) as FarmRecord[];
      setRecords(savedRecords.filter((record) => !record.demo));
    }

    const storedGreenhouses = window.localStorage.getItem("biwotts-greenhouses");
    if (storedGreenhouses) setGreenhouses(JSON.parse(storedGreenhouses));

    const storedTransactions = window.localStorage.getItem("biwotts-transactions");
    if (storedTransactions) setTransactions(JSON.parse(storedTransactions));

    const params = new URLSearchParams(window.location.search);
    const encoded = params.get("record");
    if (encoded) {
      try { setSharedRecord(JSON.parse(atob(encoded))); } catch { setSharedRecord(null); }
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem("biwotts-records", JSON.stringify(records));
  }, [records]);

  useEffect(() => {
    window.localStorage.setItem("biwotts-greenhouses", JSON.stringify(greenhouses));
  }, [greenhouses]);

  useEffect(() => {
    window.localStorage.setItem("biwotts-transactions", JSON.stringify(transactions));
  }, [transactions]);

  const calendar = useMemo(() => {
    const now = new Date();
    const base = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
    const start = new Date(base.getFullYear(), base.getMonth(), 1);
    const startDay = start.getDay();
    const daysInMonth = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
    const cells: (number | null)[] = Array(startDay).fill(null);
    for (let day = 1; day <= daysInMonth; day++) cells.push(day);
    while (cells.length % 7) cells.push(null);
    return { base, cells };
  }, [monthOffset]);

  function addRecord(kind: RecordKind, form: FormData) {
    const title = String(form.get("title") || kind);
    const greenhouse = String(form.get("greenhouse") || "");
    const date = String(form.get("date") || new Date().toISOString().slice(0, 10));
    const amountValue = kind === "Harvest" ? harvestKg * pricePerKg : Number(form.get("amount"));
    const record: FarmRecord = {
      id: `${kind.toLowerCase()}-${Date.now()}`,
      kind,
      title,
      detail: kind === "Harvest"
        ? `${harvestKg} kg · KES ${pricePerKg}/kg${String(form.get("detail") || "") ? ` · ${String(form.get("detail"))}` : ""}`
        : String(form.get("detail") || greenhouse),
      amount: Number.isFinite(amountValue) && amountValue > 0 ? amountValue : undefined,
      date,
      greenhouse,
    };
    setRecords((current) => [record, ...current]);
    setModal(null);
    setHarvestKg(0);
    setPricePerKg(0);
    setToast(`${kind} recorded`);
    window.setTimeout(() => setToast(""), 2600);
  }

  function shareRecord(record: FarmRecord) {
    const encoded = btoa(JSON.stringify(record));
    const url = `${window.location.origin}${window.location.pathname}?record=${encodeURIComponent(encoded)}`;
    navigator.clipboard?.writeText(url);
    setToast("Share link copied");
    window.setTimeout(() => setToast(""), 2600);
  }

  const moneyReceived = transactions
    .filter((transaction) => transaction.type === "Income")
    .reduce((total, transaction) => total + transaction.amount, 0);
  const expenses = transactions
    .filter((transaction) => transaction.type === "Expense")
    .reduce((total, transaction) => total + transaction.amount, 0);
  const netProfit = moneyReceived - expenses;
  const harvestKgTotal = records
    .filter((record) => record.kind === "Harvest")
    .reduce((total, record) => {
      const match = record.detail.match(/([\d.]+) kg/i);
      return total + (match ? Number(match[1]) : 0);
    }, 0);

  const filteredTransactions = transactions
    .filter((transaction) => transactionTypeFilter === "All" || transaction.type === transactionTypeFilter)
    .filter((transaction) => {
      const query = transactionSearch.toLowerCase();
      return !query || `${transaction.title} ${transaction.description} ${transaction.category}`.toLowerCase().includes(query);
    })
    .sort((a, b) => b.date.localeCompare(a.date));

  const chartMonths = Array.from({ length: 6 }, (_, index) => {
    const date = new Date();
    date.setMonth(date.getMonth() - (5 - index));
    const month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    const label = date.toLocaleDateString("en-US", { month: "short" });
    const income = transactions.filter((transaction) => transaction.type === "Income" && transaction.date.startsWith(month)).reduce((total, transaction) => total + transaction.amount, 0);
    const expense = transactions.filter((transaction) => transaction.type === "Expense" && transaction.date.startsWith(month)).reduce((total, transaction) => total + transaction.amount, 0);
    return { label, income, expense };
  });

  function saveTransaction(form: FormData) {
    const type = String(form.get("type")) as "Income" | "Expense";
    const title = String(form.get("title") || "").trim();
    const description = String(form.get("description") || "").trim();
    const category = String(form.get("category") || "").trim();
    const date = String(form.get("date") || "");
    const amount = Number(form.get("amount"));
    if (!title || !category || !date || !Number.isFinite(amount) || amount <= 0) {
      setToast("Enter all required transaction details");
      window.setTimeout(() => setToast(""), 2600);
      return;
    }
    const transaction: Transaction = {
      id: editingTransaction?.id || `transaction-${Date.now()}`,
      type,
      title,
      description,
      category,
      date,
      amount,
      greenhouse: String(form.get("greenhouse") || "") || undefined,
    };
    setTransactions((current) => editingTransaction
      ? current.map((item) => item.id === editingTransaction.id ? transaction : item)
      : [transaction, ...current]);
    setEditingTransaction(null);
    setToast(editingTransaction ? "Transaction updated" : "Transaction recorded");
    window.setTimeout(() => setToast(""), 2600);
  }

  if (sharedRecord) {
    return (
      <main className="shared-page">
        <div className="shared-card">
          <div className="brand-mark"><Leaf weight="fill" /></div>
          <p className="eyebrow">SHARED RECORD</p>
          <h1>{sharedRecord.title}</h1>
          <p>{sharedRecord.detail}</p>
          <dl>
            <div><dt>Type</dt><dd>{sharedRecord.kind}</dd></div>
            <div><dt>Date</dt><dd>{sharedRecord.date}</dd></div>
            <div><dt>Greenhouse</dt><dd>{sharedRecord.greenhouse}</dd></div>
            {sharedRecord.amount !== undefined && <div><dt>Amount</dt><dd>KES {sharedRecord.amount.toLocaleString()}</dd></div>}
          </dl>
          <button className="primary-button" onClick={() => setSharedRecord(null)}>Open manager</button>
        </div>
      </main>
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><Leaf weight="fill" /></div>
          <div><strong>BIWOTTS</strong><span>GREENHOUSE MANAGER</span></div>
        </div>

        <nav aria-label="Main navigation">
          {navItems.map(([label, icon]) => (
            <button
              key={label}
              className={active === label ? "nav-item active" : "nav-item"}
              onClick={() => setActive(label)}
            >
              <IconFor name={icon} />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="farm-profile">
          <div className="avatar">BK</div>
          <div><strong>Biwotts Farm</strong><span>Owner account</span></div>
          <CaretDown size={16} />
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <p className="eyebrow">MONDAY, 21 DECEMBER</p>
            <h1>{active === "Dashboard" ? "Overview" : active}</h1>
          </div>
          <button className="primary-button" onClick={() => setEditingTransaction({ id: "", type: "Income", title: "", description: "", category: "", amount: 0, date: new Date().toISOString().slice(0, 10) })}><Plus size={18} weight="bold" /> Add transaction</button>
        </header>

        {active === "Dashboard" ? (
          <>
            <section className="welcome">
              <div className="welcome-photo" aria-label="Green cucumber plants growing inside a greenhouse">
                <div className="leaf-vines"><span /><span /><span /><span /></div>
              </div>
              <div className="welcome-copy">
                <p className="eyebrow">TODAY AT THE FARM</p>
                <h2>Good morning, Biwotts.</h2>
                <p>Keep this week organised and record work while it is fresh.</p>
                <div className="welcome-meta"><span><CheckCircle weight="fill" /> {records.length} records logged</span><span><Plant weight="fill" /> {greenhouses.length} greenhouses</span></div>
              </div>
            </section>

            <section className="quick-actions" aria-label="Quick actions">
              {(["Harvest", "Expense", "Spray", "Challenge"] as RecordKind[]).map((kind) => (
                <button key={kind} onClick={() => setModal(kind)}>
                  {kind === "Harvest" ? <Plant /> : kind === "Expense" ? <CurrencyCircleDollar /> : kind === "Spray" ? <Leaf /> : <WarningCircle />}
                  <span>{kind === "Spray" ? "Schedule spray" : `Add ${kind.toLowerCase()}`}</span>
                </button>
              ))}
            </section>

            <section className="metrics" aria-label="Farm summary">
              <article><div className="metric-icon green"><CurrencyCircleDollar weight="duotone" /></div><div><p>Money received</p><strong>KES {moneyReceived.toLocaleString()}</strong><span className="positive">Payments recorded</span></div></article>
              <article><div className="metric-icon gold"><ClipboardText weight="duotone" /></div><div><p>Expenses</p><strong>KES {expenses.toLocaleString()}</strong><span>Paid expenses</span></div></article>
              <article><div className="metric-icon blue"><TrendUp weight="duotone" /></div><div><p>Net cash profit</p><strong>KES {netProfit.toLocaleString()}</strong><span className="positive">Cash received − expenses</span></div></article>
              <article><div className="metric-icon coral"><Plant weight="duotone" /></div><div><p>Harvested</p><strong>{harvestKgTotal.toLocaleString()} kg</strong><span>Recorded quantity</span></div></article>
            </section>

            <section className="content-grid">
              <article className="panel activity-panel">
                <div className="panel-header"><div><p className="eyebrow">LATEST UPDATES</p><h2>Recent activity</h2></div><button className="text-button">View all <CaretRight /></button></div>
                <div className="activity-list">
                  {records.slice(0, 5).map((record) => (
                    <div className="activity-row" key={record.id}>
                      <div className={`record-icon ${record.kind.toLowerCase()}`}>
                        {record.kind === "Harvest" ? <Plant /> : record.kind === "Expense" ? <CurrencyCircleDollar /> : record.kind === "Spray" ? <Leaf /> : <WarningCircle />}
                      </div>
                      <div className="record-copy"><strong>{record.title}</strong><span>{record.detail} · {record.date}</span></div>
                      {record.amount !== undefined && <strong className="amount">KES {record.amount.toLocaleString()}</strong>}
                      <button className="icon-button" aria-label={`Share ${record.title}`} onClick={() => shareRecord(record)}><ShareNetwork /></button>
                    </div>
                  ))}
                </div>
              </article>

              <article className="panel calendar-panel">
                <div className="panel-header">
                  <div><p className="eyebrow">FARM CALENDAR</p><h2>{calendar.base.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</h2></div>
                  <div className="calendar-controls"><button aria-label="Previous month" onClick={() => setMonthOffset((value) => value - 1)}><CaretLeft /></button><button aria-label="Next month" onClick={() => setMonthOffset((value) => value + 1)}><CaretRight /></button></div>
                </div>
                <div className="calendar">
                  {["S", "M", "T", "W", "T", "F", "S"].map((day, index) => <span className="weekday" key={`${day}-${index}`}>{day}</span>)}
                  {calendar.cells.map((day, index) => {
                    const dateKey = day ? `${calendar.base.getFullYear()}-${String(calendar.base.getMonth() + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}` : "";
                    const hasRecord = day && records.some((record) => record.date === dateKey);
                    return <button key={index} className={day ? "calendar-day" : "calendar-day empty"} disabled={!day}>{day}{hasRecord && <i />}</button>;
                  })}
                </div>
              </article>
            </section>

            <section className="panel chart-panel">
              <div className="panel-header"><div><p className="eyebrow">FINANCIAL TREND</p><h2>Income and expenses</h2></div></div>
              <div className="bar-chart" aria-label="Monthly income and expense chart">
                {chartMonths.map((month) => {
                  const max = Math.max(...chartMonths.flatMap((item) => [item.income, item.expense]), 1);
                  return (
                    <div className="chart-column" key={month.label}>
                      <div className="chart-bars"><i className="income-bar" style={{ height: `${Math.max(6, (month.income / max) * 100)}%` }} /><i className="expense-bar" style={{ height: `${Math.max(6, (month.expense / max) * 100)}%` }} /></div>
                      <span>{month.label}</span>
                    </div>
                  );
                })}
              </div>
              <div className="chart-legend"><span><i className="income-key" /> Income</span><span><i className="expense-key" /> Expenses</span></div>
            </section>
          </>
        ) : active === "Transactions" || active === "Expenses" ? (
          <section className="transaction-view">
            <div className="transaction-toolbar">
              <div className="filter-tabs">
                {["All", "Income", "Expense"].map((type) => (
                  <button key={type} className={transactionTypeFilter === type || (active === "Expenses" && type === "Expense" && transactionTypeFilter === "Expense") ? "active" : ""} onClick={() => setTransactionTypeFilter(active === "Expenses" ? "Expense" : type)}>{type === "Expense" ? "Expenses" : type}</button>
                ))}
              </div>
              <input className="transaction-search" value={transactionSearch} onChange={(event) => setTransactionSearch(event.target.value)} placeholder="Search transactions" />
              <button className="primary-button" onClick={() => setEditingTransaction({ id: "", type: active === "Expenses" ? "Expense" : "Income", title: "", description: "", category: "", amount: 0, date: new Date().toISOString().slice(0, 10) })}><Plus /> Add transaction</button>
            </div>

            <div className="transaction-table-wrap">
              {filteredTransactions.length === 0 ? (
                <div className="greenhouse-empty">No transactions match this view.</div>
              ) : (
                <table className="transaction-table">
                  <thead><tr><th>Date</th><th>Description</th><th>Category</th><th>Type</th><th>Amount</th><th aria-label="Actions" /></tr></thead>
                  <tbody>{filteredTransactions.map((transaction) => (
                    <tr key={transaction.id}>
                      <td>{new Date(`${transaction.date}T00:00:00`).toLocaleDateString()}</td>
                      <td><strong>{transaction.title}</strong>{transaction.description && <span>{transaction.description}</span>}</td>
                      <td>{transaction.category}</td>
                      <td><span className={`type-tag ${transaction.type.toLowerCase()}`}>{transaction.type}</span></td>
                      <td className={transaction.type === "Income" ? "income-amount" : "expense-amount"}>{transaction.type === "Income" ? "+" : "-"} KES {transaction.amount.toLocaleString()}</td>
                      <td><button className="table-action" onClick={() => setEditingTransaction(transaction)}>Edit</button><button className="table-action delete" onClick={() => setTransactions((current) => current.filter((item) => item.id !== transaction.id))}>Delete</button></td>
                    </tr>
                  ))}</tbody>
                </table>
              )}
            </div>
          </section>
        ) : active === "Greenhouses" ? (
          <section className="greenhouse-view">
            <div className="panel-header"><div><p className="eyebrow">GREENHOUSE OWNERS</p><h2>Greenhouses</h2></div></div>
            <form className="greenhouse-form" onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              const name = String(form.get("name") || "").trim();
              const owner = String(form.get("owner") || "").trim();
              const crop = String(form.get("crop") || "").trim();
              const size = String(form.get("size") || "").trim();
              const plantingDate = String(form.get("plantingDate") || "");
              const expectedHarvestDate = String(form.get("expectedHarvestDate") || "");
              if (!name || !owner) return;
              setGreenhouses((current) => [...current, { id: `greenhouse-${Date.now()}`, name, owner, crop, size, plantingDate, expectedHarvestDate }]);
              event.currentTarget.reset();
              setToast("Greenhouse recorded");
              window.setTimeout(() => setToast(""), 2600);
            }}>
              <label>Greenhouse name<input name="name" required placeholder="Name this greenhouse" /></label>
              <label>Owner name<input name="owner" required placeholder="Brother or father name" /></label>
              <label>Size<input name="size" placeholder="e.g. 10 m × 30 m" /></label>
              <label>Crop variety<input name="crop" placeholder="e.g. Cucumbers" /></label>
              <label>Planting date<input name="plantingDate" type="date" /></label>
              <label>Expected harvest<input name="expectedHarvestDate" type="date" /></label>
              <button className="primary-button" type="submit"><Plus /> Add greenhouse</button>
            </form>
            <div className="greenhouse-grid">
              {greenhouses.length === 0 ? (
                <div className="greenhouse-empty">No greenhouses recorded yet.</div>
              ) : greenhouses.map((greenhouse) => (
                <article className="greenhouse-card" key={greenhouse.id}>
                  <div className="greenhouse-image" />
                  <div><p className="eyebrow">{greenhouse.owner}</p><h3>{greenhouse.name}</h3><span>{greenhouse.crop || "Crop not entered"} · {greenhouse.size || "Size not entered"}</span>{greenhouse.plantingDate && <small>Planted {new Date(`${greenhouse.plantingDate}T00:00:00`).toLocaleDateString()}</small>}{greenhouse.expectedHarvestDate && <small>Expected harvest {new Date(`${greenhouse.expectedHarvestDate}T00:00:00`).toLocaleDateString()}</small>}</div>
                </article>
              ))}
            </div>
          </section>
        ) : active === "Crops" ? (
          <section className="crop-view">
            <div className="panel-header"><div><p className="eyebrow">CROP PERFORMANCE</p><h2>Crops</h2></div></div>
            {greenhouses.length === 0 ? (
              <div className="greenhouse-empty">Add a greenhouse before creating a crop record.</div>
            ) : (
              <div className="crop-grid">{greenhouses.map((greenhouse) => <article className="crop-card" key={greenhouse.id}><div className="crop-icon"><Plant weight="duotone" /></div><div><p className="eyebrow">{greenhouse.name}</p><h3>{greenhouse.crop || "Crop not entered"}</h3><span>Owner: {greenhouse.owner}</span></div></article>)}</div>
            )}
          </section>
        ) : active === "Harvest Records" ? (
          <section className="empty-view">
            <div className="empty-icon"><Plant weight="duotone" /></div>
            <p className="eyebrow">HARVEST RECORDS</p><h2>{harvestKgTotal.toLocaleString()} kg recorded</h2>
            <p>{records.filter((record) => record.kind === "Harvest").length === 0 ? "No harvests have been recorded." : "Production totals are calculated from your harvest entries."}</p>
            <button className="primary-button" onClick={() => setModal("Harvest") }><Plus /> Add harvest</button>
          </section>
        ) : (
          <section className="empty-view">
            <div className="empty-icon"><Leaf weight="duotone" /></div>
            <p className="eyebrow">{active.toUpperCase()}</p>
            <h2>Ready for farm records</h2>
            <p>Add the first {active === "Harvests" ? "harvest" : "record"} here.</p>
            <button className="primary-button" onClick={() => setModal(active === "Harvests" ? "Harvest" : active === "Expenses" ? "Expense" : "Challenge")}><Plus /> Add record</button>
          </section>
        )}
      </main>

      {editingTransaction && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditingTransaction(null); }}>
          <form className="record-modal" onSubmit={(event) => { event.preventDefault(); saveTransaction(new FormData(event.currentTarget)); }}>
            <div className="modal-header"><div><p className="eyebrow">FINANCIAL RECORD</p><h2>{editingTransaction.id ? "Edit transaction" : "Add transaction"}</h2></div><button type="button" className="icon-button" onClick={() => setEditingTransaction(null)} aria-label="Close"><X /></button></div>
            <div className="form-row">
              <label>Transaction type<select name="type" defaultValue={editingTransaction.type}><option value="Income">Income / Deposit</option><option value="Expense">Expense / Withdrawal</option></select></label>
              <label>Date<input name="date" type="date" required defaultValue={editingTransaction.date} /></label>
            </div>
            <label>Title<input name="title" required defaultValue={editingTransaction.title} /></label>
            <div className="form-row">
              <label>Amount (KES)<input name="amount" type="number" required min="0.01" step="0.01" defaultValue={editingTransaction.amount || ""} /></label>
              <label>Category<select name="category" required defaultValue={editingTransaction.category}><option value="" disabled>Select category</option><option>Produce sales</option><option>Buyer payment</option><option>Other income</option><option>Seedlings</option><option>Fertiliser</option><option>Chemicals</option><option>Labour</option><option>Water</option><option>Transport</option><option>Other expense</option></select></label>
            </div>
            <label>Description<textarea name="description" rows={3} defaultValue={editingTransaction.description} /></label>
            <label>Greenhouse<select name="greenhouse" defaultValue={editingTransaction.greenhouse || ""}><option value="">Not greenhouse-specific</option>{greenhouses.map((greenhouse) => <option key={greenhouse.id} value={`${greenhouse.name} — ${greenhouse.owner}`}>{greenhouse.name} — {greenhouse.owner}</option>)}</select></label>
            <div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setEditingTransaction(null)}>Cancel</button><button type="submit" className="primary-button">Save transaction</button></div>
          </form>
        </div>
      )}

      {modal && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(null); }}>
          <form className="record-modal" onSubmit={(event) => { event.preventDefault(); addRecord(modal, new FormData(event.currentTarget)); }}>
            <div className="modal-header"><div><p className="eyebrow">NEW FARM RECORD</p><h2>{modal === "Spray" ? "Schedule spray" : `Add ${modal.toLowerCase()}`}</h2></div><button type="button" className="icon-button" onClick={() => setModal(null)} aria-label="Close"><X /></button></div>
            <label>{modal === "Harvest" ? "Harvest name" : modal === "Expense" ? "Expense name" : "Record title"}<input name="title" required /></label>
            <div className="form-row">
              <label>Date<input name="date" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} /></label>
              <label>Greenhouse
                {greenhouses.length > 0 ? (
                  <select name="greenhouse" required defaultValue="">
                    <option value="" disabled>Select greenhouse</option>
                    {greenhouses.map((greenhouse) => <option key={greenhouse.id} value={`${greenhouse.name} — ${greenhouse.owner}`}>{greenhouse.name} — {greenhouse.owner}</option>)}
                  </select>
                ) : (
                  <input name="greenhouse" required />
                )}
              </label>
            </div>
            {modal === "Harvest" ? (
              <>
                <div className="form-row">
                  <label>Quantity (kg)<input name="kg" type="number" required min="0.01" step="0.01" value={harvestKg || ""} onChange={(event) => setHarvestKg(Number(event.target.value))} /></label>
                  <label>Price per kg (KES)<input name="pricePerKg" type="number" required min="0.01" step="0.01" value={pricePerKg || ""} onChange={(event) => setPricePerKg(Number(event.target.value))} /></label>
                </div>
                <div className="harvest-total"><span>Estimated harvest value</span><strong>KES {(harvestKg * pricePerKg).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong></div>
              </>
            ) : modal !== "Spray" && modal !== "Challenge" ? (
              <label>Amount (KES)<input name="amount" type="number" required min="0" step="0.01" /></label>
            ) : null}
            <label>Notes<input name="detail" /></label>
            <div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setModal(null)}>Cancel</button><button type="submit" className="primary-button">Save record</button></div>
          </form>
        </div>
      )}
      {toast && <div className="toast"><CheckCircle weight="fill" /> {toast}</div>}
    </div>
  );
}
