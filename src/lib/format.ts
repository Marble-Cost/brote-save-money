export function formatCurrency(n: number): string {
  const rounded = Math.round(n);
  return "$" + rounded.toLocaleString("es-CO");
}

export function relativeDate(iso: string): string {
  const then = new Date(iso);
  const now = new Date();
  const startOfDay = (d: Date) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diffDays = Math.round((startOfDay(now) - startOfDay(then)) / 86_400_000);
  if (diffDays === 0) return "Hoy";
  if (diffDays === 1) return "Ayer";
  if (diffDays < 7) return `Hace ${diffDays} días`;
  if (diffDays < 30) return `Hace ${Math.floor(diffDays / 7)} sem`;
  return then.toLocaleDateString("es-CO", { day: "numeric", month: "short" });
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}
