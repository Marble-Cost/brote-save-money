import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useEffect, useMemo, useState } from "react";
import { xpForLevel, xpForSavings } from "./plant-stages";
import {
  periodRange,
  summarize,
  pendingFixed,
  normalizePaydays,
  type Summary,
} from "./finance";

/** Días de cobro del usuario (soporta pago quincenal o múltiple). */
export function usePaydays(): number[] {
  const settings = useFlorecerStore((s) => s.settings);
  return useMemo(
    () => normalizePaydays(settings.paydays ?? settings.payday),
    [settings.paydays, settings.payday],
  );
}


export type Category =
  | "comida"
  | "transporte"
  | "hogar"
  | "ocio"
  | "salud"
  | "otros";

export const CATEGORY_LABELS: Record<Category, string> = {
  comida: "Comida",
  transporte: "Transporte",
  hogar: "Hogar",
  ocio: "Ocio",
  salud: "Salud",
  otros: "Otros",
};

export type TxKind = "ingreso" | "gasto" | "ahorro";

export type Transaction = {
  id: string;
  kind: TxKind;
  amount: number;
  category?: Category;
  goalId?: string;
  note?: string;
  createdAt: string; // ISO
};

export type Goal = {
  id: string;
  name: string;
  targetAmount: number;
  savedAmount: number;
  createdAt: string;
  bloomed: boolean;
};

/** Gasto fijo mensual (arriendo, servicios, suscripciones…) */
export type Recurring = {
  id: string;
  name: string;
  amount: number;
  dayOfMonth: number;
};

export type Settings = {
  payday: number; // (legado) primer día de cobro
  paydays?: number[]; // días de cobro del mes (quincenal, semanal…)
  theme: "light" | "dark";
  reminders: boolean;
};


export type Boost = { id: string; expiresAt: number };

export type ShopKind = "seeds" | "care" | "decor";

export type Equipped = { seed: string; pot: string | null };

type State = {
  xp: number;
  level: number;
  coins: number;
  streakDays: number;
  bestStreak: number;
  streakShields: number;
  lastActiveDate: string | null;
  activeGoalId: string | null;
  goals: Goal[];
  transactions: Transaction[];
  completedFlowers: string[]; // goal ids
  onboarded: boolean;
  inventory: string[];
  equipped: Equipped;
  recurring: Recurring[];
  budgets: Partial<Record<Category, number>>;
  settings: Settings;
  achievements: string[];
  boosts: Boost[];

  addIncome: (amount: number, date?: string) => number; // returns XP granted
  addExpense: (amount: number, category: Category, date?: string) => number;
  addSavings: (amount: number, goalId: string, date?: string) => number;
  updateTransaction: (id: string, patch: Partial<Transaction>) => void;
  deleteTransaction: (id: string) => void;
  restoreTransaction: (tx: Transaction) => void;
  createGoal: (name: string, target: number) => Goal;
  editGoal: (id: string, patch: Partial<Pick<Goal, "name" | "targetAmount">>) => void;
  deleteGoal: (id: string) => void;
  withdrawFromGoal: (goalId: string, amount: number) => void;
  setActiveGoal: (id: string | null) => void;
  addRecurring: (r: Omit<Recurring, "id">) => void;
  deleteRecurring: (id: string) => void;
  setBudget: (category: Category, amount: number | null) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  buyItem: (item: { id: string; price: number; kind: ShopKind }) => "ok" | "owned" | "insufficient";
  equipItem: (kind: ShopKind, id: string) => void;
  consumeCare: (id: string) => boolean;
  buyShield: () => "ok" | "insufficient";
  unlockAchievements: (ids: string[], coins: number) => void;
  markOnboarded: () => void;
  reset: () => void;
};

function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

function boostMultiplier(boosts: Boost[]): number {
  const now = Date.now();
  return boosts.some((b) => b.id === "fertilizante" && b.expiresAt > now) ? 1.5 : 1;
}

function grantXp(state: State, amount: number): { xp: number; level: number; coins: number } {
  const gained = Math.round(amount * boostMultiplier(state.boosts));
  let xp = state.xp + gained;
  let level = state.level;
  let coins = state.coins;
  while (xp >= xpForLevel(level)) {
    xp -= xpForLevel(level);
    level += 1;
    coins += 10; // 10 monedas por subir de nivel
  }
  return { xp, level, coins };
}

