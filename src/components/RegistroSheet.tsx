import { Drawer } from "vaul";
import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  useFlorecerStore,
  usePaydays,
  CATEGORY_LABELS,
  type Category,
} from "@/lib/store";
import { periodRange, summarize } from "@/lib/finance";
import { formatCurrency } from "@/lib/format";
import {
  Utensils,
  Bus,
  Home,
  Music,
  Heart,
  Package,
  ArrowUpRight,
  ArrowDownRight,
  Sprout,
  Delete,
  Check,
  CalendarDays,
  AlertTriangle,
} from "lucide-react";

const CATEGORY_ICONS: Record<Category, React.ComponentType<{ className?: string }>> = {
  comida: Utensils,
  transporte: Bus,
  hogar: Home,
  ocio: Music,
  salud: Heart,
  otros: Package,
};

const GASTO_MESSAGES = [
  "Registrar lo que gastas es el primer paso para cuidar tu dinero.",
  "Anotar tus gastos te ayuda a ver tu día con claridad.",
  "Ver a dónde va tu dinero es un acto de cuidado.",
  "Cada registro es información valiosa para ti.",
];

type Tab = "ingreso" | "gasto" | "ahorro";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved?: (xpGained: number) => void;
};

function localDateValue(d = new Date()) {
  const off = d.getTimezoneOffset() * 60_000;
  return new Date(d.getTime() - off).toISOString().slice(0, 10);
}

