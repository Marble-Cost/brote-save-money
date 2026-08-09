import { ClientGate } from "@/components/ClientGate";
import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Download, TrendingDown, TrendingUp, PiggyBank } from "lucide-react";
import { toast } from "sonner";

import { useFlorecerStore } from "@/lib/store";
import { formatCurrency, relativeDate } from "@/lib/format";
import { totalFixed } from "@/lib/finance";
import {
  availableMonths,
  buildMonthReport,
  currentMonthKey,
  monthLabel,
  previousMonthKey,
  reportNarrative,
} from "@/lib/reports";

export const Route = createFileRoute("/reportes")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Reportes mensuales — Florecer" },
      {
        name: "description",
        content:
          "Reporte mensual de ingresos, gastos por categoría y ahorro, para llevar un control trazable de tu dinero.",
      },
      { property: "og:title", content: "Reportes mensuales — Florecer" },
      {
        property: "og:description",
        content: "Tu mes en claro: ingresos, gastos por categoría y tasa de ahorro.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <ClientGate>
      <ReportesPage />
    </ClientGate>
  ),
});

function ReportesPage() {
  const transactions = useFlorecerStore((s) => s.transactions);
  const budgets = useFlorecerStore((s) => s.budgets);
  const recurring = useFlorecerStore((s) => s.recurring);
  const months = useMemo(() => availableMonths(transactions), [transactions]);
  const [key, setKey] = useState(currentMonthKey());

  const idx = months.indexOf(key);
  const report = useMemo(() => buildMonthReport(transactions, key), [transactions, key]);
  const prev = useMemo(
    () => buildMonthReport(transactions, previousMonthKey(key)),
    [transactions, key],
  );
  const narrative = reportNarrative(report, prev);

  const insights = useMemo(() => {
    const out: { tone: "ok" | "warn"; text: string }[] = [];

    for (const c of report.byCategory) {
      const limit = budgets[c.category];
      if (!limit) continue;
      if (c.amount > limit) {
        out.push({
          tone: "warn",
          text: `Te pasaste ${formatCurrency(c.amount - limit)} del presupuesto de ${c.label}.`,
        });
      } else if (c.amount >= limit * 0.8) {
        out.push({
          tone: "warn",
          text: `${c.label} quedó al ${Math.round((c.amount / limit) * 100)}% de su presupuesto.`,
        });
      } else {
        out.push({
          tone: "ok",
          text: `${c.label} se mantuvo dentro del presupuesto: te sobraron ${formatCurrency(limit - c.amount)}.`,
        });
      }
    }

    const fixed = totalFixed(recurring);
    if (fixed > 0 && report.income > 0) {
      const pct = Math.round((fixed / report.income) * 100);
      out.push({
        tone: pct > 50 ? "warn" : "ok",
        text:
          pct > 50
            ? `Tus gastos fijos se llevan el ${pct}% de tus ingresos. Arriba del 50% deja poco margen para imprevistos.`
            : `Tus gastos fijos son el ${pct}% de tus ingresos: un nivel manejable.`,
      });
    }

    if (report.income > 0) {
      if (report.savingsRate >= 20)
        out.push({
          tone: "ok",
          text: `Ahorraste el ${report.savingsRate}% de lo que entró. Ese es el hábito que construye patrimonio.`,
        });
      else if (report.savingsRate > 0)
        out.push({
          tone: "warn",
          text: `Ahorraste el ${report.savingsRate}%. Subirlo al 20% te daría un colchón de 2 meses en un año.`,
        });
      else
        out.push({
          tone: "warn",
          text: "Este mes no guardaste nada. Empieza por una cifra pequeña y fija apenas te paguen.",
        });
    }

    if (report.net < 0)
      out.push({
        tone: "warn",
        text: `Gastaste ${formatCurrency(Math.abs(report.net))} más de lo que entró este mes.`,
      });

    return out.slice(0, 5);
  }, [report, prev, budgets, recurring]);

  function exportCsv() {
    const rows = transactions.filter(
      (t) => t.createdAt.slice(0, 7) === key,
    );
    if (rows.length === 0) {
      toast("Nada que exportar", { description: "Este mes no tiene movimientos." });
      return;
    }
    const header = "fecha,tipo,categoria,monto\n";
    const body = rows
      .map((t) =>
        [
          new Date(t.createdAt).toISOString(),
          t.kind,
          t.category ?? (t.kind === "ahorro" ? "meta" : ""),
          t.amount,
        ].join(","),
      )
      .join("\n");
    const blob = new Blob([header + body], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `florecer-${key}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Reporte descargado", { description: `florecer-${key}.csv` });
  }

  return (
    <main className="px-5 pt-6">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-medium text-earth">Reportes</h1>
          <p className="mt-1 text-[13px] text-earth-soft">
            Tu mes en claro, movimiento a movimiento.
          </p>
        </div>
        <button
          onClick={exportCsv}
          className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-sage/15 px-3 py-2 text-[12px] font-medium text-sage-deep"
        >
          <Download className="h-3.5 w-3.5" />
          CSV
        </button>
      </header>

      <div className="mt-5 flex items-center justify-between rounded-2xl bg-sage/10 px-2 py-1.5">
        <NavBtn
          disabled={idx >= months.length - 1}
          onClick={() => setKey(months[idx + 1]!)}
          label="Mes anterior"
        >
          <ChevronLeft className="h-4 w-4" />
        </NavBtn>
        <p className="font-serif text-[15px] font-medium text-earth">
          {monthLabel(key)}
        </p>
        <NavBtn
          disabled={idx <= 0}
          onClick={() => setKey(months[idx - 1]!)}
          label="Mes siguiente"
        >
          <ChevronRight className="h-4 w-4" />
        </NavBtn>
      </div>

      <motion.section
        key={key}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="mt-4 space-y-3"
      >
        <div className="card-paper p-4">
          <p className="text-[11px] uppercase tracking-wider text-earth-soft">
            Balance del mes
          </p>
          <p
            className={`mt-1 font-serif text-3xl font-medium tracking-tight ${
              report.net < 0 ? "text-terracotta" : "text-earth"
            }`}
          >
            {formatCurrency(report.net)}
          </p>
          <p className="mt-1 text-[12px] text-earth-soft">
            {report.txCount} movimientos · promedio {formatCurrency(report.dailyAvgSpent)} de gasto al día
          </p>

          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <Tile icon={<TrendingUp className="h-3.5 w-3.5" />} label="Ingresos" value={report.income} tone="text-sage-deep" />
            <Tile icon={<TrendingDown className="h-3.5 w-3.5" />} label="Gastos" value={report.spent} tone="text-terracotta" />
            <Tile icon={<PiggyBank className="h-3.5 w-3.5" />} label="Ahorro" value={report.saved} tone="text-honey" />
          </div>
        </div>

        {narrative && (
          <div className="card-paper p-4">
            <p className="font-serif text-[15px] leading-relaxed text-earth">
              {narrative}
            </p>
          </div>
        )}

        {insights.length > 0 && (
          <div className="card-paper p-4">
            <p className="text-[11px] uppercase tracking-wider text-earth-soft">
              Qué te dice este mes
            </p>
            <ul className="mt-2.5 space-y-2">
              {insights.map((i, n) => (
                <li key={n} className="flex gap-2 text-[13px] leading-snug text-earth">
                  <span
                    className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                      i.tone === "ok" ? "bg-sage-deep" : "bg-terracotta"
                    }`}
                  />
                  {i.text}
                </li>
              ))}
            </ul>
          </div>
        )}



        <div className="card-paper p-4">
          <div className="flex items-baseline justify-between">
            <p className="text-[11px] uppercase tracking-wider text-earth-soft">
              Gastos por categoría
            </p>
            <p className="text-[11px] text-earth-soft">
              tasa de ahorro {report.savingsRate}%
            </p>
          </div>
          {report.byCategory.length === 0 ? (
            <p className="mt-3 text-[13px] text-earth-soft">
              Sin gastos registrados este mes.
            </p>
          ) : (
            <ul className="mt-3 space-y-2.5">
              {report.byCategory.map((c) => (
                <li key={c.category}>
                  <div className="flex items-baseline justify-between text-[13px]">
                    <span className="text-earth">{c.label}</span>
                    <span className="font-serif font-medium text-earth">
                      {formatCurrency(c.amount)}{" "}
                      <span className="text-[11px] text-earth-soft">{c.pct}%</span>
                    </span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-sage/10">
                    <motion.div
                      className="h-full rounded-full"
                      style={{
                        background:
                          "linear-gradient(90deg, var(--terracotta) 0%, var(--honey) 100%)",
                      }}
                      initial={{ width: 0 }}
                      animate={{ width: `${c.pct}%` }}
                      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {report.biggestExpense && (
          <div className="card-paper p-4">
            <p className="text-[11px] uppercase tracking-wider text-earth-soft">
              Gasto más grande
            </p>
            <p className="mt-1 font-serif text-lg font-medium text-earth">
              {formatCurrency(report.biggestExpense.amount)}
            </p>
            <p className="text-[12px] text-earth-soft">
              {relativeDate(report.biggestExpense.createdAt)}
            </p>
          </div>
        )}

        <div className="card-paper p-4">
          <p className="text-[11px] uppercase tracking-wider text-earth-soft">
            Comparativa con {monthLabel(previousMonthKey(key))}
          </p>
          <div className="mt-2 space-y-1.5 text-[13px] text-earth">
            <Compare label="Ingresos" cur={report.income} prev={prev.income} good="up" />
            <Compare label="Gastos" cur={report.spent} prev={prev.spent} good="down" />
            <Compare label="Ahorro" cur={report.saved} prev={prev.saved} good="up" />
          </div>
        </div>
      </motion.section>
    </main>
  );
}

function NavBtn({
  children,
  onClick,
  disabled,
  label,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled: boolean;
  label: string;
}) {
  return (
    <button
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="grid h-8 w-8 place-items-center rounded-full text-earth-soft disabled:opacity-30"
    >
      {children}
    </button>
  );
}

function Tile({
  icon,
  label,
  value,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  tone: string;
}) {
  return (
    <div className="rounded-xl bg-cream/60 px-2 py-2">
      <div className={`flex items-center justify-center gap-1 text-[10px] uppercase tracking-wider ${tone}`}>
        {icon}
        {label}
      </div>
      <p className="mt-0.5 font-serif text-[13px] font-medium text-earth">
        {formatCurrency(value)}
      </p>
    </div>
  );
}

function Compare({
  label,
  cur,
  prev,
  good,
}: {
  label: string;
  cur: number;
  prev: number;
  good: "up" | "down";
}) {
  const diff = cur - prev;
  const pct = prev > 0 ? Math.round((diff / prev) * 100) : null;
  const positive = good === "up" ? diff >= 0 : diff <= 0;
  return (
    <div className="flex items-baseline justify-between">
      <span className="text-earth-soft">{label}</span>
      <span className={positive ? "text-sage-deep" : "text-terracotta"}>
        {diff >= 0 ? "+" : "−"}
        {formatCurrency(Math.abs(diff))}
        {pct !== null && (
          <span className="ml-1 text-[11px] text-earth-soft">
            ({pct >= 0 ? "+" : ""}
            {pct}%)
          </span>
        )}
      </span>
    </div>
  );
}