function bumpStreak(state: State) {
  const today = new Date().toISOString().slice(0, 10);
  if (state.lastActiveDate === today) {
    return {
      streakDays: state.streakDays,
      bestStreak: state.bestStreak,
      streakShields: state.streakShields,
      lastActiveDate: today,
    };
  }
  const day = 86_400_000;
  const yesterday = new Date(Date.now() - day).toISOString().slice(0, 10);
  const twoDaysAgo = new Date(Date.now() - 2 * day).toISOString().slice(0, 10);

  let streakDays: number;
  let streakShields = state.streakShields;
  if (state.lastActiveDate === yesterday) {
    streakDays = state.streakDays + 1;
  } else if (state.lastActiveDate === twoDaysAgo && streakShields > 0) {
    // El escudo cubre el día perdido
    streakShields -= 1;
    streakDays = state.streakDays + 1;
  } else {
    streakDays = 1;
  }
  return {
    streakDays,
    bestStreak: Math.max(state.bestStreak, streakDays),
    streakShields,
    lastActiveDate: today,
  };
}

/** XP base por registrar cualquier movimiento (premia la constancia). */
const XP_REGISTRO = 1;

const initial = {
  xp: 0,
  level: 1,
  coins: 0,
  streakDays: 0,
  bestStreak: 0,
  streakShields: 0,
  lastActiveDate: null as string | null,
  activeGoalId: null as string | null,
  goals: [] as Goal[],
  transactions: [] as Transaction[],
  completedFlowers: [] as string[],
  onboarded: false,
  inventory: ["suculenta"],
  equipped: { seed: "suculenta", pot: null } as Equipped,
  recurring: [] as Recurring[],
  budgets: {} as Partial<Record<Category, number>>,
  settings: {
    payday: 1,
    paydays: [1],
    theme: "light",
    reminders: false,
  } as Settings,

  achievements: [] as string[],
  boosts: [] as Boost[],
};

