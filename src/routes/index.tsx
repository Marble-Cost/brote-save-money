import { ClientGate } from "@/components/ClientGate";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Plus, Flame, Coins, Sparkles, Settings, Shield, AlertTriangle } from "lucide-react";
import { toast } from "sonner";

import { PlantScene } from "@/components/PlantScene";
import { XpVine } from "@/components/XpVine";
import { RegistroSheet } from "@/components/RegistroSheet";
import { BalanceCard } from "@/components/BalanceCard";
import { Onboarding } from "@/components/Onboarding";
import { BloomCelebration } from "@/components/BloomCelebration";
import { useAchievementWatcher, useTheme } from "@/hooks/use-florecer";
import {
  useActiveGoal,
  useFinancialWeather,
  useFlorecerStore,
  usePaydays,
  CATEGORY_LABELS,
  type Category,
} from "@/lib/store";
import { periodRange, summarize } from "@/lib/finance";
import { formatCurrency } from "@/lib/format";
import { stageForLevel } from "@/lib/plant-stages";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Tu jardín — Florecer" },
      {
        name: "description",
        content:
          "Mira en tiempo real tu dinero disponible del ciclo, cuánto puedes gastar por día y cómo crece tu planta con cada ahorro.",
      },
      { property: "og:title", content: "Tu jardín — Florecer" },
      {
        property: "og:description",
        content: "Disponible real, gastos fijos, metas y una planta que florece contigo.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <ClientGate>
      <Garden />
    </ClientGate>
  ),
});


const WEATHER_COPY = {
  sunny: "Hoy tu planta recibe sol.",
  calm: "Un día tranquilo en el jardín.",
  cloudy: "Un día nublado — tu planta descansa.",
  dry: "Tu planta tiene sed: lleva días sin noticias tuyas.",
} as const;

