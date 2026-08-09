import type { Category } from "./store";

export type Weather = "sunny" | "calm" | "cloudy" | "dry";

export type Achievement = {
  id: string;
  name: string;
  description: string;
  reward: number; // monedas
};

export const ACHIEVEMENTS: Achievement[] = [
  { id: "primer-registro", name: "Primer paso", description: "Registraste tu primer movimiento.", reward: 5 },
  { id: "primera-meta", name: "Semilla plantada", description: "Creaste tu primera meta de ahorro.", reward: 5 },
  { id: "primer-ahorro", name: "Primera gota", description: "Guardaste dinero en una meta.", reward: 10 },
  { id: "racha-3", name: "Tres días seguidos", description: "Registraste 3 días consecutivos.", reward: 10 },
  { id: "racha-7", name: "Una semana firme", description: "7 días consecutivos registrando.", reward: 20 },
  { id: "racha-30", name: "Un mes de hábito", description: "30 días consecutivos registrando.", reward: 50 },
  { id: "meta-florecida", name: "Primera flor", description: "Completaste una meta al 100%.", reward: 30 },
  { id: "tres-flores", name: "Jardín en marcha", description: "Tres metas florecidas.", reward: 60 },
  { id: "mes-en-verde", name: "Mes en verde", description: "Cerraste un ciclo gastando menos de lo que ingresó.", reward: 25 },
  { id: "presupuesto-fiel", name: "Presupuesto respetado", description: "Definiste un presupuesto y no lo pasaste.", reward: 20 },
  { id: "50-registros", name: "Constancia", description: "50 movimientos registrados.", reward: 25 },
  { id: "nivel-10", name: "Planta joven", description: "Llegaste al nivel 10.", reward: 30 },
];

export type AchievementInput = {
  transactions: number;
  goals: number;
  savings: number;
  streak: number;
  bloomed: number;
  level: number;
  periodPositive: boolean;
  budgetRespected: boolean;
};

export function evaluateAchievements(input: AchievementInput): string[] {
  const won: string[] = [];
  if (input.transactions >= 1) won.push("primer-registro");
  if (input.transactions >= 50) won.push("50-registros");
  if (input.goals >= 1) won.push("primera-meta");
  if (input.savings >= 1) won.push("primer-ahorro");
  if (input.streak >= 3) won.push("racha-3");
  if (input.streak >= 7) won.push("racha-7");
  if (input.streak >= 30) won.push("racha-30");
  if (input.bloomed >= 1) won.push("meta-florecida");
  if (input.bloomed >= 3) won.push("tres-flores");
  if (input.level >= 10) won.push("nivel-10");
  if (input.periodPositive) won.push("mes-en-verde");
  if (input.budgetRespected) won.push("presupuesto-fiel");
  return won;
}

export type BudgetStatus = {
  category: Category;
  label: string;
  spent: number;
  limit: number;
  pct: number;
  tone: "ok" | "warn" | "over";
};

export function budgetTone(pct: number): BudgetStatus["tone"] {
  if (pct >= 100) return "over";
  if (pct >= 80) return "warn";
  return "ok";
}