export const useFlorecerStore = create<State>()(
  persist(
    (set, get) => ({
      ...initial,

      addIncome: (amount, date) => {
        const gained = 3;
        set((s) => {
          const g = grantXp(s, gained);
          return {
            ...g,
            ...bumpStreak(s),
            transactions: sortTx([
              {
                id: uid(),
                kind: "ingreso",
                amount,
                createdAt: date ?? new Date().toISOString(),
              },
              ...s.transactions,
            ]),
          };
        });
        return gained;
      },

      addExpense: (amount, category, date) => {
        set((s) => {
          const g = grantXp(s, XP_REGISTRO);
          return {
            ...g,
            ...bumpStreak(s),
            transactions: sortTx([
              {
                id: uid(),
                kind: "gasto",
                amount,
                category,
                createdAt: date ?? new Date().toISOString(),
              },
              ...s.transactions,
            ]),
          };
        });
        return XP_REGISTRO;
      },

      addSavings: (amount, goalId, date) => {
        const gained = xpForSavings(amount);
        set((s) => {
          const g = grantXp(s, gained);
          const goals = s.goals.map((goal) => {
            if (goal.id !== goalId) return goal;
            const saved = goal.savedAmount + amount;
            const bloomed = goal.bloomed || saved >= goal.targetAmount;
            return { ...goal, savedAmount: saved, bloomed };
          });
          const wasBloomed = s.goals.find((x) => x.id === goalId)?.bloomed;
          const nowBloomed = goals.find((x) => x.id === goalId)?.bloomed;
          const completedFlowers =
            !wasBloomed && nowBloomed
              ? [...s.completedFlowers, goalId]
              : s.completedFlowers;
          return {
            ...g,
            ...bumpStreak(s),
            goals,
            completedFlowers,
            transactions: sortTx([
              {
                id: uid(),
                kind: "ahorro",
                amount,
                goalId,
                createdAt: date ?? new Date().toISOString(),
              },
              ...s.transactions,
            ]),
          };
        });
        return gained;
      },

      updateTransaction: (id, patch) => {
        set((s) => {
          const old = s.transactions.find((t) => t.id === id);
          if (!old) return s;
          const next = { ...old, ...patch };
          let goals = s.goals;
          if (old.kind === "ahorro" && old.goalId) {
            const delta = next.amount - old.amount;
            goals = s.goals.map((g) =>
              g.id === old.goalId
                ? { ...g, savedAmount: Math.max(0, g.savedAmount + delta) }
                : g,
            );
          }
          return {
            goals,
            transactions: sortTx(
              s.transactions.map((t) => (t.id === id ? next : t)),
            ),
          };
        });
      },

      deleteTransaction: (id) => {
        set((s) => {
          const tx = s.transactions.find((t) => t.id === id);
          let goals = s.goals;
          if (tx?.kind === "ahorro" && tx.goalId) {
            goals = s.goals.map((g) =>
              g.id === tx.goalId
                ? { ...g, savedAmount: Math.max(0, g.savedAmount - tx.amount) }
                : g,
            );
          }
          return { goals, transactions: s.transactions.filter((t) => t.id !== id) };
        });
      },

      restoreTransaction: (tx) => {
        set((s) => {
          let goals = s.goals;
          if (tx.kind === "ahorro" && tx.goalId) {
            goals = s.goals.map((g) =>
              g.id === tx.goalId
                ? { ...g, savedAmount: g.savedAmount + tx.amount }
                : g,
            );
          }
          return { goals, transactions: sortTx([tx, ...s.transactions]) };
        });
      },

      createGoal: (name, target) => {
        const goal: Goal = {
          id: uid(),
          name,
          targetAmount: target,
          savedAmount: 0,
          createdAt: new Date().toISOString(),
          bloomed: false,
        };
        set((s) => ({
          goals: [...s.goals, goal],
          activeGoalId: s.activeGoalId ?? goal.id,
        }));
        return goal;
      },

      editGoal: (id, patch) => {
        set((s) => ({
          goals: s.goals.map((g) => {
            if (g.id !== id) return g;
            const next = { ...g, ...patch };
            if (patch.targetAmount != null && next.savedAmount >= next.targetAmount) {
              next.bloomed = true;
            }
            return next;
          }),
          completedFlowers: (() => {
            const g = s.goals.find((x) => x.id === id);
            if (!g) return s.completedFlowers;
            const next =
              patch.targetAmount != null &&
              g.savedAmount >= patch.targetAmount &&
              !g.bloomed;
            return next && !s.completedFlowers.includes(id)
              ? [...s.completedFlowers, id]
              : s.completedFlowers;
          })(),
        }));
      },

      deleteGoal: (id) => {
        set((s) => {
          const goals = s.goals.filter((g) => g.id !== id);
          const activeGoalId =
            s.activeGoalId === id ? goals[0]?.id ?? null : s.activeGoalId;
          return {
            goals,
            activeGoalId,
            completedFlowers: s.completedFlowers.filter((g) => g !== id),
          };
        });
      },

      /** Sacar dinero de una meta (imprevistos). Vuelve a tu disponible. */
      withdrawFromGoal: (goalId, amount) => {
        set((s) => {
          const goal = s.goals.find((g) => g.id === goalId);
          if (!goal) return s;
          const real = Math.min(amount, goal.savedAmount);
          if (real <= 0) return s;
          return {
            goals: s.goals.map((g) =>
              g.id === goalId
                ? { ...g, savedAmount: g.savedAmount - real }
                : g,
            ),
            transactions: sortTx([
              {
                id: uid(),
                kind: "ahorro",
                amount: -real,
                goalId,
                note: "Retiro de la meta",
                createdAt: new Date().toISOString(),
              },
              ...s.transactions,
            ]),
          };
        });
      },

      setActiveGoal: (id) => set({ activeGoalId: id }),

      addRecurring: (r) =>
        set((s) => ({ recurring: [...s.recurring, { ...r, id: uid() }] })),

      deleteRecurring: (id) =>
        set((s) => ({ recurring: s.recurring.filter((r) => r.id !== id) })),

      setBudget: (category, amount) =>
        set((s) => {
          const budgets = { ...s.budgets };
          if (amount == null || amount <= 0) delete budgets[category];
          else budgets[category] = amount;
          return { budgets };
        }),

      updateSettings: (patch) =>
        set((s) => ({ settings: { ...s.settings, ...patch } })),

      buyItem: ({ id, price, kind }) => {
        const s = get();
        if (kind !== "care" && s.inventory.includes(id)) return "owned";
        if (s.coins < price) return "insufficient";
        set((st) => ({
          coins: st.coins - price,
          inventory: st.inventory.includes(id) ? st.inventory : [...st.inventory, id],
          equipped:
            kind === "seeds"
              ? { ...st.equipped, seed: id }
              : kind === "decor"
                ? { ...st.equipped, pot: id }
                : st.equipped,
        }));
        return "ok";
      },

      equipItem: (kind, id) => {
        set((st) => {
          if (!st.inventory.includes(id)) return st;
          if (kind === "seeds") return { equipped: { ...st.equipped, seed: id } };
          if (kind === "decor") return { equipped: { ...st.equipped, pot: id } };
          return st;
        });
      },

      /** Usa un cuidado: activa su efecto real por 24 h. */
      consumeCare: (id) => {
        const s = get();
        if (!s.inventory.includes(id)) return false;
        const expiresAt = Date.now() + 24 * 60 * 60 * 1000;
        set((st) => ({
          inventory: st.inventory.filter((x) => x !== id),
          boosts: [...st.boosts.filter((b) => b.id !== id), { id, expiresAt }],
        }));
        return true;
      },

      buyShield: () => {
        const s = get();
        if (s.coins < 25) return "insufficient";
        set((st) => ({ coins: st.coins - 25, streakShields: st.streakShields + 1 }));
        return "ok";
      },

      unlockAchievements: (ids, coins) => {
        if (ids.length === 0) return;
        set((s) => ({
          achievements: [...s.achievements, ...ids],
          coins: s.coins + coins,
        }));
      },

      markOnboarded: () => set({ onboarded: true }),
      reset: () => set({ ...initial }),
    }),
    { name: "florecer-v1" },
  ),
);