export function RegistroSheet({ open, onOpenChange, onSaved }: Props) {
  const [tab, setTab] = useState<Tab>("ahorro");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<Category>("comida");
  const [message, setMessage] = useState<string | null>(null);
  const [date, setDate] = useState(localDateValue());

  const goals = useFlorecerStore((s) => s.goals);
  const activeGoalId = useFlorecerStore((s) => s.activeGoalId);
  const transactions = useFlorecerStore((s) => s.transactions);
  const budgets = useFlorecerStore((s) => s.budgets);
  const payday = usePaydays();
  const [goalId, setGoalId] = useState<string | null>(activeGoalId);

  const addIncome = useFlorecerStore((s) => s.addIncome);
  const addExpense = useFlorecerStore((s) => s.addExpense);
  const addSavings = useFlorecerStore((s) => s.addSavings);

  const numericAmount = Number(amount || "0");

  /** Categorías ordenadas por uso: las tuyas primero. */
  const orderedCategories = useMemo(() => {
    const counts = new Map<Category, number>();
    for (const t of transactions) {
      if (t.kind !== "gasto" || !t.category) continue;
      counts.set(t.category, (counts.get(t.category) ?? 0) + 1);
    }
    return (Object.keys(CATEGORY_LABELS) as Category[]).sort(
      (a, b) => (counts.get(b) ?? 0) - (counts.get(a) ?? 0),
    );
  }, [transactions]);

  /** Aviso en vivo: ¿este gasto te pasa del presupuesto? */
  const budgetWarning = useMemo(() => {
    if (tab !== "gasto") return null;
    const limit = budgets[category];
    if (!limit) return null;
    const { start, end } = periodRange(payday);
    const spent = summarize(transactions, start, end).byCategory[category] ?? 0;
    const after = spent + numericAmount;
    const pct = Math.round((after / limit) * 100);
    if (pct < 80) return null;
    return { pct, after, limit };
  }, [tab, category, budgets, transactions, numericAmount, payday]);

  function reset() {
    setAmount("");
    setMessage(null);
  }

  function isoFromDate(): string {
    const today = localDateValue();
    if (date === today) return new Date().toISOString();
    // fecha pasada: la fijamos al mediodía para evitar saltos de zona horaria
    return new Date(`${date}T12:00:00`).toISOString();
  }

  function handleSave() {
    if (numericAmount <= 0) return;
    const iso = isoFromDate();
    let xp = 0;
    if (tab === "ingreso") {
      xp = addIncome(numericAmount, iso);
    } else if (tab === "gasto") {
      xp = addExpense(numericAmount, category, iso);
      setMessage(GASTO_MESSAGES[Math.floor(Math.random() * GASTO_MESSAGES.length)]!);
    } else {
      const gid = goalId ?? activeGoalId ?? goals[0]?.id;
      if (!gid) return;
      xp = addSavings(numericAmount, gid, iso);
    }
    onSaved?.(xp);
    reset();
    if (tab !== "gasto") onOpenChange(false);
  }

  function press(key: string) {
    if (key === "back") {
      setAmount((a) => a.slice(0, -1));
      return;
    }
    if (key === "." && amount.includes(".")) return;
    if (amount.length >= 12) return;
    setAmount((a) => (a === "0" ? key : a + key));
  }

  const canSave =
    numericAmount > 0 && (tab !== "ahorro" || goalId != null || goals.length > 0);

  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-earth/40 backdrop-blur-sm" />
        <Drawer.Content className="fixed inset-x-0 bottom-0 z-50 mt-24 flex max-h-[92dvh] flex-col overflow-y-auto rounded-t-[28px] border-t border-border/70 bg-paper shadow-lifted">
          <Drawer.Title className="sr-only">Registrar movimiento</Drawer.Title>
          <div className="mx-auto mt-3 h-1.5 w-12 rounded-full bg-earth/20" />

          <div className="px-5 pt-4 pb-6">
            <div className="flex rounded-2xl bg-sage/10 p-1">
              <TabBtn active={tab === "ahorro"} onClick={() => setTab("ahorro")} icon={<Sprout className="h-4 w-4" />} label="Ahorro" />
              <TabBtn active={tab === "ingreso"} onClick={() => setTab("ingreso")} icon={<ArrowUpRight className="h-4 w-4" />} label="Ingreso" />
              <TabBtn active={tab === "gasto"} onClick={() => setTab("gasto")} icon={<ArrowDownRight className="h-4 w-4" />} label="Gasto" />
            </div>

            <div className="mt-5 text-center">
              <div className="font-serif text-5xl font-medium tracking-tight text-earth">
                {amount ? formatCurrency(numericAmount) : "$0"}
              </div>
              <div className="mt-1 text-xs uppercase tracking-wider text-muted-foreground">
                {tab === "ahorro"
                  ? "Ahorro hacia una meta"
                  : tab === "ingreso"
                    ? "Ingreso"
                    : "Gasto"}
              </div>
            </div>

            {/* Fecha del movimiento (permite registrar días pasados) */}
            <label className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-cream px-3.5 py-2.5">
              <span className="flex items-center gap-2 text-[13px] text-earth-soft">
                <CalendarDays className="h-4 w-4" />
                Fecha
              </span>
              <input
                type="date"
                value={date}
                max={localDateValue()}
                onChange={(e) => setDate(e.target.value)}
                className="bg-transparent text-[14px] font-medium text-earth outline-none"
              />
            </label>

            <div className="mt-4">
              {tab === "gasto" ? (
                <div className="grid grid-cols-3 gap-2">
                  {orderedCategories.map((c) => {
                    const Icon = CATEGORY_ICONS[c];
                    const active = c === category;
                    return (
                      <button
                        key={c}
                        onClick={() => setCategory(c)}
                        className={`flex flex-col items-center gap-1 rounded-2xl border p-3 transition-all ${
                          active
                            ? "border-sage bg-sage/15 text-sage-deep"
                            : "border-border/60 bg-cream text-earth-soft"
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                        <span className="text-xs font-medium">{CATEGORY_LABELS[c]}</span>
                      </button>
                    );
                  })}
                </div>
              ) : tab === "ahorro" ? (
                goals.length === 0 ? (
                  <div className="rounded-2xl bg-honey/15 p-4 text-center text-[13px] text-earth">
                    Primero crea una meta en la pestaña <b>Metas</b>, y podrás ahorrar
                    hacia ella.
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {goals.map((g) => {
                      const active = (goalId ?? activeGoalId) === g.id;
                      return (
                        <button
                          key={g.id}
                          onClick={() => setGoalId(g.id)}
                          className={`rounded-full border px-3 py-2 text-[13px] transition ${
                            active
                              ? "border-sage bg-sage/15 text-sage-deep"
                              : "border-border/60 bg-cream text-earth-soft"
                          }`}
                        >
                          {g.name}
                        </button>
                      );
                    })}
                  </div>
                )
              ) : (
                <div className="rounded-2xl bg-cream p-3 text-center text-[13px] text-muted-foreground">
                  Registrar un ingreso te da <b className="text-sage-deep">+3 XP</b>.
                </div>
              )}
            </div>

            <AnimatePresence>
              {budgetWarning && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className={`mt-3 flex items-start gap-2 rounded-2xl p-3 text-[13px] ${
                    budgetWarning.pct >= 100
                      ? "bg-terracotta/15 text-terracotta"
                      : "bg-honey/20 text-earth"
                  }`}
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    Con este gasto llegarías al {budgetWarning.pct}% de tu presupuesto de{" "}
                    {CATEGORY_LABELS[category]} ({formatCurrency(budgetWarning.after)} de{" "}
                    {formatCurrency(budgetWarning.limit)}).
                  </span>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {message && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-3 rounded-2xl bg-sage/10 p-3 text-center text-[13px] text-sage-deep"
                >
                  {message}
                </motion.div>
              )}
            </AnimatePresence>

            <div className="mt-4 grid grid-cols-3 gap-2">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "back"].map((k) => (
                <button
                  key={k}
                  onClick={() => press(k)}
                  aria-label={k === "back" ? "Borrar" : k}
                  className="rounded-2xl bg-cream py-4 font-serif text-2xl font-medium text-earth transition active:scale-95 active:bg-sage/15"
                >
                  {k === "back" ? <Delete className="mx-auto h-5 w-5" /> : k}
                </button>
              ))}
            </div>

            <button
              onClick={handleSave}
              disabled={!canSave}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-sage-deep py-4 font-serif text-lg font-medium text-primary-foreground shadow-soft transition disabled:opacity-40 disabled:shadow-none active:scale-[0.98]"
            >
              <Check className="h-5 w-5" />
              Guardar
            </button>
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

function TabBtn({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`relative flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2.5 text-[13px] font-medium transition ${
        active ? "bg-paper text-earth shadow-soft" : "text-earth-soft"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}
