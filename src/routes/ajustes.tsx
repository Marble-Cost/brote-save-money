import { ClientGate } from "@/components/ClientGate";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Trash2, Plus, Moon, Sun, CalendarDays, Shield } from "lucide-react";
import { toast } from "sonner";

import { useFlorecerStore, usePaydays, CATEGORY_LABELS, type Category } from "@/lib/store";
import { useTheme } from "@/hooks/use-florecer";
import { formatCurrency } from "@/lib/format";
import { totalFixed, periodLabel } from "@/lib/finance";

export const Route = createFileRoute("/ajustes")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Ajustes — Florecer" },
      {
        name: "description",
        content:
          "Configura tu día de cobro, gastos fijos, presupuestos por categoría y el tema de Florecer.",
      },
      { property: "og:title", content: "Ajustes — Florecer" },
      {
        property: "og:description",
        content: "Día de cobro, gastos fijos y presupuestos.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <ClientGate>
      <AjustesPage />
    </ClientGate>
  ),
});

function AjustesPage() {
  useTheme();
  const settings = useFlorecerStore((s) => s.settings);
  const updateSettings = useFlorecerStore((s) => s.updateSettings);
  const paydays = usePaydays();

  function setPaydays(days: number[]) {
    const clean = Array.from(new Set(days)).sort((a, b) => a - b);
    if (clean.length === 0) return;
    updateSettings({ paydays: clean, payday: clean[0]! });
  }

  function togglePayday(d: number) {
    setPaydays(
      paydays.includes(d) ? paydays.filter((x) => x !== d) : [...paydays, d],
    );
  }
  const recurring = useFlorecerStore((s) => s.recurring);
  const addRecurring = useFlorecerStore((s) => s.addRecurring);
  const deleteRecurring = useFlorecerStore((s) => s.deleteRecurring);
  const budgets = useFlorecerStore((s) => s.budgets);
  const setBudget = useFlorecerStore((s) => s.setBudget);
  const shields = useFlorecerStore((s) => s.streakShields);
  const buyShield = useFlorecerStore((s) => s.buyShield);
  const reset = useFlorecerStore((s) => s.reset);

  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [day, setDay] = useState("1");

  return (
    <main className="px-5 pt-6">
      <header>
        <h1 className="font-serif text-3xl font-medium text-earth">Ajustes</h1>
        <p className="mt-1 text-[13px] text-earth-soft">
          Aquí defines cómo Florecer cuenta tu dinero.
        </p>
      </header>

      {/* Días de cobro */}
      <section className="card-paper mt-5 p-4">
        <h2 className="flex items-center gap-2 font-serif text-lg text-earth">
          <CalendarDays className="h-4 w-4 text-honey" /> Días de cobro
        </h2>
        <p className="mt-1 text-[13px] text-earth-soft">
          Marca todos los días en que recibes dinero. Si te pagan quincenal,
          marca los dos: Florecer contará cada quincena como un ciclo aparte.
        </p>

        <div className="mt-3 flex flex-wrap gap-2">
          {[
            { label: "Mensual", days: [paydays[0] ?? 1] },
            { label: "Quincenal (15 y 30)", days: [15, 28] },
            { label: "Quincenal (10 y 25)", days: [10, 25] },
          ].map((p) => (
            <button
              key={p.label}
              onClick={() => setPaydays(p.days)}
              className="rounded-full bg-sage/15 px-3 py-1.5 text-[12px] font-medium text-sage-deep"
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="mt-3 grid grid-cols-7 gap-1.5">
          {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
            <button
              key={d}
              onClick={() => togglePayday(d)}
              aria-pressed={paydays.includes(d)}
              className={`rounded-xl py-2 text-[13px] font-medium transition ${
                paydays.includes(d)
                  ? "bg-sage-deep text-primary-foreground"
                  : "bg-cream text-earth-soft"
              }`}
            >
              {d}
            </button>
          ))}
        </div>

        <p className="mt-2 text-xs text-earth-soft">
          Ciclo actual: {periodLabel(paydays)} · {paydays.length}{" "}
          {paydays.length === 1 ? "cobro al mes" : "cobros al mes"}. Tus
          presupuestos y tus gastos fijos se reparten dentro de cada ciclo.
        </p>
      </section>


      {/* Gastos fijos */}
      <section className="card-paper mt-4 p-4">
        <h2 className="font-serif text-lg text-earth">Gastos fijos</h2>
        <p className="mt-1 text-[13px] text-earth-soft">
          Dinero ya comprometido cada mes. Se descuenta de tu disponible real.
        </p>

        <ul className="mt-3 space-y-2">
          {recurring.map((r) => (
            <li
              key={r.id}
              className="flex items-center justify-between gap-3 rounded-2xl bg-cream px-3.5 py-2.5"
            >
              <div className="min-w-0">
                <p className="truncate text-[14px] font-medium text-earth">{r.name}</p>
                <p className="text-xs text-earth-soft">Día {r.dayOfMonth}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-serif text-[15px] text-earth">
                  {formatCurrency(r.amount)}
                </span>
                <button
                  onClick={() => deleteRecurring(r.id)}
                  aria-label={`Eliminar ${r.name}`}
                  className="grid h-8 w-8 place-items-center rounded-full text-terracotta"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </li>
          ))}
          {recurring.length === 0 && (
            <li className="rounded-2xl bg-cream px-3.5 py-3 text-[13px] text-earth-soft">
              Aún no has añadido gastos fijos (arriendo, servicios, suscripciones…).
            </li>
          )}
        </ul>

        <div className="mt-3 grid grid-cols-[1fr_auto_auto] gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Arriendo"
            className="rounded-2xl border border-border bg-cream px-3 py-2.5 text-[14px] text-earth outline-none"
          />
          <input
            inputMode="numeric"
            value={amount}
            onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, ""))}
            placeholder="Monto"
            className="w-24 rounded-2xl border border-border bg-cream px-3 py-2.5 text-[14px] text-earth outline-none"
          />
          <input
            inputMode="numeric"
            value={day}
            onChange={(e) => setDay(e.target.value.replace(/[^\d]/g, ""))}
            aria-label="Día del mes"
            className="w-14 rounded-2xl border border-border bg-cream px-3 py-2.5 text-center text-[14px] text-earth outline-none"
          />
        </div>
        <button
          onClick={() => {
            const a = Number(amount);
            if (!name.trim() || a <= 0) return;
            addRecurring({
              name: name.trim(),
              amount: a,
              dayOfMonth: Math.min(28, Math.max(1, Number(day) || 1)),
            });
            setName("");
            setAmount("");
            toast.success("Gasto fijo añadido");
          }}
          className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-sage-deep py-2.5 text-[14px] font-medium text-primary-foreground"
        >
          <Plus className="h-4 w-4" /> Añadir gasto fijo
        </button>

        <p className="mt-2 text-center text-xs text-earth-soft">
          Total fijo mensual: {formatCurrency(totalFixed(recurring))}
        </p>
      </section>

      {/* Presupuestos */}
      <section className="card-paper mt-4 p-4">
        <h2 className="font-serif text-lg text-earth">Presupuestos por categoría</h2>
        <p className="mt-1 text-[13px] text-earth-soft">
          Te avisamos al llegar al 80% del límite. Deja en blanco para desactivar.
        </p>
        <ul className="mt-3 space-y-2">
          {(Object.keys(CATEGORY_LABELS) as Category[]).map((c) => (
            <li key={c} className="flex items-center justify-between gap-3">
              <span className="text-[14px] text-earth">{CATEGORY_LABELS[c]}</span>
              <input
                inputMode="numeric"
                value={budgets[c] ? String(budgets[c]) : ""}
                onChange={(e) => {
                  const v = e.target.value.replace(/[^\d]/g, "");
                  setBudget(c, v ? Number(v) : null);
                }}
                placeholder="Sin límite"
                className="w-36 rounded-2xl border border-border bg-cream px-3 py-2 text-right text-[14px] text-earth outline-none"
              />
            </li>
          ))}
        </ul>
      </section>

      {/* Racha y apariencia */}
      <section className="card-paper mt-4 p-4">
        <h2 className="font-serif text-lg text-earth">Racha y apariencia</h2>
        <div className="mt-3 flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-[14px] text-earth">
            <Shield className="h-4 w-4 text-sage-deep" /> Escudos de racha: {shields}
          </span>
          <button
            onClick={() => {
              const r = buyShield();
              toast[r === "ok" ? "success" : "error"](
                r === "ok" ? "Escudo comprado" : "Te faltan monedas (cuesta 25)",
              );
            }}
            className="rounded-full bg-sage/20 px-3 py-2 text-[13px] font-medium text-sage-deep"
          >
            Comprar por 25
          </button>
        </div>
        <div className="mt-3 flex items-center justify-between gap-3">
          <span className="text-[14px] text-earth">Tema</span>
          <div className="flex rounded-full bg-cream p-1">
            <button
              onClick={() => updateSettings({ theme: "light" })}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[13px] ${
                settings.theme === "light" ? "bg-paper text-earth shadow-soft" : "text-earth-soft"
              }`}
            >
              <Sun className="h-4 w-4" /> Claro
            </button>
            <button
              onClick={() => updateSettings({ theme: "dark" })}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[13px] ${
                settings.theme === "dark" ? "bg-paper text-earth shadow-soft" : "text-earth-soft"
              }`}
            >
              <Moon className="h-4 w-4" /> Oscuro
            </button>
          </div>
        </div>
      </section>

      <button
        onClick={() => {
          if (confirm("¿Borrar todos tus datos de Florecer?")) {
            reset();
            toast("Empezamos de cero");
          }
        }}
        className="mt-4 mb-4 w-full rounded-full border border-border py-3 text-[13px] font-medium text-terracotta"
      >
        Borrar todos mis datos
      </button>
    </main>
  );
}
