import { CATEGORY_LABELS, type Category, type Transaction } from "./store";

export type MonthKey = string; // "YYYY-MM"

export function monthKeyOf(iso: string): MonthKey {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function currentMonthKey(): MonthKey {
  return monthKeyOf(new Date().toISOString());
}

export function monthLabel(key: MonthKey): string {
  const [y, m] = key.split("-").map(Number);
  const d = new Date(y!, (m ?? 1) - 1, 1);
  const label = d.toLocaleDateString("es-CO", { month: "long", year: "numeric" });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function previousMonthKey(key: MonthKey): MonthKey {
  const [y, m] = key.split("-").map(Number);
  const d = new Date(y!, (m ?? 1) - 2, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export type MonthReport = {
  key: MonthKey;
  income: number;
  spent: number;
  saved: number;
  net: number;
  savingsRate: number; // 0..100
  txCount: number;
  byCategory: { category: Category; label: string; amount: number; pct: number }[];
  topCategory?: { label: string; amount: number };
  dailyAvgSpent: number;
  biggestExpense?: Transaction;
};

/** All month keys present in the data, newest first (always includes current month). */
export function availableMonths(transactions: Transaction[]): MonthKey[] {
  const set = new Set<MonthKey>([currentMonthKey()]);
  for (const t of transactions) set.add(monthKeyOf(t.createdAt));
  return [...set].sort().reverse();
}

export function buildMonthReport(
  transactions: Transaction[],
  key: MonthKey,
): MonthReport {
  const rows = transactions.filter((t) => monthKeyOf(t.createdAt) === key);

  let income = 0;
  let spent = 0;
  let saved = 0;
  const byCat = new Map<Category, number>();
  let biggestExpense: Transaction | undefined;

  for (const t of rows) {
    if (t.kind === "ingreso") income += t.amount;
    else if (t.kind === "ahorro") saved += t.amount;
    else {
      spent += t.amount;
      const c = t.category ?? "otros";
      byCat.set(c, (byCat.get(c) ?? 0) + t.amount);
      if (!biggestExpense || t.amount > biggestExpense.amount) biggestExpense = t;
    }
  }

  const byCategory = [...byCat.entries()]
    .map(([category, amount]) => ({
      category,
      label: CATEGORY_LABELS[category],
      amount,
      pct: spent > 0 ? Math.round((amount / spent) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  const [y, m] = key.split("-").map(Number);
  const now = new Date();
  const isCurrent = key === currentMonthKey();
  const daysInMonth = new Date(y!, m!, 0).getDate();
  const daysElapsed = isCurrent ? now.getDate() : daysInMonth;

  return {
    key,
    income,
    spent,
    saved,
    net: income - spent - saved,
    savingsRate: income > 0 ? Math.round((saved / income) * 100) : 0,
    txCount: rows.length,
    byCategory,
    topCategory: byCategory[0]
      ? { label: byCategory[0].label, amount: byCategory[0].amount }
      : undefined,
    dailyAvgSpent: daysElapsed > 0 ? spent / daysElapsed : 0,
    biggestExpense,
  };
}

export function reportNarrative(cur: MonthReport, prev: MonthReport): string {
  const parts: string[] = [];
  if (cur.txCount === 0) return "Aún no hay movimientos registrados en este mes.";
  if (cur.topCategory) {
    parts.push(
      `Tu mayor gasto fue en ${cur.topCategory.label}.`,
    );
  }
  if (prev.spent > 0) {
    const diff = Math.round(((cur.spent - prev.spent) / prev.spent) * 100);
    if (diff <= -5) parts.push(`Gastaste ${Math.abs(diff)}% menos que el mes pasado.`);
    else if (diff >= 5) parts.push(`Gastaste ${diff}% más que el mes pasado.`);
    else parts.push("Gastaste prácticamente lo mismo que el mes pasado.");
  }
  if (cur.income > 0) {
    if (cur.net < 0) parts.push("Este mes gastaste más de lo que ingresó.");
    else parts.push(`Ahorraste el ${cur.savingsRate}% de tus ingresos.`);
  }
  return parts.join(" ");
}
