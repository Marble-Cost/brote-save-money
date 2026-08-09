import { ClientGate } from "@/components/ClientGate";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Pencil, Trash2, Check, X, Sprout, ArrowDownLeft } from "lucide-react";
import { toast } from "sonner";

import { useFlorecerStore, type Goal } from "@/lib/store";
import { formatCurrency } from "@/lib/format";
import { stageForLevel } from "@/lib/plant-stages";

export const Route = createFileRoute("/metas")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Metas — Florecer" },
      {
        name: "description",
        content: "Crea, edita y cuida tus metas de ahorro en Florecer.",
      },
      { property: "og:title", content: "Metas — Florecer" },
      {
        property: "og:description",
        content: "Cada meta es una planta. Cada ahorro la hace crecer.",
      },
    ],
  }),
  component: () => (
    <ClientGate>
      <MetasPage />
    </ClientGate>
  ),
});

function MetasPage() {
  const goals = useFlorecerStore((s) => s.goals);
  const activeGoalId = useFlorecerStore((s) => s.activeGoalId);
  const setActiveGoal = useFlorecerStore((s) => s.setActiveGoal);
  const deleteGoal = useFlorecerStore((s) => s.deleteGoal);
  const createGoal = useFlorecerStore((s) => s.createGoal);
  const editGoal = useFlorecerStore((s) => s.editGoal);

  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [withdrawId, setWithdrawId] = useState<string | null>(null);
  const withdrawFromGoal = useFlorecerStore((s) => s.withdrawFromGoal);
  const withdrawGoal = withdrawId ? goals.find((g) => g.id === withdrawId) : undefined;

  return (
    <main className="px-5 pt-6">
      <header className="flex items-end justify-between">
        <div>
          <h1 className="font-serif text-3xl font-medium text-earth">Metas</h1>
          <p className="mt-1 text-[13px] text-earth-soft">
            Cada meta es una planta que cuidas con tu ahorro.
          </p>
        </div>
        <button
          onClick={() => setCreating(true)}
          className="inline-flex items-center gap-1 rounded-full bg-sage-deep px-3 py-2 text-[13px] font-medium text-primary-foreground shadow-soft"
        >
          <Plus className="h-4 w-4" />
          Nueva
        </button>
      </header>

      {/* Empty state */}
      {goals.length === 0 && !creating && (
        <div className="card-paper mt-8 flex flex-col items-center px-5 py-10 text-center">
          <div className="grid h-16 w-16 place-items-center rounded-full bg-sage/15 text-sage-deep">
            <Sprout className="h-7 w-7" />
          </div>
          <h2 className="mt-4 font-serif text-xl text-earth">
            Planta tu primera meta
          </h2>
          <p className="mt-1.5 max-w-xs text-[13px] text-earth-soft">
            Elige un nombre y un monto — por ejemplo, "Fondo de viaje $500.000".
          </p>
          <button
            onClick={() => setCreating(true)}
            className="mt-5 inline-flex items-center gap-1 rounded-full bg-sage-deep px-5 py-2.5 text-[13px] font-medium text-primary-foreground shadow-soft"
          >
            <Plus className="h-4 w-4" />
            Crear meta
          </button>
        </div>
      )}

      {/* Goal cards */}
      <ul className="mt-6 space-y-3">
        <AnimatePresence>
          {goals.map((g) => (
            <motion.li
              key={g.id}
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            >
              <GoalCard
                goal={g}
                active={g.id === activeGoalId}
                onActivate={() => {
                  setActiveGoal(g.id);
                  toast.success("Meta activa", {
                    description: `Ahora ves ${g.name} en el jardín.`,
                  });
                }}
                onEdit={() => setEditingId(g.id)}
                onDelete={() => setConfirmId(g.id)}
                onWithdraw={() => setWithdrawId(g.id)}
              />
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>

      {/* Create/Edit dialog */}
      <GoalDialog
        open={creating || editingId != null}
        goal={editingId ? goals.find((g) => g.id === editingId) : undefined}
        onClose={() => {
          setCreating(false);
          setEditingId(null);
        }}
        onSubmit={(name, amount) => {
          if (editingId) {
            editGoal(editingId, { name, targetAmount: amount });
            toast.success("Meta actualizada");
          } else {
            createGoal(name, amount);
            toast.success("Meta plantada", {
              description: "Tu semilla ya empezó a brillar.",
            });
          }
          setCreating(false);
          setEditingId(null);
        }}
      />

      {/* Delete confirmation */}
      <AnimatePresence>
        {confirmId && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-earth/40 backdrop-blur-sm"
              onClick={() => setConfirmId(null)}
            />
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10 }}
              className="fixed inset-x-4 top-1/2 z-50 mx-auto max-w-sm -translate-y-1/2 rounded-3xl bg-paper p-6 shadow-lifted"
            >
              <h3 className="font-serif text-xl text-earth">
                ¿Decir adiós a esta planta?
              </h3>
              <p className="mt-2 text-[13px] text-earth-soft">
                Este progreso no se puede recuperar. La planta y su historial
                dejarán tu jardín.
              </p>
              <div className="mt-5 flex gap-2">
                <button
                  onClick={() => setConfirmId(null)}
                  className="flex-1 rounded-full border border-border bg-cream py-2.5 text-[13px] font-medium text-earth"
                >
                  Mantener
                </button>
                <button
                  onClick={() => {
                    deleteGoal(confirmId);
                    setConfirmId(null);
                    toast("Meta eliminada", {
                      description: "Cuidaste esta planta hasta aquí. Gracias.",
                    });
                  }}
                  className="flex-1 rounded-full bg-terracotta py-2.5 text-[13px] font-medium text-primary-foreground"
                >
                  Sí, eliminar
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {withdrawGoal && (
          <WithdrawDialog
            goal={withdrawGoal}
            onClose={() => setWithdrawId(null)}
            onConfirm={(amount) => {
              withdrawFromGoal(withdrawGoal.id, amount);
              setWithdrawId(null);
              toast("Retiro registrado", {
                description: "Sin culpa: para eso guardabas.",
              });
            }}
          />
        )}
      </AnimatePresence>
    </main>
  );
}

function WithdrawDialog({
  goal,
  onClose,
  onConfirm,
}: {
  goal: Goal;
  onClose: () => void;
  onConfirm: (amount: number) => void;
}) {
  const [amount, setAmount] = useState("");
  const num = Number(amount || "0");
  const valid = num > 0 && num <= goal.savedAmount;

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
        className="fixed inset-x-4 top-[18%] z-50 mx-auto max-w-sm rounded-3xl bg-paper p-6 shadow-lifted"
      >
        <div className="mb-2 flex items-center justify-between">
          <h3 className="font-serif text-xl text-earth">Retirar de la meta</h3>
          <button
            onClick={onClose}
            aria-label="Cerrar"
            className="grid h-8 w-8 place-items-center rounded-full text-earth-soft"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="text-[13px] text-earth-soft">
          {goal.name} tiene {formatCurrency(goal.savedAmount)} guardados. Los
          imprevistos pasan; tu planta sigue contigo.
        </p>
        <input
          inputMode="numeric"
          value={amount}
          onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, ""))}
          placeholder="0"
          className="mt-4 w-full rounded-2xl border border-border bg-cream px-4 py-3 font-serif text-lg text-earth outline-none focus:border-sage"
        />
        <button
          disabled={!valid}
          onClick={() => onConfirm(num)}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-terracotta py-3.5 font-serif text-lg text-primary-foreground shadow-soft disabled:opacity-40"
        >
          <ArrowDownLeft className="h-5 w-5" /> Retirar
        </button>
      </motion.div>
    </>
  );
}

