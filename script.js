
const form = document.getElementById("transaction-form");

const descriptionInput = document.getElementById("description");
const amountInput = document.getElementById("amount");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("transaction-date");

const balanceDisplay = document.getElementById("balance");
const incomeDisplay = document.getElementById("income");
const expenseDisplay = document.getElementById("expense");

const transactionList = document.getElementById("transaction-list");
const emptyMessage = document.getElementById("empty-message");
const filterInput = document.getElementById("filter");
const monthlyChart = document.getElementById("monthly-chart");

const STORAGE_KEY = "spendWiseTransactions";

let transactions = loadTransactions();

function loadTransactions() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || "[]"
    );

    if (!Array.isArray(saved)) return [];

    return saved.filter(item =>
      item &&
      typeof item.id === "string" &&
      typeof item.description === "string" &&
      typeof item.amount === "number" &&
      Number.isFinite(item.amount) &&
      item.amount > 0 &&
      ["income", "expense"].includes(item.type) &&
      typeof item.category === "string" &&
      typeof item.date === "string"
    );
  } catch {
    return [];
  }
}

function saveTransactions() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(transactions)
  );
}

function formatMoney(amount) {
  return new Intl.NumberFormat("en-FI", {
    style: "currency",
    currency: "EUR"
  }).format(amount);
}

function getTotals() {
  const income = transactions
    .filter(item => item.type === "income")
    .reduce((total, item) => total + item.amount, 0);

  const expense = transactions
    .filter(item => item.type === "expense")
    .reduce((total, item) => total + item.amount, 0);

  return {
    income,
    expense,
    balance: income - expense
  };
}

function updateSummary() {
  const totals = getTotals();

  balanceDisplay.textContent = formatMoney(totals.balance);
  incomeDisplay.textContent = formatMoney(totals.income);
  expenseDisplay.textContent = formatMoney(totals.expense);
}

function renderTransactions() {
  transactionList.innerHTML = "";

  const filter = filterInput.value;

  const filtered = transactions.filter(item =>
    filter === "all" || item.type === filter
  );

  emptyMessage.style.display =
    filtered.length === 0 ? "block" : "none";

  filtered.forEach(item => {
    const row = document.createElement("div");
    row.className = "transaction";

    const info = document.createElement("div");
    info.className = "transaction-info";

    const title = document.createElement("strong");
    title.textContent = item.description;

    const details = document.createElement("small");
    details.textContent =
      `${item.category} • ${item.date}`;

    info.append(title, details);

    const right = document.createElement("div");
    right.className = "transaction-right";

    const amount = document.createElement("span");
    amount.className =
      `transaction-amount ${
        item.type === "income" ? "positive" : "negative"
      }`;

    amount.textContent =
      `${item.type === "income" ? "+" : "-"}${formatMoney(item.amount)}`;

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-button";
    deleteButton.textContent = "Delete";
    deleteButton.setAttribute(
      "aria-label",
      `Delete ${item.description}`
    );

    deleteButton.addEventListener("click", () => {
      deleteTransaction(item.id);
    });

    right.append(amount, deleteButton);
    row.append(info, right);

    transactionList.appendChild(row);
  });
}

function deleteTransaction(id) {
  transactions = transactions.filter(item => item.id !== id);

  saveTransactions();
  updateDashboard();
}

function renderMonthlyChart() {
  monthlyChart.innerHTML = "";

  const now = new Date();
  const months = [];

  for (let i = 5; i >= 0; i--) {
    const date = new Date(
      now.getFullYear(),
      now.getMonth() - i,
      1
    );

    const key =
      `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

    months.push({
      key,
      label: date.toLocaleDateString("en", { month: "short" }),
      total: 0
    });
  }

  transactions.forEach(item => {
    if (item.type !== "expense") return;

    const month = months.find(m => m.key === item.date.slice(0, 7));

    if (month) month.total += item.amount;
  });

  const max = Math.max(...months.map(m => m.total), 1);

  months.forEach(month => {
    const item = document.createElement("div");
    item.className = "chart-item";

    const value = document.createElement("strong");
    value.textContent = formatMoney(month.total);

    const track = document.createElement("div");
    track.className = "bar-track";

    const bar = document.createElement("div");
    bar.className = "bar";
    bar.style.height =
      `${month.total > 0 ? (month.total / max) * 100 : 0}%`;

    bar.title = `${month.label}: ${formatMoney(month.total)}`;

    const label = document.createElement("small");
    label.textContent = month.label;

    track.appendChild(bar);
    item.append(value, track, label);
    monthlyChart.appendChild(item);
  });
}

function updateDashboard() {
  updateSummary();
  renderTransactions();
  renderMonthlyChart();
}

form.addEventListener("submit", event => {
  event.preventDefault();

  const description = descriptionInput.value.trim();
  const amount = Number(amountInput.value);
  const type = typeInput.value;
  const category = categoryInput.value;
  const date = dateInput.value;

  if (
    !description ||
    description.length > 60 ||
    !Number.isFinite(amount) ||
    amount <= 0 ||
    !Number.isFinite(Math.round(amount * 100)) ||
    Math.round(amount * 100) <= 0 ||
    !date ||
    !["income", "expense"].includes(type)
  ) {
    alert("Please enter valid transaction details.");
    return;
  }

  transactions.unshift({
    id: crypto.randomUUID(),
    description,
    amount: Math.round(amount * 100) / 100,
    type,
    category,
    date
  });

  saveTransactions();
  updateDashboard();

  form.reset();
  dateInput.value = todayString();
});

filterInput.addEventListener("change", renderTransactions);

function todayString() {
  const now = new Date();

  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0")
  ].join("-");
}

document.getElementById("today").textContent =
  new Date().toLocaleDateString("en", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });

dateInput.value = todayString();

updateDashboard();
