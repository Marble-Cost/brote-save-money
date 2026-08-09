import { ClientGate } from "@/components/ClientGate";
import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Utensils,
  Bus,
  Home,
  Music,
  Heart,
  Package,
  ArrowUpRight,
  Sprout,
  Pencil,
  Trash2,
  X,
  Check,
} from "lucide-react";
import { toast } from "sonner";

import {
  useFlorecerStore,
  CATEGORY_LABELS,
  type Category,
  type Transaction,
} from "@/lib/store";
import { formatCurrency, relativeDate } from "@/lib/format";

export const Route = createFileRoute("/historial")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Historial — Florecer" },
      {
        name: "description",
        content:
          "Un vistazo tranquilo a lo que has gastado, en lenguaje cotidiano.",
      },
      { property: "og:title", content: "Historial — Florecer" },
      {
        property: "og:description",
        content: "Sin culpa, sin números fríos. Solo tu día.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <ClientGate>
      <HistorialPage />
    </ClientGate>
  ),
});

const ICONS: Record<Category, React.ComponentType<{ className?: string }>> = {
  comida: Utensils,
  transporte: Bus,
  hogar: Home,
  ocio: Music,
  salud: Heart,
  otros: Package,
};

function HistorialPage() {
  const transactions = useFlorecerStore((s) => s.transactions);
  const updateTransaction = useFlorecerStore((s) => s.updateTransaction);
  const deleteTransaction = useFlorecerStore((s) => s.deleteTransaction);
  const restoreTransaction = useFlorecerStore((s) => s.restoreTransaction);

  const [editing, setEditing] = useState<Transaction | null>(null);

  const { summary, list } = useMemo(() => {
    const now = Date.now();
    const day = 86_400_000;
    const gastos = transactions.filter((t) => t.kind === "gasto");
    const spentToday = gastos
      .filter((t) => now - new Date(t.createdAt).getTime() < day)
      .reduce((s, t) => s + t.amount, 0);
    const last7 = gastos.filter(
      (t) => now - new Date(t.createdAt).getTime() < 7 * day,
    );
    const avg7 = last7.length
      ? last7.reduce((s, t) => s + t.amount, 0) / 7
      : 0;

    const byCat = new Map<Category, number>();
    for (const t of gastos) {
      if (!t.category) continue;
      byCat.set(t.category, (byCat.get(t.category) ?? 0) + t.amount);
    }
    let topCat: Category | undefined;
    let topAmount = 0;
    for (const [c, a] of byCat) {
      if (a > topAmount) {
        topAmount = a;
        topCat = c;
      }
    }

    const parts: string[] = [];
    if (topCat) {
      parts.push(
        `La mayoría de tu dinero se ha ido en ${CATEGORY_LABELS[topCat]}.`,
      );
    }
    if (spentToday > 0 && avg7 > 0) {
      if (spentToday < avg7 * 0.9)
        parts.push("Hoy gastaste menos de lo normal para ti. ¡Qué bien!");
      else if (spentToday > avg7 * 1.15)
        parts.push("Hoy fue un día tranquilo para tu planta.");
      else parts.push("Hoy tuviste un día como los demás.");
    } else if (spentToday === 0 && gastos.length > 0) {
      parts.push("Hoy no has registrado gastos.");
    }

    return {
      summary: parts.join(" "),
      list: transactions.slice(0, 60),
    };
  }, [transactions]);

  return (
    <main className="px-5 pt-6">
      <header>
        <h1 className="font-serif text-3xl font-medium text-earth">
          Historial
        </h1>
        <p className="mt-1 text-[13px] text-earth-soft">
          Un vistazo tranquilo a tu día. Toca un movimiento para corregirlo.
        </p>
      </header>

      {summary && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="card-paper mt-5 p-4"
        >
          <p className="font-serif text-[15px] leading-relaxed text-earth text-balance-tight">
            {summary}
          </p>
        </motion.div>
      )}

      {list.length === 0 ? (
        <div className="mt-10 rounded-3xl bg-cream/70 p-8 text-center text-[13px] text-earth-soft">
          Aún no has registrado nada. Cuando lo hagas, aparecerá aquí en
          lenguaje sencillo.
        </div>
      ) : (
        <ul className="mt-4 space-y-2">
          <AnimatePresence initial={false}>
            {list.map((t) => (
              <motion.li
                key={t.id}
                layout
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.25 }}
              >
                <TxRow
                  tx={t}
                  onEdit={() => setEditing(t)}
                  onDelete={() => {
                    deleteTransaction(t.id);
                    toast("Movimiento eliminado", {
                      description: "Puedes deshacerlo.",
                      action: {
                        label: "Deshacer",
                        onClick: () => restoreTransaction(t),
                      },
                    });
                  }}
                />
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}

      <AnimatePresence>
        {editing && (
          <EditDialog
            tx={editing}
            onClose={() => setEditing(null)}
            onSave={(patch) => {
              updateTransaction(editing.id, patch);
              setEditing(null);
              toast.success("Movimiento actualizado");
            }}
          />
        )}
      </AnimatePresence>
    </main>
  );
}

function TxRow({
  tx,
  onEdit,
  onDelete,
}: {
  tx: Transaction;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const Icon =
    tx.kind === "ingreso"
      ? ArrowUpRight
      : tx.kind === "ahorro"
        ? Sprout
        : tx.category
          ? ICONS[tx.category]
          : Package;

  const label =
    tx.kind === "ingreso"
      ? "Ingreso"
      : tx.kind === "ahorro"
        ? tx.amount < 0
          ? "Retiro de meta"
          : "Ahorro hacia meta"
        : tx.category
          ? CATEGORY_LABELS[tx.category]
          : "Otros";

  const tone =
    tx.kind === "ingreso"
      ? "text-sage-deep"
      : tx.kind === "ahorro"
        ? "text-honey"
        : "text-earth";

  return (
    <div className="flex items-center gap-2 rounded-2xl bg-paper/70 px-3 py-2.5">
      <div className="grid h-10 w-10 place-items-center rounded-full bg-sage/10 text-sage-deep">
        <Icon className="h-4 w-4" />
      </div>
      <button onClick={onEdit} className="min-w-0 flex-1 text-left">
        <p className="truncate text-[13px] font-medium text-earth">{label}</p>
        <p className="text-[11px] text-earth-soft">
          {relativeDate(tx.createdAt)}
        </p>
      </button>
      <p className={`font-serif text-[16px] font-medium ${tone}`}>
        {tx.kind === "gasto" ? "−" : tx.amount < 0 ? "−" : "+"}
        {formatCurrency(Math.abs(tx.amount))}
      </p>
      <button
        onClick={onEdit}
        aria-label="Editar movimiento"
        className="grid h-8 w-8 place-items-center rounded-full text-earth-soft"
      >
        <Pencil className="h-3.5 w-3.5" />
      </button>
      <button
        onClick={onDelete}
        aria-label="Eliminar movimiento"
        className="grid h-8 w-8 place-items-center rounded-full text-terracotta"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function EditDialog({
  tx,
  onClose,
  onSave,
}: {
  tx: Transaction;
  onClose: () => void;
  onSave: (patch: Partial<Transaction>) => void;
}) {
  const [amount, setAmount] = useState(String(Math.abs(tx.amount)));
  const [category, setCategory] = useState<Category>(tx.category ?? "otros");
  const [date, setDate] = useState(tx.createdAt.slice(0, 10));

  const num = Number(amount || "0");
  const valid = num > 0;

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-earth/40 backdrop-blur-sm"
        onClick={onClose}
      />
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 10 }}
        className="fixed inset-x-4 top-[14%] z-50 mx-auto max-w-sm rounded-3xl bg-paper p-6 shadow-lifted"
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-serif text-xl text-earth">Editar movimiento</h3>
          <button
            onClick={onClose}
            aria-label="Cerrar"
            className="grid h-8 w-8 place-items-center rounded-full text-earth-soft"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <label className="block text-[12px] font-medium text-earth-soft">
          Monto
        </label>
        <input
          inputMode="numeric"
          value={amount}
          onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, ""))}
          className="mt-1 w-full rounded-2xl border border-border bg-cream px-4 py-3 font-serif text-lg text-earth outline-none focus:border-sage"
        />

        {tx.kind === "gasto" && (
          <>
            <label className="mt-4 block text-[12px] font-medium text-earth-soft">
              Categoría
            </label>
            <div className="mt-1 grid grid-cols-3 gap-1.5">
              {(Object.keys(CATEGORY_LABELS) as Category[]).map((c) => (
                <button
                  key={c}
                  onClick={() => setCategory(c)}
                  className={`rounded-2xl py-2 text-[12px] font-medium transition ${
                    category === c
                      ? "bg-sage-deep text-primary-foreground"
                      : "bg-cream text-earth-soft"
                  }`}
                >
                  {CATEGORY_LABELS[c]}
                </button>
              ))}
            </div>
          </>
        )}

        <label className="mt-4 block text-[12px] font-medium text-earth-soft">
          Fecha
        </label>
        <input
          type="date"
          value={date}
          max={new Date().toISOString().slice(0, 10)}
          onChange={(e) => setDate(e.target.value)}
          className="mt-1 w-full rounded-2xl border border-border bg-cream px-4 py-3 text-[14px] text-earth outline-none focus:border-sage"
        />

        <button
          disabled={!valid}
          onClick={() =>
            onSave({
              amount: tx.amount < 0 ? -num : num,
              ...(tx.kind === "gasto" ? { category } : {}),
              createdAt: new Date(`${date}T12:00:00`).toISOString(),
            })
          }
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-sage-deep py-3.5 font-serif text-lg text-primary-foreground shadow-soft disabled:opacity-40"
        >
          <Check className="h-5 w-5" /> Guardar cambios
        </button>
      </motion.div>
    </>
  );
}