function GoalCard({
  goal,
  active,
  onActivate,
  onEdit,
  onDelete,
  onWithdraw,
}: {
  goal: Goal;
  active: boolean;
  onActivate: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onWithdraw: () => void;
}) {
  const pct = Math.min(100, Math.round((goal.savedAmount / goal.targetAmount) * 100));
  const level = Math.min(25, Math.max(1, Math.floor((pct / 100) * 25)));
  const stage = stageForLevel(level);
  return (
    <div
      className={`card-paper p-4 transition ${
        active ? "ring-2 ring-sage/50" : ""
      }`}
    >
      <div className="flex items-start gap-3">
        <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-2xl bg-sage/10">
          <img
            src={stage.image}
            alt=""
            className="h-full w-full object-contain"
            loading="lazy"
          />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="truncate font-serif text-lg font-medium text-earth">
              {goal.name}
            </h3>
            {goal.bloomed && (
              <span className="rounded-full bg-honey/25 px-2 py-0.5 text-[11px] font-medium text-earth">
                Florecida
              </span>
            )}
          </div>
          <p className="mt-0.5 text-[12px] text-earth-soft">
            {formatCurrency(goal.savedAmount)} de{" "}
            {formatCurrency(goal.targetAmount)}
          </p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-sage/15">
            <div
              className="h-full rounded-full"
              style={{
                width: `${pct}%`,
                background:
                  "linear-gradient(90deg, var(--sage) 0%, var(--sage-deep) 60%, var(--honey) 100%)",
              }}
            />
          </div>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        {!active ? (
          <button
            onClick={onActivate}
            className="rounded-full bg-sage/15 px-3 py-1.5 text-[12px] font-medium text-sage-deep"
          >
            Activar en jardín
          </button>
        ) : (
          <span className="rounded-full bg-sage/15 px-3 py-1.5 text-[12px] font-medium text-sage-deep">
            En tu jardín
          </span>
        )}
        <div className="flex items-center gap-1">
          {goal.savedAmount > 0 && (
            <button
              onClick={onWithdraw}
              className="rounded-full bg-cream px-3 py-1.5 text-[12px] font-medium text-earth-soft"
            >
              Retirar
            </button>
          )}
          <button
            onClick={onEdit}
            className="grid h-8 w-8 place-items-center rounded-full text-earth-soft hover:bg-cream"
            aria-label="Editar"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            onClick={onDelete}
            className="grid h-8 w-8 place-items-center rounded-full text-terracotta hover:bg-cream"
            aria-label="Eliminar"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

function GoalDialog({
  open,
  goal,
  onClose,
  onSubmit,
}: {
  open: boolean;
  goal?: Goal;
  onClose: () => void;
  onSubmit: (name: string, amount: number) => void;
}) {
  const [name, setName] = useState(goal?.name ?? "");
  const [amount, setAmount] = useState(
    goal?.targetAmount ? String(goal.targetAmount) : "",
  );

  // Sync when editing another goal
  useSyncFields(open, goal, setName, setAmount);

  if (!open) return null;
  const num = Number(amount || "0");
  const valid = name.trim().length > 0 && num > 0;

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
        className="fixed inset-x-4 top-[15%] z-50 mx-auto max-w-sm rounded-3xl bg-paper p-6 shadow-lifted"
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-serif text-xl text-earth">
            {goal ? "Editar meta" : "Nueva meta"}
          </h3>
          <button
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-full text-earth-soft"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <label className="block text-[12px] font-medium text-earth-soft">
          Nombre
        </label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Fondo de viaje"
          className="mt-1 w-full rounded-2xl border border-border bg-cream px-4 py-3 font-serif text-lg text-earth outline-none focus:border-sage"
        />
        <label className="mt-4 block text-[12px] font-medium text-earth-soft">
          Monto objetivo
        </label>
        <input
          inputMode="numeric"
          value={amount}
          onChange={(e) => setAmount(e.target.value.replace(/[^0-9]/g, ""))}
          placeholder="500000"
          className="mt-1 w-full rounded-2xl border border-border bg-cream px-4 py-3 font-serif text-lg text-earth outline-none focus:border-sage"
        />
        <button
          disabled={!valid}
          onClick={() => onSubmit(name.trim(), num)}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-sage-deep py-3.5 font-serif text-lg text-primary-foreground shadow-soft disabled:opacity-40"
        >
          <Check className="h-5 w-5" />
          {goal ? "Guardar" : "Plantar meta"}
        </button>
      </motion.div>
    </>
  );
}

function useSyncFields(
  open: boolean,
  goal: Goal | undefined,
  setName: (s: string) => void,
  setAmount: (s: string) => void,
) {
  // Reset when opening
  if (open) {
    // fine to do this at render — it's cheap and syncs on modal open
  }
  // simple synchronous side sync using module-level ref
  const key = `${open}:${goal?.id ?? "new"}`;
  if (lastKey.value !== key) {
    lastKey.value = key;
    setName(goal?.name ?? "");
    setAmount(goal?.targetAmount ? String(goal.targetAmount) : "");
  }
}
const lastKey = { value: "" };
