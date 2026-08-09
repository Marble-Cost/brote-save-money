import { ClientGate } from "@/components/ClientGate";
import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Sparkles, Lock, Award } from "lucide-react";

import { useFlorecerStore } from "@/lib/store";
import { ACHIEVEMENTS } from "@/lib/achievements";
import bloomImg from "@/assets/plant-stage-7-bloom.png";

export const Route = createFileRoute("/logros")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Jardín de logros — Florecer" },
      {
        name: "description",
        content: "Todas las metas que has completado y las insignias que ganaste.",
      },
      { property: "og:title", content: "Jardín de logros — Florecer" },
      {
        property: "og:description",
        content: "Tu historia de cuidado, en flores e insignias.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <ClientGate>
      <LogrosPage />
    </ClientGate>
  ),
});

function LogrosPage() {
  const goals = useFlorecerStore((s) => s.goals);
  const achievements = useFlorecerStore((s) => s.achievements);
  const bloomed = goals.filter((g) => g.bloomed);

  return (
    <main className="px-5 pt-6">
      <header>
        <h1 className="font-serif text-3xl font-medium text-earth">
          Jardín de logros
        </h1>
        <p className="mt-1 text-[13px] text-earth-soft">
          Cada flor es una meta que floreció. Cada insignia, un hábito.
        </p>
      </header>

      {/* Insignias */}
      <section className="mt-6">
        <div className="flex items-baseline justify-between">
          <h2 className="font-serif text-lg text-earth">Insignias</h2>
          <span className="text-[12px] text-earth-soft">
            {achievements.length} de {ACHIEVEMENTS.length}
          </span>
        </div>
        <ul className="mt-3 grid grid-cols-2 gap-2.5">
          {ACHIEVEMENTS.map((a, i) => {
            const won = achievements.includes(a.id);
            return (
              <motion.li
                key={a.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03, ease: [0.16, 1, 0.3, 1] }}
                className={`card-paper p-3 ${won ? "" : "opacity-60"}`}
              >
                <div
                  className={`grid h-9 w-9 place-items-center rounded-full ${
                    won ? "bg-honey/25 text-honey" : "bg-cream text-earth-soft"
                  }`}
                >
                  {won ? (
                    <Award className="h-4.5 w-4.5" />
                  ) : (
                    <Lock className="h-4 w-4" />
                  )}
                </div>
                <h3 className="mt-2 font-serif text-[14px] text-earth">
                  {a.name}
                </h3>
                <p className="mt-0.5 text-[11px] leading-snug text-earth-soft">
                  {a.description}
                </p>
                <p className="mt-1 text-[11px] font-medium text-sage-deep">
                  +{a.reward} monedas
                </p>
              </motion.li>
            );
          })}
        </ul>
      </section>

      {/* Flores */}
      <section className="mt-8 mb-4">
        <h2 className="font-serif text-lg text-earth">Flores completadas</h2>
        {bloomed.length === 0 ? (
          <div className="card-paper mt-3 flex flex-col items-center px-5 py-10 text-center">
            <div className="grid h-16 w-16 place-items-center rounded-full bg-honey/20 text-honey">
              <Sparkles className="h-7 w-7" />
            </div>
            <h3 className="mt-4 font-serif text-xl text-earth">
              Aún no hay flores
            </h3>
            <p className="mt-1.5 max-w-xs text-[13px] text-earth-soft">
              Cuando una de tus metas florezca, la verás aquí para siempre.
            </p>
          </div>
        ) : (
          <ul className="mt-3 grid grid-cols-2 gap-3">
            {bloomed.map((g, i) => (
              <motion.li
                key={g.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05, ease: [0.16, 1, 0.3, 1] }}
                className="card-paper flex flex-col items-center p-4 text-center"
              >
                <img
                  src={bloomImg}
                  alt=""
                  className="h-28 w-28 object-contain"
                  loading="lazy"
                />
                <h3 className="mt-2 line-clamp-1 font-serif text-[15px] text-earth">
                  {g.name}
                </h3>
                <p className="text-[11px] text-earth-soft">Florecida</p>
              </motion.li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