function Garden() {
  const [open, setOpen] = useState(false);
  const [pulseKey, setPulseKey] = useState(0);
  const [bloom, setBloom] = useState<{ name: string; amount: number } | null>(null);

  useTheme();
  useAchievementWatcher();

  const weather = useFinancialWeather();
  const goal = useActiveGoal();
  const xp = useFlorecerStore((s) => s.xp);
  const level = useFlorecerStore((s) => s.level);
  const coins = useFlorecerStore((s) => s.coins);
  const streakDays = useFlorecerStore((s) => s.streakDays);
  const shields = useFlorecerStore((s) => s.streakShields);
  const goalsCount = useFlorecerStore((s) => s.goals.length);
  const goals = useFlorecerStore((s) => s.goals);
  const budgets = useFlorecerStore((s) => s.budgets);
  const transactions = useFlorecerStore((s) => s.transactions);
  const payday = usePaydays();
  const stage = stageForLevel(level);

  // Aviso temprano de presupuesto (80% o más)
  const alerts = useMemo(() => {
    const { start, end } = periodRange(payday);
    const { byCategory } = summarize(transactions, start, end);
    const daysLeft = Math.max(
      1,
      Math.ceil((end.getTime() - Date.now()) / 86_400_000),
    );
    return Object.entries(budgets)
      .map(([cat, limit]) => {
        const spent = byCategory[cat as Category] ?? 0;
        const pct = limit ? Math.round((spent / limit) * 100) : 0;
        return { cat: cat as Category, spent, limit: limit ?? 0, pct, daysLeft };
      })
      .filter((a) => a.pct >= 80);
  }, [budgets, transactions, payday]);

  // Detecta metas que acaban de florecer para lanzar la celebración
  const bloomedRef = useRef<string[] | null>(null);
  useEffect(() => {
    const current = goals.filter((g) => g.bloomed).map((g) => g.id);
    if (bloomedRef.current === null) {
      bloomedRef.current = current;
      return;
    }
    const isNew = current.find((id) => !bloomedRef.current!.includes(id));
    bloomedRef.current = current;
    if (isNew) {
      const g = goals.find((x) => x.id === isNew);
      if (g) setBloom({ name: g.name, amount: g.savedAmount });
    }
  }, [goals]);

  const progressPct = goal
    ? Math.min(100, Math.round((goal.savedAmount / goal.targetAmount) * 100))
    : 0;

  return (
    <main className="relative flex min-h-dvh flex-col px-5 pt-4">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-2xl font-medium text-earth">{greeting()}</h1>
          <p className="mt-0.5 text-[13px] text-earth-soft">{WEATHER_COPY[weather]}</p>
        </div>
        <div className="flex items-center gap-1.5">
          <Chip icon={<Flame className="h-3.5 w-3.5" />}>{streakDays}d</Chip>
          {shields > 0 && <Chip icon={<Shield className="h-3.5 w-3.5" />}>{shields}</Chip>}
          <Chip icon={<Coins className="h-3.5 w-3.5" />}>{coins}</Chip>
          <Link
            to="/logros"
            aria-label="Jardín de logros"
            className="grid h-9 w-9 place-items-center rounded-full bg-paper/80 text-honey shadow-soft"
          >
            <Sparkles className="h-4 w-4" />
          </Link>
          <Link
            to="/ajustes"
            aria-label="Ajustes"
            className="grid h-9 w-9 place-items-center rounded-full bg-paper/80 text-earth-soft shadow-soft"
          >
            <Settings className="h-4 w-4" />
          </Link>
        </div>
      </header>

      <div className="mt-4">
        <PlantScene level={level} weather={weather} pulseKey={pulseKey} />
      </div>

      <div className="mt-1 text-center">
        <p className="text-xs uppercase tracking-[0.2em] text-earth-soft/90">Etapa</p>
        <p className="font-serif text-lg font-medium text-earth">{stage.name}</p>
      </div>

      <div className="mt-5">
        <BalanceCard />
      </div>

      {alerts.length > 0 && (
        <div className="mt-3 space-y-2">
          {alerts.map((a) => (
            <div
              key={a.cat}
              className={`flex items-start gap-2 rounded-2xl px-3.5 py-3 text-[13px] ${
                a.pct >= 100
                  ? "bg-terracotta/15 text-terracotta"
                  : "bg-honey/20 text-earth"
              }`}
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <p>
                {a.pct >= 100 ? "Pasaste" : "Vas por el " + a.pct + "% de"} tu presupuesto
                de <b>{CATEGORY_LABELS[a.cat]}</b> ({formatCurrency(a.spent)} de{" "}
                {formatCurrency(a.limit)}) y quedan {a.daysLeft} días del ciclo.
              </p>
            </div>
          ))}
        </div>
      )}

      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="card-paper mt-4 p-4"
      >
        {goal ? (
          <>
            <div className="flex items-baseline justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs uppercase tracking-wider text-earth-soft">
                  Meta activa
                </p>
                <p className="truncate font-serif text-lg font-medium text-earth">
                  {goal.name}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="font-serif text-lg font-medium text-sage-deep">
                  {progressPct}%
                </p>
              </div>
            </div>
            <div className="mt-3">
              <XpVine xp={xp} level={level} />
            </div>
            <p className="mt-3 text-[13px] text-earth-soft">
              <span className="font-medium text-earth">
                {formatCurrency(goal.savedAmount)}
              </span>{" "}
              de {formatCurrency(goal.targetAmount)}
            </p>
          </>
        ) : (
          <div>
            <p className="text-xs uppercase tracking-wider text-earth-soft">
              Sin meta activa
            </p>
            <p className="mt-1 font-serif text-lg font-medium text-earth">
              Planta tu primera semilla
            </p>
            <p className="mt-1 text-[13px] text-earth-soft">
              Crea una meta en la pestaña <b>Metas</b> para empezar a ahorrar.
            </p>
            <div className="mt-3">
              <XpVine xp={xp} level={level} />
            </div>
          </div>
        )}
      </motion.section>

      {goalsCount > 1 && (
        <p className="mt-3 text-center text-xs text-earth-soft">
          {goalsCount} plantas creciendo en tu jardín
        </p>
      )}

      <motion.button
        whileTap={{ scale: 0.94 }}
        onClick={() => setOpen(true)}
        aria-label="Registrar movimiento"
        className="fixed bottom-24 left-1/2 z-30 flex h-16 w-16 -translate-x-1/2 items-center justify-center rounded-full text-primary-foreground shadow-lifted"
        style={{
          background:
            "linear-gradient(135deg, var(--sage-deep) 0%, var(--sage) 60%, var(--honey) 130%)",
        }}
      >
        <Plus className="h-7 w-7" strokeWidth={2.4} />
      </motion.button>

      <RegistroSheet
        open={open}
        onOpenChange={setOpen}
        onSaved={(xpGained) => {
          setPulseKey((k) => k + 1);
          if (xpGained > 0) {
            toast.success(`+${xpGained} XP`, {
              description: "Tu planta respira un poco más profundo.",
            });
          }
        }}
      />

      <Onboarding />
      <BloomCelebration
        goalName={bloom?.name ?? null}
        amount={bloom?.amount ?? 0}
        onClose={() => setBloom(null)}
      />
    </main>
  );
}

function greeting() {
  const h = new Date().getHours();
  if (h < 6) return "Buenas noches";
  if (h < 12) return "Buenos días";
  if (h < 19) return "Buenas tardes";
  return "Buenas noches";
}

function Chip({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-paper/80 px-2.5 py-1.5 text-xs font-medium text-earth shadow-soft">
      <span className="text-honey">{icon}</span>
      {children}
    </span>
  );
}
