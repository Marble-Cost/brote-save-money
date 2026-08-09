import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { useFlorecerStore, usePaydays } from "@/lib/store";
import { ACHIEVEMENTS, evaluateAchievements } from "@/lib/achievements";
import { periodRange, summarize } from "@/lib/finance";

/** Detecta y otorga logros nuevos, con aviso al usuario. */
export function useAchievementWatcher() {
  const state = useFlorecerStore();
  const paydays = usePaydays();
  const unlock = useFlorecerStore((s) => s.unlockAchievements);
  const lastRun = useRef("");

  useEffect(() => {
    const { start, end } = periodRange(paydays);
    const period = summarize(state.transactions, start, end);
    const budgetRespected =
      Object.keys(state.budgets).length > 0 &&
      Object.entries(state.budgets).every(
        ([cat, limit]) =>
          (period.byCategory[cat as keyof typeof period.byCategory] ?? 0) <= (limit ?? 0),
      ) &&
      period.spent > 0;

    const won = evaluateAchievements({
      transactions: state.transactions.length,
      goals: state.goals.length,
      savings: state.transactions.filter((t) => t.kind === "ahorro" && t.amount > 0).length,
      streak: state.streakDays,
      bloomed: state.completedFlowers.length,
      level: state.level,
      periodPositive: period.income > 0 && period.available > 0,
      budgetRespected,
    });

    const fresh = won.filter((id) => !state.achievements.includes(id));
    const signature = fresh.join(",");
    if (fresh.length === 0 || signature === lastRun.current) return;
    lastRun.current = signature;

    const coins = fresh.reduce(
      (sum, id) => sum + (ACHIEVEMENTS.find((a) => a.id === id)?.reward ?? 0),
      0,
    );
    unlock(fresh, coins);
    for (const id of fresh) {
      const a = ACHIEVEMENTS.find((x) => x.id === id);
      if (a) toast.success(`Logro: ${a.name}`, { description: `${a.description} +${a.reward} monedas` });
    }
  }, [
    state.transactions,
    state.goals,
    state.streakDays,
    state.completedFlowers,
    state.level,
    state.budgets,
    state.achievements,
    paydays,
    unlock,
  ]);
}

/** Aplica el tema claro/oscuro elegido en Ajustes. */
export function useTheme() {
  const theme = useFlorecerStore((s) => s.settings.theme);
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
  }, [theme]);
}
