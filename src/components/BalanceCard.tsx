import { motion } from "framer-motion";
import { Wallet, ArrowUpRight, ArrowDownRight, Sprout, Lock, CalendarDays } from "lucide-react";
import { usePeriodBalance, usePaydays } from "@/lib/store";
import { periodLabel } from "@/lib/finance";
import { formatCurrency } from "@/lib/format";

export function BalanceCard() {
  const {
    income,
    spent,
    saved,
    available,
    fixedPending,
    realAvailable,
    dailyAllowance,
    daysLeft,
    lifetimeAvailable,
  } = usePeriodBalance();
  const payday = usePaydays();

  const used = spent + saved + fixedPending;
  const denom = Math.max(income, used, 1);
  const spentPct = Math.min(100, (spent / denom) * 100);
  const savedPct = Math.min(100, (saved / denom) * 100);
  const fixedPct = Math.min(100, (fixedPending / denom) * 100);
  const availablePct = Math.max(0, 100 - spentPct - savedPct - fixedPct);
  const overspent = realAvailable < 0;

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="card-paper p-4"
    >
      <div className="flex items-baseline justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-honey">
            <Wallet className="h-4 w-4" />
          </span>
          <p className="text-xs uppercase tracking-wider text-earth-soft">
            Disponible real
          </p>
        </div>
        <p className="flex items-center gap-1 text-xs text-earth-soft">
          <CalendarDays className="h-3.5 w-3.5" />
          {periodLabel(payday)}
        </p>
      </div>

      <div className="mt-1.5 flex items-baseline gap-2">
        <motion.p
          key={realAvailable}
          initial={{ scale: 0.96, opacity: 0.7 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className={`font-serif text-[34px] font-medium leading-none tracking-tight ${
            overspent ? "text-terracotta" : "text-earth"
          }`}
        >
          {formatCurrency(realAvailable)}
        </motion.p>
        <span className="text-xs text-earth-soft">de {formatCurrency(income)}</span>
      </div>

      <p className="mt-1.5 text-[13px] text-earth-soft">
        {overspent ? (
          <>Vas por encima de tu ingreso del ciclo. Registrar te ayuda a corregir.</>
        ) : (
          <>
            Puedes gastar{" "}
            <span className="font-semibold text-earth">
              {formatCurrency(dailyAllowance)}
            </span>{" "}
            por día durante {daysLeft} {daysLeft === 1 ? "día" : "días"}.
          </>
        )}
      </p>

      <div className="mt-3 flex h-3.5 w-full overflow-hidden rounded-full bg-sage/10">
        <motion.div
          className="h-full"
          style={{
            background:
              "linear-gradient(90deg, var(--terracotta) 0%, color-mix(in oklch, var(--terracotta) 70%, var(--honey)) 100%)",
          }}
          initial={{ width: 0 }}
          animate={{ width: `${spentPct}%` }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        />
        <motion.div
          className="h-full"
          style={{
            background: "linear-gradient(90deg, var(--sage) 0%, var(--sage-deep) 100%)",
          }}
          initial={{ width: 0 }}
          animate={{ width: `${savedPct}%` }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        />
        <motion.div
          className="h-full"
          style={{
            backgroundImage:
              "repeating-linear-gradient(45deg, color-mix(in oklch, var(--earth) 35%, transparent) 0 4px, transparent 4px 8px)",
            backgroundColor: "color-mix(in oklch, var(--earth) 18%, transparent)",
          }}
          initial={{ width: 0 }}
          animate={{ width: `${fixedPct}%` }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        />
        <motion.div
          className="h-full bg-honey/40"
          initial={{ width: 0 }}
          animate={{ width: `${availablePct}%` }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        />
      </div>

      <div className="mt-3 grid grid-cols-4 gap-2 text-center">
        <Stat icon={<ArrowUpRight className="h-3.5 w-3.5" />} label="Ingresos" value={income} tone="sage" />
        <Stat icon={<ArrowDownRight className="h-3.5 w-3.5" />} label="Gastos" value={spent} tone="terracotta" />
        <Stat icon={<Sprout className="h-3.5 w-3.5" />} label="Ahorros" value={saved} tone="honey" />
        <Stat icon={<Lock className="h-3.5 w-3.5" />} label="Fijos" value={fixedPending} tone="earth" />
      </div>

      <p className="mt-2.5 text-center text-xs text-earth-soft">
        Sin contar fijos: {formatCurrency(available)} · Acumulado histórico:{" "}
        {formatCurrency(lifetimeAvailable)}
      </p>
    </motion.section>
  );
}

function Stat({
  icon,
  label,
  value,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  tone: "sage" | "terracotta" | "honey" | "earth";
}) {
  const toneClass =
    tone === "sage"
      ? "text-sage-deep"
      : tone === "terracotta"
        ? "text-terracotta"
        : tone === "honey"
          ? "text-honey"
          : "text-earth-soft";
  return (
    <div className="rounded-xl bg-cream/60 px-1.5 py-2">
      <div className={`flex items-center justify-center gap-1 text-[11px] uppercase tracking-wide ${toneClass}`}>
        {icon}
        {label}
      </div>
      <p className="mt-0.5 font-serif text-[13px] font-medium text-earth">
        {formatCurrency(value)}
      </p>
    </div>
  );
}
