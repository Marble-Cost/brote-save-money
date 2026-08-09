import type { Category, Recurring, Transaction } from "./store";

/** Uno o varios días de cobro al mes (quincenal, semanal, etc.). */
export type PaydayInput = number | number[] | null | undefined;

/** Normaliza a una lista ordenada de días válidos (1–28). */
export function normalizePaydays(input: PaydayInput): number[] {
  const raw = Array.isArray(input) ? input : [input ?? 1];
  const days = raw
    .map((d) => Math.min(28, Math.max(1, Math.round(Number(d) || 1))))
    .filter((d, i, a) => a.indexOf(d) === i)
    .sort((a, b) => a - b);
  return days.length ? days : [1];
}

/** Todas las fechas de cobro cercanas a `ref`, ordenadas. */
function paydayDates(days: number[], ref: Date): Date[] {
  const out: Date[] = [];
  for (const offset of [-1, 0, 1]) {
    for (const d of days) {
      out.push(new Date(ref.getFullYear(), ref.getMonth() + offset, d, 0, 0, 0, 0));
    }
  }
  return out.sort((a, b) => a.getTime() - b.getTime());
}

/** Rango del periodo (ciclo de pago) que contiene `ref`. */
export function periodRange(payday: PaydayInput, ref: Date = new Date()) {
  const days = normalizePaydays(payday);
  const dates = paydayDates(days, ref);
  let start = dates[0]!;
  let end = dates[dates.length - 1]!;
  for (let i = 0; i < dates.length - 1; i++) {
    if (dates[i]!.getTime() <= ref.getTime() && dates[i + 1]!.getTime() > ref.getTime()) {
      start = dates[i]!;
      end = dates[i + 1]!;
      break;
    }
  }
  return { start, end };
}

export function periodLabel(payday: PaydayInput, ref: Date = new Date()): string {
  const { start, end } = periodRange(payday, ref);
  const f = (x: Date) =>
    x.toLocaleDateString("es-CO", { day: "numeric", month: "short" });
  const last = new Date(end.getTime() - 86_400_000);
  return `${f(start)} – ${f(last)}`;
}

export function daysLeftInPeriod(payday: PaydayInput, ref: Date = new Date()): number {
  const { end } = periodRange(payday, ref);
  return Math.max(1, Math.ceil((end.getTime() - ref.getTime()) / 86_400_000));
}


export type Summary = {
  income: number;
  spent: number;
  saved: number;
  available: number;
  byCategory: Partial<Record<Category, number>>;
};

export function summarize(
  transactions: Transaction[],
  start?: Date,
  end?: Date,
): Summary {
  let income = 0;
  let spent = 0;
  let saved = 0;
  const byCategory: Partial<Record<Category, number>> = {};
  for (const t of transactions) {
    const ts = new Date(t.createdAt).getTime();
    if (start && ts < start.getTime()) continue;
    if (end && ts >= end.getTime()) continue;
    if (t.kind === "ingreso") income += t.amount;
    else if (t.kind === "ahorro") saved += t.amount;
    else {
      spent += t.amount;
      const c = t.category ?? "otros";
      byCategory[c] = (byCategory[c] ?? 0) + t.amount;
    }
  }
  return { income, spent, saved, available: income - spent - saved, byCategory };
}

/**
 * Gastos fijos que aún no han "caído" dentro del periodo actual.
 * Es el dinero que ya está comprometido aunque todavía no lo hayas pagado.
 */
export function pendingFixed(
  recurring: Recurring[],
  payday: PaydayInput,
  ref: Date = new Date(),
): number {
  const { start, end } = periodRange(payday, ref);
  let total = 0;
  for (const r of recurring) {
    const day = Math.min(28, Math.max(1, r.dayOfMonth));
    // el gasto puede caer en el mes de inicio o en el siguiente (ciclos cortos)
    for (const offset of [0, 1]) {
      const due = new Date(
        start.getFullYear(),
        start.getMonth() + offset,
        day,
        0,
        0,
        0,
        0,
      );
      if (due < start || due >= end) continue;
      if (due.getTime() > ref.getTime()) total += r.amount;
    }
  }
  return total;
}


export function totalFixed(recurring: Recurring[]): number {
  return recurring.reduce((s, r) => s + r.amount, 0);
}
