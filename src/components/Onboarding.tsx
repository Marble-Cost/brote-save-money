import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sprout, Wallet, CalendarDays, ArrowRight } from "lucide-react";
import { useFlorecerStore } from "@/lib/store";
import { formatCurrency } from "@/lib/format";

/**
 * Onboarding de 3 pasos: ingreso del ciclo → día de cobro → primera meta.
 * Solo aparece la primera vez.
 */
export function Onboarding() {
  const onboarded = useFlorecerStore((s) => s.onboarded);
  const markOnboarded = useFlorecerStore((s) => s.markOnboarded);
  const addIncome = useFlorecerStore((s) => s.addIncome);
  const createGoal = useFlorecerStore((s) => s.createGoal);
  const updateSettings = useFlorecerStore((s) => s.updateSettings);

  const [step, setStep] = useState(0);
  const [income, setIncome] = useState("");
  const [paydays, setPaydays] = useState<number[]>([1]);
  const [goalName, setGoalName] = useState("");
  const [goalAmount, setGoalAmount] = useState("");

  if (onboarded) return null;

  function finish() {
    const inc = Number(income || 0);
    const days = (paydays.length ? paydays : [1]).slice().sort((a, b) => a - b);
    updateSettings({ paydays: days, payday: days[0]! });
    if (inc > 0) addIncome(inc);
    const target = Number(goalAmount || 0);
    if (goalName.trim() && target > 0) createGoal(goalName.trim(), target);
    markOnboarded();
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end bg-earth/45 backdrop-blur-sm">
      <motion.div
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="max-h-[92dvh] w-full overflow-y-auto rounded-t-[28px] bg-paper px-5 pb-8 pt-6 shadow-lifted"
      >
        <div className="mx-auto mb-4 flex max-w-md items-center gap-1.5">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                i <= step ? "bg-sage-deep" : "bg-sage/20"
              }`}
            />
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="mx-auto max-w-md"
          >
            {step === 0 && (
              <Step
                icon={<Wallet className="h-6 w-6" />}
                title="¿Cuánto dinero entra en tu ciclo?"
                hint="Tu sueldo o ingreso habitual. Puedes cambiarlo después."
              >
                <AmountInput value={income} onChange={setIncome} placeholder="1500000" />
              </Step>
            )}

            {step === 1 && (
              <Step
                icon={<CalendarDays className="h-6 w-6" />}
                title="¿Qué días te pagan?"
                hint="Marca todos: si te pagan quincenal, elige las dos fechas. Cada cobro abre un ciclo nuevo."
              >
                <div className="grid grid-cols-7 gap-1.5">
                  {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
                    <button
                      key={d}
                      onClick={() =>
                        setPaydays((prev) =>
                          prev.includes(d)
                            ? prev.filter((x) => x !== d)
                            : [...prev, d].sort((a, b) => a - b),
                        )
                      }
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
              </Step>
            )}

            {step === 2 && (
              <Step
                icon={<Sprout className="h-6 w-6" />}
                title="Tu primera meta"
                hint="Un objetivo concreto: 'Fondo de emergencia', 'Viaje'…"
              >
                <input
                  value={goalName}
                  onChange={(e) => setGoalName(e.target.value)}
                  placeholder="Fondo de emergencia"
                  className="w-full rounded-2xl border border-border bg-cream px-4 py-3 text-[15px] text-earth outline-none focus:ring-2 focus:ring-sage/40"
                />
                <div className="mt-2">
                  <AmountInput value={goalAmount} onChange={setGoalAmount} placeholder="500000" />
                </div>
              </Step>
            )}
          </motion.div>
        </AnimatePresence>

        <div className="mx-auto mt-6 flex max-w-md items-center gap-2">
          <button
            onClick={() => (step === 0 ? markOnboarded() : setStep((s) => s - 1))}
            className="rounded-full border border-border bg-cream px-4 py-3 text-[13px] font-medium text-earth-soft"
          >
            {step === 0 ? "Saltar" : "Atrás"}
          </button>
          <button
            onClick={() => (step === 2 ? finish() : setStep((s) => s + 1))}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-sage-deep px-5 py-3 text-[15px] font-medium text-primary-foreground shadow-soft"
          >
            {step === 2 ? "Empezar a florecer" : "Continuar"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function Step({
  icon,
  title,
  hint,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  hint: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="grid h-12 w-12 place-items-center rounded-2xl bg-sage/15 text-sage-deep">
        {icon}
      </div>
      <h2 className="mt-3 font-serif text-2xl text-earth">{title}</h2>
      <p className="mt-1 text-[13px] text-earth-soft">{hint}</p>
      <div className="mt-4">{children}</div>
    </div>
  );
}

function AmountInput({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  return (
    <div>
      <input
        inputMode="numeric"
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/[^\d]/g, ""))}
        placeholder={placeholder}
        className="w-full rounded-2xl border border-border bg-cream px-4 py-3 font-serif text-2xl text-earth outline-none focus:ring-2 focus:ring-sage/40"
      />
      {Number(value) > 0 && (
        <p className="mt-1.5 text-[13px] text-earth-soft">
          {formatCurrency(Number(value))}
        </p>
      )}
    </div>
  );
}