function sortTx(list: Transaction[]): Transaction[] {
  return [...list].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

/** Client-side hydration gate — call in pages before reading persisted store. */
export function useHydrated(): boolean {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    void useFlorecerStore.persist.rehydrate();
    setHydrated(true);
  }, []);
  return hydrated;
}

/** Selectors */
export function useActiveGoal(): Goal | undefined {
  return useFlorecerStore((s) => s.goals.find((g) => g.id === s.activeGoalId));
}

export function useFinancialWeather(): "sunny" | "calm" | "cloudy" | "dry" {
  return useFlorecerStore((s) => {
    const now = Date.now();
    const day = 86_400_000;
    const last = s.lastActiveDate ? new Date(s.lastActiveDate).getTime() : 0;
    if (s.transactions.length > 0 && now - last > 2 * day) return "dry";
    const today = s.transactions.filter(
      (t) => t.kind === "gasto" && now - new Date(t.createdAt).getTime() < day,
    );
    const last7 = s.transactions.filter(
      (t) => t.kind === "gasto" && now - new Date(t.createdAt).getTime() < 7 * day,
    );
    const savedToday = s.transactions
      .filter((t) => t.kind === "ahorro" && now - new Date(t.createdAt).getTime() < day)
      .reduce((sum, t) => sum + t.amount, 0);
    const spentToday = today.reduce((sum, t) => sum + t.amount, 0);
    const avg = last7.length ? last7.reduce((sum, t) => sum + t.amount, 0) / 7 : 0;
    if (savedToday > 0) return "sunny";
    if (spentToday <= avg) return "calm";
    return "cloudy";
  });
}

export type PeriodBalance = Summary & {
  fixedPending: number;
  realAvailable: number;
  dailyAllowance: number;
  daysLeft: number;
  lifetimeAvailable: number;
};

/** Balance del ciclo de pago actual + dinero ya comprometido. */
export function usePeriodBalance(): PeriodBalance {
  const transactions = useFlorecerStore((s) => s.transactions);
  const recurring = useFlorecerStore((s) => s.recurring);
  const payday = usePaydays();

  const now = new Date();
  const { start, end } = periodRange(payday, now);
  const summary = summarize(transactions, start, end);
  const fixedPending = pendingFixed(recurring, payday, now);

  const realAvailable = summary.available - fixedPending;
  const daysLeft = Math.max(
    1,
    Math.ceil((end.getTime() - now.getTime()) / 86_400_000),
  );
  const lifetime = summarize(transactions);
  return {
    ...summary,
    fixedPending,
    realAvailable,
    daysLeft,
    dailyAllowance: Math.max(0, realAvailable) / daysLeft,
    lifetimeAvailable: lifetime.available,
  };
}

/** Balance histórico (todo el tiempo). */
export function useBalance(): {
  income: number;
  spent: number;
  saved: number;
  available: number;
} {
  const transactions = useFlorecerStore((s) => s.transactions);
  const s = summarize(transactions);
  return { income: s.income, spent: s.spent, saved: s.saved, available: s.available };
}
